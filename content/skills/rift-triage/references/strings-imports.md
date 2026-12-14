# 字符串与导入

## 命令

```bash
# 全部字符串（含宽字符）
strings -n 6 -e l SAMPLE > out/ascii.txt
strings -n 6 -e b SAMPLE > out/utf16.txt

# 分节查看，定位高熵段
readelf -S SAMPLE            # ELF
objdump -h SAMPLE            # PE/ELF 通用
rabin2 -S SAMPLE             # r2 视角

# 导入/导出（PE）
objdump -p SAMPLE | sed -n '/Import Tables/,$p'
# 或用 capa 做能力映射
capa SAMPLE
```

## 看什么

| 类别 | 关键字 |
| --- | --- |
| 网络 | `http://` `https://` `ws://` `.onion`、`User-Agent`、URL 拼接 |
| 执行 | `cmd.exe` `/c` `powershell` `-enc` `CreateProcess` `system` `exec` |
| 持久化 | `Run` `RunOnce` `schtasks` `cron` `systemd` `LaunchAgents` |
| 凭证 | `lsass` `mimikatz` `SAM` `credential` `wallet` |
| 反分析 | `IsDebuggerPresent` `VMware` `VBox` `sandbox`、`ptrace` |
| 加密 | `CryptEncrypt` `AES` `RC4` `XOR` 常量串、base64 表 |
| 互斥体 | `Global\` `Local\` 加长随机串（常用于家族关联） |

## 导入组合判据

| 组合 | 倾向 |
| --- | --- |
| `VirtualAlloc` + `VirtualProtect` + `CreateThread` | 内存执行/注入 |
| `OpenProcess` + `WriteProcessMemory` + `CreateRemoteThread` | 远程注入 |
| `WinHttp*` + `Crypt*` + `CreateProcess` | 下载器/加载器 |
| `RegSetValue` + `CreateProcess` + `GetModuleFileName` | 自启动 |
| `ptrace` + `mmap` + `mprotect` | Linux 内存马/注入 |

## 去混淆

- 单字节异或：按频率选 key（常见 `0x55`、`0xAA`、0x20）
- base64 链：找 `ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/` 表
- 字符串拼接：脚本类先跑 `webshell_triage.py` 这类只解码工具
- VBA：`olevba --decode`、`oledump.py -s <stream> -v`

## 判定

单条字符串不构成结论；至少一组"字符串 + 导入 + 行为"互证，才写家族倾向。
