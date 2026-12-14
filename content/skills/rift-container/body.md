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
