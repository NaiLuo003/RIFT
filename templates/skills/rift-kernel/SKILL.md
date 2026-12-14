---
name: rift-kernel
description: 内核利用：Linux 内核 UAF / 堆喷 / 提权原语与 KASLR/SMEP/SMAP 绕过。目标是内核模块/驱动、CTF 内核题，或提供了 vmlinux / 模块与 rootfs 时。不用：用户态堆、Windows 内核。
metadata:
  author: wzzbl
  parent: rift-pwn
  tags: [rift, leaf, rift-pwn]
  keys: ["内核", "kernel", "UAF", "modprobe_path", "KASLR", "SMEP", "msg_msg"]
---

# rift-kernel · 内核利用

Linux 内核 UAF / 堆喷 / 提权原语与 KASLR/SMEP/SMAP 绕过。

**父技能**：`rift-pwn`　｜　**关键词**：内核、kernel、UAF、modprobe_path、KASLR、SMEP、msg_msg

## 作业四步

1. **定位** —— 先列保护与环境：内核版本、KASLR/KPTI/SMEP/SMAP、可用原语与泄漏源。
2. **最小动作** —— 按 primitive → 泄漏 → 提权原语（cred / modprobe_path / core_pattern）→ 稳定触发 推进。
3. **判定** —— 交触发代码、原语地址来源、提权验证（id / 读 flag）、三次稳定复跑。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 给到的材料 | 先判什么 | 下一步 |
| --- | --- | --- |
| vmlinux + rootfs + 启动脚本 | 保护与版本 | 列 KASLR/KPTI/SMEP/SMAP、可用原语 |
| LKM 模块 + 用户态接口 | 接口与锁 | 找 UAF/竞态/越界，标可控长度 |
| 只有内核版本 | 已知 CVE | 版本 → 已知面，不先谈 0day |
| CTF 题（run.sh/qemu） | 加载方式 | 从启动参数看 `kaslr`/`smep`/`smap` |

## 最小可执行串

```bash
# 解包与保护
file KERNEL
strings KERNEL | grep -i 'Linux version'
grep -E 'kaslr|smep|smap|pti' run.sh
checksec --kernel KERNEL        # 有则用；没有就看启动参数

# 本地环境
qemu-system-x86_64 -kernel KERNEL -initrd rootfs.cpio.gz \
  -append "console=ttyS0 kaslr smep smap pti=on" -nographic
```

## 判据

- `hit`：稳定提权到 root（`id` 为 uid=0）并能读 flag，三次复跑成立
- 原语成立：能任意读/任意写/控制 RIP 之一，且地址来源可复述
- 假点：panic 或只泄漏地址（`unverified`，还需提权原语）
- 每一步写清：primitive → 泄漏 → 提权 → 稳定化

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| KASLR 无泄漏 | 找 `/proc/kallsyms`、dmesg、栈/堆泄漏、模块信息 |
| SMEP/SMAP 拦 | ROP 到 `native_write_cr4` 关位，或改走数据面 |
| KPTI 拦 | 用 KPTI trampoline（`swapgs_restore_regs_and_return_to_usermode`） |
| 堆喷不稳 | 换喷对象（msg_msg/tty/pipe_buffer），加固定堆布局 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `BIN` | 目标二进制路径 |
| `KERNEL` | 内核镜像 / 模块 / 版本 |
| `OFFSET` | 文件或内存偏移 |
| `GADGET` | gadget 地址 |

## 引用

正文只留决策与判据；细节按需 Read，不进常驻上下文。

- `references/primitives.md`
- `references/mitigations.md`

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
