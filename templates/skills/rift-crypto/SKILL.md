---
name: rift-crypto
description: 密码与编码（分类）——先定算法与参数：模数、指数、分组模式、IV、随机源。先按叶子分发，叶子未装时按本文骨架执行。
metadata:
  author: wzzbl
  tags: [rift, parent, crypto-3]
  keys: ["密码学", "RSA", "AES", "RNG", "编码", "crypto"]
---

# rift-crypto · 密码与编码（CRYPTO-3）

父技能是分类索引，不是正文。叶子已落盘时直接走叶子；只有叶子未装时才按本文骨架执行。

## 作业四步

1. **定位** —— 先定算法与参数：模数、指数、分组模式、IV、随机源。
2. **最小动作** —— 按条件查表选攻击：小指数、共模、广播、Wiener、Coppersmith、ECB、MT19937。
3. **判定** —— 交确定性 solver.py + 中间量 + 明文/flag 位置；不写「可能」。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 叶子

| 叶子 | 说明 |
| --- | --- |
| `rift-rsa` | RSA 专项 —— 小指数、共模、广播、Wiener、Coppersmith、因子分解 |
| `rift-cipher` | 分组与流密码 —— ECB/CBC/CTR、IV 复用、padding oracle、密钥流重用 |
| `rift-rng` | 随机数与编码 —— MT19937 恢复、弱种子、编码链、XOR 还原 |
| `rift-ecc` | 椭圆曲线 —— ECDSA nonce 重用与偏置、无效曲线、小子群、EdDSA |

## 缺参

`CIPHER` / `N` / `E` / `C` / `KEY` / `IV` —— 缺哪个填哪个，不追问。

当前:对象 / 结果 / 下一步
