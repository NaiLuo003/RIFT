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
