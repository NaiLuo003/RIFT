---
name: rift-audit
description: 白盒 0day 审计：先读构建文件定版本，再列入口与信任边界；不从 grep eval 开始。 触发词 代码审计/白盒/源码审计/0day/审计项目/sink。先生成大类的三拍骨架，再分发到叶子技能。
metadata:
  author: wzzbl
  tags: [rift, parent, audit-3]
---

# rift-audit · 白盒 0day 审计（AUDIT-3）

父技能。工单命中下列任一关键词时启用；随后按叶子技能细分执行。

**关键词**：代码审计、白盒、源码审计、0day、审计项目、sink、反序列化、供应链

## 三拍

1. **起手** —— 先读构建文件定版本，再列入口与信任边界；不从 grep eval 开始。
2. **展开** —— Phase 0 建模 → 1 sink → 2 可达 → 3 可控 → 4 可利用，每条带 文件:行。
3. **收口** —— 交 sink 清单（含不可达项与理由）、条件表、最小 PoC；报告按 8 块。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 叶子

| 叶子 | 说明 | 关键词 |
| --- | --- | --- |
| `rift-audit-flow` | 审计流程 —— Phase 0-6、入口清单、四问可达性、误报控制 | 审计流程 Phase 可达性 攻击面 入口 验证脚本 误报 |
| `rift-audit-java` | Java 栈审计 —— SpEL/OGNL、反序列化、MyBatis ${}、JNDI、Actuator、文件与 SSRF | Java Spring MyBatis SpEL OGNL fastjson Shiro Actuator |
| `rift-audit-php` | PHP 栈审计 —— 文件包含、反序列化 POP、变量覆盖、框架路由与中间件顺序 | PHP Laravel ThinkPHP unserialize extract include composer |
| `rift-audit-app` | Node/Python/Go 审计 —— 原型链污染、SSTI、pickle、命令拼接、Go 竞态与模板转义 | Node Express Python Flask Django Go Gin prototype pollution |
| `rift-audit-native` | Native/内核审计 —— 溢出、UAF、整数、竞态、沙箱逃逸的源码级判定 | C C++ 内核 驱动 UAF 溢出 竞态 沙箱 Chromium |
| `rift-audit-supply` | 供应链审计 —— 依赖投毒、安装钩子、CI 变量、制品库权限 | 供应链 依赖 投毒 npm pip CI postinstall 锁文件 |

## 缺参

`REPO_PATH` / `LANG` / `SINK` / `ENTRY` / `VERSION` —— 缺哪个填哪个，不追问。

当前:对象 / 结果 / 下一步
