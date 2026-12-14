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
