---
name: rift-rsa
description: RSA 专项：小指数、共模、广播、Wiener、Coppersmith、因子分解。给出 N/E/C、PEM 公钥或签名样本，要恢复明文或私钥时。不用：对称分组密码、随机数还原。
metadata:
  author: wzzbl
  parent: rift-crypto
  tags: [rift, leaf, rift-crypto]
  keys: ["RSA", "模数", "共模", "小指数", "Wiener", "Coppersmith"]
---

# rift-rsa · RSA 专项

小指数、共模、广播、Wiener、Coppersmith、因子分解。

**父技能**：`rift-crypto`　｜　**关键词**：RSA、模数、共模、小指数、Wiener、Coppersmith

## 作业四步

1. **定位** —— 先列 n/e/c 与已知明文/填充；判断是哪类结构缺陷。
2. **最小动作** —— 按条件选攻击：直开、共模、广播、Wiener、Coppersmith、Fermat。
3. **判定** —— 交推导、solver.py、中间量、明文/flag 位置。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 条件 | 攻击 | 前提 |
| --- | --- | --- |
| `e` 很小（3/5/17）且无填充 | 直接开方 | `m^e < n` 或 `c` 可整开 |
| 同一 `n`、两个互素 `e` | 共模 | 已知两组 `(e,c)` |
| 同一消息、多个模数、小 `e` | 广播（Håstad） | `e` 组以上、消息小于各 `n` |
| `d` 很小 | Wiener / Boneh-Durfee | `d < n^0.25` 左右 |
| 已知高位/低位 | Coppersmith | 已知 `p`/`d` 的约一半比特 |
| `n` 可分解 | 直接分解 | 小因子、Fermat、factordb |
| 有签名 oracle | 盲签名伪造 | 服务端对任意值签名 |

## 最小可执行串

```python
from math import gcd, isqrt
from Crypto.Util.number import long_to_bytes

def try_small_e(n, e, c):
    # e 次整根
    lo, hi = 0, 1 << ((n.bit_length() + e - 1) // e + 1)
    while lo < hi:
        mid = (lo + hi) // 2
        if mid ** e < c:
            lo = mid + 1
        else:
            hi = mid
    for k in range(0, 3):
        m = lo + k
        if m ** e == c:
            return long_to_bytes(m)
    return None
```

```bash
# 先查已知分解
curl -s "http://factordb.com/api?query=$N"
```

## 判据

- `hit`：恢复出明文，且明文结构可解释（填充头、JSON、flag 格式）
- 多解时用已知明文前缀或填充规则筛
- `unverified`：参数不全（缺 `n`/`e`/`c` 之一），先补参数再谈攻击

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 直接开方失败 | 检查是否有填充（PKCS#1 v1.5 头 `\x00\x02`） |
| 共模但 `e` 不互素 | 先求 `gcd(e1,e2)`，拆成多个子问题 |
| Wiener 失败 | 试 Boneh-Durfee 或部分密钥恢复 |
| 分解不动 | 查 `p`、`q` 是否接近（Fermat）、是否共用素数（批量 GCD） |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `N` | RSA 模数 |
| `E` | RSA 指数 |
| `C` | 密文 |
| `PLAINTEXT` | 已知明文 |

## 引用

正文只留决策与判据；细节按需 Read，不进常驻上下文。

- `references/attacks.md`
- `references/coppersmith.md`

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
