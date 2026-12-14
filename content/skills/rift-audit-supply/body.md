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
