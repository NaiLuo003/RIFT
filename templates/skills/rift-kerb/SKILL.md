---
name: rift-kerb
description: Kerberos 与票据：Kerberoast、AS-REP roasting、委派、票据伪造与传递。触发词 Kerberos/Kerberoast/AS-REP/SPN/票据。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-ad]
---

# rift-kerb · Kerberos 与票据

Kerberoast、AS-REP roasting、委派、票据伪造与传递。

**父技能**：`rift-ad`　｜　**关键词**：Kerberos、Kerberoast、AS-REP、SPN、票据、委派、golden、silver

## 三拍

1. **起手** —— 先拿可枚举面：SPN 列表、无预认证账号、委派配置、信任方向。
2. **展开** —— 按票据类型选路：TGS 请求 → 离线破解；AS-REP → 离线破解；委派 → 直接滥用。
3. **收口** —— 交请求命令 + 哈希/票据 + 破解或使用方式 + 影响面（能到哪台机器）。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `DOMAIN` | 域名（AD 域或根域） |
| `DC` | 域控地址 |
| `USER` | 账号 |
| `SPN` | 服务主体名 |
| `TICKET` | Kerberos 票据 |
| `HASH` | 哈希（NTLM/NetNTLM） |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
