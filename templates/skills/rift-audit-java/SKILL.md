---
name: rift-audit-java
description: Java 栈审计：SpEL/OGNL、反序列化、MyBatis ${}、JNDI、Actuator、文件与 SSRF。「Java」「Spring」「MyBatis」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-audit
  tags: [rift, leaf, rift-audit]
  keys: ["Java", "Spring", "MyBatis", "SpEL", "OGNL", "fastjson", "Shiro", "Actuator"]
---

# rift-audit-java · Java 栈审计

SpEL/OGNL、反序列化、MyBatis ${}、JNDI、Actuator、文件与 SSRF。

**父技能**：`rift-audit`　｜　**关键词**：Java、Spring、MyBatis、SpEL、OGNL、fastjson、Shiro、Actuator

## 作业四步

1. **定位** —— 读 pom/gradle 定 Spring、fastjson、Jackson、Shiro、Log4j 版本，对已知面。
2. **最小动作** —— 先扫 sink：表达式解析、readObject、${} 拼接、JNDI lookup、MultipartFile、RestTemplate。
3. **判定** —— 交 文件:行 + 入口链 + 清洗验证 + 最小 PoC；SimpleEvaluationContext 与 #{} 要排除。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 面 | sink | 先看什么 |
| --- | --- | --- |
| 表达式 | SpEL/OGNL/EL | 用户输入是否进 `parseExpression`/`getValue` |
| 反序列化 | `readObject`/`fromXML`/`JSON.parseObject` | 是否开 `autoType`/`DefaultTyping` |
| SQL | MyBatis `${}`、拼接 | 参数是否进 `${}` |
| JNDI | `lookup` | 名称是否可控、JDK 版本 |
| 文件 | `File`/`Paths`/上传 | 路径拼接、`../` |
| SSRF | `URL`/`HttpClient` | URL 是否可控、是否校验内网 |
| 模板 | Thymeleaf/Freemarker | 模板名/内容是否可控 |
| Actuator | `/actuator/*` | 暴露端点与权限 |

## 最小可执行串

```bash
grep -rnE 'SpelExpressionParser|Ognl|ScriptEngine|readObject|ObjectInputStream' src | head -40
grep -rn '\${' src/main/resources/mapper 2>/dev/null | head -40
grep -rnE 'lookup\(|InitialContext|URLClassLoader|defineClass' src | head -40
```

## 判据

- `hit`：可控输入到达 sink，且有请求/构造验证
- 只有依赖版本：线索，不是漏洞
- 记录 gadget 链/依赖版本/入口路径

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 参数化完整 | 转表达式/文件/SSRF 面 |
| 依赖无链 | 找 JDK 链或新入口 |
| 无法触发 | 静态给路径 + 复现条件 |
| 框架防护 | 找绕过配置（大小写/编码/二次解析） |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `REPO_PATH` | 源码根路径 |
| `SINK` | 危险调用点（文件:行） |
| `VERSION` | 目标版本 |
| `OFFSET` | 文件或内存偏移 |

## 协同

本技能单独可用；同装时按需转交，不重复做对方的事。

| 转给 | 什么时候 |
| --- | --- |
| `rift-rev` | 组件是 jar/so，需要二进制确认 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
