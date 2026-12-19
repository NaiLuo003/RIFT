# 覆盖台账（18 格 / 9 格 · 六状态 · 收工闸）

> 来源：src-ops v1.3.0 `rules/progress-ledger.md`。台账是工作状态，不是报告；不进 `reports/`、不打包。位置：`<TASK_ROOT>/work/ledger.json`。

## 1. 命令

```bash
node "<SRC_OPS>/tools/ledger.mjs" init     --dir "<TASK_ROOT>/work" --targets TARGET [--mode black|white]
node "<SRC_OPS>/tools/ledger.mjs" add-target --dir "<TASK_ROOT>/work" --target TARGET2
node "<SRC_OPS>/tools/ledger.mjs" set      --dir "<TASK_ROOT>/work" --target TARGET --type 注入 --state tested --note "有 total 无差分"
node "<SRC_OPS>/tools/ledger.mjs" set      --dir "<TASK_ROOT>/work" --target TARGET --type SSRF --state na --note "无 URL 回调参" --probe "抓包 40 条无 callback"
node "<SRC_OPS>/tools/ledger.mjs" confirm  --dir "<TASK_ROOT>/work" --target TARGET --type 越权-IDOR --id F-001 --title "..." --severity 高危 --url URL --short 目标简称 --note "一句话判据"
node "<SRC_OPS>/tools/ledger.mjs" barren   --dir "<TASK_ROOT>/work" --target TARGET --reason "纯静态壳：9 页无表单 / 无 API / 无 JS 取参"
node "<SRC_OPS>/tools/ledger.mjs" status   --dir "<TASK_ROOT>/work"
node "<SRC_OPS>/tools/ledger.mjs" next     --dir "<TASK_ROOT>/work" --n 5
node "<SRC_OPS>/tools/ledger.mjs" stop-check --dir "<TASK_ROOT>/work"
node "<SRC_OPS>/tools/ledger.mjs" gate     --dir "<TASK_ROOT>/work" [--min-tested 3]
node "<SRC_OPS>/tools/ledger.mjs" evidence --dir "<TASK_ROOT>/work" --id F-001 --type 越权-IDOR --url URL
```

- `confirm` 一次写回 `confirmed` + finding + `evidence/F-xxx/` 骨架 + `reports/F-xxx-<目标简称>-<漏洞标题>-<等级>.md` 骨架；骨架里的 `__FILL_ME__` 由 `gate` 拦住，填完才算过闸。
- 旧的两步等价：`set --state confirmed` + `evidence`。
- 没有 Node 时：按同样六状态手填 `work/ledger.md`，`gate` 改为人工按 §4 过一遍。

## 2. 黑盒 18 格（固定）

| # | 格子 | 可以 `na` 的条件（同时要 `--probe`） |
| --- | --- | --- |
| 1 | 未授权 | 关键读写都要会话，未登录例外已点过 |
| 2 | 越权-IDOR | 无对象 id、无列表、无附件导出 |
| 3 | 认证-接管 | 无发会话 / 重置 / 改绑 / 换票 / 2FA 口 |
| 4 | 注入 | 无 query / body 业务参，或回包只有登录码 |
| 5 | SSRF | 清单 + 抓包零 URL / 回调 / 代理类字段 |
| 6 | XSS | 无回显、无任何用户可控写入点 |
| 7 | RCE-代码执行 | 清单 + 抓包 + 回包都没有执行类 sink |
| 8 | 凭证-密钥 | 全站无泄露面（JS / 文档 / 回包 / 仓库） |
| 9 | 弱口令-默认口 | 无登录表单、无中间件裸口 |
| 10 | 敏感路径 | 无 Swagger / Actuator / debug / env 类路径 |
| 11 | 上传 | 无上传 / 导入 / 附件口 |
| 12 | 穿越 | 无 path / filename / fileKey 类参 |
| 13 | CSRF | 无写操作，或全站 SameSite 严格且带 token |
| 14 | CORS | 无跨域 API，或无敏感数据口 |
| 15 | 提权-逻辑 | 无写接口、无多步流程、无钱 / 券 / 库存 |
| 16 | 云-容器-CI | 无云凭据 / 元数据 / K8s / OSS / CI 面 |
| 17 | AI-Agent | 无对话口 / 工具 / RAG / MCP |
| 18 | 其它现场面 | 现场面都已归到 1–17 |

## 3. 白盒 9 格（`--mode white`）

`注入` / `反序列化` / `模板` / `命令` / `文件` / `鉴权` / `配置` / `依赖` / `竞态`（sink 类，不是 Web 18 格）。

## 4. 六状态与 `gate` 条件

| 状态 | 含义 | 必填 |
| --- | --- | --- |
| `todo` | 没碰 | — |
| `doing` | 打过还没结论 | note 写正在打什么 |
| `tested` | 打完有结论 | note 写差分 / 无差分 + 证据指向 |
| `na` | 无入口 | `--note` 写为什么没有（≥8 字）+ `--probe` 写实测动作（≥6 字） |
| `suspect` | 有苗头未复现 | note 写下一步（复核 / 升链 / 补证据） |
| `confirmed` | 过复现闸 | finding 记录 + `evidence/F-xxx/` |

`gate` 必须全部通过：

1. 没有 `todo`；
2. 覆盖率 100%（`tested + na + confirmed` 占满 18 / 9 格）；
3. 质量下限：每个 target 至少 `min-tested` 格 `tested + confirmed`（黑盒默认 3，白盒默认 2）；
4. 每个 `na` 有 `note`（≥8 字）和 `probe`（≥6 字）；
5. 每个 `confirmed` 有非占位证据目录；
6. 每个 `suspect` 写了下一步；
7. `confirmed` / `reported` 有对应编号报告，命名、元信息与五节结构通过校验。

整站 `na` 不是免测牌：先 `barren --reason` 写实测依据；`stop-check` 对整站 `na` 且零 `tested` 告警。

## 5. 续挖

1. `status` 看覆盖率与 `suspect` 列表；
2. `next` 按价值序取未打格；
3. 只打 `todo` / `suspect`，不重打 `tested`（站变了才回 `todo`）；
4. 新 host 用 `add-target` 追加，不重建台账；
5. 种子队列管「哪些 host」，台账管「每个 host 哪些面」，两张表不互替。
