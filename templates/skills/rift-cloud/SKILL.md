---
name: rift-cloud
description: 接口与云：先判身份面与信任边界：令牌怎么发、怎么验、谁信谁。 触发词 API/JWT/OAuth/GraphQL/Docker/Kubernetes。先生成大类的三拍骨架，再分发到叶子技能。
metadata:
  author: wzzbl
  tags: [rift, parent, cloud-3]
---

# rift-cloud · 接口与云（CLOUD-3）

父技能。工单命中下列任一关键词时启用；随后按叶子技能细分执行。

**关键词**：API、JWT、OAuth、GraphQL、Docker、Kubernetes、云、供应链、依赖、WAF、验证码、业务逻辑

## 三拍

1. **起手** —— 先判身份面与信任边界：令牌怎么发、怎么验、谁信谁。
2. **展开** —— 攻边界不攻功能：算法/密钥/声明、作用域、网关-服务间信任、镜像与依赖入口。
3. **收口** —— 交可复用的请求模板或配置片段，标明令牌位置与字段名。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 叶子

| 叶子 | 说明 | 关键词 |
| --- | --- | --- |
| `rift-jwt` | 身份与令牌 —— JWT 算法/密钥/声明缺陷、OAuth 回调、会话固定 | JWT OAuth 令牌 session 回调 算法 |
| `rift-container` | 容器与编排 —— Docker 逃逸面、K8s RBAC 与 ServiceAccount、镜像与挂载 | Docker Kubernetes K8s 逃逸 RBAC ServiceAccount 容器 |
| `rift-supply` | 依赖与供应链 —— 依赖投毒面、构建脚本钩子、包名混淆、CI 凭据暴露 | 供应链 依赖 npm pip CI 构建 投毒 |
| `rift-waf` | 防护绕过与自动化 —— WAF 指纹与绕过编码、验证码对抗、限速与批量注册 | WAF 绕过 验证码 限速 批量注册 captcha bypass |

## 缺参

`API_ENDPOINT` / `TOKEN` / `ROLE_A` / `ROLE_B` / `IMAGE` / `NAMESPACE` —— 缺哪个填哪个，不追问。

当前:对象 / 结果 / 下一步
