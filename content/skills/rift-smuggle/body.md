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
