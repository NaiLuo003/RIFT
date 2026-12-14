# Flutter / React Native

## Flutter

特征：

```text
Payload/*.app/Frameworks/App.framework/App        # Dart AOT
Payload/*.app/Frameworks/App.framework/flutter_assets/
libapp.so（Android）
```

- 抓包：Flutter 默认不走系统代理，需要 `reFlutter` 打补丁或 hook BoringSSL
- 符号：`blutter` 还原 Dart 快照，得到类/方法名
- 证书绑定：常见在 Dart 层实现，需 patch `libflutter.so` 或 hook `ssl_verify_cert_chain`

```bash
# reFlutter（授权环境）
reflutter app.apk
# 输出重打包后的 APK，按提示配置代理
```

## React Native

特征：

```text
assets/index.android.bundle（Android）
main.jsbundle（iOS）
```

- bundle 可能是明文 JS 或 Hermes 字节码
- Hermes：用 `hbctool`/`hermes-dec` 反编译/反汇编
- 抓包：RN 默认走系统代理；有 pinning 时 hook `OkHttp`/`NSURLSession`
- 密钥/接口：在 bundle 里搜 `api`、`token`、`https://`

```bash
# 明文 bundle
strings -n 8 assets/index.android.bundle | grep -E 'https?://|token|api'
# Hermes
hbctool disasm index.android.bundle out
```

## 通用

| 目标 | 手法 |
| --- | --- |
| 证书绑定 | Frida hook 框架函数；Flutter 需 patch |
| 请求加密 | hook 加解密函数，打印明文 |
| 设备指纹 | hook 采集函数，返回固定值 |
| 反调试 | hook `ptrace`/`sysctl`/`isDebuggerConnected` |

## 判定

- 抓到明文请求/响应，或拿到加密密钥
- hook 后业务仍正常，说明绕过成功
- 只看到密文不算；记录加密算法与密钥位置

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 无流量 | 检查代理、pinning、Flutter 补丁 |
| Hermes 反编译失败 | 确认版本，换 `hermes-dec` |
| 密钥在 native | 转 IDA/Ghidra 分析 `.so` |
| 应用检测 Frida | 先隐藏，再 hook |
