## 决策表

| 目标 | 改什么 | 风险 |
| --- | --- | --- |
| 跳过分支 | `jz/jnz` → `jmp`/`nop` | 长度变化、校验和 |
| 返回值 | `mov eax,0` → `mov eax,1` | 调用方假设 |
| 字符串 | 原地等长替换 | 长度敏感 |
| 时间限制 | 改常量/跳过比较 | 多处比较 |
| 自校验 | 重算 CRC/签名 | 需找校验算法 |

## 最小可执行串

```python
from pathlib import Path

PATCHES = [
    (0x1A2C4, bytes.fromhex("7412"), bytes.fromhex("9090")),
    (0x1A2D0, bytes.fromhex("750E"), bytes.fromhex("EB0E")),
]
data = bytearray(Path("SAMPLE.orig").read_bytes())
for off, old, new in PATCHES:
    assert bytes(data[off:off+len(old)]) == old, hex(off)
    data[off:off+len(new)] = new
Path("SAMPLE.patched").write_bytes(data)
```

等长原则：能原地替换就不改长度；必须改长度时同步修头/校验。

## 判据

- `hit`：改后目标行为变化且程序不崩
- 每处补丁有 `地址 | 原字节 | 改后 | 效果`
- 内存补丁与文件补丁分开记；文件补丁附回滚
- 校验和未处理导致的崩溃：记录为下一步

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 改后崩溃 | 校验和/长度/对齐；先定位校验 |
| 补丁不生效 | 代码被解压/重定位到内存；改内存或找解压后地址 |
| 多处校验 | 全部定位后一次性改，逐项复测 |
| 签名保护 | 跳过验签或重签（有私钥时） |
