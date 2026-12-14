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
