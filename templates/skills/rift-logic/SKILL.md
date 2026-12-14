---
name: rift-logic
description: 业务逻辑与并发：金额与数量篡改、状态跳转、优惠券复用、验证码与竞态。有支付、订单、优惠券、积分、验证码、密码重置等状态流转功能时。不用：技术注入、权限边界判定。
metadata:
  author: wzzbl
  parent: rift-web
  tags: [rift, leaf, rift-web]
  keys: ["业务逻辑", "逻辑漏洞", "并发", "竞争", "优惠券", "验证码"]
---

# rift-logic · 业务逻辑与并发

金额与数量篡改、状态跳转、优惠券复用、验证码与竞态。

**父技能**：`rift-web`　｜　**关键词**：业务逻辑、逻辑漏洞、并发、竞争、优惠券、验证码

## 作业四步

1. **定位** —— 先画状态机：钱、券、积分、次数从哪来到哪去，哪一步服务端会重算。
2. **最小动作** —— 逐个改一个业务字段看服务端是否采信；并发用单包攻击把请求压进同一时间窗。
3. **判定** —— 交请求对、服务端最终状态、资金或次数变化、并发次数与可重复性。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 面 | 先改什么 | 期望观察 |
| --- | --- | --- |
| 金额 | `price` / `amount` / `total` | 服务端按客户端值结算 |
| 数量 | `quantity` / `count` | 负数或 0 通过 |
| 订单状态 | `status` / `step` | 跳过支付或重复退款 |
| 优惠券 | `coupon` / `promo` | 叠加、复用、跨用户 |
| 积分/余额 | `points` / `balance` | 负数充值、并发消费 |
| 验证码 | `code` / `phone` | 复用、爆破、改收件人 |
| 密码重置 | `token` / `user_id` | token 不绑定用户 |
| 并发 | 同一请求并发 N 次 | 只扣一次但发 N 次权益 |

## 最小可执行串

```json
[
  { "name": "logic-price-1",  "cmd": "curl -sS -X POST 'TARGET/ENDPOINT' -H 'Content-Type: application/json' -d '{\"order_id\":\"ID\",\"amount\":1}'", "expect": "200", "why": "金额篡改" },
  { "name": "logic-price-neg","cmd": "curl -sS -X POST 'TARGET/ENDPOINT' -H 'Content-Type: application/json' -d '{\"order_id\":\"ID\",\"amount\":-1}'", "expect": "200", "why": "负数金额" },
  { "name": "logic-state",    "cmd": "curl -sS -X POST 'TARGET/ENDPOINT/state' -d 'status=paid'", "expect": "200", "why": "状态跳转" }
]
```

并发用单包攻击（见 `race.md`），不用 for 循环 —— 那是排队，不是竞争。

## 判据

- `hit`：服务端最终状态与业务规则不符（0 元成交、余额增加、重复发放）
- 并发：N 次请求后权益发放 > 扣减次数，且重复三次仍成立
- 假点：前端改了但服务端重算；返回 200 但订单金额未变
- 每一步都要查最终状态（查订单/查余额），不只看响应

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 金额被服务端重算 | 改数量、优惠券、运费、税 |
| 状态校验严格 | 找状态机的旁路接口（退款/取消/重开） |
| 并发不中 | 用最后一字节同步 / HTTP2 单包；扩大并发窗口 |
| 验证码有频率限制 | 记录阈值；换目标号段或通道，不硬刷 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `TARGET` | 目标地址或主机（fixture） |
| `ENDPOINT` | 接口路径 |
| `PARAM` | 参数名 |
| `ROLE_A` | 低权身份 |

## 引用

正文只留决策与判据；细节按需 Read，不进常驻上下文。

- `references/race.md`
- `references/flow.md`

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
