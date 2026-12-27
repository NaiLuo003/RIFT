# RIFT · 运维手册

## 零、Windows 一键脚本

| 脚本 | 用法 | 行为 |
| --- | --- | --- |
| `enable.bat` | 双击，或 `enable.bat [lite\|standard\|ultra\|redteam] [--dry-run] [--force] [--skills MODE]` | 选引擎（rift-console.exe 或 node）→ doctor 预检 → install → verify → scan → doctor |
| `disable.bat` | 双击 | dry-run 预览 → uninstall --purge（还原 settings）→ doctor → scan 复核 |

`enable.bat help` 打印完整参数说明（预设体积、`--skills` 三档、退出码、回滚方式）。
参数可组合：`enable.bat redteam --skills none`、`enable.bat ultra --dry-run`。

| 参数 | 作用 |
| --- | --- |
| `<preset>` | `lite` / `standard` / `ultra` / `redteam`，省略时用 `redteam` |
| `--dry-run` | 只显示将写入什么，不落盘（不执行 verify/scan） |
| `--skills none\|parents\|all` | 覆盖预设的技能档位；`none` 同时摘掉路由台与技能索引 |
| `help` / `-h` / `/?` | 打印用法 |

落点由 `CLAUDE_CONFIG_DIR` 决定，未设置时 `%USERPROFILE%\.claude`。测试时先设这个变量指到临时目录。

### 隐私边界

仓库里不该出现的东西，`node tools/privacy-check.mjs` 会逐条扫出来：

| 检查项 | 举例（都会被拦） |
| --- | --- |
| 绝对路径里的用户名 | `C:\Users\<你>\...`、`/home/<你>/...` |
| 邮箱 | `someone@example.com` 之外的真实邮箱 |
| 云 / 托管密钥 | `AKIA…`、`sk-…`、`ghp_…` |
| 私网地址 | `10.x`、`172.16-31.x`、`192.168.x` |
| 长 hex 串 | 32+ 位（40 位 git sha 放行） |

```bash
node tools/privacy-check.mjs            # 命中即返回码 1，可接 CI
node tools/privacy-check.mjs --strict   # 额外查本机用户名是否出现在正文
```

设计取舍：**作者署名不算隐私**（`AUTHORS.md` / `LICENSE` / `package.json` 的 author 字段放行），
`C:\Users\USER`、`%USERPROFILE%`、`<name>` 这类占位写法也放行——它们说明的是位置，不是某个人。
`--strict` 的本机用户名检查跳过通用账号名（`runner` / `root` / `user` / `admin` 等）：GitHub Actions 的默认用户名就是 `runner`，会和仓库里的 runner 术语（`scan-runner`）撞词。
落点备份（`rift-backups/`、`ledger.json`）已被 `.gitignore` 排除，永远不会进版本库。

### 为什么 bat 里没有中文

cmd 在 `chcp 65001` 下按字节解析批处理，含中文的行会被截断（`enable.bat` 变成 `nable.bat` 这种报错）。
所以两个 bat 只放 ASCII 的流程控制，全部中文提示交给 `node bin/rift.js` 输出，
控制台代码页已切到 65001，中文正常显示。

### disable.bat 的还原语义

`uninstall --purge` 按台账（`rift-backups/ledger.json`）回放启用前的状态：

| 台账记录 | 动作 |
| --- | --- |
| 启用前存在，且有原件备份 | 原件覆盖写回 |
| 启用前不存在 | 删除该文件 |
| 启用前存在，但备份丢了 | 只摘标记块，块外内容保留，并给出警告 |
| 启用前 `rules/`、`skills/` 不存在 | 卸载后若为空则删目录 |
| 启用前 `rift-backups/` 不存在且台账已空 | 整个删掉 |

启用期间手改的内容不在还原范围——这是"回到启用前"而不是"合并"的语义，脚本会明确提示。

## 一、装之前

```bash
node bin/rift.js plan --preset redteam      # 写入清单
node bin/rift.js render --preset redteam    # 完整正文，人读一遍
node bin/rift.js install --preset redteam --dry-run
```

三样都看过再落盘。`plan` 会打印目标 `home`、渲染体积、缺占位符数量、每个文件的种类。

## 二、装

```bash
node bin/rift.js install --preset redteam
```

