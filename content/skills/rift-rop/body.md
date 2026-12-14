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
