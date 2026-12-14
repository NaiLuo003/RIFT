---
name: rift-mobile-wireless
description: 移动与无线（分类）——先定平台与保护：Android/iOS、加固、证书绑定、root/越狱检测。先按叶子分发，叶子未装时按本文骨架执行。
metadata:
  author: wzzbl
  tags: [rift, parent, mw-3]
  keys: ["APK", "IPA", "Frida", "root", "越狱", "WiFi"]
---

# rift-mobile-wireless · 移动与无线（MW-3）

父技能是分类索引，不是正文。叶子已落盘时直接走叶子；只有叶子未装时才按本文骨架执行。

## 作业四步

1. **定位** —— 先定平台与保护：Android/iOS、加固、证书绑定、root/越狱检测。
2. **最小动作** —— 静态看结构，动态看运行时；hook 优先，重打包兜底。
3. **判定** —— 交可复现的 hook 脚本或重打包产物 + 检测绕过点 + 版本指纹。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 叶子

| 叶子 | 说明 |
| --- | --- |
| `rift-apk` | APK 逆向与重打包 —— 解包、反编译、加固识别、改包重签与完整性绕过 |
| `rift-frida` | Frida 与运行时 hook —— Java/Native hook、SSL unpinning、root/模拟器检测绕过 |
| `rift-wifi` | 无线与 WPA —— 握手捕获、PMKID、字典与规则、evil twin 与认证面 |
| `rift-rfid` | RFID 与近场 —— 低频/高频卡读取、克隆、BLE 与 NFC 交互面 |
| `rift-ios` | iOS 与跨端应用 —— IPA 解包、Mach-O 分析、越狱检测绕过、Flutter/RN 抓包 |

## 缺参

`APP_PKG` / `APK` / `FRIDA_SCRIPT` / `BSSID` / `INTERFACE` —— 缺哪个填哪个，不追问。

当前:对象 / 结果 / 下一步
