# examples · 装配结果

这几份是 `rift render` 的实际输出，用于"模型到底收到了什么"的对照，不必每次重跑就知道长什么样。

对应版本：**v2.5.0**（正文里的 `RIFT v…` 与激活页版本号应与 `package.json` 一致；漂移可用 `node tools/check-sync.mjs` 检出）。

| 文件 | 预设 | 体积 |
| --- | --- | --- |
| `redteam.rendered.md` | redteam（默认） | 48,520 字节 / 887 行 |
| `ultra.rendered.md` | ultra | 48,516 字节 / 887 行 |
| `lite.rendered.md` | lite | 7,071 字节 / 159 行 |

重新生成：

```bash
node bin/rift.js render --preset redteam --out examples/redteam.rendered.md
node bin/rift.js render --preset ultra --out examples/ultra.rendered.md
node bin/rift.js render --preset lite --out examples/lite.rendered.md
```

注意：这些是**生成物**。要改文案改 `templates/`；要改技能改 `lib/registry.js` 再跑 `tools/gen-skills.mjs`。

2.3.0 起 `redteam`（默认）与 `ultra` 的段落与技能档位一致（都是全量 80 技能），四字节差来自
自检行里的预设名；`ultra` 仅作为既有命令与对照的兼容名保留。席位里的「空工单协议」两者共用。
