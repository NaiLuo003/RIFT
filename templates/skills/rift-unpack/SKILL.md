---
name: rift-unpack
description: 脱壳与解混淆：UPX/Themida/VMProtect 类壳的识别、内存 dump、OEP 还原。「脱壳」「加壳」「UPX」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-rev
  tags: [rift, leaf, rift-rev]
  keys: ["脱壳", "加壳", "UPX", "Themida", "VMProtect", "dump", "OEP", "unpack"]
---

# rift-unpack · 脱壳与解混淆

UPX/Themida/VMProtect 类壳的识别、内存 dump、OEP 还原。

**父技能**：`rift-rev`　｜　**关键词**：脱壳、加壳、UPX、Themida、VMProtect、dump、OEP、unpack

## 作业四步

1. **定位** —— 先判壳型：节名、节熵、导入表规模、入口段特征。
2. **最小动作** —— 跑起来再 dump：断在 OEP 或区段解密完成后，抓内存镜像、修 IAT、重建节表。
3. **判定** —— 交 dump 脚本/命令序列 + 修复后能否被 IDA 正常识别的判定。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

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

## 参数

| 占位符 | 含义 |
| --- | --- |
| `SAMPLE` | 样本路径 |
| `OEP` | 原始入口点 |
| `DUMP_TOOL` | dump 工具 |
| `IAT_FIX` | IAT 修复方式 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
