---
name: rift-frida
description: Frida 与运行时 hook：Java/Native hook、SSL unpinning、root/模拟器检测绕过。触发词 Frida/hook/SSL/pinning/root。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-mobile-wireless]
---

# rift-frida · Frida 与运行时 hook

Java/Native hook、SSL unpinning、root/模拟器检测绕过。

**父技能**：`rift-mobile-wireless`　｜　**关键词**：Frida、hook、SSL、pinning、root、检测、objection

## 三拍

1. **起手** —— 先定 hook 层：Java 方法、Native 导出、libc 调用、JNI 注册。
2. **展开** —— 给最小 hook（打印参数/改返回值），验证后再扩到绕过类。
3. **收口** —— 交可复跑脚本 + 命中日志 + 目标版本 + 失效条件。

## 口径

- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。
- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `APP_PKG` | 包名 |
| `FRIDA_SCRIPT` | Frida 脚本路径 |
| `CLASS` | 类名 |
| `METHOD` | 方法名 |
| `HOST` | 主机名或 IP |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
