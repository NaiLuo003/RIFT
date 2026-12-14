---
name: rift-pcap
description: 流量分析：pcap 过滤、协议还原、C2 特征、外带通道识别。「流量」「pcap」「Wireshark」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-lab
  tags: [rift, leaf, rift-lab]
  keys: ["流量", "pcap", "Wireshark", "C2", "外带", "协议还原"]
---

# rift-pcap · 流量分析

pcap 过滤、协议还原、C2 特征、外带通道识别。

**父技能**：`rift-lab`　｜　**关键词**：流量、pcap、Wireshark、C2、外带、协议还原

## 作业四步

1. **定位** —— 先看会话矩阵与 DNS，再看载荷；先找规律再看内容。
2. **最小动作** —— 按通道拆：HTTP/HTTPS/DNS/自定义；加密流量看时序与长度分布。
3. **判定** —— 交过滤表达式 + 关键会话清单 + 判定依据。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 目标 | 过滤器 | 看什么 |
| --- | --- | --- |
| 协议还原 | `tcp.port==80`、`http` | Host/URI/UA/请求体 |
| 证书/域名 | `tls.handshake`、`dns` | SNI、DNS 查询名 |
| C2 心跳 | `tcp.flags.syn==1` | 固定间隔、固定长度 |
| 外带 | `dns.qry.name`、`http.request` | 长域名、编码数据 |
| 文件 | `http.file_data`、`smb` | 落地文件与哈希 |

## 最小可执行串

```bash
tshark -r CAP_FILE -Y 'http.request' -T fields -e http.host -e http.request.uri | sort | uniq -c | sort -rn
tshark -r CAP_FILE -Y 'dns.qry.name' -T fields -e dns.qry.name | sort | uniq -c | sort -rn | head
tshark -r CAP_FILE -Y 'tls.handshake.extensions_server_name' -T fields -e tls.handshake.extensions_server_name | sort -u
```

心跳判定：同一目标、间隔方差小、长度固定 → 候选 C2；再看 payload 是否编码。

## 判据

- `hit`：还原出可读协议/文件，或 C2 心跳三要素（目标、间隔、长度）成立
- 外带：DNS/HTTP 里出现编码后的数据，且能解码
- 只看到异常流量：`unverified`，需关联进程

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| TLS 加密 | 看 SNI/证书/JA3/时序 |
| 无 DNS | 查 DoH/DoT、IP 直连 |
| 心跳不稳 | 扩大窗口，找休眠/抖动 |
| 分片/隧道 | 还原上层协议后再判 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `PCAP` | 流量文件 |
| `FILTER` | 过滤表达式 |
| `SESSION` | 会话标识 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
