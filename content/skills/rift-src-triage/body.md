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
