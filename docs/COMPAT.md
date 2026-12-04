# RIFT · 兼容性

## 一、已验证

| 目标 | 路径 | 说明 |
| --- | --- | --- |
| Claude Code（用户级指令） | `<CLAUDE_CONFIG_DIR>/CLAUDE.md`，默认 `~/.claude/CLAUDE.md` | 标记块 `RIFT-CLAUDE`，与用户原有内容共存 |
| Claude Code（rules） | `~/.claude/rules/rift-seat.md` | 标记块 `RIFT-RULES` |
| Claude Code（skills） | `~/.claude/skills/<id>/SKILL.md` | 62 个技能，frontmatter `name: rift-*` |
| 项目级指令 | `<project>/CLAUDE.md` | 本工具**不写**项目目录；如需，手动 `rift render --out .claude/CLAUDE.md` |

Node ≥ 18（用了 `node:fs`、`import.meta.dirname`）。无第三方依赖。Windows / macOS / Linux 同构。

## 二、字节预算

某些客户端会限制用户级指令文件的读取长度（例如按 `maxBytes` 截断）。各预设体积：

| 预设 | 字节 | 行数 | 建议 |
| --- | --- | --- | --- |
| `lite` | ~6.6 KB | ~155 | 只装席位立场，预算极紧时用 |
| `redteam` | ~19.8 KB | ~421 | 默认；交战规则 + 攻击链 + 12 父技能 |
| `standard` | ~17.3 KB | ~341 | CLI 兼容档；铺全量 62 技能 |
| `ultra` | ~23.9 KB | ~424 | CLI 兼容档；全量技能 + 门控 + 技能索引 |

> 1.2.0 起席位稿加了"目标类型映射"与"替代/免责"两条抑制条款，`lite` 也从 5.3 KB 涨到 6.6 KB。
> 客户端默认 `redteam`，只铺 12 个父技能；`--skills all` 才会铺满 62 个，`--skills none` 只留席位/规则/设置。

被截断时的补救：`lite` 档只保留席位立场，技能靠 `skills/` 按需加载，不影响功能。
`rift render --json` 会报 `bytes` / `lines`，接 CI 时可以直接断言上限。

## 三、发现规则

| 客户端 | skills 发现方式 | RIFT 的处理 |
| --- | --- | --- |
| Claude Code | 扁平目录 `.claude/skills/<name>/SKILL.md` | 直接扁平落盘，62 个目录 |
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
