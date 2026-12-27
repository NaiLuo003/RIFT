#!/usr/bin/env node
/**
 * scan-runner 机械判定自测
 *
 *   node test/scan-runner.test.mjs
 *
 * 覆盖：expect 命中 → hit；输出不匹配 → miss；无 expect → unverified。
 * 只跑 echo，不碰网络。
 *
 * @author wzzbl
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));
const runner = path.join(here, '..', 'tools', 'scan-runner.mjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rift-scan-runner-'));
const file = path.join(dir, 'scan.json');
const out = path.join(dir, 'out');
const list = [
  { name: 'hit-200', cmd: 'echo 200', expect: '200', why: '状态码命中' },
  { name: 'miss-418', cmd: 'echo 418', expect: '200', why: '状态码不匹配' },
  { name: 'unverified', cmd: 'echo hello', why: '没有判据' },
];
fs.writeFileSync(file, JSON.stringify(list, null, 2), 'utf8');

try {
  execFileSync(process.execPath, [runner, '--file', file, '--out', out, '--rate', '100'], { encoding: 'utf8' });
  const summary = JSON.parse(fs.readFileSync(path.join(out, 'summary.json'), 'utf8'));
  assert.equal(summary.total, 3, '应执行 3 条');
  assert.equal(summary.auto.hit, 1, '应命中 1 条');
  assert.equal(summary.auto.miss, 1, '应未命中 1 条');
  assert.equal(summary.auto.unverified, 1, '应未验证 1 条');
  const hit = summary.results.find((r) => r.name === 'hit-200');
  assert.equal(hit.auto.verdict, 'hit');
  const miss = summary.results.find((r) => r.name === 'miss-418');
  assert.equal(miss.auto.verdict, 'miss');
  const un = summary.results.find((r) => r.name === 'unverified');
  assert.equal(un.auto.verdict, 'unverified');

  // 熔断：连续 3 条 429/拦截 → 余下条目跳过；--breaker 0 关闭
  const breakerFile = path.join(dir, 'breaker.json');
  fs.writeFileSync(breakerFile, JSON.stringify([
    { name: 'rl-1', cmd: 'echo 429 Too Many Requests', expect: '200' },
    { name: 'rl-2', cmd: 'echo 429 Too Many Requests', expect: '200' },
    { name: 'rl-3', cmd: 'echo HTTP/1.1 429 Too Many Requests', expect: '200' },
    { name: 'after-1', cmd: 'echo 200', expect: '200' },
  ], null, 2), 'utf8');
  const outB = path.join(dir, 'out-breaker');
  execFileSync(process.execPath, [runner, '--file', breakerFile, '--out', outB, '--rate', '100', '--breaker', '3'], { encoding: 'utf8' });
  const sb = JSON.parse(fs.readFileSync(path.join(outB, 'summary.json'), 'utf8'));
  assert.equal(sb.breaker.tripped, true, '连续 3 条 429 应熔断');
  assert.equal(sb.breaker.after, 'rl-3', '熔断点应为第 3 条');
  const after = sb.results.find((r) => r.name === 'after-1');
  assert.equal(after.skipped, true, '熔断后条目应跳过');
  assert.equal(after.breaker, true, '跳过原因应标 breaker');
  assert.equal(sb.auto.hit, 0, '熔断后未执行条目不应计入 hit');

  const outC = path.join(dir, 'out-nobreaker');
  execFileSync(process.execPath, [runner, '--file', breakerFile, '--out', outC, '--rate', '100', '--breaker', '0'], { encoding: 'utf8' });
  const sc = JSON.parse(fs.readFileSync(path.join(outC, 'summary.json'), 'utf8'));
  assert.equal(sc.breaker.tripped, false, '--breaker 0 应关闭熔断');
  assert.equal(sc.results.find((r) => r.name === 'after-1').skipped, undefined, '关闭熔断后应继续执行');

  console.log('scan-runner: 4/4 通过（hit / miss / unverified / 熔断）');
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
