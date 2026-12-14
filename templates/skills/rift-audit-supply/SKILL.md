---
name: rift-audit-supply
description: 供应链审计：依赖投毒、安装钩子、CI 变量、制品库权限。「供应链」「依赖」「投毒」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-audit
  tags: [rift, leaf, rift-audit]
  keys: ["供应链", "依赖", "投毒", "npm", "pip", "CI", "postinstall", "锁文件"]
---

# rift-audit-supply · 供应链审计

依赖投毒、安装钩子、CI 变量、制品库权限。

**父技能**：`rift-audit`　｜　**关键词**：供应链、依赖、投毒、npm、pip、CI、postinstall、锁文件

## 作业四步

1. **定位** —— 画依赖图：直接依赖、锁文件版本、私有源、构建脚本、CI 触发方式。
2. **最小动作** —— 标执行点（postinstall/build.rs/插件）、验来源（签名/发布者）、验权限（token 能做什么）。
3. **判定** —— 交影响面 + 触发条件 + 前置权限 + 修复建议；不真实注册公共包名。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 面 | 看什么 | 判据 |
| --- | --- | --- |
| 依赖 | 包名相似/维护者/版本跳跃 | 可疑来源 |
| 安装钩子 | `preinstall`/`postinstall`/`setup.py` | 安装期执行 |
| 锁文件 | 源地址/哈希完整性 | 可被替换 |
| CI | 环境变量/缓存/制品权限 | 凭证暴露 |
| 构建 | Dockerfile/脚本拉取源 | 供应链注入点 |
| 制品库 | 读写权限 | 可发布/可覆盖 |

## 最小可执行串

```bash
grep -rnE '"(pre|post)install"|setup\(' package.json */package.json 2>/dev/null | head
grep -rnE 'npm_config|CI_|TOKEN|SECRET' .github .gitlab-ci.yml Dockerfile 2>/dev/null | head
```

## 判据

- `hit`：安装/构建期执行了可控代码，或凭证可被读取
- 只看到相似包名：线索，不是命中
- 记录包/版本/钩子/凭证位置

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 无钩子 | 查构建脚本与 CI |
| 无权限 | 只做只读枚举 |
| 内网源 | 查源配置与认证 |
| 无法验证 | 静态给路径与条件 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `PACKAGE` | 包名 |
| `REGISTRY` | 包源地址 |
| `PIPELINE` | CI 流水线配置 |
| `TOKEN` | 身份令牌 |

## 协同

本技能单独可用；同装时按需转交，不重复做对方的事。

| 转给 | 什么时候 |
| --- | --- |
| `rift-audit-app` | 需要验证依赖在代码里是否可达 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
