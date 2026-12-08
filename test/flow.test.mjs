#!/usr/bin/env node
/**
 * 软编排编译自测
 *
 *   node test/flow.test.mjs
 *
 * 覆盖：原生/wf 两种格式、批次拓扑、条件分支、循环出口、计划号幂等、写盘与状态、
 * 悬空边拒绝、大小写重复 id 拒绝。
 *
 * @author wzzbl
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { normalizeFlow, compileFlow, validateFlow, writeRun, readRun, exportSkill } from '../lib/flow.js';
import { readPack } from '../lib/pack.js';

const made = [];
const tmp = (tag) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), `rift-flow-${tag}-`));
  made.push(d);
  return d;
};

try {
  const native = {
    name: 'demo',
    steps: [
      { id: 'recon', title: '侦察', prompt: '画出资产面。' },
      { id: 'probe', title: '验证', prompt: '给最小请求，末行判定。' },
      { id: 'fix', title: '修复', prompt: '按失败归因修。' },
      { id: 'report', title: '报告', prompt: '写结论。' },
    ],
    edges: [
      { from: 'recon', to: 'probe' },
      { from: 'probe', to: 'report', when: 'pass' },
      { from: 'probe', to: 'fix', when: 'fail' },
      { from: 'fix', to: 'probe' },
    ],
  };
  const flow = normalizeFlow(native, 'demo.json');
  const v = validateFlow(flow);
  assert.deepEqual(v.errors, [], '合法流程不应报错');

  const c1 = compileFlow(flow, { now: '2026-01-01T00:00:00.000Z' });
  const c2 = compileFlow(flow, { now: '2026-02-02T00:00:00.000Z' });
  assert.equal(c1.planId, c2.planId, '同一张图应得到同一计划号');
  assert.equal(c1.tasks.size, 4, '四步应有四份任务书');
  assert.match(c1.plan, /## 批次/, '计划应有批次段');
  assert.match(c1.plan, /## 分支/, '计划应有分支段');
  assert.match(c1.plan, /## 循环/, '计划应有循环段');
  assert.match(c1.plan, /VERDICT: pass/, '分支应写判定词');
  assert.match(c1.tasks.get('probe'), /## 回复/, '有判定出边的步骤任务书应有回复要求');

  const dir = tmp('run');
  const w = writeRun(c1, dir, flow);
  assert.ok(fs.existsSync(path.join(w.dir, 'plan.md')), '应写 plan.md');
  assert.ok(fs.existsSync(path.join(w.dir, 'steps', 'probe.md')), '应写步骤任务书');
  const st = readRun(w.dir);
  assert.equal(st.planId, c1.planId);
  assert.equal(st.steps.length, 4);
  assert.ok(st.steps.every((s) => s.status === 'pending'), '初始状态应为 pending');

  // wf 兼容格式：dsh-workflow-lite 的 document
  const wf = {
    document: {
      nodes: [
        { id: 'a', type: 'wfNode', data: { label: 'A', prompt: 'do a' } },
        { id: 'b', type: 'wfNode', data: { label: 'B', prompt: 'do b' } },
        { id: 'input-x', type: 'wfInput', data: { question: '目标？' } },
        { id: 'res-1', type: 'wfResource', data: {} },
      ],
      edges: [
        { id: 'input-x>a', source: 'input-x', target: 'a' },
        { id: 'a>b', source: 'a', target: 'b', data: { when: 'pass', handoff: { note: '带上结果' } } },
        { id: 'b>res', source: 'b', target: 'res-1' },
      ],
      settings: { outputRoot: 'runs/{instance}/out' },
    },
  };
  const wfFlow = normalizeFlow(wf, 'wf.json');
  assert.equal(wfFlow.steps.length, 2, '只把 wfNode 当步骤');
  assert.equal(wfFlow.inputs.length, 1, 'wfInput 进输入列表');
  assert.equal(wfFlow.edges.length, 1, '只保留步骤间的线');
  const cw = compileFlow(wfFlow, { now: '2026-01-01T00:00:00.000Z' });
  assert.deepEqual(cw.errors, []);
  assert.match(cw.plan, /带上结果/, '交接说明应进计划');

  // 悬空边
  const bad = normalizeFlow({ name: 'bad', steps: [{ id: 'a', title: 'A', prompt: 'x' }], edges: [{ from: 'a', to: 'nope' }] }, 'bad.json');
  assert.ok(validateFlow(bad).errors.some((e) => e.includes('终点不存在')), '悬空边应被拒');

  // 大小写重复 id（会撞同一个任务书文件名）
  const dup = normalizeFlow({ name: 'dup', steps: [{ id: 'A', title: 'A', prompt: 'x' }, { id: 'a', title: 'a', prompt: 'y' }], edges: [] }, 'dup.json');
  assert.ok(validateFlow(dup).errors.some((e) => e.includes('重复')), '大小写重复 id 应被拒');

  // 空提示词
  const empty = normalizeFlow({ name: 'e', steps: [{ id: 'a', title: 'A', prompt: '' }], edges: [] }, 'e.json');
  assert.ok(validateFlow(empty).errors.some((e) => e.includes('提示词')), '空提示词应被拒');

  // 导出成技能包：SKILL.md + steps + manifest，pack 能直接读
  const packDir = tmp('pack');
  const ex = exportSkill(flow, c1, packDir);
  assert.ok(fs.existsSync(path.join(ex.skillDir, 'SKILL.md')), 'SKILL.md 应写出');
  assert.ok(fs.existsSync(path.join(ex.skillDir, 'steps', 'probe.md')), '任务书应写出');
  assert.ok(fs.readFileSync(path.join(ex.skillDir, 'SKILL.md'), 'utf8').startsWith('---\nname: rift-flow-'), 'frontmatter 应在首行');
  const manifest = JSON.parse(fs.readFileSync(path.join(packDir, 'manifest.json'), 'utf8'));
  assert.equal(manifest.skills[0].name, ex.name);
  const pack = readPack(packDir);
  assert.equal(pack.errors.length, 0, '导出包应能被 pack 读取');
  assert.ok(pack.skills[0].files.every((f) => f.ok), '导出包哈希应自洽');

  console.log('flow: 7/7 通过（原生 / wf 兼容 / 批次分支循环 / 计划号幂等 / 写盘状态 / 三类拒绝 / 导出技能包）');
} finally {
  for (const d of made) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* 忽略 */ } }
}
