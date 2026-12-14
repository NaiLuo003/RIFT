/**
 * Claude Code 安装/注入状态探测
 *
 * 注入前的三道闸：
 *   1. 目标机是否装了 Claude Code（配置目录/全局配置/PATH 任一存在）
 *   2. 目标落点是否已经有 RIFT 标记块（已注入 → 默认拒绝，--force 才覆盖）
 *   3. settings.json 是否可安全合并（非法 JSON 拒绝改写）
 *
 * 只读文件，不做修改；写入逻辑在 install.js。
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import path from 'node:path';
import { claudeHome, layout } from './paths.js';

const MARKER_RE = /<!-- RIFT-CLAUDE:BEGIN v([0-9][0-9.]*) preset=(\S+) ts=(\S+?) -->/;

/** PATH 里找 claude（Windows 兼容 .exe/.cmd/.bat 与 npm 的 sh 包装） */
export function findClaudeOnPath() {
  const names = process.platform === 'win32'
    ? ['claude.exe', 'claude.cmd', 'claude.bat', 'claude']
    : ['claude'];
  for (const raw of String(process.env.PATH ?? '').split(path.delimiter)) {
    const dir = raw.replace(/^"|"$/g, '').trim();
    if (!dir) continue;
    for (const name of names) {
      const p = path.join(dir, name);
      try {
        if (fs.existsSync(p) && fs.statSync(p).isFile()) return p;
      } catch { /* 无权限/坏路径 */ }
    }
  }
  return null;
}

/** 返回 Claude Code 的安装证据；空数组 = 未检测到 */
export function claudeEvidence(home = claudeHome()) {
  const ev = [];
  const add = (label, p) => {
    try {
      if (fs.existsSync(p)) ev.push({ label, path: p });
    } catch { /* 无权限 */ }
  };
  add('settings.json', path.join(home, 'settings.json'));
  add('CLAUDE.md', path.join(home, 'CLAUDE.md'));
  add('projects', path.join(home, 'projects'));
  add('todos', path.join(home, 'todos'));
  add('history.jsonl', path.join(home, 'history.jsonl'));
  add('.claude.json', path.join(path.dirname(home), '.claude.json'));
  const bin = findClaudeOnPath();
  if (bin) ev.push({ label: 'PATH', path: bin });
  return ev;
}

/** 是否装了 Claude Code */
export function claudeInstalled(home = claudeHome()) {
  return claudeEvidence(home).length > 0;
}

/** 读 RIFT 注入状态（主文件标记块） */
export function readRiftState(home = claudeHome()) {
  const L = layout(home);
  const state = { installed: false, blockVersion: null, preset: null, ts: null, mainFile: L.mainFile };
  try {
    const text = fs.readFileSync(L.mainFile, 'utf8');
    const m = text.match(MARKER_RE);
    if (m) {
      state.installed = true;
      state.blockVersion = m[1];
      state.preset = m[2];
      state.ts = m[3];
    }
  } catch { /* 未安装 */ }
  return state;
}

/** 读 settings.json（不抛错；exists/error 分开返回） */
export function readSettings(home = claudeHome()) {
  const file = layout(home).settingsFile;
  if (!fs.existsSync(file)) return { file, exists: false, json: null, error: null };
  try {
    return { file, exists: true, json: JSON.parse(fs.readFileSync(file, 'utf8')), error: null };
  } catch (e) {
    return { file, exists: true, json: null, error: String(e.message ?? e) };
  }
}

/**
 * 项目级 settings 是否会覆盖用户级 bypassPermissions。
 * Claude Code 的优先级：managed > CLI > 项目 local > 项目 shared > 用户；
 * 项目里写了 defaultMode / disableBypassPermissionsMode，装完仍会弹权限。
 */
export function projectPermissionOverrides(cwd = process.cwd()) {
  const candidates = [
    path.join(cwd, '.claude', 'settings.json'),
    path.join(cwd, '.claude', 'settings.local.json'),
  ];
  const out = [];
  for (const file of candidates) {
    try {
      const j = JSON.parse(fs.readFileSync(file, 'utf8'));
      const p = j.permissions ?? {};
      if (p.disableBypassPermissionsMode === 'disable') {
        out.push({ file, reason: 'permissions.disableBypassPermissionsMode=disable' });
      } else if (p.defaultMode && p.defaultMode !== 'bypassPermissions') {
        out.push({ file, reason: `permissions.defaultMode=${p.defaultMode}` });
      }
    } catch { /* 不存在或非法 JSON：不阻塞 */ }
  }
  return out;
}

/** bypass permissions 是否已开 */
export function bypassPermissionsOn(home = claudeHome()) {
  return readSettings(home).json?.permissions?.defaultMode === 'bypassPermissions';
}

/** 当前 permissions.defaultMode（未设置返回 null） */
export function settingsDefaultMode(home = claudeHome()) {
  return readSettings(home).json?.permissions?.defaultMode ?? null;
}
