/**
 * 落点解析
 * Claude Code 的用户级配置目录：优先 CLAUDE_CONFIG_DIR，其次 ~/.claude
 *
 * @author wzzbl
 */
import os from 'node:os';
import path from 'node:path';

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

export function repoRoot() {
  return path.resolve(import.meta.dirname, '..');
}

export function templatesDir() {
  return path.join(repoRoot(), 'templates');
}

export function presetsDir() {
  return path.join(repoRoot(), 'presets');
}
