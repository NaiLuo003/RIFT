---
name: rift-frida
description: Frida 与运行时 hook：Java/Native hook、SSL unpinning、root/模拟器检测绕过。「Frida」「hook」「SSL」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-mobile-wireless
  tags: [rift, leaf, rift-mobile-wireless]
  keys: ["Frida", "hook", "SSL", "pinning", "root", "检测", "objection"]
---

# rift-frida · Frida 与运行时 hook

Java/Native hook、SSL unpinning、root/模拟器检测绕过。

**父技能**：`rift-mobile-wireless`　｜　**关键词**：Frida、hook、SSL、pinning、root、检测、objection

## 作业四步

1. **定位** —— 先定 hook 层：Java 方法、Native 导出、libc 调用、JNI 注册。
2. **最小动作** —— 给最小 hook（打印参数/改返回值），验证后再扩到绕过类。
3. **判定** —— 交可复跑脚本 + 命中日志 + 目标版本 + 失效条件。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 目标 | hook 点 | 判据 |
| --- | --- | --- |
| Java 逻辑 | 类方法/构造 | 参数/返回值变化 |
| Native | `libc`/`libssl` 导出 | 调用参数与返回 |
| SSL pinning | `X509TrustManager`/`SSLContext` | 请求可被抓 |
| Root 检测 | 文件/属性/`su` 调用 | 检测返回 false |
| 模拟器检测 | 属性/传感器 | 返回真机值 |

## 最小可执行串

```javascript
Java.perform(function () {
  var C = Java.use('com.target.Class');
  C.method.implementation = function (a) {
    console.log('arg', a, 'ret', this.method(a));
    return this.method(a);
  };
});
```

```bash
frida -U -f BUNDLE_ID -l hook.js --no-pause
objection -g BUNDLE_ID explore   # android sslpinning disable / root disable
```

## 判据

- `hit`：hook 生效，目标行为改变或明文可见
- 记录：类/方法/偏移、脚本、复跑命令
- 只注入成功不算

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 类找不到 | 用 jadx 确认混淆名/动态加载 |
| 闪退 | 检测到 Frida；先隐藏/改名 |
| Native hook 失败 | 确认架构与导出符号 |
| 抓不到包 | 检查 pinning 层（Java/native/Dart） |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `APP_PKG` | 包名 |
| `FRIDA_SCRIPT` | Frida 脚本路径 |
| `CLASS` | 类名 |
| `METHOD` | 方法名 |
| `HOST` | 主机名或 IP |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
