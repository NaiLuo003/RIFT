---
name: rift-ad
description: 域与内网：先摸域结构：域名单、DC 地址、信任关系、可匿名枚举的面（LDAP/SMB/RPC）。 触发词 域/AD/域控/Kerberos/票据/ACL。先生成大类的三拍骨架，再分发到叶子技能。
metadata:
  author: wzzbl
  tags: [rift, parent, ad-3]
---

# rift-ad · 域与内网（AD-3）

父技能。工单命中下列任一关键词时启用；随后按叶子技能细分执行。

**关键词**：域、AD、域控、Kerberos、票据、ACL、ADCS、Exchange、内网、kerberoast

## 三拍

1. **起手** —— 先摸域结构：域名单、DC 地址、信任关系、可匿名枚举的面（LDAP/SMB/RPC）。
2. **展开** —— 按 账号 → 票据 → 权限 → 证书 的顺序推进，每步用最小凭证验证一次。
3. **收口** —— 交攻击路径（起点/凭证/权限/落点）+ 每步证据 + 阻断点。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 叶子

| 叶子 | 说明 | 关键词 |
| --- | --- | --- |
| `rift-adcs` | ADCS 证书攻击 —— 证书模板枚举、ESC1-ESC8 判定、证书申请与利用 | ADCS 证书 ESC1 ESC8 模板 certipy PKI |
| `rift-kerb` | Kerberos 与票据 —— Kerberoast、AS-REP roasting、委派、票据伪造与传递 | Kerberos Kerberoast AS-REP SPN 票据 委派 golden silver |
| `rift-acl` | ACL 与信任关系 —— 对象 ACL 滥用、组策略、跨域信任、SID History | ACL GenericAll WriteDacl 信任 SID 组策略 GPO |
| `rift-exchange` | Exchange 与邮件面 —— OWA/ECP/EWS 暴露面、ProxyLogon 类链、邮箱权限 | Exchange OWA ECP EWS 邮件 ProxyLogon Autodiscover |

## 缺参

`DOMAIN` / `DC` / `USER` / `PASSWORD` / `TICKET` / `TARGET` —— 缺哪个填哪个，不追问。

当前:对象 / 结果 / 下一步
