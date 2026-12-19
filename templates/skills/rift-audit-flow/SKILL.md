---
name: rift-audit-flow
description: 审计流程：Phase 0-6 攻击面建模、入口清单、四问可达性、分片与误报控制。「审计流程」「Phase」「可达性」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-audit
  tags: [rift, leaf, rift-audit]
  keys: ["审计流程", "Phase", "可达性", "攻击面", "入口", "验证脚本", "误报", "分片", "不可达"]
---

# rift-audit-flow · 审计流程

Phase 0-6 攻击面建模、入口清单、四问可达性、分片与误报控制。

**父技能**：`rift-audit`　｜　**关键词**：审计流程、Phase、可达性、攻击面、入口、验证脚本、误报、分片、不可达

## 作业四步

1. **定位** —— 读构建文件定框架与版本，列入口（路由/MQ/定时/CLI/导入/模板/插件/回调/RPC）与信任边界；大仓库先按入口/模块分片。
2. **最小动作** —— Phase 1 sink → 2 可达 → 3 可控 → 4 可利用；每条 sink 四问：从哪进、有无鉴权、参数怎么转换、配置是否默认开。
3. **判定** —— 交入口表 + sink 清单（可达/条件可达/不可达）+ 条件表 + 最小 PoC；每条带 文件:行，不可达写清到达需要什么。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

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

## 参数

| 占位符 | 含义 |
| --- | --- |
| `REPO_PATH` | 源码根路径 |
| `ENTRY` | 入口（路由/消息/CLI） |
| `SINK` | 危险调用点（文件:行） |
| `VERSION` | 目标版本 |
| `TASK_ROOT` | 任务根目录（assets/frontend/work/evidence/reports 五区） |

## 引用

正文只留决策与判据；细节按需 Read，不进常驻上下文。

- `references/stacks.md`

## 协同

本技能单独可用；同装时按需转交，不重复做对方的事。

| 转给 | 什么时候 |
| --- | --- |
| `rift-audit-java` | Java/Spring 栈 |
| `rift-audit-php` | PHP 栈 |
| `rift-audit-app` | Node/Python/Go/Rust/.NET/移动端栈 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
