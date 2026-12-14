# 子域枚举

## 被动源

```bash
# 证书透明度
curl -s "https://crt.sh/?q=%25.DOMAIN&output=json" | jq -r '.[].name_value' | sed 's/\*\.//g' | sort -u

# 被动 DNS / 历史记录
subfinder -d DOMAIN -all -silent
amass enum -passive -d DOMAIN
```

外部数据源（FOFA / Shodan / SecurityTrails）按账号可用性取；用 `cert` 的 `issuer` 与 `SAN` 找同证书下的兄弟域。

## 爆破

```bash
# 字典优先级：通用 > 业务词 > 环境词
ffuf -u https://FUZZ.DOMAIN -w subdomains.txt -mc all -fs 0 -rate 100
```

环境词固定带一批：`dev test staging uat pre prod gray beta admin api gateway vpn oa mail git jenkins`.

## 通配符判定

```bash
# 随机 5 个不存在的子域，若都解析到同一 IP，就是通配
for i in 1 2 3 4 5; do dig +short $RANDOM.DOMAIN; done
```

通配存在时，把结果按 IP 分组，只保留 IP 与通配不同的记录。

## 排列组合

已知 `a.b.DOMAIN` 与 `c.b.DOMAIN` 时，对 `b` 做：

- 前后缀：`dev-b`、`b-dev`、`b1`、`b2`
- 分隔符替换：`-` / `.` / 下划线互换
- 缩写展开：`api` ↔ `api-gateway`、`prod` ↔ `production`

## 输出格式

```text
子域	解析IP	状态码	标题	技术栈	来源
```

同一子域多 IP 时按行展开，不合并 —— 后面按 IP 做资产归属时要用。
