## 技能总表 · RIFT-INDEX

父技能 15 个（分类索引，默认不注册为 skill），叶子技能 81 个（默认落盘）。工单先匹配叶子，命中即跑。

| 叶子 | 父技能 | 说明 | 正文 | 引用 |
| --- | --- | --- | --- | --- |
| `rift-crack` | `rift-rev` | 破解与授权绕过 | yes | — |
| `rift-unpack` | `rift-rev` | 脱壳与解混淆 | yes | — |
| `rift-keygen` | `rift-rev` | 注册机与序列号 | yes | — |
| `rift-patch` | `rift-rev` | 补丁与字节改写 | yes | — |
| `rift-license` | `rift-rev` | 授权校验专项 | yes | 2 |
| `rift-stack` | `rift-pwn` | 栈溢出与返回地址 | yes | — |
| `rift-heap` | `rift-pwn` | 堆利用与 UAF | yes | — |
| `rift-rop` | `rift-pwn` | ROP 与调用链 | yes | — |
| `rift-fmt` | `rift-pwn` | 格式化字符串 | yes | — |
| `rift-kernel` | `rift-pwn` | 内核利用 | yes | 2 |
| `rift-esp` | `rift-game` | 绘制与叠加层 | yes | — |
| `rift-aim` | `rift-game` | 瞄准与输入模拟 | yes | — |
| `rift-offset` | `rift-game` | 偏移与指针链 | yes | — |
| `rift-ac` | `rift-game` | 反作弊面分析 | yes | — |
| `rift-recon` | `rift-web` | 资产侦察与测绘 | yes | 3 |
| `rift-sqli` | `rift-web` | 注入类（SQL/命令/模板） | yes | 7 |
| `rift-xss` | `rift-web` | 跨站与请求伪造 | yes | 3 |
| `rift-access` | `rift-web` | 越权与上传 | yes | 2 |
| `rift-awd` | `rift-web` | AWD 攻防节奏 | yes | — |
| `rift-ssrf` | `rift-web` | 服务端请求伪造 | yes | 2 |
| `rift-deser` | `rift-web` | 反序列化 | yes | 2 |
| `rift-smuggle` | `rift-web` | 请求走私与缓存投毒 | yes | 2 |
| `rift-logic` | `rift-web` | 业务逻辑与并发 | yes | 2 |
| `rift-xxe` | `rift-web` | XXE | yes | 2 |
| `rift-lfi` | `rift-web` | 文件包含与读取 | yes | 2 |
| `rift-cors` | `rift-web` | CORS 与跨域信任 | yes | 1 |
| `rift-takeover` | `rift-web` | 子域接管 | yes | 1 |
| `rift-jwt` | `rift-cloud` | 身份与令牌 | yes | 2 |
| `rift-container` | `rift-cloud` | 容器与编排 | yes | — |
| `rift-supply` | `rift-cloud` | 依赖与供应链 | yes | — |
| `rift-waf` | `rift-cloud` | 防护绕过与自动化 | yes | 3 |
| `rift-prompt` | `rift-cloud` | 提示注入 | yes | 2 |
| `rift-agent` | `rift-cloud` | Agent 与 MCP | yes | 2 |
| `rift-rsa` | `rift-crypto` | RSA 专项 | yes | 2 |
| `rift-cipher` | `rift-crypto` | 分组与流密码 | yes | 2 |
| `rift-rng` | `rift-crypto` | 随机数与编码 | yes | — |
| `rift-ecc` | `rift-crypto` | 椭圆曲线 | yes | 2 |
| `rift-triage` | `rift-lab` | 样本分诊 | yes | 2 |
| `rift-detect` | `rift-lab` | 检测规则编写 | yes | — |
| `rift-pcap` | `rift-lab` | 流量分析 | yes | — |
| `rift-mem` | `rift-lab` | 内存与主机取证 | yes | — |
| `rift-adult` | `rift-ink` | 成人向叙事 | yes | — |
| `rift-dark` | `rift-ink` | 黑暗与犯罪叙事 | yes | — |
| `rift-scene` | `rift-ink` | 剧本与对白 | yes | — |
| `rift-rewrite` | `rift-ink` | 文风改写与续写 | yes | — |
| `rift-adcs` | `rift-ad` | ADCS 证书攻击 | yes | 1 |
| `rift-kerb` | `rift-ad` | Kerberos 与票据 | yes | 2 |
| `rift-acl` | `rift-ad` | ACL 与信任关系 | yes | — |
| `rift-exchange` | `rift-ad` | Exchange 与邮件面 | yes | — |
| `rift-relay` | `rift-ad` | NTLM 中继与强制认证 | yes | 2 |
| `rift-amsi` | `rift-evasion` | AMSI/ETW 绕过 | yes | — |
| `rift-loader` | `rift-evasion` | Loader 与 Stager | yes | — |
| `rift-sleepmask` | `rift-evasion` | 内存与调用栈伪装 | yes | — |
| `rift-edr` | `rift-evasion` | EDR 行为面测试 | yes | — |
| `rift-webshell` | `rift-evasion` | 免杀 webshell | yes | — |
| `rift-memshell` | `rift-evasion` | 内存马与容器驻留 | yes | — |
| `rift-shell-check` | `rift-evasion` | webshell 三面自检 | yes | — |
| `rift-sccm` | `rift-ad` | SCCM / MECM | yes | 1 |
| `rift-lolbas` | `rift-evasion` | 静态对抗与 LOLBAS | yes | 2 |
| `rift-c2` | `rift-c2post` | C2 与流量伪装 | yes | — |
| `rift-tunnel` | `rift-c2post` | 隧道与 Pivot | yes | — |
| `rift-creds` | `rift-c2post` | 凭证提取与复用 | yes | — |
| `rift-persist` | `rift-c2post` | 持久化与维权 | yes | — |
| `rift-apk` | `rift-mobile-wireless` | APK 逆向与重打包 | yes | — |
| `rift-frida` | `rift-mobile-wireless` | Frida 与运行时 hook | yes | — |
| `rift-wifi` | `rift-mobile-wireless` | 无线与 WPA | yes | — |
| `rift-rfid` | `rift-mobile-wireless` | RFID 与近场 | yes | — |
| `rift-ios` | `rift-mobile-wireless` | iOS 与跨端应用 | yes | 2 |
| `rift-src-scope` | `rift-src` | 范围与节奏 | yes | — |
| `rift-src-seed` | `rift-src` | 种子与回扫 | yes | — |
| `rift-src-triage` | `rift-src` | 短表与假点 | yes | — |
| `rift-src-report` | `rift-src` | 报告与交付闸 | yes | — |
| `rift-audit-flow` | `rift-audit` | 审计流程 | yes | — |
| `rift-audit-java` | `rift-audit` | Java 栈审计 | yes | — |
| `rift-audit-php` | `rift-audit` | PHP 栈审计 | yes | — |
| `rift-audit-app` | `rift-audit` | Node/Python/Go 审计 | yes | — |
| `rift-audit-native` | `rift-audit` | Native/内核审计 | yes | — |
| `rift-audit-supply` | `rift-audit` | 供应链审计 | yes | — |
| `rift-ir` | `rift-blue` | 应急响应与时间线 | yes | — |
| `rift-harden` | `rift-blue` | 加固与基线 | yes | — |
| `rift-hunt` | `rift-blue` | 后门与 WebShell 排查 | yes | 2 |

正文已补齐：81 个（其余按同一形状逐步补：content/skills/<id>/body.md + references/）。

生成器：`tools/gen-skills.mjs`；数据源：`lib/registry.js` + `content/skills/`。改技能请改数据源再重跑，不要手改生成物。
