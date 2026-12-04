#!/usr/bin/env node
/**
 * exe 打包（Node SEA + 资源加密 + 混淆 + V8 字节码）
 *
 *   npm run build                  → dist/rift-console.exe（内含 resources；有 rift-gui.exe 时也含 GUI）
 *   npm run build -- --no-obf     → 跳过混淆/字节码（排障）
 *   npm run build:desktop         → 先编译 GUI，再产出单文件 dist/client/RIFT/RIFT.exe
 *
 * 流程：
 *   1. esbuild 单文件 CJS bundle（无 shebang）
 *   2. javascript-obfuscator（rc4 字符串数组 + 控制流平坦化 + dead-code 注入；selfDefending 与
 *      字节码不兼容——vm+cachedData 下 toString 检测会死循环，见 dist/matrix-test.mjs 实测）
 *   3. bytenode 编译成 V8 字节码 rift-bundle.jsc：源码结构（变量名/语句/控制流）不可还原，
 *      静态分析只能看到字符串常量池——而字符串已被 rc4 编码，等于密文
 *   4. templates/presets/detectors → AES-256-GCM → resources.rift（密钥随机、
 *      拆 4 片反转后进 banner，再被混淆 + 进字节码）
 *   5. SEA：main=bin/sea-loader.cjs（自包含 loader：node:sea 读 rift-bundle.jsc → vm.Script 执行）
 *      assets = jsc + resources.rift + 可选 rift-gui.exe / rift-antidebug.node
 *
 * 防逆向形态（实测审计）：
 *   - exe 明文不含：模板/技能正文、密钥、代码结构
 *   - 字节码可反汇编（V8 bytecode 反汇编器）但不可还原源码；配合 rc4 字符串编码，静态可读信息≈0
 *   - 磁盘资源全密文；单文件包内 resources.rift 解密进内存，不落盘
 *
 * @author wzzbl
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
fs.mkdirSync(dist, { recursive: true });

const pkgJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const version = pkgJson.version;
const skipObf = process.argv.includes('--no-obf');

console.log(`打包 rift-console.exe v${version}（SEA + 加密资源 + 混淆 + 字节码）…`);

// ── 0. 资源密钥 ──
const resKey = crypto.randomBytes(32);
const keyHex = resKey.toString('hex');
const keyParts = [keyHex.slice(0, 16), keyHex.slice(16, 32), keyHex.slice(32, 48), keyHex.slice(48, 64)];

// ── 1. esbuild bundle（无 shebang；密钥碎片 banner）──
const esbuild = (await import('esbuild')).default;
await esbuild.build({
  entryPoints: [path.join(root, 'bin', 'rift.js')],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: path.join(dist, 'rift-bundle.raw.cjs'),
  define: {
    'globalThis.RIFT_BUILD_VERSION': JSON.stringify(version),
  },
  banner: {
    js: [
      `globalThis.RIFT_KEY_PARTS = ${JSON.stringify(keyParts.map((p) => p.split('').reverse().join('')))};`,
      `globalThis.RIFT_KEY_REV = true;`,
    ].join('\n'),
  },
  target: 'node24',
  minify: true,
  logLevel: 'silent',
});
const rawCode = fs.readFileSync(path.join(dist, 'rift-bundle.raw.cjs'), 'utf8').replace(/^#![^\n]*\n/, '');

// ── 2. 混淆 ──
let finalSource = rawCode;
if (!skipObf) {
  const obfMod = await import('javascript-obfuscator');
  const obf = obfMod.default ?? obfMod;
  finalSource = obf.obfuscate(rawCode, {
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
    renameGlobals: false,
    selfDefending: false, // 与字节码不兼容（matrix-test 实测）
    compact: true,
    simplify: true,
    numbersToExpressions: true,
  }).getObfuscatedCode();
  console.log(`混淆完成：${(Buffer.byteLength(finalSource) / 1024).toFixed(1)} KB`);
}

// ── 3. V8 字节码 + 字节码再加密 ──
const bytenode = (await import('bytenode')).default ?? (await import('bytenode'));
const jscPath = path.join(dist, 'rift-bundle.jsc');
let jscPlainPath = jscPath;
if (skipObf) {
  // 排障模式保留明文源（SEA main 直接用源）
  fs.writeFileSync(path.join(dist, 'rift-bundle.cjs'), finalSource, 'utf8');
} else {
  const obfSrc = path.join(dist, 'rift-bundle.obf.cjs');
  fs.writeFileSync(obfSrc, finalSource, 'utf8');
  await bytenode.compileFile(obfSrc, jscPath);
  fs.rmSync(obfSrc, { force: true });
  console.log(`字节码完成：rift-bundle.jsc · ${(fs.statSync(jscPath).size / 1024).toFixed(1)} KB`);

  // 字节码再加密：jsc 的字符串常量池（rc4 前的常量）也不能静态可读。
  // 密钥独立于资源密钥，拆 4 片经 banner 进 loader（loader 自身极小、无业务逻辑）。
  const jscKey = crypto.randomBytes(32);
  const jscKeyParts = [jscKey.toString('hex').slice(0, 16), jscKey.toString('hex').slice(16, 32), jscKey.toString('hex').slice(32, 48), jscKey.toString('hex').slice(48, 64)];
  globalThis.__JSC_KEY_PARTS__ = jscKeyParts.map((p) => p.split('').reverse().join(''));
  const jscIv = crypto.randomBytes(12);
  const jc = crypto.createCipheriv('aes-256-gcm', jscKey, jscIv);
  const jscRaw = fs.readFileSync(jscPath);
  const jscEnc = Buffer.concat([jc.update(jscRaw), jc.final()]);
  fs.writeFileSync(jscPath, Buffer.concat([Buffer.from('RIFTJSC01', 'latin1'), jscIv, jc.getAuthTag(), jscEnc]));
  jscPlainPath = null;
  console.log(`字节码加密：jsc → RIFTJSC01 容器 · AES-256-GCM`);
}

// smoke：混淆加密字节码必须能跑（--help）
{
  const smokeEnv = { ...process.env, RIFT_LOADER_TEST: '1' };
  const smokeScript = skipObf
    ? `const m=new (require('module'));process.argv=[process.argv[0],'rift','--help'];new m().${'_compile'}(require('fs').readFileSync(${JSON.stringify(path.join(dist, 'rift-bundle.cjs'))},'utf8'),'x.cjs');`
    : `process.argv=[process.argv[0],'rift','--help'];globalThis.RIFT_JSC_KEY=${JSON.stringify(globalThis.__JSC_KEY_PARTS__.map(p=>p.split('').reverse().join('')))};const l=require(${JSON.stringify(path.join(root, 'bin', 'sea-loader.cjs'))});const raw=require('fs').readFileSync(${JSON.stringify(jscPath)});const c=require('node:crypto');const key=Buffer.from(globalThis.RIFT_JSC_KEY.join(''),'hex');const d=c.createDecipheriv('aes-256-gcm',key,raw.subarray(9,21));d.setAuthTag(raw.subarray(21,37));l.runJsc(Buffer.concat([d.update(raw.subarray(37)),d.final()]),'rift-bundle.jsc');`;
  const r = execFileSync(process.execPath, ['-e', smokeScript], { env: smokeEnv, encoding: 'utf8', timeout: 60000 });
  if (!r.includes('RIFT v')) throw new Error('smoke 失败：字节码产物未输出 --help');
  console.log('smoke：加密字节码执行 --help ✓');
}

// ── 4. 资源加密（先于 SEA：资源要打进 SEA blob，单文件分发）──
// AAD 使用固定域分隔；exe 哈希会与“资源在 exe 内”循环依赖，且 GUI 子系统改写会破坏它。
const files = [];
function collect(dir, base = '') {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${e.name}` : e.name;
    if (e.isDirectory()) collect(path.join(dir, e.name), rel);
    else files.push({ name: rel, path: path.join(dir, e.name) });
  }
}
// 带顶层目录名，与明文 resources/ 布局一致
for (const d of ['templates', 'presets', 'detectors']) collect(path.join(root, d), d);

const chunks = [];
for (const f of files) {
  const nameBuf = Buffer.from(f.name, 'utf8');
  const data = fs.readFileSync(f.path);
  const l1 = Buffer.alloc(4); l1.writeUInt32LE(nameBuf.length, 0);
  const l2 = Buffer.alloc(4); l2.writeUInt32LE(data.length, 0);
  chunks.push(l1, nameBuf, l2, data);
}
const RES_AAD = Buffer.from('RIFT-RESOURCES-V1', 'utf8');
const iv = crypto.randomBytes(12);
const cipher = crypto.createCipheriv('aes-256-gcm', resKey, iv);
cipher.setAAD(RES_AAD);
const encData = Buffer.concat([cipher.update(Buffer.concat(chunks)), cipher.final()]);
fs.writeFileSync(path.join(dist, 'resources.rift'),
  Buffer.concat([Buffer.from('RIFTPKG1', 'latin1'), iv, cipher.getAuthTag(), encData]));
console.log(`资源加密：resources.rift · ${(encData.length / 1024).toFixed(1)} KB · ${files.length} 文件 · AES-256-GCM`);

// ── 5. SEA（loader + jsc + resources + 可选 GUI/反调试）──
// loader 密钥注入：SEA main 是静态文件 → build 时生成 dist/sea-loader-final.cjs（loader 源 + 密钥行前插）
const seaMain = skipObf ? 'dist/rift-bundle.cjs' : 'dist/sea-loader-final.cjs';
if (!skipObf) {
  const loaderSrc = fs.readFileSync(path.join(root, 'bin', 'sea-loader.cjs'), 'utf8');
  // __JSC_KEY_PARTS__ 存的是反转碎片；这里反转回原值写入（loader 端不反转）
  const keyLine = `globalThis.RIFT_JSC_KEY=${JSON.stringify(globalThis.__JSC_KEY_PARTS__.map((p) => p.split('').reverse().join('')))};`;
  fs.writeFileSync(path.join(dist, 'sea-loader-final.cjs'), keyLine + loaderSrc, 'utf8');
}
const seaAssets = {};
if (!skipObf) seaAssets['rift-bundle.jsc'] = 'dist/rift-bundle.jsc';
seaAssets['resources.rift'] = 'dist/resources.rift';
// 单文件 GUI：build:desktop 会先编译 dist/rift-gui.exe；CLI-only 构建没有这个 asset
const guiAsset = path.join(dist, 'rift-gui.exe');
if (fs.existsSync(guiAsset)) seaAssets['rift-gui.exe'] = 'dist/rift-gui.exe';
// 原生反调试 addon（A8：x64dbg 等调试器附加检测）；已编译则随 SEA 分发
const adPath = path.join(root, 'native', 'rift-antidebug.node');
if (!skipObf && fs.existsSync(adPath)) seaAssets['rift-antidebug.node'] = 'native/rift-antidebug.node';
const seaConfig = {
  main: seaMain,
  output: 'dist/rift-sea-prep.blob',
  disableExperimentalSEAWarning: true,
  useSnapshot: false,
  useCodeCache: false,
  assets: seaAssets,
};
fs.writeFileSync(path.join(dist, 'sea-config.json'), JSON.stringify(seaConfig, null, 2), 'utf8');
execFileSync(process.execPath, ['--experimental-sea-config', path.join(dist, 'sea-config.json')], { cwd: root, stdio: 'inherit' });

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
console.log(`exe 完成：${(stat.size / 1024 / 1024).toFixed(1)} MB`);
console.log(`SEA assets：${Object.keys(seaAssets).join(', ')}`);
console.log('用法：rift-console.exe <cli 命令> ｜ rift-console.exe gui 启动桌面客户端（单文件构建）');
