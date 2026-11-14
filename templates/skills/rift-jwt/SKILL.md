---
name: rift-jwt
description: 身份与令牌：JWT 算法/密钥/声明缺陷、OAuth 回调、会话固定。触发词 JWT/OAuth/令牌/session/回调。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-cloud]
---

# rift-jwt · 身份与令牌

JWT 算法/密钥/声明缺陷、OAuth 回调、会话固定。

**父技能**：`rift-cloud`　｜　**关键词**：JWT、OAuth、令牌、session、回调、算法

## 三拍

1. **起手** —— 先解令牌：头、载荷、签名算法，看服务端到底验了什么。
2. **展开** —— 按缺陷类型分头走：none/弱密钥/声明信任/回调劫持，各给一条最小请求。
3. **收口** —— 交伪造令牌或回调 URL 的完整构造 + 验证响应差异。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `API_ENDPOINT` | 由工单给定 |
| `TOKEN` | 身份令牌 |
| `SECRET` | 密钥 |
| `REDIRECT_URI` | 回调地址 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
