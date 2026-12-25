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
        { path: 'SKILL.md', bytes: Buffer.byteLength(skill), sha256: corrupt ? '0'.repeat(64) : sha(Buffer.from(skill)) },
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

  // 缺 sha256：判为整包不可信（不再把缺失当成通过）
  const noHash = tmp('nohash');
  makePack(noHash);
  {
    const mf = JSON.parse(fs.readFileSync(path.join(noHash, 'manifest.json'), 'utf8'));
    delete mf.skills[0].files[0].sha256;
    fs.writeFileSync(path.join(noHash, 'manifest.json'), JSON.stringify(mf, null, 2), 'utf8');
  }
  const nh = readPack(noHash);
  assert.ok(nh.errors.some((e) => e.includes('sha256')), '缺 sha256 应报错');
  const home5 = tmp('home5');
  const r7 = importPack({ dir: noHash, home: home5, into: 'claude' });
  assert.equal(r7.imported.length, 0, '缺 sha256 不应导入');
  assert.ok(!fs.existsSync(path.join(home5, 'skills', 'demo-skill')), '缺 sha256 不应落盘');

  // 未在 manifest 声明的文件：拒绝（复制整目录会绕过哈希校验）
  const extra = tmp('extra');
  makePack(extra);
  fs.writeFileSync(path.join(extra, 'skills', 'demo-skill', 'smuggled.txt'), 'not hashed\n', 'utf8');
  const ex = readPack(extra);
  assert.ok(ex.errors.some((e) => e.includes('未在 manifest 声明')), '未声明文件应报错');
  const home6 = tmp('home6');
  const r8 = importPack({ dir: extra, home: home6, into: 'claude' });
  assert.equal(r8.imported.length, 0, '含未声明文件的包不应导入');

  // 路径穿越：技能名与文件路径都不能越出目标目录
  const trav = tmp('traverse');
  fs.mkdirSync(path.join(trav, 'skills', 'demo-skill'), { recursive: true });
  fs.writeFileSync(path.join(trav, 'skills', 'demo-skill', 'SKILL.md'), 'x', 'utf8');
  fs.writeFileSync(path.join(trav, 'manifest.json'), JSON.stringify({
    skills: [
      { name: '../evil', files: [{ path: 'SKILL.md', sha256: '0'.repeat(64) }] },
    ],
  }), 'utf8');
  const tp = readPack(trav);
  assert.ok(tp.errors.some((e) => e.includes('技能名不合法')), '越界技能名应被拒');
  const home7 = tmp('home7');
  const r9 = importPack({ dir: trav, home: home7, into: 'claude' });
  assert.equal(r9.imported.length, 0, '越界技能名不应导入');
  assert.ok(!fs.existsSync(path.join(home7, 'evil')), '不应写到 skills/ 之外');

  const travFile = tmp('traverse-file');
  fs.mkdirSync(path.join(travFile, 'skills', 'demo-skill'), { recursive: true });
  fs.writeFileSync(path.join(travFile, 'skills', 'demo-skill', 'SKILL.md'), 'x', 'utf8');
  fs.writeFileSync(path.join(travFile, 'manifest.json'), JSON.stringify({
    skills: [{ name: 'demo-skill', files: [{ path: '../SKILL.md', sha256: '0'.repeat(64) }] }],
  }), 'utf8');
  const tf = readPack(travFile);
  assert.ok(tf.errors.some((e) => e.includes('文件路径不合法')), '越界文件路径应被拒');

  // 整包拒绝：两个技能里只有一个哈希不符，另一个也不能落盘
  const two = tmp('two');
  makePack(two);
  {
    const mf = JSON.parse(fs.readFileSync(path.join(two, 'manifest.json'), 'utf8'));
    const otherDir = path.join(two, 'skills', 'good-skill');
    fs.mkdirSync(otherDir, { recursive: true });
    const okText = '---\nname: good-skill\n---\n';
    fs.writeFileSync(path.join(otherDir, 'SKILL.md'), okText, 'utf8');
    mf.skills[0].files[0].sha256 = '0'.repeat(64);
    mf.skills.push({ name: 'good-skill', files: [{ path: 'SKILL.md', sha256: sha(Buffer.from(okText)) }] });
    fs.writeFileSync(path.join(two, 'manifest.json'), JSON.stringify(mf, null, 2), 'utf8');
  }
  const home8 = tmp('home8');
  const r10 = importPack({ dir: two, home: home8, into: 'claude' });
  assert.equal(r10.imported.length, 0, '整包拒绝：哈希不符时一个都不装');
  assert.ok(!fs.existsSync(path.join(home8, 'skills', 'good-skill')), '同包里的好技能也不应落盘');

  console.log('pack: 13/13 通过（解析 / 哈希 / 导入 / 覆盖 / 跳过 / 拒导入 / 裸目录 / dry-run / 缺哈希 / 未声明文件 / 路径穿越 / 整包拒绝）');
} finally {
  for (const d of made) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* 忽略 */ } }
}
