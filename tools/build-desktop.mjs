#!/usr/bin/env node
/**
 * 桌面客户端打包（单文件）：dist/client/RIFT/RIFT.exe
 *
 * 流程：
 *   1. MinGW 编译原生 GUI → dist/rift-gui.exe（约 200KB）
 *   2. build-exe.mjs 把 GUI + resources.rift 打进 SEA blob → dist/rift-console.exe
 *   3. 复制为 RIFT.exe，并把 PE 子系统改成 Windows GUI（双击不弹控制台）
 *
 * 运行时：RIFT.exe 同进程起 API 服务 + 释放 200KB GUI 到 %LOCALAPPDATA%\RIFT\gui\<hash>，
 * GUI 通过 --port/--token attach，退出后 RIFT.exe 收尾。
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const out = path.join(dist, 'client', 'RIFT');
const gui = path.join(dist, 'rift-gui.exe');

if (!fs.existsSync(path.join(root, 'native', 'icon.ico'))) throw new Error('缺少 native/icon.ico');

// 1. 原生 GUI
execFileSync('windres', ['native/rift-client.rc', '-o', 'native/rift-client-rc.o'], { cwd: root, stdio: 'inherit' });
execFileSync('gcc', [
  '-O2', '-municode', '-mwindows',
  '-o', gui,
  'native/rift-gui.c', 'native/rift-client-rc.o',
  '-lwinhttp', '-lws2_32', '-lshell32', '-lgdi32', '-luser32',
], { cwd: root, stdio: 'inherit' });

// 2. SEA 单文件（GUI + resources 作为 asset 打进 exe）
execFileSync(process.execPath, [path.join(root, 'tools', 'build-exe.mjs')], { cwd: root, stdio: 'inherit' });

// 3. 复制并改子系统为 GUI（PE optional header Subsystem 在 e_lfanew + 24 + 68）
function patchSubsystem(file, value) {
  const b = fs.readFileSync(file);
  const pe = b.readUInt32LE(0x3c);
  const off = pe + 24 + 68;
  const old = b.readUInt16LE(off);
  if (old === value) return old;
  b.writeUInt16LE(value, off);
  fs.writeFileSync(file, b);
  return old;
}

/** 上次运行的 exe 可能被杀软/系统短暂占用，重试几次再报错 */
function rmRetry(dir, tries = 6) {
  for (let i = 0; i < tries; i++) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
      return;
    } catch (e) {
      if (i === tries - 1) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500);
    }
  }
}

rmRetry(out);
fs.mkdirSync(out, { recursive: true });
const final = path.join(out, 'RIFT.exe');
fs.copyFileSync(path.join(dist, 'rift-console.exe'), final);
patchSubsystem(final, 2); // IMAGE_SUBSYSTEM_WINDOWS_GUI

const size = fs.statSync(final).size;
console.log(`完成：${final}（${(size / 1024 / 1024).toFixed(1)} MB，单文件）`);
console.log('双击运行；首次启动释放约 200KB GUI 到 %LOCALAPPDATA%\\RIFT\\gui\\<hash>\\。');
