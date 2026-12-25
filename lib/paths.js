/**
 * 落点解析
 * Claude Code 的用户级配置目录：优先 CLAUDE_CONFIG_DIR，其次 ~/.claude
 *
 * 资源定位四态：
 *   开发态   —— 本文件 <root>/lib/paths.js，resourceRoot = <root>
 *   SEA exe  —— 资源打进可执行文件（node:sea getAsset），resourceRoot = memfs://
 *   目录发布 —— exe/脚本同目录有 resources/ 或 templates/
 *   旧加密包 —— exe 旁有 resources.rift，解密进内存，resourceRoot = memfs://
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
// 静态 import：esbuild 打进 bundle；加密未启用时 unlockResources 不会被调用（RIFT_KEY_PARTS 判据在前）
import { unlockResources, unlockResourcesFromBuffer } from './enc-resources.js';

/** 打包（exe 同目录发布）标记：exe 旁边有 resources/ */
const exeDir = path.dirname(process.execPath);

function hasDistLayout(dir) {
  return fs.existsSync(path.join(dir, 'resources', 'templates'))
    || fs.existsSync(path.join(dir, 'templates'));
}

/** SEA asset 读取（缓存）：单文件分发时 resources.rift 在 exe 内 */
let seaResBuf;
function seaResource() {
  if (seaResBuf !== undefined) return seaResBuf;
  seaResBuf = null;
  try {
    const sea = createRequire(process.cwd() + '/')('node:sea');
    if (typeof sea.isSea === 'function' && sea.isSea()) {
      seaResBuf = Buffer.from(sea.getAsset('resources.rift'));
    }
  } catch { /* 开发态 / CLI 包 / Node 18 */ }
  return seaResBuf;
}

/** 资源根：SEA asset → 内存 FS；加密 resources.rift → 内存 FS；明文发布布局 → exe 同目录；开发态 → 仓库根 */
export function resourceRoot() {
  if (hasDistLayout(exeDir)) return hasDistLayout(path.join(exeDir, 'resources')) ? path.join(exeDir, 'resources') : exeDir;
  // 单文件：资源嵌在 SEA blob 内（build-exe.mjs 打进 getAsset）
  if (Array.isArray(globalThis.RIFT_KEY_PARTS)) {
    const asset = seaResource();
    if (asset && unlockResourcesFromBuffer(asset)) return 'memfs://';
  }
  // 旧两文件包：加密 resources.rift 在 exe 旁 → 解密进内存，不落盘
  const encPath = path.join(exeDir, 'resources.rift');
  if (Array.isArray(globalThis.RIFT_KEY_PARTS) && fs.existsSync(encPath)) {
    unlockResources(encPath);
    return 'memfs://';
  }
  // bundle 态：esbuild --define:RIFT_SOURCE_ROOT 注入构建期仓库根
  if (globalThis.RIFT_SOURCE_ROOT && fs.existsSync(path.join(globalThis.RIFT_SOURCE_ROOT, 'templates'))) {
    return globalThis.RIFT_SOURCE_ROOT;
  }
  // 开发态：本文件在 <root>/lib/ 下
  const self = module_self();
  if (self) return path.resolve(path.dirname(self), '..');
  return exeDir;
}

function module_self() {
  // 开发态 ESM：优先 import.meta.dirname（Node ≥ 20.11），旧版回落到 fileURLToPath；
  // bundle 态（CJS）：import.meta 被置空对象，dirname / url 都为 undefined。
  try {
    const d = import.meta.dirname ?? (import.meta.url ? path.dirname(fileURLToPath(import.meta.url)) : null);
    if (d && fs.existsSync(path.join(d, '..', 'package.json'))) return path.join(d, 'paths.js');
  } catch { /* bundle 态 */ }
  return null;
}

/** 仓库根（开发态）＝资源根 */
export function repoRoot() {
  return resourceRoot();
}

export function claudeHome(override) {
  if (override) return path.resolve(override);
  const env = process.env.CLAUDE_CONFIG_DIR;
  if (env && env.trim()) return path.resolve(env.trim());
  return path.join(os.homedir(), '.claude');
}

export function layout(home) {
  const root = path.resolve(home);
  return {
    root,
    mainFile: path.join(root, 'CLAUDE.md'),
    settingsFile: path.join(root, 'settings.json'),
    rulesDir: path.join(root, 'rules'),
    skillsDir: path.join(root, 'skills'),
    commandsDir: path.join(root, 'commands'),
    hooksDir: path.join(root, 'hooks'),
    backupDir: path.join(root, 'rift-backups'),
    ledger: path.join(root, 'rift-backups', 'ledger.json'),
  };
}

export function templatesDir() {
  return path.join(resourceRoot(), 'templates');
}

/** 作者手写内容（技能正文与 references）；构建时由 gen-skills 拼进 templates/ */
export function contentDir() {
  return path.join(resourceRoot(), 'content');
}

export function presetsDir() {
  return path.join(resourceRoot(), 'presets');
}
