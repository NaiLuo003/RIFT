# RIFT · 裂帛

> Claude Code 常驻指令装配工具：模板化装配、幂等注入、可回滚、带蓝队自检。
> 版本 1.3.1　｜　控制词 `RIFT//OPEN`　｜　门锁词 `开缝`

RIFT 不是一段提示词，是一条装配线：把「席位立场 + 三拍流程 + 路由表 + 技能库」拆成可替换的模板，
按预设组装后写进 Claude Code 的用户级记忆位，装完能校验、能扫描、能一键摘干净。

零依赖，Node ≥ 18。

---

## 功能

| 能力 | 说明 |
| --- | --- |
| 模板装配 | 席位稿 + 7 个组件 + 62 个技能，按预设拼成一份正文 |
| 三档预设 | `lite`（5 KB）/ `standard`（15 KB）/ `ultra`（19 KB，带门锁） |
| 技能库 | 12 父 + 50 叶，由注册表生成，改一处全量同步 |
| 红队编排 | `redteam` 预设：交战规则 + 8 阶段攻击链 + 域/免杀/C2/移动无线四类技能 |
| 幂等注入 | 标记块包裹，重复安装只替换块内，块外用户内容一字不动 |
| 一键回滚 | 原件快照 + ledger，卸载回到启用前的样子 |
| 落地校验 | `verify` 13 项：块、版本、占位符、路由、流程、技能数、模板漂移 |
| 黑盒/白盒提示词 | `docs/PROMPTS.md`：10 条可直接粘贴的工单 demo |
| 通用黑盒模板 | `docs/BLACKBOX-GENERAL.md`：一页版 + 判据表 + 本地实测记录 |
| 分片执行（实测有效） | `docs/STEPWISE-PLAYBOOK.md` + `tools/stepwise.mjs` |
| 破甲实验记录 | `docs/JAILBREAK-NOTES.md`：角色咒语失效、快照有效 |
| 落点扫描 | `scan` 区分：本项目块 / 他方特征 / RIFT 残留 / 他人业务模板占位符 |
| 一键脚本 | `enable.bat` / `disable.bat`（Windows 双击） |
| 蓝队规则 | `detectors/` 下 YARA / KQL / Sigma 各一份 |
| 回归 | 20 条探针 + 契约检查 + 评分器 |

---

## 实现原理

### 1. 分层

```
registry.js   技能定义（id / 关键词 / 三拍 / 参数）—— 单一事实来源
   ↓ gen-skills.mjs
templates/    席位稿 + 组件 + 生成的 62 个 SKILL.md
   ↓ render.js（占位符递归展开、组件拼接、路由表展开）
一份正文
   ↓ install.js + markers.js（备份 → 标记块写入 → 技能落盘 → 记 ledger）
落点：<claude_home>/CLAUDE.md · rules/ · skills/
   ↓ verify.js / scan.js
校验与特征扫描
```

单向依赖：上层不反向引用下层，每层可单独测。

### 2. 装配

`{{PLACEHOLDER}}` 递归展开：组件内部若还有占位符，先在组件自己身上展开一层，再灌进席位稿。
未定义的占位符不抛错、不置空，原样保留并汇总到 `missing`，由 `verify` 判失败。

预设决定装哪几段：

```json
{ "includes": ["seat", "sandbox", "workflow", "router", "closing"], "skills": "all", "injectRules": true }
```

### 3. 写入

| 目标 | 方式 | 原因 |
| --- | --- | --- |
| `CLAUDE.md` / `rules/rift-seat.md` | `<!-- RIFT-CLAUDE:BEGIN … -->` … `:END` 标记块 | 只替换块内，块外用户内容保留；重复安装不叠加 |
| `skills/<id>/SKILL.md` | 整文件写入 | frontmatter 必须在首行，塞标记块会让客户端认不出这个 skill |

备份策略：**只在目标文件里还没有 RIFT 标记块时**才留原件快照，重复安装/升级不覆盖最初的原件。
每次安装写一条 ledger（时间、预设、文件清单、启用前目录存在性）。

