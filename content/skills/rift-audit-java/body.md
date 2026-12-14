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
