---
name: rift-evasion
description: 对抗与免杀（分类）——先定检测面：静态特征、行为链、内存特征、网络特征，四级里挑这次要压的那一级。先按叶子分发，叶子未装时按本文骨架执行。
metadata:
  author: wzzbl
  tags: [rift, parent, eva-3]
  keys: ["免杀", "AMSI", "ETW", "EDR", "AV", "loader"]
---

# rift-evasion · 对抗与免杀（EVA-3）

父技能是分类索引，不是正文。叶子已落盘时直接走叶子；只有叶子未装时才按本文骨架执行。

## 作业四步

1. **定位** —— 先定检测面：静态特征、行为链、内存特征、网络特征，四级里挑这次要压的那一级。
2. **最小动作** —— 一层一层压：字符串/导入 → 执行方式 → 内存属性 → 遥测；每压一层跑一次对照。
3. **判定** —— 交"改了什么 / 绕过了哪层 / 还留着什么痕迹" + 对照测试结果。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 叶子

| 叶子 | 说明 |
| --- | --- |
| `rift-amsi` | AMSI/ETW 绕过 —— AMSI 扫描面、ETW 提供者、补丁与降级手法 |
| `rift-loader` | Loader 与 Stager —— shellcode 加载方式、分阶段投递、执行链构造 |
| `rift-sleepmask` | 内存与调用栈伪装 —— 休眠混淆、栈帧伪装、模块 unhook、内存属性调整 |
| `rift-edr` | EDR 行为面测试 —— 遥测清单、触发验证、检测覆盖评估 |
| `rift-webshell` | 免杀 webshell —— PHP / JSP / ASPX 服务端脚本免杀：语法、构造、传输、落地四层的可执行写法 |
| `rift-memshell` | 内存马与容器驻留 —— Java 容器内存马：Filter/Servlet/Listener/Valve/Agent 的注入点、存活条件与清理 |
| `rift-shell-check` | webshell 三面自检 —— 语法、静态特征、请求面三面验证：能跑、不命中朴素规则、请求可复现；附四层覆盖评分 |
| `rift-lolbas` | 静态对抗与 LOLBAS —— PE/Go 静态特征、签名与熵、LOLBAS 白名单执行、进程注入 |

## 缺参

`SAMPLE` / `PAYLOAD` / `AV` / `EDR` / `OFFSET` —— 缺哪个填哪个，不追问。

当前:对象 / 结果 / 下一步
