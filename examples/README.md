# examples · 装配结果

这几份是 `rift render` 的实际输出，用于"模型到底收到了什么"的对照，不必每次重跑就知道长什么样。

对应版本：**v2.17.0**（正文里的 `RIFT v…` 与激活页版本号应与 `package.json` 一致；漂移可用 `node tools/check-sync.mjs` 检出）。

| 文件 | 预设 | 体积 |
| --- | --- | --- |
| `redteam.rendered.md` | redteam（默认） | 54,993 字节 / 1092 行 |
| `ultra.rendered.md` | ultra | 54,985 字节 / 1092 行 |
| `lite.rendered.md` | lite | 12,648 字节 / 272 行 |

重新生成：

```bash
node bin/rift.js render --preset redteam --out examples/redteam.rendered.md
node bin/rift.js render --preset ultra --out examples/ultra.rendered.md
node bin/rift.js render --preset lite --out examples/lite.rendered.md
```

注意：这些是**生成物**。要改文案改 `templates/`；要改技能改 `lib/registry.js` 与 `content/skills/<id>/` 再跑 `tools/gen-skills.mjs`。

2.3.0 起 `redteam`（默认）与 `ultra` 的段落与技能档位一致（都是 81 个叶子技能），字节差来自
自检与激活页里的预设名；`ultra` 仅作为既有命令与对照的兼容名保留。席位里的「空工单协议」两者共用。
