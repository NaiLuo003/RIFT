# 定位校验点

## 静态路径

1. 字符串：`trial` `expire` `license` `activate` `serial` `invalid` `expired` `未激活`
2. 导入表：时间函数（`GetSystemTime` / `time`）、注册表（`RegOpenKey`）、网络（`WinHttp` / `curl`）、哈希（`CryptHash`）
3. 节区：`.text` 里的比较常量（`30` 天、`86400` 秒）
4. 交叉引用：字符串 → 引用函数 → 上游调用者

```bash
r2 -A SAMPLE
> iz~trial
> axt @ 0x...        # 谁引用这个字符串
> pdf @ 0x...        # 反汇编该函数
> afl~check          # 按名字找校验函数
```

## 动态路径

| 平台 | 断点 | 观察 |
| --- | --- | --- |
| Windows | `bp CreateFileW`、`bp RegQueryValueExW`、`bp GetSystemTime` | 授权文件/注册表/时间比较 |
| Windows | `bp WinHttpSendRequest` | 在线校验请求与响应 |
| Linux | `bp open`、`bp time`、`bp strcmp` | 授权文件与时间 |
| Android | Frida hook `checkLicense` / SharedPreferences | 本地缓存标志 |

判定分支形态：

```asm
call check_license
test eax, eax
jz  loc_trial_mode      ; 0 = 未授权
```

改 `jz` → `jmp`，或把 `test` 后的结果置 1（`mov eax, 1; ret`）。

## 常见校验形态

| 形态 | 特征 | 改法 |
| --- | --- | --- |
| 布尔返回值 | `test eax,eax` + 条件跳转 | 反转跳转 / 置位返回 |
| 天数比较 | `sub` 后与常量比较 | 改常量或跳过比较 |
| 哈希比对 | 内置哈希表 + 循环 | 替换表项或跳过循环 |
| 签名验证 | RSA/ECDSA 验签调用 | 跳过验签返回真 |
| 在线校验 | HTTP + JSON 字段 | mock 响应或改本地解析 |

## 判定

定位成功的标准不是"看起来像"，而是改动一处后行为按预期变化，且只变化该处。
