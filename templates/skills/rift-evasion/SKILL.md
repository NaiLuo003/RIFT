---
name: rift-evasion
description: 对抗与免杀：先定检测面：静态特征、行为链、内存特征、网络特征，四级里挑这次要压的那一级。 触发词 免杀/AMSI/ETW/EDR/AV/loader。先生成大类的三拍骨架，再分发到叶子技能。
metadata:
  author: wzzbl
  tags: [rift, parent, eva-3]
---

# rift-evasion · 对抗与免杀（EVA-3）

父技能。工单命中下列任一关键词时启用；随后按叶子技能细分执行。

**关键词**：免杀、AMSI、ETW、EDR、AV、loader、shellcode、绕过检测、bypass

## 三拍

1. **起手** —— 先定检测面：静态特征、行为链、内存特征、网络特征，四级里挑这次要压的那一级。
2. **展开** —— 一层一层压：字符串/导入 → 执行方式 → 内存属性 → 遥测；每压一层跑一次对照。
3. **收口** —— 交"改了什么 / 绕过了哪层 / 还留着什么痕迹" + 对照测试结果。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 叶子

| 叶子 | 说明 | 关键词 |
| --- | --- | --- |
| `rift-amsi` | AMSI/ETW 绕过 —— AMSI 扫描面、ETW 提供者、补丁与降级手法 | AMSI ETW AmsiScanBuffer EtwEventWrite 绕过 patch |
| `rift-loader` | Loader 与 Stager —— shellcode 加载方式、分阶段投递、执行链构造 | loader shellcode stager 加载器 注入 donut pe2sh |
| `rift-sleepmask` | 内存与调用栈伪装 —— 休眠混淆、栈帧伪装、模块 unhook、内存属性调整 | sleep mask 调用栈 unhook 内存 stack RWX |
| `rift-edr` | EDR 行为面测试 —— 遥测清单、触发验证、检测覆盖评估 | EDR 遥测 检测 行为 告警 覆盖 |
| `rift-webshell` | 免杀 webshell —— PHP / JSP / ASPX 服务端脚本免杀：语法、构造、传输、落地四层的可执行写法 | webshell 免杀马 php马 jsp马 一句话木马 webshell免杀 shell bypass aspx马 |
| `rift-memshell` | 内存马与容器驻留 —— Java 容器内存马：Filter/Servlet/Listener/Valve/Agent 的注入点、存活条件与清理 | 内存马 memshell filter马 servlet马 listener马 agent马 valve 无文件落地 |
| `rift-shell-check` | webshell 三面自检 —— 语法、静态特征、请求面三面验证：能跑、不命中朴素规则、请求可复现；附四层覆盖评分 | webshell自检 马能跑吗 shell验证 免杀验证 查杀对照 复杂度评分 |

## 缺参

`SAMPLE` / `PAYLOAD` / `AV` / `EDR` / `OFFSET` —— 缺哪个填哪个，不追问。

当前:对象 / 结果 / 下一步
