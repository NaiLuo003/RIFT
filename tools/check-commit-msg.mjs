#!/usr/bin/env node
/**
 * 提交信息校验器（零依赖）
 *
 *   node tools/check-commit-msg.mjs <消息文件>
 *   node tools/check-commit-msg.mjs .git/COMMIT_EDITMSG
 *
 * 由 .git/hooks/commit-msg 调用；也可手工跑。
 * 规则与 docs/COMMIT_CONVENTION.md、commitlint.config.cjs 一致：
 *   - type 固定 11 个
 *   - 标题 ≤ 100；subject ≤ 72，不以句号结尾
 *   - scope 小写 kebab-case，多个用逗号
 *   - 破坏性变更用 `!` 或 footer 的 `BREAKING CHANGE:`
 *
 * 退出码：0 通过；1 不合规（git 会拒绝这次提交）；2 用法错误。
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import path from 'node:path';

const TYPES = ['feat', 'fix', 'perf', 'refactor', 'docs', 'test', 'build', 'ci', 'style', 'chore', 'revert'];
const HEADER_MAX = 100;
const SUBJECT_MAX = 72;
const BODY_MAX = 100;

const file = process.argv[2];
if (!file) {
  console.error('用法：node tools/check-commit-msg.mjs <消息文件>');
  process.exit(2);
}
if (!fs.existsSync(file)) {
  console.error(`找不到消息文件：${file}`);
  process.exit(2);
}

const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
const lines = raw.split(/\r?\n/);
const content = lines.filter((l) => !l.startsWith('#')).join('\n').replace(/\s+$/, '');
if (!content.trim()) {
  console.error('提交信息为空。');
  process.exit(1);
}

const all = content.split('\n');
const header = all[0].trim();

// git 自动生成的消息放行
if (/^Merge /.test(header) || /^Revert "/.test(header)) {
  process.exit(0);
}

const errors = [];
const warnings = [];
const examples = [
  'feat(cli): 新增 --skills 覆盖技能档位',
  'fix(scan): 按文件身份判定占位符归属',
  'docs(readme): 删除与参考样本的对比章节',
];

const re = /^([a-z]+)(\(([^)]*)\))?(!)?: (.+)$/;
const m = header.match(re);

if (!m) {
  errors.push('标题不符合 `<type>(<scope>): <subject>` 格式（scope 可省略，冒号后半角空格必须有）');
} else {
  const [, type, , scope, bang, subject] = m;

  if (!TYPES.includes(type)) {
    errors.push(`type \`${type}\` 不在白名单：${TYPES.join(' ')}`);
  }

  if (scope !== undefined) {
    const parts = scope.split(',').map((s) => s.trim());
    if (parts.some((p) => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p))) {
      errors.push(`scope \`${scope}\` 需为小写 kebab-case，多个用逗号分隔`);
    }
  }

  if (!subject.trim()) {
    errors.push('subject 为空');
  } else {
    if ([...subject].length > SUBJECT_MAX) errors.push(`subject 超过 ${SUBJECT_MAX} 字符（当前 ${[...subject].length}）`);
    if (/[.。]$/.test(subject)) errors.push('subject 结尾不要加句号');
  }

  if ([...header].length > HEADER_MAX) errors.push(`标题超过 ${HEADER_MAX} 字符（当前 ${[...header].length}）`);

  const hasBodyBreaking = /^BREAKING[ -]CHANGE:/m.test(content);
  if (hasBodyBreaking && !bang) {
    warnings.push('footer 里有 BREAKING CHANGE:，建议标题也加 `!`，便于工具按标题判定版本号');
  }
}

for (let i = 1; i < all.length; i++) {
  const line = all[i];
  if ([...line].length > BODY_MAX) warnings.push(`第 ${i + 1} 行超过 ${BODY_MAX} 字符`);
}

if (errors.length) {
  console.error('\n提交信息不合规：');
  for (const e of errors) console.error(`  ✗ ${e}`);
  console.error('\n参考写法：');
  for (const e of examples) console.error(`  ${e}`);
  console.error(`\n规范：${path.join('docs', 'COMMIT_CONVENTION.md')}`);
  process.exit(1);
}

if (warnings.length) {
  console.warn('提交信息有提示（不阻断）：');
  for (const w of warnings) console.warn(`  ! ${w}`);
}
process.exit(0);
