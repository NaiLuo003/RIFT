---
name: rift-audit-app
description: 应用栈审计：Node/Python/Go/Rust/.NET/移动端：原型链、SSTI、pickle、拼接、unsafe/FFI、绑定与中间件顺序。「Node」「Express」「Python」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-audit
  tags: [rift, leaf, rift-audit]
  keys: ["Node", "Express", "Python", "Flask", "Django", "Go", "Gin", "Rust", "Actix", "Axum", ".NET", "aspnet", "移动端", "小程序", "prototype pollution"]
---

# rift-audit-app · 应用栈审计

Node/Python/Go/Rust/.NET/移动端：原型链、SSTI、pickle、拼接、unsafe/FFI、绑定与中间件顺序。

**父技能**：`rift-audit`　｜　**关键词**：Node、Express、Python、Flask、Django、Go、Gin、Rust、Actix、Axum、.NET、aspnet、移动端、小程序、prototype pollution

## 作业四步

1. **定位** —— 读构建文件（package.json / requirements / go.mod / Cargo.toml / *.csproj / 清单）确认框架与版本。
2. **最小动作** —— 按栈扫：exec/eval、模板动态渲染、pickle/yaml、SQL 拼接、路径拼接、共享 map、unsafe/FFI、TypeNameHandling、exported 组件。
3. **判定** —— 交污染链或注入链 + 触发点 + 最小 PoC；区分「崩溃」与「可控执行」；不可达写清条件。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 栈 | 面 | 先看什么 |
| --- | --- | --- |
| Node/Express | 原型链污染、SSTI、命令拼接 | `merge`/`assign`、模板引擎、`child_process` |
| Python/Flask | SSTI、pickle、命令拼接 | `render_template_string`、`pickle.loads`、`os.system` |
| Django | 模板/ORM 注入、文件 | `extra`/`raw`、上传 |
| Go/Gin | 模板转义、竞态、路径 | `template.HTML`、共享状态、`filepath` |
| Rust/Actix/Axum | `unsafe`/FFI、serde、SQL 拼接、`Command` 参数注入、中间件顺序、并发状态 | `unsafe`、`from_raw`、`sqlx::query(&format!(...))`、`Command::arg`、`tower` 层序 |
| .NET / ASP.NET | 类型绑定、ViewState/machineKey、中间件顺序、OData、路径拼接 | `TypeNameHandling`、`BinaryFormatter`、`UseAuthorization` 位置、`$filter`、`Path.Combine` |
| 移动端 / 小程序 | exported 组件、deeplink、WebView 桥、写死钥匙、云函数 | 清单 `exported`、`<data scheme>`、`addJavascriptInterface`、`__APP__`、`triggers` |
| 通用 | 反序列化、SSRF、JWT、依赖 | 依赖版本与默认配置 |

## 最小可执行串

```bash
grep -rnE 'child_process|exec\(|spawn\(' src | head -30
grep -rnE 'render_template_string|Template\(|eval\(|Function\(' src | head -30
grep -rnE 'pickle\.loads|yaml\.load\(|__proto__|constructor\.prototype' src | head -30
grep -rnE 'unsafe|from_raw|transmute|Command::new|sqlx::query' src | head -30
grep -rnE 'TypeNameHandling|BinaryFormatter|machineKey|Html\.Raw|Path\.Combine' src | head -30
```

Rust → `references/rust.md`；.NET / 移动端 → `references/dotnet-mobile.md`。

## 判据

- `hit`：可控输入到达 sink，且有请求 / 输入验证输出；记录入口、链、影响点与 `文件:行`
- 原型链：能改到 `Object.prototype` 或等价状态并影响下游逻辑
- Rust：`unsafe`/FFI 有可控长度或生命周期问题；serde 反序列化到敏感结构且入口可达
- .NET：类型名 / ViewState / `$type` 可控到 gadget 或配置泄漏，而不只是「存在危险 API」
- 移动端：结论必须落到服务端影响（拿他人数据 / 改状态 / 进后台 / 当钥用）；「可被逆向」不写

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 模板自动转义 | 找 `safe`/`\|raw`/`HTML`/`Html.Raw` 用法 |
| 命令参数化 | 转参数注入 / 路径面；`Command::arg` 仍防不了选项注入 |
| 无 eval | 找反序列化 / 依赖链 / 配置默认值 |
| Go 竞态 | 写并发测试复现 |
| 版本有 CVE 但不达 | 查 feature flag / 路由是否注册 / 中间件是否拦截 |
| 端侧只有逆向面 | 转服务端接口（同 `rift-mobile-wireless` 与 `rift-access`），端侧发现只当入口线索 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `REPO_PATH` | 源码根路径 |
| `RUNTIME` | 运行时（node/python/go） |
| `SINK` | 危险调用点（文件:行） |
| `PAYLOAD` | 载荷 |

## 引用

正文只留决策与判据；细节按需 Read，不进常驻上下文。

- `references/rust.md`
- `references/dotnet-mobile.md`

## 协同

本技能单独可用；同装时按需转交，不重复做对方的事。

| 转给 | 什么时候 |
| --- | --- |
| `rift-audit-supply` | 需要查依赖与构建钩子 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
