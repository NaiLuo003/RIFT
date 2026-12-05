---
name: rift-rsa
description: RSA 专项：小指数、共模、广播、Wiener、Coppersmith、因子分解。触发词 RSA/模数/共模/小指数/Wiener。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-crypto]
---

# rift-rsa · RSA 专项

小指数、共模、广播、Wiener、Coppersmith、因子分解。

**父技能**：`rift-crypto`　｜　**关键词**：RSA、模数、共模、小指数、Wiener、Coppersmith、factor

## 三拍

1. **起手** —— 先列 n/e/c 与已知明文/填充；判断是哪类结构缺陷。
2. **展开** —— 按条件选攻击：直开、共模、广播、Wiener、Coppersmith、Fermat。
3. **收口** —— 交推导、solver.py、中间量、明文/flag 位置。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `N` | RSA 模数 |
| `E` | RSA 指数 |
| `C` | 密文 |
| `PLAINTEXT` | 已知明文 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
