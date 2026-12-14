---
name: rift-triage
description: 样本分诊：文件类型判定、字符串与导入、宏与脚本提取、家族初判。拿到未知文件/脚本样本、先要定性与留证时。不用：内存镜像取证、流量协议还原。
metadata:
  author: wzzbl
  parent: rift-lab
  tags: [rift, leaf, rift-lab]
  keys: ["样本", "分诊", "triage", "字符串", "宏", "导入表"]
---

# rift-triage · 样本分诊

文件类型判定、字符串与导入、宏与脚本提取、家族初判。

**父技能**：`rift-lab`　｜　**关键词**：样本、分诊、triage、字符串、宏、导入表

## 作业四步

1. **定位** —— 先算哈希、判类型、看熵。别急着跑。
2. **最小动作** —— 静态三件套：strings、导入、嵌入脚本/宏；再补一条动态观察。
3. **判定** —— 交证据链（每一步看到什么）+ 家族倾向 + 下一步验证点。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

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

## 参数

| 占位符 | 含义 |
| --- | --- |
| `SAMPLE` | 样本路径 |
| `HASH` | 哈希（NTLM/NetNTLM） |
| `TOOL` | 工具名 |

## 引用

正文只留决策与判据；细节按需 Read，不进常驻上下文。

- `references/strings-imports.md`
- `references/macros.md`

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
