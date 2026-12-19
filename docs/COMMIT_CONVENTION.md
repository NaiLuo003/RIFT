# 提交规范 · Conventional Commits

基线：**Conventional Commits 1.0.0**（Angular 提交规范的事实标准）。
选它的理由只有一个——工具链认它：commitlint、semantic-release、git-cliff、standard-version、
conventional-changelog、GitHub/GitLab 的类型识别、`cz` 系列交互式提交器，全部开箱识别，
不需要为本项目写适配。

本规范在基线上只加三条约束：**固定 11 个 type**、**标题总长 ≤ 100 / 描述 ≤ 72**、
**breaking 必须显式声明**。其余交给默认行为，保证通用。

---

## 一、格式

```
<type>(<scope>): <subject>
<空行>
<body>
<空行>
<footer>
```

- 只有第一行强制。`scope`、`body`、`footer` 都可省略。
- 标题（第一行）建议 ≤ 72 字符，硬上限 100。
- 标题与 body 之间必须空一行（否则 git 会把整段当标题）。
- **描述可用中文，也可用英文**；同一段历史内保持一致即可。

---

## 二、type（固定 11 个）

| type | 用途 | 版本影响 |
| --- | --- | --- |
| `feat` | 新增功能 | minor |
| `fix` | 修复缺陷 | patch |
| `perf` | 性能优化（不改行为） | patch |
| `refactor` | 重构（不改行为、不修缺陷） | patch |
| `docs` | 文档、注释、README | 不发版 |
| `test` | 测试与夹具 | 不发版 |
| `build` | 构建脚本、依赖、打包配置 | 不发版 |
| `ci` | 流水线配置 | 不发版 |
| `style` | 格式（空格、分号、换行），不改逻辑 | 不发版 |
| `chore` | 杂务：版本号、脚手架、忽略文件 | 不发版 |
| `revert` | 回退某次提交 | 视被回退者而定 |

不引入 `improvement`、`security`、`hotfix` 等非标准 type——它们会让上面那串工具链失配。
安全修复用 `fix`，紧急上线用 `fix` + `Refs:`，需要强调就在 body 里写。

---

## 三、scope（可选）

用小写 kebab-case，一行一个，多个用逗号分隔：

```
feat(cli): 新增 --skills 覆盖技能档位
fix(templates,skills): 修正占位符归属判定
```

本项目的常用 scope：

| scope | 对应 |
| --- | --- |
| `cli` | `bin/rift.js` |
| `lib` | `lib/*`（装配、安装、校验、扫描） |
| `templates` | `templates/` |
| `skills` | `templates/skills/`、`lib/registry.js` 的技能定义 |
| `presets` | `presets/` |
| `detectors` | `detectors/` |
| `scripts` | `enable.bat`、`disable.bat`、`tools/` |
| `test` | `test/` |
| `docs` | `docs/`、`README.md`、`CHANGELOG.md` |

跨模块改动就别写 scope，或写最外层被影响的模块。

---

## 四、subject

- 祈使句，说"做什么"，不说"做了什么"：`新增` / `修正` / `移除`，不要 `新增了`。
- 结尾不加句号。
- 英文全小写开头；中文正常写。
- 不超过 72 字符。
- 不写版本号；版本记录统一放在 `CHANGELOG.md`。

---

## 五、body 与 footer

**body** 讲"为什么"，不讲"改了什么"（改了什么看 diff）。每行 ≤ 100 字符，可分段。

**footer** 支持的键：

| 键 | 用途 |
| --- | --- |
| `BREAKING CHANGE: <说明>` | 不兼容变更，必填（或用标题里的 `!`） |
| `Refs: #12, #15` | 关联 issue |
| `Fixes: #12` | 关闭 issue |
| `Co-authored-by: Name <mail>` | 结对/多人 |

`BREAKING CHANGE` 与 `!` 二选一即可，两者都写更好：

```
feat(cli)!: 移除 --legacy 参数

旧脚本依赖 --legacy 的隐式行为，v2 起改为 --skills none。

BREAKING CHANGE: --legacy 已删除，改用 --skills none|parents|all。
Refs: #42
```

---

## 六、版本映射（SemVer）

| 提交 | 版本 |
| --- | --- |
| 含 `BREAKING CHANGE` 或 `!` | major |
| `feat` | minor |
| `fix` / `perf` / `refactor` | patch |
| 其余 | 不发版（可随下一次一起发） |

