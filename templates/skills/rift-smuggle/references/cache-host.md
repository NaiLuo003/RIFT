# 缓存与 Host 头

## 缓存三要素

1. **缓存键**（key）：通常 = 方法 + 主机 + 路径 + 查询，有时含少量头
2. **未键输入**（unkeyed input）：影响响应但不进 key 的头/参数
3. **缓存规则**：哪些状态码与扩展名会被缓存、（`X-Cache: HIT`、`Age`、`CF-Cache-Status`）

## 未键输入探测

```text
X-Forwarded-Host: EVIL.tld
X-Forwarded-Scheme: http
X-Forwarded-Proto: http
X-Original-URL: /admin
X-Rewrite-URL: /admin
X-Host: EVIL.tld
Forwarded: host=EVIL.tld
```

逐个发送，观察响应里是否出现该值；出现即候选，再确认是否被缓存。

## 投毒流程

```text
1. 发带恶意头的请求 → 响应含恶意内容
2. 立即用不带头的请求访问同一 URL
3. 若仍拿到恶意内容 → 缓存已被投毒
4. 记录缓存存活时间（Age / TTL）与命中范围
```

## Host 头利用

| 场景 | 手法 | 影响 |
| --- | --- | --- |
| 密码重置链接用 Host | 改成攻击者域 | token 发到外部 |
| 绝对 URL 拼接 | Host 注入脚本/路径 | XSS / 开放重定向 |
| 路由按 Host | `Host: internal` | 绕过前置访问控制 |
| 缓存键含 Host | 投毒整个域 | 全站影响 |

## Web 缓存欺骗

```text
/user/profile.css → 被缓存为静态资源
/user/profile     → 受害者访问，缓存把私密内容存到 .css 路径
攻击者请求 .css → 读到他人资料
```

判定：私密响应被缓存且可通过另一路径读取。

## 判定与失败分支

- `hit`：无恶意头的后续请求仍命中恶意缓存；或私密内容可被他人读取
- 假点：缓存不生效（每次都 MISS）、响应里有 `Cache-Control: private`
- 失败：换路径参数、扩展名、分隔符（`;`、`%00`、`..%2f`），让缓存键与后端解析分叉
