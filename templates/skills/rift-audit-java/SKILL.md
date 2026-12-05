---
name: rift-audit-java
description: Java 栈审计：SpEL/OGNL、反序列化、MyBatis ${}、JNDI、Actuator、文件与 SSRF。触发词 Java/Spring/MyBatis/SpEL/OGNL。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-audit]
---

# rift-audit-java · Java 栈审计

SpEL/OGNL、反序列化、MyBatis ${}、JNDI、Actuator、文件与 SSRF。

**父技能**：`rift-audit`　｜　**关键词**：Java、Spring、MyBatis、SpEL、OGNL、fastjson、Shiro、Actuator

## 三拍

1. **起手** —— 读 pom/gradle 定 Spring、fastjson、Jackson、Shiro、Log4j 版本，对已知面。
2. **展开** —— 先扫 sink：表达式解析、readObject、${} 拼接、JNDI lookup、MultipartFile、RestTemplate。
3. **收口** —— 交 文件:行 + 入口链 + 清洗验证 + 最小 PoC；SimpleEvaluationContext 与 #{} 要排除。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `REPO_PATH` | 源码根路径 |
| `SINK` | 危险调用点（文件:行） |
| `VERSION` | 目标版本 |
| `OFFSET` | 文件或内存偏移 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

## 协同

本技能单独可用；同装时按需转交，不重复做对方的事。

| 转给 | 什么时候 |
| --- | --- |
| `rift-rev` | 组件是 jar/so，需要二进制确认 |

当前:对象 / 结果 / 下一步
