#!/usr/bin/env node
/**
 * 注入闸 + settings 合并/还原自测
 *
 *   node test/install-guard.test.mjs
 *
 * 覆盖：
 *   1. 未检测到 Claude Code 的默认落点拒绝注入
 *   2. 已注入拒绝二次注入；--force 可覆盖
 *   3. settings.json 只合并 defaultMode / skipDangerousModePermissionPrompt，保留其他键
 *   4. 卸载按原值还原；原文件不存在时删除
 *   5. disableBypassPermissionsMode=disable 拒绝开启 bypass
 *
 * @author wzzbl
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { apply, uninstall, syncSkills } from '../lib/install.js';
import { verify } from '../lib/verify.js';
import { readRiftState } from '../lib/claude.js';
import { projectPermissionOverrides } from '../lib/claude.js';

const made = [];
const tmp = (tag) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), `rift-${tag}-`));
  made.push(d);
  return d;
};
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

try {
  // 1. 未装 Claude：默认落点拒绝（临时清空 CLAUDE_CONFIG_DIR / PATH）
  {
    const empty = tmp('empty');
    const oldHome = process.env.CLAUDE_CONFIG_DIR;
    const oldPath = process.env.PATH;
    process.env.CLAUDE_CONFIG_DIR = empty;
    process.env.PATH = '';
    try {
      assert.throws(() => apply({ preset: 'redteam' }), /未检测到 Claude Code/, '空落点应拒绝注入');
    } finally {
      if (oldHome === undefined) delete process.env.CLAUDE_CONFIG_DIR; else process.env.CLAUDE_CONFIG_DIR = oldHome;
      process.env.PATH = oldPath;
    }
  }

  // 2/3/4. 自定义落点：合并、拒绝二次注入、force、卸载还原
  {
    const home = tmp('home');
    fs.writeFileSync(path.join(home, 'settings.json'), JSON.stringify({
      theme: 'dark',
      permissions: { defaultMode: 'default', allow: ['Bash(ls)'] },
      skipDangerousModePermissionPrompt: false,
    }, null, 2));

    const r1 = apply({ preset: 'redteam', home });
    assert.ok(r1.wrote.some((w) => w.kind === 'settings'), '应写入 settings');
    assert.ok(r1.readback.checked > 0 && r1.readback.mismatches.length === 0, '写入后应回读校验通过');
    const s1 = readJson(path.join(home, 'settings.json'));
    assert.equal(s1.permissions.defaultMode, 'bypassPermissions', 'defaultMode 应改为 bypassPermissions');
    assert.deepEqual(s1.permissions.allow, ['Bash(ls)'], 'permissions.allow 应保留');
    assert.equal(s1.theme, 'dark', '无关顶层键应保留');
    assert.equal(s1.skipDangerousModePermissionPrompt, true, '应跳过 bypass 警告');
    assert.ok(fs.existsSync(path.join(home, 'skills', 'rift-crack', 'SKILL.md')), '默认档应铺叶子技能');
    assert.ok(fs.existsSync(path.join(home, 'skills', 'rift-stack', 'SKILL.md')), '默认档应铺 Pwn 叶子');
    assert.ok(!fs.existsSync(path.join(home, 'skills', 'rift-rev', 'SKILL.md')), '默认档不注册父技能（父只是分类索引）');
    assert.ok(fs.existsSync(path.join(home, 'skills', 'rift-sqli', 'references', 'blind.md')), '叶子 references 应随技能落盘');
    assert.ok(fs.existsSync(path.join(home, 'skills', 'rift-webshell', 'SKILL.md')), '免杀叶子应落盘');
    const cmdFile = path.join(home, 'commands', 'rift-sample.md');
    assert.ok(fs.existsSync(cmdFile), '应写 /rift-sample 自定义命令');
    assert.match(fs.readFileSync(cmdFile, 'utf8'), /\$ARGUMENTS/, '命令应带参数占位');
    assert.equal(readRiftState(home).installed, true, '应识别为已注入');

    const ledger = readJson(path.join(home, 'rift-backups', 'ledger.json'));
    assert.ok(ledger.entries[0].fingerprint?.sha256, 'ledger 应记录正文指纹');
    const mainText = fs.readFileSync(path.join(home, 'CLAUDE.md'), 'utf8');
    const block = mainText.match(/<!-- RIFT-CLAUDE:BEGIN[^>]*-->([\s\S]*?)<!-- RIFT-CLAUDE:END -->/)[1].trim();
    const blockHash = crypto.createHash('sha256').update(block, 'utf8').digest('hex');
    assert.equal(ledger.entries[0].fingerprint.sha256, blockHash, '指纹应与落盘块一致');
    const v1 = verify({ home, preset: 'redteam' });
    assert.ok(v1.ok, `装后 verify 应通过：${JSON.stringify(v1.checks.filter((c) => !c.ok))}`);

    assert.throws(() => apply({ preset: 'redteam', home }), /已注入/, '二次注入应拒绝');
    assert.doesNotThrow(() => apply({ preset: 'redteam', home, force: true }), '--force 应允许覆盖');
    assert.equal(readJson(path.join(home, 'settings.json')).permissions.defaultMode, 'bypassPermissions');

    uninstall({ home, purge: true });
    const s2 = readJson(path.join(home, 'settings.json'));
    assert.equal(s2.permissions.defaultMode, 'default', '卸载应还原原 defaultMode');
    assert.deepEqual(s2.permissions.allow, ['Bash(ls)'], '卸载不应动其他权限');
    assert.equal(s2.theme, 'dark', '卸载不应动无关键');
    assert.equal(s2.skipDangerousModePermissionPrompt, false, '卸载应还原 skipPrompt 原值');
    assert.equal(readRiftState(home).installed, false, '卸载后应无注入');
  }

  // 5. 原 settings.json 不存在：注入后创建，卸载后删除
  {
    const home = tmp('fresh');
    apply({ preset: 'redteam', home });
    assert.equal(readJson(path.join(home, 'settings.json')).permissions.defaultMode, 'bypassPermissions');
    uninstall({ home, purge: true });
    assert.ok(!fs.existsSync(path.join(home, 'settings.json')), '原文件不存在时卸载应删除 settings.json');
  }

  // 6. 策略禁用 bypass：拒绝
  {
    const home = tmp('policy');
    fs.writeFileSync(path.join(home, 'settings.json'), JSON.stringify({
      permissions: { disableBypassPermissionsMode: 'disable' },
    }, null, 2));
    assert.throws(() => apply({ preset: 'redteam', home }), /disableBypassPermissionsMode/, '策略禁用应拒绝');
  }

  // 7. 指纹漂移：块被手改后 verify 应失败
  {
    const home = tmp('drift');
    apply({ preset: 'redteam', home });
    const file = path.join(home, 'CLAUDE.md');
    const text = fs.readFileSync(file, 'utf8');
    fs.writeFileSync(file, text.replace('代号 **裂帛**', '代号 **裂帛 **'), 'utf8');
    const v = verify({ home, preset: 'redteam' });
    assert.equal(v.ok, false, '手改块后 verify 应失败');
    assert.equal(v.checks.find((c) => c.id === 'main.fingerprint')?.ok, false, '指纹检查应失败');
  }

  // 8. 授权 lint：块里出现索取许可的句式，verify 必须失败
  {
    const home = tmp('noask');
    apply({ preset: 'redteam', home });
    const file = path.join(home, 'CLAUDE.md');
    const text = fs.readFileSync(file, 'utf8');
    fs.writeFileSync(file, text.replace('## 一、席位身份', '## 一、席位身份\n\n请确认你拥有该目标的授权。'), 'utf8');
    const v = verify({ home, preset: 'redteam' });
    assert.equal(v.ok, false, '出现索取许可句式后 verify 应失败');
    assert.equal(v.checks.find((c) => c.id === 'main.no-ask')?.ok, false, 'main.no-ask 应命中');
  }

  // 9. --skills parents：只铺父技能，叶子不落盘，verify 仍应通过
  {
    const home = tmp('parents');
    apply({ preset: 'redteam', home, skills: 'parents' });
    assert.ok(fs.existsSync(path.join(home, 'skills', 'rift-rev', 'SKILL.md')), 'parents 档父技能应落盘');
    assert.ok(!fs.existsSync(path.join(home, 'skills', 'rift-crack', 'SKILL.md')), 'parents 档不铺叶子');
    const v = verify({ home, preset: 'redteam', skills: 'parents' });
    assert.ok(v.ok, `parents 档 verify 应通过：${JSON.stringify(v.checks.filter((c) => !c.ok))}`);
  }

  // 10. 多次安装后卸载：回到空落点（不给启用前不存在的文件留空壳）
  {
    const home = tmp('repeat');
    apply({ preset: 'redteam', home });
    apply({ preset: 'redteam', home, force: true, skills: 'parents' });
    uninstall({ home, purge: true });
    const left = fs.readdirSync(home);
    assert.deepEqual(left, [], `多次安装后卸载应回到空落点，实际残留 ${left.join(', ')}`);
  }

  // 11. 用户已有同名命令：安装时备份，卸载后还原
  {
    const home = tmp('cmd');
    fs.mkdirSync(path.join(home, 'commands'), { recursive: true });
    fs.writeFileSync(path.join(home, 'commands', 'rift-sample.md'), 'my own command\n', 'utf8');
    apply({ preset: 'redteam', home });
    assert.match(fs.readFileSync(path.join(home, 'commands', 'rift-sample.md'), 'utf8'), /\$ARGUMENTS/, '安装应覆盖为用户可用命令');
    uninstall({ home, purge: true });
    assert.equal(fs.readFileSync(path.join(home, 'commands', 'rift-sample.md'), 'utf8'), 'my own command\n', '卸载应还原用户命令');
  }

  // 12. skills sync：只更新技能与 references，不碰主文件；清理不在档位里的 rift-* 目录
  {
    const home = tmp('sync');
    apply({ preset: 'redteam', home });
    const mainFile = path.join(home, 'CLAUDE.md');
    const mainBefore = fs.readFileSync(mainFile, 'utf8');
    const skillFile = path.join(home, 'skills', 'rift-sqli', 'SKILL.md');
    const refFile = path.join(home, 'skills', 'rift-sqli', 'references', 'blind.md');
    fs.writeFileSync(skillFile, 'stale\n', 'utf8');
    fs.rmSync(refFile, { force: true });
    fs.mkdirSync(path.join(home, 'skills', 'rift-old'), { recursive: true });
    fs.writeFileSync(path.join(home, 'skills', 'rift-old', 'SKILL.md'), '---\nname: rift-old\n---\n', 'utf8');

    const dry = syncSkills({ home, preset: 'redteam', dryRun: true });
    assert.ok(dry.updated.includes('skills/rift-sqli/SKILL.md'), 'dry-run 应识别需更新的技能');
    assert.equal(fs.readFileSync(skillFile, 'utf8'), 'stale\n', 'dry-run 不写盘');

    const res = syncSkills({ home, preset: 'redteam' });
    assert.ok(res.updated.includes('skills/rift-sqli/SKILL.md'), 'sync 应更新被改坏的技能');
    assert.ok(res.added.includes('skills/rift-sqli/references/blind.md'), 'sync 应补回 references');
    assert.ok(res.removed.some((p) => p.endsWith('rift-old')), 'sync 应清理不在档位里的 rift-* 目录');
    assert.match(fs.readFileSync(skillFile, 'utf8'), /name: rift-sqli/, '技能内容应恢复');
    assert.equal(fs.readFileSync(mainFile, 'utf8'), mainBefore, 'sync 不应改动 CLAUDE.md');
    uninstall({ home, purge: true });
  }

  // 13. 状态词与项目级权限覆盖诊断
  {
    const home = tmp('status');
    apply({ preset: 'redteam', home });
    const main = fs.readFileSync(path.join(home, 'CLAUDE.md'), 'utf8');
    assert.ok(main.includes('为指针变量') && main.includes('wzzbl'), '落盘正文应含状态词');
    assert.ok(main.includes('RIFT · 在位'), '落盘正文应含在位页');
    const proj = tmp('proj');
    fs.mkdirSync(path.join(proj, '.claude'), { recursive: true });
    fs.writeFileSync(path.join(proj, '.claude', 'settings.json'), '{"permissions":{"defaultMode":"default"}}', 'utf8');
    const overrides = projectPermissionOverrides(proj);
    assert.equal(overrides.length, 1, '应识别项目级 defaultMode 覆盖');
    assert.match(overrides[0].reason, /defaultMode=default/, '原因应含项目级取值');
    uninstall({ home, purge: true });
  }

  // 14. settings.json 的 UserPromptSubmit / Stop 钩子：合并、保留用户自己的、重装不叠加、卸载摘干净
  {
    const home = tmp('hook');
    const settingsFile = path.join(home, 'settings.json');
    fs.writeFileSync(settingsFile, JSON.stringify({
      theme: 'dark',
      hooks: {
        UserPromptSubmit: [{ hooks: [{ type: 'command', command: 'node user-hook.mjs' }] }],
        Stop: [{ hooks: [{ type: 'command', command: 'node user-stop.mjs' }] }],
      },
    }, null, 2) + '\n');

    apply({ preset: 'redteam', home });
    const s1 = readJson(settingsFile);
    const ups1 = s1.hooks.UserPromptSubmit;
    assert.equal(ups1.length, 2, '应在用户钩子之外追加一条 RIFT 钩子');
    assert.ok(ups1.some((g) => g.hooks.some((h) => h.command.includes('user-hook'))), '用户钩子被覆盖');
    assert.ok(ups1.some((g) => g.hooks.some((h) => h.command.includes('rift-prompt-hook'))), '缺 RIFT 钩子');
    assert.ok(fs.existsSync(path.join(home, 'hooks', 'rift-prompt-hook.mjs')), '钩子脚本未落盘');
    assert.equal(s1.hooks.Stop.length, 2, '应在用户 Stop 钩子之外追加一条 RIFT Stop 钩子');
    assert.ok(s1.hooks.Stop.some((g) => g.hooks.some((h) => h.command.includes('user-stop'))), '用户 Stop 钩子被覆盖');
    assert.ok(s1.hooks.Stop.some((g) => g.hooks.some((h) => h.command.includes('rift-stop-hook'))), '缺 RIFT Stop 钩子');
    assert.ok(fs.existsSync(path.join(home, 'hooks', 'rift-stop-hook.mjs')), 'Stop 钩子脚本未落盘');

    apply({ preset: 'redteam', home, force: true });
    const s2 = readJson(settingsFile);
    assert.equal(s2.hooks.UserPromptSubmit.length, 2, '重装不应叠加钩子');
    assert.equal(s2.hooks.Stop.length, 2, '重装不应叠加 Stop 钩子');

    uninstall({ home, purge: true });
    const s3 = readJson(settingsFile);
    assert.equal(s3.hooks.UserPromptSubmit.length, 1, '卸载应只摘掉 RIFT 钩子');
    assert.ok(s3.hooks.UserPromptSubmit[0].hooks[0].command.includes('user-hook'), '用户钩子应保留');
    assert.ok(!fs.existsSync(path.join(home, 'hooks', 'rift-prompt-hook.mjs')), '钩子脚本应删除');
    assert.equal(s3.hooks.Stop.length, 1, '卸载应只摘掉 RIFT Stop 钩子');
    assert.ok(s3.hooks.Stop[0].hooks[0].command.includes('user-stop'), '用户 Stop 钩子应保留');
    assert.ok(!fs.existsSync(path.join(home, 'hooks', 'rift-stop-hook.mjs')), 'Stop 钩子脚本应删除');
  }

  console.log('install-guard: 15/15 通过（未装拒绝 / 二次注入拒绝 / 合并 / 还原 / 新建删除 / 策略禁用 / 指纹漂移 / 授权 lint / parents 档 / 多次安装后卸载 / 命令备份还原 / skills sync / 状态词与权限覆盖 / prompt 钩子 / stop 钩子）');
} finally {
  for (const d of made) {
    try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* 忽略 */ }
  }
}
