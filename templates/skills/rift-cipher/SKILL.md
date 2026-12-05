---
name: rift-cipher
description: 分组与流密码：ECB/CBC/CTR、IV 复用、padding oracle、密钥流重用。触发词 AES/DES/ECB/CBC/CTR。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-crypto]
---

# rift-cipher · 分组与流密码

ECB/CBC/CTR、IV 复用、padding oracle、密钥流重用。

**父技能**：`rift-crypto`　｜　**关键词**：AES、DES、ECB、CBC、CTR、IV、padding oracle、密钥流

## 三拍

1. **起手** —— 先定模式与 IV 管理；看密文长度、分组重复、错误回显。
2. **展开** —— 按模式选攻击：ECB 块比较、CBC 翻转、CTR 重用、padding oracle。
3. **收口** —— 交请求/密文样例、攻击脚本、恢复出的明文、判定依据。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `CIPHER` | 密码算法/模式 |
| `KEY` | 由工单给定 |
| `IV` | 由工单给定 |
| `C` | 密文 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
