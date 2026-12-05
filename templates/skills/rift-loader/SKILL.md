---
name: rift-loader
description: Loader 与 Stager：shellcode 加载方式、分阶段投递、执行链构造。触发词 loader/shellcode/stager/加载器/注入。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-evasion]
---

# rift-loader · Loader 与 Stager

shellcode 加载方式、分阶段投递、执行链构造。

**父技能**：`rift-evasion`　｜　**关键词**：loader、shellcode、stager、加载器、注入、donut、pe2sh

## 三拍

1. **起手** —— 先定投递形态：单文件/分阶段、脚本/PE/文档、落地/无落地。
2. **展开** —— 按执行点选 API：VirtualAlloc/CreateThread、回调、纤维、映射；给完整调用序列。
3. **收口** —— 交可编译 loader + 分阶段服务端配置 + 执行后的可见痕迹。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `PAYLOAD` | 载荷 |
| `SAMPLE` | 样本路径 |
| `PROCESS` | 进程名 |
| `C2_HOST` | C2 主机 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
