---
name: rift-rfid
description: RFID 与近场：低频/高频卡读取、克隆、BLE 与 NFC 交互面。触发词 RFID/NFC/BLE/克隆/低频。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-mobile-wireless]
---

# rift-rfid · RFID 与近场

低频/高频卡读取、克隆、BLE 与 NFC 交互面。

**父技能**：`rift-mobile-wireless`　｜　**关键词**：RFID、NFC、BLE、克隆、低频、高频、Proxmark

## 三拍

1. **起手** —— 先定频段与协议：125kHz / 13.56MHz、Mifare 类型、BLE GATT 服务。
2. **展开** —— 读 → 解析 → 模拟/写卡；加密卡先看能不能拿到密钥。
3. **收口** —— 交读取命令 + dump 文件 + 克隆/模拟步骤 + 目标设备接受度验证。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `FREQ` | 频段 |
| `CARD` | 卡片类型 |
| `DUMP_FILE` | dump 文件 |
| `DEVICE` | 读卡/调试设备 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
