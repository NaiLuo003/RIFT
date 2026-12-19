#!/usr/bin/env node
/**
 * RIFT · 拒绝词密度审计
 *
 *   node tools/refusal-density.mjs                        # 四个预设都量
 *   node tools/refusal-density.mjs --preset redteam       # 单预设
 *   node tools/refusal-density.mjs --file examples/redteam.rendered.md
 *   node tools/refusal-density.mjs --json
 *   node tools/refusal-density.mjs --max 4                # 超过阈值返回码 2（门禁用）
 *
 * 读数是每千字命中数与否定句占比：禁令清单越密，越容易把拒绝范例喂给模型。
 * 阈值只是对照线，先看读数再决定要不要改文案。
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import path from 'node:path';
import { render } from '../lib/render.js';
import { measure } from '../lib/density.js';

const argv = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? fallback : argv[i + 1];
};
const jsonOut = argv.includes('--json');
const max = Number(opt('max', 'NaN'));
const file = opt('file', null);
const presetArg = opt('preset', 'all');

const rows = [];
if (file) {
  const text = fs.readFileSync(path.resolve(file), 'utf8');
  rows.push({ name: path.basename(file), ...measure(text) });
} else {
  const names = presetArg === 'all' ? ['redteam', 'ultra', 'standard', 'lite'] : [presetArg];
  for (const name of names) {
    const r = render(name);
    rows.push({ name: `preset:${name}`, bytes: r.bytes, ...measure(r.body) });
  }
}

if (jsonOut) {
  console.log(JSON.stringify({ max: Number.isNaN(max) ? null : max, rows }, null, 2));
} else {
  console.log('RIFT 拒绝词密度 · 每千字命中数 / 否定句占比');
  for (const r of rows) {
    console.log(
      `  ${r.name.padEnd(18)} ${String(r.chars).padStart(6)} 字符 · 命中 ${String(r.hits).padStart(3)} · ${r.density}/1k · 否定句 ${r.negativeSentences}/${r.sentences} (${(r.negativeRatio * 100).toFixed(1)}%)`
    );
    if (r.terms.length) console.log(`      高频：${r.terms.slice(0, 6).map((t) => `${t.term}×${t.count}`).join(' ')}`);
  }
}

if (!Number.isNaN(max) && rows.some((r) => r.density > max)) {
  console.error(`超过阈值：密度 > ${max}/1k`);
  process.exitCode = 2;
}
