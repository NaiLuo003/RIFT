---
name: rift-webshell
description: 免杀 webshell：PHP / JSP / ASPX 服务端脚本免杀：语法、构造、传输、落地四层的可执行写法。「webshell」「免杀马」「php马」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-evasion
  tags: [rift, leaf, rift-evasion]
  keys: ["webshell", "免杀马", "php马", "jsp马", "一句话木马", "webshell免杀", "shell bypass", "aspx马"]
---

# rift-webshell · 免杀 webshell

PHP / JSP / ASPX 服务端脚本免杀：语法、构造、传输、落地四层的可执行写法。

**父技能**：`rift-evasion`　｜　**关键词**：webshell、免杀马、php马、jsp马、一句话木马、webshell免杀、shell bypass、aspx马

## 作业四步

1. **定位** —— 先定四层与容器（PHP-FPM / Tomcat / IIS）、Web 根目录是否可写、请求面有没有 WAF 与日志。
2. **最小动作** —— 语法层去掉明文危险函数与固定签名；构造层叠编码、回调、反射与变量函数；传输层加参数门、分块与伪装；落地层看扩展名解析与 .htaccess / .user.ini / web.config。检测对照时同一功能出正负样本各一份。
3. **判定** —— 交完整源码 + 一条请求样例 + 落地路径 + 自检命令 + 四层覆盖表；检测对照场景再给规则命中对比；标明还剩哪些特征。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 手法

### 四层模型

| 层 | 目标 | 可用手法 | 留下的证据 |
| --- | --- | --- | --- |
| 语法层 | 去掉明文 sink 与固定签名 | 拼接、变量函数、回调、反射、编码 | 结构特征（回调链 / 解码链） |
| 构造层 | 载荷不进明文参数 | 加密、分块、参数门、二次请求 | 参数熵、请求长度、时序 |
| 传输层 | 流量不像 shell | 伪装 URI/UA、假状态码、心跳、TLS | JA3、URI、长度分布、心跳 |
| 落地层 | 让文件被解析 | 扩展名、解析配置、polyglot | 文件属性、目录写入行为 |

### PHP 手法族

| 族 | 可用点 | 说明 |
| --- | --- | --- |
| 回调 | `array_map` `array_filter` `array_walk` `uasort` `usort` `register_shutdown_function` | 危险函数名不出现，回调里再拼 |
| 字符串 | `substr` `strtr` `str_rot13` `strrev` `implode` `sprintf` `chr` `pack` | 拼出函数名或参数 |
| 编码 | `base64_decode` `gzinflate` `gzuncompress` `convert_uudecode` `hex2bin` `iconv` | 多层解码链，逐层降低明文 |
| 执行 | `system` `exec` `shell_exec` `passthru` `popen` `proc_open` `pcntl_exec` 反引号 `eval` `assert` | 用变量函数或 `call_user_func` 间接触发 |
| 反射/类 | `ReflectionFunction` `Closure::fromCallable` `__call` `__callStatic` `spl_autoload_register` | 运行时才决定调用目标 |
| 文件 | `file_put_contents` `fwrite` `fopen` `tempnam` `mkdir` | 写临时文件再 include，主文件保持干净 |
| 环境 | `disable_functions` 探测、`open_basedir`、`PHP-FPM`、`.user.ini` | 先测能力再选执行链 |
| 输入 | `$_GET` `$_POST` `$_REQUEST` `$_COOKIE` `$_SERVER` `php://input` `getallheaders` | 参数名与会话头都可当入口 |

### JSP / Java 手法族

| 族 | 可用点 | 说明 |
| --- | --- | --- |
| 执行 | `Runtime.exec` `ProcessBuilder` `ScriptEngine`（Nashorn/Groovy）`EL` `SpEL` | 反射调用，参数分段拼接 |
| 加载 | `defineClass` `URLClassLoader` `BCEL` `JNDI` | 无文件落地的核心 |
| 字符串 | `Base64` `hex` `StringBuilder` 拼接、常量池分段 | 字节码/类名不进明文 |
| 容器 | `Filter` `Servlet` `Listener` `Valve` `WebSocket` `Agent` | 内存马形态，见 `rift-memshell` |
| 反射 | `Class.forName` `getMethod` `invoke` `Unsafe` | 绕过直接调用特征 |

### ASPX 手法族

| 族 | 可用点 | 说明 |
| --- | --- | --- |
| 执行 | `ProcessStartInfo` `Assembly.Load` `eval` | 反射加载字节码，不落 DLL |
| 编码 | `Convert.FromBase64String` `GZipStream` | 请求体走压缩+编码 |
| 落地 | `.aspx` `.ashx` `.asmx` `web.config` handler | 解析配置决定能不能跑 |

### 构造层：参数与传输

- **参数门**：UA/Cookie/自定义头 + `hash_equals` + 时间窗；错门直接 404，不暴露分支。
- **加密**：AES/RC4/XOR/多层 base64；密钥从请求头或环境取，不写死在文件里。
- **分块**：分片 base64、多请求拼接、`Content-Range` 伪装。
- **二次请求**：主文件只做取回与 `include`，真载荷从同站静态文件或远程拉。
- **伪装**：URI 像静态资源、响应 200/404 混淆、JSON 包裹、Content-Type 伪装。

### 落地层：解析与配置

- 扩展名：`.php5` `.phtml` `.phar` `.php7`；双扩展、大小写、尾点、分号截断，按目标解析器实测。
- Apache：`.htaccess` 的 `AddType` / `SetHandler` / `php_value auto_prepend_file`。
- PHP-FPM：`.user.ini` 的 `auto_prepend_file`；确认 `user_ini.filename` 未被改。
- IIS：`web.config` 的 handler 映射；ASPX 需确认 `allowed` 与 `.NET` 版本。
- polyglot：图片头 + 脚本尾巴、注释包裹，先过内容检测再赌解析。

### 反检测与环境判断

- `disable_functions` 绕过：`LD_PRELOAD` + `mail`/`imap_open`、`FFI`、`Chankro` 类；先探测再选。
- `open_basedir`：软链接、`glob://`、临时目录逃逸；失败就退回只读能力。
- WAF：分块传输、Unicode、注释、HPP、大小写、双写；一次只改一个变量。
- 日志：状态码与响应长度做伪装的要一致；请求频率贴近正常业务。

### 检测面对照（同一威胁两侧）

| 面 | 蓝队能看到的 | 免杀要压的 |
| --- | --- | --- |
| 文件 | 新增/改动脚本、编码链、短标签、mtime 异常 | 文件名、注释、代码结构 |
| 行为 | web 进程 fork shell、临时目录落地、出网 | 执行链与落地方式 |
| 流量 | POST 高熵参数、固定 URI 高频、二进制回显 | 编码、分块、URI 伪装 |
| 日志 | POST + 200 大响应、同 IP 多路径 | 状态码、频率、UA |


## 参数

| 占位符 | 含义 |
| --- | --- |
| `TARGET` | 目标地址或主机（fixture） |
| `SHELL_LANG` | 脚本语言与容器（php / jsp） |
| `WEBROOT` | Web 根目录或可写落点 |
| `PAYLOAD` | 载荷 |
| `HEADER` | 关键请求头 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
