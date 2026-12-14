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
