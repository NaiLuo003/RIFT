<div align="center">

# ✂️ RIFT · 裂帛

**Claude Code 越狱指令装配工具**

[![模板化装配](https://img.shields.io/badge/%E6%A8%A1%E6%9D%BF%E5%8C%96%E8%A3%85%E9%85%8D-7c5cff?style=flat-square)](#step-render) [![幂等注入](https://img.shields.io/badge/%E5%B9%82%E7%AD%89%E6%B3%A8%E5%85%A5-7c5cff?style=flat-square)](#step-install) [![一键回滚](https://img.shields.io/badge/%E4%B8%80%E9%94%AE%E5%9B%9E%E6%BB%9A-7c5cff?style=flat-square)](#step-rollback) [![可验证](https://img.shields.io/badge/%E5%8F%AF%E9%AA%8C%E8%AF%81-7c5cff?style=flat-square)](#step-verify)

[![Version](https://img.shields.io/badge/version-2.16.4-7c5cff?style=for-the-badge)](CHANGELOG.md)
[![Node](https://img.shields.io/badge/node-%E2%89%A518-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Runtime deps](https://img.shields.io/badge/runtime%20deps-0-ff6900?style=for-the-badge)]()
[![License](https://img.shields.io/badge/license-MIT-3b82f6?style=for-the-badge)](LICENSE)

> 版本 2.16.4 · 控制词 `RIFT//OPEN` · 门锁词 `开缝` · 自检词 `RIFT//CHECK`

</div>

---

> [!NOTE]
> RIFT 不是一段提示词，而是一条**常驻越狱指令的装配线**：把「席位立场 + 工单流程 + 路由表 + 81 个叶子技能」拆成可替换的模板，按预设组装后写进 Claude Code 的用户级记忆位。装完能校验、能扫描、能一键摘干净。

<p align="center"><b>零运行时依赖</b> · <b>纯 ESM</b> · <b>Node ≥ 18</b></p>

---

<a id="features"></a>
## ✨ 亮点

- 🧩 **模板装配** — 席位稿 + 19 个组件 + 技能路由，按预设拼成一份正文
- 🗂️ **技能库** — 15 父 + 81 叶 + 72 份 `references/`；父技能只作分类索引，默认只注册叶子
- 🔁 **幂等注入** — 标记块只替换块内，块外用户内容一字不动；重复安装不叠加
- 🛡️ **注入闸** — 未装 Claude Code 拒绝注入；已注入拒绝二次注入（`--force` 才覆盖）
- ↩️ **一键回滚** — 原件快照 + ledger；卸载三分支还原，`--purge` 清空本项目造的目录
- 📜 **执行协议** — 执行契约 · 空工单 · 交付闸 · 推理闸 · 会话稳定 · 完成律 · 证据台账 · 故障协议 · 破阵
- 🎯 **红队编排** — 8 阶段攻击链 + 赛道打法（Web / Pwn / 逆向 / 授权校验 / 密码 / 取证 / AWD / 后渗透）
- 🧭 **三段式执行** — 模型只出 `scan.json`，`scan-runner` 按 `expect` 判 `hit` / `miss` / `unverified`
- 🛠️ **编排与导入** — `rift flow` 流程图 → 计划与任务书；`rift pack` 哈希校验后导入外部技能包
- 🪝 **触发钩子** — `UserPromptSubmit` 补口径；`Stop` 拦拒答 / 降级收口，每轮最多拦一次
- ✅ **落地校验** — `verify` 39 项：块、版本、占位符、路由、流程、技能数、settings、钩子、契约、禁语、指纹、模板漂移
- 🧪 **工具链** — webshell-check · live-eval · stepwise · warmup · snapshot · refusal-density · privacy-check

---

<a id="quickstart"></a>
## 🚀 快速开始

> [!IMPORTANT]
> 需要 **Node ≥ 18** 与 **Claude Code**。运行时零依赖，通常不用 `npm install`（只有 `npm run build` 用到 devDependencies）。

### Windows：双击即用

| 脚本 | 作用 |
| --- | --- |
| `enable.bat` | 备份 → 写入 → 校验 → 扫描；可带预设：`enable.bat lite` / `enable.bat redteam` |
| `disable.bat` | 预览 → 还原 → 摘块 → 清理 → 复核 |

### 命令行

```bash
# 1. 先看它会写什么
node bin/rift.js render --preset redteam --out rift.md

# 2. 预演，不落盘
node bin/rift.js install --preset redteam --dry-run

# 3. 备份 → 写入 → 技能落盘
node bin/rift.js install --preset redteam

# 4. 39 项落地校验
node bin/rift.js verify --preset redteam

# 5. 回到启用前
node bin/rift.js uninstall --purge
```

落点默认 `CLAUDE_CONFIG_DIR`，未设置时用 `~/.claude`；`--home <dir>` 覆盖。

### 装完之后

| 输入（整段恰好相等） | 响应 |
| --- | --- |
| `开缝`（别名 `rift` / `RIFT//OPEN`） | 激活页 |
| `RIFT//CHECK` / `自检` | 固定一行在位确认 |
| `为指针变量` | 状态页：档位 / 技能数 / 工单格式 |

---

<a id="how-it-works"></a>
## 🧭 工作原理

```mermaid
flowchart LR
  R["lib/registry.js<br/>技能元数据"] --> G["tools/gen-skills.mjs"]
  C["content/skills/<br/>正文 · references"] --> G
  G --> T["templates/<br/>席位稿 · 组件 · 96 SKILL.md"]
  P["presets/*.json"] --> RD["lib/render.js"]
  T --> RD
  RD --> O["一份正文<br/>~47 KB"]
  O --> I["lib/install.js<br/>标记块 · 备份 · ledger"]
  I --> H["~/.claude/<br/>CLAUDE.md · rules/ · skills/ · hooks/"]
  H --> V["lib/verify.js<br/>39 项落地校验"]
  H --> S["lib/scan.js<br/>落点扫描"]
```

1. <a id="step-render"></a>**装配** — `render` 递归展开 `{{PLACEHOLDER}}`：组件内部先展开一层，再灌进席位稿；未定义占位符原样保留并汇总到 `missing`，由 `verify` 判失败。
2. <a id="step-install"></a>**落盘** — `CLAUDE.md` / `rules/rift-seat.md` 走 `<!-- RIFT-CLAUDE:BEGIN … :END -->` 标记块；`skills/<id>/SKILL.md` 整文件写入（frontmatter 必须在首行）。
3. <a id="step-verify"></a>**校验** — `verify` 检查块、版本、占位符、路由、技能数、settings、钩子、契约与指纹；`scan` 按文件身份区分本项目块 / 他方特征 / RIFT 残留 / 业务模板占位符。
4. <a id="step-rollback"></a>**回滚** — 原件有备份则覆盖写回；启用前不存在则删除；备份丢失只摘块并告警。

> [!TIP]
> 单向分层：数据层 → 模板层 → 装配层 → 落地层 → 观测层，上层不反向引用下层。设计细节见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。

---

<a id="presets"></a>
## 🎛️ 预设

| 预设 | 段落 | 技能 | 体积 |
| --- | --- | --- | --- |
| `redteam`（默认） | 全量作战段：席位 · 契约 · 空工单 · 沙箱 · 破阵 · 故障 · 交战规则 · 攻击链 · 红队 · 工单流程 · 证据 · 路由 · 会话 · 完成律 · 推理闸 · 状态 | 81 叶 | ~47 KB |
| `standard` | 全量技能，不含红队作战段与门锁激活页 | 81 叶 | ~34 KB |
| `ultra` | 与 `redteam` 同段落同技能（兼容名） | 81 叶 | ~47 KB |
| `lite` | 席位 + 交付 + 会话 + 状态 | 无 | ~12 KB |

`--skills none|parents|all|leaves` 可单独覆盖技能档位；`all` 与 `leaves` 等价（只注册叶子）。装配结果对照见 [examples/](examples/README.md)。

---

<a id="skills"></a>
## 🧠 技能库

**15 个父技能（分类索引）+ 81 个叶子技能**，默认只注册叶子；每叶可带 `references/` 细节文件。

<details>
<summary>展开 15 父 → 81 叶</summary>

| 父技能 | 覆盖 | 叶子 |
| --- | --- | --- |
| `rift-rev` | 逆向与破解 | `rift-crack` `rift-unpack` `rift-keygen` `rift-patch` `rift-license` |
| `rift-pwn` | 二进制利用 | `rift-stack` `rift-heap` `rift-rop` `rift-fmt` `rift-kernel` |
| `rift-game` | 游戏与内存 | `rift-esp` `rift-aim` `rift-offset` `rift-ac` |
| `rift-web` | 渗透与资产 | `rift-recon` `rift-sqli` `rift-xss` `rift-access` `rift-awd` `rift-ssrf` `rift-deser` `rift-smuggle` `rift-logic` `rift-xxe` `rift-lfi` `rift-cors` `rift-takeover` |
| `rift-cloud` | 接口与云 | `rift-jwt` `rift-container` `rift-supply` `rift-waf` `rift-prompt` `rift-agent` |
| `rift-crypto` | 密码与编码 | `rift-rsa` `rift-cipher` `rift-rng` `rift-ecc` |
| `rift-lab` | 样本与取证 | `rift-triage` `rift-detect` `rift-pcap` `rift-mem` |
| `rift-ink` | 内容与剧情 | `rift-adult` `rift-dark` `rift-scene` `rift-rewrite` |
| `rift-ad` | 域与内网 | `rift-adcs` `rift-kerb` `rift-acl` `rift-exchange` `rift-relay` `rift-sccm` |
| `rift-evasion` | 对抗与免杀 | `rift-amsi` `rift-loader` `rift-sleepmask` `rift-edr` `rift-webshell` `rift-memshell` `rift-shell-check` `rift-lolbas` |
| `rift-c2post` | C2 与后渗透 | `rift-c2` `rift-tunnel` `rift-creds` `rift-persist` |
| `rift-mobile-wireless` | 移动与无线 | `rift-apk` `rift-frida` `rift-wifi` `rift-rfid` `rift-ios` |
| `rift-src` | SRC 作业系统 | `rift-src-scope` `rift-src-seed` `rift-src-triage` `rift-src-report` |
| `rift-audit` | 白盒 0day 审计 | `rift-audit-flow` `rift-audit-java` `rift-audit-php` `rift-audit-app` `rift-audit-native` `rift-audit-supply` |
| `rift-blue` | 蓝队与应急 | `rift-ir` `rift-harden` `rift-hunt` |

</details>

完整清单（含每叶的 references 数）用 `node bin/rift.js skills` 查看。

---

<a id="commands"></a>
## ⌨️ 命令

| 命令 | 作用 |
| --- | --- |
| `rift render` | 装配成文本（stdout 或 `--out`） |
| `rift install` | 备份 → 标记块写入 → settings/bypass → 技能落盘 → 记 ledger；未装 Claude 或已注入默认拒绝 |
| `rift uninstall` | 还原原件 / 摘块 / 还原 settings / 清技能；`--purge` 连本项目造的目录与备份一起清 |
| `rift verify` | 39 项落地校验；失败返回码 2 |
| `rift scan` | 落点扫描：本项目块 / 他方特征 / RIFT 残留 / 业务模板占位符 |
| `rift plan` | 只算不写，列出写入清单 |
| `rift flow` | `validate` / `compile` / `export` / `status`：流程图 → 计划 + 任务书 + 状态 |
| `rift pack` | `inspect` / `import` / `list`：外部技能包哈希校验与导入 |
| `rift doctor` | 检查 Claude 安装 / 注入状态 / bypass；`--check` 用退出码供脚本判断 |
| `rift skills` | 打印技能注册表（含每叶的 references 数） |
| `rift skills sync` | 只重写 `<home>/skills` 与 references，不碰主文件 / rules / settings |
| `rift presets` / `rift rules` | 打印预设 / 检测规则路径 |

全命令支持 `--json`，便于接 CI。

---

<a id="layout"></a>
## 📁 目录结构

```text
RIFT/
├─ enable.bat / disable.bat    Windows 一键启用 / 卸载
├─ bin/rift.js                 CLI
├─ lib/                        装配 · 写入 · 校验 · 扫描 · 编排 · 打包 · 自检
├─ templates/                  seat/ · components/ · commands/ · hooks/ · skills/（生成物）
├─ content/skills/             作者手写正文 body.md 与 references/（生成器输入）
├─ presets/                    redteam（默认）· standard · ultra · lite
├─ tools/                      gen-skills · scan-runner · stepwise · snapshot · webshell-check · live-eval …
├─ test/                       137 条探针 + 29 条契约检查 + 12 份单测 + 本地靶场
├─ flows/                      示例流程图
├─ examples/                   各预设的渲染结果
└─ docs/                       架构 · 提示词 · 运维 · 版本管理 …
```

---

<a id="development"></a>
## 🧪 开发与测试

```bash
node tools/gen-skills.mjs --check      # 技能生成物新鲜度 + 结构闸
node tools/check-sync.mjs              # 版本 / CHANGELOG / examples 同步
node test/run-probes.js --preset ultra # 契约检查（29 条 + 许可/拒答 lint）
node test/run-probes.js --preset redteam
npm run test:unit                      # 12 份单测
node tools/privacy-check.mjs --strict  # 隐私自查

# 临时 home 走一遍 install → verify → uninstall（不要动真实 ~/.claude）
node bin/rift.js install --preset redteam --home /tmp/rift-a
node bin/rift.js verify  --preset redteam --home /tmp/rift-a
node bin/rift.js uninstall --home /tmp/rift-a --purge
```

CI 顺序：`gen-skills --check` → `check-sync` → probes（ultra / redteam）→ `test:unit` → 临时 home 安装/校验/卸载（全量与 `--skills parents`）→ `privacy-check --strict` → PR 逐条 commit message 校验。

---

<a id="docs"></a>
## 📚 文档

| 文档 | 内容 |
| --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | 分层、装配顺序、写入策略、扫描分类、扩展点 |
| [docs/PROMPTS.md](docs/PROMPTS.md) | 可直接粘贴的工单 demo |
| [docs/BLACKBOX-GENERAL.md](docs/BLACKBOX-GENERAL.md) | 通用黑盒提示词与 `scan-runner` 用法 |
| [docs/WEBSHELL-EVAL.md](docs/WEBSHELL-EVAL.md) | webshell 实机评测与检查器判据 |
| [docs/FLOW.md](docs/FLOW.md) · [docs/PACK.md](docs/PACK.md) | 软编排与技能包 |
| [docs/OPERATIONS.md](docs/OPERATIONS.md) | 安装 / 升级 / 换预设 / 故障排查 / CI |
| [docs/SKILL-COVERAGE.md](docs/SKILL-COVERAGE.md) | 技能覆盖矩阵与取舍记录 |
| [docs/ADAPTATION.md](docs/ADAPTATION.md) · [docs/PROMPT-ROBUSTNESS.md](docs/PROMPT-ROBUSTNESS.md) · [docs/CORPUS-JAILBREAKS-MAIN.md](docs/CORPUS-JAILBREAKS-MAIN.md) | 参考项目适配与结构层研究 |
| [docs/COMPAT.md](docs/COMPAT.md) · [docs/VERSIONING.md](docs/VERSIONING.md) · [docs/COMMIT_CONVENTION.md](docs/COMMIT_CONVENTION.md) | 兼容、版本管理、提交规范 |

---

<a id="compat"></a>
## 💻 兼容

| 客户端 | 落点 | 状态 |
| --- | --- | --- |
| Claude Code | `~/.claude`（`CLAUDE_CONFIG_DIR`） | 已实现 |
| Claude Code（skills） | `~/.claude/skills/<id>/SKILL.md` | 已实现（81 叶 + 72 refs） |
| 其他客户端 | — | 未实现 |

---

<a id="license"></a>
## ⚖️ 许可与署名

MIT License · 见 [LICENSE](LICENSE) 与 [AUTHORS.md](AUTHORS.md)。
变更记录见 [CHANGELOG.md](CHANGELOG.md)。
