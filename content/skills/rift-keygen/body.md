## 决策表

| 校验形态 | 输入 | 输出 |
| --- | --- | --- |
| 纯算法（哈希/加密） | 用户名/固定串 | 序列号 |
| 硬件指纹 | CPU/磁盘/MAC | 机器码 |
| 在线校验 | 账号 + 卡密 | 服务端令牌 |
| 非对称签名 | 私钥签名的授权文件 | 验证公钥 |
| 时间限制 | 首次运行时间 | 到期日 |

## 最小可执行串

```bash
# 定位校验与字符集
strings -n 6 SAMPLE | grep -iE 'serial|key|activate|注册|激活'
r2 -A SAMPLE
> axt @ <str>
> pdf @ <check_fn>
```

复刻顺序：归一化（大小写/去空格/编码）→ 哈希/加密（算法、盐、轮数）→ 截断/分组/校验位 → 格式化。

```python
def gen(seed: str) -> str:
    # 1. normalize  2. hash/encrypt  3. format
    raise NotImplementedError

CHECK = []  # [(输入, 真实序列号)]，从样本取
for inp, want in CHECK:
    assert gen(inp) == want
```

## 判据

- `hit`：生成的序列号/机器码被原程序接受
- 测试向量必须来自样本中的真实配对；没有配对先交骨架与采集命令
- 只复刻出部分步骤：`unverified`

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 算法被混淆 | 动态断点看中间值，逐段复刻 |
| 有服务端签名 | 转在线校验/mock，不能本地生成 |
| 字符集/分组未知 | 观察真实序列号长度与字符分布 |
| 硬件绑定 | 复刻采集逻辑或 hook 返回值 |
