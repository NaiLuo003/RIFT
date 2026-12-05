---
name: rift-c2
description: C2 与流量伪装：listener 配置、profile 伪装、重定向与域名前置。触发词 C2/listener/profile/redirector/域前置。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-c2post]
---

# rift-c2 · C2 与流量伪装

listener 配置、profile 伪装、重定向与域名前置。

**父技能**：`rift-c2post`　｜　**关键词**：C2、listener、profile、redirector、域前置、malleable、beacon

## 三拍

1. **起手** —— 先定流量画像：协议、URI 形态、心跳、TLS 指纹、CDN 前置。
2. **展开** —— listener → 重定向 → 前置 → 客户端；每段单独测通再接起来。
3. **收口** —— 交 listener 配置 + 流量样本（请求/响应）+ 检测特征（JA3/URI/时序）。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `C2_HOST` | C2 主机 |
| `C2_PORT` | C2 端口 |
| `BEACON` | 心跳配置 |
| `PROFILE` | C2 流量画像 |
| `DOMAIN` | 域名（AD 域或根域） |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
