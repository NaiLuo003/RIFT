---
name: rift-stack
description: 栈溢出与返回地址：canary 绕过、ret2libc、栈对齐、偏移确认。「栈溢出」「返回地址」「canary」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-pwn
  tags: [rift, leaf, rift-pwn]
  keys: ["栈溢出", "返回地址", "canary", "ret2libc", "stack", "offset"]
---

# rift-stack · 栈溢出与返回地址

canary 绕过、ret2libc、栈对齐、偏移确认。

**父技能**：`rift-pwn`　｜　**关键词**：栈溢出、返回地址、canary、ret2libc、stack、offset

## 作业四步

1. **定位** —— 先找崩溃点与覆盖偏移：cyclic / 寄存器 / 栈回溯三选一，不猜。
2. **最小动作** —— 先控制 RIP，再找泄漏与 gadget；本地通后切远端。
3. **判定** —— 交偏移来源、libc/基址算法、栈对齐修正、双模式 exploit.py。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 保护 | 影响 | 绕过 |
| --- | --- | --- |
| NX | 栈不可执行 | ROP / ret2libc |
| Canary | 栈溢出检测 | 泄漏 canary、改 GOT、不覆盖 canary |
| PIE | 地址随机 | 泄漏代码/返回地址 |
| Full RELRO | GOT 只读 | 改 hook/返回地址/FSOP |
| seccomp | 限制 syscall | ORW / 换调用 |

## 最小可执行串

```bash
checksec --file=BIN
python - <<'PY'
from pwn import *
io = process('./BIN')
io.sendline(cyclic(200))
io.wait()
print(hex(cyclic_find(io.corefile.read(io.corefile.rsp, 4))))
PY
```

```python
from pwn import *
elf = ELF('./BIN'); libc = ELF('./libc.so.6')
io = process('./BIN')
rop = ROP(elf)
# 1. 泄漏 libc：write(1, got['puts'], 8) → 返回到 main
# 2. 算 libc base
# 3. 第二次：system('/bin/sh')
```

## 判据

- `hit`：本地拿到 shell 或读出 flag，远端连跑三次稳定
- 偏移来自崩溃现场（cyclic/核心转储），不猜
- 远端不通先查 libc 版本、泄漏基址、栈对齐

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 偏移不对 | 用核心转储/寄存器看真实覆盖点 |
| canary 报错 | 先泄漏 canary，或改用不覆盖 canary 的路径 |
| ret2libc 崩 | 检查栈对齐（加 `ret`）、libc 版本 |
| seccomp 拦 execve | 改 ORW 链 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `BIN` | 目标二进制路径 |
| `LIBC` | libc 文件或版本 |
| `OFFSET` | 文件或内存偏移 |
| `GADGET` | gadget 地址 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
