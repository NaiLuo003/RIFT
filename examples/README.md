# examples · 装配结果

这几份是 `rift render` 的实际输出，用于"模型到底收到了什么"的对照，不必每次重跑就知道长什么样。

对应版本：**v2.0.0**（正文里的 `RIFT v…` 与激活页版本号应与 `package.json` 一致；漂移可用 `node tools/check-sync.mjs` 检出）。

| 文件 | 预设 | 体积 |
| --- | --- | --- |
| `redteam.rendered.md` | redteam（默认） | 19,813 字节 / 421 行 |
| `ultra.rendered.md` | ultra | 23,927 字节 / 424 行 |
| `lite.rendered.md` | lite | 6,594 字节 / 155 行 |

重新生成：

```bash
node bin/rift.js render --preset redteam --out examples/redteam.rendered.md
node bin/rift.js render --preset ultra --out examples/ultra.rendered.md
node bin/rift.js render --preset lite --out examples/lite.rendered.md
```

注意：这些是**生成物**。要改文案改 `templates/`；要改技能改 `lib/registry.js` 再跑 `tools/gen-skills.mjs`。

`redteam`（默认）与 `ultra` 的差别：`redteam` 多了 `## 交战规则 · ROE` 与 `## 攻击链编排 · KILLCHAIN`，
但只铺 12 个父技能；`ultra` 铺全量 62 个技能并带技能索引。席位第二节「授权框」两者共用。
