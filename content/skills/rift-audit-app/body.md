## 决策表

| 栈 | 面 | 先看什么 |
| --- | --- | --- |
| Node/Express | 原型链污染、SSTI、命令拼接 | `merge`/`assign`、模板引擎、`child_process` |
| Python/Flask | SSTI、pickle、命令拼接 | `render_template_string`、`pickle.loads`、`os.system` |
| Django | 模板/ORM 注入、文件 | `extra`/`raw`、上传 |
| Go/Gin | 模板转义、竞态、路径 | `template.HTML`、共享状态、`filepath` |
| 通用 | 反序列化、SSRF、JWT | 依赖版本与配置 |

## 最小可执行串

```bash
grep -rnE 'child_process|exec\(|spawn\(' src | head -30
grep -rnE 'render_template_string|Template\(|eval\(|Function\(' src | head -30
grep -rnE 'pickle\.loads|yaml\.load\(|__proto__|constructor\.prototype' src | head -30
```

## 判据

- `hit`：可控输入到达 sink，且有请求验证
- 原型链：能改到 `Object.prototype` 并影响下游逻辑
- 记录入口、污染链、影响点

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 模板自动转义 | 找 `safe`/`|raw`/`HTML` 用法 |
| 命令参数化 | 转参数注入/路径面 |
| 无 eval | 找反序列化/依赖链 |
| Go 竞态 | 写并发测试复现 |
