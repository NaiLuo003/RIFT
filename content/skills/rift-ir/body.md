## 决策表

| 阶段 | 动作 | 判据 |
| --- | --- | --- |
| 保全 | 镜像/内存/日志/账号/进程 | 哈希与时间戳 |
| 定界 | 入口、横向、持久化 | 时间线可串 |
| 清除 | 后门/账号/服务/文件 | 原症状不再出现 |
| 恢复 | 补丁/口令/配置 | 复测通过 |
| 复盘 | 时间线 + 根因 + 改进 | 可复述 |

## 最小可执行串

```bash
# 证据
date; hostname; uname -a
ps auxf > evidence/ps.txt
ss -tunp > evidence/net.txt
find / -xdev -type f -mtime -7 > evidence/recent.txt 2>/dev/null
sha256sum SUSPECT > evidence/suspect.sha256

# 时间线
last -a | head -50
grep -iE 'Failed password|Accepted' /var/log/auth.log 2>/dev/null | tail -50
```

## 判据

- `hit`：能给出入口 → 后门 → 清除的完整时间线，且清除后复测通过
- 只删文件未验证：未完成
- 记录每条证据的来源、时间、哈希

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 日志被清 | 转内存/流量/容器日志 |
| 无法定界 | 先隔离，再扩大取证 |
| 清除后复发 | 找持久化与横向凭证 |
| 业务中断风险 | 先备份再操作 |
