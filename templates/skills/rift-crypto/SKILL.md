---
name: rift-crypto
description: 密码与编码：先定算法与参数：模数、指数、分组模式、IV、随机源。 触发词 密码学/RSA/AES/RNG/编码/crypto。先生成大类的三拍骨架，再分发到叶子技能。
metadata:
  author: wzzbl
  tags: [rift, parent, crypto-3]
---

# rift-crypto · 密码与编码（CRYPTO-3）

父技能。工单命中下列任一关键词时启用；随后按叶子技能细分执行。

**关键词**：密码学、RSA、AES、RNG、编码、crypto、cryptanalysis、哈希、椭圆曲线、密文

## 三拍

1. **起手** —— 先定算法与参数：模数、指数、分组模式、IV、随机源。
2. **展开** —— 按条件查表选攻击：小指数、共模、广播、Wiener、Coppersmith、ECB、MT19937。
3. **收口** —— 交确定性 solver.py + 中间量 + 明文/flag 位置；不写「可能」。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 叶子

| 叶子 | 说明 | 关键词 |
| --- | --- | --- |
| `rift-rsa` | RSA 专项 —— 小指数、共模、广播、Wiener、Coppersmith、因子分解 | RSA 模数 共模 小指数 Wiener Coppersmith factor |
| `rift-cipher` | 分组与流密码 —— ECB/CBC/CTR、IV 复用、padding oracle、密钥流重用 | AES DES ECB CBC CTR IV padding oracle 密钥流 |
| `rift-rng` | 随机数与编码 —— MT19937 恢复、弱种子、编码链、XOR 还原 | MT19937 PRNG 随机 base64 编码 xor 种子 |

## 缺参

`CIPHER` / `N` / `E` / `C` / `KEY` / `IV` —— 缺哪个填哪个，不追问。

当前:对象 / 结果 / 下一步
