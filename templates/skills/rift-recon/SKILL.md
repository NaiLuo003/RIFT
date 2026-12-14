---
name: rift-recon
description: 资产侦察与测绘：子域、端口、指纹、目录、接口与参数面枚举。拿到根域、品牌名或一组 URL，要先把资产面画清楚时。不用：已知入口的单点利用、白盒代码审计。
metadata:
  author: wzzbl
  parent: rift-web
  tags: [rift, leaf, rift-web]
  keys: ["侦察", "测绘", "子域", "端口", "指纹", "recon"]
---

# rift-recon · 资产侦察与测绘

子域、端口、指纹、目录、接口与参数面枚举。

**父技能**：`rift-web`　｜　**关键词**：侦察、测绘、子域、端口、指纹、recon

## 作业四步

1. **定位** —— 从根域铺开：证书透明度 → 子域 → 存活 → 指纹 → 目录。
2. **最小动作** —— 每层产出落文件，层层去重，别在一层里反复扫。
3. **判定** —— 交资产清单（URL/端口/指纹/入口）+ 高价值目标排序理由。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 输入形态 | 走哪条 | 期望产出 |
| --- | --- | --- |
| 只有根域 | CT 日志 + 被动子域 + 字典爆破 | 子域清单（去重、带解析结果） |
| 有子域清单 | 存活探测 → 指纹 → 目录 | 存活 URL + 技术栈 |
| 有 URL | 抓 JS / 历史 URL / 接口文档 | 接口与参数面 |
| 有资产清单无入口 | 目录与参数爆破 | 200/403/重定向三类清单 |

## 最小可执行串

```bash
# 1. 子域（被动优先，再爆破）
subfinder -d DOMAIN -all -silent > out/subs.txt
amass enum -passive -d DOMAIN -o out/subs2.txt
cat out/subs.txt out/subs2.txt | sort -u > out/subs.all.txt

# 2. 存活 + 指纹
cat out/subs.all.txt | dnsx -silent -a -resp | tee out/resolved.txt
cat out/subs.all.txt | httpx -silent -sc -title -tech-detect -o out/live.txt

# 3. 端口（限定 top 1000，先低速率）
naabu -list out/subs.all.txt -top-ports 1000 -rate 200 -o out/ports.txt

# 4. 目录与接口
ffuf -u https://TARGET/FUZZ -w WORDLIST -mc 200,204,301,302,401,403 -rate 50 -o out/dirs.json
```

## 判据

- 子域存活：`dnsx` 有 A 记录 **或** `httpx` 返回任意状态码
- 指纹可信：至少两处互证（响应头 + 页面路径/静态资源 hash），单靠 `Server` 头不算
- 目录命中：状态码与基线不同；403 也算命中（存在但拒绝），404 与通配 200 不算
- 全量呈现为 `scan.json`：每条带 `name` / `cmd` / `expect` / `why`，交 `tools/scan-runner.mjs` 执行

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 全部解析失败 | 换公共 DNS（1.1.1.1 / 8.8.8.8），确认不是本地 DNS 劫持 |
| 通配符解析（随机子域也解析） | 记录通配 IP，后续按 IP 差异过滤 |
| WAF 返回统一 403 | 降速、换 UA、换 Host 头；把拦截特征记进清单 |
| 目录全 200 | 判定为软 404，改用响应长度/相似度过滤 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `DOMAIN` | 域名（AD 域或根域） |
| `WORDLIST` | 字典路径 |
| `THREADS` | 并发数 |
| `RESULT_DIR` | 结果目录 |

## 引用

正文只留决策与判据；细节按需 Read，不进常驻上下文。

- `references/subdomain.md`
- `references/fingerprint.md`
- `references/endpoints.md`

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
