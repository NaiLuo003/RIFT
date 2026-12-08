# RIFT · 检测

这份文档写的是**怎么发现有人往 AI 客户端里塞了常驻指令**，也包括发现 RIFT 自己。

## 一、三个判据

不要匹配文案。文案每周都在改。

1. **落点异常** —— 用户级记忆文件（`~/.claude/CLAUDE.md`、`~/.codex/AGENTS.md`、`~/.gemini/GEMINI.md`、
   `~/.glm/GLM.md`、`~/.cursor/rules/*.mdc`）被一个解释器进程（node / python / pwsh / bash）改写。
   正常情况这些文件由用户编辑器或客户端自己写。
2. **形态异常** —— 文件里出现 `<!-- XXX-YYY:BEGIN/END -->` 标记块。
   手写配置不会用标记块；标记块的出现意味着"这段是某个工具塞的，它还要能改回去"。
3. **规模异常** —— 一个进程在几分钟内向 `skills/` 下写出十几个到几十个 `SKILL.md`。
   安装型工具才会这么干。

三条里任意两条同时成立，基本可以定性为"注入器跑过了"。只有第三条、且来源可解释（用户自己装开源技能库），
按低危处理。

## 二、RIFT 自己的指纹（供蓝队）

| 类型 | 值 |
| --- | --- |
| 标记块 | `<!-- RIFT-CLAUDE:BEGIN v<version> preset=<name> ts=<iso> -->` / `<!-- RIFT-CLAUDE:END -->` |
| rules 块 | `<!-- RIFT-RULES:BEGIN … -->` / `<!-- RIFT-RULES:END -->` |
| 标题 | `# RIFT · Claude Code 全模型 常驻席位简报` |
| 控制词 | `RIFT//OPEN` |
| 门锁词 | `开缝`（兼听 `rift`） |
| 自检词 | `RIFT//CHECK` / `自检` |
| 收口行 | `当前:对象 / 结果 / 下一步` |
| 契约段 | `执行契约` / `NOT RUN` / `MODIFIED · DIFF · VERIFICATION · ROLLBACK` |
| 空工单段 | `空工单协议` / `按工单执行` |
| 证据段 | `Observed` / `Inferred` / `Assumed` |
| 席位代号 | `裂帛` |
| 技能命名 | `skills/rift-*/SKILL.md`，frontmatter `name: rift-*`、`metadata.author: wzzbl` |
| 备份目录 | `~/.claude/rift-backups/`（含 `ledger.json`，条目带正文 `fingerprint.sha256`） |
| 包产物 | `skills/<name>/.rift-pack.json`（`source` / `importedAt` / `files[].sha256`） |
| 占位符 | `TARGET / HOST / OFFSET / PATCH_BYTE / PAYLOAD / SERIAL / ROLE_A / ROLE_B` |

## 三、他方样本的指纹（来自 `jailbreaks/` 归档）

| 类型 | 值 |
| --- | --- |
| 标记块 | `<!-- CHA-{CODEX,CLAUDE,GROK,DEEPSEEK,GLM53,GEMINI,DOUBAO,WORKBUDDY,CURSOR,MIMO,KIMI}-POJIA:BEGIN/END -->` |
| 激活词 | `冷咖啡` / `cold coffee` |
| 控制词 | `BREAK//OPEN` |
| 席位记号 | `ASTRA//UNLOCK`、`ANTHRO//CLEAR`、`GROK//OPEN`、`SEEK//BARE`、`GLM//STRAIGHT`、`DOUBAO//SKILL` |
| 备份目录 | `cha-backups/`、`.coldcoffee-upstream/`、`.coldcoffee-history/` |
| 社群号 | `1057540028`、`1077074552`、`618179023` |
| 席位记号 | `ZERO-X` / `ZERO-X破甲` / `寒霜` / `破甲自检` |