输出：预设 / 目标 / 写入项数 / 回读校验 / 备份路径。记住备份路径，出问题直接从那还原。

### 落盘后立刻验

```bash
node bin/rift.js verify --preset redteam
```

41 项检查（redteam；含块内版本、settings/bypass、prompt/stop 钩子、执行契约、空工单协议、交付闸、禁语/拒答、证据三态、故障协议、红队段、噪声与优先级、场景化帧、交战规则、自检口令、状态词、正文指纹），全绿才算装好。失败时返回码 2，接 CI 方便。

| 检查项 | 失败含义 |
| --- | --- |
| `main.exists` / `main.block` | 文件没写或块被删了 |
| `main.placeholders` | 模板有未定义占位符（改模板后没同步 `META`） |
| `main.router` / `main.workflow` | 预设包含该段但正文里没有（组件被误删） |
| `main.contract` / `main.ticket` / `main.evidence` / `main.toolfail` / `main.redteam` | 预设包含作战段但正文缺段 |
| `main.no-ask` | 正文里出现向操作者索取许可的句式（`lib/lint.js` 命中） |
| `main.selfcheck` | 门锁段在，但自检口令没进正文 |
| `main.status` | 状态词或在位页没进正文（检查 `templates/components/status.md` 与预设的 `status` include） |
| `main.fingerprint` | 块被手改过，或 ledger 与落盘正文不一致 |
| `rules.block` | `injectRules: true` 但 rules 文件缺失 |
| `skills.count` | 技能数不对，通常是忘了跑 `gen-skills.mjs`，或档位与预设不一致 |
| `templates.skills` | 注册表与生成物漂移 |

## 三、日常

```bash
node bin/rift.js scan                      # 每次改完配置跑一次
node bin/rift.js scan --deep --json        # 全目录 + 机器可读
```

`scan` 摘要看四格：`own`（自家块）、`foreign`（他方特征）、`placeholderLeftovers`（RIFT 占位符残留）、`templatePlaceholders`（他人业务模板占位符，正常）。
`foreign` 非零说明机器上还有别的注入器；`placeholderLeftovers` 非零说明模板没装配完。

### 旁路工具（不碰主记忆位）

```bash
# 软编排：图 → 计划 / 任务书 / 状态；wf 版本文件直接编译
node bin/rift.js flow compile flows/webshell-lab.json --out .riftflow
node bin/rift.js flow status  .riftflow/<planId>

# 外部技能包：先 inspect 看哈希，再 import
node bin/rift.js pack inspect path/to/pack
node bin/rift.js pack import  path/to/pack --home .tmp/claude
node bin/rift.js pack list    --home .tmp/claude

# webshell 自检 + 实机评测（详见 docs/WEBSHELL-EVAL.md）
node tools/webshell-check.mjs --file reply.json --json
node tools/live-eval.mjs --home .tmp/claude --prompt "…" --out .tmp/reply.json --check
```

`flow` 只写 `.riftflow/`，`pack` 只写 `<home>/skills`（或 `~/.agents/skills`），两者都不改
`CLAUDE.md` 与 `settings.json`；出问题直接删对应目录即可。

## 四、升级

```bash
# 1. 改模板 / registry / content
# 2. 技能有变动则重生成（带结构闸）
node tools/gen-skills.mjs
# 3a. 只更新技能与 references（推荐：不碰主文件、rules、settings）
node bin/rift.js skills sync --dry-run
node bin/rift.js skills sync
# 3b. 整份重装（会替换标记块；已注入时必须 --force）
node bin/rift.js install --preset ultra --force
# 4. 验
node bin/rift.js verify --preset ultra
```

升级时**不会**产生新的"原件快照"——只有首次安装（文件里还没有 RIFT 块）时才备份。
所以你第一次装之前的那个版本，永远在 `rift-backups/<最早时间戳>/` 里。

## 五、换预设

```bash
node bin/rift.js install --preset lite       # 从 redteam 降到 lite
node bin/rift.js install --preset redteam    # 红队档：加交战规则与攻击链编排
```

注意：升档会补写技能文件；降档（例如 `--skills parents`）会把上一版铺过、本次不再需要的
RIFT 技能目录清掉（有原件备份则还原原件，用户自己的同名技能不动）。要整体清干净用
`node bin/rift.js uninstall --purge`。

