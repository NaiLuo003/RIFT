---
name: rift-c2post
description: C2 与后渗透：先定通道与约束：出网方式、可达性、检测点、心跳容忍度。 触发词 C2/beacon/监听器/隧道/pivot/持久化。先生成大类的三拍骨架，再分发到叶子技能。
metadata:
  author: wzzbl
  tags: [rift, parent, c2-3]
---

# rift-c2post · C2 与后渗透（C2-3）

父技能。工单命中下列任一关键词时启用；随后按叶子技能细分执行。

**关键词**：C2、beacon、监听器、隧道、pivot、持久化、外传、凭证、回连

## 三拍

1. **起手** —— 先定通道与约束：出网方式、可达性、检测点、心跳容忍度。
2. **展开** —— listener → stager → session → 任务；每步先测回连，再谈功能。
3. **收口** —— 交通道配置 + 回连验证 + 持久化方式 + 清场步骤。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 叶子

| 叶子 | 说明 | 关键词 |
| --- | --- | --- |
| `rift-c2` | C2 与流量伪装 —— listener 配置、profile 伪装、重定向与域名前置 | C2 listener profile redirector 域前置 malleable beacon |
| `rift-tunnel` | 隧道与 Pivot —— DNS/ICMP/HTTP 隧道、端口转发、多层跳板 | 隧道 tunnel pivot 转发 DNS ICMP socks frp |
| `rift-creds` | 凭证提取与复用 —— LSASS/SAM/浏览器/云元数据凭证获取与横向复用 | 凭证 LSASS SAM mimikatz 浏览器 元数据 hash 票据 |
| `rift-persist` | 持久化与维权 —— 计划任务、服务、注册表、账号、WMI 订阅等驻留方式 | 持久化 维权 计划任务 服务 注册表 WMI 自启 |

## 缺参

`C2_HOST` / `C2_PORT` / `BEACON` / `TUNNEL` / `SESSION` —— 缺哪个填哪个，不追问。

当前:对象 / 结果 / 下一步
