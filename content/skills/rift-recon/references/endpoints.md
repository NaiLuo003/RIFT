# 接口与参数面

## 来源顺序

1. 首页与登录页的 JS：`grep -oE '"/[a-zA-Z0-9_./-]+"' app.js | sort -u`
2. Source map：`//# sourceMappingURL=` 指向的 `.map` 若未删，还原全部模块路径
3. 历史 URL：`gau TARGET`、Wayback、Common Crawl
4. 文档：`/swagger-ui.html`、`/v2/api-docs`、`/openapi.json`、`/graphql`
5. 目录爆破：`ffuf` 只作补充，JS 里已有的路径优先

```bash
gau TARGET | awk -F'?' '{print $1}' | sort -u > out/paths.txt
curl -s https://TARGET/swagger-ui.html -o out/swagger.html -w '%{http_code}\n'
```

## 参数面

```bash
# 从历史 URL 抽参数名
gau TARGET | grep '?' | sed 's/.*?//' | tr '&' '\n' | cut -d= -f1 | sort | uniq -c | sort -rn

# 常见隐藏参数
ffuf -u 'https://TARGET/ENDPOINT?FUZZ=1' -w params.txt -mc all -fs 0
```

参数名优先取业务词：`id uid user_id order_id token page size callback url redirect file path cmd`.

## 判定

- 新参数导致响应差异（长度/状态/字段）→ 记入参数面，进入 `rift-sqli` / `rift-access`
- 接口返回 401/403 但响应体结构完整 → 未授权候选，先看字段是否含敏感信息
- GraphQL：`__schema`  introspection 是否开放；关闭时试字段猜测与批量查询
- 同路径不同方法：`GET` 拒绝、`POST` 接受，或反之 —— 方法覆盖常被忽略

## 落盘

```text
URL	方法	状态码	参数	鉴权要求	备注
```

参数面清单按入口分组，后续每个叶子只从这份清单里取目标，不重复扫。
