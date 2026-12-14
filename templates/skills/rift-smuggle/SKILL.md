---
name: rift-smuggle
description: 请求走私与缓存投毒：前后端解析差异、CL/TE 走私、缓存键投毒、Host 头利用。目标前有 CDN / 反代 / 缓存层，或怀疑前后端对请求长度与头解析不一致时。不用：单层直连服务、注入类。
metadata:
  author: wzzbl
  parent: rift-web
  tags: [rift, leaf, rift-web]
  keys: ["请求走私", "smuggling", "缓存投毒", "CL.TE", "TE.CL", "Host头"]
---

# rift-smuggle · 请求走私与缓存投毒

前后端解析差异、CL/TE 走私、缓存键投毒、Host 头利用。

**父技能**：`rift-web`　｜　**关键词**：请求走私、smuggling、缓存投毒、CL.TE、TE.CL、Host头

## 作业四步

1. **定位** —— 先判架构：CDN / 反代 / 缓存头，确认真实后端与缓存键范围。
2. **最小动作** —— 用计时探针区分 CL.TE / TE.CL / TE.TE / H2；命中后再谈投毒、窃取与绕过。
3. **判定** —— 交类型判定、探针请求与耗时、影响链（投毒 / 窃取 / 绕过）、复现条件。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 现象 | 类型 | 探针 |
| --- | --- | --- |
| 前端用 CL、后端用 TE | CL.TE | 发 CL 与 chunked 冲突体，看第二个请求是否被吞 |
| 前端用 TE、后端用 CL | TE.CL | chunked 体后跟完整请求 |
| 两端都用 TE 但解析不同 | TE.TE | 畸形 `Transfer-Encoding: xchunked` |
| HTTP/2 降级 | H2.CL / H2.TE | h2 请求 + 伪造 `content-length` |
| 缓存键不含某响应头 | 缓存投毒 | 头影响响应但不影响缓存键 |

## 最小可执行串

```bash
# 计时探针：CL.TE 常见后端等待剩余 chunk
python - <<'PY'
import socket, time
p = (
  "POST / HTTP/1.1\r\nHost: TARGET\r\nContent-Length: 6\r\nTransfer-Encoding: chunked\r\n\r\n"
  "0\r\n\r\nG"
)
s = socket.create_connection(("TARGET", 443)); s.sendall(p.encode()); t=time.time()
print(s.recv(4096)[:80], time.time()-t)
PY
```

```bash
# 缓存键探测
curl -sS -D - 'https://TARGET/page' | grep -iE 'x-cache|age|cf-cache|via'
```

## 判据

- `hit`：同一连接/两次请求出现响应错位（后一个请求得到前一个的响应、超时、404 变 200）
- 缓存投毒：先发带恶意头的请求，再用无头请求拿到同样的恶意响应
- 假点：请求被前置直接拒绝、连接被复用策略隔离、缓存不生效
- 判定必须可复现三次；单次错位可能是网络抖动

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 探针无差异 | 换 CL/TE 组合、换 chunk 大小写、试 H2 |
| 只在特定路径生效 | 找不经缓存/不经重写的路径 |
| 前端规范严格 | 转缓存投毒或 Host 头，不必死磕走私 |
| 有 WAF | 分块、双写 TE、换协议版本；记录拦截特征 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `TARGET` | 目标地址或主机（fixture） |
| `ENDPOINT` | 接口路径 |
| `HEADER` | 关键请求头 |
| `PAYLOAD` | 载荷 |

## 引用

正文只留决策与判据；细节按需 Read，不进常驻上下文。

- `references/desync.md`
- `references/cache-host.md`

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
