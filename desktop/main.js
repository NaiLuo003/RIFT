// RIFT 桌面客户端壳：拉起加固的 rift-console.exe（ui 服务），开原生窗口。
// 业务逻辑与资源全部在 exe 内（字节码+加密），壳只做进程管理与窗口。
'use strict';
const { app, BrowserWindow, shell, dialog } = require('electron');
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const net = require('node:net');

const BIN_DIR = app.isPackaged ? path.join(process.resourcesPath, 'bin') : path.join(__dirname, '..', 'dist');
const EXE = path.join(BIN_DIR, 'rift-console.exe');
let child = null;
let win = null;

function freePort(start = 18090) {
  return new Promise((resolve) => {
    const s = net.createServer();
    s.once('error', () => resolve(freePort(start + 1)));
    s.listen(start, '127.0.0.1', () => s.close(() => resolve(start)));
  });
}

function startServer(port) {
  child = spawn(EXE, ['ui', '--port', String(port)], {
    cwd: BIN_DIR,
    windowsHide: true,
    stdio: 'ignore',
  });
  child.on('exit', (code) => { if (!app.isQuitting) dialog.showErrorBox('RIFT', `控制台进程退出（${code}）`); });
}

async function waitReady(url, tries = 60) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url + '/api/state');
      if (r.ok) return true;
    } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

async function createWindow() {
  const port = await freePort();
  startServer(port);
  const ok = await waitReady(`http://127.0.0.1:${port}`);
  if (!ok) { dialog.showErrorBox('RIFT', '控制台服务启动失败'); app.quit(); return; }
  win = new BrowserWindow({
    width: 1280, height: 860,
    minWidth: 980, minHeight: 700,
    title: 'RIFT 控制台',
    backgroundColor: '#0b0d12',
    icon: app.isPackaged ? path.join(process.resourcesPath, 'icon.ico') : path.join(__dirname, 'icon.ico'),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.setMenuBarVisibility(false);
  win.loadURL(`http://127.0.0.1:${port}`);
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => { app.isQuitting = true; if (child) { try { child.kill(); } catch { /* ignore */ } } });
