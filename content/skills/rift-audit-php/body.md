## 决策表

| 面 | sink | 先看什么 |
| --- | --- | --- |
| 文件包含 | `include`/`require` | 变量是否可控、是否拼接 |
| 反序列化 | `unserialize` | 是否有 POP 链、入口是否可控 |
| 变量覆盖 | `extract`/`parse_str` | 是否覆盖关键变量 |
| SQL | 拼接/`query` | 是否参数化 |
| 命令 | `system`/`exec`/反引号 | 参数是否转义 |
| 上传 | `move_uploaded_file` | 扩展名/解析配置 |
| 模板 | Twig/Blade | 模板内容是否可控 |
| 路由/中间件 | 顺序与鉴权 | 鉴权中间件是否覆盖所有路由 |

## 最小可执行串

```bash
grep -rnE '\b(include|require)(_once)?\s*\(?\s*\$' src | head -40
grep -rnE '\bunserialize\s*\(' src | head -40
grep -rnE '\bextract\s*\(|\bparse_str\s*\(' src | head -40
grep -rnE '\b(system|exec|shell_exec|passthru|popen)\s*\(' src | head -40
```

## 判据

- `hit`：入口可控 + 到达 sink + 实际验证
- 框架路由：先看中间件顺序与鉴权覆盖
- 记录 POP 链/包含路径/参数位置

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 全局过滤 | 找绕过（编码/数组/二次解码） |
| 包含被限 | 试 `php://filter`、日志、临时文件 |
| 反序列化无链 | 找框架内置链/魔术方法 |
| 路由鉴权 | 查未注册中间件的路由 |
