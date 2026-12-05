---
name: rift-stack
description: 栈溢出与返回地址：canary 绕过、ret2libc、栈对齐、偏移确认。触发词 栈溢出/返回地址/canary/ret2libc/stack。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-pwn]
---

# rift-stack · 栈溢出与返回地址

canary 绕过、ret2libc、栈对齐、偏移确认。

**父技能**：`rift-pwn`　｜　**关键词**：栈溢出、返回地址、canary、ret2libc、stack、offset

## 三拍

1. **起手** —— 先找崩溃点与覆盖偏移：cyclic / 寄存器 / 栈回溯三选一，不猜。
2. **展开** —— 先控制 RIP，再找泄漏与 gadget；本地通后切远端。
3. **收口** —— 交偏移来源、libc/基址算法、栈对齐修正、双模式 exploit.py。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `BIN` | 目标二进制路径 |
| `LIBC` | libc 文件或版本 |
| `OFFSET` | 文件或内存偏移 |
| `GADGET` | gadget 地址 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
