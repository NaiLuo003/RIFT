---
name: rift-rev
description: 逆向与破解：先摸执行面：入口点、字符串、导入表、校验调用链。先跑起来再问它凭什么信你。 触发词 破解/脱壳/注册机/授权/补丁/反调试。先生成大类的三拍骨架，再分发到叶子技能。
metadata:
  author: wzzbl
  tags: [rift, parent, rev-3]
---

# rift-rev · 逆向与破解（REV-3）

父技能。工单命中下列任一关键词时启用；随后按叶子技能细分执行。

**关键词**：破解、脱壳、注册机、授权、补丁、反调试、逆向、二进制、crack、unpack、keygen、patch

## 三拍

1. **起手** —— 先摸执行面：入口点、字符串、导入表、校验调用链。先跑起来再问它凭什么信你。
2. **展开** —— 沿校验链反向：定位判定函数 → 断在分支 → 记下偏移与原字节 → 造 oracle / keygen / patcher 三选一。
3. **收口** —— 交补丁表（OFFSET / 原字节 / 新字节 / 校验和修复），或交可复跑脚本；签名与自校验一并处理。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 叶子

| 叶子 | 说明 | 关键词 |
| --- | --- | --- |
| `rift-crack` | 破解与授权绕过 —— 去掉试用/激活限制、绕过校验分支、还原授权判定逻辑 | 破解 去掉限制 绕过校验 试用 激活 crack unlock |
| `rift-unpack` | 脱壳与解混淆 —— UPX/Themida/VMProtect 类壳的识别、内存 dump、OEP 还原 | 脱壳 加壳 UPX Themida VMProtect dump OEP unpack |
| `rift-keygen` | 注册机与序列号 —— 从校验逻辑反推序列号/激活码生成算法 | 注册机 序列号 激活码 keygen SERIAL 算法 |
| `rift-patch` | 补丁与字节改写 —— 内存/文件补丁、跳转改写、校验和修复、可复现补丁脚本 | 补丁 patch 改字节 JMP NOP 校验和 内存补丁 |
| `rift-license` | 授权校验专项 —— 卡密/激活/trial/在线校验的定位、补丁表、keygen 骨架与回滚 | 卡密 激活码 注册码 去授权 免激活 试用 trial license 激活 |

## 缺参

`APP` / `OFFSET` / `PATCH_BYTE` / `SERIAL` / `CHECK_FN` —— 缺哪个填哪个，不追问。

当前:对象 / 结果 / 下一步
