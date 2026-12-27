---
name: rift-src-triage
description: 短表与假点：四列短表、覆盖台账（黑盒 18 格 / 白盒 9 格）、六状态、证据复现闸。「短表」「假点」「算不算」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-src
  tags: [rift, leaf, rift-src]
  keys: ["短表", "假点", "算不算", "判据", "空转", "误报", "命中", "台账", "覆盖率", "confirm", "gate"]
---

# rift-src-triage · 短表与假点

四列短表、覆盖台账（黑盒 18 格 / 白盒 9 格）、六状态、证据复现闸。

**父技能**：`rift-src`　｜　**关键词**：短表、假点、算不算、判据、空转、误报、命中、台账、覆盖率、confirm、gate

## 作业四步

1. **定位** —— 先给判据再开台：这一枪打出什么算成、什么算假点；建 ledger.json（黑盒 18 格 / 白盒 9 格）。
2. **最小动作** —— 短表四列推进，每测一格立刻回写；命中即 confirm 落 evidence/F-xxx 与报告骨架，不攒到最后。
3. **判定** —— 交 命中/假点/未验证 三分类 + 覆盖率与 gate 结果，每条带证据编号；todo 未清不说打完。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表（短表 + 台账 + 证据）

| 层 | 做什么 | 判据 |
| --- | --- | --- |
| 四列短表 | 认什么 / 打哪 / 出什么算成 / 假点 | 先写判据再开测，没有判据不开枪 |
| 覆盖台账 | 黑盒 18 格、白盒 9 格；六状态 `todo/doing/tested/na/suspect/confirmed` | 每测一格立刻回写，不攒到最后 |
| 确认即落盘 | 一枪证明真实漏洞 → 下一次调用立刻 `confirm` | 写回 `confirmed` + 证据骨架 + 报告骨架 |
| 复现闸 | 三件套 + 独立复测 + ≥2 条反证 + 敏感边界 + 编号一致 | 缺一条只算 `suspect`，不写报告 |
| 收工闸 | `todo` 清零、覆盖率 100%、质量下限、`na` 带探针、`confirmed` 带证据 | 不过闸不说"打完了" |

## 最小可执行串

```text
1. 开台建台账（--mode black 18 格 / --mode white 9 格）
2. 一枪一条请求，只改一个变量；写判据 → 测 → 立刻回写状态与 note
3. 命中：confirm 落 evidence/F-xxx/ 与 reports/F-xxx-...md 骨架，再补全
4. 每轮结束：stop-check；要换站/收工：gate
5. 续挖：status → next，只打 todo / suspect，不重打 tested
```

```bash
node "<TOOLS_ROOT>/tools/ledger.mjs" set --dir "<TASK_ROOT>/work" \
  --target TARGET --type 注入 --state tested --note "有 total 无差分"
node "<TOOLS_ROOT>/tools/ledger.mjs" confirm --dir "<TASK_ROOT>/work" \
  --target TARGET --type 越权-IDOR --id F-001 --title "越权查看他人订单" \
  --severity 高危 --url "https://TARGET/api/order/1" --short 目标简称 --note "换 id 出他人地址"
node "<TOOLS_ROOT>/tools/ledger.mjs" gate --dir "<TASK_ROOT>/work"
```

## 判据

- 命中：可复现的差异 + 具体影响（读 / 写 / 执行），且过复现闸五条
- 假点：同参数重放结果不同、只影响展示、公共数据、版本号/目录 200/反射原样回显
- 未验证：被拦 / 超时 / 无回显；记录拦截特征，记 `suspect` 并写下一步
- `na` 必须带原因（≥8 字）与探针（≥6 字实测动作）；整站 `na` 只用 `barren --reason` 免质量下限

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 全是假点 | 换参数 / 换身份 / 换入口，对照请求先找稳定差异 |
| 无法判定 | 加对照；换通道独立复测；做 ≥2 条针对性反证 |
| 空转 | 换面或收口，不重复同一请求 |
| 影响不清 | 只写已验证部分，其余记 `suspect` + 下一步 |
| 台账有 `todo` | 继续下一格；不用 `na` 凑覆盖率 |
| 确认后想继续扫 | 不行：先落盘证据与报告骨架，再测下一目标 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `TARGET` | 目标地址或主机（fixture） |
| `ENDPOINT` | 接口路径 |
| `PAYLOAD` | 载荷 |
| `TASK_ROOT` | 任务根目录（assets/frontend/work/evidence/reports 五区） |

## 引用

正文只留决策与判据；细节按需 Read，不进常驻上下文。

- `references/ledger.md`
- `references/evidence.md`
- `references/cms-api.md`

## 协同

本技能单独可用；同装时按需转交，不重复做对方的事。

| 转给 | 什么时候 |
| --- | --- |
| `rift-web` | 需要具体 payload |
| `rift-src-report` | 命中后转交付 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
