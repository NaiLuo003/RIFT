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
