# .NET / ASP.NET 与移动端 / 小程序白盒

> 来源：src-ops v1.3.0 `wiki/audit-dotnet.md`、`wiki/audit-mobile.md`。流程仍按 Phase 0–6；只补「默认配置 + 类型绑定」与端侧入口/钥匙。

## 一、.NET / ASP.NET

### 1. 开工先读

| 文件 | 看什么 |
| --- | --- |
| `*.csproj` / `*.sln` | `TargetFramework`、`Sdk`、`PackageReference` |
| `packages.config` / `Directory.Packages.props` | 老 NuGet、中央版本 |
| `web.config` | `machineKey`、`customErrors`、`<authorization>`、`<location>`、`<system.serviceModel>` |
| `appsettings*.json` | 连接串、`Jwt:*`、`Storage:*`、`AllowedHosts` |
| `Program.cs` / `Startup.cs` | `app.Use*` 顺序、`AddNewtonsoftJson`、`AddJwtBearer` |
| `*.cshtml` / `*.aspx` / `*.ashx` / `*.asmx` / `*.svc` | `@Html.Raw`、`ProcessRequest`、`[OperationContract]` |

```bash
dotnet --info
dotnet list SLN_OR_CSPROJ package --include-transitive
```

### 2. 入口与中间件顺序

| 栈 | 入口 | 要点 |
| --- | --- | --- |
| MVC / WebAPI | `[Route]`、`MapControllerRoute`、`[Area]` | 区域前缀、可选段 |
| Minimal API | `app.MapGet`、`MapGroup` | 是否 `.RequireAuthorization()` |
| Razor Pages | `@page`、`OnGet/OnPost*`、`?handler=` | `[Authorize]` 是否在 PageModel 类 |
| SignalR | `: Hub`、`MapHub<T>` | 无 `[Authorize]` 可匿名调任意方法 |
| gRPC / WCF | `.proto`、`.svc`、`[ServiceContract]` | 实现类无鉴权；`mex` 出元数据 |
| Legacy / WebForms | `.ashx`、`.asmx`、`__EVENTTARGET` | 事件校验、`IsPostBack` 分支；`.ashx` 不过 MVC 过滤器 |

- `UseStaticFiles` 放在鉴权前 = 静态文件绕过；`UseAuthorization` 必须在端点映射前；自写中间件漏 `next()` 会短路后续鉴权。

### 3. 默认信任与危险类型绑定

| 面 | 危险值 / 判据 |
| --- | --- |
| machineKey | `validationKey` 明文或泄露 → 伪造 ViewState、Forms 票据；`AutoGenerate,IsolateApps` 不可预测 |
| ViewState MAC | 4.5.2+ 强制 true；老 4.x `enableViewStateMac="false"` 可无 MAC 投递对象 |
| customErrors / debug | `mode="Off"`、`debug="true"`、`trace localOnly="false"` → 堆栈与 `/trace.axd` |
| 授权配置 | 首个命中生效；`<allow users="*">` 在 `<deny users="?">` 前 = 全放行 |
| CORS / 代理头 | `AllowAnyOrigin`+`AllowCredentials`；缺 `UseForwardedHeaders` → Host/IP 绕过 |
| DataProtection | key ring 共享/未加密 → 伪造认证票；生产 `ASPNETCORE_ENVIRONMENT=Development` → 详细错误 |
| `BinaryFormatter` | 字节流进 `Deserialize` 且能到 gadget 才成；.NET 5+ 默认禁 |
| `NetDataContractSerializer` | `ReadObject` + XML `z:Type`，无 `SerializationBinder` = 类型可控 |
| `LosFormatter` / `ObjectStateFormatter` | ViewState → base64 → 看 `EnableViewStateMac` 与 `machineKey` |
| Json.NET `TypeNameHandling` | 非 `None` → `$type`；仍需 binder + gadget 可达 |
| XXE | 需 `DtdProcessing.Parse` + `XmlResolver != null` |

## 二、移动端 / 小程序

### 1. 拿包与拆包（只读）

| 对象 | 命令 | 看什么 |
| --- | --- | --- |
| APK 清单资源 | `apktool d app.apk -o out/` | `AndroidManifest.xml`、`res/xml/`、`smali/` |
| APK 代码 | `jadx -d out/ app.apk` | Java 源码、`BuildConfig` |
| 包名版本 | `aapt dump badging app.apk` | `package`、`minSdk`、`targetSdk` |
| 原生库 | `strings libxx.so` 筛 `key`/`sign`；逻辑进 Ghidra | 接口、钥、盐、pinning |
| IPA | `unzip app.ipa`；`class-dump -H ...` | `Info.plist`、`Frameworks/` |
| 小程序 | `*.wxapkg`（wxappUnpacker / unveilr） | `app-service.js`、`app-config.json` |

先认壳：原生（`classes.dex`）/ React Native（`index.android.bundle`）/ Flutter（`libapp.so`、`flutter_assets/`）/ uni-app（`app-service.js`）。

### 2. 清单与入口

| 文件 | 字段 | 判定 |
| --- | --- | --- |
| `AndroidManifest.xml` | `android:exported` + `intent-filter`、`<data scheme>`、`autoVerify` | 外部可达组件、deeplink / App Links |
| `AndroidManifest.xml` | `usesCleartextTraffic`、`networkSecurityConfig`、`allowBackup`、`FileProvider <paths>` | 明文流量、pinning、本地导出面 |
| `Info.plist` | `CFBundleURLTypes`、`NSAppTransportSecurity` | scheme 入口、ATS 例外 |
| `project.config.json` | `pages`、`permission`、`appid`、`cloudfunctionRoot` | 页面参数入口、云开发 |

入口：exported 组件、deeplink、WebView 加载外链、JS Bridge（`addJavascriptInterface`/`WKScriptMessageHandler`）、自定义协议/剪贴板/分享、小程序页面参数、云函数 HTTP 触发器。

### 3. 端侧 sink 与服务端判据

| sink | 条件 | 终点 |
| --- | --- | --- |
| `WebView.loadUrl` + `setJavaScriptEnabled` + `addJavascriptInterface` | URL / 页面域可控 | 桥方法到 `Runtime.exec` / 文件读写 |
| `Intent.parseUri` / `startActivity` | Intent 来自 deeplink | 未导出页、注入 extra |
| `PendingIntent` 可变 flag | 交第三方填充 | 伪造 Intent |
| `SQLiteDatabase.rawQuery` 拼接 | 参数来自页面 / 服务端下发 | 本地库注入 |
| `File(base + name)` / `openFileOutput` | name 可控 | 本地读写；配 `FileProvider` 才外溢 |
| 明文 token / `SharedPreferences` / 误用 Keystore | 任意 / 硬编码 key | 当「钥从哪来」，按认钥闸判 |

**硬判据**：端侧发现只产出「钥 / 会话 / 参数」，结论必须落到服务端接口（拿他人数据、改他人状态、进后台、当钥用）；只有「可被逆向」或 `exported="true"` 无业务链不写。