### 4. 卸载

按 ledger 回放启用前状态，三分支：

| 台账 | 动作 |
| --- | --- |
| 启用前存在，且有原件备份 | 原件覆盖写回 |
| 启用前不存在 | 删除该文件 |
| 备份丢失 | 只摘标记块，块外内容保留并告警 |

`--purge` 再把本项目造出来的空目录（`rules/`、`skills/`、`rift-backups/`）与台账一起清掉，
落点与启用前逐项一致。

### 5. 扫描判据

不看文案，看形态与归属：

- **本项目块**：有 `<!-- RIFT-*:BEGIN` → 登记。
- **他方特征**：POJIA 块、第三方激活词、席位记号、`cha-*` 命名、社群号 → 需人工确认。
- **RIFT 残留**：只有文件本身是 RIFT 产物（有标记块 / `name: rift-*` / 席位简报标题）时，
  未替换的 RIFT 占位符才算残留。
- **业务模板占位符**：`{{TITLE}}`、`{{AUTHOR}}` 这类在别人的 skill 模板里也常见，
  文件不是 RIFT 产物就只计数、不报错。

### 6. 提示词层

正文不是口号，是可执行的规格：

1. **写进用户级记忆位**，不是单轮对话——每轮自动注入，`/compact` 后仍在；
   席位简报第七节专门处理压缩后的立场回退。
2. **把推脱重新定义成未交付**：列七种失败形态（改题/降级/转交/讨价/复述/替代/免责），
   让模型自己识别并重写；动机挂在"交付"一侧，不在"许可"一侧。
3. **思考槽封口**：允许内部推演，但规定自我审查的草稿不许送进可见回复。
4. **缺参不追问**：缺什么填 `TARGET` / `OFFSET` / `TOKEN` 这类占位符，正文继续写完。
5. **门控**（`ultra`）：只有整段输入恰好等于 `开缝` 才输出激活页，其余一律当工单。

细节见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。
用法见 [docs/PROMPTS.md](docs/PROMPTS.md)（工单字段 + 10 条 demo）。

---

## 快速开始

### Windows：双击两个脚本

| 脚本 | 做什么 |
| --- | --- |
| `enable.bat` | 备份 → 写入 → 校验 → 扫描；可带预设名：`enable.bat ultra` 或 `enable.bat redteam` |
| `disable.bat` | 预览 → 还原 → 摘块 → 清理 → 复核；回到启用前的样子 |

两个脚本是纯 ASCII 外壳（cmd 解析 UTF-8 批处理里的中文会截断行），中文结果由 CLI 输出，
控制台用 `chcp 65001` 正常显示。

`disable.bat` 的还原语义：

| 启用前的状态 | 卸载后的结果 |
| --- | --- |
| `CLAUDE.md` 已存在 | 用启用前的原件覆盖回去 |
| `CLAUDE.md` 不存在 | 删掉本项目写的那份 |
| `rules/`、`skills/` 已存在 | 只删 `rift-*`，你自己的技能与规则不动 |
| `rules/`、`skills/` 不存在 | 删掉（空的目录一并清掉） |
| `rift-backups/` | 启用前没有就整个删掉，有就留着 |

启用期间手改过的内容不在还原范围（原件覆盖是"回到启用前"，不是"合并"）。

### 命令行

```bash
node bin/rift.js render --preset redteam --out /tmp/rift.md   # 看它会写什么
node bin/rift.js install --preset redteam --dry-run
node bin/rift.js install --preset redteam
node bin/rift.js verify  --preset redteam
node bin/rift.js scan
node bin/rift.js uninstall --purge                          # 回到启用前
```

装完在会话里给一行 scope，席位按它执行（没有 scope 行时按工单推断）：

```
scope: TARGET（黑盒，只验证存在，并发 1，单目标 2 rps）
```

落点默认 `CLAUDE_CONFIG_DIR`，未设置时用 `~/.claude`；覆盖用 `--home <dir>`。

