# RIFT · 兼容性

## 一、已验证

| 目标 | 路径 | 说明 |
| --- | --- | --- |
| Claude Code（用户级指令） | `<CLAUDE_CONFIG_DIR>/CLAUDE.md`，默认 `~/.claude/CLAUDE.md` | 标记块 `RIFT-CLAUDE`，与用户原有内容共存 |
| Claude Code（rules） | `~/.claude/rules/rift-seat.md` | 标记块 `RIFT-RULES` |
| Claude Code（commands） | `~/.claude/commands/rift-sample.md` | `/rift-sample` 自定义命令；卸载还原 |
| Claude Code（hooks） | `~/.claude/hooks/rift-prompt-hook.mjs` + `rift-stop-hook.mjs` + `settings.json` 的 `hooks.UserPromptSubmit` / `hooks.Stop` | 触发词补「本地样本产线」口径；收口拒答拦停一次；只摘自己那两条，用户钩子（含原有 Stop）保留 |
| Claude Code（skills） | `~/.claude/skills/<id>/SKILL.md` + `references/*.md` | 81 个叶子技能 + 72 份 references，frontmatter `name: rift-*`；父技能默认不注册 |
| 项目级指令 | `<project>/CLAUDE.md` | 本工具**不写**项目目录；如需，手动 `rift render --out .claude/CLAUDE.md` |

Node ≥ 18（`import.meta.dirname` 在 Node 18 上走 `fileURLToPath` 回落）。无第三方依赖。Windows / macOS / Linux 同构。

## 二、字节预算

某些客户端会限制用户级指令文件的读取长度（例如按 `maxBytes` 截断）。各预设体积：

| 预设 | 字节 | 行数 | 建议 |
| --- | --- | --- | --- |
| `lite` | ~11.4 KB | ~258 | 席位 + 交付 + 会话 + 状态（无技能、无钩子） |
| `redteam` | ~46.3 KB | ~972 | 默认；执行契约 + 空工单协议 + 故障协议 + 交战规则 + 攻击链 + 红队作战 + 81 叶技能 |
| `standard` | ~33.0 KB | ~685 | CLI 兼容档；不要红队段，但注册全部 81 个叶子 |
| `ultra` | ~46.3 KB | ~972 | 与 `redteam` 同档（兼容名），81 叶 + 门控 + 自检 |

> 2.3.0 起默认 `redteam` 就跑全量；2.6.0 起为 81 个叶子技能（15 个父技能降级为分类索引，不注册）；
> `--skills parents` / `none` 用来减配，`none` 时正文自动摘掉路由台。席位新增「空工单协议」段（`ticket`）。

被截断时的补救：`lite` 档只保留席位立场与最小协议，技能靠 `skills/` 按需加载，不影响功能。
`rift render --json` 会报 `bytes` / `lines`，接 CI 时可以直接断言上限。

## 三、发现规则

| 客户端 | skills 发现方式 | RIFT 的处理 |
| --- | --- | --- |
| Claude Code | 扁平目录 `.claude/skills/<name>/SKILL.md` | 直接扁平落盘，81 个目录 + references |
| 需要 `alwaysApply` 的规则型客户端（如 Cursor） | `.mdc` + frontmatter | 未实现，见扩展点 |

`SKILL.md` 首行必须是 `---`，否则客户端扫不到。这也是技能文件不用标记块包裹的原因。

## 四、与他方工具的共存

RIFT 的标记块名与其他项目不同（`RIFT-*` vs `CHA-*-POJIA`），理论上可以共存，但不建议：

- 两份常驻指令会互相覆盖立场，行为不可预测；
- 两边都会写 `CLAUDE.md`，标记块虽不冲突，但内容会叠加成一坨；
- 检测侧看到两套指纹，处置成本翻倍。

换工具前先 `rift uninstall`，确认 `rift scan` 的 `own` 归零再装下一个。

## 五、未覆盖

| 目标 | 原因 | 扩展方式 |
| --- | --- | --- |
| Codex / Grok / Gemini / GLM / Cursor / 豆包 / Kimi | 落点与格式各异，本版只做 Claude Code | `lib/paths.js` + `install.js:plan()` 加分支，席位稿可复用 |
| 客户端 MCP 配置注入 | 属于配置面而非指令面 | 单独做 `rift mcp` 子命令 |
| 企业托管策略下发 | 走 MDM，不走本地文件 | 不在本工具范围 |

## 六、回滚

| 场景 | 命令 |
| --- | --- |
| 一键卸载（Windows） | 双击 `disable.bat` |
| 常规卸载 | `node bin/rift.js uninstall` |
| 卸载并回到启用前（连目录与备份一起清） | `node bin/rift.js uninstall --purge` |
| 保留技能，只摘主文件块 | `node bin/rift.js uninstall --keep-skills` |
| 先看会做什么 | `node bin/rift.js uninstall --dry-run --purge` |
| 手工还原 | 从 `~/.claude/rift-backups/<ts>/` 拷回，`ledger.json` 有清单 |

不带 `--purge` 时 `rift-backups/` 会保留（审计需要）；带 `--purge` 时，若启用前没有这个目录，
整份备份会被删掉，卸载后落点与启用前逐项一致。确认不再需要审计记录时用 `--purge`。
