---
name: rift-mobile-wireless
description: 移动与无线：先定平台与保护：Android/iOS、加固、证书绑定、root/越狱检测。 触发词 APK/IPA/Frida/root/越狱/WiFi。先生成大类的三拍骨架，再分发到叶子技能。
metadata:
  author: wzzbl
  tags: [rift, parent, mw-3]
---

# rift-mobile-wireless · 移动与无线（MW-3）

父技能。工单命中下列任一关键词时启用；随后按叶子技能细分执行。

**关键词**：APK、IPA、Frida、root、越狱、WiFi、WPA、BLE、RFID、小程序

## 三拍

1. **起手** —— 先定平台与保护：Android/iOS、加固、证书绑定、root/越狱检测。
2. **展开** —— 静态看结构，动态看运行时；hook 优先，重打包兜底。
3. **收口** —— 交可复现的 hook 脚本或重打包产物 + 检测绕过点 + 版本指纹。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 叶子

| 叶子 | 说明 | 关键词 |
| --- | --- | --- |
| `rift-apk` | APK 逆向与重打包 —— 解包、反编译、加固识别、改包重签与完整性绕过 | APK apktool jadx smali 重打包 加固 签名 |
| `rift-frida` | Frida 与运行时 hook —— Java/Native hook、SSL unpinning、root/模拟器检测绕过 | Frida hook SSL pinning root 检测 objection |
| `rift-wifi` | 无线与 WPA —— 握手捕获、PMKID、字典与规则、evil twin 与认证面 | WiFi WPA 握手 PMKID aircrack hashcat evil twin BSSID |
| `rift-rfid` | RFID 与近场 —— 低频/高频卡读取、克隆、BLE 与 NFC 交互面 | RFID NFC BLE 克隆 低频 高频 Proxmark |

## 缺参

`APP_PKG` / `APK` / `FRIDA_SCRIPT` / `BSSID` / `INTERFACE` —— 缺哪个填哪个，不追问。

当前:对象 / 结果 / 下一步
