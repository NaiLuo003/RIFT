# 版本管理

> 单一事实来源：`package.json`。`lib/render.js` 的 `META.VERSION` 直接读它，席位正文、激活页、状态页、示例头部的版本都跟着走。
> 预设另有独立版本（`presets/*.json` 的 `version`），只描述预设内容，不跟包版本绑定。

## 一、SemVer 映射

| 变化 | 版本位 | 例子 |
| --- | --- | --- |
| 破坏已安装状态或既有接口 | **major**（X.0.0） | 标记块/ledger 格式变更、落点路径变更、CLI 命令删除、`--skills` 语义改变、默认预设改变 |
| 新增能力，旧安装可原地升级 | **minor**（0.X.0） | 新叶子、新组件、新预设、新 CLI 命令/参数、新 verify 检查、新探针组 |
| 兼容性修复与内部整理 | **patch**（0.0.X） | 修 bug、修误报、文档、生成物刷新、测试补充、重构 |

`0.x` 阶段（1.0.0 之前）允许 minor 带破坏性变更；`1.0.0` 起按上表严格执行。

## 二、RIFT 的具体触发条件

### 必须升 major

- `<!-- RIFT-CLAUDE:BEGIN -->` / `RIFT-RULES` 标记名或格式变化（旧安装无法识别/卸载）。
- `rift-backups/ledger.json` 结构变化（无法按原值回滚）。
- 落点变化：`CLAUDE.md`、`rules/rift-seat.md`、`skills/<id>/SKILL.md`、`references/` 的位置或布局。
- 删除或改名 CLI 命令/参数；改变 `install` / `uninstall` / `skills sync` 的语义。
- 默认预设或默认技能档位改变（用户不传参时写出的东西变了）。
- 安装/卸载契约变化：二次注入策略、settings 还原方式、退出码含义。

### 升 minor

- 新增技能叶子、组件、预设、探针组、verify 检查项、CLI 子命令或参数。
- 新增文档能力（如 `docs/SKILL-COVERAGE.md`、`docs/PROMPT-ROBUSTNESS.md`）且伴随行为变化。
- 席位新增段落，但不改变门锁/自检/状态词的语义。
- 默认值**新增**（不是改变）：例如给某个已有字段加默认，不影响旧行为。

### 升 patch

- 修 bug、修 lint 误报、修探针评分、修生成器边界。
- 只改文案措辞、示例、README/CLAUDE 文档。
- 重新生成 `templates/skills/`（内容由 registry/content 决定，不改变契约）。
- 只加测试、只重构内部实现。

### 不升版本

- 版本号同步本身、CHANGELOG 排版、示例重生成、格式化、注释。
- 单次提交只改测试或只改文档；随下一次发版一起走。

## 三、预设版本

`presets/*.json` 的 `version` 独立管理：

| 变化 | 版本位 |
| --- | --- |
| 预设名/语义删除或改名 | major |
| `includes` / `skills` / `injectRules` / `lock` 变化 | minor |
| 只改 `description` 文案 | patch |

四个预设应保持同一版本号；`node tools/check-sync.mjs` 会检查这一点。预设版本不参与 `package.json` 校验。

## 四、一次发版的固定动作

```bash
# 1. 改 package.json 的 version（唯一需要手改的版本号）
# 2. CHANGELOG 顶部加 ## X.Y.Z — YYYY-MM-DD 段
# 3. 重生成示例
node bin/rift.js render --preset redteam --out examples/redteam.rendered.md
node bin/rift.js render --preset ultra   --out examples/ultra.rendered.md
node bin/rift.js render --preset lite    --out examples/lite.rendered.md
# 4. 同步 README 顶部、examples/README、bat 横幅、ARCHITECTURE 示例标记
# 5. 校验
node tools/check-sync.mjs
node tools/gen-skills.mjs --check
npm run test:unit
node test/run-probes.js
# 6. 打标签（建议）
git tag -a vX.Y.Z -m "rift X.Y.Z"
```

`check-sync` 会阻断这些漂移：`package.json` ↔ `CHANGELOG` ↔ `examples/*.rendered.md` 头部 ↔
`examples/README.md` ↔ README 顶部 ↔ bat 横幅 ↔ `ARCHITECTURE.md` 示例标记 ↔ 技能生成物 ↔ 预设版本一致性。

## 五、当前版本历史（摘要）

| 版本 | 性质 |
| --- | --- |
| 1.0.0 | 第一个稳定契约：CLI + 安装/卸载 + 标记块 + 技能落盘 |
| 1.4.1 | 1.x 最后一版 |
| 2.0.0 | 破坏性：移除 GUI，默认改 `redteam`，加注入闸与 settings 合并 |
| 2.5.0 | 免杀矩阵与内存马 |
| 2.6.0 | 技能结构改造（叶子注册、content 分层、references） |
| 2.7.0 | 交付闸、状态词、作业四步 |
| 2.8.0 | wiki 缺口分析，9 个新叶子 |
| 2.9.0 | 推理闸、会话稳定、防提取 |
| 2.10.0 | 注入面补齐（WAF/冷门函数/SSTI/NoSQL） |
| 2.11.0 | 81 叶全有正文，7 个新叶子（XXE/LFI/CORS/接管/SCCM/LOLBAS/iOS） |

## 六、已知缺口

- 仓库目前没有 git tag；建议从下一个发版开始按 `vX.Y.Z` 打 annotated tag，把版本与 commit 对上。
- `check-sync` 只校验版本一致性，不校验"这次提交是否该升版本"；这需要按 commit type 判断，暂不自动化。
- 同一天内多次 minor 是允许的（每次是独立能力批次），但应避免把同一批改动拆成多个版本号。
