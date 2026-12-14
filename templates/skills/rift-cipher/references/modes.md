# 分组模式

| 模式 | 并行 | 错误传播 | 主要问题 |
| --- | --- | --- | --- |
| ECB | 是 | 单块 | 相同明文 → 相同密文，可重排/拼接 |
| CBC | 解密可并行 | 单块+后一块 | 位翻转、IV 复用、padding oracle |
| CTR | 是 | 单比特 | nonce 复用 → 密钥流复用 |
| OFB | 是 | 单比特 | 同上 |
| CFB | 解密可并行 | 单块 | 同上 |
| GCM | 是 | 认证失败 | nonce 复用直接泄漏认证密钥 |

## 识别

- 分组长度：密文长度的公因数；加密同一段可控明文的长度差
- 重复块：`ecb_score > 0` 基本可判 ECB
- 错误行为：改一位密文后，CBC 会让对应块乱码、后一块单比特翻转；CTR 只影响一位
- 认证：截断/改密文后返回"认证失败"→ AEAD

## ECB 利用

```text
明文: A*16 | secret | A*16
密文: C0     | C1..   | Cn
逐字节把 secret 推到分组边界，比对字典：
```

```python
# oracle(pt) = AES-ECB(prefix + pt + secret)，返回密文
def byte_at_a_time(oracle, bs=16, max_len=4096):
    known = b""
    base = len(oracle(b""))
    target_len = base
    while len(known) < target_len:
        pad = bs - (len(known) % bs) - 1
        prefix = b"A" * pad
        block_idx = len(prefix + known) // bs
        target = oracle(prefix)[block_idx*bs:(block_idx+1)*bs]
        for b in range(256):
            cand = oracle(prefix + known + bytes([b]))[block_idx*bs:(block_idx+1)*bs]
            if cand == target:
                known += bytes([b])
                break
        else:
            break
    return known
```

前提：攻击者能控制拼接在 secret 前面的输入；`pad` 让 `known` 的下一字节正好落到分组末尾。

## CBC 位翻转

已知明文第 `n` 块、想改成 `X`：改第 `n-1` 块对应字节 `ct[n-1][i] ^= pt[i] ^ X[i]`。前提是前一块不是 IV（IV 可控时直接改 IV）。

## 密钥流复用

```python
p1 = xor(c1, c2, p2)   # 已知 p2 时恢复 p1
```

已知一段明文（如全 0 或固定头）即可恢复另一段的对应字节。

## 判定

- 攻击成立 = 服务端接受篡改后的密文，或恢复出结构化明文
- 只看到"IllegalBlockSize"类报错不算 oracle；要看区分性响应
