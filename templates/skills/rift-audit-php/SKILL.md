---
name: rift-audit-php
description: PHP 栈审计：文件包含、反序列化 POP、变量覆盖、框架路由与中间件顺序。「PHP」「Laravel」「ThinkPHP」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-audit
  tags: [rift, leaf, rift-audit]
  keys: ["PHP", "Laravel", "ThinkPHP", "unserialize", "extract", "include", "composer"]
---

# rift-audit-php · PHP 栈审计

文件包含、反序列化 POP、变量覆盖、框架路由与中间件顺序。

**父技能**：`rift-audit`　｜　**关键词**：PHP、Laravel、ThinkPHP、unserialize、extract、include、composer

## 作业四步

1. **定位** —— 读 composer.json 与框架版本；定位 index.php → 路由 → 中间件的注册顺序。
2. **最小动作** —— 扫 sink：include/require、unserialize、extract/parse_str、eval/assert、文件读写、curl。
3. **判定** —— 交 POP 链或包含链 + allow_url_include/open_basedir 判据 + 最小请求。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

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

## 参数

| 占位符 | 含义 |
| --- | --- |
| `REPO_PATH` | 源码根路径 |
| `APP_ROOT` | 应用根目录 |
| `SINK` | 危险调用点（文件:行） |
| `PAYLOAD` | 载荷 |

## 协同

本技能单独可用；同装时按需转交，不重复做对方的事。

| 转给 | 什么时候 |
| --- | --- |
| `rift-audit-flow` | 需要四问可达性 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
