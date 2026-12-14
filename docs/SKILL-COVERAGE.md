# 知识库 → RIFT 覆盖梳理与取舍记录

> 目的：从既有知识库中提取手法与思路，补 RIFT 没覆盖的面，同时避免与已有叶子重复。
> 每批新增都按这里的规则审一遍；新叶子只在"现有叶子的 `when` 不覆盖"时出现。

## 一、来源与读法

| 来源 | 规模 | 读法 |
| --- | --- | --- |
| 方法论库（上游快照） | 249 个 SKILL.md（16 类）+ 665 条 Vuln | 按 `skills/<category>/<sub>/<skill>` 枚举，取决策树、检测步骤、判据 |
| 红队导航与专题笔记 | 7 篇专题 + 速查表 + 8 个脚本 | 取免杀、AD、流量、社工四条线 |
| 红队实战笔记 | 15 篇扁平笔记 | 取 PE/Go 静态对抗、BYOVD、Java/PHP 免杀清单、C2 二开 |
| WebShell 手册 | 1 本 PHP 主手册 + Demo | 与 `rift-webshell` 对照，只补缺口 |
| 体系化安全书稿 | 书稿三部分 | 提供威胁分类与案例，不直接产生操作手法 |

处理方式：

1. 先按"对象 + 攻击阶段"归并，而不是按文件名逐条搬。
2. 与 RIFT 的 74 个叶子逐一对照 `when` / `notFor`。
3. 只有"高频 + 现有叶子不覆盖"才新增叶子；否则只补 `references/`。
4. 同一手法只允许一处有决策表，其它位置写指针。

## 二、覆盖矩阵

| 家族 | wiki 里的主要面 | RIFT 原有 | 本次处理 |
| --- | --- | --- | --- |
| Web 注入 | SQL/命令/SSTI、NoSQL/LDAP/XPath、类型混淆 | `rift-sqli` | 补 `references/noSQL` 候选；本批不动 |
| Web 请求面 | SSRF、XXE、反序列化、走私、缓存、Host 头 | 无（仅白盒覆盖） | 新增 `rift-ssrf` / `rift-deser` / `rift-smuggle` |
| Web 业务面 | 逻辑漏洞、并发、验证码、密码重置 | `rift-access` 只覆盖权限边界 | 新增 `rift-logic` |
| 域 | 中继、强制认证、委派、ACL、ADCS、Exchange | 委派/ACL/ADCS/Exchange 有 | 新增 `rift-relay` |
| 二进制 | 栈/堆/ROP/格式化、内核、Windows、ARM | 用户态四项 | 新增 `rift-kernel` |
| 密码 | RSA、分组/流、PRNG、ECC、格 | RSA/分组/PRNG | 新增 `rift-ecc` |
| AI | 提示注入、MCP/Agent、RAG、模型供应链 | 无 | 新增 `rift-prompt` / `rift-agent` |
| 云 | 元数据、AK/SK、K8s、CI/CD、Serverless | 元数据并入 SSRF；K8s 看 `rift-container` | 不新增厂商叶子，见"不采纳" |
| 免杀 | AMSI/ETW、loader、sleepmask、PE/Go 静态、BYOVD | 前四项有 | 本批不新增，列下一批 |
| 样本/取证 | 分诊、C2 流量、配置提取、沙箱检测 | 分诊/流量/内存 | 已有叶子补 references 候选 |
| 移动/无线 | Android/iOS/小程序、Frida、WiFi/BLE/RFID | Android/Frida/WiFi/RFID | iOS 与小程序列下一批 |
| 硬件/IoT | 固件、OT/ICS | 无 | 不采纳，见下 |

## 三、本次采纳

新增 9 个叶子，全部带 `body.md` + `references/`：

