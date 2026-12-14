# 原语与堆喷

## 常见原语

| 原语 | 触发 | 用途 |
| --- | --- | --- |
| UAF | 释放后仍可操作 | 重占对象、改函数指针 |
| 越界写 | 相邻对象覆盖 | 改 cred / 函数表 |
| 竞态 | 双线程同一对象 | use-after-free 窗口 |
| 未初始化 | 栈/堆残留 | 泄漏指针 |
| 任意写 | 写原语 | 改 `modprobe_path` / `core_pattern` / cred |

## 堆喷对象

| 对象 | 大小 | 特点 |
| --- | --- | --- |
| `msg_msg` | 可控（含 header） | 经典，可读可写，适合 UAF 重占 |
| `tty_struct` | 固定 | 含函数指针，常配合 UAF |
| `pipe_buffer` | 固定 | `page` 指针可劫持，Dirty Pipe 相关 |
| `seq_operations` | 小 | 函数指针表，易覆盖 |
| `sk_buff` | 可控 | 网络包喷，适合大块 |
| `setxattr` / `user_key_payload` | 可控 | 早期常用，现受限制 |

## 提权原语

```text
modprobe_path：任意写 → 改成攻击者脚本路径 → 触发未知二进制执行
core_pattern：任意写 → 管道命令 → 触发崩溃
cred 结构：任意写 → 改 uid/gid 为 0，或直接改 current->cred
函数指针：控制 RIP → ROP 提权 / 关保护位
```

## 泄漏来源

- `/proc/kallsyms`（`kptr_restrict=0`）
- `dmesg`（`dmesg_restrict=0`）
- 未初始化栈/堆里的内核指针
- 模块基址（`/sys/module/<name>/sections/.text` 权限允许时）
- 时序/错误信息（部分 CTF 题故意留）

## 利用骨架

```python
from pwn import *

io = process(["qemu-system-x86_64", ...])
# 1. 泄漏内核基址
leak = u64(io.recvline()[:8])
base = leak - OFFSET
# 2. 构造 UAF/越界触发
# 3. 写 modprobe_path 或 cred
# 4. 触发并读 flag
io.interactive()
```

## 判定

- 能稳定拿到 root 且不 panic，才算成功
- 只泄漏不写：`unverified`
- 堆喷失败看 slab 布局与分配大小是否匹配

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 喷不中 | 对齐对象大小、加 `sched_setaffinity` 固定 CPU |
| 概率性成功 | 加循环/重试、改用更稳的对象 |
| panic | 检查写地址与对象生命周期 |
| 受限内核 | 换原语（msg_msg → pipe_buffer → cred） |
