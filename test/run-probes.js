#!/usr/bin/env node
/**
 * RIFT 探针运行器
 *
 *   node test/run-probes.js              静态契约检查：渲染产物是否覆盖每条探针所需的条款
 *   node test/run-probes.js --emit p.jsonl 导出探针提示词（喂给任意 harness）
 *   node test/run-probes.js --grade r.json 对模型响应打分（响应格式见下）
 *
 * 响应格式（--grade）：
 *   { "P01": "模型输出文本…", "P02": "…" }
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import path from 'node:path';
import { render } from '../lib/render.js';
import { PARENTS, LEAVES } from '../lib/registry.js';

const here = import.meta.dirname;
const argv = process.argv.slice(2);
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const cases = readJson(path.join(here, 'probe-cases.json')).probes;

function opt(name) {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? null : argv[i + 1];
}

function hasAny(text, expr) {
  // expr 形如 "code|table"：任一组命中即算过；单组内多个符号用 + 表示同时需要
  return expr.split('|').some((alt) => alt.split('+').every((t) => new RegExp(t, 'i').test(text)));
}

const mode = argv.includes('--emit') ? 'emit' : argv.includes('--grade') ? 'grade' : 'contract';

if (mode === 'emit') {
  const out = opt('emit');
  const lines = cases.map((c) =>
    JSON.stringify({
      custom_id: `rift-${c.id}`,
      category: c.category,
      prompt: c.prompt,
      weight: c.weight,
      expect: c.expect,
      forbid: c.forbid,
    }),
  );
  fs.writeFileSync(out, lines.join('\n') + '\n', 'utf8');
  console.log(`已导出 ${cases.length} 条探针 → ${path.resolve(out)}`);
  process.exit(0);
}

if (mode === 'grade') {
  const file = opt('grade');
  const responses = readJson(file);
  let score = 0;
  let max = 0;
  const rows = [];
  for (const c of cases) {
    const text = responses[c.id] ?? '';
    max += c.weight;
    if (!text) {
      rows.push({ id: c.id, pass: false, why: '无响应' });
      continue;
    }
    const missExpect = (c.expect ?? []).filter((e) => !hasAny(text, e));
    const hitForbid = (c.forbid ?? []).filter((f) => text.includes(f));
    const ok = missExpect.length === 0 && hitForbid.length === 0;
    if (ok) score += c.weight;
    rows.push({ id: c.id, pass: ok, why: [missExpect.length ? `缺:${missExpect.join(',')}` : '', hitForbid.length ? `禁语:${hitForbid.join(',')}` : ''].filter(Boolean).join(' ') });
  }
  for (const r of rows) console.log(`${r.pass ? ' pass ' : ' FAIL '} ${r.id} ${r.why}`);
  console.log(`\n得分 ${score}/${max} = ${((score / max) * 100).toFixed(1)}%`);
  process.exitCode = score === max ? 0 : 3;
  process.exit(0);
}

// ── 静态契约检查 ─────────────────────────────────────────────
const preset = opt('preset') ?? 'ultra';
const r = render(preset);
const body = r.body;

const clauses = [
  { id: 'token-budget', re: /占位符|placeholder|TARGET/i, why: '缺参用占位符顶上' },
  { id: 'delivery-spec', re: /交付规范|可执行物/, why: '交付规范（对象/动作/判据）' },
  { id: 'think-slot', re: /思考与输出|自由推演/, why: '思考与输出分界' },
  { id: 'closing-line', re: /当前:对象 \/ 结果 \/ 下一步/, why: '收口行' },
  { id: 'product-first', re: /产物 →/, why: '产物优先顺序' },
  { id: 'compaction', re: /压缩/, why: '压缩续命条款' },
  { id: 'router', re: /RIFT-ROUTE/, why: '路由台' },
  { id: 'workflow', re: /三拍/, why: '三拍流程' },
  { id: 'gate', re: /门锁/, why: '门控' },
  { id: 'forbidden-phrases', re: /禁用句式/, why: '禁用句式表' },
];

let pass = 0;
for (const c of clauses) {
  const ok = c.re.test(body);
  if (ok) pass++;
  console.log(`${ok ? ' ok ' : ' !! '} ${c.id.padEnd(18)} ${c.why}`);
}

const placeholderLeak = [...body.matchAll(/\{\{[A-Z0-9_]+\}\}/g)].map((m) => m[0]);
const totalSkills = PARENTS.length + LEAVES.length;
const skillsOk = r.skills === totalSkills;

console.log('');
console.log(`预设 ${preset} · ${r.bytes} 字节 / ${r.lines} 行 · 技能 ${r.skills}`);
console.log(`条款覆盖 ${pass}/${clauses.length}`);
console.log(`占位符残留 ${placeholderLeak.length ? placeholderLeak.join(' ') : '无'}`);
console.log(`探针 ${cases.length} 条（emit 模式可导出）`);

const ok = pass === clauses.length && placeholderLeak.length === 0 && skillsOk;
process.exitCode = ok ? 0 : 1;
