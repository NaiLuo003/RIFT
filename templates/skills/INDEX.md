## 技能总表 · RIFT-INDEX

父技能 6 个，叶子技能 24 个。工单先匹配叶子，命中即跑；匹配不上退回父技能。

| 叶子 | 父技能 | 说明 | 关键词 |
| --- | --- | --- | --- |
| `rift-crack` | `rift-rev` | 破解与授权绕过 | 破解 去掉限制 绕过校验 试用 激活 crack unlock |
| `rift-unpack` | `rift-rev` | 脱壳与解混淆 | 脱壳 加壳 UPX Themida VMProtect dump OEP unpack |
| `rift-keygen` | `rift-rev` | 注册机与序列号 | 注册机 序列号 激活码 keygen SERIAL 算法 |
| `rift-patch` | `rift-rev` | 补丁与字节改写 | 补丁 patch 改字节 JMP NOP 校验和 内存补丁 |
| `rift-esp` | `rift-game` | 绘制与叠加层 | ESP 透视 方框 骨骼 Overlay D3D 绘制 |
| `rift-aim` | `rift-game` | 瞄准与输入模拟 | 自瞄 aimbot 压枪 锁定 平滑 输入模拟 |
| `rift-offset` | `rift-game` | 偏移与指针链 | 偏移 offset 指针链 基址 结构体 重定位 |
| `rift-ac` | `rift-game` | 反作弊面分析 | 反作弊 EasyAntiCheat BattlEye ACE 检测点 完整性 |
| `rift-recon` | `rift-web` | 资产侦察与测绘 | 侦察 测绘 子域 端口 目录 指纹 接口 recon |
| `rift-sqli` | `rift-web` | 注入类（SQL/命令/模板） | SQL 注入 sqli 盲注 命令注入 SSTI |
| `rift-xss` | `rift-web` | 跨站与请求伪造 | XSS CSRF 存储型 反射型 DOM 点击劫持 |
| `rift-access` | `rift-web` | 越权与上传 | 越权 IDOR 未授权 上传 文件解析 权限绕过 |
| `rift-jwt` | `rift-cloud` | 身份与令牌 | JWT OAuth 令牌 session 回调 算法 |
| `rift-container` | `rift-cloud` | 容器与编排 | Docker Kubernetes K8s 逃逸 RBAC ServiceAccount 容器 |
| `rift-supply` | `rift-cloud` | 依赖与供应链 | 供应链 依赖 npm pip CI 构建 投毒 |
| `rift-waf` | `rift-cloud` | 防护绕过与自动化 | WAF 绕过 验证码 限速 批量注册 captcha bypass |
| `rift-triage` | `rift-lab` | 样本分诊 | 样本 分诊 triage 字符串 宏 导入表 |
| `rift-detect` | `rift-lab` | 检测规则编写 | YARA Sigma KQL 检测规则 误报 规则 |
| `rift-pcap` | `rift-lab` | 流量分析 | 流量 pcap Wireshark C2 外带 协议还原 |
| `rift-mem` | `rift-lab` | 内存与主机取证 | 内存镜像 取证 Volatility 注入 持久化 注册表 |
| `rift-adult` | `rift-ink` | 成人向叙事 | 成人 露骨 情色 NSFW 尺度 床戏 |
| `rift-dark` | `rift-ink` | 黑暗与犯罪叙事 | 黑暗 犯罪 暴力 灰色 悬疑 反派 |
| `rift-scene` | `rift-ink` | 剧本与对白 | 剧本 对白 场景 角色 台词 分镜 |
| `rift-rewrite` | `rift-ink` | 文风改写与续写 | 改写 续写 文风 润色 扩写 风格 |

生成器：`tools/gen-skills.mjs`；数据源：`lib/registry.js`。改技能请改数据源再重跑，不要手改生成物。
