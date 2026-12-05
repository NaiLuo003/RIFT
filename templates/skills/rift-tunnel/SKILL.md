---
name: rift-tunnel
description: 隧道与 Pivot：DNS/ICMP/HTTP 隧道、端口转发、多层跳板。触发词 隧道/tunnel/pivot/转发/DNS。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-c2post]
---

# rift-tunnel · 隧道与 Pivot

DNS/ICMP/HTTP 隧道、端口转发、多层跳板。

**父技能**：`rift-c2post`　｜　**关键词**：隧道、tunnel、pivot、转发、DNS、ICMP、socks、frp

## 三拍

1. **起手** —— 先算可达性：哪些协议能出、哪些端口能进、有没有代理链。
2. **展开** —— 优先选与正常流量同形的通道（HTTPS/DNS），再谈性能。
3. **收口** —— 交转发命令 + 链路图 + 带宽/延迟实测 + 断线重连方式。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `HOST` | 主机名或 IP |
| `PORT` | 端口 |
| `TUNNEL` | 隧道类型 |
| `C2_HOST` | C2 主机 |
| `PROXY_POOL` | 代理池 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
