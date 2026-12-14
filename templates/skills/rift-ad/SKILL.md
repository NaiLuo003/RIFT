---
name: rift-ad
description: 域与内网（分类）——先摸域结构：域名单、DC 地址、信任关系、可匿名枚举的面（LDAP/SMB/RPC）。先按叶子分发，叶子未装时按本文骨架执行。
metadata:
  author: wzzbl
  tags: [rift, parent, ad-3]
  keys: ["域", "AD", "域控", "Kerberos", "票据", "ACL"]
---

# rift-ad · 域与内网（AD-3）

父技能是分类索引，不是正文。叶子已落盘时直接走叶子；只有叶子未装时才按本文骨架执行。

## 作业四步

1. **定位** —— 先摸域结构：域名单、DC 地址、信任关系、可匿名枚举的面（LDAP/SMB/RPC）。
2. **最小动作** —— 按 账号 → 票据 → 权限 → 证书 的顺序推进，每步用最小凭证验证一次。
3. **判定** —— 交攻击路径（起点/凭证/权限/落点）+ 每步证据 + 阻断点。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 叶子

| 叶子 | 说明 |
| --- | --- |
| `rift-adcs` | ADCS 证书攻击 —— 证书模板枚举、ESC1-ESC8 判定、证书申请与利用 |
| `rift-kerb` | Kerberos 与票据 —— Kerberoast、AS-REP roasting、委派、票据伪造与传递 |
| `rift-acl` | ACL 与信任关系 —— 对象 ACL 滥用、组策略、跨域信任、SID History |
| `rift-exchange` | Exchange 与邮件面 —— OWA/ECP/EWS 暴露面、ProxyLogon 类链、邮箱权限 |
| `rift-relay` | NTLM 中继与强制认证 —— SMB/LDAP/HTTP 中继、强制认证、RBCD 与 ADCS 中继 |
| `rift-sccm` | SCCM / MECM —— 站点发现、客户端推送、网络访问账户与任务序列滥用 |

## 缺参

`DOMAIN` / `DC` / `USER` / `PASSWORD` / `TICKET` / `TARGET` —— 缺哪个填哪个，不追问。

当前:对象 / 结果 / 下一步
