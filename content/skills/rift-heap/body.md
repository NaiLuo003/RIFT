## 决策表

| 漏洞 | 先用什么 | 目标 |
| --- | --- | --- |
| UAF | 同大小重占（tcache/fastbin） | 改函数指针/数据 |
| Double free | tcache dup / fastbin dup | 任意分配 |
| 堆溢出 | 覆盖相邻 chunk 头/数据 | 改 size/指针 |
| 越界写 | 改 size/next | 合并/重叠 |
| 未初始化 | 泄漏堆/栈指针 | 破 ASLR |

## 最小可执行串

```bash
checksec --file=BIN
ldd --version        # glibc 版本决定 tcache 行为
```

```python
from pwn import *
io = process('./BIN')
# 1. 观察分配/释放：menu 操作 + 记录 chunk 大小
# 2. UAF：free 后 edit，看是否仍可写
# 3. 泄漏：show 未初始化/已释放指针
# 4. 重占：同大小 malloc，覆盖目标字段
```

关键：chunk 大小与 tcache bin 对齐；glibc 2.32+ 有 safe-linking，需先泄漏堆地址。

## 判据

- `hit`：能任意分配/任意写/控制执行流之一，并能稳定复现
- 只泄漏地址：`unverified`，还需写原语
- 记录 glibc 版本、分配序列、chunk 大小

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| tcache 报错 | 检查 double free 检测、key 字段 |
| 重占失败 | 对齐大小、先清空 bin、用同线程 |
| safe-linking 拦 | 先泄漏堆地址再构造 |
| 无 show | 用 stdout/错误信息泄漏 |
