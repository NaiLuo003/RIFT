## 决策表

| 现象 | 先判什么 | 下一步 |
| --- | --- | --- |
| 统一 403 / 拦截页 | 产品指纹与拦截阈值 | 记录拦截特征，进入编码层 |
| 随机 403 / 429 | 封禁粒度（IP/账号/设备） | 降速、换源、换会话 |
| 同一 payload 偶发通过 | 规则归一化差异 | 固定一种编码，重复三次 |
| 响应 200 但内容被替换 | 软拦截 | 比较响应体差异，不只看状态码 |
| 验证码出现 | 触发条件与复用性 | 降速、复用 token、换通道 |

## 最小可执行串

```bash
# 1. 指纹：拦截页、响应头、请求 id
curl -sS -D - -o /tmp/block.html 'https://TARGET/ENDPOINT?PARAM=PAYLOAD'
grep -iE 'cloudflare|akamai|aliyun|waf|blocked|request id|incap_ses' /tmp/block.html

# 2. 阈值：同一请求连发，记录第一次被拦的序号与封禁时长
for i in $(seq 1 20); do
  curl -sS -o /dev/null -w "$i %{http_code}\n" 'https://TARGET/ENDPOINT?PARAM=1'
  sleep 0.5
done

# 3. 单变量对照：只改编码，其余不动
curl -sS -o /dev/null -w '%{http_code} %{size_download}\n' 'https://TARGET/ENDPOINT?PARAM=%27'
curl -sS -o /dev/null -w '%{http_code} %{size_download}\n' 'https://TARGET/ENDPOINT?PARAM=%2527'
```

## 判据

- `hit`：同一 payload 在只改一个变量后通过，且重复三次成立
- 假点：返回 200 但响应体是拦截页/空内容；把软拦截当通过
- 封禁：记录触发序号、封禁时长、封禁维度（IP / 账号 / 设备 / 会话）
- 绕过后仍要回到原注入判据（`rift-sqli` / `rift-xss`），WAF 通过不等于漏洞成立

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 编码层全拦 | 转语法层：换等价函数/标签/注释 |
| 语法层全拦 | 转传输层：Content-Type、分块、H2（见 `rift-smuggle`） |
| 传输层全拦 | 转行为层：降速、代理池、换会话/TLS |
| 账号级封禁 | 停手，记录特征；换账号与出口再测 |
