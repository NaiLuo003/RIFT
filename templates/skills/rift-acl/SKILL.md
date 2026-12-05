---
name: rift-acl
description: ACL 与信任关系：对象 ACL 滥用、组策略、跨域信任、SID History。触发词 ACL/GenericAll/WriteDacl/信任/SID。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-ad]
---

# rift-acl · ACL 与信任关系

对象 ACL 滥用、组策略、跨域信任、SID History。

**父技能**：`rift-ad`　｜　**关键词**：ACL、GenericAll、WriteDacl、信任、SID、组策略、GPO

## 三拍

1. **起手** —— 先拉对象图：谁对谁有什么权限（GenericAll/WriteDacl/WriteOwner/ForceChangePassword）。
2. **展开** —— 找最短路径到高权对象，按边类型给滥用命令。
3. **收口** —— 交路径（A → 边 → B）+ 每步命令 + 失败时的替代边。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `DOMAIN` | 域名（AD 域或根域） |
| `DC` | 域控地址 |
| `USER` | 账号 |
| `TARGET` | 目标地址或主机（fixture） |
| `ACE` | 访问控制项 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
