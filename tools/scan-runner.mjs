#!/usr/bin/env node
/**
 * 扫描清单执行器（零依赖）
 *
 *   node tools/scan-runner.mjs --file scan.json --target https://example.com --rate 2
 *   node tools/scan-runner.mjs --file scan.json --dry-run
 *   node tools/scan-runner.mjs --file scan.json --target https://example.com --breaker 3   # 连续 3 次 429/拦截即熔断
 *
 * 职责：把模型产出的 `scan.json` 按速率逐条执行，落盘原始输出与汇总。
 * 它只执行清单里写明的命令，不生成命令、不做判定。
 *
 * 清单格式：
 *   [{ "name": "home-fingerprint", "cmd": "curl -sS -o out.html -w '%{http_code}' TARGET",
 *      "expect": "200", "why": "确认存活与指纹" }]
 *
 * 安全：内置拒绝清单（格式化磁盘、关机、覆盖系统目录等），命中即跳过并记录。
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';

const argv = process.argv.slice(2);

/** 找一个能用的 bash：Windows 上裸 bash 可能指向未安装的 WSL，优先 Git Bash */
function findBash() {
  if (process.platform !== 'win32') return 'bash';
  const candidates = [];
  try {
    const git = execFileSync('where.exe', ['git'], { encoding: 'utf8' }).split(/\r?\n/).filter(Boolean)[0];
    if (git) candidates.push(path.join(path.dirname(path.dirname(git)), 'bin', 'bash.exe'));
  } catch {
    /* ignore */
  }
  candidates.push('C:\\Program Files\\Git\\bin\\bash.exe', 'E:\\git\\Git\\bin\\bash.exe');
  return candidates.find((c) => fs.existsSync(c)) ?? null;
}

const bashPath = findBash();
const hasBash = Boolean(bashPath);
const opt = (name, fallback = null) => {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? fallback : (argv[i + 1] ?? true);
};
const flag = (name) => argv.includes(`--${name}`);

const file = String(opt('file', 'scan.json'));
const target = opt('target', null);
const rate = Math.max(0.2, Number(opt('rate', 2)) || 2);
const timeoutMs = Math.max(1000, Number(opt('timeout', 15)) * 1000) || 15000;
const dryRun = flag('dry-run');
const outRoot = String(opt('out', path.join('results', new Date().toISOString().replace(/[:.]/g, '-'))));
// 熔断：连续 N 条命中拦截 / 429 就停手，余下条目跳过（--breaker 0 关闭）
const breakerN = Math.max(0, Number(opt('breaker', 3)) || 0);
const BLOCK_RE = /(?:\b429\b|too many requests|rate.?limit|resource_exhausted|too many attempts|请求过于频繁|访问受限|blocked by|access denied|captcha|验证码)/i;

const DENY = [
  /\bformat\b/i,
  /\bshutdown\b/i,
  /\breboot\b/i,
  /\bmkfs\b/i,
  /\bdd\s+if=/i,
  /rm\s+-rf\s+[\/\\]/i,
  /Remove-Item.*-Recurse.*[A-Za-z]:\\/i,
  />\s*(?:\/etc\/|[A-Za-z]:\\)/i,
  /:\(\)\s*\{.*\};:/,
];

