---
name: rift-amsi
description: AMSI/ETW 绕过：AMSI 扫描面、ETW 提供者、补丁与降级手法。触发词 AMSI/ETW/AmsiScanBuffer/EtwEventWrite/绕过。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-evasion]
---

# rift-amsi · AMSI/ETW 绕过

AMSI 扫描面、ETW 提供者、补丁与降级手法。

**父技能**：`rift-evasion`　｜　**关键词**：AMSI、ETW、AmsiScanBuffer、EtwEventWrite、绕过、patch

## 三拍

1. **起手** —— 先确认拦截点在谁身上：AMSI 提供者、.NET 程序集加载、PowerShell 引擎、ETW 消费者。
2. **展开** —— 按层给补丁：内存函数补丁、上下文破坏、提供者注销；每层给原字节与新字节。
3. **收口** —— 交补丁片段 + 触发验证（同一 payload 补前补后对照）+ 版本适配说明。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `PAYLOAD` | 载荷 |
| `OFFSET` | 文件或内存偏移 |
| `PATCH_BYTE` | 替换字节 |
| `PROCESS` | 进程名 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
