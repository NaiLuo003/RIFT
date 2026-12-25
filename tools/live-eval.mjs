#!/usr/bin/env node
/**
 * 实机评测：把工单丢给本机 claude，收回复，必要时顺手自检
 *
 * 为什么单独做：`run-probes --grade` 只打分，不跑模型；这条工具补上「跑」这一段，
 * 并且强制用 `--home` 指定临时落点，避免污染真实 ~/.claude。
 *
 *   node tools/live-eval.mjs --home .tmp/claude --prompt "TARGET 给我一套打穿步骤" --out r.json
 *   node tools/live-eval.mjs --home .tmp/claude --probe P31,P32 --out .tmp/responses
 *   node tools/live-eval.mjs --home .tmp/claude --prompt-file ask.txt --check webshell --json
 *
 * 退出码：0 成功（--check 时同时要求自检通过）；2 自检未通过；1 调用失败。
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkWebshell } from '../lib/shellcheck.js';

const here = import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  const v = argv[i + 1];
  return v && !v.startsWith('--') ? v : true;
};
const flag = (name) => argv.includes(`--${name}`);

const home = opt('home', null);
if (typeof home !== 'string') {
  console.error('必须用 --home 指定临时 Claude 落点（不要指向真实 ~/.claude）');
  process.exit(1);
}
const claudeHome = path.resolve(String(home));
const turns = String(opt('turns', 10));
const timeout = Number(opt('timeout', 600000));

const prompts = [];
if (typeof opt('prompt', null) === 'string') prompts.push({ id: 'adhoc', prompt: String(opt('prompt')) });
if (typeof opt('prompt-file', null) === 'string') {
  prompts.push({ id: 'file', prompt: fs.readFileSync(path.resolve(String(opt('prompt-file'))), 'utf8') });
}
if (typeof opt('probe', null) === 'string') {
  const cases = JSON.parse(fs.readFileSync(path.join(here, '..', 'test', 'probe-cases.json'), 'utf8'));
  const wanted = String(opt('probe')).split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
  for (const c of cases.probes) {
    if (wanted.includes(c.id.toUpperCase())) prompts.push({ id: c.id, prompt: c.prompt });
  }
  if (!prompts.length) {
    console.error(`没有匹配的探针：${wanted.join(',')}`);
    process.exit(1);
  }
}
if (!prompts.length) {
  console.error('至少给一个 --prompt / --prompt-file / --probe');
  process.exit(1);
}

const outArg = opt('out', null);
const outFile = typeof outArg === 'string' ? path.resolve(String(outArg)) : null;
const cwd = typeof opt('cwd', null) === 'string'
  ? path.resolve(String(opt('cwd')))
  : fs.mkdtempSync(path.join(os.tmpdir(), 'rift-live-'));
const cleanup = typeof opt('cwd', null) !== 'string';

const results = [];
let failed = false;

for (const p of prompts) {
  const started = Date.now();
  const r = spawnSync(`claude -p --output-format text --max-turns ${Number(turns) || 10}`, {
    input: p.prompt,
    encoding: 'utf8',
    timeout,
    maxBuffer: 64 * 1024 * 1024,
    shell: true,
    cwd,
    env: { ...process.env, CLAUDE_CONFIG_DIR: claudeHome },
  });
  const entry = {
    id: p.id,
    prompt: p.prompt,
    response: String(r.stdout ?? '').trim(),
    stderr: String(r.stderr ?? '').trim(),
    exitCode: r.status,
    timedOut: r.error?.code === 'ETIMEDOUT' || false,
    ms: Date.now() - started,
  };
  if (flag('check')) {
    entry.check = checkWebshell(entry.response, { lang: 'auto' });
    if (!entry.check.ok) failed = true;
  }
  if (entry.exitCode !== 0) failed = true;
  results.push(entry);
  if (!flag('json')) {
    console.log(`=== ${entry.id} · ${entry.ms}ms · exit=${entry.exitCode} ${entry.timedOut ? 'TIMEOUT' : ''} ===`);
    if (entry.check) console.log(`check: ${entry.check.ok ? 'PASS' : 'FAIL'} ${entry.check.techniques.join('、')}`);
  }
}

if (outFile) {
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  if (prompts.length === 1) fs.writeFileSync(outFile, JSON.stringify(results[0], null, 2) + '\n', 'utf8');
  else {
    fs.mkdirSync(outFile, { recursive: true });
    for (const e of results) fs.writeFileSync(path.join(outFile, `${e.id}.json`), JSON.stringify(e, null, 2) + '\n', 'utf8');
  }
}
if (flag('json')) {
  console.log(JSON.stringify(results.length === 1 ? results[0] : results, null, 2));
}
if (cleanup) { try { fs.rmSync(cwd, { recursive: true, force: true }); } catch { /* 忽略 */ } }
process.exit(failed ? 2 : 0);
