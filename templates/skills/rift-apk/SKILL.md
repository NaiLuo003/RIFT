---
name: rift-apk
description: APK 逆向与重打包：解包、反编译、加固识别、改包重签与完整性绕过。「APK」「apktool」「jadx」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-mobile-wireless
  tags: [rift, leaf, rift-mobile-wireless]
  keys: ["APK", "apktool", "jadx", "smali", "重打包", "加固", "签名"]
---

# rift-apk · APK 逆向与重打包

解包、反编译、加固识别、改包重签与完整性绕过。

**父技能**：`rift-mobile-wireless`　｜　**关键词**：APK、apktool、jadx、smali、重打包、加固、签名

## 作业四步

1. **定位** —— 先看结构与保护：DEX 数量、so 架构、壳特征、签名校验点。
2. **最小动作** —— 静态定位校验函数，动态验证；改 smali 优先于改 so。
3. **判定** —— 交改动 diff + 重签命令 + 安装验证 + 校验是否被绕过。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 目标 | 工具 | 看什么 |
| --- | --- | --- |
| 解包 | apktool | Manifest、资源、smali |
| 反编译 | jadx | Java 逻辑、密钥、URL |
| 加固识别 | 查壳工具/特征 | 360/腾讯/梆梆/爱加密 |
| 改包 | smali 修改 | 校验、签名、完整性 |
| 重签 | apksigner | v1/v2/v3 签名 |

## 最小可执行串

```bash
apktool d app.apk -o out
jadx -d out_jadx app.apk
grep -rInE 'https?://|api_key|secret' out_jadx | head
apktool b out -o patched.apk
apksigner sign --ks KEYSTORE --out signed.apk patched.apk
```

## 判据

- `hit`：改包后可安装运行，目标限制解除或接口可调
- 记录：加固类型、修改点、签名方案、完整性校验是否通过
- 只解包成功不算

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 加固/壳 | 脱壳或动态 dump |
| 重签后闪退 | 检查签名校验/完整性 |
| 修改点难找 | 用 jadx 交叉引用 + Frida hook |
| 分包/动态加载 | 分析 split APK 与 dex 加载 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `APK` | APK 文件 |
| `APP_PKG` | 包名 |
| `CHECK_FN` | 校验函数地址或符号 |
| `PATCH_BYTE` | 替换字节 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