| 叶子 | 父 | 来源手法 | 与现有叶子的边界 |
| --- | --- | --- | --- |
| `rift-ssrf` | web | 方法论库：SSRF 与云元数据 | `rift-access` 管权限边界，不管服务端发起的请求 |
| `rift-deser` | web | 方法论库：反序列化 | 白盒看 `rift-audit-java/php`；这里只做黑盒入口与链 |
| `rift-smuggle` | web | 方法论库：请求走私与缓存 | 与 `rift-recon` 的架构识别衔接，不重复测绘 |
| `rift-logic` | web | 方法论库：业务逻辑与竞态 | 权限问题归 `rift-access`；这里只改业务字段与并发 |
| `rift-relay` | ad | 内网笔记：NTLM 中继与强制认证 | `rift-kerb` 管票据，`rift-adcs` 管模板；这里管认证转发 |
| `rift-kernel` | pwn | CTF 笔记：内核利用与保护绕过 | `rift-heap`/`rift-stack` 是用户态；这里只做内核原语 |
| `rift-ecc` | crypto | CTF 笔记：椭圆曲线 | `rift-rsa` 只管 RSA；这里管曲线、nonce、ECDH |
| `rift-prompt` | cloud | AI 安全笔记：提示注入与泄漏 | 单轮提示面；工具/RAG 归 `rift-agent` |
| `rift-agent` | cloud | AI 安全笔记：MCP/Agent/RAG | 与 `rift-prompt` 的分界：是否涉及工具、资源、记忆 |

## 四、明确不采纳

| 候选 | 原因 | 替代 |
| --- | --- | --- |
| AWS/Azure/GCP/阿里云/腾讯云各一个叶子 | 内容重复度高，且会把常驻描述推过预算 | 元数据进 `rift-ssrf/references/metadata.md`；K8s 进 `rift-container` |
| 硬件 / OT-ICS / 固件 | 使用频率低，RIFT 当前工单面不覆盖 | 需要时作为外部技能包 `rift pack import` |
| iOS / 小程序 | 与 `rift-apk` 的容器差异大，但样本频率低 | 下一批；先放 `rift-apk` 的 references 候选 |
| SCCM/MECM、Exchange 深链 | 单一产品面，已有 `rift-exchange` 与 `rift-creds` | 产品专项时用外部知识库 |
| 工具类（nmap/sqlmap/fscan/Burp） | 属于工具用法，不是手法；写进叶子会变成命令手册 | 放进对应叶子的"最小可执行串" |
| CTF 专有题型（ZKP、格、VM 逃逸） | 手法已被现有叶子覆盖，题型不是能力面 | 按需查 `wiki/AboutSecurity/ctf` |
| 模型训练数据与模型供应链 | 与 RIFT 的运行时工单距离远 | `rift-agent/references/rag.md` 只保留检索面 |

## 五、非重复规则

1. **新增叶子必须能回答**："现有哪个叶子的 `when` 不覆盖它？" 答不上就不新增。
2. **一个手法只有一张决策表**；其它叶子用 `见 rift-xxx` 指针。
3. **references 单主题**，一份文件只讲一件事；正文只留指针。
4. **新叶子必须进 `CORE_SKILLS`**，否则结构闸报"有正文但不在 CORE_SKILLS"。
5. **描述预算**：全部叶子 description ≤6500 字符；超了先删元指令与重复词，再考虑合叶。
6. **来源只在本文记录**，不把 wiki 原文搬进 `content/`；手法重写为"决策表 + 可执行串 + 判据 + 失败分支"。

## 六、候选落地记录（2.11.0 全部完成）

> 2.10.0 已按抽查结果补齐注入面：`rift-waf` 升 CORE（3 份 refs），`rift-sqli` 补冷门函数/SSTI/NoSQL-LDAP/命令注入，`rift-xss` 补高级向量。
> 2.11.0 又把上一节列出的候选全部落地（XXE/LFI、CORS、子域接管、iOS、LOLBAS、SCCM），并给 49 个只有骨架的叶子补了正文。

- [x] `rift-xxe` + `rift-lfi`（XXE / 文件包含 / 文件读取）：AboutSecurity 有完整方法论，RIFT 目前只在 `rift-access` 的上传链里擦边。
- [x] `rift-cors`（CORS 与跨域信任）：与 `rift-jwt` 的 OAuth 面相邻，但判定不同。
- [x] `rift-takeover`（子域接管）：属于 `rift-recon` 的资产面，可先补 references。
- [x] `rift-ios`（iOS 应用面）：补 `apk` 的另一半。
- [x] `rift-lolbas`（PE/Go 静态 + LOLBAS + 进程注入）：补 `rift-evasion` 的静态面。
- [x] `rift-sccm`（SCCM/MECM）：域内高价值但低频，等有工单再落。
