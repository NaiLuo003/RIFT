---
name: rift-container
description: 容器与编排：Docker 逃逸面、K8s RBAC 与 ServiceAccount、镜像与挂载。触发词 Docker/Kubernetes/K8s/逃逸/RBAC。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-cloud]
---

# rift-container · 容器与编排

Docker 逃逸面、K8s RBAC 与 ServiceAccount、镜像与挂载。

**父技能**：`rift-cloud`　｜　**关键词**：Docker、Kubernetes、K8s、逃逸、RBAC、ServiceAccount、容器

## 三拍

1. **起手** —— 先看权限面：挂载、能力位、SA 令牌、可访问的 API。
2. **展开** —— 挑最短路径：挂载 → 宿主文件；SA → API；能力位 → 内核面。
3. **收口** —— 交利用命令序列 + 每次执行后的可见证据。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `NAMESPACE` | 命名空间 |
| `SA_TOKEN` | ServiceAccount 令牌 |
| `MOUNT` | 挂载点 |
| `CAP` | 能力位 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
