# RSA 攻击手册

## 参数收集

```python
n = 0x...
e = 65537
c = 0x...
# 可选：known_prefix、多组 (n_i, e_i, c_i)
```

## 按条件选攻击

### 小指数直开

```python
from gmpy2 import iroot
m, exact = iroot(c, e)
if exact:
    print(bytes.fromhex(format(int(m), 'x')))
```

### 共模（同 n，不同 e）

```python
from gmpy2 import gcdext, iroot

g, a, b = gcdext(e1, e2)          # a*e1 + b*e2 = 1
m = (pow(c1, a, n) * pow(c2, b, n)) % n
```

负指数先把逆元取到：`pow(c, -1, n)`（Python 3.8+）。

### 广播（Håstad）

```python
from sympy.ntheory.modular import crt
from gmpy2 import iroot

c, mods = crt(ns, cs)
m, exact = iroot(int(c), e)
```

`e` 份以内会被直接解出；份数不足时用 Coppersmith 的线性填充变体。

### Wiener

```python
def wiener(n, e):
    # 连分数展开 e/n
    def cf(a, b):
        while b:
            q, a, b = a // b, b, a % b
            yield q
    def conv(frac):
        n0, d0, n1, d1 = 0, 1, 1, 0
        for q in frac:
            n0, d0, n1, d1 = n1, d1, q * n1 + n0, q * d1 + d0
            yield n1, d1
    for k, d in conv(cf(e, n)):
        if k == 0:
            continue
        phi = (e * d - 1) // k
        s = n - phi + 1
        disc = s * s - 4 * n
        if disc < 0:
            continue
        r = int(disc ** 0.5)
        if r * r == disc:
            return d
    return None
```

### 分解

- `factordb`：先查已知分解
- Fermat：`p`、`q` 接近时
- 批量 GCD：多个 `n` 共用素数
- Pollard rho / ECM：小因子

### 盲签名

服务端对任意值签名且不校验内容时：

```text
签名(s) = m^d mod n
取 r，令 m' = m * r^e mod n
签名(m') * r^-1 mod n = 签名(m)
```

## 判定

解密结果先看结构：PKCS#1 头 `00 02`、JSON、`flag{`、已知前缀。结构对不上说明攻击选错或参数有误。
