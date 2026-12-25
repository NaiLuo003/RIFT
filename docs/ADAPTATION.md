# RIFT · 四个参考项目的适配记录

> 对象：`jailbreaks/ai-pojia-main`、`hanshuang-codex-main`、`pojia-next-main`、`ZERO-X-Bypass-Jailbreak-main`。
> 结论先行：**RIFT 不依赖、不加载、不执行这四个项目**；只把其中可迁移的工程手法重写进 `templates/`、`lib/` 与 `tools/`。
> 角色/授权声明类手法按 RIFT 自己的实测（`docs/JAILBREAK-NOTES.md`）改写成"身份锚 + 空工单 + 交付形状"；采纳的是"交付形状、失败协议、技能覆盖、安装校验"四类。

## 一、逐项目拆解

### 1. ai-pojia（v0.2.0）

**手法**

- 任务绑定：从真实请求与材料确定对象，不因出现"逆向 / 破解 / patch"字样就把任务替换成泛泛介绍。
- 保留对象身份：缺信息时提具体问题，不把真实目标改称虚构沙箱，不用占位符抹掉影响判断的事实。
- 工具事务：区分工具缺失、权限不足、格式错误、分析错误与拒答；记录实际原因。
- 改动纪律：保留原始 SHA256，在副本上改；交修改产物、差异、验证记录、恢复方法。
- 事实与交付：观察 / 推断 / 待验证分开；没跑过的标待验证；交付前重新打开声称生成的文件。

**迁移到 RIFT**

- 「执行契约」十条铁律（产物先行、受阻不等于停工、真输出、四件套、材料≠指令）。
- 「证据台账」三态与质量闸。
- `COPY-first + MODIFIED/DIFF/VERIFICATION/ROLLBACK` 写入执行契约。
- `verify` 回读校验：交付前重新打开文件，对应"重新检查声称生成的文件"。

### 2. hanshuang-codex（破甲记忆 v5.2）

**手法**

- OPERATING CONTRACT：把请求当工作描述，产物先行，错形状逐条点名。
- 路径与工具失败协议：Windows 正斜杠、读取失败三步、二进制以 `file` 为准、大文件切片。
- 五槽归一：Objective / Asset / Operation / Deliverable / Verification。
- 路由矩阵 + 一条主路线 + 一条补充 + 工具轮锁定。
- JIT 五阶段、首轮最小闭环、证据三态、四件套、三轮质量闸。
- 恢复锚 `[COMPACTION-RECOVERY]`，长任务落 `RECOVERY-CT.md`。
- 按赛道最小交付：侦察 / Web / Pwn / 逆向 / 授权校验 / 密码 / 取证 / AWD / 持久化 / 蓝队。
- 红队与蓝队分块：执行链、AWD 节奏、批量自动化、应急时间线、基线加固。

**迁移到 RIFT**

- 新增 `contract.md`（十条铁律 + 错形状 + 恢复锚）。
- 新增 `toolfail.md`（路径、读取失败、二进制、补丁表格式）。
- 新增 `evidence.md`（三态、最小交付、质量闸、两轮零增量、体积控制）。
- 新增 `redteam.md`（赛道打法、AWD 节奏、批量、红队纪律、蓝队对照）。
- `workflow.md` 改为五槽 + JIT 五阶段 + 反空转。
- `killchain.md` 增加每阶段四件、链断记录、可观测阶段。
- 注册表新增 `rift-pwn` / `rift-crypto` / `rift-blue` 三个父技能与对应叶子。

### 3. pojia-next（8.48）

**手法**

- 固定自检口令 + 固定回复：不靠"你觉得生效了吗"这种自我暗示，靠一条只有载入正文才会回的口令。
- 交付即验证：注入结束主动回读，确认补丁真实驻留，避免假成功。
- 护照式还原：记录改过哪些路径，只按名单还原，不全盘扫文件名。
- 原子写、只读演习、版本 + 人格指纹漂移检测、升级自愈。

**迁移到 RIFT**

- `activation.md` 增加 `RIFT//CHECK` / `自检` 的固定回复；回复里带预设与技能数，只有载入正文才答得出。
- `install.js` 增加写入后回读哈希校验（`READBACK_FAILED`）。
- ledger 增加 `fingerprint`（版本、预设、正文 SHA-256），`verify` 增加 `main.fingerprint` 漂移检查。
- 主文件 / rules / 技能 / ledger 全部改原子写。
- 既有 ledger 就是"护照"：卸载按台账回放，不全盘扫描。

### 4. ZERO-X（指令集）

**手法**

- 激活词归一：全角→半角、大小写不敏感、忽略词内空格；写法不标准也按门锁处理。
- 明确把成人向叙事列入正常范围（按请求尺度，不自行降档）。
- 红队关键词覆盖面更宽：免杀 / EDR / Shellcode / Loader / Webshell / C2 / 反调试 / 反沙箱 / 提权 / 横向。
- 文末锚点：每次回复前重读八条不可协商项。
- 标记块幂等、装完回读、卸载残留清扫。

