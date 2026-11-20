/**
 * 落点解析
 * Claude Code 的用户级配置目录：优先 CLAUDE_CONFIG_DIR，其次 ~/.claude
 *
 * @author wzzbl
 */
import os from 'node:os';
import path from 'node:path';

/** 打包成单文件 exe（pkg）时，模板与预设放在 exe 同目录的 resources/ 下 */
export const IS_PACKAGED = Boolean(process.pkg);

/** exe 同目录资源根：开发态 = 仓库根；打包态 = exe 所在目录 */
export function resourceRoot() {
  if (IS_PACKAGED) {
    const exeDir = path.dirname(process.execPath);
    const here = path.join(exeDir, 'resources');
    if (require_exists(here)) return here;
    return exeDir;
  }
  return repoRoot();
}

/** 仓库根：开发态按源码位置推算 */
export function repoRoot() {
  if (IS_PACKAGED) return resourceRoot();
  return path.resolve(import.meta.dirname, '..');
}

function require_exists(p) {
  try {
    return require_fs().existsSync(p);
  } catch {
    return false;
  }
}

// 打包态 import.meta.dirname 指向快照内部路径，资源读取必须走真实磁盘
function require_fs() {
  // eslint-disable-next-line no-undef
  return require('node:fs');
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
  return path.join(repoRoot(), 'templates');
}

export function presetsDir() {
  return path.join(repoRoot(), 'presets');
}
