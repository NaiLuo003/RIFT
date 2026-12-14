# 进程注入

> 仅在授权环境与隔离主机测试；记录每一步的可观测痕迹。

| 原语 | 机制 | 可观测点 |
| --- | --- | --- |
| 远程线程 | `OpenProcess` + `VirtualAllocEx` + `WriteProcessMemory` + `CreateRemoteThread` | 跨进程句柄、RWX、线程创建 |
| APC 注入 | `QueueUserAPC` 到目标线程 | APC 队列、线程状态 |
| 线程劫持 | 挂起线程 + 改上下文 | 线程上下文变更 |
| 反射 DLL | 在目标内手动映射 | 无文件落地、内存模块 |
| 进程镂空 | 创建挂起进程 + 替换映像 | 父子关系、映像路径 |
| `CreateProcessWithToken` | 令牌复制 | 令牌来源 |
| Linux ptrace | `PTRACE_ATTACH` + 写内存 | ptrace 关系 |
| memfd | 内存文件执行 | `/proc/<pid>/exe` 指向 memfd |

## 最小骨架（远程线程）

```c
HANDLE p = OpenProcess(PROCESS_ALL_ACCESS, FALSE, pid);
LPVOID m = VirtualAllocEx(p, NULL, len, MEM_COMMIT|MEM_RESERVE, PAGE_READWRITE);
WriteProcessMemory(p, m, buf, len, NULL);
DWORD old; VirtualProtectEx(p, m, len, PAGE_EXECUTE_READ, &old);
HANDLE t = CreateRemoteThread(p, NULL, 0, (LPTHREAD_START_ROUTINE)m, NULL, 0, NULL);
WaitForSingleObject(t, INFINITE);
```

## 选择顺序

1. 先看目标进程权限与架构（x86/x64 不能混）
2. 选择与原语匹配的检测面最小的方式
3. 每次只改一个原语，复测同一遥测

## 判定

- `hit`：目标进程执行了载荷（回连/文件/输出）
- 记录：源进程、目标进程、内存属性、线程/模块变化
- 被 EDR 拦时记录拦截点（句柄、内存、线程、映像），转 `rift-edr`

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| OpenProcess 拒绝 | 提权/换目标进程 |
| 写入被拦 | 换原语（APC/劫持/镂空） |
| 线程不执行 | 检查架构/入口/参数 |
| 内存扫描命中 | 去 RWX、加密载荷、反射加载 |
