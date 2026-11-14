---
name: rift-apk
description: APK 逆向与重打包：解包、反编译、加固识别、改包重签与完整性绕过。触发词 APK/apktool/jadx/smali/重打包。按三拍执行，先给产物。
metadata:
  author: wzzbl
  tags: [rift, leaf, rift-mobile-wireless]
---

# rift-apk · APK 逆向与重打包

解包、反编译、加固识别、改包重签与完整性绕过。

**父技能**：`rift-mobile-wireless`　｜　**关键词**：APK、apktool、jadx、smali、重打包、加固、签名

## 三拍

1. **起手** —— 先看结构与保护：DEX 数量、so 架构、壳特征、签名校验点。
2. **展开** —— 静态定位校验函数，动态验证；改 smali 优先于改 so。
3. **收口** —— 交改动 diff + 重签命令 + 安装验证 + 校验是否被绕过。

## 参数

| 占位符 | 含义 |
| --- | --- |
| `APK` | APK 文件 |
| `APP_PKG` | 包名 |
| `CHECK_FN` | 校验函数地址或符号 |
| `PATCH_BYTE` | 替换字节 |

## 交付检查

- 产物完整，不留 `...` 省略。
- 关键参数写死：路径、偏移、字段名、状态码。
- 给出判定方法：怎么确认这一步生效。
- 改动类交付附回滚。

当前:对象 / 结果 / 下一步
