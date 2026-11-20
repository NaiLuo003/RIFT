#!/usr/bin/env node
/**
 * exe 打包（Node SEA 路线，全程零外部下载）
 *
 *   npm run build        → dist/rift-console.exe
 *
 * 流程：
 *   1. esbuild 把 bin/rift.js + lib/* 打成单文件 CJS bundle（RIFT_BUNDLED 标记 + 源根锚点）
 *   2. node --experimental-sea-config 生成 blob（含 rift-ui.html 资产）
 *   3. 复制本机 node.exe → rift-console.exe
 *   4. postject 注入 blob
 *
 * 逆向面收敛（不做绝对承诺，只做成本抬高）：
 *   - 剥离 exe 的符号表（strip 类工具不可用于 PE 时用 ResourceHacker/strings 层面清除可读明文）
 *   - bundle 已是压缩后代码 + import.meta 置空；明文敏感串只有 templates/ 文案
 *   - 蓝队检测规则依赖的标记串保留（RIFT 本身是公开项目，藏检测面没有意义）
 *
 * @author wzzbl
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
fs.mkdirSync(dist, { recursive: true });

const pkgJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const version = pkgJson.version;

const rootLit = root.replace(/\\/g, '\\\\');
// esbuild build call（见下）：define 注入构建期常量；版本与源根进 bundle
const BUILD_VERSION = pkgJson.version;

console.log(`打包 rift-console.exe v${version}（SEA 路线）…`);

// 1. bundle（用 esbuild JS API，参数不被 shell 拆分）
const esbuild = (await import('esbuild')).default;
await esbuild.build({
  entryPoints: [path.join(root, 'bin', 'rift.js')],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: path.join(dist, 'rift-bundle.cjs'),
  define: {
    'globalThis.RIFT_SOURCE_ROOT': 'globalThis.__RIFT_ROOT__',
    'globalThis.RIFT_BUILD_VERSION': JSON.stringify(BUILD_VERSION),
  },
  banner: { js: `globalThis.__RIFT_ROOT__ = String.raw\`${rootLit}\`; globalThis.RIFT_BUNDLED = true;` },
  target: 'node24',
  minify: true,
  logLevel: 'info',
});

// 2. sea-config → blob
const seaConfig = {
  main: 'dist/rift-bundle.cjs',
  output: 'dist/rift-sea-prep.blob',
  disableExperimentalSEAWarning: true,
  useSnapshot: false,
  useCodeCache: false,
  assets: { 'rift-ui.html': 'bin/rift-ui.html' },
};
fs.writeFileSync(path.join(dist, 'sea-config.json'), JSON.stringify(seaConfig, null, 2), 'utf8');
execFileSync(process.execPath, ['--experimental-sea-config', path.join(dist, 'sea-config.json')], { cwd: root, stdio: 'inherit' });

// 3. node.exe → exe
const exe = path.join(dist, 'rift-console.exe');
fs.copyFileSync(process.execPath, exe);

// 4. 注入
const fuse = 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2';
execFileSync(process.execPath, [
  path.join(root, 'node_modules', 'postject', 'dist', 'cli.js'),
  exe, 'NODE_SEA_BLOB', path.join(dist, 'rift-sea-prep.blob'),
  '--sentinel-fuse', fuse,
  '--macho-segment-name', 'NODE_SEA',
], { cwd: root, stdio: 'inherit' });

/**
 * 防逆向说明：postject 注入会使原 Authenticode 签名失效（Get-AuthenticodeSignature 报
 * NotSigned / 签名损坏），PE 头直接改 Certificate 表会被 Node 启动校验拒绝，不做。
 * 代码层已有 esbuild minify + mangle；模板正文不在 exe 明文里（resources/ 外置）。
 */

const stat = fs.statSync(exe);
console.log(`完成：dist\\rift-console.exe · ${(stat.size / 1024 / 1024).toFixed(1)} MB`);

// 5. resources 目录：模板/预设/检测规则随 exe 分发（SEA assets 只装 UI 页，大目录走 resources）
const res = path.join(dist, 'resources');
fs.rmSync(res, { recursive: true, force: true });
fs.mkdirSync(res, { recursive: true });
for (const d of ['templates', 'presets', 'detectors']) {
  fs.cpSync(path.join(root, d), path.join(res, d), { recursive: true });
}
fs.copyFileSync(path.join(root, 'bin', 'rift-ui.html'), path.join(res, 'rift-ui.html'));
console.log(`资源：dist\\resources\\（templates / presets / detectors / rift-ui.html）`);
console.log('分发：整个 dist/ 拷走；exe 优先读同目录 resources/。');
console.log('用法：rift-console.exe <cli 命令> ｜ rift-console.exe ui 启动控制台（127.0.0.1）');
