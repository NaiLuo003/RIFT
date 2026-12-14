## 决策表

| 输出位置 | 需要的载荷形态 | 验证信号 |
| --- | --- | --- |
| HTML 文本 | `<img src=x onerror=…>` 或 `<svg onload=…>` | 页面加载即执行 |
| 属性内（双/单引号） | 先闭合引号，再注入事件属性 | 属性被拆开 |
| `<script>` 内 | 闭合标签或字符串逃逸，不能用 `<>` | 控制台报错/执行 |
| URL / href | `javascript:` 或 `data:` | 点击触发 |
| CSS / style | `expression`（旧 IE）或 `url(javascript:)` | 现代浏览器基本失效，优先找别的面 |
| 富文本（sanitize 后） | 找 sanitizer 与浏览器解析差异 | mXSS |

## 最小可执行串

对照三份，一次只改一个变量：

```bash
# 反射位置
curl -sS 'https://TARGET/ENDPOINT?PARAM=riftXSS1' | grep -o '.\{40\}riftXSS1.\{40\}'

# 真值（可执行）
curl -sS 'https://TARGET/ENDPOINT?PARAM=%3Csvg%20onload%3Dalert(1)%3E' -o out/xss.html

# 假值（编码后不执行）
curl -sS 'https://TARGET/ENDPOINT?PARAM=%26lt%3Bsvg%20onload%3Dalert(1)%26gt%3B' -o out/xss-off.html
```

## 判据

- `hit`：响应里载荷原样落入可执行上下文，且浏览器预览确认执行（无头浏览器截图或控制台日志）
- 假点：载荷被 HTML 实体编码、被 CSP 拦、被 sanitizer 改写 —— 记录改写后的形态
- 存储型：写入后**换身份/换会话**打开详情页仍执行，才算存储型
- 盲 XSS：后台看不到回显时，用 OAST 回调证明执行（`OAST_DOMAIN`）

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 全部被实体编码 | 看是否还有属性/JS 上下文没覆盖；转 DOM 型 |
| CSP 阻止 inline | 找 `unsafe-inline` 缺失但 `script-src` 有 CDN 白名单的路径 |
| sanitizer 改写 | 记改写规则，试 mXSS、注释、命名空间切换 |
| 只影响自己 | 判定为 self-XSS，除非能诱导他人触发，否则降级 |
