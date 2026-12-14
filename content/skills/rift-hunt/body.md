## 决策表

| 面 | 查什么 | 判据 |
| --- | --- | --- |
| 文件 | Web 根/上传目录最近写入、双扩展、首行短标签 | 文件内容含可控执行链 |
| 进程 | Web 进程的子进程、异常路径、无签名二进制 | 父子关系不合常理 + 网络外联 |
| 网络 | 非常规端口外联、DNS 长域名 | 与进程对得上 |
| 持久化 | cron / systemd / rc / 计划任务 / 注册表 Run | 条目指向临时目录或编码命令 |
| 日志 | POST 到 .php/.jsp、同 IP 多路径、200 大响应 | 请求体高熵 |
| 内存 | Filter/Servlet 链多出的一段、异常 Agent | 类加载器里有不属于框架的类 |

## 最小可执行串

```bash
# 1. 最近改动的服务端脚本（排除缓存与日志）
find WEBROOT -type f \( -name '*.php' -o -name '*.jsp' -o -name '*.aspx' \) -mtime -7 -printf '%TY-%Tm-%Td %TH:%TM %s %p\n' | sort

# 2. Web 进程与子进程
ps -eo pid,ppid,user,lstart,cmd --forest | grep -E 'nginx|apache|php-fpm|tomcat|java|w3wp'

# 3. 出网连接
ss -tunp | grep -vE '127\.0\.0\.1|::1'

# 4. 持久化
crontab -l; ls -la /etc/cron.*/ /etc/rc.local /etc/systemd/system/ 2>/dev/null
```

## 判据

- `hit`：文件/进程/网络至少两面对上同一对象，且能解释执行链
- 单条可疑文件：先看内容形态（回调链、参数门、编码层），再决定是否隔离
- 假点：框架自带的 `index.php`、缓存文件、正常运维脚本 —— 记录排除原因
- 不用 `rm` 直接删：先留哈希与副本，再隔离到证据目录

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 文件面干净 | 转内存马：`jcmd` 列类、Arthas `sc` 查 Filter 链 |
| 进程对不上 | 查 `LD_PRELOAD`、`.so` 劫持、内核模块 |
| 无外联 | 看 DNS 日志、ICMP、低频心跳 |
| 日志被清 | 看 `wtmp`/`btmp`、审计日志、容器层日志 |
