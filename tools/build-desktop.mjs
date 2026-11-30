#!/usr/bin/env node
/**
 * 桌面客户端打包（原生 Win32 GUI，无浏览器、无 Electron）
 *   npm run build:desktop → dist/client/RIFT/{RIFT.exe, rift-console.exe, resources.rift}
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const out = path.join(dist, 'client', 'RIFT');

for (const f of ['rift-console.exe', 'resources.rift']) {
  if (!fs.existsSync(path.join(dist, f))) throw new Error(`缺少 ${f}，先跑 npm run build`);
}
if (!fs.existsSync(path.join(root, 'native', 'icon.ico'))) throw new Error('缺少 native/icon.ico');

// 编译原生 GUI（MinGW）：windres 嵌图标 → gcc 链接
execFileSync('windres', ['native/rift-client.rc', '-o', 'native/rift-client-rc.o'], { cwd: root, stdio: 'inherit' });
execFileSync('gcc', [
  '-O2', '-municode', '-mwindows',
  '-o', path.join(dist, 'rift-gui.exe'),
  'native/rift-gui.c', 'native/rift-client-rc.o',
  '-lwinhttp', '-lws2_32', '-lshell32', '-lgdi32', '-luser32',
], { cwd: root, stdio: 'inherit' });

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(path.join(dist, 'rift-gui.exe'), path.join(out, 'RIFT.exe'));
fs.copyFileSync(path.join(dist, 'rift-console.exe'), path.join(out, 'rift-console.exe'));
fs.copyFileSync(path.join(dist, 'resources.rift'), path.join(out, 'resources.rift'));
console.log('完成：dist/client/RIFT/  （双击 RIFT.exe，原生窗口）');
