---
name: rift-wifi
description: 无线与 WPA：握手捕获、PMKID、字典与规则、evil twin 与认证面。触发词 WiFi/WPA/握手/PMKID/aircrack。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-mobile-wireless]
---

# rift-wifi · 无线与 WPA

握手捕获、PMKID、字典与规则、evil twin 与认证面。

**父技能**：`rift-mobile-wireless`　｜　**关键词**：WiFi、WPA、握手、PMKID、aircrack、hashcat、evil twin、BSSID

## 三拍

1. **起手** —— 先扫描周边：BSSID、加密类型、可用客户端、是否支持 PMKID。
2. **展开** —— 抓包 → 转哈希 → 按规则破解；无客户端就等或造流量。
3. **收口** —— 交捕获命令 + 哈希文件 + 破解命令与耗时 + 失败时的下一步。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `INTERFACE` | 网卡接口 |
| `BSSID` | 无线 AP 的 BSSID |
| `CAP_FILE` | 抓包文件 |
| `WORDLIST` | 字典路径 |
| `HANDSHAKE` | 握手包路径 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
