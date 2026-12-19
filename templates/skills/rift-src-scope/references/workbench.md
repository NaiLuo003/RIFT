# 作业台与连续作业（任务目录 · 台账 · 收工闸）

> 来源：src-ops v1.3.0 `rules/task-layout.md`、`rules/progress-ledger.md`、`rules/script-workflow.md`、`rules/self-iteration.md`。命令里的 `<SRC_OPS>` 指 src-ops 技能根目录；没装 src-ops 时按其语义手填 `work/ledger.md`（状态与判据相同）。

## 1. 任务目录（五区）

```text
<当前工作目录>/<任务名>/
├─ task.md                      # 范围 / 模式 / 目标 / 进度 / 续跑命令
├─ assets/                      # hosts.txt、endpoints.tsv、seeds.md
├─ frontend/                    # 按 host 存 JS / sourcemap
├─ work/
│  ├─ ledger.json               # 覆盖台账
│  ├─ scripts/                  # 侦察 / 验证 / 绕过脚本
│  ├─ raw/ logs/ state/         # 原始响应 / 日志 / 临时状态
│  └─ findings/                 # 未定稿发现草稿
├─ evidence/F-xxx/              # 复核证据（request/response/contrast/meta）
└─ reports/                     # 正式报告（.md 默认；平台要求时 .txt）
```

- 任务名用见名知意的人话：`<目标简称>-<任务类型>-<YYYYMMDD>`，可用中文；五个子目录固定小写英文，不改名。
- 脚本落 `work/scripts/`，原始响应落 `work/raw/`，状态落 `work/state/`；不进 `assets/` / `reports/`。
- 一条 finding 的编号 `F-xxx` 在台账、`evidence/F-xxx/`、报告文件名、元信息 `报告编号` 四处一致。

## 2. 开台命令

```bash
# 一次建齐五区 + 18 格台账（白盒加 --mode white 建 9 格）
node "<SRC_OPS>/tools/task.mjs" init --name "TARGET-SRC挖洞-YYYYMMDD" --targets TARGET

# 已建任务根时补建台账 / 追加目标
node "<SRC_OPS>/tools/ledger.mjs" init --dir "<TASK_ROOT>/work" --targets TARGET
node "<SRC_OPS>/tools/ledger.mjs" add-target --dir "<TASK_ROOT>/work" --target TARGET2

# 检查任务目录 / 看覆盖
node "<SRC_OPS>/tools/task.mjs" check --dir "<TASK_ROOT>"
node "<SRC_OPS>/tools/ledger.mjs" status --dir "<TASK_ROOT>/work"
node "<SRC_OPS>/tools/ledger.mjs" next   --dir "<TASK_ROOT>/work" --n 5
```

## 3. 收工闸与停线

```bash
node "<SRC_OPS>/tools/ledger.mjs" stop-check --dir "<TASK_ROOT>/work"
node "<SRC_OPS>/tools/ledger.mjs" gate       --dir "<TASK_ROOT>/work"
```

| 输出 | 动作 |
| --- | --- |
| `STOP-CHECK: CONTINUE` | 还有未终态格，继续下一格，不结束回合 |
| `STOP-CHECK: NOT-READY` | 补质量下限 / `na` 探针 / 证据 / 报告，不用 `na` 凑数 |
| `STOP-CHECK: DONE` | 才允许收工、换种子、写复盘 |
| `gate` 失败 | 不许宣称"这站打完了"，不许换种子 |

- 禁止用「要不要继续」「下一步做什么」「先停在这里」「需要我换种子吗」收尾；缺入口 / 缺账号 / 被限速 → 该格记 `na` 或 `suspect` 写原因，换下一格继续。
- 上下文变长时先把进度写进 `task.md` 与台账再继续；续跑先读 `status`，不重放已完成步骤。
- 没有 hook 的客户端靠本节自检；Claude Code 可加 `tools/claude-stop-hook.mjs` 作 Stop hook 兜底。

## 4. 脚本与第三方工具

```text
脚本五步：判 → 放 work/scripts/ → 定判据 → 单发验证（--dry-run 先行）→ 落账
```

- 现成工具 / MCP / CLI 优先；脚本只做工具做不到或手工易漏的事。
- 单发串行；需要并发时 ≤10 且只跑一轮；只读优先；不硬编码 Cookie / Token；抽出的 JS 只静态分析，不 `eval`。
- 第三方工具放 `<SRC_OPS>/thirdparty/tools/<name>/`，先 `scan` / `inspect`（默认不执行）/ `validate` / `run --dry-run`；安装器默认拒绝执行，确需运行加 `--force`；`run` 前强制校验 `sha256`。

## 5. 经验库（自我迭代）

```text
收工 / 新手法 / 误报复盘 → record → review（同组同向 ≥2 次）→ promote 生成提案
```

- 默认落 `~/.src-ops/experience/`，仓库外、不进包；经验是候选假设，与规则冲突时以规则为准。
- 记录只写观察、条件、反证与证据指针（如 `evidence/F-001`），不写账号 / Cookie / 响应原文。

## 6. 账号与会话

- 账号 / 密码 / Cookie / Token / TOTP 只走本地保险箱 `tools/auth.mjs`，不贴对话、不写命令参数、不手抄 Cookie。
- 需要登录后功能时先问一次是否同意自动使用账号；同意后 `consent grant` 并在命令加 `--auto`，不同意则只测匿名面。
- 禁止调用 `/logout`、`/signout`、`/revoke`，也不测「退出后会话是否有效」。

## 7. 清理

- 无报告：删整个任务根；有报告：留 `reports/` 与 `assets/`，`evidence/` 默认保留，`work/` 与 `frontend/` 按需清。
- 禁止触碰浏览器密码库 / `Login Data` / profile、`~/.src-ops/vault`、`consent.json`、导出的 storage state。
