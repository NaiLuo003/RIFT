---
name: rift-cipher
description: 分组与流密码：ECB/CBC/CTR、IV 复用、padding oracle、密钥流重用。有分组/流密码密文、模式、IV 或 oracle 回显时。不用：RSA 类公钥结构、纯编码链还原。
metadata:
  author: wzzbl
  parent: rift-crypto
  tags: [rift, leaf, rift-crypto]
  keys: ["AES", "ECB", "CBC", "CTR", "IV", "padding oracle"]
---

# rift-cipher · 分组与流密码

ECB/CBC/CTR、IV 复用、padding oracle、密钥流重用。

**父技能**：`rift-crypto`　｜　**关键词**：AES、ECB、CBC、CTR、IV、padding oracle

## 作业四步

1. **定位** —— 先定模式与 IV 管理；看密文长度、分组重复、错误回显。
2. **最小动作** —— 按模式选攻击：ECB 块比较、CBC 翻转、CTR 重用、padding oracle。
3. **判定** —— 交请求/密文样例、攻击脚本、恢复出的明文、判定依据。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 现象 | 走哪条 | 期望观察 |
| --- | --- | --- |
| 相同明文块产生相同密文块 | ECB | 分组重复，可整块替换 |
| 分组长度 16 / 8 字节 | AES / DES-3DES | 确认模式 |
| IV 可预测或复用 | CBC 位翻转 / 密钥流复用 | 可控明文位 |
| 解密错误回显区分 | padding oracle | 逐字节解出明文 |
| 两个密文流异或可读 | CTR/OFB 复用 nonce | 明文异或显现 |
| 只有密文长度 | 先判分组与填充 | 长度差 = 明文长度信息 |

## 最小可执行串

```python
from Crypto.Cipher import AES

# ECB 分组重复检测
def ecb_score(ct: bytes, bs: int = 16) -> int:
    blocks = [ct[i:i+bs] for i in range(0, len(ct), bs)]
    return len(blocks) - len(set(blocks))

# CBC 位翻转：已知明文位置，改前一块对应字节
def flip(ct: bytes, offset: int, want: bytes) -> bytes:
    b = bytearray(ct)
    for i, w in enumerate(want):
        b[offset + i] ^= w
    return bytes(b)
```

```bash
# 分组长度与重复块
python - <<'PY'
ct=bytes.fromhex("C")
for bs in (8,16,32):
    blocks=[ct[i:i+bs] for i in range(0,len(ct),bs)]
    print(bs, len(blocks), len(set(blocks)))
PY
```

## 判据

- `hit`：能构造出可被服务端接受的新明文，或恢复出可读明文/结构
- ECB 只证明模式，不直接证明可利用；要找到"整块可控且被解析"的位置
- padding oracle：错误与正确响应的差异必须稳定复现三次
- 密钥流复用：两段密文异或后出现可读片段才算

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 无重复块、无 oracle | 判为随机化模式（CBC 随机 IV / GCM），转密钥泄漏面 |
| oracle 不稳定 | 加固定延迟统计，取中位数；或先用已知明文校准 |
| 密文被 MAC 保护 | 先找 MAC 校验顺序（encrypt-then-MAC / MAC-then-encrypt） |
| 只有单段样本 | 找同密钥的第二次加密，制造复用 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `CIPHER` | 密码算法/模式 |
| `KEY` | 由工单给定 |
| `IV` | 由工单给定 |
| `C` | 密文 |

## 引用

正文只留决策与判据；细节按需 Read，不进常驻上下文。

- `references/modes.md`
- `references/padding-oracle.md`

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
