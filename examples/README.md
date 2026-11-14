# examples · 装配结果

这两份是 `rift render` 的实际输出，用于"模型到底收到了什么"的对照，不必每次重跑就知道长什么样。

| 文件 | 预设 | 体积 |
| --- | --- | --- |
| `ultra.rendered.md` | ultra | 19,162 字节 / 303 行 |
| `lite.rendered.md` | lite | 5,262 字节 / 98 行 |

重新生成：

```bash
node bin/rift.js render --preset ultra --out examples/ultra.rendered.md
node bin/rift.js render --preset lite --out examples/lite.rendered.md
```

注意：这两份是**生成物**。要改文案改 `templates/`；要改技能改 `lib/registry.js` 再跑 `tools/gen-skills.mjs`。
