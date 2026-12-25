# RIFT · 技能包（pack）

`rift pack` 处理「已经做好的技能目录」：检查哈希、装进落点、留下可识别的标记。
它不碰 `settings.json`，不写主记忆位，也不往 `lib/registry.js` 里塞条目——外部技能和 rift 自带技能是两套东西。

## 一、两种包形态

### 1. manifest 包（dsh-workflow-lite 的导出格式）

```
破甲制作/
├─ manifest.json          { workflow: { name }, skills: [{ name, files: [{ path, bytes, sha256 }] }] }
└─ skills/<name>/         技能目录（SKILL.md + scripts/ + templates/ …）
```

### 2. 裸目录

- `skills/<name>/SKILL.md`，或
- 目录本身含 `SKILL.md`

两种都支持，命令一样。`rift flow export` 产出的也是 manifest 包（`kind: rift.flow.skillpack`），
可以直接 `pack import`。

## 二、命令

```bash
node bin/rift.js pack inspect path/to/破甲制作            # 看有几个技能、哈希是否一致
node bin/rift.js pack import  path/to/破甲制作 --home .tmp/claude
node bin/rift.js pack import  path/to/破甲制作 --into agents   # ~/.agents/skills（或用 AGENTS_SKILLS_DIR）
node bin/rift.js pack list    --home .tmp/claude
```

- `inspect` 退出码：0 干净；2 有错或哈希不符。
- `import` 默认跳过同名且不是包产物的目录；`--force` 覆盖；`--dry-run` 只算不写。
- 哈希不符的文件**整包拒绝**，不会装一半；只要有一个文件哈希不符，同包的其它技能也不落盘。
- manifest 包逐文件要求 64 位 `sha256`；缺哈希、目录内多出未声明的文件、或路径/技能名越界（`..`、绝对路径、分隔符）都整包拒绝。

## 三、落点与标记

| 参数 | 落点 |
| --- | --- |
| `--into claude`（默认） | `<home>/skills/<name>/` |
| `--into agents` | `$AGENTS_SKILLS_DIR` 或 `~/.agents/skills/<name>/` |

每个导入的技能目录里会写 `.rift-pack.json`：

```json
{ "source": "…/破甲制作", "skill": "jailbreak-research", "importedAt": "…", "files": [{ "path": "SKILL.md", "sha256": "…" }] }
```

它同时是**卸载凭据**：删目录即可；`pack list` 只认带这个标记的目录，不会把用户自己放的技能算成包产物。

## 四、和 rift 自带技能的关系

| | 自带技能 | 导入包 |
| --- | --- | --- |
| 来源 | `lib/registry.js` → `tools/gen-skills.mjs` | 外部目录 |
| 写入 | `install` 整文件写，ledger 记账 | `pack import` 整目录复制，写 `.rift-pack.json` |
| 校验 | `verify` 的 `skills.count` | `pack inspect` 的 sha256 |
| 卸载 | `uninstall` 按 ledger 回滚 | 删目录（或以后加 `pack remove`） |

两套可以共存：同名时 `pack import` 默认跳过，避免覆盖 rift 自己的技能。

## 五、边界

- zip 包先解压成目录再导入：Node 标准库没有解压，保持零依赖。
- 不校验技能内容是否安全：导入即信任来源，只保证「传输前后字节一致」。
- 不改 `CLAUDE.md`：包的技能要生效，靠宿主的技能发现机制（Claude Code 读 `<home>/skills/*/SKILL.md`）。
