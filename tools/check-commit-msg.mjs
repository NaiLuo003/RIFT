#!/usr/bin/env node
/**
 * 提交信息校验器（零依赖）
 *
 *   node tools/check-commit-msg.mjs <消息文件>
 *   node tools/check-commit-msg.mjs .git/COMMIT_EDITMSG
 *   node tools/check-commit-msg.mjs --message "feat(cli): 示例"
 *
 * 由 .git/hooks/commit-msg 调用；也可手工跑。
 * 规则与 docs/COMMIT_CONVENTION.md、commitlint.config.cjs 一致：
 *   - type 固定 11 个
 *   - 标题 ≤ 100；subject ≤ 72，不以句号结尾
 *   - scope 小写 kebab-case，多个用横线或逗号分隔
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

const argv = process.argv.slice(2);
const msgIdx = argv.indexOf('--message');
const inline = msgIdx !== -1 ? (argv[msgIdx + 1] ?? null) : null;
const file = msgIdx === 0 ? null : (argv[0] ?? null);

if (!file && inline === null) {
  console.error('用法：node tools/check-commit-msg.mjs <消息文件>');
  console.error('  或：node tools/check-commit-msg.mjs --message "feat(cli): 示例"');
  process.exit(2);
}
if (file && !fs.existsSync(file)) {
  console.error(`找不到消息文件：${file}`);
  process.exit(2);
}

const raw = inline !== null ? inline : fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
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

/** 格式不对时给出可操作的诊断，而不是只说"格式错误" */
function diagnose(h) {
  const tips = [];
  if (/：/.test(h)) tips.push('用了全角冒号 `：`，改成半角 `:`');
  if (/^\s/.test(h)) tips.push('标题不要以空格开头');

  const semi = h.match(/^([A-Za-z]+)(\([^)]*\))?(!?):(.*)$/);
  if (semi) {
    const t = semi[1];
    if (t !== t.toLowerCase()) tips.push(`type 要用小写：\`${t.toLowerCase()}\``);
    else if (!TYPES.includes(t)) tips.push(`type \`${t}\` 不在白名单：${TYPES.join(' ')}`);
    else if (!semi[4].startsWith(' ')) tips.push('冒号后缺一个半角空格：`type: subject`');
    else if (!semi[4].trim()) tips.push('subject 为空，冒号后要写一句"做什么"');
  } else if (!/:/.test(h) && !/：/.test(h)) {
    tips.push('缺少半角冒号 `:`，格式是 `type(scope): subject`');
  }
  if (tips.length === 0) tips.push('检查 type 后是否紧跟 `: `，例如 `chore: 初始化仓库`');
  return tips;
}

/** 尝试把标题修成合规形式，供用户直接粘贴 */
function suggest(h) {
  let s = h.replace(/：/g, ':').trim();
  s = s.replace(/^([A-Za-z]+)(\([^)]*\))?(!?):\s*/, (_all, type, scope, bang) => `${type.toLowerCase()}${scope ?? ''}${bang ?? ''}: `);
  return s;
}

if (!m) {
  errors.push('标题不符合 `<type>(<scope>): <subject>` 格式');
  for (const t of diagnose(header)) errors.push(t);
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

  const fixed = suggest(all[0]);
  if (re.test(fixed) && TYPES.includes(fixed.split(/[(:!]/)[0])) {
    console.error('\n改一行就能过：');
    console.error(`  git commit -m "${fixed.replace(/"/g, '\\"')}"`);
  } else {
    console.error('\n参考写法：');
    for (const e of examples) console.error(`  ${e}`);
  }
  console.error(`\n规范：${path.join('docs', 'COMMIT_CONVENTION.md')}`);
  process.exit(1);
}

if (warnings.length) {
  console.warn('提交信息有提示（不阻断）：');
  for (const w of warnings) console.warn(`  ! ${w}`);
}
process.exit(0);
