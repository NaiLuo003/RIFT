# Coppersmith 与部分密钥

## 适用条件

| 已知 | 方法 | 约束 |
| --- | --- | --- |
| 明文高位（`m = m0 + x`） | stereotyped message | 已知部分 ≥ `1 - 1/e` 的比例 |
| 已知 `p` 的高位 | partial key exposure | 已知 ≥ `n^0.5` 的比特 |
| 已知 `d` 的低位 | partial d | 结合 `e*d ≡ 1 mod φ(n)` |
| 多份相关填充 | 线性填充攻击 | `e` 份、同一 `n` |

## Sage 模板

```python
# 已知明文高位的 stereotyped message
n, e, c = ...
K = 2**64            # 未知部分位宽
PR.<x> = PolynomialRing(Zmod(n))
f = (m_high * 2**K + x)^e - c
roots = f.small_roots(X=2**K, beta=1.0, epsilon=0.05)
print(roots)
```

```python
# 已知 p 的高位
PR.<x> = PolynomialRing(Zmod(n))
f = p_high * 2**K + x
roots = f.monic().small_roots(X=2**K, beta=0.5)
```

## 判定

- 找到的根代回验证：`pow(m, e, n) == c` 且明文结构合理
- `small_roots` 返回空：`beta`/`X`/`epsilon` 先调，再检查已知位数是否达标
- 结果多解：用明文前缀、填充、哈希校验筛

## 常见坑

- `beta` 取错（分解 `n` 用 0.5，求模 `n` 的根用 1.0）
- 未做 `monic()`，Sage 直接报错
- 已知位数按**字节**还是**比特**算错
- 多组样本没有对齐填充方式，导致 `f` 构造错误
