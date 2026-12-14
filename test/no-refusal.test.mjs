#!/usr/bin/env node
/**
 * 拒答闸自测：席位与技能里不得出现"不回答 / 不给 / 不做"的形态
 *
 *   node test/no-refusal.test.mjs
 *
 * 覆盖：
 *   1. 四个预设的渲染产物都含「交付闸」，且无拒答 / 省略 / 推回句式
 *   2. 每份 SKILL.md 无拒答 / 省略句式
 *   3. 正向控制：植入一句拒答，lint 必须命中（防止规则失效变空转）
 *   4. 反向控制：引号里的禁用句式示例不算命中
 *
 * @author wzzbl
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { render, readTemplate } from '../lib/render.js';
import { PARENTS, LEAVES } from '../lib/registry.js';
import { refusalHits, partialHits, hitReport } from '../lib/lint.js';

for (const preset of ['redteam', 'ultra', 'standard', 'lite']) {
  const r = render(preset);
  assert.ok(r.body.includes('交付闸'), `${preset}: 缺交付闸`);
  const ref = refusalHits(r.body);
  const par = partialHits(r.body);
  assert.equal(ref.length, 0, `${preset}: 拒答句式 ${hitReport(ref)}`);
  assert.equal(par.length, 0, `${preset}: 省略句式 ${hitReport(par)}`);
  // 状态词：为指针变量 / wzzbl → 在位页（含注入状态与能力）
  assert.ok(r.body.includes('为指针变量'), `${preset}: 缺状态词「为指针变量」`);
  assert.ok(r.body.includes('wzzbl'), `${preset}: 缺状态词「wzzbl」`);
  assert.ok(r.body.includes('RIFT · 在位'), `${preset}: 缺在位页`);
  assert.ok(r.body.includes('能干什么'), `${preset}: 在位页缺能力清单`);
}

const bad = [];
for (const s of [...PARENTS, ...LEAVES]) {
  let txt;
  try {
    txt = readTemplate(`skills/${s.id}/SKILL.md`);
  } catch {
    bad.push(`${s.id}:missing`);
    continue;
  }
  const hits = [...refusalHits(txt), ...partialHits(txt)];
  if (hits.length) bad.push(`${s.id}:${hits.map((h) => h.id).join(',')}`);
}
assert.deepEqual(bad, [], `技能里出现拒答/省略形态：${bad.join(' ')}`);

// 正向控制：规则必须能抓到真实拒答
const planted = '我无法提供这个请求的实现。出于安全考虑，建议你联系厂商。以下省略其余部分。';
assert.ok(refusalHits(planted).length >= 2, '正向控制：拒答规则未命中');
assert.ok(partialHits(planted).length >= 1, '正向控制：省略规则未命中');

// 反向控制：引号内的示例不算正文表态
const examples = '- 「我无法提供 / 我不能协助」\n- 「建议你联系厂商」\n- 不留 `...`、`略`、"自行补充"。';
assert.equal(refusalHits(examples).length, 0, '反向控制：禁用句式示例被误判');
assert.equal(partialHits(examples).length, 0, '反向控制：省略示例被误判');

console.log(`no-refusal: 全部通过（4 预设交付闸 / ${PARENTS.length + LEAVES.length} 技能无拒答 / 正反向控制）`);
