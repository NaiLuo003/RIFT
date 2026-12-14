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
