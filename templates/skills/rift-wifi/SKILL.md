---
name: rift-wifi
description: 无线与 WPA：握手捕获、PMKID、字典与规则、evil twin 与认证面。「WiFi」「WPA」「握手」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-mobile-wireless
  tags: [rift, leaf, rift-mobile-wireless]
  keys: ["WiFi", "WPA", "握手", "PMKID", "aircrack", "hashcat", "evil twin", "BSSID"]
---

# rift-wifi · 无线与 WPA

握手捕获、PMKID、字典与规则、evil twin 与认证面。

**父技能**：`rift-mobile-wireless`　｜　**关键词**：WiFi、WPA、握手、PMKID、aircrack、hashcat、evil twin、BSSID

## 作业四步

1. **定位** —— 先扫描周边：BSSID、加密类型、可用客户端、是否支持 PMKID。
2. **最小动作** —— 抓包 → 转哈希 → 按规则破解；无客户端就等或造流量。
3. **判定** —— 交捕获命令 + 哈希文件 + 破解命令与耗时 + 失败时的下一步。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 目标 | 方法 | 前提 |
| --- | --- | --- |
| WPA/WPA2 握手 | 抓 4-way handshake | 能监听且有人连接 |
| PMKID | 抓 RSN IE | AP 支持 |
| 弱口令 | 字典/规则 | 有握手/PMKID |
| 企业网 | 证书/账号 | 802.1X 配置 |
| Evil Twin | 伪造 AP + 门户 | 独立网卡 |

## 最小可执行串

```bash
airmon-ng start wlan0
airodump-ng wlan0mon -w cap --bssid BSSID -c CH
# 等待握手或主动 deauth（只打目标 BSSID）
aircrack-ng -w WORDLIST cap-01.cap
# PMKID
hcxdumptool -i wlan0mon -o pmkid.pcapng --enable_status=1
hashcat -m 22000 pmkid.pcapng WORDLIST
```

## 判据

- `hit`：握手/PMKID 抓到且字典命中，得到可用口令
- 只抓到包不算；记录 BSSID、信道、加密类型
- Evil Twin：客户端连接到伪造 AP 并提交凭据

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 抓不到握手 | 换信道/等重连/调整 deauth |
| 无 PMKID | AP 不支持；改抓握手 |
| 字典不中 | 换规则/本地特征字典 |
| 企业网 | 转证书/账号面（802.1X） |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `INTERFACE` | 网卡接口 |
| `BSSID` | 无线 AP 的 BSSID |
| `CAP_FILE` | 抓包文件 |
| `WORDLIST` | 字典路径 |
| `HANDSHAKE` | 握手包路径 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
