#!/usr/bin/env node
/**
 * 安装 / 检查 / 卸载 git 钩子（零依赖，Windows / macOS / Linux 通用）
 *
 *   node tools/install-hooks.mjs          安装 commit-msg + pre-commit + commit.template
 *   node tools/install-hooks.mjs --check  只检查当前状态
 *   node tools/install-hooks.mjs --remove 卸载钩子
 *
 *   commit-msg：把提交信息交给 tools/check-commit-msg.mjs 校验
 *   pre-commit：跑 tools/check-sync.mjs，阻断版本 / CHANGELOG / examples / 技能生成物漂移
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const argv = process.argv.slice(2);
const checkOnly = argv.includes('--check');
const remove = argv.includes('--remove');

function sh(cmd, args, opts = {}) {
  return execFileSync(cmd, args, { encoding: 'utf8', ...opts }).trim();
}

let root;
try {
  root = sh('git', ['rev-parse', '--show-toplevel']);
} catch {
  console.error('不在 git 仓库里。先执行 git init，或切到仓库目录。');
  process.exit(2);
}

const hooksDir = path.join(root, '.git', 'hooks');
const hookFile = path.join(hooksDir, 'commit-msg');
const preCommitFile = path.join(hooksDir, 'pre-commit');
const template = path.join(root, '.gitmessage');
const hookBody = [
  '#!/bin/sh',
  '# RIFT commit-msg hook：校验提交信息是否符合 Conventional Commits',
  '# 卸载：node tools/install-hooks.mjs --remove',
  'root="$(git rev-parse --show-toplevel)"',
  'exec node "$root/tools/check-commit-msg.mjs" "$1"',
  '',
].join('\n');
const preCommitBody = [
  '#!/bin/sh',
  '# RIFT pre-commit hook：版本 / CHANGELOG / examples / 技能生成物必须同步',
  '# 卸载：node tools/install-hooks.mjs --remove',
  'root="$(git rev-parse --show-toplevel)"',
  'exec node "$root/tools/check-sync.mjs"',
  '',
].join('\n');

const readHook = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : null);
const current = () => readHook(hookFile);
const preCommitCurrent = () => readHook(preCommitFile);

const installed = current();
const templateSet = (() => {
  try {
    return sh('git', ['config', '--local', '--get', 'commit.template'], { cwd: root });
  } catch {
    return null;
  }
})();

if (checkOnly) {
  const ok = installed === hookBody;
  const preOk = preCommitCurrent() === preCommitBody;
  console.log(`仓库：${root}`);
  console.log(`commit-msg 钩子：${installed === null ? '未安装' : ok ? '已安装（内容一致）' : '已存在但内容不同'}`);
  console.log(`pre-commit 钩子：${preCommitCurrent() === null ? '未安装' : preOk ? '已安装（内容一致）' : '已存在但内容不同'}`);
  console.log(`commit.template：${templateSet ?? '未设置'}`);
  process.exit(ok && preOk && templateSet ? 0 : 1);
}

if (remove) {
  if (installed !== null) fs.rmSync(hookFile, { force: true });
  if (preCommitCurrent() !== null) fs.rmSync(preCommitFile, { force: true });
  try {
    sh('git', ['config', '--local', '--unset', 'commit.template'], { cwd: root });
  } catch {
    /* 没设置过就算了 */
  }
  console.log(`已移除 ${path.relative(root, hookFile)}、${path.relative(root, preCommitFile)} 与 commit.template 配置`);
  process.exit(0);
}

fs.mkdirSync(hooksDir, { recursive: true });
fs.writeFileSync(hookFile, hookBody, { mode: 0o755 });
fs.writeFileSync(preCommitFile, preCommitBody, { mode: 0o755 });
try {
  fs.chmodSync(hookFile, 0o755);
  fs.chmodSync(preCommitFile, 0o755);
} catch {
  /* Windows 上无意义，忽略 */
}

if (fs.existsSync(template)) {
  sh('git', ['config', '--local', 'commit.template', path.relative(root, template)], { cwd: root });
}
// 仓库内统一 LF，避免 Windows 上 checkout 后又变成 CRLF 的歧义
sh('git', ['config', '--local', 'core.autocrlf', 'false'], { cwd: root });

console.log(`已安装 ${path.relative(root, hookFile)}`);
console.log(`已安装 ${path.relative(root, preCommitFile)}`);
console.log(`commit.template：${fs.existsSync(template) ? path.relative(root, template) : '（.gitmessage 不存在，跳过）'}`);
console.log('自检：node tools/install-hooks.mjs --check');