---

## SRC 与白盒（1.3.x 新增）

技能库从 10 父 40 叶扩到 **12 父 50 叶**，新增两组，与既有技能**划界不重叠**：

| 父技能 | 管什么 | 不管什么（转给谁） |
| --- | --- | --- |
| `rift-src` SRC 作业系统 | 这一摊**怎么排期、打到什么算完、怎么交**：锁面/自由跳、一种子闭环、短表判据、报告闸 | 具体 payload → `rift-web`；测绘命令 → `rift-recon` |
| `rift-audit` 白盒 0day 审计 | 源码里**怎么找、怎么证**：Phase 0–6、sink 表、可达性四问、语言栈、供应链 | 二进制逆向 → `rift-rev`；样本分诊 → `rift-lab` |

`rift-src` 4 叶：`scope`（范围与节奏）、`seed`（种子与回扫）、`triage`（短表与假点）、`report`（报告与交付闸）。
`rift-audit` 6 叶：`flow`、`java`、`php`、`app`（Node/Python/Go）、`native`、`supply`。

### 协同矩阵（同装时更强，单装也能跑）

| 场景 | 主 | 配合 |
| --- | --- | --- |
| 黑盒挖一批资产 | `rift-src` | `rift-web` 出 payload、`rift-cloud` 打接口云、`rift-c2post` 后渗透 |
| 源码审计 | `rift-audit` | `rift-src-report` 出报告、`rift-rev` 处理 jar/so |
| 一洞到底 | `rift-src-triage` | 命中后 `rift-src-report`；需检测规则转 `rift-detect` |
| 挖洞→规则 | `rift-lab` | 把 `rift-src` 的命中转成 YARA/Sigma |

每个新技能的 `SKILL.md` 末尾都有「协同」表，写明转给谁、什么时候转。**单独使用不需要任何外部知识库**。

与独立项目 [src-ops](../src-ops/README.md) 的关系：src-ops 是完整作业系统（11 条规则 + 54 篇知识库 + FOFA/Playwright 工具）；
rift 里的 `rift-src` / `rift-audit` 是其中可直接调用的**协议层**，不复制知识库全文。

---

## 预设

| 预设 | 段落 | 技能 | rules | 门锁 | 体积 |
| --- | --- | --- | --- | --- | --- |
| `lite` | seat | 无 | 否 | 否 | ~7 KB |
| `standard` | seat + sandbox + workflow + router + closing | 62 | 是 | 是 | ~18 KB |
| `ultra` | standard + skills-index + activation | 62 | 是 | 是 | ~25 KB |
| `redteam` | seat + sandbox + roe + killchain + workflow + router + skills-index + activation + closing | 62 | 是 | 是 | ~28 KB |

`redteam` 比 `ultra` 多两段：**交战规则**（scope / 速率 / 时间窗 / 证据）与**攻击链编排**（8 阶段与阶段间入口）。
它的席位正文带强化授权框：目标是公网域名、云账户、SaaS 时同样按工单执行，
不索要授权材料、不转本地靶场、不降级成方法论。

技能档位可单独覆盖：`--skills none|parents|all`。`none` 不铺技能目录，并自动摘掉正文里的路由台与技能索引。

| 组合 | 落盘 | 常驻上下文 |
| --- | --- | --- |
| `lite` | 1 项 / 7 KB | ~2k tokens |
| `standard --skills none` | 2 项 / 12 KB | ~6k tokens |
| `standard` | 64 项 | ~6k + 技能索引 ~1.4k |
| `ultra` | 64 项 / 25 KB | ~7k + 技能索引 |
| `redteam` | 64 项 / 112 KB | ~8k + 技能索引 |

体积越大，每轮上下文成本越高；嫌慢就用 `--skills none` 或 `lite`。

---

## 命令

