---
name: rift-exchange
description: Exchange 与邮件面：OWA/ECP/EWS 暴露面、ProxyLogon 类链、邮箱权限。触发词 Exchange/OWA/ECP/EWS/邮件。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-ad]
---

# rift-exchange · Exchange 与邮件面

OWA/ECP/EWS 暴露面、ProxyLogon 类链、邮箱权限。

**父技能**：`rift-ad`　｜　**关键词**：Exchange、OWA、ECP、EWS、邮件、ProxyLogon、Autodiscover

## 三拍

1. **起手** —— 先摸暴露端点与版本：OWA/ECP/EWS/Autodiscover、补丁级别。
2. **展开** —— 版本对已知链；无已知链就走认证面（口令喷洒、委派、邮箱规则）。
3. **收口** —— 交入口 + 请求 + 版本依据 + 能读/能写谁的邮箱。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `TARGET` | 目标地址或主机（fixture） |
| `ENDPOINT` | 接口路径 |
| `USER` | 账号 |
| `PASSWORD` | 口令 |
| `VERSION` | 目标版本 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
