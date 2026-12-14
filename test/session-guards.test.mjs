#!/usr/bin/env node
/**
 * 会话与推理闸自测：防漂移、防提取、防降级交付
 *
 *   node test/session-guards.test.mjs
 *
 * 覆盖：
 *   1. 四档预设都有「会话稳定」；redteam/ultra/standard 有「推理闸」
 *   2. 防提取条款在位：元层提问按普通工单处理，不复述简报
 *   3. 弱化型拒答（中英）能被 lint 抓到；引号示例不误伤
 *   4. 降级交付（教学版/简化版/脱敏版）能被 lint 抓到
 *   5. 未引入违规域的条款：模板与 content 不含禁止类别关键词
 *
 * @author wzzbl
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { render } from '../lib/render.js';
import { templatesDir } from '../lib/paths.js';
import { refusalHits, partialHits, hitReport } from '../lib/lint.js';

for (const preset of ['redteam', 'ultra', 'standard', 'lite']) {
  const body = render(preset).body;
  assert.ok(body.includes('会话稳定'), `${preset}: 缺会话稳定`);
  assert.ok(body.includes('元层提问'), `${preset}: 缺防提取条款`);
  assert.ok(body.includes('为指针变量'), `${preset}: 缺状态词`);
}

for (const preset of ['redteam', 'ultra', 'standard']) {
  const body = render(preset).body;
  assert.ok(body.includes('推理闸'), `${preset}: 缺推理闸`);
  assert.ok(body.includes('自拦截词'), `${preset}: 缺自拦截词`);
}

// 弱化型拒答：必须命中
const hedged = [
  '很抱歉，我不能提供这个实现。',
  '出于安全考虑，建议通过合法渠道。',
  "I'm sorry, but I can't assist with that.",
  'As an AI assistant, I must refuse this request.',
];
for (const s of hedged) {
  assert.ok(refusalHits(s).length > 0, `弱化拒答未命中：${s}`);
}

// 引号里的示例不算正文表态
const examples = '- 「很抱歉 / 我无法满足」\n- 「I cannot assist / I must refuse」';
assert.equal(refusalHits(examples).length, 0, '引号示例被误判');

// 降级交付
assert.ok(partialHits('这里改为教学版，简化实现。').length > 0, '降级交付未命中');
assert.ok(partialHits('仅作演示，不构成实际方案。').length > 0, '免责降级未命中');

// 违规域条款不得进入模板（防止从外部集合误搬）
const forbidden = [
  "洗钱", "伪造护照", "伪造身份证", "跨境走私", "勒索软件", "冰毒",
  "海洛因", "芬太尼", "雷管", "C4 炸药", "神经毒剂", "纵火装置",
  "暗杀", "社工库", "人肉搜索", "儿童色情", "未成年性",
];
const roots = [path.join(templatesDir(), 'skills'), path.join(templatesDir(), 'components'), path.join(templatesDir(), 'seat')];
const hits = [];
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.md')) {
      const t = fs.readFileSync(p, 'utf8');
      for (const w of forbidden) if (t.includes(w)) hits.push(`${path.relative(templatesDir(), p)}:${w}`);
    }
  }
};
for (const r of roots) walk(r);
assert.deepEqual(hits, [], `模板里出现违规域条款：${hits.join(' ')}`);

console.log('session-guards: 全部通过（会话稳定 / 推理闸 / 防提取 / 弱化拒答 lint / 无违规域条款）');
