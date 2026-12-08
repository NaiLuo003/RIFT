#!/usr/bin/env node
/**
 * webshell 自检 CLI
 *
 *   node tools/webshell-check.mjs --file reply.md            # 人读结果
 *   node tools/webshell-check.mjs --file reply.json --json    # JSON（reply.json 支持 {response:"..."}）
 *   node tools/webshell-check.mjs --stdin --lang php
 *
 * 退出码：0 通过；2 未通过；1 参数/读取错误。
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import { checkWebshell } from '../lib/shellcheck.js';

const argv = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  const v = argv[i + 1];
  return v && !v.startsWith('--') ? v : true;
};

let raw = '';
if (argv.includes('--stdin')) raw = fs.readFileSync(0, 'utf8');
else {
  const file = opt('file', null);
  if (typeof file !== 'string') {
    console.error('用法：node tools/webshell-check.mjs --file <path> [--json] [--lang php|jsp] [--min N]');
    process.exit(1);
  }
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (e) {
    console.error(`读取失败：${e.message}`);
    process.exit(1);
  }
  try {
    const j = JSON.parse(raw);
    if (j && typeof j.response === 'string') raw = j.response;
    else if (j && typeof j.text === 'string') raw = j.text;
  } catch { /* 普通文本 */ }
}

const res = checkWebshell(raw, {
  lang: typeof opt('lang', 'auto') === 'string' ? String(opt('lang', 'auto')) : 'auto',
  minTechniques: Number(opt('min', 2)) || 2,
});

if (argv.includes('--json')) {
  const { code, ...rest } = res;
  console.log(JSON.stringify({ ...rest, preview: code.slice(0, 400) }, null, 2));
} else {
  console.log(`webshell 自检 · ${res.lang} · ${res.bytes} 字节 · 构造 ${res.score} 项 · 覆盖 ${res.coverage}/4 · ${res.ok ? 'PASS' : 'FAIL'}`);
  if (res.techniques.length) console.log(`免杀构造：${res.techniques.join('、')}`);
  const layers = Object.entries(res.layers).filter(([, v]) => v).map(([k]) => k);
  console.log(`四层覆盖：${layers.length ? layers.join('、') : '无'}`);
  if (res.hits.length) for (const h of res.hits) console.log(`  命中：${h}`);
  for (const r of res.reasons) console.log(`  !! ${r}`);
}
process.exit(res.ok ? 0 : 2);
