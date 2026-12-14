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
