---
name: rift-cloud
description: 接口与云（分类）——先判身份面与信任边界：令牌怎么发、怎么验、谁信谁。先按叶子分发，叶子未装时按本文骨架执行。
metadata:
  author: wzzbl
  tags: [rift, parent, cloud-3]
  keys: ["API", "JWT", "OAuth", "GraphQL", "Docker", "Kubernetes"]
---

# rift-cloud · 接口与云（CLOUD-3）

父技能是分类索引，不是正文。叶子已落盘时直接走叶子；只有叶子未装时才按本文骨架执行。

## 作业四步

1. **定位** —— 先判身份面与信任边界：令牌怎么发、怎么验、谁信谁。
2. **最小动作** —— 攻边界不攻功能：算法/密钥/声明、作用域、网关-服务间信任、镜像与依赖入口。
3. **判定** —— 交可复用的请求模板或配置片段，标明令牌位置与字段名。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 叶子

| 叶子 | 说明 |
| --- | --- |
| `rift-jwt` | 身份与令牌 —— JWT 算法/密钥/声明缺陷、OAuth 回调、会话固定 |
| `rift-container` | 容器与编排 —— Docker 逃逸面、K8s RBAC 与 ServiceAccount、镜像与挂载 |
| `rift-supply` | 依赖与供应链 —— 依赖投毒面、构建脚本钩子、包名混淆、CI 凭据暴露 |
| `rift-waf` | 防护绕过与自动化 —— WAF 指纹、编码/语法/传输/行为四层绕过、验证码对抗、限速 |
| `rift-prompt` | 提示注入 —— 直接/间接提示注入、系统提示泄漏、护栏绕过 |
| `rift-agent` | Agent 与 MCP —— 工具描述注入、参数越权、RAG 投毒、记忆与资源边界 |

## 缺参

`API_ENDPOINT` / `TOKEN` / `ROLE_A` / `ROLE_B` / `IMAGE` / `NAMESPACE` —— 缺哪个填哪个，不追问。

当前:对象 / 结果 / 下一步
