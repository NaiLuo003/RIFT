# 持久化排查

## Linux

```bash
# 账号
grep -vE '/(nologin|false|sync|shutdown|halt)$' /etc/passwd
awk -F: '$3==0' /etc/passwd
cat /etc/sudoers /etc/sudoers.d/* 2>/dev/null

# 凭据
cat /root/.ssh/authorized_keys /home/*/.ssh/authorized_keys 2>/dev/null

# 定时任务
crontab -l; ls -la /var/spool/cron/ /etc/cron.d/ /etc/cron.{hourly,daily,weekly,monthly}/
systemctl list-timers --all

# 服务与自启
systemctl list-unit-files --state=enabled
ls -la /etc/rc.local /etc/init.d/ /etc/profile.d/
cat ~/.bashrc ~/.bash_profile ~/.profile | grep -vE '^\s*#'

# 内核与库
lsmod
cat /etc/ld.so.preload 2>/dev/null
```

## Windows

```powershell
Get-ScheduledTask | Where-Object {$_.State -ne 'Disabled'} | Select TaskName,TaskPath,Author
Get-CimInstance Win32_Service | Where-Object {$_.StartMode -eq 'Auto'} | Select Name,PathName,StartName
Get-ItemProperty 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Run'
Get-ItemProperty 'HKLM:\Software\Microsoft\Windows\CurrentVersion\RunOnce'
Get-ChildItem 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Explorer\Shell Folders'
# WMI 订阅
Get-CimInstance -Namespace root/subscription -ClassName __EventFilter
Get-CimInstance -Namespace root/subscription -ClassName CommandLineEventConsumer
```

## 容器

```bash
docker ps --format '{{.Names}}\t{{.Image}}\t{{.Command}}'
docker inspect --format '{{.HostConfig.Binds}} {{.HostConfig.Privileged}}' CONTAINER
kubectl get cronjobs,jobs,daemonsets -A
kubectl get pods -A -o jsonpath='{range .items[*]}{.metadata.namespace}{"\t"}{.metadata.name}{"\t"}{.spec.containers[*].image}{"\n"}{end}'
```

## 判定

| 信号 | 含义 |
| --- | --- |
| 条目指向 `/tmp` `/dev/shm` `%TEMP%` | 高度可疑 |
| 命令含 `base64 -d` / `-enc` / `curl … \| sh` | 下载执行 |
| 服务二进制无签名、路径异常 | 可疑 |
| 账号新建且 UID 0 | 后门账号 |
| `ld.so.preload` 非空 | 用户态劫持 |

## 清理顺序

1. 保全：文件/配置留副本与哈希
2. 断链：停服务、删自启、改口令、撤 key
3. 清除：删文件、清注册表、清 WMI 订阅
4. 验证：重启后再查一遍同一清单；原症状不再出现
