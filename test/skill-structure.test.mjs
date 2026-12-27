#!/usr/bin/env node
/**
 * 技能结构闸：生成物是否还保持着"常驻轻、正文有内容、细节进 references"的形状
 *
 *   node test/skill-structure.test.mjs
 *
 * 断言：
 *   1. 每个 SKILL.md 的 description ≤180 字符，且不含关键词堆（触发词）/元指令（按三拍执行）
 *   2. metadata.keys 存在（关键词只在 metadata，不进常驻描述）
 *   3. 叶子描述总字符 ≤6500（常驻预算）
 *   4. 不再出现全局契约样板（## 口径 / ## 交付检查）——那些只该在席位稿里
 *   5. CORE_SKILLS 每份正文有决策/手法/判定之一；声明的 references 在模板里存在且被正文引用
 *   6. 档位语义：all=叶子、parents=父、none=空；父技能不在默认池
 *
 * @author wzzbl
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PARENTS, LEAVES, NORMALIZER, CORE_SKILLS, skillPool } from '../lib/registry.js';
import { templatesDir } from '../lib/paths.js';

const root = path.join(templatesDir(), 'skills');
const read = (id, rel = 'SKILL.md') => fs.readFileSync(path.join(root, id, rel), 'utf8');
const descOf = (text) => text.match(/^description:\s*(.*)$/m)?.[1] ?? '';

const problems = [];
const check = (cond, msg) => {
  if (!cond) problems.push(msg);
};

// 1/2. frontmatter 形状
let leafDescChars = 0;
for (const s of [...PARENTS, ...LEAVES]) {
  const text = read(s.id);
  const desc = descOf(text);
  check(desc.length > 0, `${s.id}: 缺 description`);
  check(desc.length <= 180, `${s.id}: description ${desc.length} 字符（上限 180）`);
  check(!/触发词|按三拍执行|先生成/.test(desc), `${s.id}: description 含关键词堆或元指令`);
  check(/^metadata:/m.test(text) && /^\s+keys:/m.test(text), `${s.id}: 缺 metadata.keys`);
  check(/^\s+author:/m.test(text), `${s.id}: 缺 metadata.author`);
  if (LEAVES.includes(s)) leafDescChars += desc.length;
}

// 3. 常驻预算
check(leafDescChars <= 6500, `叶子 description 合计 ${leafDescChars} 字符（上限 6500）`);

// 4. 全局契约不进技能正文
for (const s of [...PARENTS, ...LEAVES]) {
  const text = read(s.id);
  check(!/^## 口径$/m.test(text), `${s.id}: 正文重复了席位的「口径」段`);
  check(!/^## 交付检查$/m.test(text), `${s.id}: 正文重复了席位的「交付检查」段`);
}

// 5. 核心技能正文与 references
for (const id of CORE_SKILLS) {
  const text = read(id);
  check(/^## (决策表|手法|判定)/m.test(text), `${id}: 缺决策/手法/判定段`);
  const leaf = LEAVES.find((l) => l.id === id);
  for (const ref of leaf?.refs ?? []) {
    const f = path.join(root, id, 'references', ref);
    check(fs.existsSync(f), `${id}: 缺 references/${ref}`);
    check(text.includes(`references/${ref}`), `${id}: 正文没有指向 references/${ref}`);
  }
}

// refs 只允许出现在声明过它的技能目录里
for (const l of LEAVES) {
  const dir = path.join(root, l.id, 'references');
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) {
    check((l.refs ?? []).includes(f), `${l.id}: references/${f} 未在 registry 声明`);
  }
}

// 6. 档位语义
assert.equal(skillPool('all').length, LEAVES.length, 'all 应只含叶子');
assert.equal(skillPool('leaves').length, LEAVES.length, 'leaves 是 all 的别名');
assert.equal(skillPool('parents').length, PARENTS.length, 'parents 只含父技能');
assert.equal(skillPool('none').length, 0, 'none 应为空');
assert.ok(!skillPool('all').some((s) => PARENTS.includes(s)), '默认池不应含父技能');

// 7. 技能正文用「作业四步」，不再用「三拍」
for (const s of [...PARENTS, ...LEAVES]) {
  const text = read(s.id);
  check(text.includes('## 作业四步'), `${s.id}: 缺「作业四步」`);
  for (const k of ['定位', '最小动作', '判定', '换路']) {
    check(new RegExp(`\\*\\*${k}\\*\\*`).test(text), `${s.id}: 四步缺「${k}」`);
  }
  check(!/^## 三拍$/m.test(text), `${s.id}: 仍在用「三拍」`);
}

// 8. 口语归一表：id 必须是叶子，且覆盖全部叶子
const leafIds = new Set(LEAVES.map((l) => l.id));
for (const [say, id] of NORMALIZER) {
  check(leafIds.has(id), `normalizer: 「${say}」→ ${id} 不是叶子`);
}
for (const l of LEAVES) {
  check(NORMALIZER.some(([, id]) => id === l.id), `normalizer: 叶子 ${l.id} 没有口语入口`);
}

if (problems.length) {
  console.error(`skill-structure: ${problems.length} 项未通过`);
  for (const p of problems.slice(0, 40)) console.error(`  ! ${p}`);
  if (problems.length > 40) console.error(`  … 另有 ${problems.length - 40} 项`);
  process.exitCode = 1;
} else {
  console.log('skill-structure: 全部通过（描述预算 / metadata.keys / 无样板重复 / 正文与 references / 档位语义）');
}
