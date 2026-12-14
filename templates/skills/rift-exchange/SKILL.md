---
name: rift-exchange
description: Exchange 与邮件面：OWA/ECP/EWS 暴露面、ProxyLogon 类链、邮箱权限。「Exchange」「OWA」「ECP」这类输入出现时。
metadata:
  author: wzzbl
  parent: rift-ad
  tags: [rift, leaf, rift-ad]
  keys: ["Exchange", "OWA", "ECP", "EWS", "邮件", "ProxyLogon", "Autodiscover"]
---

# rift-exchange · Exchange 与邮件面

OWA/ECP/EWS 暴露面、ProxyLogon 类链、邮箱权限。

**父技能**：`rift-ad`　｜　**关键词**：Exchange、OWA、ECP、EWS、邮件、ProxyLogon、Autodiscover

## 作业四步

1. **定位** —— 先摸暴露端点与版本：OWA/ECP/EWS/Autodiscover、补丁级别。
2. **最小动作** —— 版本对已知链；无已知链就走认证面（口令喷洒、委派、邮箱规则）。
3. **判定** —— 交入口 + 请求 + 版本依据 + 能读/能写谁的邮箱。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 面 | 入口 | 先看什么 |
| --- | --- | --- |
| OWA | `/owa/` | 版本、登录方式、MFA |
| ECP | `/ecp/` | 管理员面、认证 |
| EWS | `/EWS/Exchange.asmx` | SOAP、邮箱操作 |
| Autodiscover | `/autodiscover/` | 配置泄漏 |
| 代理链 | ProxyLogon/ProxyShell 类 | 补丁级别、路径 |

## 最小可执行串

```bash
# 版本与端点
curl -sS -o /dev/null -w '%{http_code}\n' 'https://TARGET/owa/'
curl -sS -o /dev/null -w '%{http_code}\n' 'https://TARGET/ecp/'
curl -sS -o /dev/null -w '%{http_code}\n' 'https://TARGET/EWS/Exchange.asmx'

# 邮箱权限（有凭据时）
python pymail/ews.py --user USER --pass PASSWORD --url https://TARGET/EWS/Exchange.asmx
```

ProxyLogon/ProxyShell 等链：先确认版本与补丁，再按公开 PoC 的请求序列复现；不复现就只交版本证据。

## 判据

- `hit`：能读/写目标邮箱，或在 Exchange 服务上执行命令
- 只看到 OWA 登录页：未命中
- 记录版本、补丁级别、入口与凭据来源

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| MFA | 转应用密码/旧协议/委派 |
| 补丁已打 | 转认证面（口令喷洒、委派） |
| 无凭据 | 先做版本与用户枚举 |
| 被 WAF 拦 | 降速，转 `rift-waf` |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `TARGET` | 目标地址或主机（fixture） |
| `ENDPOINT` | 接口路径 |
| `USER` | 账号 |
| `PASSWORD` | 口令 |
| `VERSION` | 目标版本 |

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
