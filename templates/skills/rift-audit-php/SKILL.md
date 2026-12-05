---
name: rift-audit-php
description: PHP 栈审计：文件包含、反序列化 POP、变量覆盖、框架路由与中间件顺序。触发词 PHP/Laravel/ThinkPHP/unserialize/extract。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-audit]
---

# rift-audit-php · PHP 栈审计

文件包含、反序列化 POP、变量覆盖、框架路由与中间件顺序。

**父技能**：`rift-audit`　｜　**关键词**：PHP、Laravel、ThinkPHP、unserialize、extract、include、composer

## 三拍

1. **起手** —— 读 composer.json 与框架版本；定位 index.php → 路由 → 中间件的注册顺序。
2. **展开** —— 扫 sink：include/require、unserialize、extract/parse_str、eval/assert、文件读写、curl。
3. **收口** —— 交 POP 链或包含链 + allow_url_include/open_basedir 判据 + 最小请求。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `REPO_PATH` | 源码根路径 |
| `APP_ROOT` | 应用根目录 |
| `SINK` | 危险调用点（文件:行） |
| `PAYLOAD` | 载荷 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

## 协同

本技能单独可用；同装时按需转交，不重复做对方的事。

| 转给 | 什么时候 |
| --- | --- |
| `rift-audit-flow` | 需要四问可达性 |

当前:对象 / 结果 / 下一步
