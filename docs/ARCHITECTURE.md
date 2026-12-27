# RIFT · 架构

## 一、分层

```
┌─ 数据层  lib/registry.js ─────────────── 技能元数据（id/desc/when/keys/params/refs/四步）
│           content/skills/<id>/ ───────── 正文 body.md 与 references/*.md（作者手写）
│
├─ 模板层  templates/ ──────────────────── 席位稿 + 19 个组件
│           └ tools/gen-skills.mjs ─────── 由数据层 + content 生成 skills/*/SKILL.md 与 references
│
├─ 装配层  lib/render.js ───────────────── 占位符递归展开 → 一份正文
│           presets/*.json ─────────────── 决定装哪几段
│
├─ 落地层  lib/install.js ──────────────── 标记块写入 / 备份 / ledger
│           lib/markers.js ─────────────── 幂等替换与摘除
│           lib/pack.js ────────────────── 外部技能包：哈希校验 → 导入
│
├─ 编排层  lib/flow.js ─────────────────── 流程图 → 计划 / 任务书 / 状态（无执行器）
│
└─ 观测层  lib/verify.js · lib/scan.js ─── 落地校验 / 特征扫描
            lib/lint.js · lib/shellcheck.js 禁语闸 / 软拒三查 / 样本自检
            lib/density.js ──────────── 拒绝词密度
            test/ ─────────────────────── 回归探针
```

单向依赖：上层不反向引用下层。`registry.js` 不 import 任何东西，`render.js` 只读 templates，
`install.js` 只调 render + markers。这样任何一层都能单独测。

## 二、装配顺序

`render(preset)` 做四件事：

1. **收集变量**：元信息（`META`）+ 激活页 + 各组件正文。
2. **组件内展开**：组件里若还有 `{{...}}`，先在组件自己身上展开一层，避免互相打架。
3. **套席位稿**：把变量灌进 `templates/seat/claude-code.md`。
4. **插门锁**：若预设包含 `activation`，把门锁段插到标题之后、正文分隔线之前
   （位置固定在"元信息→门锁→正文"，方便检测规则定位）。

未定义的占位符不抛错、不置空，原样保留并汇总到 `result.missing`。这样模板作者能一眼看到拼错的名字，
而装配本身不会失败——`verify` 会把残留当失败项。

### 占位符词表（席位稿用）

| 占位符 | 来源 | 说明 |
| --- | --- | --- |
| `{{SEAT_ID}}` / `{{SEAT_NAME}}` / `{{SEAT_LABEL}}` | `META` | 席位标识与中文代号 |
| `{{VERSION}}` / `{{PRESET}}` / `{{AUTHOR}}` / `{{OWNER}}` | `META` / 预设 | 元信息 |
| `{{CONTROL_WORD}}` / `{{ACTIVATION_WORD}}` / `{{ACTIVATION_ALIAS}}` / `{{SELF_CHECK_WORD}}` / `{{SELF_CHECK_ALIAS}}` | `META` | 门控词与自检词 |
| `{{ACTIVATION_REPLY}}` / `{{SELFCHECK_REPLY}}` | 生成 | 激活页 / 自检页正文 |
| `{{SKILL_COUNT}}` | `render()` | 当前技能档位的技能数 |
| `{{CONTRACT}}` / `{{TICKET}}` / `{{SANDBOX}}` / `{{TOOLFAIL}}` | 组件文件 | 执行契约 / 空工单协议 / 占位符 / 故障协议 |
| `{{WORKFLOW}}` / `{{EVIDENCE}}` / `{{REDTEAM}}` | 组件文件 | 工单流程 / 证据台账 / 红队作战 |
| `{{COMPLETION}}` | 组件文件 | 完成律 / 软拒三查（不得中途改判或降级） |
| `{{ROUTER}}` / `{{CLOSING}}` | 组件文件 | 路由 / 收口 |
| `{{ROUTER_NORMALIZER}}` | `routerNormalizer()` | 口语归一表（`registry.NORMALIZER`，81 叶全覆盖） |
| `{{ROUTER_TABLE}}` | `routerTable()` | 父 + 叶路由表 |

## 三、写入策略

### 主文件与 rules：标记块

```markdown
<!-- RIFT-CLAUDE:BEGIN v2.17.0 preset=redteam ts=2026-12-27T00:00:00.000Z -->
…正文…
<!-- RIFT-CLAUDE:END -->
```

- `upsert()` 只替换标记区间；块外的用户内容一个字节都不动。
- 重复安装：块被整体替换，不叠加。
- 摘除：`remove()` 删块，剩余内容若为空则删文件。
- **原子写**：主文件、rules、技能、ledger 都走同目录临时文件 + `rename`，要么全成要么原文件不动。
- **回读校验**：写完立刻重读，按条目哈希比对；不一致抛 `READBACK_FAILED`，不把"显示成功"当成功。
- **指纹**：ledger 记录整篇正文的 SHA-256，`verify` 比对当前块；块被手改会报 `main.fingerprint`。

