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
