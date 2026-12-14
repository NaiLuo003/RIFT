## 决策表（Phase 0-6）

| Phase | 产出 | 判据 |
| --- | --- | --- |
| 0 定版本 | 语言/框架/依赖版本 | 构建文件可读 |
| 1 入口清单 | 路由/消息/CLI/定时任务 | 每条入口有处理函数 |
| 2 数据流 | source → sink 路径 | 参数能到达 sink |
| 3 可达性四问 | 谁能调/什么条件/前置校验/影响 | 四问有答案 |
| 4 验证 | 最小请求/PoC | 实际返回差异 |
| 5 误报排除 | 框架默认防护/参数化 | 能解释为何不成立 |
| 6 报告 | 复现 + 根因 + 修复 | 第三方可复现 |

## 最小可执行串

```bash
# 入口与 sink 扫描（按语言）
grep -rnE 'eval\(|exec\(|system\(|Runtime\.getRuntime|unserialize|include\(' SRC | head -50
grep -rnE '@(Get|Post)Mapping|router\.(get|post)|app\.(get|post)' SRC | head -50
```

## 判据

- `hit`：从入口到 sink 的路径完整，且实际请求验证成立
- 只有 sink 没有入口：`unverified`
- 误报必须写清防护点（参数化/白名单/框架转义）

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 入口太多 | 按外部可达性排序 |
| sink 不可达 | 找间接调用/反射/配置 |
| 有 WAF | 看代码层是否还有旁路 |
| 无法运行 | 静态验证 + 复现步骤 |
