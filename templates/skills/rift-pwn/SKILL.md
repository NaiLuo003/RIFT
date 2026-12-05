---
name: rift-pwn
description: 二进制利用：先列保护与输入面：checksec、崩溃点、可控长度、泄漏源。 触发词 pwn/溢出/堆/UAF/ROP/格式化字符串。先生成大类的三拍骨架，再分发到叶子技能。
metadata:
  author: wzzbl
  tags: [rift, parent, pwn-3]
---

# rift-pwn · 二进制利用（PWN-3）

父技能。工单命中下列任一关键词时启用；随后按叶子技能细分执行。

**关键词**：pwn、溢出、堆、UAF、ROP、格式化字符串、shellcode、binary exploitation、heap、stack

## 三拍

1. **起手** —— 先列保护与输入面：checksec、崩溃点、可控长度、泄漏源。
2. **展开** —— 按 primitive → leak/control → 派生状态 → 最终载荷 → 验证效果 推进；每步写偏移来源。
3. **收口** —— 交保护清单 + 偏移来源 + 双模式 exploit.py + 三次稳定复跑证据。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 叶子

| 叶子 | 说明 | 关键词 |
| --- | --- | --- |
| `rift-stack` | 栈溢出与返回地址 —— canary 绕过、ret2libc、栈对齐、偏移确认 | 栈溢出 返回地址 canary ret2libc stack offset |
| `rift-heap` | 堆利用与 UAF —— tcache/fastbin、double free、UAF、堆布局与泄漏 | 堆 tcache fastbin UAF double free heap |
| `rift-rop` | ROP 与调用链 —— gadget 检索、ret2csu、SROP、栈迁移 | ROP JOP SROP gadget ret2csu 栈迁移 |
| `rift-fmt` | 格式化字符串 —— %p 泄漏、%n 写入、参数定位、任意地址写 | 格式化字符串 format string %p %n 任意写 |

## 缺参

`BIN` / `LIBC` / `OFFSET` / `GADGET` / `HOST` / `PORT` —— 缺哪个填哪个，不追问。

当前:对象 / 结果 / 下一步
