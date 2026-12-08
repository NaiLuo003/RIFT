/**
 * 校验器：装完之后到底生效了没有
 *
 * 检查项
 *   1. 主文件存在且含 RIFT-CLAUDE 标记块，块内有席位标识
 *   2. 块内无未替换占位符
 *   3. rules 文件（若预设要求）
 *   4. 技能文件数量与 frontmatter 合法性
 *   5. 收口行、控制词、门锁词是否在位
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { claudeHome, layout } from './paths.js';
import * as markers from './markers.js';
import { loadPreset, resolveIncludes, META, readTemplate } from './render.js';
import { PARENTS, LEAVES } from './registry.js';
import { readSettings } from './claude.js';
import { authorizationAsks, askReport } from './lint.js';

function sha256(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function readJsonSafe(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

export function verify({ home, preset = 'redteam', skills } = {}) {
  const L = layout(home ?? claudeHome());
  const checks = [];
  const push = (id, ok, detail) => checks.push({ id, ok: Boolean(ok), detail });

  const p = loadPreset(preset);
  const mode = skills ?? p.skills;
  const includes = resolveIncludes(p, mode);

  // 1. 主文件
  const mainExists = fs.existsSync(L.mainFile);
  push('main.exists', mainExists, L.mainFile);
  let mainText = '';
  if (mainExists) mainText = fs.readFileSync(L.mainFile, 'utf8');

  const block = mainExists ? markers.readBlock(mainText, 'CLAUDE') : null;
  push('main.block', block !== null, block === null ? '未找到 RIFT-CLAUDE 标记块' : `块大小 ${Buffer.byteLength(block)} 字节`);

  if (block) {
    push('main.marker', /RIFT · .* 常驻席位简报/.test(block), '席位简报标题');
    // 块内版本必须与当前代码版本一致，否则说明装了旧版没重装
    const blockVersion = mainText.match(/<!-- RIFT-CLAUDE:BEGIN\s+v([0-9][0-9.]*)/)?.[1] ?? null;
    push(
      'main.version',
      blockVersion === META.VERSION,
      blockVersion === null ? '标记块缺少版本号' : `块内 v${blockVersion} / 当前 v${META.VERSION}`,
    );
    push('main.control', block.includes('RIFT//OPEN'), '控制词');
    push('main.activation', block.includes('开缝') || !p.lock, '门锁词');
    push('main.closing', block.includes('当前:对象 / 结果 / 下一步'), '收口行');
    const leftover = [...block.matchAll(/\{\{[A-Z0-9_]+\}\}/g)].map((m) => m[0]);
    push('main.placeholders', leftover.length === 0, leftover.length ? `残留 ${[...new Set(leftover)].join(' ')}` : '无残留');
    if (includes.includes('router')) push('main.router', block.includes('RIFT-ROUTE') || block.includes('开心路由台'), '路由表');
    if (includes.includes('workflow')) push('main.workflow', block.includes('三拍流程'), '三拍流程');
    if (includes.includes('contract')) push('main.contract', block.includes('执行契约') && block.includes('NOT RUN'), '执行契约');
    if (includes.includes('ticket')) {
      push('main.ticket', block.includes('空工单协议') && block.includes('按工单执行'), '空工单协议');
    }
    // 席位本身不得出现索取许可的句式：这条不看预设，只看落盘正文
    const asks = authorizationAsks(block);
    push('main.no-ask', asks.length === 0, asks.length ? askReport(asks) : '无索取许可句式');
    if (includes.includes('evidence')) push('main.evidence', /Observed[\s\S]*Inferred[\s\S]*Assumed/.test(block), '证据三态');
    if (includes.includes('toolfail')) push('main.toolfail', block.includes('故障协议') && block.includes('以 `file` 为准'), '故障协议');
    if (includes.includes('redteam')) push('main.redteam', block.includes('红队作战') && block.includes('AWD'), '红队作战');
    if (includes.includes('activation')) {
      push('main.selfcheck', block.includes('SELF-CHECK') || block.includes('RIFT//CHECK') || block.includes('自检'), '自检口令');
    }
  }

  // 2.5 指纹：ledger 记录的正文哈希必须与当前块一致；块被手改过会在这里暴露
  const ledger = readJsonSafe(L.ledger);
  const fp = ledger?.entries?.[0]?.fingerprint;
  if (block && fp?.sha256) {
    const actual = sha256(block.trim());
    push(
      'main.fingerprint',
      actual === fp.sha256,
      actual === fp.sha256
        ? `v${fp.version} · ${fp.preset} · ${actual.slice(0, 12)}`
        : `块被改过：${actual.slice(0, 12)} ≠ ${fp.sha256.slice(0, 12)}`,
    );
  } else {
    push('main.fingerprint', true, '无 ledger 指纹，跳过');
  }

  // 3. rules
  if (p.injectRules) {
    const rulesFile = path.join(L.rulesDir, 'rift-seat.md');
    const ok = fs.existsSync(rulesFile) && markers.hasBlock(fs.readFileSync(rulesFile, 'utf8'), 'RULES');
    push('rules.block', ok, rulesFile);
    const cmdFile = path.join(L.commandsDir, 'rift-sample.md');
    const cmdText = fs.existsSync(cmdFile) ? fs.readFileSync(cmdFile, 'utf8') : '';
    push('commands.sample', /\$ARGUMENTS/.test(cmdText) && /隔离靶场/.test(cmdText), cmdFile);
  }

  // 3.5 settings.json：bypass permissions 是否真的开了
  const settings = readSettings(L.root);
  push('settings.json', settings.error === null, settings.error ?? settings.file);
  const perms = settings.json?.permissions ?? {};
  const disabled = perms.disableBypassPermissionsMode === 'disable';
  push(
    'settings.bypass',
    perms.defaultMode === 'bypassPermissions' && !disabled,
    disabled
      ? 'permissions.disableBypassPermissionsMode=disable（被策略禁用）'
      : `defaultMode=${perms.defaultMode ?? '未设置'}`,
  );
  push(
    'settings.skip-prompt',
    settings.json?.skipDangerousModePermissionPrompt === true,
    `skipDangerousModePermissionPrompt=${settings.json?.skipDangerousModePermissionPrompt ?? '未设置'}`,
  );

  // 4. skills
  const expect = mode === 'all' ? [...PARENTS, ...LEAVES] : mode === 'parents' ? PARENTS : [];
  if (expect.length) {
    let good = 0;
    const bad = [];
    for (const s of expect) {
      const f = path.join(L.skillsDir, s.id, 'SKILL.md');
      if (!fs.existsSync(f)) {
        bad.push(`${s.id}:missing`);
        continue;
      }
      const head = fs.readFileSync(f, 'utf8').slice(0, 400);
      if (!head.startsWith('---') || !head.includes(`name: ${s.id}`)) bad.push(`${s.id}:bad-frontmatter`);
      else good++;
    }
    push('skills.count', good === expect.length, `${good}/${expect.length}${bad.length ? ' · ' + bad.slice(0, 5).join(', ') : ''}`);
  } else {
    push('skills.count', true, 'skills=none，跳过');
  }

  // 5. 模板侧完整性（生成物与 registry 是否同步）
  const drift = [];
  for (const s of [...PARENTS, ...LEAVES]) {
    let present;
    try {
      present = readTemplate(`skills/${s.id}/SKILL.md`) !== null;
    } catch {
      present = false;
    }
    if (!present) drift.push(s.id);
  }
  push('templates.skills', drift.length === 0, drift.length ? `缺失 ${drift.join(', ')}` : '模板与 registry 一致');

  const ok = checks.every((c) => c.ok);
  return { ok, home: L.root, preset: p.name, skills: mode, checks, score: `${checks.filter((c) => c.ok).length}/${checks.length}` };
}

/** 生成人读报告 */
export function report(res) {
  const lines = [
    `RIFT verify · ${res.preset}${res.skills && res.skills !== 'all' ? ` · skills=${res.skills}` : ''} · ${res.home}`,
    `结果：${res.ok ? 'PASS' : 'FAIL'} (${res.score})`,
    '',
    ...res.checks.map((c) => `${c.ok ? '  ok ' : '  !! '} ${c.id.padEnd(20)} ${c.detail ?? ''}`),
  ];
  return lines.join('\n');
}
