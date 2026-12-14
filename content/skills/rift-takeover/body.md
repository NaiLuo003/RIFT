## 决策表

| 记录 | 指向 | 异常信号 | 可接管 |
| --- | --- | --- | --- |
| CNAME | `*.s3.amazonaws.com` | `NoSuchBucket` | 是 |
| CNAME | `*.herokuapp.com` | `No such app` | 是 |
| CNAME | `*.github.io` | 404 `There isn't a GitHub Pages site here` | 是 |
| CNAME | `*.azurewebsites.net` | 404 未认领 | 视配置 |
| CNAME | `*.cloudfront.net` | `Bad request`/未分发 | 视配置 |
| NS | 第三方 DNS | 未注册/可购买 | 是，影响全域 |
| MX | 第三方邮件 | 域名未认领 | 可截邮件 |

## 最小可执行串

```bash
# 枚举子域并取 CNAME
subfinder -d DOMAIN -silent | while read h; do
  c=$(dig +short CNAME "$h")
  [ -n "$c" ] && echo "$h $c"
done | tee out/cnames.txt

# 逐个访问，匹配供应商错误页
while read h c; do
  code=$(curl -sS -o /tmp/p.html -w '%{http_code}' "http://$h")
  echo "$h $c $code $(head -c 120 /tmp/p.html | tr -d '\n')"
done < out/cnames.txt
```

## 判据

- `hit`：CNAME 指向第三方 + 该服务返回未认领/已删除错误 + 在供应商侧可注册同名资源
- 只看到 NXDOMAIN 不算；DNS 记录必须仍指向该服务
- 接管前先验证影响：Cookie 域、OAuth 回调、CSP 白名单、邮件
- 认领动作要在授权范围内，且只做最小验证（放一个标识文件）

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 供应商要求验证域名 | 记录为不可接管 |
| 返回 403 但非未认领 | 换协议（http/https）、换路径 |
| 子域已被他人认领 | 不碰；记录为已占用 |
| 只有 NS 悬挂 | 评估注册同名 NS 的可行性与影响 |
