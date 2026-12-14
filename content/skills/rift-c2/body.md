## 决策表

| 需求 | 选择 | 约束 |
| --- | --- | --- |
| 稳定回连 | HTTPS + 长轮询 | 证书/域名 |
| 隐蔽 | 域前置/重定向 | 需可控域名与 CDN |
| 低频 | 长休眠 + 抖动 | 任务时效 |
| 多协议 | HTTP/DNS/WS | 出口可达性 |
| 分层 | redirector → teamserver | 不暴露真实 IP |

## 最小可执行串

```text
1. 定出口：目标能出什么（443/80/DNS/WS）
2. 定画像：UA、URI、证书、心跳间隔、长度
3. 起 redirector（nginx/云函数），隐藏 teamserver
4. 验证：客户端回连、任务下发、断线重连
```

```nginx
# redirector 片段（按 C2 profile 调整）
location /api/ {
    proxy_pass https://TEAM_SERVER;
    proxy_set_header Host TEAM_SERVER;
}
```

## 判据

- `hit`：beacon 稳定回连、任务往返、断线重连
- 画像与业务流量相近（URI/UA/证书/间隔）
- 只回连一次不算；跑 30 分钟看心跳

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 回连失败 | 检查出口/证书/域名解析 |
| 被沙箱标记 | 换 profile/证书/路径 |
| 心跳规律 | 加抖动/随机长度 |
| 域名被封 | 换 redirector/域前置 |
