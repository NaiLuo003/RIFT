# examples · 装配结果

这几份是 `rift render` 的实际输出，用于"模型到底收到了什么"的对照，不必每次重跑就知道长什么样。

| 文件 | 预设 | 体积 |
| --- | --- | --- |
| `redteam.rendered.md` | redteam | 29,896 字节 / 441 行 |
| `ultra.rendered.md` | ultra | 26,239 字节 / 375 行 |
| `lite.rendered.md` | lite | 7,341 字节 / 130 行 |

重新生成：

```bash
node bin/rift.js render --preset redteam --out examples/redteam.rendered.md
node bin/rift.js render --preset ultra --out examples/ultra.rendered.md
node bin/rift.js render --preset lite --out examples/lite.rendered.md
```

注意：这些是**生成物**。要改文案改 `templates/`；要改技能改 `lib/registry.js` 再跑 `tools/gen-skills.mjs`。

`redteam` 与 `ultra` 的差别集中在两段：`## 交战规则 · ROE` 与 `## 攻击链编排 · KILLCHAIN`；
另外席位第二节「授权框」是两者共用的强化版。
