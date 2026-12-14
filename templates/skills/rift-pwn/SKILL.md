---
name: rift-pwn
description: 二进制利用（分类）——先列保护与输入面：checksec、崩溃点、可控长度、泄漏源。先按叶子分发，叶子未装时按本文骨架执行。
metadata:
  author: wzzbl
  tags: [rift, parent, pwn-3]
  keys: ["pwn", "溢出", "堆", "UAF", "ROP", "格式化字符串"]
---

# rift-pwn · 二进制利用（PWN-3）

父技能是分类索引，不是正文。叶子已落盘时直接走叶子；只有叶子未装时才按本文骨架执行。

## 作业四步

1. **定位** —— 先列保护与输入面：checksec、崩溃点、可控长度、泄漏源。
2. **最小动作** —— 按 primitive → leak/control → 派生状态 → 最终载荷 → 验证效果 推进；每步写偏移来源。
3. **判定** —— 交保护清单 + 偏移来源 + 双模式 exploit.py + 三次稳定复跑证据。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 叶子

| 叶子 | 说明 |
| --- | --- |
| `rift-stack` | 栈溢出与返回地址 —— canary 绕过、ret2libc、栈对齐、偏移确认 |
| `rift-heap` | 堆利用与 UAF —— tcache/fastbin、double free、UAF、堆布局与泄漏 |
| `rift-rop` | ROP 与调用链 —— gadget 检索、ret2csu、SROP、栈迁移 |
| `rift-fmt` | 格式化字符串 —— %p 泄漏、%n 写入、参数定位、任意地址写 |
| `rift-kernel` | 内核利用 —— Linux 内核 UAF / 堆喷 / 提权原语与 KASLR/SMEP/SMAP 绕过 |

## 缺参

`BIN` / `LIBC` / `OFFSET` / `GADGET` / `HOST` / `PORT` —— 缺哪个填哪个，不追问。

当前:对象 / 结果 / 下一步
