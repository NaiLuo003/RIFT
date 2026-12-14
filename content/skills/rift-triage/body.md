## 决策表

| 输入 | 先做什么 | 产出 |
| --- | --- | --- |
| 任意文件 | 哈希 + `file` + 熵 | 类型与疑似家族 |
| PE / ELF | 导入、节区、字符串 | 行为面清单 |
| 文档（docm/xlsm/pdf） | 宏与嵌入对象提取 | 脚本原文 |
| 脚本（js/vbs/ps1/py） | 解码链还原 | 去混淆后的可读代码 |
| APK / JAR | 解包、清单、DEX | 权限与入口 |

## 最小可执行串

```bash
sha256sum SAMPLE
file SAMPLE
python - <<'PY'
import math, sys
d = open("SAMPLE","rb").read()
c = [0]*256
for b in d: c[b] += 1
h = -sum((n/len(d))*math.log2(n/len(d)) for n in c if n)
print("size", len(d), "entropy", round(h,2))
PY

strings -n 6 SAMPLE | grep -iE 'http|cmd|powershell|base64|\.onion|license|mutex' | head -40
```

## 判据

- 类型以 `file` 与 magic 为准，不看扩展名
- 高熵（>7.2）只说明压缩/加密，不说明恶意
- IOC 至少两条互证（URL + 互斥体、家族字符串 + 导入组合）才下家族判断
- 未运行样本：一切结论标 `Inferred`；要标 `Observed` 必须有执行证据

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| `file` 识别为 data | 查壳特征（区段名、入口点）、试 `binwalk` |
| 文档打不开 | 看是否加密（密码保护）、是否是 OLE 复合文档 |
| 字符串全乱码 | 试 UTF-16、异或单字节、base64 解码链 |
| 宏提取为空 | 检查是否 VBA stomping（源码被抹，p-code 还在） |
