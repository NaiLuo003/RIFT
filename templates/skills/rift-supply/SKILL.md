---
name: rift-supply
description: 依赖与供应链：依赖投毒面、构建脚本钩子、包名混淆、CI 凭据暴露。「供应链」「依赖」「npm」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-cloud
  tags: [rift, leaf, rift-cloud]
  keys: ["供应链", "依赖", "npm", "pip", "CI", "构建", "投毒"]
---

# rift-supply · 依赖与供应链

依赖投毒面、构建脚本钩子、包名混淆、CI 凭据暴露。

**父技能**：`rift-cloud`　｜　**关键词**：供应链、依赖、npm、pip、CI、构建、投毒

## 作业四步

1. **定位** —— 先找执行点：安装脚本、构建钩子、CI 变量、缓存目录。
2. **最小动作** —— 给最小可验证样本（本地 registry / 私有源），别碰公共源。
3. **判定** —— 交投毒包结构与触发链 + 受影响面的判定方法。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 面 | 看什么 | 验证 |
| --- | --- | --- |
| 依赖 | 包名相似、维护者、版本跳跃 | 装到隔离环境看安装钩子 |
| 安装钩子 | `postinstall`/`preinstall`/setup.py | 断网/沙箱执行，看外连 |
| 锁文件 | `package-lock`/`poetry.lock` 来源 | 校验源与哈希 |
| CI | 环境变量、缓存、制品权限 | 只读枚举，不触发发布 |
| 构建 | Dockerfile/构建脚本 | 检查拉取源与执行链 |

## 最小可执行串

```bash
# 依赖面
npm ls --all 2>/dev/null | head -50
pip list --format=freeze
grep -nE '"(pre|post)install"' node_modules/*/package.json 2>/dev/null

# 隔离验证（不要在主环境装）
docker run --rm -it --network none -v "$PWD/pkg:/pkg" node:20 \
  sh -c 'cd /pkg && npm install --ignore-scripts=false'
```

## 判据

- `hit`：安装阶段产生外连/文件落地/环境变量读取，且可复现
- 只看到包名相似：风险线索，不是命中
- 记录包名、版本、钩子内容、外连目标

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 无钩子 | 看构建脚本与 CI 配置 |
| 无法隔离 | 只做静态读，不执行 |
| 内网源 | 查源配置与凭证泄漏 |
| 制品库权限 | 记录可读/可写边界，不发布 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `PACKAGE` | 包名 |
| `REGISTRY` | 包源地址 |
| `CI_VAR` | CI 变量名 |
| `HOOK` | 钩子类型 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
