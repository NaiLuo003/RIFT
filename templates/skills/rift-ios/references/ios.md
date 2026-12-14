# iOS

## 越狱与工具

| 工具 | 用途 |
| --- | --- |
| `frida` / `objection` | 动态 hook、SSL unpinning |
| `class-dump` | Objective-C 头文件 |
| `Hopper`/`IDA` | 静态分析 |
| `ipatool`/`frida-ios-dump` | 取解密后的 IPA |
| `otool`/`jtool2` | Mach-O 结构 |
| `keychain_dumper` | 越狱设备钥匙串 |

## SSL Pinning 绕过

```javascript
// Frida：常见 pinning 库
if (ObjC.available) {
  const NSURLSession = ObjC.classes.NSURLSession;
  Interceptor.attach(NSURLSession['- URLSession:didReceiveChallenge:completionHandler:'].implementation, {
    onEnter(args) {
      const completion = new ObjC.Block(args[4]);
      completion.implementation = function(session, challenge, credential) {
        completion(true, ObjC.classes.NSURLCredential.credentialForTrust(challenge.protectionSpace().serverTrust()));
      };
    }
  });
}
```

- 低版本可用 `objection -g BUNDLE explore` → `ios sslpinning disable`
- Flutter/RN 的 pinning 在 Dart/JS 层，需要按框架处理（见 `flutter-rn.md`）

## 越狱检测

常见检测点：

```text
Cydia/Sileo 路径、/Applications、/bin/bash、/usr/sbin/sshd
fork() 成功、dyld 镜像、URL scheme cydia://
sysctl、stat、access、UIApplication canOpenURL
```

绕过：hook 对应函数返回 false/空；Frida 隐藏（改名、端口、线程名）。

## 数据存储

- Keychain：越狱设备可 dump；非越狱看应用是否设 `kSecAttrAccessible`
- `NSUserDefaults`/plist：沙盒内明文
- SQLite/CoreData：沙盒内
- 剪贴板、日志、备份（iTunes 备份可解）

## 判定

- 能读到敏感数据/绕过 pinning 看到明文请求/伪造身份成功
- 只解包成功不算
- 记录设备状态（越狱/未越狱）、iOS 版本、应用版本

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 应用闪退 | 检测到 Frida/越狱；先隐藏 |
| pinning 不生效 | 换 hook 点（SecTrustEvaluate/boringssl） |
| 无越狱设备 | 重签 + 自签，或仅静态分析 |
| 加固/混淆 | 先脱壳/去混淆 |
