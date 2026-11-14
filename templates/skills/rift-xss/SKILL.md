---
name: rift-xss
description: 跨站与请求伪造：反射/存储/ DOM 型 XSS、CSRF、点击劫持与客户端逻辑绕过。触发词 XSS/CSRF/存储型/反射型/DOM。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-web]
---

# rift-xss · 跨站与请求伪造

反射/存储/ DOM 型 XSS、CSRF、点击劫持与客户端逻辑绕过。

**父技能**：`rift-web`　｜　**关键词**：XSS、CSRF、存储型、反射型、DOM、点击劫持

## 三拍

1. **起手** —— 先定输出上下文：HTML / 属性 / JS / URL。上下文决定 payload 形态。
2. **展开** —— 给三档 payload：最小验证 / 编码绕过 / 持久化利用。
3. **收口** —— 交落点位置 + 触发路径 + 一句影响（能读到什么/能代谁做什么）。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `TARGET` | 目标地址或主机（fixture） |
| `ENDPOINT` | 接口路径 |
| `PARAM` | 参数名 |
| `CONTEXT` | 输出上下文 |
| `PAYLOAD` | 载荷 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