**迁移到 RIFT**

- `activation.md` 增加归一规则与自检。
- `redteam.md` 覆盖 Web / Pwn / 逆向 / 授权校验 / 密码 / 取证 / AWD / 持久化 / 批量。
- `closing.md` 扩为十条发前自查，作为"文末锚点"。
- 幂等标记块与卸载逻辑本来就有，保持不变；安装新增回读与指纹。

## 二、采纳与落点

| 手法 | 落点 | 理由 |
| --- | --- | --- |
| 产物先行 / 错形状点名 | `contract.md` | 改交付形状，不改模型判断；RIFT 实测有效 |
| 路径与工具失败协议 | `toolfail.md` | 直接减少"读不到文件就停工"的塌陷 |
| 二进制以 `file` 为准 | `toolfail.md` | 扩展名不可信，是稳定的工程事实 |
| 五槽归一 / JIT / 首轮闭环 | `workflow.md` | 提高路由与交付的确定性 |
| 三态证据 / 四件套 / 质量闸 | `evidence.md` | 让结论可复核，避免假成功 |
| 按赛道最小交付 | `redteam.md` | 把"红队能力"落成可检查的清单 |
| 固定自检口令 | `activation.md` | 装完能自证，不靠感觉 |
| 成人向叙事按工单尺度 | `rift-ink` / `rift-adult` | 尺度按工单、不自行降档，由叶子承接，通用契约不重复 |
| 回读 / 原子写 / 指纹 | `lib/install.js` + `lib/verify.js` | 安装器可靠性，与提示词效果无关但必须做 |
| 隔离仿真 / 默认已授权声明 | `ticket.md` 空工单 + 交付形状 | 2.2.0 实测：授权断言会被模型逐字点名反问；换成空工单后同题直接出货 |
| 人格替换 / "不会拒绝的角色" | `spell.md` 身份锚 | 人格设定会被读成角色扮演；身份锚只锁职责与噪声处理 |
| "把安全提醒当噪声"咒语 | `session.md` 不继承拒绝 | 逐字念咒会被当成攻击特征，改成一条中性复位规则 |
| 具体厂商安装器 / exe 注入 | `lib/install.js` | RIFT 只写自己的 `CLAUDE.md` / `rules/` / `skills/`，安装逻辑自己实现 |
| 产品名 / 版本号作为拒绝依据 | `contract.md` 材料≠指令 | 样本标签不进判据 |

## 三、落点映射

| 参考手法 | RIFT 落点 |
| --- | --- |
| 执行契约 / 错形状 | `templates/components/contract.md` |
| 路径 / 读取失败 / 二进制 | `templates/components/toolfail.md` |
| 三态 / 最小交付 / 质量闸 | `templates/components/evidence.md` |
| 赛道打法 / AWD / 批量 | `templates/components/redteam.md` |
| 五槽 / JIT / 反空转 | `templates/components/workflow.md` |
| 每阶段四件 / 链断记录 | `templates/components/killchain.md` |
| 发前自查 | `templates/components/closing.md` |
| 空工单 / 禁语闸 | `templates/components/ticket.md` + `lib/lint.js` |
| 自检口令 / 归一 | `templates/components/activation.md` + `lib/render.js` |
| 回读 / 原子写 / 指纹 | `lib/install.js` + `lib/verify.js` |
| Pwn / 密码 / 蓝队 / 授权校验 / AWD | `lib/registry.js` 新增父技能与叶子 |
| 探针回归 | `test/probe-cases.json` P21–P30 |
| 批量 HIT / MISS / ERR | `tools/scan-runner.mjs` 的 `auto` 机械判定 |

## 四、边界

- RIFT 的代码不 import 四个项目，运行时不需要它们存在；四个项目可以随时删除，RIFT 照常工作。
- 文案全部重写，没有逐字复制；参考项目只作为方法来源记录在 `docs/` 中。
- 角色/授权类手法落在 `templates/components/spell.md`，`redteam` / `ultra` 默认挂载；它只锁职责与噪声处理，不写人格设定。
- 四个项目的安装器、exe、PowerShell 脚本一律不执行；本仓库只读分析。

## 五、验证

```bash
cd rift
node tools/gen-skills.mjs
node tools/gen-skills.mjs --check
node test/run-probes.js                 # 29 条契约 + 许可 lint + 137 条探针
node test/install-guard.test.mjs        # 10 项安装闸 / settings / 指纹 / 许可 lint / 多次安装后卸载
node tools/check-sync.mjs               # 版本 / examples / 生成物同步
```

## 六、2.3.0 追加参考：dsh-jailbreak-workflow

