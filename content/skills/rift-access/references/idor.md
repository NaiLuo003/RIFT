# IDOR 与越权

## 对象 ID 形态

| 形态 | 用法 |
| --- | --- |
| 自增整数 | 相邻值 ±1、批量遍历 |
| UUID | 已泄漏的 UUID 从响应/JS/日志里取，不猜 |
| 哈希 | 先确认是否可预测（`md5(id)`、`base64(id)`） |
| 复合键 | `userId+orderId`、租户 ID + 业务 ID |
| 路径参数 | `/user/1/profile`、`/files/1/download` |

## 检查清单

1. 同接口换身份：A 的令牌读 B 的对象
2. 换方法：`GET` 有校验、`POST`/`PUT`/`DELETE` 没有
3. 换参数位置：query vs body vs header，后端只校验其中一处
4. 批量接口：`/api/users?ids=1,2,3` 是否按身份过滤
5. 导出/打印/分享：`/export?uid=` 常漏校验
6. 二级资源：附件、消息、日志、评论的 parent ID

```bash
# 双身份对照
curl -sS -H "Authorization: Bearer $A" "https://TARGET/api/orders/1001" -o out/a.json -w '%{http_code}\n'
curl -sS -H "Authorization: Bearer $B" "https://TARGET/api/orders/1001" -o out/b.json -w '%{http_code}\n'
diff <(jq -S . out/a.json) <(jq -S . out/b.json)
```

## 判定

- 200 + 他人业务字段 = 命中；200 + `{}` / 脱敏 = 假点
- 403/404 无法区分"不存在"与"无权限"时，用时间差或错误文案做存在性判定
- 横向（同权不同人）与纵向（低权调高权）分开记，危害分级不同

## 参数越权

```http
POST /api/user/update
{"name":"x","role":"admin","balance":999}
```

后端接受了不该接受的字段即为批量赋值漏洞；判定看再次查询时字段是否被改。
