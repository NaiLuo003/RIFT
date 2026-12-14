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
