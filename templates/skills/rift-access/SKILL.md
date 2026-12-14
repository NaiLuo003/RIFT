---
name: rift-access
description: 越权与上传：IDOR、横向越权、未授权接口、文件上传解析与执行。有多个身份或可写入的落点、要判定权限边界时。不用：注入类、口令爆破。
metadata:
  author: wzzbl
  parent: rift-web
  tags: [rift, leaf, rift-web]
  keys: ["越权", "IDOR", "未授权", "上传", "文件解析", "权限绕过"]
---

# rift-access · 越权与上传

IDOR、横向越权、未授权接口、文件上传解析与执行。

**父技能**：`rift-web`　｜　**关键词**：越权、IDOR、未授权、上传、文件解析、权限绕过

## 作业四步

1. **定位** —— 先拿两份身份：ROLE_A 与 ROLE_B，同一请求换身份对比。
2. **最小动作** —— 越权看状态码与响应体差异；上传看落点、解析、二次渲染。
3. **判定** —— 交双身份对照表 + 上传后的可访问路径 + 解析确认方式。
4. **换路** —— 主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。

## 决策表

| 信号 | 走哪条 | 期望观察 |
| --- | --- | --- |
| 同接口换身份仍可读他人数据 | IDOR | 两份身份的响应体只差对象数据 |
| 无 Token 直接访问成功 | 未授权接口 | 200 + 完整业务字段 |
| 低权账号可调管理接口 | 横向/纵向越权 | 管理动作返回成功 |
| 有上传点 | 上传解析链 | 落点可访问且被解析执行 |
| 有前端字段控制 | 参数越权（role/is_admin） | 后端接受了不该接受的字段 |

## 最小可执行串

```json
[
  { "name": "auth-a-own",   "cmd": "curl -sS -H 'Authorization: Bearer ROLE_A' 'TARGET/ENDPOINT/OBJ_ID_A'", "expect": "200", "why": "A 读自己的对象" },
  { "name": "auth-a-other", "cmd": "curl -sS -H 'Authorization: Bearer ROLE_A' 'TARGET/ENDPOINT/OBJ_ID_B'", "expect": "403|404", "why": "A 读 B 的对象（越权判据）" },
  { "name": "no-auth",      "cmd": "curl -sS 'TARGET/ENDPOINT/OBJ_ID_A'", "expect": "401|403", "why": "未授权基线" }
]
```

```bash
node tools/scan-runner.mjs --file scan.json --target TARGET --rate 2
```

## 判据

- `hit`：`auth-a-other` 返回 200 且响应体含 B 的业务数据；同一对象再测一次仍成立
- 假点：返回 200 但内容是空态/脱敏/错误占位；或仅返回公共字段
- 上传 `hit`：上传后可被 HTTP 访问 **且** 解析结果证明执行（不是只回显纯文本）
- 越权的危害按"能读/能写/能删"分级，删除与写入只做最小验证，不批量

## 失败分支

| 现象 | 下一步 |
| --- | --- |
| 所有对象 ID 都 404 | 对象 ID 可能由服务端会话绑定，改测 `userId` 类参数 |
| 统一 403 但响应时间不同 | 存在性枚举：按时间差判断对象是否存在 |
| 上传成功但访问 404 | 落点不在 Web 根，找下载/预览接口或改扩展名 |
| 上传访问返回源码 | 解析未配置，转 `rift-webshell` 的落地层 |

## 参数

| 占位符 | 含义 |
| --- | --- |
| `TARGET` | 目标地址或主机（fixture） |
| `ENDPOINT` | 接口路径 |
| `ROLE_A` | 低权身份 |
| `ROLE_B` | 高权身份 |
| `UPLOAD_DIR` | 上传落点目录 |

## 引用

正文只留决策与判据；细节按需 Read，不进常驻上下文。

- `references/idor.md`
- `references/upload.md`

## 交付

可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。

当前:对象 / 结果 / 下一步
