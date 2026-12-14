---
name: rift-rfid
description: RFID 与近场：低频/高频卡读取、克隆、BLE 与 NFC 交互面。「RFID」「NFC」「BLE」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-mobile-wireless
  tags: [rift, leaf, rift-mobile-wireless]
  keys: ["RFID", "NFC", "BLE", "克隆", "低频", "高频", "Proxmark"]
---

# rift-rfid · RFID 与近场

低频/高频卡读取、克隆、BLE 与 NFC 交互面。

**父技能**：`rift-mobile-wireless`　｜　**关键词**：RFID、NFC、BLE、克隆、低频、高频、Proxmark

## 作业四步

1. **定位** —— 先定频段与协议：125kHz / 13.56MHz、Mifare 类型、BLE GATT 服务。
2. **最小动作** —— 读 → 解析 → 模拟/写卡；加密卡先看能不能拿到密钥。
3. **判定** —— 交读取命令 + dump 文件 + 克隆/模拟步骤 + 目标设备接受度验证。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 频段/协议 | 卡类型 | 工具 |
| --- | --- | --- |
| 125 kHz | EM4100/HID | Proxmark3 / Flipper |
| 13.56 MHz | Mifare Classic/DESFire/NFC | Proxmark3 / ACR122U |
| BLE | GATT 服务 | nRF Connect / gatttool |
| NFC | NDEF/ISO14443 | 手机/PN532 |

## 最小可执行串

```bash
# Proxmark3（授权环境）
pm3 --> lf search
pm3 --> hf search
pm3 --> hf mf autopwn
pm3 --> hf mf dump
pm3 --> hf mf restore
```

```text
1. 识别频段与协议
2. 读 dump（明文卡直接读；加密卡先取密钥）
3. 分析扇区/数据布局
4. 模拟或写卡，验证目标设备接受
```

## 判据

- `hit`：目标读卡器/门禁接受克隆卡或模拟
- 只 dump 成功不算；记录卡类型、密钥来源、验证设备
- 加密卡：密钥来自已知漏洞/默认密钥/嗅探

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 读不到 | 确认频段/天线距离/卡类型 |
| 加密卡 | 收集 nonce/已知密钥/嗅探 |
| 克隆被拒 | 检查防复制机制（UID/Crypto） |
| BLE 无服务 | 确认配对/加密层 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `FREQ` | 频段 |
| `CARD` | 卡片类型 |
| `DUMP_FILE` | dump 文件 |
| `DEVICE` | 读卡/调试设备 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
