## 决策表（Phase 0-6）

| Phase | 动作 | 产出 / 判据 |
| --- | --- | --- |
| 0 攻击面建模 | 列入口（路由/消息/定时/CLI/导入/模板/插件/回调/RPC）与信任边界 | 入口表；大仓库先按入口或模块分片 |
| 1 sink 定位 | 按语言栈扫危险调用 | sink 清单，每条带 `文件:行 + sink + 输入来源 + 是否可控 + 阻断函数` |
| 2 可达性 | 从入口追到 sink，过中间件/鉴权/参数转换 | 每条：可达 / 条件可达 / 不可达（写清到达需要什么） |
| 3 可控性 | 输入源、清洗函数、编码、类型转换 | 可控输入清单 + 阻断点 |
| 4 可利用性 | 权限前提、配置前提、版本前提 | 条件表 |
| 5 PoC | 最小复现，只证明存在 | 可跑样例或请求；白盒落 `evidence/F-xxx/` |
| 6 报告 | 按固定 5 节格式 | `reports/F-xxx-<目标简称>-<漏洞标题>-<等级>.md` |

## 最小可执行串

```bash
# 先读构建文件定版本（pom/gradle / package.json / composer.json / go.mod / Cargo.toml / *.csproj）
# 列入口，不要从 grep eval 开始
grep -rnE '@(Get|Post|Request)Mapping|router\.(get|post)|app\.(get|post)|MapGet|#\[(get|post)' SRC | head -50
grep -rnE 'eval\(|exec\(|system\(|Runtime\.getRuntime|unserialize|include\(|Command::new|TypeNameHandling' SRC | head -50
```

## 判据

- `hit`：入口 → sink 链路完整、中间无有效校验、实际请求或 PoC 成立，且带 `文件:行`
- 只有 sink 没有入口 / 只有版本号：`unverified`，是线索不是漏洞
- 不可达也要写，附「需要什么才能到达」；不用「可能存在风险」凑数
- 误报必须写清防护点（参数化 / 白名单 / 框架转义 / 中间件顺序）

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 入口太多 | 按外部可达性排序；大仓库先分片，一片一条链 |
| sink 不可达 | 找间接调用 / 反射 / 配置开关 / feature flag |
| 有 WAF | 看代码层是否还有旁路或绕过配置 |
| 无法运行 | 静态验证 + 给最小复现步骤与条件 |
| 跨语言栈 | 查 `references/stacks.md`；Java/PHP 走对应叶子，Rust/.NET/移动端走 `rift-audit-app` |
