# 白盒语言栈与 Phase 判据

> 来源：src-ops v1.3.0 `wiki/audit-flow.md` 与各 `audit-*.md`。流程唯一出处：`Phase 0–6`；不可达就写不可达。

## 1. 语言栈 → 主文库与第一枪

| 栈 | 主文库 | 第一枪 |
| --- | --- | --- |
| Java / Spring / MyBatis | `rift-audit-java` | 反序列化、SpEL/OGNL、MyBatis `${}`、JNDI、Shiro、Actuator |
| PHP / Laravel / ThinkPHP | `rift-audit-php` | 文件包含、反序列化链、变量覆盖、路由与中间件顺序 |
| Node / Python / Go | `rift-audit-app` | 原型链污染、模板注入、命令拼接、不安全反序列化、SSRF 客户端 |
| Rust / Actix / Axum / Rocket / Warp | `rift-audit-app` | `unsafe`/FFI、serde 反序列化、`sqlx` 拼接、`Command` 参数注入、中间件顺序、并发状态、`build.rs` |
| .NET / ASP.NET | `rift-audit-app` | BinaryFormatter / TypeNameHandling、ViewState + machineKey、中间件顺序、OData `$filter`、`Path.Combine` |
| 移动端 / 小程序 | `rift-audit-app` | exported 组件、deeplink、WebView 桥、写死钥匙、云开发 / 云函数未校验 |
| C/C++ / 内核 / 浏览器 | `rift-audit-native` | 长度/整数、UAF、类型混淆、越界写、竞态 |
| 依赖与构建 | `rift-audit-supply` | 包管理钩子、版本范围、锁文件、CI 变量、镜像 |

## 2. 开工三件事

1. 读构建文件：`pom.xml` / `build.gradle` / `go.mod` / `package.json` / `composer.json` / `Cargo.toml` / `*.csproj` / `requirements.txt` —— 框架与依赖版本决定约 60% 的已知面。
2. 列入口，不从 `grep eval` 开始：HTTP 路由、消息队列、定时任务、CLI、文件导入、模板/表达式、插件、回调/Webhook、内部 RPC、文件监听。
3. 画信任边界：谁能调谁、哪层不做鉴权、哪层默认信任上游。

## 3. 入口表口径

行格式：`入口 | 位置 | 鉴权点 | 可达接口 | 结论`。

- 每个入口要能追到 handler；没有 handler 的入口记「未找到」并写原因。
- 通道级差异：`.ashx` 不过 MVC 过滤器；消息体常被当可信输入；内部 RPC 内网默认信任。
- 中间件顺序：鉴权是否覆盖所有路由、是否在端点注册前执行、是否有未挂鉴权的路由。

## 4. sink 定位与可达性

每条 sink 记一行：

```text
文件:行 | sink | 输入来源 | 是否可控 | 阻断函数
```

四问：从哪个入口能到（最多 6 跳）？中间有无鉴权/权限校验（在校验前还是后）？参数经过哪些转换？有无配置开关默认关闭？

| 结论 | 条件 |
| --- | --- |
| 可达 | 有完整调用链，且无有效校验 |
| 条件可达 | 需要特定角色 / 配置 / 版本 / 前置数据 |
| 不可达 | 调用链断开，或校验覆盖全部输入 |

## 5. 可控性快速对照

| 清洗类型 | 能不能绕 | 怎么验 |
| --- | --- | --- |
| 黑名单替换 | 常能绕 | 大小写、双写、编码、等价函数 |
| 白名单 | 难绕 | 找白名单里的可利用项（域名/路径/协议） |
| 类型转换 | 视语言 | 弱类型、数字溢出、数组/对象混淆 |
| 框架转义 | 看上下文 | 转义是否覆盖当前输出位置 |
| 参数绑定 | 看注解 | 原始请求对象 vs 绑定参数 |

## 6. 白盒证据与复核

- 证据落 `evidence/F-xxx/`：`code.md`（`文件:行` + 调用链 + 可控输入 + 到达条件）/ `poc.md`（最小输入 + 实际输出 + ≥2 条反证）/ `meta.json`。
- 白盒台账 9 格（sink 类）：`注入` / `反序列化` / `模板` / `命令` / `文件` / `鉴权` / `配置` / `依赖` / `竞态`。
- 独立复测 = 换机器或换输入再跑一次 PoC；`tested` 结论要写「可达 / 条件可达 / 不可达」。
- 结论必须带 `文件:行`；没有定位的结论算未交付；离开不可达的结论要写「到达需要什么」。
