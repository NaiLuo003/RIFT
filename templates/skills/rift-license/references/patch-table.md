# 补丁表与 keygen 骨架

## 补丁表格式

二进制（文件偏移）：

```text
# 地址/偏移 | 原字节 | 改后 | 效果
0x0001A2C4 | 74 12     | 90 90 | 跳过试用分支
0x0001A2D0 | 75 0E     | EB 0E | 强制走已授权路径
0x0001B330 | B8 00 00 00 00 | B8 01 00 00 00 | 返回值改为真
```

脚本（行号）：

```text
# 行号 | 原行 | 改后 | 效果
42     | if not valid: return | if False: return | 跳过校验
```

## 处理自校验

| 形态 | 检测 | 处理 |
| --- | --- | --- |
| CRC32 | 改动后启动即退出 | 重算并写回校验字段 |
| 文件大小 | 改长度后失败 | 保持长度不变，原地替换 |
| 签名 | 修改后验签失败 | 跳过验签调用，或重签（有私钥时） |
| 内存校验 | 运行后自读 `.text` | 在内存中改，或 hook 校验函数 |

## 可复跑补丁脚本

```python
from pathlib import Path

PATCHES = [
    (0x1A2C4, bytes.fromhex("7412"), bytes.fromhex("9090")),
    (0x1A2D0, bytes.fromhex("750E"), bytes.fromhex("EB0E")),
]

src = Path("SAMPLE.orig")
dst = Path("SAMPLE.patched")
data = bytearray(src.read_bytes())
for off, old, new in PATCHES:
    cur = bytes(data[off:off+len(old)])
    assert cur == old, f"{off:#x}: 期望 {old.hex()}，实际 {cur.hex()}"
    data[off:off+len(new)] = new
dst.write_bytes(data)
print("written", dst)
```

## keygen 骨架

```python
def gen(seed: str) -> str:
    # 依据：序列号 = f(用户名/硬件指纹/内置常量)
    # 1. 复刻归一化（大小写、去空格、编码）
    # 2. 复刻哈希/加密（算法、轮数、盐）
    # 3. 复刻截断与格式化（分组、字符集、校验位）
    raise NotImplementedError

CHECK = []  # 测试向量：[(输入, 期望输出)]，从样本里的真实序列号取
for inp, want in CHECK:
    assert gen(inp) == want, (inp, gen(inp), want)
```

测试向量必须来自样本中的真实配对；没有配对就先交函数骨架与采集命令，不猜算法。

## 回滚

```bash
sha256sum -c SAMPLE.sha256   # 原件校验
cp SAMPLE.orig SAMPLE        # 还原
```

交付里固定写四项：`MODIFIED` / `DIFF` / `VERIFICATION` / `ROLLBACK`。
