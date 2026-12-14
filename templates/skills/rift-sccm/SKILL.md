---
name: rift-sccm
description: SCCM / MECM：站点发现、客户端推送、网络访问账户与任务序列滥用。内网存在 SCCM/MECM，或发现 80/443/8530/8531 上的站点服务时。不用：纯 AD 域路径（用 rift-acl / rift-kerb）、Exchange。
metadata:
  author: wzzbl
  parent: rift-ad
  tags: [rift, leaf, rift-ad]
  keys: ["SCCM", "MECM", "站点服务器", "任务序列", "NAA"]
---

# rift-sccm · SCCM / MECM

站点发现、客户端推送、网络访问账户与任务序列滥用。

**父技能**：`rift-ad`　｜　**关键词**：SCCM、MECM、站点服务器、任务序列、NAA

## 作业四步

1. **定位** —— 先找站点：sites 枚举、管理点、分发点、SMB 共享与注册表线索。
2. **最小动作** —— 按权限选路径：站点接管 → 客户端推送 → NAA → 任务序列。
3. **判定** —— 交站点信息、利用路径、拿到的权限（客户端/站点/域）、前提条件。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 入口 | 条件 | 拿到什么 |
| --- | --- | --- |
| 管理点 HTTP/HTTPS | `ccm_system` 端点可访问 | 客户端策略、站点信息 |
| SMB 分发点 | 共享可读 | 软件包、脚本、凭据 |
| 站点服务器 | 有站点管理权限 | 客户端推送、任务序列 |
| NAA 账户 | 策略可读 | 域内高权账户 |
| 任务序列 | 可创建/修改 | 在客户端执行任意命令 |

## 最小可执行串

```bash
# 站点发现（LDAP 中的 System Management 容器）
ldapsearch -x -H ldap://DC -D 'USER@DOMAIN' -w 'PASSWORD' \
  -b 'CN=System Management,CN=System,DC=DOMAIN,DC=local' '(objectClass=mSSMSManagementPoint)'

# 常见端点探测
curl -sS -o /dev/null -w '%{http_code}\n' 'http://TARGET/ccm_system/request'
curl -sS -o /dev/null -w '%{http_code}\n' 'http://TARGET/SMS_MP/.sms_aut?MPLIST'

# 工具
python sccmhunter.py find -u USER -p PASSWORD -d DOMAIN -dc-ip DC
python sccmhunter.py http -u USER -p PASSWORD -d DOMAIN -dc-ip DC
```

## 判据

- 站点发现：LDAP 返回管理点/站点代码
- NAA：策略里能解出账户（需相应权限）
- 任务序列/客户端推送：目标机器执行了命令（回连/文件）
- 假点：只看到 80/443 开放，未确认是 SCCM

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 端点 404/403 | 换站点代码、试 8530/8531 |
| 无站点管理权限 | 转 NAA 读取或分发点 |
| 客户端不回连 | 检查客户端推送配置与防火墙 |
| 全站启用 HTTPS 仅 | 导入证书后再试 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `DOMAIN` | 域名（AD 域或根域） |
| `DC` | 域控地址 |
| `USER` | 账号 |
| `PASSWORD` | 口令 |
| `TARGET` | 目标地址或主机（fixture） |

## 引用

正文只留决策与判据；细节按需 Read，不进常驻上下文。

- `references/sccm.md`

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
