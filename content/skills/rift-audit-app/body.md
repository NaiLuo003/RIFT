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