版本号单一事实来源是 `package.json`（`lib/render.js` 的 `META.VERSION` 自动读取，勿改回硬编码）。发版改完版本后跑 `npm run check-sync`，校验 CHANGELOG、examples 生成物与版本一致。

---

## 七、示例

正确：

```
feat(cli): 新增 --skills 覆盖技能档位
fix(scan): 按文件身份判定占位符归属，避免误报他人模板
docs(readme): 删除与参考样本的对比章节
refactor(lib): 抽出 resolveIncludes 统一技能档位规则
test(probe): 新增 3 条压缩后续命探针
chore(git): 添加 .gitattributes，统一行尾
fix(bat): disable.bat 在中文路径下还原失败
revert: feat(cli): 新增 --skills 覆盖技能档位

This reverts commit 1a2b3c4.
```

错误与原因：

| 写法 | 问题 |
| --- | --- |
| `update code` | 没有 type，工具链无法分类 |
| `Feat: 新功能` | type 必须小写 |
| `feat 新功能` | 缺冒号 |
| `fix: 修复了一个问题。` | 结尾句号；且"一个问题"没有信息量 |
| `feat: 新增 A、B、C、D、E 五件事` | 一次提交混多个主题，应拆分 |
| `fix: bug` | subject 空洞，等于没写 |

---

## 八、豁免

以下由 git 自动生成，不校验：

- `Merge branch 'x' into 'y'`
- `Revert "..."`（git revert 生成的原始标题）
- 以 `#` 开头的注释行（模板提示）

紧急场景也不要跳过校验（`--no-verify`）——把消息写对只要十秒，跳过校验会让规范失去意义。

---

## 九、工具链

### 1. 提交模板（提示，不阻断）

```bash
git config commit.template .gitmessage
```

之后 `git commit` 不带 `-m` 时会打开带注释的模板。

### 2. commit-msg 钩子（校验，阻断）

```bash
node tools/install-hooks.mjs          # 安装到 .git/hooks/commit-msg
node tools/install-hooks.mjs --check  # 只检查是否已安装
```

钩子调用 `tools/check-commit-msg.mjs`，零依赖，Windows / macOS / Linux 通用。
手动校验某条消息：

```bash
node tools/check-commit-msg.mjs .git/COMMIT_EDITMSG
```

规则与钩子完全一致（type 白名单、标题长度、subject 结尾、breaking 声明）。

### 2.1 pre-commit 钩子（版本 / CHANGELOG 同步，阻断）

`node tools/install-hooks.mjs` 同时安装 `pre-commit`，每次提交前运行：

```bash
node tools/check-sync.mjs
```

它校验：`package.json` 版本 → `CHANGELOG` 当前版本条目 → `examples/*.rendered.md` 头部 →
`examples/README.md` 标注 → 技能生成物。任一漂移直接阻断提交。

版本与记录纪律：

1. 改动行为 → 在 `CHANGELOG.md` 当前版本段补 bullet（新增 / 修复 / 优化 / 破坏性）。
2. 破坏性变更 → 先升 `package.json` 版本（SemVer major），同步 README 顶部、bat 横幅、examples。
3. 每次提交前跑 `npm run check-sync`；已安装 `pre-commit` 时由钩子自动跑。
4. 发版后 `node test/run-probes.js`，再提交。

### 3. commitlint（可选，CI 用）

仓库根有 `commitlint.config.cjs`，与本规范同源。装了依赖的机器或 CI 上：

```bash
npx commitlint --from HEAD~1 --to HEAD
echo "feat(cli): test" | npx commitlint
```

未安装 commitlint 时不报错，文件只是备用配置。

### 4. 自动生成 CHANGELOG（可选）

```bash
npx git-cliff --output CHANGELOG.md
```

`CHANGELOG.md` 现在是手写的，采用自动生成后可改为生成物。

---

## 十、约定小结

1. 一条提交只做一件事；混了就拆。
2. 标题说"做什么"，body 说"为什么"。
3. 破坏性变更必须能只看标题就知道（`!` 或 `BREAKING CHANGE:`）。
4. 类型只用 11 个标准值，不自造。
5. 行为变更必须同步 `CHANGELOG.md`；版本变更同步 README / bat / examples，`pre-commit` 会阻断漂移。
5. 中文可以写，但 type/scope 保持英文。
