---
name: rift-unpack
description: 脱壳与解混淆：UPX/Themida/VMProtect 类壳的识别、内存 dump、OEP 还原。触发词 脱壳/加壳/UPX/Themida/VMProtect。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-rev]
---

# rift-unpack · 脱壳与解混淆

UPX/Themida/VMProtect 类壳的识别、内存 dump、OEP 还原。

**父技能**：`rift-rev`　｜　**关键词**：脱壳、加壳、UPX、Themida、VMProtect、dump、OEP、unpack

## 三拍

1. **起手** —— 先判壳型：节名、节熵、导入表规模、入口段特征。
2. **展开** —— 跑起来再 dump：断在 OEP 或区段解密完成后，抓内存镜像、修 IAT、重建节表。
3. **收口** —— 交 dump 脚本/命令序列 + 修复后能否被 IDA 正常识别的判定。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `SAMPLE` | 样本路径 |
| `OEP` | 原始入口点 |
| `DUMP_TOOL` | dump 工具 |
| `IAT_FIX` | IAT 修复方式 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
