# 走私与解析差异

## 五种形态

```text
CL.TE：前端 Content-Length，后端 Transfer-Encoding
TE.CL：前端 Transfer-Encoding，后端 Content-Length
TE.TE：两端都用 TE，但畸形头只被一端接受
H2.CL：前端 HTTP/2 帧长度，后端降级后用 Content-Length
H2.TE：前端 HTTP/2，后端降级后用 Transfer-Encoding
```

## 检测要点

- 用**计时**区分：后端按 TE 解析会等待 chunk，连接挂起到超时
- 用**两次请求**确认：第二个请求被当作第一个的 body，响应错位
- chunk 大小写、`Transfer-Encoding: chunked, identity`、`\r\n` 与 `\n` 混用，逐项试
- HTTP/2：用支持 h2 的客户端发送，注入 `content-length` 覆盖帧长度

## 影响链

| 链 | 做什么 |
| --- | --- |
| 窃取他人请求 | 走私出一个前缀，让下一个用户请求拼到攻击者控制的请求后 |
| 绕过 ACL | 前端放行路径 A，后端实际处理走私出的路径 B |
| 缓存投毒 | 走私响应写入缓存，命中其他用户 |
| XSS 放大 | 投毒响应里带脚本，影响同缓存键用户 |

## 判定

- 响应错位 + 可重复 = 走私存在
- 能读到其他用户内容或写入缓存 = 影响成立
- 只造成 400/连接关闭，记为"解析差异，未验证影响"

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 前后端同源同版本 | 走私不成立，转缓存与 Host 头 |
| 连接不复用 | 找 keep-alive 路径或换目标入口 |
| 只在 POST 生效 | 试 GET + body、方法覆盖头 |
| 被规范化 | 试大小写、双写、制表符、行内空白 |
