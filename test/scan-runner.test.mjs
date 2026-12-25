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
  console.log('scan-runner: 3/3 通过（hit / miss / unverified）');
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
