---
name: rift-creds
description: 凭证提取与复用：LSASS/SAM/浏览器/云元数据凭证获取与横向复用。「凭证」「LSASS」「SAM」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-c2post
  tags: [rift, leaf, rift-c2post]
  keys: ["凭证", "LSASS", "SAM", "mimikatz", "浏览器", "元数据", "hash", "票据"]
---

# rift-creds · 凭证提取与复用

LSASS/SAM/浏览器/云元数据凭证获取与横向复用。

**父技能**：`rift-c2post`　｜　**关键词**：凭证、LSASS、SAM、mimikatz、浏览器、元数据、hash、票据

## 作业四步

1. **定位** —— 先定凭证源：内存、注册表、文件、浏览器库、云 IMDS、CI 变量。
2. **最小动作** —— 每个源给一种最小提取方式与一个验证方式（能否登录/能否调用）。
3. **判定** —— 交凭证清单（类型/用途/有效期）+ 已验证的复用方式 + 轮换建议。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 来源 | 位置 | 前提 |
| --- | --- | --- |
| LSASS | 进程内存 | 管理员/调试权限 |
| SAM/SECURITY | 注册表 hive | SYSTEM |
| 浏览器 | profile 目录 | 用户上下文 |
| 云元数据 | 169.254/100.100 | 实例内/SRF |
| 配置文件 | 应用目录/.env | 读权限 |
| 票据 | 内存/文件 | 用户上下文 |

## 最小可执行串

```bash
# Windows（授权环境）
impacket-secretsdump -sam SAM -system SYSTEM -security SECURITY LOCAL
# Linux
cat /etc/shadow 2>/dev/null; grep -rIl 'password' /app 2>/dev/null | head
# 云
curl -sS -H 'Metadata: true' 'http://169.254.169.254/metadata/identity/oauth2/token?...'
```

## 判据

- `hit`：拿到可用凭证（登录成功/令牌有效）
- 只导出哈希但登录失败：`unverified`
- 记录：来源、格式、可用范围、是否需二次利用

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| LSASS 被保护 | 转注册表/配置/浏览器 |
| 哈希不可传递 | 破解或转票据 |
| 云凭据过期 | 刷新或换实例 |
| 全是加密配置 | 找解密密钥/环境变量 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `HOST` | 主机名或 IP |
| `USER` | 账号 |
| `HASH` | 哈希（NTLM/NetNTLM） |
| `TOKEN` | 身份令牌 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
