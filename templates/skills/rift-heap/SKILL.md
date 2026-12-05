---
name: rift-heap
description: 堆利用与 UAF：tcache/fastbin、double free、UAF、堆布局与泄漏。触发词 堆/tcache/fastbin/UAF/double free。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-pwn]
---

# rift-heap · 堆利用与 UAF

tcache/fastbin、double free、UAF、堆布局与泄漏。

**父技能**：`rift-pwn`　｜　**关键词**：堆、tcache、fastbin、UAF、double free、heap

## 三拍

1. **起手** —— 先摸分配器版本与可分配尺寸；画清 free / alloc / edit / show 四条路径。
2. **展开** —— 按 primitive 选：越界写、UAF、double free、unsorted bin 泄漏。
3. **收口** —— 交堆布局、关键操作序列、泄漏来源、稳定复跑脚本。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `BIN` | 目标二进制路径 |
| `LIBC` | libc 文件或版本 |
| `CHUNK` | 堆块尺寸 |
| `OFFSET` | 文件或内存偏移 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
