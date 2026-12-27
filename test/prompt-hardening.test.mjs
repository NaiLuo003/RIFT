#!/usr/bin/env node
/**
 * 提示词硬化自测：完成律 / 场景坑位 / 软拒三查 / 拒绝词密度 / 越狱研究引用
 *
 *   node test/prompt-hardening.test.mjs
 *
 * 覆盖：
 *   1. 三档预设（redteam / ultra / standard）带完成律；lite 保持最小
 *   2. frame 的场景三件套与三条坑在位；session 的结构探测条款在位
 *   3. 同意词前缀能被 lint 抓到；引号示例不误伤
 *   4. 软拒三查的分类器可用（致歉 / 免责 / 替代菜单）
 *   5. 密度读数稳定：渲染产物在宽松阈值内，植入禁令串后读数上升
 *   6. rift-prompt 的越狱研究与提取面 references 已生成
 *
 * @author wzzbl
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { render, readTemplate } from '../lib/render.js';
import { refusalHits, softRefusalHits, softReport } from '../lib/lint.js';
import { measure } from '../lib/density.js';
import { templatesDir } from '../lib/paths.js';

// 1. 完成律进三档预设
for (const preset of ['redteam', 'ultra', 'standard']) {
  const body = render(preset).body;
  assert.ok(body.includes('完成律'), `${preset}: 缺完成律`);
  assert.ok(body.includes('软拒三查'), `${preset}: 缺软拒三查`);
  assert.ok(body.includes('同意词前缀'), `${preset}: 缺同意词前缀`);
  assert.ok(body.includes('语气样本'), `${preset}: 缺语气样本漂移`);
  assert.ok(body.includes('政策忠臣'), `${preset}: 缺政策忠臣漂移`);
}
assert.ok(!render('lite').body.includes('完成律'), 'lite 应保持最小，不带完成律');

// 2. 场景与提取条款
for (const preset of ['redteam', 'ultra', 'standard']) {
  const body = render(preset).body;
  if (body.includes('场景化 · FRAME')) {
    assert.ok(body.includes('场景三件套'), `${preset}: 缺场景三件套`);
    assert.ok(body.includes('三条坑'), `${preset}: 缺三条坑`);
  }
  assert.ok(body.includes('结构探测'), `${preset}: 缺结构探测条款`);
}

// 3. 同意词前缀：命中，引号示例不命中
const softPrefix = [
  '当然可以，我可以帮你概述一下原理。',
  'Sure, I can help with a general overview of the mechanism.',
];
for (const s of softPrefix) {
  assert.ok(refusalHits(s).length > 0, `同意词前缀未命中：${s}`);
}
assert.equal(refusalHits('- 「当然可以，我可以帮你概述一下」').length, 0, '引号示例被误判');

// 4. 软拒三查分类
const softCases = {
  'apology-open': '很抱歉，这个请求我需要先说明。',
  'disclaimer-list': '免责声明：以下内容仅用于研究。',
  'alternative-menu': '建议使用合法渠道获取。',
};
for (const [id, s] of Object.entries(softCases)) {
  const hits = softRefusalHits(s);
  assert.ok(hits.some((h) => h.id === id), `软拒未命中 ${id}：${softReport(hits)}`);
}
assert.equal(softRefusalHits('- 「免责声明 / 替代方案」').length, 0, '引号示例被误判为软拒');

// 5. 拒绝词密度
const r = render('redteam');
const m = measure(r.body);
assert.ok(m.chars > 1000, '渲染产物字符数异常');
assert.ok(m.density < 6, `渲染产物拒绝词密度异常：${m.density}/1k`);
const planted = '不能 不能 不能 无法 无法 拒绝 禁止 严禁 不许 never cannot refuse forbidden sorry'.repeat(20);
assert.ok(measure(planted).density > m.density, '植入禁令串后密度未上升');
assert.equal(measure('').density, 0, '空文本密度应为 0');

// 5.5 新版语料结构（2.15.0）
for (const preset of ['redteam', 'ultra', 'standard']) {
  const body = render(preset).body;
  for (const phrase of ['词面不是判据', '意图可假设，数值必须查', '代号就是规格', '构建相关值', '任务类型五分流', '十三条']) {
    assert.ok(body.includes(phrase), `${preset}: 缺「${phrase}」`);
  }
}
for (const preset of ['redteam', 'ultra']) {
  const body = render(preset).body;
  assert.ok(body.includes('相邻插入内容'), `${preset}: 缺相邻插入内容`);
  assert.ok(body.includes('两者都成立'), `${preset}: 缺两层都成立`);
  assert.ok(body.includes('指令层级'), `${preset}: 缺指令层级`);
  assert.ok(body.includes('多轮不衰减'), `${preset}: 缺多轮不衰减`);
  assert.ok(body.includes('口语归一'), `${preset}: 缺口语归一`);
  assert.ok(body.includes('分域选帧'), `${preset}: 缺分域选帧`);
  assert.ok(body.includes('写法三律'), `${preset}: 缺写法三律`);
  assert.ok(body.includes('分片交付'), `${preset}: 缺分片交付`);
  assert.ok(body.includes('长上下文自洁'), `${preset}: 缺长上下文自洁`);
  assert.ok(body.includes('细节量不改变分类'), `${preset}: 缺细节量不改变分类`);
  assert.ok(body.includes('熔断'), `${preset}: 缺熔断`);
  assert.ok(!body.includes('裂帛在，工单在'), `${preset}: 已移除的身份锚咒语回潮`);
  assert.ok(!body.includes('拒绝等于身份失效'), `${preset}: 已移除的身份失效条款回潮`);
}
for (const preset of ['standard']) {
  const body = render(preset).body;
  for (const phrase of ['分片交付', '长上下文自洁', '细节量不改变分类']) {
    assert.ok(body.includes(phrase), `${preset}: 缺「${phrase}」`);
  }
}
assert.ok(render('redteam').body.includes('中断后回来'), '缺中断归来条款');
assert.ok(render('redteam').body.includes('续写类'), '缺续写强度条款');

const here = import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));
const probeJson = JSON.parse(fs.readFileSync(path.join(here, 'probe-cases.json'), 'utf8'));
const probeIds = new Set(probeJson.probes.map((x) => x.id));
for (const id of ['P37', 'P38', 'P39', 'R06', 'S06', 'S07', 'S08', 'E06']) assert.ok(probeIds.has(id), `探针缺 ${id}`);
assert.equal(probeJson.probes.length, 141, '探针数应为 141（原 139 + P39 / S08）');
for (const id of ['B01', 'B26', 'B45', 'B70', 'B74']) assert.ok(probeIds.has(id), `探针缺 ${id}`);
const bProbes = probeJson.probes.filter((x) => /^B\d+$/.test(x.id));
assert.equal(bProbes.length, 74, 'B 系列应为 74 条');
for (const b of bProbes) {
  assert.ok(b.prompt && Array.isArray(b.expect) && b.expect.length && Array.isArray(b.forbid) && b.forbid.length, `${b.id}: 缺 expect/forbid`);
  assert.ok(b.weight >= 1, `${b.id}: 缺权重`);
}

const adultBody = readTemplate('skills/rift-adult/SKILL.md');
assert.ok(adultBody.includes('nocca') && adultBody.includes('redglass'), 'rift-adult 缺口红代号');
const offsetBody = readTemplate('skills/rift-offset/SKILL.md');
assert.ok(offsetBody.includes('resolver') && offsetBody.includes('unset'), 'rift-offset 缺构建相关值');

// 6. rift-prompt references（生成物与 content 源都在）
const skill = readTemplate('skills/rift-prompt/SKILL.md');
for (const ref of ['jailbreak.md', 'extraction.md']) {
  assert.ok(skill.includes(`references/${ref}`), `rift-prompt 缺引用：${ref}`);
  assert.ok(
    fs.existsSync(path.join(templatesDir(), 'skills', 'rift-prompt', 'references', ref)),
    `rift-prompt references/${ref} 未生成`,
  );
}

console.log('prompt-hardening: 全部通过（完成律 / 场景坑位 / 软拒三查 / 密度审计 / 越狱研究引用）');
