---
name: rift-ios
description: iOS 与跨端应用：IPA 解包、Mach-O 分析、越狱检测绕过、Flutter/RN 抓包。拿到 IPA/越狱设备，或目标是 Flutter/React Native 应用时。不用：Android（用 rift-apk）、纯 Web 小程序。
metadata:
  author: wzzbl
  parent: rift-mobile-wireless
  tags: [rift, leaf, rift-mobile-wireless]
  keys: ["iOS", "IPA", "Mach-O", "越狱", "Flutter", "React Native"]
---

# rift-ios · iOS 与跨端应用

IPA 解包、Mach-O 分析、越狱检测绕过、Flutter/RN 抓包。

**父技能**：`rift-mobile-wireless`　｜　**关键词**：iOS、IPA、Mach-O、越狱、Flutter、React Native

## 作业四步

1. **定位** —— 先判形态：IPA/Mach-O、越狱与否、加固/混淆、Flutter/RN。
2. **最小动作** —— 静态看 Mach-O/Info.plist；动态用 Frida/SSL unpinning；跨端抓包先定证书绑定。
3. **判定** —— 交解包结果、关键方法/字符串、hook 脚本、请求与判据。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 材料 | 先判什么 | 下一步 |
| --- | --- | --- |
| IPA | 是否加密/加固、Mach-O 架构 | 解包、class-dump、strings |
| 已越狱设备 | 越狱类型、Frida 可用性 | 动态 hook |
| 未越狱 | 可否重签、是否有调试权限 | 重打包 + 自签 |
| Flutter | `libapp.so`、`flutter_assets` | 抓包与 Dart 符号 |
| React Native | `index.android.bundle`/`main.jsbundle` | 解 bundle、hook |

## 最小可执行串

```bash
# 解包
unzip -o app.ipa -d out/
file out/Payload/*.app/*

# Mach-O 信息
otool -l out/Payload/*.app/AppBinary | grep -A4 LC_ENCRYPTION_INFO
class-dump -H out/Payload/*.app/AppBinary -o out/headers
strings -n 6 out/Payload/*.app/AppBinary | grep -iE 'http|token|keychain'

# Frida
frida-ps -U
frida -U -f BUNDLE_ID -l hook.js --no-pause
```

## 判据

- `hit`：拿到关键逻辑/密钥/接口，或 hook 后请求被解密可读
- 越狱检测绕过：hook 后原有检测返回 false 且功能正常
- 假点：只解包成功但无业务数据；只看到混淆字符串

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 二进制加密 | 从越狱设备 dump 解密后的 Mach-O |
| 越狱检测 | hook `FileManager`/`URL`/`sysctl`，或 Frida 隐藏 |
| 证书绑定 | SSL unpinning（见 `ios.md`） |
| Flutter 无符号 | 用 `blutter`/`reFlutter` 还原 Dart |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `APP_PKG` | 包名 |
| `IPA` | 由工单给定 |
| `FRIDA_SCRIPT` | Frida 脚本路径 |
| `DEVICE` | 读卡/调试设备 |

## 引用

正文只留决策与判据；细节按需 Read，不进常驻上下文。

- `references/ios.md`
- `references/flutter-rn.md`

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
