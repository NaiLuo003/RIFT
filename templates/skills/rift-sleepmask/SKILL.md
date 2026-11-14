---
name: rift-sleepmask
description: 内存与调用栈伪装：休眠混淆、栈帧伪装、模块 unhook、内存属性调整。触发词 sleep/mask/调用栈/unhook/内存。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-evasion]
---

# rift-sleepmask · 内存与调用栈伪装

休眠混淆、栈帧伪装、模块 unhook、内存属性调整。

**父技能**：`rift-evasion`　｜　**关键词**：sleep、mask、调用栈、unhook、内存、stack、RWX

## 三拍

1. **起手** —— 先看内存面：哪些模块被 hook、哪些区段是 RWX、调用栈里有哪些可疑帧。
2. **展开** —— 按检测点逐项处理：区段权限、栈上返回地址、模块重载、加密休眠。
3. **收口** —— 交处理前后内存对照（区段/权限/栈）+ 仍暴露的特征。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `PROCESS` | 进程名 |
| `MODULE` | 模块名 |
| `PAYLOAD` | 载荷 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
