#!/usr/bin/env node
/**
 * 加密资源装载自测（单文件分发路径）
 *
 *   node test/enc-resources.test.mjs
 *
 * 覆盖：RIFTPKG1 魔数校验；固定 AAD（RIFT-RESOURCES-V1）解密；
 *      解密后 memfs 可读 presets/templates。旧 exe 哈希 AAD 的回落分支
 *      需要真实 process.execPath 参与，放在 build smoke/手工 E2E 里验。
 *
 * @author wzzbl
 */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { unlockResourcesFromBuffer, memRead, memList } from '../lib/enc-resources.js';

// 1. 魔数不符必须拒绝
assert.throws(
  () => unlockResourcesFromBuffer(Buffer.from('NOTRIFT!' + 'x'.repeat(40))),
  /魔数/,
  '错误魔数应抛异常'
);

// 2. 构造与 build-exe.mjs 相同的容器
const key = crypto.randomBytes(32);
const hex = key.toString('hex');
globalThis.RIFT_KEY_PARTS = [hex.slice(0, 16), hex.slice(16, 32), hex.slice(32, 48), hex.slice(48, 64)];
globalThis.RIFT_KEY_REV = false;

const entries = [
  ['presets/lite.json', Buffer.from('{"name":"lite"}', 'utf8')],
  ['templates/seat/claude-code.md', Buffer.from('# seat', 'utf8')],
];
const chunks = [];
for (const [name, data] of entries) {
  const nameBuf = Buffer.from(name, 'utf8');
  const l1 = Buffer.alloc(4); l1.writeUInt32LE(nameBuf.length, 0);
  const l2 = Buffer.alloc(4); l2.writeUInt32LE(data.length, 0);
  chunks.push(l1, nameBuf, l2, data);
}
const iv = crypto.randomBytes(12);
const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
cipher.setAAD(Buffer.from('RIFT-RESOURCES-V1', 'utf8'));
const enc = Buffer.concat([cipher.update(Buffer.concat(chunks)), cipher.final()]);
const pkg = Buffer.concat([Buffer.from('RIFTPKG1', 'latin1'), iv, cipher.getAuthTag(), enc]);

assert.equal(unlockResourcesFromBuffer(pkg), true, '合法容器应装载成功');
assert.equal(memRead('presets/lite.json'), '{"name":"lite"}', 'memfs 应读到 presets');
assert.deepEqual(memList('presets'), ['lite.json'], 'memList 应列出顶层文件');

console.log('enc-resources: 3/3 通过（魔数 / 固定 AAD 解密 / memfs 读取）');
