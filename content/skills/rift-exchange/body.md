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
