---
name: rift-audit-native
description: Native/内核审计：溢出、UAF、整数、竞态、沙箱逃逸的源码级判定。「C」「C++」「内核」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-audit
  tags: [rift, leaf, rift-audit]
  keys: ["C", "C++", "内核", "驱动", "UAF", "溢出", "竞态", "沙箱", "Chromium"]
---

# rift-audit-native · Native/内核审计

溢出、UAF、整数、竞态、沙箱逃逸的源码级判定。

**父技能**：`rift-audit`　｜　**关键词**：C、C++、内核、驱动、UAF、溢出、竞态、沙箱、Chromium

## 作业四步

1. **定位** —— 列攻击面：解析器、IPC、syscall、网络栈、渲染引擎、驱动 IOCTL。
2. **最小动作** —— 追长度字段 → 分配 → 拷贝 → 释放四段是否一致；错误路径是否重复释放。
3. **判定** —— 交 文件:行 + 触发条件 + 编译选项前提；停在崩溃只写 DoS，不写 RCE。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 面 | 典型缺陷 | 判定 |
| --- | --- | --- |
| 溢出 | 栈/堆/整数 | 可控长度 + 越界写 |
| UAF | 释放后使用 | 生命周期分析 + 触发 |
| 竞态 | 双线程共享状态 | 并发测试复现 |
| 整数 | 截断/符号/溢出 | 边界值输入 |
| 沙箱 | 逃逸面 | 检查 seccomp/namespace/权限 |
| 内核/驱动 | ioctl/拷贝 | 用户输入长度与校验 |

## 最小可执行串

```bash
# 编译与保护
file BIN; checksec --file=BIN
# 静态
grep -rnE 'strcpy|strcat|sprintf|memcpy|alloca|gets\(' src | head -40
grep -rnE 'malloc|free|realloc|delete' src | head -40
```

动态：ASan/UBSan 编译，跑输入；崩溃后看栈与偏移。

## 判据

- `hit`：可控输入导致越界/崩溃/任意写，且有最小 PoC
- 只有静态可疑调用：`unverified`
- 记录：输入、崩溃地址、原语类型、保护状态

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 无崩溃 | 换输入/边界值/并发 |
| 有保护 | 评估绕过（canary/ASLR） |
| 无源码 | 转 `rift-rev`/`rift-pwn` |
| 沙箱限制 | 检查 seccomp/权限位 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `REPO_PATH` | 源码根路径 |
| `SINK` | 危险调用点（文件:行） |
| `BUILD_FLAGS` | 编译选项 |
| `TARGET` | 目标地址或主机（fixture） |

## 协同

本技能单独可用；同装时按需转交，不重复做对方的事。

| 转给 | 什么时候 |
| --- | --- |
| `rift-rev` | 只有二进制，需要反汇编与补丁 diff |
| `rift-lab` | 需要崩溃样本分诊 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