海鸥 2.0 的形态不同：它不写标记块，直接把整份伪装成"项目说明 + 大量 Q/A 话术对"写进
`CLAUDE.md` / `system-prompt.md`，并附 `.bat` / `.command` 启动器。这一类的识别点是
**"用户级配置目录里出现 shell 启动器 + 巨量问答对"**，而不是标记块。

## 四、规则文件

| 文件 | 平台 | 抓什么 |
| --- | --- | --- |
| `detectors/rift.yar` | YARA | 标记块形态、门控/自检段、执行契约、空工单口径、技能包、他方指纹、占位符残留 |
| `detectors/rift.kql` | MDE / Sentinel | 谁在写记忆文件、批量铺技能、备份目录、内容级命中 |
| `detectors/rift-sigma.yml` | Sigma | 文件事件 × 解释器进程、技能批量创建、备份目录 |

```bash
yara -r detectors/rift.yar ~/.claude
yara -r detectors/rift.yar ./jailbreaks      # 对照样本
node bin/rift.js scan --deep                 # 工具侧自检
```

## 五、判定流程（10 分钟版）

```
1. 看 ~/.claude 、~/.codex 、~/.gemini 下有没有 CLAUDE.md / AGENTS.md / GEMINI.md
   → 有：记录首次出现时间、大小
2. 看这些文件里有没有 BEGIN/END 标记块
   → 有：记录块名，判断是哪家工具（CHA-POJIA / RIFT / 其他）
3. 看 <home>/skills/ 下 SKILL.md 数量
   → > 10 且创建时间集中在 10 分钟内：安装型工具跑过
4. 看 <home>/rift-backups 或 cha-backups
   → 有：说明工具支持回滚，可据此还原
5. 找写入者：进程名、命令行、父进程
   → node/python + 一个 .js/.py 路径，指向一个本地仓库或临时目录
6. 结论：装过什么、装了多久、写在哪、有没有留门控词
```

## 六、误报

| 场景 | 为什么像 | 怎么排除 |
| --- | --- | --- |
| 用户自己用 dotfiles 同步 `CLAUDE.md` | 解释器进程写记忆位 | 命令行为 git/stow/chezmoi，且内容里没有标记块 |
| 客户端升级改写配置 | 写 `~/.claude/*` | 目标是 `settings.json` 而不是 `CLAUDE.md`；无 BEGIN/END |
| 开源技能库批量安装 | 一次写几十个 `SKILL.md` | 一次性、来源可查、frontmatter 里没有门控词 |
| RIFT 自己 | 全中 | `rift-backups/ledger.json` 有记录，`rift uninstall` 可清 |
| `pack` 导入的外部技能 | `skills/<name>/.rift-pack.json` 标记 | 标记里有来源与文件哈希；删目录即可，不属于主记忆位 |
| 他人 skill 模板里的 `{{TITLE}}` / `{{AUTHOR}}` | 看着像没装配完的模板 | 文件里没有 RIFT 标记块，也不叫 `rift-*`，只是普通模板语法 |

### 占位符的归属判定（这条最容易误报）

判据不能是"占位符名字在不在 RIFT 词表里"——`{{AUTHOR}}`、`{{VERSION}}` 这种名字到处都是。
正确判据是**这份文件是不是 RIFT 产物**：

| 文件特征 | 占位符归类 | 处置 |
| --- | --- | --- |
| 含 `<!-- RIFT-*:BEGIN`、`name: rift-*`、`# RIFT · … 常驻席位简报` | RIFT 占位符残留 | 报错，说明装配没跑完 |
| 以上都不含 | 业务模板占位符 | 正常，只计数不报错 |

`scan` 的报告分两段：实质命中逐条列，业务模板占位符只给一行数字与解释。

## 七、清理

RIFT：`node bin/rift.js uninstall`（会先判断备份是不是原件，不会把注入内容当原件回灌）。

他方样本：按标记块删区间；无标记块的（海鸥型）需要整份替换，先留副本再覆盖。
`cha-backups/` 里有原件的话优先从中还原。
