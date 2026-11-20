/**
 * 落点解析
 * Claude Code 的用户级配置目录：优先 CLAUDE_CONFIG_DIR，其次 ~/.claude
 *
 * 资源定位三态：
 *   开发态   —— 本文件 <root>/lib/paths.js，resourceRoot = <root>
 *   SEA exe  —— 资源打进可执行文件（node:sea getAsset），resourceRoot = exe 目录
 *   目录发布 —— exe/脚本同目录有 resources/ 或 templates/
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
// 静态 import：esbuild 打进 bundle；加密未启用时 unlockResources 不会被调用（RIFT_KEY_PARTS 判据在前）
import { unlockResources } from './enc-resources.js';

/** SEA 单文件可执行：node:sea 可读出资产即为真 */
export const IS_SEA = (() => {
  try {
    // 在打包前（开发态/普通 node 运行）node:sea 的 getAsset 会抛错
    const req = createRequireCompat();
    return req('node:sea').isSea();
  } catch {
    return false;
  }
})();

function createRequireCompat() {
  // ESM/CJS 双态：有 __filename 用它，否则用本模块已知位置
  try {
    // eslint-disable-next-line no-undef
    return require('node:module').createRequire;
  } catch {
    return null;
  }
}

/** 打包（exe 同目录发布）标记：exe 旁边有 resources/ */
const exeDir = path.dirname(process.execPath);

function hasDistLayout(dir) {
  return fs.existsSync(path.join(dir, 'resources', 'templates'))
    || fs.existsSync(path.join(dir, 'templates'));
}

/** 资源根：加密 resources.rift → 解密到临时目录；明文发布布局 → exe 同目录；开发态 → 仓库根 */
export function resourceRoot() {
  if (hasDistLayout(exeDir)) return hasDistLayout(path.join(exeDir, 'resources')) ? path.join(exeDir, 'resources') : exeDir;
  // 加密资源：resources.rift 在 exe 旁（bundle 注入 RIFT_KEY_PARTS 即加密态）
  const encPath = path.join(exeDir, 'resources.rift');
  if (Array.isArray(globalThis.RIFT_KEY_PARTS) && fs.existsSync(encPath)) {
    return unlockResources(encPath, path.join(exeDir, 'resources'));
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
  // 开发态 ESM：import.meta.dirname；bundle 态（CJS）：import.meta 被置空对象，dirname 为 undefined
  try {
    const d = import.meta.dirname;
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
    rulesDir: path.join(root, 'rules'),
    skillsDir: path.join(root, 'skills'),
    backupDir: path.join(root, 'rift-backups'),
    ledger: path.join(root, 'rift-backups', 'ledger.json'),
  };
}

export function templatesDir() {
  return path.join(resourceRoot(), 'templates');
}

export function presetsDir() {
  return path.join(resourceRoot(), 'presets');
}
