#!/usr/bin/env node
/**
 * 桌面客户端打包：Electron 壳 + 已加固的 rift-console.exe
 *   npm run build:desktop  → dist/desktop/RIFT Console-win32-x64/RIFT Console.exe
 * 壳只做窗口/进程管理；业务与资源在 exe 内（字节码 + AES-GCM）。
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const stage = path.join(dist, 'desktop-stage');
const extras = path.join(dist, 'desktop-extras');
const bin = path.join(extras, 'bin');

for (const f of ['rift-console.exe', 'resources.rift']) {
  if (!fs.existsSync(path.join(dist, f))) throw new Error(`缺少 ${f}，先跑 npm run build`);
}

fs.rmSync(stage, { recursive: true, force: true });
fs.rmSync(extras, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });
fs.mkdirSync(bin, { recursive: true });
for (const f of ['main.js', 'package.json', 'icon.ico']) fs.copyFileSync(path.join(root, 'desktop', f), path.join(stage, f));
for (const f of ['rift-console.exe', 'resources.rift']) fs.copyFileSync(path.join(dist, f), path.join(bin, f));

const { packager } = await import('@electron/packager');
await packager({
  dir: stage,
  out: path.join(dist, 'desktop'),
  name: 'RIFT Console',
  platform: 'win32',
  arch: 'x64',
  icon: path.join(stage, 'icon.ico'),
  overwrite: true,
  appVersion: JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version,
  extraResource: [path.join(stage, 'icon.ico'), bin],
  win32metadata: { CompanyName: 'wzzbl', FileDescription: 'RIFT 控制台', ProductName: 'RIFT Console' },
});
console.log('完成：dist/desktop/RIFT Console-win32-x64/RIFT Console.exe');
