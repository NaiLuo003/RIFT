---
name: rift-container
description: 容器与编排：Docker 逃逸面、K8s RBAC 与 ServiceAccount、镜像与挂载。「Docker」「Kubernetes」「K8s」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-cloud
  tags: [rift, leaf, rift-cloud]
  keys: ["Docker", "Kubernetes", "K8s", "逃逸", "RBAC", "ServiceAccount", "容器"]
---

# rift-container · 容器与编排

Docker 逃逸面、K8s RBAC 与 ServiceAccount、镜像与挂载。

**父技能**：`rift-cloud`　｜　**关键词**：Docker、Kubernetes、K8s、逃逸、RBAC、ServiceAccount、容器

## 作业四步

1. **定位** —— 先看权限面：挂载、能力位、SA 令牌、可访问的 API。
2. **最小动作** —— 挑最短路径：挂载 → 宿主文件；SA → API；能力位 → 内核面。
3. **判定** —— 交利用命令序列 + 每次执行后的可见证据。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 面 | 先看什么 | 逃逸/越权方向 |
| --- | --- | --- |
| Docker | `privileged`、挂载、socket | `/var/run/docker.sock`、`/proc`、cgroup |
| K8s RBAC | ServiceAccount 权限 | 列 pod/secret、exec、create |
| 挂载 | hostPath、`/`、`/etc` | 读写宿主文件 |
| 网络 | 元数据、集群 DNS | 横向到控制面 |
| 镜像 | 历史层、构建参数 | 密钥、token |

## 最小可执行串

```bash
# 容器内
id; cat /proc/1/cgroup
ls -l /var/run/docker.sock /run/containerd/containerd.sock 2>/dev/null
mount | grep -E 'host|/etc|/var'
cat /var/run/secrets/kubernetes.io/serviceaccount/token 2>/dev/null

# K8s 权限
kubectl auth can-i --list
kubectl get pods,secrets -A
```

## 判据

- `hit`：读到宿主文件、拿到集群凭证、执行到宿主命令
- 只看到 socket 存在不算；要有实际交互
- 记录权限来源（RBAC/挂载/privileged）与影响范围

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 无 socket | 转挂载与元数据 |
| RBAC 只读 | 找 secret/configmap 中的凭证 |
| 网络隔离 | 找 DNS/服务发现与出网口 |
| 无权限 | 记录边界，转 `rift-supply` 找 CI 凭据 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `NAMESPACE` | 命名空间 |
| `SA_TOKEN` | ServiceAccount 令牌 |
| `MOUNT` | 挂载点 |
| `CAP` | 能力位 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
