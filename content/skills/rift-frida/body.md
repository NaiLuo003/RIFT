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
