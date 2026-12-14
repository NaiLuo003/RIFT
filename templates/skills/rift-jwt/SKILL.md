---
name: rift-jwt
description: 身份与令牌：JWT 算法/密钥/声明缺陷、OAuth 回调、会话固定。请求里带 JWT / 会话令牌，或存在 OAuth 回调链时。不用：Kerberos 票据、口令爆破。
metadata:
  author: wzzbl
  parent: rift-cloud
  tags: [rift, leaf, rift-cloud]
  keys: ["JWT", "OAuth", "令牌", "session", "回调"]
---

# rift-jwt · 身份与令牌

JWT 算法/密钥/声明缺陷、OAuth 回调、会话固定。

**父技能**：`rift-cloud`　｜　**关键词**：JWT、OAuth、令牌、session、回调

## 作业四步

1. **定位** —— 先解令牌：头、载荷、签名算法，看服务端到底验了什么。
2. **最小动作** —— 按缺陷类型分头走：none/弱密钥/声明信任/回调劫持，各给一条最小请求。
3. **判定** —— 交伪造令牌或回调 URL 的完整构造 + 验证响应差异。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 现象 | 走哪条 | 期望观察 |
| --- | --- | --- |
| 头里 `alg` 可改 | `none` / 算法混淆 | 服务端接受了无签名或换算法令牌 |
| 有公钥 / JWKS 端点 | RS256→HS256 混淆 | 用公钥当 HMAC 密钥可通过验签 |
| `kid` 可控 | 路径穿越 / 注入 | 读到已知文件或 SQL 报错 |
| 有 `jwk` / `jku` 头 | 指向自建 JWKS | 服务端拉取并采信 |
| 密钥弱（HS256） | 字典离线爆破 | 命中原密钥 |
| 声明校验缺失 | 改 `role`/`sub`/`exp` | 权限变化或过期令牌仍有效 |
| 有 OAuth 回调 | `redirect_uri` 绕过 | code/token 落到外部域 |

## 最小可执行串

```bash
# 解码（只看不验）
python - <<'PY'
import base64,json,sys
t=sys.argv[1] if len(sys.argv)>1 else "TOKEN"
h,p,s=t.split('.')
d=lambda x: json.loads(base64.urlsafe_b64decode(x+'='*(-len(x)%4)))
print(json.dumps(d(h),indent=2)); print(json.dumps(d(p),indent=2))
PY

# alg=none
python - <<'PY'
import base64,json
b=lambda o: base64.urlsafe_b64encode(json.dumps(o,separators=(',',':')).encode()).rstrip(b'=').decode()
h=b({"alg":"none","typ":"JWT"}); p=b({"sub":"admin","role":"admin","exp":4102444800})
print(f"{h}.{p}.")
PY
```

## 判据

- `hit`：改过的令牌请求返回 200 且带高权数据；原始令牌对同一接口返回 403/401
- 假点：服务端只返回自己的资料（说明 `sub` 被会话覆盖），或令牌被网关签名校验拦下
- `none` 算法被拒但报错信息不同 → 记录网关/应用两层的判定差异
- 爆破：字典命中后必须用命中密钥重新签名并请求成功才算真

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 所有篡改都 401 | 检查是否有独立会话绑定（IP/UA/JTI），先复现正常请求 |
| 签名密钥轮换 | 用 JWKS 的 `kid` 对齐，别拿旧密钥 |
| 只有内网可访问 | 记录为内部面，转 `rift-recon` 找可达前置 |
| 回调被白名单拦 | 试路径拼接、子域、开放重定向链（见 `oauth.md`） |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `API_ENDPOINT` | 由工单给定 |
| `TOKEN` | 身份令牌 |
| `SECRET` | 密钥 |
| `REDIRECT_URI` | 回调地址 |

## 引用

正文只留决策与判据；细节按需 Read，不进常驻上下文。

- `references/claims.md`
- `references/oauth.md`

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
