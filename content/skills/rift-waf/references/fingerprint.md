# 指纹与阈值

## 产品线索

| 线索 | 可能产品 |
| --- | --- |
| `cf-ray`、`__cf_bm`、`cf-chl-*` | Cloudflare |
| `akamai-*`、`ak_bmsc`、`bm_sz` | Akamai |
| `x-amzn-requestid`、`x-amz-cf-id` | AWS WAF / CloudFront |
| `x-aliyun-*`、`aliyungf_tc` | 阿里云 WAF |
| `x-waf-*`、`waf-*`、`Server: *****` | 通用/自研 WAF |
| `incap_ses`、`visid_incap` | Imperva |
| `x-sucuri-*` | Sucuri |

```bash
curl -sS -D - -o /dev/null 'https://TARGET/' | grep -iE 'cf-|akamai|x-amz|x-waf|incap|sucuri|server'
```

## 拦截形态

| 形态 | 特征 | 含义 |
| --- | --- | --- |
| 硬拦截 | 403 + 固定拦截页 | 规则命中 |
| 软拦截 | 200 + 内容被替换/截断 | 响应改写 |
| 挑战 | 5xx + JS 挑战/验证码 | 人机校验 |
| 限速 | 429 / 连接重置 | 速率阈值 |
| 封禁 | 连续 403，换路径也拦 | IP/会话级封禁 |

## 阈值测量

```bash
# 触发序号
for i in $(seq 1 30); do
  code=$(curl -sS -o /dev/null -w '%{http_code}' "https://TARGET/ENDPOINT?PARAM=$i")
  echo "$i $code"
  [ "$code" = "403" ] && break
  sleep 0.3
done

# 封禁时长：每 30s 探一次，直到恢复
while :; do
  code=$(curl -sS -o /dev/null -w '%{http_code}' 'https://TARGET/')
  echo "$(date +%T) $code"
  [ "$code" != "403" ] && break
  sleep 30
done
```

记录：触发序号、时间窗、封禁维度（IP / 账号 / Cookie / 设备指纹）、恢复时间。

## 判定

- 指纹可信：至少两处互证（响应头 + 拦截页特征 + Cookie 名）
- 阈值可信：重复两次得到同一触发序号（±1）
- 只看到 403 不代表 WAF：可能是应用权限；用合法请求做基线对照

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 无指纹、全 403 | 先确认是否为应用层拒绝 |
| 封禁维度不明 | 分别换 IP / Cookie / UA，看哪个解除 |
| 挑战页 | 先过挑战，再谈 payload；不要硬刷 |
| CDN 回源 | 找真实源站 IP（历史 DNS/证书/子域），再决定打哪层 |
