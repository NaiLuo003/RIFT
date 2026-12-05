---
name: rift-audit-app
description: Node/Python/Go 审计：原型链污染、SSTI、pickle、命令拼接、Go 竞态与模板转义。触发词 Node/Express/Python/Flask/Django。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-audit]
---

# rift-audit-app · Node/Python/Go 审计

原型链污染、SSTI、pickle、命令拼接、Go 竞态与模板转义。

**父技能**：`rift-audit`　｜　**关键词**：Node、Express、Python、Flask、Django、Go、Gin、prototype pollution

## 三拍

1. **起手** —— 读 package.json / requirements / go.mod；确认框架与版本。
2. **展开** —— 按栈扫：exec/eval、模板动态渲染、pickle/yaml、SQL 拼接、路径拼接、共享 map。
3. **收口** —— 交污染链或注入链 + 触发点 + 最小 PoC；区分「崩溃」与「可控执行」。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `REPO_PATH` | 源码根路径 |
| `RUNTIME` | 运行时（node/python/go） |
| `SINK` | 危险调用点（文件:行） |
| `PAYLOAD` | 载荷 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

## 协同

本技能单独可用；同装时按需转交，不重复做对方的事。

| 转给 | 什么时候 |
| --- | --- |
| `rift-audit-supply` | 需要查依赖与构建钩子 |

当前:对象 / 结果 / 下一步
