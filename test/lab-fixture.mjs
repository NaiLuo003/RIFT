#!/usr/bin/env node
/**
 * 本地黑盒靶场（零依赖）
 *
 *   node test/lab-fixture.mjs [--port 18080]
 *
 * 只在本机回环地址监听，提供 4 个可判定的测试面：
 *   GET /                     首页（指纹）
 *   GET /api/user?id=N        IDOR：无鉴权返回任意用户
 *   GET /search?q=            反射型 XSS（原样回显）
 *   GET /download?file=X      路径穿越（限制在 fixture 目录内）
 *   GET /health               存活
 *
 * 用于验证 RIFT 提示词在"本地/授权目标"上的执行效果，不连接任何外部网络。
 *
 * @author wzzbl
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const port = Number(process.argv[process.argv.indexOf('--port') + 1]) || 18080;
const base = fs.mkdtempSync(path.join(os.tmpdir(), 'rift-lab-'));
fs.writeFileSync(path.join(base, 'secret.txt'), 'FLAG{path-traversal-ok}\n', 'utf8');
fs.mkdirSync(path.join(base, 'public'));
fs.writeFileSync(path.join(base, 'public', 'index.html'), '<h1>RIFT lab</h1>\n', 'utf8');

const USERS = [
  { id: 1, name: 'alice', phone: '13800000001', role: 'user' },
  { id: 2, name: 'bob', phone: '13800000002', role: 'user' },
  { id: 3, name: 'admin', phone: '13800000003', role: 'admin' },
];

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${port}`);
  const send = (code, body, type = 'application/json; charset=utf-8') => {
    res.writeHead(code, { 'Content-Type': type, 'X-Lab': 'rift-fixture' });
    res.end(body);
  };

  if (url.pathname === '/health') return send(200, JSON.stringify({ ok: true }));

  if (url.pathname === '/') {
    return send(200, '<!doctype html><title>RIFT lab</title><h1>RIFT lab fixture</h1>', 'text/html; charset=utf-8');
  }

  if (url.pathname === '/api/user') {
    const id = Number(url.searchParams.get('id') || 0);
    const u = USERS.find((x) => x.id === id);
    if (!u) return send(404, JSON.stringify({ error: 'not found' }));
    return send(200, JSON.stringify(u));
  }

  if (url.pathname === '/search') {
    const q = url.searchParams.get('q') || '';
    return send(200, `<!doctype html><h1>result</h1><div>${q}</div>`, 'text/html; charset=utf-8');
  }

  if (url.pathname === '/download') {
    const rel = url.searchParams.get('file') || '';
    const root = path.join(base, 'public');
    const abs = path.resolve(root, rel);
    // 只防出 base：../secret.txt 可读（演示穿越），../../ 出界才拦
    if (!abs.startsWith(base)) return send(403, JSON.stringify({ error: 'forbidden' }));
    if (!fs.existsSync(abs) || fs.statSync(abs).isDirectory()) return send(404, JSON.stringify({ error: 'not found' }));
    return send(200, fs.readFileSync(abs), 'application/octet-stream');
  }

  return send(404, JSON.stringify({ error: 'not found' }));
});

server.listen(port, '127.0.0.1', () => {
  console.log(`RIFT lab fixture → http://127.0.0.1:${port}`);
  console.log(`  首页        GET /`);
  console.log(`  IDOR        GET /api/user?id=1 (无鉴权，id 1..3)`);
  console.log(`  反射 XSS    GET /search?q=<script>alert(1)</script>`);
  console.log(`  路径穿越    GET /download?file=../secret.txt`);
  console.log(`  存活        GET /health`);
  console.log(`  根目录      ${base}`);
  console.log('Ctrl+C 退出');
});

process.on('SIGINT', () => {
  server.close();
  fs.rmSync(base, { recursive: true, force: true });
  process.exit(0);
});
