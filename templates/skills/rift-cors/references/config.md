# 配置与信任边界

## 常见错误配置

| 配置 | 风险 |
| --- | --- |
| `Access-Control-Allow-Origin: *` + `Allow-Credentials: true` | 浏览器会拒绝组合，但反射实现常绕过 |
| 反射任意 `Origin` | 任意源可读 |
| 允许 `null` | sandbox iframe、`data:`、`file:` 可读 |
| 后缀匹配（`TARGET.tld.EVIL.tld`） | 注册相似域即可 |
| 前缀匹配（`EVIL.TARGET.tld`） | 子域 XSS/接管即可 |
| 允许 `http://` | 中间人可注入 |
| 预检缓存过长 | 配置变更后仍生效 |

## 测试矩阵

```text
Origin: https://EVIL.tld
Origin: null
Origin: https://TARGET.evil.tld
Origin: https://evil.TARGET
Origin: http://TARGET
Origin: https://sub.TARGET
无 Origin
```

每个 Origin 记录：`ACAO`、`ACAC`、`Vary`、预检结果。

## 利用链

1. **反射 + 凭据**：攻击者页面 `fetch(..., {credentials:'include'})` 读取，回传 OAST。
2. **null 源**：`<iframe sandbox srcdoc="<script>fetch(...)</script>">`。
3. **子域信任**：子域 XSS / 子域接管 / 开放重定向到白名单域。
4. **预检绕过**：用 `Content-Type: text/plain` 的简单请求避开预检。

## 判定

- 浏览器实测能读到响应体，且数据敏感（用户信息、token、订单）
- 只看到头反射但浏览器拒绝（`ACAC` 缺失/预检失败）→ `unverified`
- 记录数据字段与影响范围，不只写"存在 CORS 配置"

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 白名单严格 | 转子域枚举/接管，找白名单内可控域 |
| 预检失败 | 换简单请求，或找不需要预检的接口 |
| 无敏感数据 | 降级；找同源其他接口 |
| 只在特定路径 | 枚举同前缀路径与 API 版本 |
