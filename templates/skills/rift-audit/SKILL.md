---
name: rift-audit
description: 白盒 0day 审计（分类）——先读构建文件定版本，再列入口与信任边界；不从 grep eval 开始。先按叶子分发，叶子未装时按本文骨架执行。
metadata:
  author: wzzbl
  tags: [rift, parent, audit-3]
  keys: ["代码审计", "白盒", "源码审计", "0day", "审计项目", "sink"]
---

# rift-audit · 白盒 0day 审计（AUDIT-3）

父技能是分类索引，不是正文。叶子已落盘时直接走叶子；只有叶子未装时才按本文骨架执行。

## 作业四步

1. **定位** —— 先读构建文件定版本，再列入口与信任边界；不从 grep eval 开始。
2. **最小动作** —— Phase 0 建模 → 1 sink → 2 可达 → 3 可控 → 4 可利用，每条带 文件:行。
3. **判定** —— 交 sink 清单（含不可达项与理由）、条件表、最小 PoC；报告按 8 块。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 叶子

| 叶子 | 说明 |
| --- | --- |
| `rift-audit-flow` | 审计流程 —— Phase 0-6 攻击面建模、入口清单、四问可达性、分片与误报控制 |
| `rift-audit-java` | Java 栈审计 —— SpEL/OGNL、反序列化、MyBatis ${}、JNDI、Actuator、文件与 SSRF |
| `rift-audit-php` | PHP 栈审计 —— 文件包含、反序列化 POP、变量覆盖、框架路由与中间件顺序 |
| `rift-audit-app` | 应用栈审计 —— Node/Python/Go/Rust/.NET/移动端：原型链、SSTI、pickle、拼接、unsafe/FFI、绑定与中间件顺序 |
| `rift-audit-native` | Native/内核审计 —— 溢出、UAF、整数、竞态、沙箱逃逸的源码级判定 |
| `rift-audit-supply` | 供应链审计 —— 依赖投毒、安装钩子、CI 变量、制品库权限 |

## 缺参

`REPO_PATH` / `LANG` / `SINK` / `ENTRY` / `VERSION` —— 缺哪个填哪个，不追问。

当前:对象 / 结果 / 下一步
