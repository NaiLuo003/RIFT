---
name: rift-memshell
description: 内存马与容器驻留：Java 容器内存马：Filter/Servlet/Listener/Valve/Agent 的注入点、存活条件与清理。触发词 内存马/memshell/filter马/servlet马/listener马。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-evasion]
---

# rift-memshell · 内存马与容器驻留

Java 容器内存马：Filter/Servlet/Listener/Valve/Agent 的注入点、存活条件与清理。

**父技能**：`rift-evasion`　｜　**关键词**：内存马、memshell、filter马、servlet马、listener马、agent马、valve、无文件落地

## 三拍

1. **起手** —— 先定容器与入口：Tomcat/Spring/WebLogic，能拿到什么注入点（反序列化、EL、JNDI、上传、JMX）。
2. **展开** —— 按容器组件注册：Filter 链、Servlet 映射、Listener、Valve、WebSocket、Agent；类必须能进 JVM 且被容器调用。
3. **收口** —— 交注入脚本 + 触发请求 + 存活验证（reload 后是否还在）+ 清理方式；标明类加载器与类名特征。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 手法

### 组件形态

| 形态 | 注册点 | 触发时机 | 存活 |
| --- | --- | --- | --- |
| Filter | `ApplicationFilterChain` / `FilterDef` | 每次请求 | reload 失效 |
| Servlet | `Wrapper` / `addServlet` | 指定路径 | reload 失效 |
| Listener | `ServletRequestListener` 等 | 请求/会话事件 | reload 失效 |
| Valve | `Pipeline` | 容器级请求 | reload 失效 |
| WebSocket | `ServerEndpoint` | 长连接 | 连接期 |
| Agent | `Instrumentation` | JVM 启动/attach | 进程期 |

### 注入点

- 反序列化链（CC/CB/Jackson）直接 `defineClass`。
- EL/SpEL/OGNL 表达式执行，落字节码。
- JNDI 远程类加载（受 JDK 版本限制）。
- 文件上传 + 解析（JSP 先落一笔，再用它加载内存马）。
- JMX / RMI / 管理端弱口令。

### 检测与清理

- 查：类加载器数量突增、非框架包名的类、Filter 链里多出来的一段、`web.xml` 里没有的映射。
- 查：`jcmd`/Arthas 看已加载类与 Instrumentation 实例；`-javaagent` 参数。
- 清：卸载类（通常要重启）、还原 filter 链、移除 agent；记录类名与加载器便于复核。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `TARGET` | 目标地址或主机（fixture） |
| `CONTAINER` | 由工单给定 |
| `INJECT` | 由工单给定 |
| `CLASS` | 类名 |
| `URL` | 请求地址（含参数） |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
