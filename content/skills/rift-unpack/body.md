## 决策表

| 现象 | 壳类型 | 下一步 |
| --- | --- | --- |
| `UPX0/UPX1` 节区 | UPX | `upx -d` |
| 高熵、入口在非标准节 | 压缩/加密壳 | 找 OEP，内存 dump |
| 反调试强、VM 字节码 | VMProtect/Themida | 动态跟踪 + 片段还原 |
| 导入表极少 | 加壳 | dump 后修 IAT |
| 段名随机、TLS 回调 | 保护壳 | 从 TLS/入口下断 |

## 最小可执行串

```bash
file SAMPLE
rabin2 -S SAMPLE
upx -d SAMPLE -o SAMPLE.unpacked          # UPX

# 动态找 OEP：入口下断，跳到新区段时 dump
r2 -d SAMPLE
> db <entry>
> dc
> dm                                # 内存映射，找大块可执行区
> dmd <addr> <size> > dump.bin
```

IAT 修复：`Scylla` / `ImpRec`；先看导入表是否为空或指向壳区。

## 判据

- `hit`：dump 出的镜像可运行、导入表可解析、OEP 正确
- 内存 dump 后用 `rabin2 -I` 看导入与入口
- 只脱外层但仍有内层 VM：`unverified`，记录层级

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| UPX 改头 | 手工还原节区或 `upx -d` 后修 |
| dump 不可运行 | 修 IAT、对齐节、修 OEP |
| 反调试 | 下 `IsDebuggerPresent`/`ptrace` 断点，改返回 |
| VM 保护 | 只还原关键分支，不做全量 |