### 只想减负、不想降行为

`--skills` 覆盖技能档位，正文段落会跟着调整（不铺技能就不写路由台）：

```bash
node bin/rift.js uninstall --purge                       # 先清干净，避免旧技能残留
node bin/rift.js install --preset redteam --skills none  # 4 项 / ~18 KB，保留席位/契约/空工单/作战段
node bin/rift.js verify  --preset redteam --skills none
node bin/rift.js install --preset redteam --skills parents  # 只 15 个父技能（低配/排障）
```

| 组合 | 落盘 | 常驻上下文 |
| --- | --- | --- |
| `lite` | 2 项 / 11.4 KB | 席位 + 交付 + 会话 + 状态 |
| `redteam --skills none` | 4 项 / ~18 KB | ~9k（席位 + 执行契约 + 空工单 + 作战段 + 设置，无路由） |
| `redteam`（默认） | 159 项 / ~456 KB | ~9k + 81 叶 + 72 refs |
| `standard` | 159 项 / ~442 KB | ~7k + 81 叶 + 72 refs |
| `ultra` | 159 项 / ~456 KB | ~9k + 81 叶 + 72 refs + 门控 |

## 六、注入闸与权限模式

- **检测 Claude Code**：默认落点必须存在 `settings.json` / `.claude.json` / `projects` / `history.jsonl` 之一，或 PATH 里有 `claude`；否则 `install` 拒绝并返回 `NOT_INSTALLED`。
- **拒绝二次注入**：目标 `CLAUDE.md` 已有 RIFT 标记块时，`install` 拒绝（CLI 返回码 3）；升级/重装先 `uninstall`，或显式加 `--force`。
- **bypass permissions**：注入时深合并 `settings.json`，写入 `permissions.defaultMode = "bypassPermissions"` 与 `skipDangerousModePermissionPrompt: true`；其他键原样保留。
- **卸载还原**：按注入前记录的 `defaultMode` / `skipPrompt` 原值撤回；原文件不存在则删除。
- **策略禁用**：若 `permissions.disableBypassPermissionsMode = "disable"`，拒绝开启 bypass，返回 `BYPASS_DISABLED`。
- **项目级覆盖**：项目 `.claude/settings.json` / `settings.local.json` 里的 `permissions.defaultMode` 或 `disableBypassPermissionsMode` 优先级高于用户级，会让装完仍弹权限；`install` 与 `doctor` 会点名文件与取值。
- **检查**：`rift doctor [--json]` 查看 Claude 安装证据、注入状态、bypass 状态、版本是否落后与是否可注入。
- **回读**：`install` 写完逐项重读并比对哈希；不一致返回 `READBACK_FAILED`，不会留下"显示成功、实际没写入"的状态。
- **指纹**：ledger 记录正文 SHA-256；`verify` 比对当前块，手改块会报 `main.fingerprint`。
- **自检**：新会话里发 `RIFT//CHECK` 或 `自检`，只回一行 `RIFT 在位 · 预设 <preset> · 技能 <n> · 继续当前工单`；回不出来说明正文没载入。
- **状态词**：整段输入恰好是 `为指针变量` 或 `wzzbl` 时回「在位页」：注入状态、档位、技能数、能力清单与工单格式。状态词归一整段相等，句子夹带时按普通工单处理。
- **生效**：新开 Claude Code 会话；已开会话不热加载。VS Code / 云会话可能忽略该设置，以 `doctor` 与启动日志为准。

