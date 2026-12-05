---
name: rift-rop
description: ROP 与调用链：gadget 检索、ret2csu、SROP、栈迁移。触发词 ROP/JOP/SROP/gadget/ret2csu。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-pwn]
---

# rift-rop · ROP 与调用链

gadget 检索、ret2csu、SROP、栈迁移。

**父技能**：`rift-pwn`　｜　**关键词**：ROP、JOP、SROP、gadget、ret2csu、栈迁移

## 三拍

1. **起手** —— 先定可用 gadget 与寄存器控制面；没有 pop rdi 就找替代链。
2. **展开** —— 按调用约定拼链：参数 → 函数 → 返回；缺 gadget 用 ret2csu / 栈迁移。
3. **收口** —— 交 gadget 地址表、调用链、栈布局图、稳定复跑证据。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `BIN` | 目标二进制路径 |
| `LIBC` | libc 文件或版本 |
| `GADGET` | gadget 地址 |
| `OFFSET` | 文件或内存偏移 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
