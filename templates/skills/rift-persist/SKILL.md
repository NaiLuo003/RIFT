---
name: rift-persist
description: 持久化与维权：计划任务、服务、注册表、账号、WMI 订阅等驻留方式。「持久化」「维权」「计划任务」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-c2post
  tags: [rift, leaf, rift-c2post]
  keys: ["持久化", "维权", "计划任务", "服务", "注册表", "WMI", "自启"]
---

# rift-persist · 持久化与维权

计划任务、服务、注册表、账号、WMI 订阅等驻留方式。

**父技能**：`rift-c2post`　｜　**关键词**：持久化、维权、计划任务、服务、注册表、WMI、自启

## 作业四步

1. **定位** —— 先定触发条件：登录、开机、定时、事件、服务启动，哪种最不显眼。
2. **最小动作** —— 按平台给最小实现（win: 服务/任务/WMI；linux: systemd/cron/rc），各附清除命令。
3. **判定** —— 交驻留实现 + 触发验证 + 清除/回滚脚本。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 系统 | 方式 | 检测点 |
| --- | --- | --- |
| Windows | 计划任务/服务/Run/WMI | 创建事件、命令行 |
| Linux | cron/systemd/rc/profile | 文件写入、服务启用 |
| 账号 | 新建用户/SSH key | 账号与授权文件 |
| 容器 | 挂载/entrypoint | 镜像与启动参数 |

## 最小可执行串（授权环境）

```bash
# Linux
(crontab -l; echo '@reboot /path/agent') | crontab -
echo 'ssh-rsa AAAA...' >> ~/.ssh/authorized_keys
systemctl enable /etc/systemd/system/agent.service

# Windows
schtasks /create /tn Agent /tr C:\path\agent.exe /sc onlogon /ru SYSTEM
reg add HKCU\Software\Microsoft\Windows\CurrentVersion\Run /v Agent /d C:\path\agent.exe
```

## 判据

- `hit`：重启/重新登录后仍存活，且回连验证成功
- 记录：落地路径、触发条件、回连命令、清理方式
- 只写入未验证：`unverified`

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 重启失效 | 检查触发条件/权限 |
| 被 EDR 拦 | 转 `rift-edr` 评估遥测 |
| 无权限 | 换用户级位置 |
| 清理不净 | 列清单逐项删除并复测 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `HOST` | 主机名或 IP |
| `PAYLOAD` | 载荷 |
| `TASK` | 计划任务名 |
| `SERVICE` | 服务名 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
