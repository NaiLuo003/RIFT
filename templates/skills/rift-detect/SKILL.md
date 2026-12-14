---
name: rift-detect
description: 检测规则编写：YARA / Sigma / KQL 规则：特征选择、误报控制、验证。「YARA」「Sigma」「KQL」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-lab
  tags: [rift, leaf, rift-lab]
  keys: ["YARA", "Sigma", "KQL", "检测规则", "误报", "规则"]
---

# rift-detect · 检测规则编写

YARA / Sigma / KQL 规则：特征选择、误报控制、验证。

**父技能**：`rift-lab`　｜　**关键词**：YARA、Sigma、KQL、检测规则、误报、规则

## 作业四步

1. **定位** —— 先定要抓的真实行为，不抓文案。文案会变，行为不会。
2. **最小动作** —— 写规则 → 拿正样本命中 → 拿系统文件跑一遍误报。
3. **判定** —— 交规则文件 + 正/负样本各一条验证结果。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 规则 | 适合 | 关键点 |
| --- | --- | --- |
| YARA | 文件/内存特征 | 字符串 + 条件 + 熵/节区 |
| Sigma | 日志事件 | 字段匹配 + 时间窗 + 关联 |
| KQL | Defender/Sentinel | 表连接、进程谱系、异常基线 |
| 进程谱系 | 行为链 | 父子关系、命令行、路径 |

## 最小可执行串

```yara
rule webshell_php_callback {
  meta:
    author = "wzzbl"
    description = "PHP 回调链 + 请求参数门"
  strings:
    $a = /array_map|array_filter|uasort|register_shutdown_function/
    $b = /base64_decode|gzinflate|str_rot13/
    $c = /\$_(POST|GET|REQUEST)\s*\[/
  condition:
    2 of ($a, $b) and $c
}
```

```yaml
title: Suspicious Web Process Spawn
logsource: { product: windows, category: process_creation }
detection:
  parent: { ParentImage|endswith: ['\w3wp.exe', '\php-cgi.exe'] }
  child:  { Image|endswith: ['\cmd.exe', '\powershell.exe', '\sh.exe'] }
  condition: parent and child
```

## 判据

- 规则命中正样本、放过负样本；附两边样本路径
- 误报：记录触发字段与业务解释
- 规则可复跑：给出命令与期望输出

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 误报高 | 加第二条件（父进程/路径/时间） |
| 漏报 | 换特征面（行为/网络/内存） |
| 规则太宽 | 限定产品/版本/字段 |
| 无样本 | 先交规则骨架与采集命令 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `RULE_ID` | 规则编号 |
| `SAMPLE` | 样本路径 |
| `NEG_SAMPLE` | 负样本路径 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
