---
name: rift-mem
description: 内存与主机取证：内存镜像进程/网络/注入检测、注册表与持久化项。「内存镜像」「取证」「Volatility」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-lab
  tags: [rift, leaf, rift-lab]
  keys: ["内存镜像", "取证", "Volatility", "注入", "持久化", "注册表"]
---

# rift-mem · 内存与主机取证

内存镜像进程/网络/注入检测、注册表与持久化项。

**父技能**：`rift-lab`　｜　**关键词**：内存镜像、取证、Volatility、注入、持久化、注册表

## 作业四步

1. **定位** —— 先定镜像类型与 profile，再列进程树。
2. **最小动作** —— 按可疑点深挖：无签名模块、RWX 区段、异常父进程、隐藏服务。
3. **判定** —— 交命令序列 + 发现清单（对象/证据/可信度）。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 面 | 命令/插件 | 看什么 |
| --- | --- | --- |
| 进程 | `windows.pslist`/`pstree` | 异常父子、无签名 |
| 网络 | `windows.netscan` | 外联与监听 |
| 注入 | `windows.malfind` | RWX、无模块内存 |
| 服务/驱动 | `windows.svcscan`/`driverscan` | 临时路径、无签名 |
| 注册表 | `windows.registry.hivelist` | Run/RunOnce、服务 |
| 凭据 | `windows.hashdump`/`lsadump` | 本地凭证 |

## 最小可执行串

```bash
vol -f IMAGE windows.info
vol -f IMAGE windows.pstree
vol -f IMAGE windows.netscan
vol -f IMAGE windows.malfind
vol -f IMAGE windows.cmdline
```

Linux 镜像用 `linux.pslist`、`linux.bash`、`linux.sockstat`（按 Volatility3 版本）。

## 判据

- `hit`：内存里有可执行代码/注入痕迹，且与进程/网络对得上
- 注册表/服务项指向临时目录或编码命令
- 只看到一个可疑进程：`unverified`，需命令行/网络/文件互证

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 插件报错 | 确认镜像版本与 profile |
| 无 malfind 命中 | 查无模块内存、线程、句柄 |
| 加密/压缩内存 | 先 dump 进程再分析 |
| 证据链 | 记录偏移、哈希、命令与时间 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `IMAGE` | 镜像路径 |
| `PROFILE` | C2 / 镜像 profile |
| `PID` | 进程号 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
