# 供应商指纹

| 服务 | CNAME 特征 | 错误页特征 |
| --- | --- | --- |
| AWS S3 | `*.s3.amazonaws.com`、`s3-*.amazonaws.com` | `NoSuchBucket`、`The specified bucket does not exist` |
| GitHub Pages | `*.github.io` | `There isn't a GitHub Pages site here` |
| Heroku | `*.herokuapp.com` | `No such app` |
| Azure | `*.azurewebsites.net`、`*.cloudapp.azure.com` | `404 Web Site not found` |
| CloudFront | `*.cloudfront.net` | `Bad request`、未分发 |
| Shopify | `shops.myshopify.com` | `Sorry, this shop is currently unavailable` |
| Fastly | `*.fastly.net` | `Fastly error: unknown domain` |
| Netlify | `*.netlify.app` | `Not found - Request ID` |
| Vercel | `*.vercel.app` | `DEPLOYMENT_NOT_FOUND` |
| Surge | `*.surge.sh` | `project not found` |
| Tumblr | `*.tumblr.com` | `There's nothing here` |
| WordPress | `*.wordpress.com` | `doesn’t exist` |
| Bitbucket | `*.bitbucket.io` | `Repository not found` |
| Ghost | `*.ghost.io` | `Domain error` |
| Pantheon | `*.pantheonsite.io` | `404 unknown site` |

## 检测顺序

1. 子域枚举（被动 + 爆破 + CT 日志）
2. 取 CNAME/MX/NS
3. 访问并匹配错误页
4. 在供应商侧确认同名资源可注册
5. 做最小认领验证（放一个标识文件）

## 影响

- 父域 Cookie 窃取（`Domain=.DOMAIN`）
- OAuth `redirect_uri` 白名单绕过
- CSP `script-src` 白名单绕过
- 可信域名钓鱼、邮件（MX 悬挂）
- TLS 证书签发（若 CA 仍验证该域）

## 判定

- 可注册同名资源 = 可接管
- 已存在验证文件/所有权校验 = 不可接管
- 接管后能读到父域 Cookie 或走通 OAuth = 影响成立

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 错误页被 CDN 改写 | 看源站直接响应；换 Host/协议 |
| 供应商已回收名称 | 记录为已失效，不再尝试 |
| 需要付费/企业账号 | 记录前提，不实际认领 |
| 只有 DNS 层 | 评估 NS 接管，不做越权操作 |
