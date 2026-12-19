# Rust / Actix / Axum 审计

> 来源：src-ops v1.3.0 `wiki/audit-rust.md`。Rust 的安全默认值较强，漏洞集中在 `unsafe`/FFI、反序列化、命令与路径拼接、鉴权中间件顺序、并发状态、依赖与供应链。

## 1. Phase 0：构建与依赖

```bash
cat Cargo.toml
grep -rn "unsafe\|extern \"C\"\|from_raw\|transmute" src/
cargo tree -i <crate>
```

重点：`serde` 的 `Deserialize` 是否直接落敏感结构体；`sqlx`/`diesel` 是否有字符串拼接 SQL；`tower`/`actix-web` 中间件顺序；`tokio::spawn`/`Mutex`/`RwLock` 共享状态竞态；`unsafe`/`extern "C"`/`from_raw_parts` 的长度与生命周期。

## 2. Phase 1：sink 表

| 类别 | sink | 判据 |
| --- | --- | --- |
| 命令 | `std::process::Command`、`tokio::process::Command` | 参数是否来自请求；是否经 `sh -c` |
| SQL | `sqlx::query`/`query_as`、`diesel::sql_query` | 是否 `format!` 拼接；是否绑定参数 |
| 路径 | `PathBuf::push`、`std::fs::*`、`rust-embed` 挂载目录 | 是否 `..` 穿越；是否 `canonicalize` + 前缀校验 |
| 反序列化 | `serde_json::from_str`、`bincode`、`rmp-serde`、`postcard` | 是否反序列化到带敏感字段的结构 |
| 模板 | `askama`、`tera`、`minijinja` | 是否 `\|safe`；模板是否用户可控 |
| SSRF | `reqwest`、`hyper::Client` | URL 是否可控；是否限制内网 / 重定向 |
| 上传 | `actix_multipart`、`multer` | 文件名 / 类型 / 路径校验 |
| 鉴权 | `tower::Service`、`FromRequest`、`middleware::from_fn` | 中间件顺序；是否漏挂路由 |
| FFI | `extern "C"`、`unsafe` | 长度 / 空指针 / 生命周期 / 释放 |
| 并发 | `tokio::spawn`、`Mutex`、`RwLock`、`Atomic*` | 检查-使用竞态、锁顺序、死锁 |

## 3. Phase 2/3：可达与可控

- 从路由表（`#[get]`/`#[post]`、`Router::new`/`route`）反推 handler。
- 看 extractor：`Path<T>`/`Query<T>`/`Json<T>`/`Form<T>` 的字段是否可控。
- 看中间件：鉴权是否在 handler 前；有无公开路由；`#[cfg(feature = "...")]` 打开的调试/管理路由。
- `serde` 默认忽略未知字段，`#[serde(deny_unknown_fields)]` 是显式 opt-in；mass assignment 取决于 handler 用了哪些字段、是否把整个结构直接写库。
- `sqlx::query!` 宏编译期校验安全；`query(&format!(...))` 危险。
- `Command::arg` 不经过 shell（挡元字符），但不挡参数注入：用户值落在 `-o`/`--config` 等位置仍会被当选项。
- `Path::join` 不防穿越；`Url::parse` 后要校验 host/scheme 与重定向。

## 4. Phase 4/5：可利用性与 PoC

| 前提 | 检查 |
| --- | --- |
| 鉴权 | 路由是否真挂 auth middleware；是否只在前端隐藏 |
| 版本 | `Cargo.lock` 精确版本与 advisory |
| 配置 | `debug`/`dev` feature、监听地址、CORS/CSRF |
| 数据 | 是否有他人对象 id、多租户 |
| 并发 | 共享状态、检查-使用分离 |

PoC：命令注入一个参数证明 `id`/`whoami` 输出；SQLi 一条布尔/时间差请求；路径穿越一个 `../`；SSRF 一个回环 URL 加对照；反序列化最小 payload；竞态双请求（并发 ≤10，只跑一轮）；FFI/unsafe 最小输入。

## 5. 常见假点

- 只是 `unsafe` 存在，没有可控输入。
- `Command::arg` 传用户输入：无 shell 元字符，但仍要查选项注入。
- `sqlx::query!` 宏编译期绑定。
- `Path::join` 后 `canonicalize` 且做了前缀校验。
- 反序列化目标结构体没有敏感字段。
- 路由有 auth middleware，只是前端没显示。
- 版本有 CVE，但 feature 未开启或代码路径不可达。

## 6. 供应链

`Cargo.toml` 的 git/path 依赖、`[patch]` 指向、`build.rs` 是否执行外部命令或下载、`proc-macro` 依赖可信度、`Cargo.lock` 是否提交、CI 是否 `--locked`。细节转 `rift-audit-supply`。
