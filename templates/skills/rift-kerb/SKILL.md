---
name: rift-kerb
description: Kerberos 与票据：Kerberoast、AS-REP roasting、委派、票据伪造与传递。有域账号、可枚举 SPN，或要处理票据/委派时。不用：证书模板、NTLM 中继。
metadata:
  author: wzzbl
  parent: rift-ad
  tags: [rift, leaf, rift-ad]
  keys: ["Kerberos", "Kerberoast", "AS-REP", "SPN", "票据", "委派"]
---

# rift-kerb · Kerberos 与票据

Kerberoast、AS-REP roasting、委派、票据伪造与传递。

**父技能**：`rift-ad`　｜　**关键词**：Kerberos、Kerberoast、AS-REP、SPN、票据、委派

## 作业四步

1. **定位** —— 先拿可枚举面：SPN 列表、无预认证账号、委派配置、信任方向。
2. **最小动作** —— 按票据类型选路：TGS 请求 → 离线破解；AS-REP → 离线破解；委派 → 直接滥用。
3. **判定** —— 交请求命令 + 哈希/票据 + 破解或使用方式 + 影响面（能到哪台机器）。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 条件 | 攻击 | 产出 |
| --- | --- | --- |
| 有 SPN 的普通账号 | Kerberoast | 服务账号 TGS，离线爆破 |
| 账号关闭预认证 | AS-REP roasting | AS-REP，离线爆破 |
| 拿到服务账号口令/哈希 | 银票据 | 伪造服务票据 |
| 拿到 `krbtgt` 哈希 | 金票据 | 任意用户 TGT |
| 非约束委派 | 打印机 bug / 强制认证 | 目标机器 TGT |
| 约束委派 | S4U2Self + S4U2Proxy | 目标服务票据 |
| 基于资源的约束委派 | 写 `msDS-AllowedToActOnBehalfOfOtherIdentity` | 目标服务票据 |
| 有域管票据 | Pass-the-Ticket | 直接访问 |

## 最小可执行串

```bash
# Kerberoast
impacket-GetUserSPNs DOMAIN/USER:PASSWORD -dc-ip DC -request -outputfile spns.txt
hashcat -m 13100 spns.txt WORDLIST

# AS-REP roasting
impacket-GetNPUsers DOMAIN/ -dc-ip DC -usersfile users.txt -no-pass -format hashcat -outputfile asrep.txt
hashcat -m 18200 asrep.txt WORDLIST

# 票据查看 / 导入
impacket-ticketConverter ticket.kirbi ticket.ccache
export KRB5CCNAME=ticket.ccache
```

## 判据

- roast `hit`：拿到可爆破的哈希且字典命中；命中后用该口令登录验证
- 票据伪造 `hit`：`klist` 显示票据 + 目标服务返回 200
- 金票据要验证 `krbtgt` 哈希版本（AES256 与 RC4 需分别构造）
- 时间：票据有效期、时钟偏移 ≤ 5 分钟

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 无 SPN 可枚举 | 找 AS-REP、委派配置、ACL 路径 |
| 爆破不中 | 换规则（hashcat `-r`）、换字典；记录已试规则 |
| 银票据被拒 | 检查服务 SPN 与账号哈希版本，PAC 校验是否开启 |
| 委派不可用 | 转 `rift-acl` 找可写 ACL 的对象 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `DOMAIN` | 域名（AD 域或根域） |
| `DC` | 域控地址 |
| `USER` | 账号 |
| `SPN` | 服务主体名 |
| `TICKET` | Kerberos 票据 |
| `HASH` | 哈希（NTLM/NetNTLM） |

## 引用

正文只留决策与判据；细节按需 Read，不进常驻上下文。

- `references/roast.md`
- `references/delegation.md`

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
