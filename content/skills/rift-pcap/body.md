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
