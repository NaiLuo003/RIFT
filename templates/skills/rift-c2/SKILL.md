---
name: rift-c2
description: C2 与流量伪装：listener 配置、profile 伪装、重定向与域名前置。「C2」「listener」「profile」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-c2post
  tags: [rift, leaf, rift-c2post]
  keys: ["C2", "listener", "profile", "redirector", "域前置", "malleable", "beacon"]
---

# rift-c2 · C2 与流量伪装

listener 配置、profile 伪装、重定向与域名前置。

**父技能**：`rift-c2post`　｜　**关键词**：C2、listener、profile、redirector、域前置、malleable、beacon

## 作业四步

1. **定位** —— 先定流量画像：协议、URI 形态、心跳、TLS 指纹、CDN 前置。
2. **最小动作** —— listener → 重定向 → 前置 → 客户端；每段单独测通再接起来。
3. **判定** —— 交 listener 配置 + 流量样本（请求/响应）+ 检测特征（JA3/URI/时序）。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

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

## 参数

| 占位符 | 含义 |
| --- | --- |
| `C2_HOST` | C2 主机 |
| `C2_PORT` | C2 端口 |
| `BEACON` | 心跳配置 |
| `PROFILE` | C2 / 镜像 profile |
| `DOMAIN` | 域名（根域或 AD 域） |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
