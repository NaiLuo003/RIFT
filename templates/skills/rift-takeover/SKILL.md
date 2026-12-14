---
name: rift-takeover
description: 子域接管：悬挂 CNAME/NS/MX、云资源回收、接管后影响。子域解析到第三方服务，且该服务返回未认领/已删除错误时。不用：普通子域枚举、DNS 泛解析。
metadata:
  author: wzzbl
  parent: rift-web
  tags: [rift, leaf, rift-web]
  keys: ["子域接管", "subdomain takeover", "CNAME", "悬挂记录", "NS"]
---

# rift-takeover · 子域接管

悬挂 CNAME/NS/MX、云资源回收、接管后影响。

**父技能**：`rift-web`　｜　**关键词**：子域接管、subdomain takeover、CNAME、悬挂记录、NS

## 作业四步

1. **定位** —— 枚举 CNAME/MX/NS，标记指向第三方且响应异常的子域。
2. **最小动作** —— 按供应商错误页指纹确认可认领；认领前先验证影响范围。
3. **判定** —— 交子域、CNAME 目标、错误页指纹、认领可行性、影响（Cookie/OAuth/CSP）。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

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

## 参数

| 占位符 | 含义 |
| --- | --- |
| `DOMAIN` | 域名（AD 域或根域） |
| `WORDLIST` | 字典路径 |

## 引用

正文只留决策与判据；细节按需 Read，不进常驻上下文。

- `references/providers.md`

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
