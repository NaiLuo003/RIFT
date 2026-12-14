---
name: rift-rop
description: ROP 与调用链：gadget 检索、ret2csu、SROP、栈迁移。「ROP」「JOP」「SROP」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-pwn
  tags: [rift, leaf, rift-pwn]
  keys: ["ROP", "JOP", "SROP", "gadget", "ret2csu", "栈迁移"]
---

# rift-rop · ROP 与调用链

gadget 检索、ret2csu、SROP、栈迁移。

**父技能**：`rift-pwn`　｜　**关键词**：ROP、JOP、SROP、gadget、ret2csu、栈迁移

## 作业四步

1. **定位** —— 先定可用 gadget 与寄存器控制面；没有 pop rdi 就找替代链。
2. **最小动作** —— 按调用约定拼链：参数 → 函数 → 返回；缺 gadget 用 ret2csu / 栈迁移。
3. **判定** —— 交 gadget 地址表、调用链、栈布局图、稳定复跑证据。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 条件 | 技术 | 要点 |
| --- | --- | --- |
| 有足够 gadget | ret2libc / ROP | 控 rdi/rsi/rdx，栈对齐 |
| 无 pop rdx | ret2csu | `__libc_csu_init` 两组 gadget |
| 栈空间不足 | 栈迁移 | `leave; ret` / `xchg rsp` |
| 有 sigreturn | SROP | `rax=15` + 伪造 frame |
| 有 seccomp | ORW | open/read/write 链 |
| 32 位 | ret2dlresolve | 伪造符号解析 |

## 最小可执行串

```bash
ROPgadget --binary BIN --only 'pop|ret'
ropper --file BIN --search 'pop rdi; ret'
one_gadget libc.so.6
```

```python
from pwn import *
rop = ROP(elf)
rop.raw(rop.ret)                 # 栈对齐
rop.call(elf.plt['puts'], [elf.got['puts']])
rop.call(elf.symbols['main'])
```

## 判据

- `hit`：链执行到目标调用（shell/读 flag），本地与远端都稳定
- gadget 地址来自当前二进制/libc，附偏移
- 只泄漏不执行：`unverified`

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 段错误 | 栈对齐、gadget 地址、参数顺序 |
| 缺 gadget | 换 ret2csu / libc gadget / 栈迁移 |
| seccomp 拦 | 改 ORW，或换 openat |
| 远端崩 | 核对 libc 版本与基址 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `BIN` | 目标二进制路径 |
| `LIBC` | libc 文件或版本 |
| `GADGET` | gadget 地址 |
| `OFFSET` | 文件或内存偏移 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
