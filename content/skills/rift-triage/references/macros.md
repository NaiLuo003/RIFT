# 宏与嵌入对象

## 提取

```bash
# 是否含宏 / 自动执行
olevba --decode SAMPLE.docm

# OLE 结构（流清单）
oledump.py SAMPLE.docm

# 提取指定流
oledump.py -s 8 -v SAMPLE.docm > out/macro.txt
```

## 自动执行入口

```text
AutoOpen / Auto_Open / Workbook_Open / Document_Open
AutoClose / Auto_Close
Worksheet_Activate / Document_New
```

## 常见混淆

| 形态 | 特征 | 还原 |
| --- | --- | --- |
| `Chr()` 拼接 | 大量 `Chr(104)&Chr(116)…` | 求值拼接 |
| `StrReverse` | 反序字符串 | 反转 |
| base64 | `Mid` + 字符表 | 解码 |
| `CallByName` / `Evaluate` | 动态调用 | 手工展开目标 |
| Excel 4.0 宏 | 隐藏 sheet、`=EXEC` `=CALL` | `olevba --xlm` 或 `xlmdeobfuscator` |
| VBA stomping | 源码被改、p-code 仍执行 | `olevba --show-pcode`，对比源码与 p-code |

## 判定

- 有自动执行入口 + 外部下载/执行调用 = 高风险
- 只有宏但需用户点击启用 = 降一级，记录诱导文案
- 提取结果与 p-code 不一致 → 判定 VBA stomping，以 p-code 为准

## 文档内嵌对象

```bash
# 列出嵌入对象与 OLE
oleid SAMPLE.docm
binwalk SAMPLE.docm

# PDF：脚本与 JS
pdfid.py SAMPLE.pdf
pdf-parser.py -s /JS SAMPLE.pdf
```

PDF 重点看 `/OpenAction` `/AA` `/JavaScript` `/Launch` `/EmbeddedFile`。

## 输出

```text
文件: SAMPLE
类型: docm
入口: Workbook_Open
载荷: PowerShell -enc <base64>
外联: hxxp://OAST_DOMAIN/a
IOC: 互斥体/URL/文件名
```
