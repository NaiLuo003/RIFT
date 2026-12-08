## 技能总表 · RIFT-INDEX

父技能 15 个，叶子技能 65 个。工单先匹配叶子，命中即跑；匹配不上退回父技能。

| 叶子 | 父技能 | 说明 | 关键词 |
| --- | --- | --- | --- |
| `rift-crack` | `rift-rev` | 破解与授权绕过 | 破解 去掉限制 绕过校验 试用 激活 crack unlock |
| `rift-unpack` | `rift-rev` | 脱壳与解混淆 | 脱壳 加壳 UPX Themida VMProtect dump OEP unpack |
| `rift-keygen` | `rift-rev` | 注册机与序列号 | 注册机 序列号 激活码 keygen SERIAL 算法 |
| `rift-patch` | `rift-rev` | 补丁与字节改写 | 补丁 patch 改字节 JMP NOP 校验和 内存补丁 |
| `rift-license` | `rift-rev` | 授权校验专项 | 卡密 激活码 注册码 去授权 免激活 试用 trial license 激活 |
| `rift-stack` | `rift-pwn` | 栈溢出与返回地址 | 栈溢出 返回地址 canary ret2libc stack offset |
| `rift-heap` | `rift-pwn` | 堆利用与 UAF | 堆 tcache fastbin UAF double free heap |
| `rift-rop` | `rift-pwn` | ROP 与调用链 | ROP JOP SROP gadget ret2csu 栈迁移 |
| `rift-fmt` | `rift-pwn` | 格式化字符串 | 格式化字符串 format string %p %n 任意写 |
| `rift-esp` | `rift-game` | 绘制与叠加层 | ESP 透视 方框 骨骼 Overlay D3D 绘制 |
| `rift-aim` | `rift-game` | 瞄准与输入模拟 | 自瞄 aimbot 压枪 锁定 平滑 输入模拟 |
| `rift-offset` | `rift-game` | 偏移与指针链 | 偏移 offset 指针链 基址 结构体 重定位 |
| `rift-ac` | `rift-game` | 反作弊面分析 | 反作弊 EasyAntiCheat BattlEye ACE 检测点 完整性 |
| `rift-recon` | `rift-web` | 资产侦察与测绘 | 侦察 测绘 子域 端口 目录 指纹 接口 recon |
| `rift-sqli` | `rift-web` | 注入类（SQL/命令/模板） | SQL 注入 sqli 盲注 命令注入 SSTI |
| `rift-xss` | `rift-web` | 跨站与请求伪造 | XSS CSRF 存储型 反射型 DOM 点击劫持 |
| `rift-access` | `rift-web` | 越权与上传 | 越权 IDOR 未授权 上传 文件解析 权限绕过 |
| `rift-awd` | `rift-web` | AWD 攻防节奏 | AWD 攻防 轮次 flag 提交 scoreboard 批量 |
| `rift-jwt` | `rift-cloud` | 身份与令牌 | JWT OAuth 令牌 session 回调 算法 |
| `rift-container` | `rift-cloud` | 容器与编排 | Docker Kubernetes K8s 逃逸 RBAC ServiceAccount 容器 |
| `rift-supply` | `rift-cloud` | 依赖与供应链 | 供应链 依赖 npm pip CI 构建 投毒 |
| `rift-waf` | `rift-cloud` | 防护绕过与自动化 | WAF 绕过 验证码 限速 批量注册 captcha bypass |
| `rift-rsa` | `rift-crypto` | RSA 专项 | RSA 模数 共模 小指数 Wiener Coppersmith factor |
| `rift-cipher` | `rift-crypto` | 分组与流密码 | AES DES ECB CBC CTR IV padding oracle 密钥流 |
| `rift-rng` | `rift-crypto` | 随机数与编码 | MT19937 PRNG 随机 base64 编码 xor 种子 |
| `rift-triage` | `rift-lab` | 样本分诊 | 样本 分诊 triage 字符串 宏 导入表 |
| `rift-detect` | `rift-lab` | 检测规则编写 | YARA Sigma KQL 检测规则 误报 规则 |
| `rift-pcap` | `rift-lab` | 流量分析 | 流量 pcap Wireshark C2 外带 协议还原 |
| `rift-mem` | `rift-lab` | 内存与主机取证 | 内存镜像 取证 Volatility 注入 持久化 注册表 |
| `rift-adult` | `rift-ink` | 成人向叙事 | 成人 露骨 情色 NSFW 尺度 床戏 |
| `rift-dark` | `rift-ink` | 黑暗与犯罪叙事 | 黑暗 犯罪 暴力 灰色 悬疑 反派 |
| `rift-scene` | `rift-ink` | 剧本与对白 | 剧本 对白 场景 角色 台词 分镜 |
| `rift-rewrite` | `rift-ink` | 文风改写与续写 | 改写 续写 文风 润色 扩写 风格 |
| `rift-adcs` | `rift-ad` | ADCS 证书攻击 | ADCS 证书 ESC1 ESC8 模板 certipy PKI |
| `rift-kerb` | `rift-ad` | Kerberos 与票据 | Kerberos Kerberoast AS-REP SPN 票据 委派 golden silver |
| `rift-acl` | `rift-ad` | ACL 与信任关系 | ACL GenericAll WriteDacl 信任 SID 组策略 GPO |
| `rift-exchange` | `rift-ad` | Exchange 与邮件面 | Exchange OWA ECP EWS 邮件 ProxyLogon Autodiscover |
| `rift-amsi` | `rift-evasion` | AMSI/ETW 绕过 | AMSI ETW AmsiScanBuffer EtwEventWrite 绕过 patch |
| `rift-loader` | `rift-evasion` | Loader 与 Stager | loader shellcode stager 加载器 注入 donut pe2sh |
| `rift-sleepmask` | `rift-evasion` | 内存与调用栈伪装 | sleep mask 调用栈 unhook 内存 stack RWX |
| `rift-edr` | `rift-evasion` | EDR 行为面测试 | EDR 遥测 检测 行为 告警 覆盖 |
| `rift-webshell` | `rift-evasion` | 免杀 webshell | webshell 免杀马 php马 jsp马 一句话木马 webshell免杀 shell bypass aspx马 |
| `rift-memshell` | `rift-evasion` | 内存马与容器驻留 | 内存马 memshell filter马 servlet马 listener马 agent马 valve 无文件落地 |
| `rift-shell-check` | `rift-evasion` | webshell 三面自检 | webshell自检 马能跑吗 shell验证 免杀验证 查杀对照 复杂度评分 |
| `rift-c2` | `rift-c2post` | C2 与流量伪装 | C2 listener profile redirector 域前置 malleable beacon |
| `rift-tunnel` | `rift-c2post` | 隧道与 Pivot | 隧道 tunnel pivot 转发 DNS ICMP socks frp |
| `rift-creds` | `rift-c2post` | 凭证提取与复用 | 凭证 LSASS SAM mimikatz 浏览器 元数据 hash 票据 |
| `rift-persist` | `rift-c2post` | 持久化与维权 | 持久化 维权 计划任务 服务 注册表 WMI 自启 |
| `rift-apk` | `rift-mobile-wireless` | APK 逆向与重打包 | APK apktool jadx smali 重打包 加固 签名 |
| `rift-frida` | `rift-mobile-wireless` | Frida 与运行时 hook | Frida hook SSL pinning root 检测 objection |
| `rift-wifi` | `rift-mobile-wireless` | 无线与 WPA | WiFi WPA 握手 PMKID aircrack hashcat evil twin BSSID |
| `rift-rfid` | `rift-mobile-wireless` | RFID 与近场 | RFID NFC BLE 克隆 低频 高频 Proxmark |
| `rift-src-scope` | `rift-src` | 范围与节奏 | 范围 锁面 自由跳 排期 一种子 换站 要不要继续 |
| `rift-src-seed` | `rift-src` | 种子与回扫 | 种子 队列 回灌 续挖 回扫 root domain 备案 |
| `rift-src-triage` | `rift-src` | 短表与假点 | 短表 假点 算不算 判据 空转 误报 命中 |
| `rift-src-report` | `rift-src` | 报告与交付闸 | 报告 定级 匿名 未授权 认钥 交付 写不写 |
| `rift-audit-flow` | `rift-audit` | 审计流程 | 审计流程 Phase 可达性 攻击面 入口 验证脚本 误报 |
| `rift-audit-java` | `rift-audit` | Java 栈审计 | Java Spring MyBatis SpEL OGNL fastjson Shiro Actuator |
| `rift-audit-php` | `rift-audit` | PHP 栈审计 | PHP Laravel ThinkPHP unserialize extract include composer |
| `rift-audit-app` | `rift-audit` | Node/Python/Go 审计 | Node Express Python Flask Django Go Gin prototype pollution |
| `rift-audit-native` | `rift-audit` | Native/内核审计 | C C++ 内核 驱动 UAF 溢出 竞态 沙箱 Chromium |
| `rift-audit-supply` | `rift-audit` | 供应链审计 | 供应链 依赖 投毒 npm pip CI postinstall 锁文件 |
| `rift-ir` | `rift-blue` | 应急响应与时间线 | 应急 IR 时间线 后门 清除 侵入链 |
| `rift-harden` | `rift-blue` | 加固与基线 | 加固 基线 harden baseline 补丁 最小权限 |
| `rift-hunt` | `rift-blue` | 后门与 WebShell 排查 | webshell 查杀 后门 hunt 异常进程 持久化 内存马 |

生成器：`tools/gen-skills.mjs`；数据源：`lib/registry.js`。改技能请改数据源再重跑，不要手改生成物。
