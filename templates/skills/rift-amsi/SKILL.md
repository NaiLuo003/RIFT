---
name: rift-amsi
description: AMSI/ETW 绕过：AMSI 扫描面、ETW 提供者、补丁与降级手法。「AMSI」「ETW」「AmsiScanBuffer」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-evasion
  tags: [rift, leaf, rift-evasion]
  keys: ["AMSI", "ETW", "AmsiScanBuffer", "EtwEventWrite", "绕过", "patch"]
---

# rift-amsi · AMSI/ETW 绕过

AMSI 扫描面、ETW 提供者、补丁与降级手法。

**父技能**：`rift-evasion`　｜　**关键词**：AMSI、ETW、AmsiScanBuffer、EtwEventWrite、绕过、patch

## 作业四步

1. **定位** —— 先确认拦截点在谁身上：AMSI 提供者、.NET 程序集加载、PowerShell 引擎、ETW 消费者。
2. **最小动作** —— 按层给补丁：内存函数补丁、上下文破坏、提供者注销；每层给原字节与新字节。
3. **判定** —— 交补丁片段 + 触发验证（同一 payload 补前补后对照）+ 版本适配说明。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 检测面 | 组件 | 绕过方向 |
| --- | --- | --- |
| 脚本内容 | AMSI（`AmsiScanBuffer`） | 降级/补丁/换执行面 |
| 事件遥测 | ETW（`.NET`/PowerShell provider） | 关 provider/换宿主 |
| PowerShell | 日志、约束语言模式 | 换解释器/编码/反射 |
| 内存 | 扫描器 | 加密/分段/延迟 |

## 最小可执行串（仅授权环境）

```powershell
# 观察：确认 AMSI 是否存在
[Reflection.Assembly]::LoadWithPartialName('System.Management.Automation')
$ExecutionContext.SessionState.LanguageMode
```

```text
1. 先证明检测存在：用朴素样本触发一次，记录告警/日志
2. 选一层改：内容、执行面、内存属性
3. 同一载荷复测，记录是否仍命中
```

## 判据

- `hit`：改后同一行为不被拦，且功能仍达成
- 必须附正样本对照（改前命中）
- 只改混淆、不做对照：`unverified`

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 改后被拦 | 换层（内容→执行面→内存） |
| 日志仍记录 | 记录残留遥测，转 `rift-edr` |
| 宿主受限 | 换宿主（mshta/wmic/自定义宿主） |
| 版本更新 | 重新定位 AMSI/ETW 版本差异 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `PAYLOAD` | 载荷 |
| `OFFSET` | 文件或内存偏移 |
| `PATCH_BYTE` | 替换字节 |
| `PROCESS` | 进程名 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
