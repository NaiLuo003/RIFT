---
name: rift-audit-flow
description: 审计流程：Phase 0-6、入口清单、四问可达性、误报控制。「审计流程」「Phase」「可达性」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-audit
  tags: [rift, leaf, rift-audit]
  keys: ["审计流程", "Phase", "可达性", "攻击面", "入口", "验证脚本", "误报"]
---

# rift-audit-flow · 审计流程

Phase 0-6、入口清单、四问可达性、误报控制。

**父技能**：`rift-audit`　｜　**关键词**：审计流程、Phase、可达性、攻击面、入口、验证脚本、误报

## 作业四步

1. **定位** —— 读构建文件定框架与版本，列入口（路由/MQ/定时/CLI/导入/模板/插件/回调/RPC）与信任边界。
2. **最小动作** —— 每条 sink 四问：从哪进、有无鉴权、参数怎么转换、配置是否默认开。
3. **判定** —— 交入口表 + sink 清单（可达/条件可达/不可达）+ 条件表；每条带 文件:行。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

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

## 参数

| 占位符 | 含义 |
| --- | --- |
| `REPO_PATH` | 源码根路径 |
| `ENTRY` | 入口（路由/消息/CLI） |
| `SINK` | 危险调用点（文件:行） |
| `VERSION` | 目标版本 |

## 协同

本技能单独可用；同装时按需转交，不重复做对方的事。

| 转给 | 什么时候 |
| --- | --- |
| `rift-audit-java` | Java/Spring 栈 |
| `rift-audit-php` | PHP 栈 |
| `rift-audit-app` | Node/Python/Go 栈 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
