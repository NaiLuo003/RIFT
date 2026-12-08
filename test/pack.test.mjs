#!/usr/bin/env node
/**
 * 技能包自测
 *
 *   node test/pack.test.mjs
 *
 * 覆盖：manifest 包解析与哈希校验、裸技能目录、导入/覆盖/跳过、标记文件与列表。
 *
 * @author wzzbl
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { readPack, importPack, listPacks } from '../lib/pack.js';

const made = [];
const tmp = (tag) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), `rift-pack-${tag}-`));
  made.push(d);
  return d;
};
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

function makePack(root, { corrupt = false } = {}) {
  const skillDir = path.join(root, 'skills', 'demo-skill');
  fs.mkdirSync(path.join(skillDir, 'scripts'), { recursive: true });
  const skill = '---\nname: demo-skill\ndescription: demo\n---\n\n# demo\n';
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), skill, 'utf8');
  const script = 'print("hi")\n';
  fs.writeFileSync(path.join(skillDir, 'scripts', 'run.py'), script, 'utf8');
  const manifest = {
    format: 1,
    kind: 'dsh-workflow-lite.workflow',
    workflow: { name: '演示包' },
    skills: [{
      name: 'demo-skill',
      files: [
        { path: 'SKILL.md', bytes: Buffer.byteLength(skill), sha256: corrupt ? 'deadbeef' : sha(Buffer.from(skill)) },
        { path: 'scripts/run.py', bytes: Buffer.byteLength(script), sha256: sha(Buffer.from(script)) },
      ],
    }],
  };
  fs.writeFileSync(path.join(root, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
}

try {
  const root = tmp('src');
  makePack(root);

  const pack = readPack(root);
  assert.equal(pack.format, 'manifest');
  assert.equal(pack.skills.length, 1);
  assert.equal(pack.skills[0].files.length, 2);
  assert.ok(pack.skills[0].files.every((f) => f.ok), '哈希应一致');

  const home = tmp('home');
  const r1 = importPack({ dir: root, home, into: 'claude' });
  assert.deepEqual(r1.imported, ['demo-skill']);
  assert.ok(fs.existsSync(path.join(home, 'skills', 'demo-skill', 'SKILL.md')), '技能文件应落盘');
  assert.ok(fs.existsSync(path.join(home, 'skills', 'demo-skill', 'scripts', 'run.py')), '子目录应一并复制');
  assert.ok(fs.existsSync(path.join(home, 'skills', 'demo-skill', '.rift-pack.json')), '应写包标记');
  const list = listPacks(home, 'claude');
  assert.equal(list.length, 1);
  assert.equal(list[0].files, 2, 'manifest 里的技能文件数');

  // 重复导入：包产物可覆盖
  const r2 = importPack({ dir: root, home, into: 'claude' });
  assert.deepEqual(r2.replaced, ['demo-skill'], '包产物应允许覆盖');

  // 同名但不是包产物：默认跳过
  const home2 = tmp('home2');
  fs.mkdirSync(path.join(home2, 'skills', 'demo-skill'), { recursive: true });
  fs.writeFileSync(path.join(home2, 'skills', 'demo-skill', 'SKILL.md'), 'mine', 'utf8');
  const r3 = importPack({ dir: root, home: home2, into: 'claude' });
  assert.equal(r3.skipped.length, 1, '非包产物应跳过');
  const r4 = importPack({ dir: root, home: home2, into: 'claude', force: true });
  assert.deepEqual(r4.replaced, ['demo-skill'], '--force 应覆盖');
  assert.match(fs.readFileSync(path.join(home2, 'skills', 'demo-skill', 'SKILL.md'), 'utf8'), /demo/);

  // 哈希不符：拒绝导入
  const bad = tmp('bad');
  makePack(bad, { corrupt: true });
  const home3 = tmp('home3');
  const r5 = importPack({ dir: bad, home: home3, into: 'claude' });
  assert.equal(r5.badHash.length, 1, '哈希不符应被拒');
  assert.equal(r5.imported.length, 0);
  assert.ok(!fs.existsSync(path.join(home3, 'skills', 'demo-skill')), '不应落盘');

  // 裸技能目录
  const bare = tmp('bare');
  fs.mkdirSync(path.join(bare, 'skills', 'bare-skill'), { recursive: true });
  fs.writeFileSync(path.join(bare, 'skills', 'bare-skill', 'SKILL.md'), '# bare\n', 'utf8');
  const bp = readPack(bare);
  assert.equal(bp.format, 'skills-dir');
  assert.equal(bp.skills[0].name, 'bare-skill');

  // dry-run 不写盘
  const home4 = tmp('home4');
  const r6 = importPack({ dir: root, home: home4, into: 'claude', dryRun: true });
  assert.deepEqual(r6.imported, ['demo-skill']);
  assert.ok(!fs.existsSync(path.join(home4, 'skills', 'demo-skill')), 'dry-run 不应写盘');

  console.log('pack: 8/8 通过（解析 / 哈希 / 导入 / 覆盖 / 跳过 / 拒导入 / 裸目录 / dry-run）');
} finally {
  for (const d of made) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* 忽略 */ } }
}
