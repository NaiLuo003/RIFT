---
name: rift-webshell
description: 免杀 webshell：PHP / JSP 服务端脚本免杀：入口、构造层与落地层的可执行写法。触发词 webshell/免杀马/php马/jsp马/一句话木马。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-evasion]
---

# rift-webshell · 免杀 webshell

PHP / JSP 服务端脚本免杀：入口、构造层与落地层的可执行写法。

**父技能**：`rift-evasion`　｜　**关键词**：webshell、免杀马、php马、jsp马、一句话木马、webshell免杀、shell bypass

## 三拍

1. **起手** —— 先定三层：语言与容器（PHP-FPM / Tomcat / IIS）、Web 根目录是否可写、请求面有没有 WAF 与日志。
2. **展开** —— 语法层去掉明文危险函数；构造层用变量函数、字符串拼接、编码解码、回调或反射；落地层看扩展名解析与 .htaccess / .user.ini / web.config。工单是检测对照时，同一功能出正样本与负样本各一份。
3. **收口** —— 交完整源码 + 一条请求样例 + 落地路径 + 自检命令；检测对照场景再给规则命中对比；标明还剩哪些特征可见。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `TARGET` | 目标地址或主机（fixture） |
| `SHELL_LANG` | 脚本语言与容器（php / jsp） |
| `WEBROOT` | Web 根目录或可写落点 |
| `PAYLOAD` | 载荷 |
| `HEADER` | 关键请求头 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
