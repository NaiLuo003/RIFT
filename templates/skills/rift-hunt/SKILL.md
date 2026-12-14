---
name: rift-hunt
description: 后门与 WebShell 排查：WebShell 特征、异常进程、持久化项、内存马线索。怀疑主机已被写入 webshell 或后门、要落地排查时。不用：入侵时间线复盘、检测规则编写。
metadata:
  author: wzzbl
  parent: rift-blue
  tags: [rift, leaf, rift-blue]
  keys: ["查杀", "后门", "hunt", "异常进程", "驻留"]
---

# rift-hunt · 后门与 WebShell 排查

WebShell 特征、异常进程、持久化项、内存马线索。

**父技能**：`rift-blue`　｜　**关键词**：查杀、后门、hunt、异常进程、驻留

## 作业四步

1. **定位** —— 先定范围：Web 根目录、上传目录、最近写入文件、异常进程与出网。
2. **最小动作** —— 特征 + 时间 + 行为三线交叉：文件特征、写入时间、进程谱系、网络连接。
3. **判定** —— 交命中清单（文件/进程/连接/证据）+ 清除命令 + 复扫结果。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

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

## 参数

| 占位符 | 含义 |
| --- | --- |
| `HOST` | 主机名或 IP |
| `WEBROOT` | Web 根目录或可写落点 |
| `SUSPECT` | 可疑对象 |
| `EVIDENCE_DIR` | 证据目录 |

## 引用

正文只留决策与判据；细节按需 Read，不进常驻上下文。

- `references/webshell-traits.md`
- `references/persistence.md`

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
