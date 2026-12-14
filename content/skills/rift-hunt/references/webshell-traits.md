# 服务端脚本特征

## 按语言

| 语言 | 高危形态 |
| --- | --- |
| PHP | 变量函数 `$a($b)`、回调 `array_map`/`uasort`、`base64_decode`+`gzinflate` 链、`assert`/`eval`、反引号、`create_function`、短标签 `<?=` |
| JSP | `Runtime.exec`、`ProcessBuilder`、`defineClass`、`URLClassLoader`、`ScriptEngine`、`EL`/`SpEL` 动态求值 |
| ASPX | `ProcessStartInfo`、`Assembly.Load`、`eval`、`Request["..."]` 直接进执行 |
| Node | `child_process` + 请求参数、`eval`/`new Function`、原型链污染到执行 |

## 结构特征

- 首行/首段只有 `<?php` + 一行超长编码串
- 参数名随机（`$_POST['a8f3']`），且带时间窗或 UA 门
- 同一文件里既有解码又有执行，中间没有业务逻辑
- 注释掉的正常代码与真实载荷并存（伪装成正常文件）
- 修改时间集中、属主与其它文件不同

## 检索

```bash
# 粗略特征（命中后人工看，不直接判恶意）
grep -rlE '\$_(POST|GET|REQUEST)\[[^]]+\]\s*\(' WEBROOT --include='*.php'
grep -rlE 'base64_decode|gzinflate|str_rot13|assert\s*\(' WEBROOT --include='*.php'
grep -rlE 'Runtime\.getRuntime|ProcessBuilder|defineClass' WEBROOT --include='*.jsp'

# 去掉注释后看剩余长度
python notes/webshell-免杀对抗/tools/webshell_triage.py SUSPECT --json
```

## YARA / KQL

检测规则放在 `notes/webshell-免杀对抗/rules/`：`webshell.yar`、`evasion-pe.yar`、`webshell-access.kql`。规则命中只作线索，结论要落到文件内容与执行证据。

## 判定

| 结论 | 条件 |
| --- | --- |
| 确认恶意 | 可执行链 + 可控入口 + 落地时间与日志对得上 |
| 疑似 | 形态可疑但缺少入口或执行证据 |
| 排除 | 业务代码、框架文件、已知运维脚本，且能说明用途 |

## 内存马线索

- Tomcat：`ApplicationFilterChain` 里多出一段非框架 Filter
- Spring：`RequestMappingHandlerMapping` 里出现运行时注册的映射
- Agent：`-javaagent` 参数、`Instrumentation` 实例数量异常
- 排查：`jcmd <pid> VM.class_hierarchy`、Arthas `sc -d *Filter*`、`classloader -l`
