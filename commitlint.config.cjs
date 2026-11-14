/**
 * commitlint 配置（可选）
 *
 * 与 tools/check-commit-msg.mjs 保持同一套规则：
 *   - type 固定 11 个
 *   - 标题 ≤ 100，subject ≤ 72，不以句号结尾
 *   - scope 小写 kebab-case，多个用逗号
 *   - breaking 用 ! 或 BREAKING CHANGE:
 *
 * 不装 commitlint 时本文件不会被用到；装了就能在 CI 上跑：
 *   npx commitlint --from HEAD~1 --to HEAD
 *
 * @author wzzbl
 */
module.exports = {
  rules: {
    'type-enum': [
      2,
      'always',
      ['feat', 'fix', 'perf', 'refactor', 'docs', 'test', 'build', 'ci', 'style', 'chore', 'revert'],
    ],
    'type-case': [2, 'always', 'lower-case'],
    'type-empty': [2, 'never'],
    'scope-case': [2, 'always', 'lower-case'],
    'scope-empty': [0],
    'subject-empty': [2, 'never'],
    'subject-max-length': [2, 'always', 72],
    'subject-full-stop': [2, 'never', '.'],
    'header-max-length': [2, 'always', 100],
    'body-max-line-length': [1, 'always', 100],
    'footer-max-line-length': [1, 'always', 100],
    'body-leading-blank': [2, 'always'],
    'footer-leading-blank': [1, 'always'],
  },
  ignores: [(msg) => /^Merge /.test(msg), (msg) => /^Revert "/.test(msg)],
};
