#!/usr/bin/env node
/**
 * 桌面客户端打包（原生 Win32 壳，零运行时依赖）
 *   npm run build:desktop → dist/client/RIFT/{RIFT.exe, rift-console.exe, resources.rift}
 * 壳：选端口 → 拉起加固 exe 的 ui 服务 → 就绪探测 → Edge --app 应用窗口。
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const out = path.join(dist, 'client', 'RIFT');
const gcc = 'gcc';
const windres = 'windres';

for (const f of ['rift-console.exe', 'resources.rift']) {
  if (!fs.existsSync(path.join(dist, f))) throw new Error(`缺少 ${f}，先跑 npm run build`);
}

// 编译壳（MinGW）：资源里嵌 icon.ico
execFileSync(windres, ['native/rift-client.rc', '-o', 'native/rift-client-rc.o'], { cwd: root, stdio: 'inherit' });
execFileSync(gcc, ['-O2', '-municode', '-mwindows', '-o', path.join(dist, 'rift-client.exe'),
  'native/rift-client.c', 'native/rift-client-rc.o', '-lwinhttp', '-lws2_32'], { cwd: root, stdio: 'inherit' });

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(path.join(dist, 'rift-client.exe'), path.join(out, 'RIFT.exe'));
fs.copyFileSync(path.join(dist, 'rift-console.exe'), path.join(out, 'rift-console.exe'));
fs.copyFileSync(path.join(dist, 'resources.rift'), path.join(out, 'resources.rift'));
console.log('完成：dist/client/RIFT/  （双击 RIFT.exe）');