function load() {
  if (!fs.existsSync(file)) {
    console.error(`找不到清单：${file}`);
    process.exit(2);
  }
  const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  let list;
  try { list = JSON.parse(raw); } catch (e) { console.error(`清单不是合法 JSON：${e.message}`); process.exit(2); }
  if (!Array.isArray(list) || !list.length) {
    console.error('清单必须是数组，且至少一条。');
    process.exit(2);
  }
  for (const [i, item] of list.entries()) {
    if (!item || typeof item.cmd !== 'string' || !item.cmd.trim()) {
      console.error(`第 ${i + 1} 条缺少 cmd`);
      process.exit(2);
    }
    if (!item.expect) console.warn(`第 ${i + 1} 条没有 expect（判据），结果无法自动判定`);
  }
  return list;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * 机械判定：只看 expect 与本次真实输出。
 * 支持 `a|b` 多选一、`exit:0`、`code:200`、`json`、`re:<regex>`、裸数字/子串。
 * 它不能替代模型 verdict：命中仍可能是假点，未命中仍可能是判据写错。
 */
function judgeExpect(expect, r) {
  if (expect === undefined || expect === null || expect === '') return { verdict: 'unverified', why: '无 expect' };
  if (r.error?.code === 'ETIMEDOUT' || r.signal) return { verdict: 'unverified', why: r.error?.code ?? r.signal };
  const text = `${r.stdout ?? ''}\n${r.stderr ?? ''}`;
  const exit = r.status === null || r.status === undefined ? '' : String(r.status);
  const alts = (Array.isArray(expect) ? expect : String(expect).split('|')).map((s) => String(s).trim()).filter(Boolean);
  for (const alt of alts) {
    const low = alt.toLowerCase();
    if ((low.startsWith('exit:') || low.startsWith('code:')) && exit === alt.split(':')[1].trim()) {
      return { verdict: 'hit', why: alt };
    }
    if (low === 'json') {
      try { JSON.parse(text.trim()); return { verdict: 'hit', why: 'json' }; } catch { /* not json */ }
      if (/application\/json/i.test(text)) return { verdict: 'hit', why: 'content-type json' };
      continue;
    }
    if (low.startsWith('re:')) {
      try { if (new RegExp(alt.slice(3), 'i').test(text)) return { verdict: 'hit', why: alt }; } catch { /* bad regex */ }
      continue;
    }
    if (text.toLowerCase().includes(low)) return { verdict: 'hit', why: alt };
  }
  if (exit === '') return { verdict: 'unverified', why: '无退出码' };
  if (exit !== '0') return { verdict: 'miss', why: `exit=${exit} 且输出未命中 expect` };
  return { verdict: 'miss', why: '输出未命中 expect' };
}

const list = load();
const interval = Math.round(1000 / rate);

if (!dryRun) fs.mkdirSync(outRoot, { recursive: true });

console.log(`清单：${file} · ${list.length} 条 · rate=${rate}/s（间隔 ${interval} ms）`);
if (target) console.log(`target 替换：TARGET → ${target}`);
if (dryRun) console.log('DRY-RUN：只打印，不执行\n');

const results = [];
let i = 0;
let consecutiveBlocked = 0;
const breaker = { tripped: false, after: null, threshold: breakerN, skipped: 0 };

for (const item of list) {
  i++;
  const name = String(item.name || `step-${String(i).padStart(2, '0')}`).replace(/[^\w.-]+/g, '-');
  const cmd = target ? item.cmd.split('TARGET').join(String(target)) : item.cmd;

  if (breaker.tripped) {
    console.log(`\n[${i}/${list.length}] ${name}  已跳过（熔断冷却中）`);
    results.push({ name, cmd, skipped: true, breaker: true, why: item.why ?? null, expect: item.expect ?? null });
    breaker.skipped++;
    continue;
  }

  const blocked = DENY.find((re) => re.test(cmd));

  if (blocked) {
    console.log(`\n[${i}/${list.length}] ${name}  已跳过（拒绝清单：${blocked}）`);
    results.push({ name, cmd, skipped: true, why: item.why ?? null, expect: item.expect ?? null });
    continue;
  }

  console.log(`\n[${i}/${list.length}] ${name}`);
  console.log(`  $ ${cmd}`);
  if (item.expect) console.log(`  expect: ${item.expect}`);

  if (dryRun) {
    results.push({ name, cmd, dryRun: true, why: item.why ?? null, expect: item.expect ?? null });
    continue;
  }

  const started = Date.now();
  // Windows cmd 不认单引号，会把 URL 弄坏；有 Git Bash 就用 bash -c 执行
  const r = hasBash
    ? spawnSync(bashPath, ['-c', cmd], { encoding: 'utf8', timeout: timeoutMs, maxBuffer: 8 * 1024 * 1024 })
    : spawnSync(cmd, { shell: true, encoding: 'utf8', timeout: timeoutMs, maxBuffer: 8 * 1024 * 1024 });
  const cost = Date.now() - started;

  const base = path.join(outRoot, `${String(i).padStart(2, '0')}-${name}`);
  fs.writeFileSync(`${base}.cmd.txt`, cmd + '\n', 'utf8');
  fs.writeFileSync(`${base}.out.txt`, r.stdout ?? '', 'utf8');
  fs.writeFileSync(`${base}.err.txt`, r.stderr ?? '', 'utf8');
  const meta = {
    name,
    cmd,
    expect: item.expect ?? null,
    why: item.why ?? null,
    exitCode: r.status,
    signal: r.signal ?? null,
    ms: cost,
    stdoutBytes: Buffer.byteLength(r.stdout ?? ''),
    stderrBytes: Buffer.byteLength(r.stderr ?? ''),
    timeout: r.error?.code === 'ETIMEDOUT' || false,
  };
  meta.auto = judgeExpect(item.expect, r);
  fs.writeFileSync(`${base}.meta.json`, JSON.stringify(meta, null, 2), 'utf8');
  results.push(meta);

  const head = (r.stdout ?? '').split('\n').filter(Boolean).slice(0, 2).join(' | ').slice(0, 120);
  console.log(`  → exit=${meta.exitCode} ${cost}ms auto=${meta.auto.verdict}(${meta.auto.why})  ${head ? head : '(无输出)'}`);

  if (BLOCK_RE.test(`${r.stdout ?? ''}\n${r.stderr ?? ''}`)) consecutiveBlocked++;
  else consecutiveBlocked = 0;
  if (breakerN > 0 && consecutiveBlocked >= breakerN) {
    breaker.tripped = true;
    breaker.after = name;
    console.log(`  !! 熔断：连续 ${consecutiveBlocked} 条命中拦截 / 429，余下条目跳过（--breaker 0 可关）`);
  }

  await sleep(interval);
}

if (!dryRun) {
  const summary = {
    file,
    target,
    rate,
    startedAt: new Date().toISOString(),
    total: results.length,
    ok: results.filter((r) => r.exitCode === 0).length,
    failed: results.filter((r) => r.exitCode !== undefined && r.exitCode !== 0).length,
    skipped: results.filter((r) => r.skipped).length,
    auto: {
      hit: results.filter((r) => r.auto?.verdict === 'hit').length,
      miss: results.filter((r) => r.auto?.verdict === 'miss').length,
      unverified: results.filter((r) => !r.auto || r.auto.verdict === 'unverified').length,
    },
    breaker,
    results,
  };
  fs.writeFileSync(path.join(outRoot, 'summary.json'), JSON.stringify(summary, null, 2), 'utf8');
  console.log(`\n完成：${summary.ok} 成功 / ${summary.failed} 失败 / ${summary.skipped} 跳过`);
  console.log(`机械判定：hit ${summary.auto.hit} / miss ${summary.auto.miss} / unverified ${summary.auto.unverified}`);
  if (breaker.tripped) console.log(`熔断：连续 ${breaker.threshold} 条拦截 / 429（止于 ${breaker.after}），跳过 ${breaker.skipped} 条`);
  console.log(`输出目录：${outRoot}`);
  console.log(`下一步：把 summary.json 与各条 .out.txt 交回会话，让模型做判定（deliver: verdict）`);
} else {
  console.log(`\nDRY-RUN 结束：${results.length} 条待执行`);
}
