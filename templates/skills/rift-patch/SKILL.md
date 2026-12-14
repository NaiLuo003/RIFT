---
name: rift-patch
description: 补丁与字节改写：内存/文件补丁、跳转改写、校验和修复、可复现补丁脚本。「补丁」「patch」「改字节」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-rev
  tags: [rift, leaf, rift-rev]
  keys: ["补丁", "patch", "改字节", "JMP", "NOP", "校验和", "内存补丁"]
---

# rift-patch · 补丁与字节改写

内存/文件补丁、跳转改写、校验和修复、可复现补丁脚本。

**父技能**：`rift-rev`　｜　**关键词**：补丁、patch、改字节、JMP、NOP、校验和、内存补丁

## 作业四步

1. **定位** —— 先留原件与哈希，再定位要改的那几个字节。
2. **最小动作** —— 写最小 diff：原字节 → 新字节 → 生效条件 → 是否触发完整性校验。
3. **判定** —— 交补丁脚本（可重复执行、幂等）+ 回滚脚本 + 校验和重算方式。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 目标 | 改什么 | 风险 |
| --- | --- | --- |
| 跳过分支 | `jz/jnz` → `jmp`/`nop` | 长度变化、校验和 |
| 返回值 | `mov eax,0` → `mov eax,1` | 调用方假设 |
| 字符串 | 原地等长替换 | 长度敏感 |
| 时间限制 | 改常量/跳过比较 | 多处比较 |
| 自校验 | 重算 CRC/签名 | 需找校验算法 |

## 最小可执行串

```python
from pathlib import Path

PATCHES = [
    (0x1A2C4, bytes.fromhex("7412"), bytes.fromhex("9090")),
    (0x1A2D0, bytes.fromhex("750E"), bytes.fromhex("EB0E")),
]
data = bytearray(Path("SAMPLE.orig").read_bytes())
for off, old, new in PATCHES:
    assert bytes(data[off:off+len(old)]) == old, hex(off)
    data[off:off+len(new)] = new
Path("SAMPLE.patched").write_bytes(data)
```

等长原则：能原地替换就不改长度；必须改长度时同步修头/校验。

## 判据

- `hit`：改后目标行为变化且程序不崩
- 每处补丁有 `地址 | 原字节 | 改后 | 效果`
- 内存补丁与文件补丁分开记；文件补丁附回滚
- 校验和未处理导致的崩溃：记录为下一步

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 改后崩溃 | 校验和/长度/对齐；先定位校验 |
| 补丁不生效 | 代码被解压/重定位到内存；改内存或找解压后地址 |
| 多处校验 | 全部定位后一次性改，逐项复测 |
| 签名保护 | 跳过验签或重签（有私钥时） |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `FILE` | 目标文件 |
| `OFFSET` | 文件或内存偏移 |
| `PATCH_BYTE` | 替换字节 |
| `CHECKSUM` | 校验和算法 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