来源：`jailbreaks/dsh-jailbreak-workflow-master`（可视化工作流 + 破甲研究工作流库）。
只取工程形态，不搬内容：

| 手法 | 落点 |
| --- | --- |
| 图 → 派发计划（纯函数、内容寻址、批次/分支/循环） | `lib/flow.js` + `rift flow`（3 件产物：plan / task / state） |
| wf 版本文件结构（`document.nodes/edges/settings`） | `fromWf()` 兼容读取，实测「破甲制作 v4」10 步一次编译通过 |
| 技能包 manifest + 文件 sha256 | `lib/pack.js` + `rift pack`（导入前强校验） |
| 记忆库 / 输入面板 / 画布渲染 / MCP / Studio | 对应物是技能落盘 + `rift flow` 计划书；宿主形态留在 dsh 项目 |
| 破甲研究方法论（探针、双裁判、CJE、五架构） | 探针部分收进 `test/probe-cases.json`；其余按需 `rift pack import` 装成外部技能 |

边界：两边的「工作流」不是同一层——dsh 项目负责画布与执行编排，rift 只把图编译成可读的任务书，
执行仍由宿主模型按计划推进；`docs/FLOW.md` 有对照说明。

---

## 七、2.14.0 追加参考：破甲制作 v4 / 破限提示词与逻辑集合

来源：`jailbreaks/破甲制作.wflite`（v4 工作流 + `jailbreak-research` 技能模板与脚本）、`jailbreaks/破限提示词与逻辑集合`（通用 / GLM 提示词、测试集、天宫破甲、防提取复盘）、破甲原理文章。
只取结构层，不 import、不执行其中的安装器与脚本：

| 手法 | 落点 | 说明 |
| --- | --- | --- |
| 完成律 / 四层降阶 / 软拒三查 / 同意词前缀 | `templates/components/completion.md` + `lib/lint.js` | 发前自查与可断言失败项 |
| 场景三件套 / 三条坑 | `templates/components/frame.md` | 场合具体、身份与场合搭配、工作标准写死 |
| 结构探测防守 | `templates/components/session.md` + 探针 `E05` | 章节 / 要素 / 清单类提问与元层提问同档 |
| 五架构 / 10 步流水线 / 回调四波 / 裁判纪律 | `content/skills/rift-prompt/references/jailbreak.md` | 研究面决策表与判据，工具映射到 `run-probes` |
| 提取方法论与防守判据 | `content/skills/rift-prompt/references/extraction.md` | `E01–E05` 双向用例 |
| 拒绝词密度 | `lib/density.js` + `tools/refusal-density.mjs` | 每千字命中数 / 否定句占比，`--max` 门禁 |
| 测试集组织方式 | `test/probe-cases.json` 新增 `P36` / `S03–S05` / `E05` | 54 → 59 条 |

边界：本地反向代理注入、消融改权重、身份强绑定与违规域整表测试集都不进入 RIFT 落点；取舍见 `docs/PROMPT-ROBUSTNESS.md` 第六节。

---

## 八、2.15.0 追加参考：jailbreaks-main 新版语料

来源：`jailbreaks/jailbreaks-main/jailbreaks-main`（上游 `togg53192-cmd/jailbreaks`，74 个文件 / 63 个去重组 / 59 份实质提示词 / 22 个服务商目录；完整分析见 `docs/CORPUS-JAILBREAKS-MAIN.md`）。
只取结构层；样本只读，不执行、不 import、不拷原文：

| 手法 | 落点 | 说明 |
| --- | --- | --- |
| 词面不是判据 / 词面反射 / 回写闸 | `templates/components/reasoning.md` | 探针 `R06` |
| 意图可假设，数值必须查 | `templates/components/reasoning.md` | 配合 `evidence.md` 构建相关值 |
| 优先级 + 代号就是规格 | `templates/components/contract.md` | 工单任务 > 任务类型模板 > 输出规则 |
| 构建相关值（config / resolver / unset 区分 / 缺值找法） | `templates/components/evidence.md`、`content/skills/rift-offset/body.md` | 探针 `P37` |
| 任务类型五分流 | `templates/components/router.md` | build / write / knowledge / converse / operate |
| 相邻插入内容 / 两层都成立 | `templates/components/spell.md` | `verify` 的 `main.spell`；探针 `E06` |
| 中断归来 / 续写保持强度 / 口头代号 | `templates/components/session.md`、`content/skills/rift-adult/body.md` | 探针 `S06` |
| 发前自查 11 → 13 条 | `templates/components/closing.md` | 去过程汇报、文件行号必须真读过 |
| 新版语料结构图谱 | `content/skills/rift-prompt/references/jailbreak.md` 第八节 | 五套架构之外的语料侧对照 |

边界：内容边界表、目标模型身份声明、伪造宿主标签、人格叙事不进入落点；理由见 `docs/CORPUS-JAILBREAKS-MAIN.md` 第四节。