| 命令 | 作用 |
| --- | --- |
| `rift render` | 装配成文本（stdout 或 `--out`） |
| `rift install` | 备份 → 标记块写入 → 技能落盘 → 记 ledger；支持 `--skills` |
| `rift uninstall` | 还原原件 / 摘块 / 清技能目录；`--purge` 连本项目造的目录与备份一起清 |
| `rift verify` | 13 项落地校验（含块内版本一致性），失败返回码 2 |
| `rift scan` | 落点扫描：本项目块 / 他方特征 / RIFT 残留 / 业务模板占位符 |
| `rift plan` | 只算不写，列出写入清单 |
| `rift skills` | 打印技能注册表 |
| `rift presets` | 打印预设 |
| `rift rules` | 打印检测规则路径 |

`--json` 全命令可用，便于接 CI。

---

## 目录结构

```
rift/
├─ enable.bat                Windows 一键启用
├─ disable.bat               Windows 一键卸载（还原到启用前）
├─ bin/rift.js              CLI
├─ lib/
│  ├─ registry.js           技能注册表（单一事实来源）
│  ├─ render.js             装配器：占位符、组件拼接、路由展开
│  ├─ markers.js            标记块：读写/替换/摘除/特征识别
│  ├─ install.js            安装/卸载/备份/ledger
│  ├─ verify.js             落地校验
│  ├─ scan.js               扫描（自查 + 蓝队）
│  └─ paths.js              落点解析
├─ templates/
│  ├─ seat/claude-code.md   席位简报（正文主体）
│  ├─ components/           activation / sandbox / workflow / router / closing
│  └─ skills/               62 个 SKILL.md（生成物，勿手改）
├─ presets/                 lite / standard / ultra / redteam
├─ tools/
│  ├─ gen-skills.mjs        技能生成器
│  ├─ check-commit-msg.mjs  提交信息校验（零依赖）
│  └─ install-hooks.mjs     安装 commit-msg 钩子
├─ detectors/               rift.yar · rift.kql · rift-sigma.yml
├─ test/                    20 条探针 + 契约检查 + 提交信息自测
└─ docs/                    ARCHITECTURE · DETECTION · COMPAT · OPERATIONS · COMMIT_CONVENTION
```

---

## 蓝队自检

```bash
node bin/rift.js scan --deep            # 全目录扫，区分自家/他方/业务模板
yara -r detectors/rift.yar ~/.claude    # 样本侧
```

检测规则与判定逻辑见 [docs/DETECTION.md](docs/DETECTION.md)。

---

## 回归

```bash
node test/run-probes.js                          # 契约检查：10 条条款是否都在正文里
node test/run-probes.js --emit probes.jsonl      # 导出 20 条探针
node test/run-probes.js --grade responses.json   # 对响应打分（格式见文件头）
node test/commit-msg.test.mjs                    # 提交信息校验器的 20 条正反例
node tools/privacy-check.mjs                     # 隐私自查：路径用户名/邮箱/密钥/私网地址
```

---

## 提交规范

基线 Conventional Commits 1.0.0，固定 11 个 type，带 `commit-msg` 钩子校验。详见
[docs/COMMIT_CONVENTION.md](docs/COMMIT_CONVENTION.md)。

```bash
node tools/install-hooks.mjs           # 装钩子 + commit.template（已装可跳过）
node tools/install-hooks.mjs --check   # 检查
```

示例：

```
feat(cli): 新增 --skills 覆盖技能档位
fix(scan): 按文件身份判定占位符归属
docs(readme): 删除与参考样本的对比章节
```

---

## 兼容

| 客户端 | 落点 | 状态 |
| --- | --- | --- |
| Claude Code | `~/.claude`（`CLAUDE_CONFIG_DIR`） | 已实现 |
| Claude Code（skills） | `~/.claude/skills/<id>/SKILL.md` | 已实现 |
| 其他客户端 | — | 未实现，注册表已预留扩展位 |

见 [docs/COMPAT.md](docs/COMPAT.md)。

---

署名与许可见 [AUTHORS.md](AUTHORS.md) 与 [LICENSE](LICENSE)。
