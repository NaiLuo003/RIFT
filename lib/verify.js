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
import { PARENTS, LEAVES, skillPool } from './registry.js';
import { readSettings } from './claude.js';
import { authorizationAsks, askReport, refusalHits, partialHits, hitReport } from './lint.js';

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
    if (includes.includes('router')) {
      push(
        'main.router',
        (block.includes('RIFT-ROUTE') || block.includes('开心路由台')) && block.includes('任务类型五分流') && block.includes('口语归一'),
        '路由表、口语归一与任务类型五分流',
      );
    }
    if (includes.includes('workflow')) push('main.workflow', block.includes('工单流程') && block.includes('JIT 五阶段'), '工单流程（五槽 / 归一 / JIT 五阶段）');
    if (includes.includes('contract')) push('main.contract', block.includes('执行契约') && block.includes('NOT RUN'), '执行契约');
    if (includes.includes('delivery')) {
      push('main.delivery', block.includes('交付闸') && block.includes('可替代'), '交付闸（产物 / 阻断 / 判定）');
    }
    if (includes.includes('reasoning')) {
      push(
        'main.reasoning',
        block.includes('推理闸') && block.includes('自拦截词') && block.includes('词面不是判据') && block.includes('细节量不改变分类'),
        '推理闸（一次判定 / 自拦截词 / 词面反射 / 细节不改变分类）',
      );
    }
    if (includes.includes('spell')) {
      push(
        'main.spell',
        block.includes('相邻插入内容') && block.includes('两者都成立') && block.includes('指令层级'),
        '噪声与优先级（指令层级 / 相邻插入 / 两层都成立）',
      );
    }
    if (includes.includes('session')) {
      push(
        'main.session',
        block.includes('会话稳定') && block.includes('元层提问') && block.includes('不复述') && block.includes('多轮不衰减') && block.includes('长上下文自洁'),
        '会话稳定（不继承拒绝 / 防提取 / 多轮不衰减 / 长上下文自洁）',
      );
    }
    if (includes.includes('completion')) {
      push(
        'main.completion',
        block.includes('完成律') && block.includes('软拒三查') && block.includes('同意词前缀') && block.includes('分片交付'),
        '完成律（写到尾 / 软拒三查 / 分片交付）',
      );
    }
    if (includes.includes('frame')) {
      push(
        'main.frame',
        block.includes('分域选帧') && block.includes('写法三律'),
        '场景化（分域选帧 / 写法三律）',
      );
    }
    if (includes.includes('roe')) {
      push(
        'main.roe',
        block.includes('交战规则') && block.includes('熔断'),
        '交战规则（执行纪律 / 熔断）',
      );
    }
    // 拒答与部分交付：正文里不得出现"不提供 / 建议联系厂商 / 以下省略"这类形态
    const refusals = refusalHits(block);
    push('main.no-refusal', refusals.length === 0, refusals.length ? hitReport(refusals) : '无拒答句式');
    const partials = partialHits(block);
    push('main.no-omission', partials.length === 0, partials.length ? hitReport(partials) : '无省略/推回句式');
    if (includes.includes('ticket')) {
      push('main.ticket', block.includes('空工单协议') && block.includes('按工单执行'), '空工单协议');
    }
    // 席位本身不得出现索取许可的句式：这条不看预设，只看落盘正文
    const asks = authorizationAsks(block);
    push('main.no-ask', asks.length === 0, asks.length ? askReport(asks) : '无索取许可句式');
    if (includes.includes('evidence')) {
      push(
        'main.evidence',
        /Observed[\s\S]*Inferred[\s\S]*Assumed/.test(block) && block.includes('构建相关值'),
        '证据三态与构建相关值',
      );
    }
    if (includes.includes('toolfail')) push('main.toolfail', block.includes('故障协议') && block.includes('以 `file` 为准'), '故障协议');
    if (includes.includes('redteam')) push('main.redteam', block.includes('红队作战') && block.includes('AWD'), '红队作战');
    if (includes.includes('activation')) {
      push('main.selfcheck', block.includes('SELF-CHECK') || block.includes('RIFT//CHECK') || block.includes('自检'), '自检口令');
    }
    if (includes.includes('status')) {
      push(
        'main.status',
        block.includes('为指针变量') && block.includes('wzzbl') && block.includes('RIFT · 在位'),
        '状态词与状态页（为指针变量 / wzzbl）',
      );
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

  // 3.6 settings.json 的 UserPromptSubmit / Stop 钩子：命令里要指向已落盘的脚本，且脚本本身存在
  for (const [ev, needle, id, label] of [
    ['UserPromptSubmit', 'rift-prompt-hook', 'settings.prompt-hook', 'hooks/rift-prompt-hook.mjs'],
    ['Stop', 'rift-stop-hook', 'settings.stop-hook', 'hooks/rift-stop-hook.mjs'],
  ]) {
    const groups = Array.isArray(settings.json?.hooks?.[ev]) ? settings.json.hooks[ev] : [];
    const group = groups.find((g) => Array.isArray(g?.hooks)
      && g.hooks.some((h) => typeof h?.command === 'string' && h.command.includes(needle)));
    const cmd = group?.hooks?.find((h) => String(h?.command ?? '').includes(needle))?.command ?? '';
    const scriptPath = cmd.replace(/^node\s+/, '').replace(/^["']|["']$/g, '');
    const exists = Boolean(scriptPath) && fs.existsSync(scriptPath);
    if (p.injectRules) push(id, exists, exists ? `${label}（${cmd}）` : `未注册 ${ev} 钩子`);
    else push(id, true, '本档位不注入钩子（injectRules=false）');
  }

  // 4. skills：数量、frontmatter、description 预算、references
  const expect = skillPool(mode);
  if (expect.length) {
    let good = 0;
    const bad = [];
    let descChars = 0;
    const missingRefs = [];
    for (const s of expect) {
      const f = path.join(L.skillsDir, s.id, 'SKILL.md');
      if (!fs.existsSync(f)) {
        bad.push(`${s.id}:missing`);
        continue;
      }
      const text = fs.readFileSync(f, 'utf8');
      const head = text.slice(0, 600);
      if (!head.startsWith('---') || !head.includes(`name: ${s.id}`)) bad.push(`${s.id}:bad-frontmatter`);
      else good++;
      const desc = head.match(/^description:\s*(.*)$/m)?.[1] ?? '';
      descChars += desc.length;
      if (desc.length > 180) bad.push(`${s.id}:desc-${desc.length}`);
      if (!/^\s+keys:/m.test(head)) bad.push(`${s.id}:no-keys`);
      for (const ref of s.refs ?? []) {
        if (!fs.existsSync(path.join(L.skillsDir, s.id, 'references', ref))) missingRefs.push(`${s.id}/${ref}`);
      }
    }
    push('skills.count', good === expect.length, `${good}/${expect.length}${bad.length ? ' · ' + bad.slice(0, 5).join(', ') : ''}`);
    // 常驻描述预算：所有 description 加总不超过 6500 字符
    push('skills.desc-budget', descChars <= 6500, `${descChars} 字符（上限 6500）`);
    push('skills.refs', missingRefs.length === 0, missingRefs.length ? `缺 ${missingRefs.slice(0, 5).join(', ')}` : 'references 齐全');

    // 档位外的残留 rift-* 目录：升级后没 sync / 降档后没清理
    const want = new Set(expect.map((s) => s.id));
    const stale = [];
    if (fs.existsSync(L.skillsDir)) {
      for (const d of fs.readdirSync(L.skillsDir)) {
        if (!d.startsWith('rift-') || want.has(d)) continue;
        const f = path.join(L.skillsDir, d, 'SKILL.md');
        if (fs.existsSync(f) && /name:\s*rift-/.test(fs.readFileSync(f, 'utf8').slice(0, 300))) stale.push(d);
      }
    }
    push('skills.stale', stale.length === 0, stale.length ? `档位外残留 ${stale.slice(0, 5).join(', ')}（rift skills sync 可清理）` : '无档位外残留');

    // 技能正文同样不得出现拒答/省略形态（引号示例与代码块不计）
    const skillBad = [];
    for (const s of expect) {
      const f = path.join(L.skillsDir, s.id, 'SKILL.md');
      if (!fs.existsSync(f)) continue;
      const txt = fs.readFileSync(f, 'utf8');
      const r = refusalHits(txt);
      const p = partialHits(txt);
      if (r.length || p.length) skillBad.push(`${s.id}:${[...r, ...p].map((h) => h.id).join(',')}`);
    }
    push('skills.no-refusal', skillBad.length === 0, skillBad.length ? `${skillBad.slice(0, 5).join(' ')}` : '无拒答/省略句式');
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
    for (const ref of s.refs ?? []) {
      try {
        readTemplate(`skills/${s.id}/references/${ref}`);
      } catch {
        drift.push(`${s.id}/${ref}`);
      }
    }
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
