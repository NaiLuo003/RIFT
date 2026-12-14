# OAuth / OIDC 回调

## 授权码流程的检查点

```text
/authorize?response_type=code&client_id=ID&redirect_uri=CALLBACK&scope=openid&state=S
/oauth/token  (code + client_secret)
```

| 检查点 | 绕过方式 | 判定 |
| --- | --- | --- |
| `redirect_uri` 严格匹配 | 路径追加、`../`、子域、`@`、编码、开放重定向中转 | code/token 出现在外部域 |
| `state` | 缺失或可预测 → CSRF 绑定 | 他人账号被绑定到攻击者 |
| `scope` | 请求 `admin` / 未注册 scope | 返回更大权限令牌 |
| `client_secret` | 公共客户端泄漏、默认值 | 可自行换取 token |
| PKCE | `code_verifier` 未校验 | 拦截 code 后可换 token |
| 混合流 | `response_type=token` | token 落在 fragment，配合 JS 读取 |

## redirect_uri 变体

```text
https://TARGET/callback/../evil
https://TARGET/callback?next=https://EVIL.tld
https://TARGET@EVIL/callback
https://TARGET.EVIL.tld/callback
https://EVIL.tld/TARGET/callback
https://TARGET/callback#@EVIL.tld
```

先看注册规则（前缀匹配 / 通配子域 / 端口忽略），再选变体；一次只改一个部分。

## 判定

- 回调到达外部域且 URL 里带 `code=` 或 `access_token=` → 命中
- 只有 302 但 code 无效（一次性/绑定会话）→ 记录为低危，改测 `state` 与 scope
- OIDC：`id_token` 的 `aud`/`nonce`/`iss` 未校验 → 可用自建 IdP 伪造

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 严格白名单 | 找白名单域上的开放重定向作为中转 |
| code 绑定 PKCE | 先验证 `code_verifier` 是否真的校验（改一个字符） |
| 回调需登录 | 用低权账号走完整流程，观察 code 归属 |
| 无回显 | 用 OAST 域名做回调，判定是否真的发出请求 |
