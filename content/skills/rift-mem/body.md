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
