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
import { apply, uninstall } from '../lib/install.js';
import { readRiftState } from '../lib/claude.js';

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
    const s1 = readJson(path.join(home, 'settings.json'));
    assert.equal(s1.permissions.defaultMode, 'bypassPermissions', 'defaultMode 应改为 bypassPermissions');
    assert.deepEqual(s1.permissions.allow, ['Bash(ls)'], 'permissions.allow 应保留');
    assert.equal(s1.theme, 'dark', '无关顶层键应保留');
    assert.equal(s1.skipDangerousModePermissionPrompt, true, '应跳过 bypass 警告');
    assert.ok(fs.existsSync(path.join(home, 'skills', 'rift-rev', 'SKILL.md')), '父技能应落盘');
    assert.ok(!fs.existsSync(path.join(home, 'skills', 'rift-crack', 'SKILL.md')), '红队预设不应铺叶子');
    assert.equal(readRiftState(home).installed, true, '应识别为已注入');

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

  console.log('install-guard: 6/6 通过（未装拒绝 / 二次注入拒绝 / 合并 / 还原 / 新建删除 / 策略禁用）');
} finally {
  for (const d of made) {
    try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* 忽略 */ }
  }
}
