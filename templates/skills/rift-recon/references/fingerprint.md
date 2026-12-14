# 指纹判定

## 取样点

| 位置 | 取什么 | 说明 |
| --- | --- | --- |
| 响应头 | `Server` `X-Powered-By` `Set-Cookie` 前缀 | 单头易伪造，只作候选 |
| 页面 | `<title>`、报错页、版权年份 | 框架默认标题常带产品名 |
| 静态资源 | `/static/` 路径、JS 文件名、favicon hash | 图标 hash 最稳 |
| 行为 | 404 页样式、目录跳转方式、请求方法 | 不同框架默认行为不同 |
| 证书 | `issuer` `SAN` `CN` | 找同一组织下的兄弟资产 |

```bash
# favicon hash
curl -s https://TARGET/favicon.ico | python -c "import sys,codecs,base64;print(codecs.encode(base64.b64encode(sys.stdin.buffer.read()),'rot13'))" | md5sum
```

## 判定规则

- 至少两处互证才下结论，例如 `Server: nginx` + `X-Powered-By: PHP/7.4`
- 版本号来自报错页、`/CHANGELOG`、静态文件名时可信度更高
- 默认页（IIS / Tomcat / Nginx）说明目标未完成部署，优先级下调
- CDN 场景先取真实 IP：历史 DNS、证书、FOFA 的 `cert` 检索，再谈端口与目录

## 技术栈 → 攻击面

| 指纹 | 先看 |
| --- | --- |
| Spring Boot | `/actuator/*`、`/error` 泄漏、SpEL 面 |
| ThinkPHP / Laravel | 入口参数、`APP_DEBUG`、路由大小写 |
| Shiro | `rememberMe` cookie、默认密钥 |
| Nginx + PHP-FPM | 解析配置、`.user.ini`、`fastcgi_split_path_info` |
| IIS | 短文件名、`web.config`、ASP.NET 版本 |
| Kubernetes | `/api`、`/metrics`、dashboard、etcd 2379 |
| Jenkins / GitLab | 未授权 `/script`、注册开关、项目可见性 |
