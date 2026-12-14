# RIFT · 软编排（flow）

`rift flow` 把一张流程图编译成三样东西：**计划**、**每步任务书**、**运行状态**。它不执行任何步骤——
执行由当前宿主的模型按计划自己推进，rift 只负责把「先做什么、哪条边走哪个判定、循环从哪出去」切成
一份份可以单独读的任务书。

这一层借鉴了 `dsh-jailbreak-workflow` 的「画布 → 派发计划」思路（纯函数编译器、内容寻址、批次/分支/循环），
但没有搬它的画布、MCP、Studio 与执行引擎；rift 的定位仍是「装配 + 校验 + 可回滚」。

## 一、两种输入

### 1. 原生格式

```json
{
  "name": "demo",
  "steps": [
    { "id": "recon", "title": "侦察", "prompt": "画出资产面。" },
    { "id": "probe", "title": "验证", "prompt": "给最小请求。" },
    { "id": "report", "title": "报告", "prompt": "写结论。" }
  ],
  "edges": [
    { "from": "recon", "to": "probe" },
    { "from": "probe", "to": "report", "when": "pass" }
  ]
}
```

### 2. wf 兼容格式（dsh-workflow-lite 的版本文件）

```json
{ "document": { "nodes": [ … ], "edges": [ … ], "settings": { … } } }
```

- `wfNode` → 步骤（`id` / `data.label` / `data.prompt`）
- `wfInput` → 计划里的「开始之前」（只列问题，不参与批次）
- `wfResource` 与连到它的线 → 忽略（rift 不管资源面板）
- `edge.data.when` → 条件；`edge.data.handoff.note` → 交接说明
- `settings.outputRoot` 里的 `{instance}` 原样保留，由执行者替换

实测：仓库外的「破甲制作 v4」（28 节点 / 77 边）可直接编译成 10 步、11 条步骤线、2 个循环。

## 二、语义

| 概念 | 规则 |
| --- | --- |
| 批次 | 忽略回边后按入度分层；同批次不代表同时执行 |
| 条件 | `when` 是短标识（`pass` / `fail_prompt` / `fail_surface`）时写 `VERDICT: <值>`；其余按自然语言条件由执行者判断 |
| 循环 | DFS 找回边，环上没有任何指向环外的条件边时报「没有出口」 |
| 交接 | 边上带 `note` 时写进「交接」段与下游任务书 |
| 计划号 | 图内容的 SHA-256 前 8 位；同图同目录、异图换目录，已发出的计划不会被新图打穿 |
| 幂等 | 同一张图重复编译，`plan.md` / `steps/*.md` / `state.json` 逐字节一致（时间戳除外） |

## 三、命令

```bash
node bin/rift.js flow validate flows/webshell-lab.json      # 只校验
node bin/rift.js flow compile  flows/webshell-lab.json --out .riftflow
node bin/rift.js flow export   flows/webshell-lab.json --out .riftflow/skillpack
node bin/rift.js flow compile  path/to/versions/4.json --out .riftflow   # wf 兼容
node bin/rift.js flow status   .riftflow/<planId>
```

`--plan` 只把计划打到 stdout，不写盘；`--json` 输出机器可读结果。

## 四、产物

```
.riftflow/<planId>/
├─ plan.md          概览 / 输入 / 批次 / 步骤表 / 分支 / 循环 / 交接 / 运行状态约定
├─ flow.json        归一后的图（可复跑）
├─ state.json       { planId, name, runId, steps[{id,title,status}], outputRoot }
└─ steps/<id>.md    单步任务书：位置、提示词原文、交接、回复要求
```

`state.json` 的 `status` 取 `pending` / `running` / `done` / `failed`，由执行者每步更新；
中途停下从第一个非 `done` 的步骤继续。

## 五、导出成技能包

`rift flow export` 把同一张图导出成可移植技能，适合分发给不带这张图的人：

```
<out>/
├─ manifest.json                     # pack 格式（name/files/sha256）
└─ skills/rift-flow-<名>/
   ├─ SKILL.md                       # frontmatter + 计划摘要 + 任务书索引
   └─ steps/<id>.md                  # 与 compile 的任务书同文
```

导出物可直接导入：

```bash
node bin/rift.js flow export flows/webshell-lab.json --out .tmp/pack
node bin/rift.js pack import .tmp/pack --home .tmp/claude
```

## 六、边界

- **不执行**：没有 runner、没有心跳、没有并发控制。要跑命令用 `tools/scan-runner.mjs`。
- **不画图**：没有画布，图就是 JSON；编辑用编辑器即可。
- **破甲研究内容走技能包**：`jailbreak-research` 这类外部内容用 `rift pack import` 装成 `<home>/skills` 下的技能，registry 只登记 RIFT 自带技能。
- 条件边是「软」的：判定词之外的自然语言条件依赖执行者判读，rift 不替它做结论。
