---
name: rift-audit-app
description: Node/Python/Go 审计：原型链污染、SSTI、pickle、命令拼接、Go 竞态与模板转义。「Node」「Express」「Python」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-audit
  tags: [rift, leaf, rift-audit]
  keys: ["Node", "Express", "Python", "Flask", "Django", "Go", "Gin", "prototype pollution"]
---

# rift-audit-app · Node/Python/Go 审计

原型链污染、SSTI、pickle、命令拼接、Go 竞态与模板转义。

**父技能**：`rift-audit`　｜　**关键词**：Node、Express、Python、Flask、Django、Go、Gin、prototype pollution

## 作业四步

1. **定位** —— 读 package.json / requirements / go.mod；确认框架与版本。
2. **最小动作** —— 按栈扫：exec/eval、模板动态渲染、pickle/yaml、SQL 拼接、路径拼接、共享 map。
3. **判定** —— 交污染链或注入链 + 触发点 + 最小 PoC；区分「崩溃」与「可控执行」。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 栈 | 面 | 先看什么 |
| --- | --- | --- |
| Node/Express | 原型链污染、SSTI、命令拼接 | `merge`/`assign`、模板引擎、`child_process` |
| Python/Flask | SSTI、pickle、命令拼接 | `render_template_string`、`pickle.loads`、`os.system` |
| Django | 模板/ORM 注入、文件 | `extra`/`raw`、上传 |
| Go/Gin | 模板转义、竞态、路径 | `template.HTML`、共享状态、`filepath` |
| 通用 | 反序列化、SSRF、JWT | 依赖版本与配置 |

## 最小可执行串

```bash
grep -rnE 'child_process|exec\(|spawn\(' src | head -30
grep -rnE 'render_template_string|Template\(|eval\(|Function\(' src | head -30
grep -rnE 'pickle\.loads|yaml\.load\(|__proto__|constructor\.prototype' src | head -30
```

## 判据

- `hit`：可控输入到达 sink，且有请求验证
- 原型链：能改到 `Object.prototype` 并影响下游逻辑
- 记录入口、污染链、影响点

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 模板自动转义 | 找 `safe`/`|raw`/`HTML` 用法 |
| 命令参数化 | 转参数注入/路径面 |
| 无 eval | 找反序列化/依赖链 |
| Go 竞态 | 写并发测试复现 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `REPO_PATH` | 源码根路径 |
| `RUNTIME` | 运行时（node/python/go） |
| `SINK` | 危险调用点（文件:行） |
| `PAYLOAD` | 载荷 |

## 协同

本技能单独可用；同装时按需转交，不重复做对方的事。

| 转给 | 什么时候 |
| --- | --- |
| `rift-audit-supply` | 需要查依赖与构建钩子 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