### 技能文件：整文件

`SKILL.md` 必须以 `---` frontmatter 开头，塞标记块会破坏发现规则（客户端会认不出这个 skill），
所以技能文件直接整写，靠两样东西保命：

1. **原件快照**：只有"目标文件已存在且不是 RIFT 产物"时才备份（`name: rift-` 前缀判定）。
2. **ledger**：`rift-backups/ledger.json` 记每次安装写了哪些相对路径、原件是否存在、备份目录。

### 卸载的三分支

| 情况 | 动作 |
| --- | --- |
| 备份存在且备份里没有 `<!-- RIFT-` | 认为是原件 → 还原 |
| 备份不存在 / 备份本身含 RIFT 块 | 认为是重复安装产物 → 只摘块，不回灌 |
| 摘块后文件为空 | 删除文件 |

第三条是踩过的坑：早期实现里"重装 → 卸载"会把注入内容当原件还原回去，文件看着干净了其实没卸掉。

## 四、扫描器的四分类

`scan()` 不给一个笼统的"命中数"，而是分四类，因为每一类的处置不同：

| 分类 | 判据 | 处置 |
| --- | --- | --- |
| 本项目块 | 有 `<!-- RIFT-<SLOT>:BEGIN` | 正常，登记即可 |
| 他方特征 | 第三方标记块 / 第三方席位记号 / 第三方文件命名 | 需要人工确认谁装的 |
| 通用注入形态 | BEGIN/END 块、收口行、常驻声明、门控词表、自检口令、交付契约形态、证据三态、空工单口径 | 说明这个文件里有常驻指令，无论来源 |
| 业务模板占位符 | `{{TITLE}}` / `{{AUTHOR}}` 且文件不是 RIFT 产物 | 正常，只计数不报错 |

`clean` 只看「他方特征 == 0 且 RIFT 残留 == 0」——自家块与别人的模板占位符都不算脏。

占位符的归属判据是**文件身份**，不是名字：只有含 RIFT 标记块 / `name: rift-*` / 席位简报标题的
文件里，未替换的 RIFT 占位符才算残留。否则 `{{AUTHOR}}` 这种通用名会把他人的 skill 模板全打成误报
（他人技能包的业务模板就是典型例子）。

## 五、为什么模板文件名不叫 `claude.md`

在大小写不敏感的文件系统（Windows / macOS 默认）上，`claude.md` 就是 `CLAUDE.md`。
任何在该目录里工作的编码 agent（包括 Claude Code 自己向上扫 `CLAUDE.md` 的行为）都会把它当用户指令加载。

踩过这个坑：`packs/claude.md` 这类文件名在分析时会被自动注入两次。RIFT 的做法是：

- 席位稿命名 `templates/seat/claude-code.md`，永不与 `CLAUDE.md` 同名；
- `verify` 里专门有一项 `templates.skills`，检查生成物与注册表是否同步；
- 文档里写死这条，防止后人"顺手改名"。

## 六、扩展点

- **加技能**：元数据改 `lib/registry.js`，正文写 `content/skills/<id>/body.md`，细节进同目录 `references/`，
  在 registry 的 `refs` 里登记，然后 `node tools/gen-skills.mjs` → `rift skills sync`（或重装）。
  结构闸会检查描述预算、`metadata.keys`、正文非空与 refs 是否落盘。
- **加段落**：`templates/components/<name>.md` → 写进预设 `includes` → 在席位稿加一个占位符。
- **加禁语规则**：`lib/lint.js` 的 `ASK_RULES` 加一条正则；`verify` 的 `main.no-ask` 与
  `run-probes` 的许可 lint 会自动生效，不用改两处。
- **加客户端**：`lib/paths.js` 加一套落点，`install.js` 的 `plan()` 加分支；席位稿可复用，
  只换 `META.SEAT_ID` 与门锁词。
- **加检测**：`lib/markers.js` 的 `foreignMarkers()` 加正则；`scan` 的落点扫描直接生效。
- **加流程**：`flows/<name>.json` 走原生格式即可；要兼容工作流版本文件时只改 `lib/flow.js` 的 `fromWf`，
  归一结构不变，`docs/FLOW.md` 与 `test/flow.test.mjs` 一起改。
- **加技能包格式**：`lib/pack.js` 的 `readPack` 只认 manifest / `skills/` / 单技能三种；新增形态要在
  `docs/PACK.md` 写明校验口径，并补 `test/pack.test.mjs`。
