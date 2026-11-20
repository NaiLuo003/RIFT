#!/usr/bin/env node
/**
 * exe 打包：@yao-pkg/pkg 把 CLI + UI 控制台打成单文件 exe
 *
 *   npm run build                      # rift-console.exe 到 dist/
 *
 * 产物：dist/rift-console.exe
 *   - 双击/命令行即用：rift-console.exe（CLI），rift-console.exe --ui（控制台）
 *   - templates/ presets/ detectors/ bin/rift-ui.html 打进快照（pkg assets），
 *     打包态 resourceRoot() 优先找 exe 同目录 resources/，找不到再回落 exe 目录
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

console.log(`打包 rift-console.exe v${version} …`);

execFileSync(process.execPath, [
  path.join(root, 'node_modules', '@yao-pkg', 'pkg', 'lib-es5', 'bin.js'),
  'bin/rift.js',
  '--config', 'package.json',
  '--targets', 'node24-win-x64',
  '--output', path.join(dist, 'rift-console.exe'),
], { cwd: root, stdio: 'inherit' });

const stat = fs.statSync(path.join(dist, 'rift-console.exe'));
console.log(`完成：dist\\rift-console.exe · ${(stat.size / 1024 / 1024).toFixed(1)} MB`);
console.log('用法：rift-console.exe <cli 命令> ｜ rift-console.exe --ui 启动控制台');
