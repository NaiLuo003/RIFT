#!/usr/bin/env node
/**
 * exe 打包（Node SEA + 资源加密 + 深度混淆）
 *
 *   npm run build        → dist/rift-console.exe + dist/resources.rift
 *
 * 流程：
 *   1. esbuild 单文件 CJS bundle（minify）
 *   2. javascript-obfuscator 深度混淆（控制流平坦化 + 字符串编码 + dead-code 注入）
 *   3. templates/presets/detectors/rift-ui.html → 自定义容器 → AES-256-GCM 加密为 resources.rift
 *      密钥每次构建随机生成，拆成 4 片混淆进 bundle（RIFT_KEY_PARTS）
 *   4. SEA blob → node.exe → postject 注入
 *
 * 防逆向形态：
 *   - exe 内只有混淆后的 JS（无明文模板/技能正文），密钥碎片分散、运行时重组
 *   - 磁盘上的 resources.rift 是密文；明文资源仅存在运行期临时目录（随机名、退出即删）
 *   - 分发只需 exe + resources.rift 两个文件
 *
 * @author wzzbl
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
fs.mkdirSync(dist, { recursive: true });

const pkgJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const version = pkgJson.version;

const rootLit = root.replace(/\\/g, '\\\\');
const BUILD_VERSION = pkgJson.version;

console.log(`打包 rift-console.exe v${version}（SEA + 加密资源 + 深度混淆）…`);

// ── 0. 生成资源加密密钥（每次构建随机）并拆 4 片 ──
const resKey = crypto.randomBytes(32);
const keyHex = resKey.toString('hex'); // 64 hex chars
const keyParts = [keyHex.slice(0, 16), keyHex.slice(16, 32), keyHex.slice(32, 48), keyHex.slice(48, 64)];

// ── 1. esbuild bundle ──
const esbuild = (await import('esbuild')).default;
await esbuild.build({
  entryPoints: [path.join(root, 'bin', 'rift.js')],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: path.join(dist, 'rift-bundle.raw.cjs'),
  define: {
    'globalThis.RIFT_SOURCE_ROOT': 'globalThis.__RIFT_ROOT__',
    'globalThis.RIFT_BUILD_VERSION': JSON.stringify(BUILD_VERSION),
  },
  banner: {
    js: [
      `globalThis.__RIFT_ROOT__ = String.raw\`${rootLit}\`;`,
      `globalThis.RIFT_BUNDLED = true;`,
      // 密钥碎片：hex 字符串拆 4 片 + 分组反转，静态阅读不直接可得完整密钥；随后混淆器再整体编码
      `globalThis.RIFT_KEY_PARTS = ${JSON.stringify(keyParts.map((p) => p.split('').reverse().join('')))};`,
      `globalThis.RIFT_KEY_REV = true;`,
    ].join('\n'),
  },
  target: 'node24',
  minify: true,
  logLevel: 'silent',
});

// ── 2. javascript-obfuscator 深度混淆（--no-obfuscate 跳过，供排障）──
const obfuscatorMod = await import('javascript-obfuscator');
const JavaScriptObfuscator = obfuscatorMod.default ?? obfuscatorMod;
const rawCode = fs.readFileSync(path.join(dist, 'rift-bundle.raw.cjs'), 'utf8');
const skipObf = process.argv.includes('--no-obfuscate');
const obfuscated = skipObf ? rawCode : JavaScriptObfuscator.obfuscate(rawCode, {
  // 资源密钥以碎片字符串进 bundle，字符串必须走编码
  stringArray: true,
  stringArrayEncoding: ['rc4'],
  stringArrayThreshold: 1,
  stringArrayRotate: true,
  stringArrayShuffle: true,
  controlFlowFlattening: true,
  controlFlowFlatteningThreshold: 0.75,
  deadCodeInjection: true,
  deadCodeInjectionThreshold: 0.4,
  identifierNamesGenerator: 'hexadecimal',
  renameGlobals: false,          // globalThis 挂点与 node 内建引用保持可识别，防破坏
  selfDefending: true,           // 格式化即破坏
  splitStrings: true,
  splitStringsChunkLength: 6,
  transformObjectKeys: true,
  unicodeEscapeSequence: true,
  compact: true,
  simplify: true,
  numbersToExpressions: true,
}).getObfuscatedCode();
if (skipObf) {
  console.log(`（跳过混淆）bundle ${(Buffer.byteLength(obfuscated) / 1024).toFixed(1)} KB`);
}
const bundlePath = path.join(dist, 'rift-bundle.cjs');
fs.writeFileSync(bundlePath, obfuscated, 'utf8');
fs.rmSync(path.join(dist, 'rift-bundle.raw.cjs'), { force: true });
console.log(`混淆完成：${(Buffer.byteLength(obfuscated) / 1024 / 1024).toFixed(2)} MB`);

// 混淆后 smoke：能执行 --help
execFileSync(process.execPath, [bundlePath, '--help'], { stdio: 'pipe' });

// ── 3. 资源加密打包 resources.rift ──
const files = [];
function collect(dir, base = '') {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${e.name}` : e.name;
    if (e.isDirectory()) collect(path.join(dir, e.name), rel);
    else files.push({ name: rel, path: path.join(dir, e.name) });
  }
}
// 关键：带上顶层目录名（templates/xxx → name = "templates/xxx"），
// 与明文 resources/ 的布局一致，解包后 resourceRoot 直接指向解包目录
for (const d of ['templates', 'presets', 'detectors']) collect(path.join(root, d), d);
files.push({ name: 'rift-ui.html', path: path.join(root, 'bin', 'rift-ui.html') });

const chunks = [];
for (const f of files) {
  const nameBuf = Buffer.from(f.name.replace(/\\/g, '/'), 'utf8');
  const data = fs.readFileSync(f.path);
  // 与 enc-resources.js unpackTar 对齐：[nameLen u32][name][dataLen u32][data]
  const l1 = Buffer.alloc(4); l1.writeUInt32LE(nameBuf.length, 0);
  const l2 = Buffer.alloc(4); l2.writeUInt32LE(data.length, 0);
  chunks.push(l1, nameBuf, l2, data);
}
const plain = Buffer.concat(chunks);

const iv = crypto.randomBytes(12);
const cipher = crypto.createCipheriv('aes-256-gcm', resKey, iv);
const encData = Buffer.concat([cipher.update(plain), cipher.final()]);
const tag = cipher.getAuthTag();
const MAGIC = Buffer.from('RIFTPKG1', 'latin1');
const rift = Buffer.concat([MAGIC, iv, tag, encData]);
fs.writeFileSync(path.join(dist, 'resources.rift'), rift);
console.log(`资源加密完成：resources.rift · ${(rift.length / 1024).toFixed(1)} KB · ${files.length} 个文件 · AES-256-GCM`);

// ── 5. SEA blob ──
const seaConfig = {
  main: 'dist/rift-bundle.cjs',
  output: 'dist/rift-sea-prep.blob',
  disableExperimentalSEAWarning: true,
  useSnapshot: false,
  useCodeCache: false, // 关闭 V8 code cache：不落地可反编译的字节码
  assets: {},
};
fs.writeFileSync(path.join(dist, 'sea-config.json'), JSON.stringify(seaConfig, null, 2), 'utf8');
execFileSync(process.execPath, ['--experimental-sea-config', path.join(dist, 'sea-config.json')], { cwd: root, stdio: 'inherit' });

// ── 6. node.exe → exe → 注入（密钥碎片已在 banner，随代码一起混淆）──
const exe = path.join(dist, 'rift-console.exe');
fs.copyFileSync(process.execPath, exe);

const fuse = 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2';
execFileSync(process.execPath, [
  path.join(root, 'node_modules', 'postject', 'dist', 'cli.js'),
  exe, 'NODE_SEA_BLOB', path.join(dist, 'rift-sea-prep.blob'),
  '--sentinel-fuse', fuse,
  '--macho-segment-name', 'NODE_SEA',
], { cwd: root, stdio: 'inherit' });

const stat = fs.statSync(exe);
console.log(`完成：dist\\rift-console.exe · ${(stat.size / 1024 / 1024).toFixed(1)} MB`);
console.log('分发：rift-console.exe + resources.rift 两个文件（resources/ 明文目录不再需要）');
console.log('用法：rift-console.exe <cli 命令> ｜ rift-console.exe ui 启动控制台（127.0.0.1）');