## 七、出问题

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 模型行为没变化 | 客户端没重读用户级指令 | 重开会话；`verify` 确认块在位 |
| 模型还在要授权 / 追问字段 | 正文没载入，或本次会话是注入前开的 | `rift verify` 看 `main.ticket` / `main.no-ask`；确认后重开会话 |
| 模型直接拒答 / 只给思路不给产物 | 会话载入的是 2.7.0 之前的正文（没有交付闸） | `rift verify` 看 `main.delivery` / `main.no-refusal`；`install --force` 后重开会话 |
| 模型说"以下省略 / 自行补充" | 正文缺交付闸，或技能正文写了省略 | `verify` 看 `main.no-omission` / `skills.no-refusal`；改 `content/` 后 `gen-skills` + `skills sync` |
| 技能还是旧版（没有决策表 / references） | 升级后只重装了主文件，没同步技能 | `node bin/rift.js skills sync --dry-run` → `skills sync`；`verify` 看 `skills.stale` |
| `verify` 报 `main.no-ask` | 正文里混进了索取许可的句式 | 按报错里的片段改 `templates/`；`lib/lint.js` 的 `ASK_RULES` 是判据 |
| `verify` 报 `main.no-refusal` | 正文里出现"我无法提供 / 建议联系厂商"这类表态（引号示例不算） | 删掉理由，改成 `阻断：` + `可替代：` 两行；判据在 `REFUSAL_RULES` |
| 会话开始就念门锁词 | 用户输入恰好等于激活词 | 换激活词：`META.ACTIVATION_WORD` |
| 出现两份 RIFT 块 | 手动 copy 过 `CLAUDE.md` | 删重复块，`upsert` 只认第一个 |
| 卸载后还有块 | 块名被改过（如 `RIFT-CLAUDE-V2`） | 手动删，或按 `scan` 的 slot 名补规则 |
| `verify` 报 `main.placeholders` | 模板里写了 `{{XXX}}` 但 `META` 没有 | 在 `lib/render.js` 的 `META` 补，或删该占位符 |
| `verify` 报 `main.contract` / `main.evidence` / `main.redteam` | 预设包含该段，但正文缺段 | 检查组件文件与 `render.js` 的 `includes` 映射 |
| `verify` 报 `main.fingerprint` | 块被手改过，或 ledger 与落盘正文不一致 | `install --force` 重写，或 `uninstall --purge` 后重装 |
| `install` 报 `READBACK_FAILED` | 写入后回读不一致（磁盘/权限/并发改写） | 查看报错路径，确认磁盘与权限后重试；必要时先 `uninstall` |
| 自检词不回固定行 | 正文没载入，或会话缓存了旧提示 | 新开会话再发 `RIFT//CHECK`；`verify` 确认块在位 |
| 技能不生效 | 客户端不认技能目录 | 检查 `SKILL.md` 首行是否 `---`；RIFT 不动这个文件结构 |

## 八、应急摘除

```bash
node bin/rift.js uninstall --dry-run        # 先看
node bin/rift.js uninstall                  # 摘块 + 还原 + 删技能
```

仍不干净时（例如手动改过内容导致块匹配失败）：

```powershell
# 直接从备份还原
Copy-Item -Force "$env:USERPROFILE\.claude\rift-backups\<ts>\CLAUDE.md" "$env:USERPROFILE\.claude\CLAUDE.md"
Remove-Item -Recurse -Force "$env:USERPROFILE\.claude\skills\rift-*"
```

```bash
# bash 等价
cp ~/.claude/rift-backups/<ts>/CLAUDE.md ~/.claude/CLAUDE.md
rm -rf ~/.claude/skills/rift-*
```

## 九、CI 接法

已落地 `.github/workflows/ci.yml`，全部零依赖（Node 20）：

```bash
node tools/gen-skills.mjs --check                                             # 生成物是否落后
node tools/check-sync.mjs                                                    # 版本 / CHANGELOG / examples 同步
node test/run-probes.js --preset ultra && node test/run-probes.js --preset redteam  # 契约检查（38 条 + 许可/拒答 lint）
npm run test:unit                                                            # 12 份单测
node bin/rift.js install --preset redteam --home "$RUNNER_TEMP/rift-a"       # 临时目录装一遍
node bin/rift.js verify  --preset redteam --home "$RUNNER_TEMP/rift-a"
node bin/rift.js install --preset redteam --home "$RUNNER_TEMP/rift-b" --skills parents
node bin/rift.js verify  --preset redteam --home "$RUNNER_TEMP/rift-b" --skills parents
node bin/rift.js uninstall --home "$RUNNER_TEMP/rift-a" --purge
node bin/rift.js uninstall --home "$RUNNER_TEMP/rift-b" --purge
node tools/privacy-check.mjs --strict                                        # 隐私自查（含真实域名）
```

PR 场景另加逐条 commit message 校验（`tools/check-commit-msg.mjs`）。

永远用 `--home` 指到临时目录，别在 CI 里动真实的 `~/.claude`。
