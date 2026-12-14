# 保护与绕过

| 保护 | 作用 | 绕过 |
| --- | --- | --- |
| KASLR | 随机化内核基址 | 信息泄漏、`kallsyms`、侧信道 |
| KPTI | 用户/内核页表隔离 | KPTI trampoline、`swapgs_restore...` |
| SMEP | 禁止内核执行用户页 | ROP 关 CR4 位、`native_write_cr4` |
| SMAP | 禁止内核访问用户页 | ROP 关位、`stac/clac` |
| FGKASLR | 函数级随机化 | 泄漏函数地址、找未随机段 |
| Stack Canary | 栈溢出保护 | 泄漏 canary、改堆原语 |
| CFI | 间接调用校验 | 找合法目标、数据面攻击 |

## 关保护位（x86_64）

```asm
; CR4.SMEP = bit 20, CR4.SMAP = bit 21
mov rdi, cr4
and rdi, ~(1<<20 | 1<<21)
mov cr4, rdi
ret
```

常用做法：ROP 到 `native_write_cr4`，或找 `mov cr4, rdi; ret` gadget。

## KPTI

内核态返回用户态要走 trampoline：

```text
swapgs_restore_regs_and_return_to_usermode + 22
```

用 ROP 链布置 `rax/rdi` 与 `iretq` 帧（`rip / cs / rflags / rsp / ss`）。

## KASLR 泄漏

- `/proc/kallsyms` 可读时直接取
- `dmesg` 里的函数地址
- 堆/栈未初始化残留
- 模块 `.text` 地址
- 时序与错误信息

## FGKASLR

- 函数间随机化，但同一函数内偏移不变
- 先泄漏一个函数地址，再算目标函数偏移
- 未随机化的段（`.entry.text`、部分 `.data`）仍可用

## 判定

- 关保护后能跳用户页执行（`ret2usr`）或写 cred
- 每次改动只动一个保护位，便于定位失败原因

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| gadget 找不到 | 扩大搜索范围、用 `ropper`/`ROPgadget`，或换 `native_write_cr4` |
| 返回用户态崩溃 | 检查 `iretq` 帧与 `swapgs` |
| 泄漏地址不稳定 | 固定 CPU、禁用 ASLR 测试、换泄漏源 |
| 有 CFI | 走数据面（cred/modprobe_path）而非控制流 |
