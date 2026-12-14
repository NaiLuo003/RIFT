---
name: rift-awd
description: AWD 攻防节奏：轮次节奏、服务存活、批量打点、flag 读取与提交、持久化。「AWD」「攻防」「轮次」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-web
  tags: [rift, leaf, rift-web]
  keys: ["AWD", "攻防", "轮次", "flag", "提交", "scoreboard", "批量"]
---

# rift-awd · AWD 攻防节奏

轮次节奏、服务存活、批量打点、flag 读取与提交、持久化。

**父技能**：`rift-web`　｜　**关键词**：AWD、攻防、轮次、flag、提交、scoreboard、批量

## 作业四步

1. **定位** —— 先定轮次时钟与服务存活判据；蓝队先保活，红队再打点。
2. **最小动作** —— T+0 存活 → T+0:30 清后门 → T+1:30 修复 → T+2 批量打点 → T+3:30 提交 → T+4:30 备份。
3. **判定** —— 交轮次表 + 批量脚本 + 提交回执 + 持久化存活说明。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 时点 | 动作 | 判据 |
| --- | --- | --- |
| T+0 | 服务存活、端口清单 | 每服务一次 HTTP 200/协议响应 |
| T+0:30 | 清后门、改默认口令 | 原入口失效 |
| T+1:30 | 修已知漏洞 | 原 PoC 复测失败 |
| T+2 | 批量打点 | HIT/MISS/ERR 三态 |
| T+3:30 | 提交 flag | 提交回执 |
| T+4:30 | 备份与持久化 | 重启后仍存活 |

## 最小可执行串

```bash
# flag 常见位置
ls -l /flag /flag.txt /root/flag* /home/*/flag* 2>/dev/null
grep -rIl 'flag{' /var/www /app 2>/dev/null | head

# 提交（先用一条 curl -v 手工验证字段）
curl -sS -X POST 'SCOREBOARD/api/submit' \
  -H 'Content-Type: application/json' \
  -d '{"token":"TOKEN","flag":"FLAG_VALUE"}'
```

## 判据

- `hit`：flag 值 + 提交回执；两者缺一不算
- 批量：先单点手工打穿留证，再跑脚本
- 持久化：写明落地路径、回连验证、重启后是否存活

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 查不到 flag | 查环境变量、数据库、进程内存、容器挂载 |
| 提交格式不对 | 用 `curl -v` 看回执字段，先单条验证 |
| 服务反复掉 | 先保活与修漏洞，再打点 |
| 脚本噪声大 | 降并发、加超时与重试上限 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `TARGET` | 目标地址或主机（fixture） |
| `SCOREBOARD` | 计分板地址 |
| `TOKEN` | 身份令牌 |
| `FLAG_PATH` | flag 路径 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
