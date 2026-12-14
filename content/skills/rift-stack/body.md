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
