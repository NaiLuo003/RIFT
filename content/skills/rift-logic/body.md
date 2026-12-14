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
