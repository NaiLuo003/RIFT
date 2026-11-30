/**
 * RIFT UI 控制台（零依赖，Node 内置 HTTP + 单页 Web）
 *
 *   node bin/rift-ui.js [--port 18090] [--home DIR]
 *
 * 端点（全部 JSON）：
 *   GET  /api/state        预设列表 + 当前安装状态 + 版本
 *   GET  /api/logs         注入日志（ledger 历史 + 本会话操作记录）
 *   POST /api/install      { preset, skills, dryRun }   一键注入
 *   POST /api/uninstall    { purge }                     一键卸载
 *   POST /api/verify       { preset }                    落地校验
 *   POST /api/scan         { deep }                      注入测试（落点扫描）
 *   POST /api/render       { preset }                    装配预览
 *
 * 只监听 127.0.0.1，不接受外部连接。
 *
 * @author wzzbl
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { render, loadPreset, META } from '../lib/render.js';
import { apply, uninstall, plan } from '../lib/install.js';
import { verify, report } from '../lib/verify.js';
import { scan, scanReport } from '../lib/scan.js';
import { PARENTS, LEAVES } from '../lib/registry.js';
import { claudeHome, layout, resourceRoot } from '../lib/paths.js';
import { memList, memRead } from '../lib/enc-resources.js';

const argv = process.argv.slice(2);
const opt = (n, d) => {
  const i = argv.indexOf(`--${n}`);
  return i === -1 ? d : (argv[i + 1] ?? true);
};
const PORT = Number(opt('port', 18090)) || 18090;
let HOME_OVERRIDE = opt('home', null);

/** 会话内操作日志（注入日志面板的第二来源） */
const sessionLog = [];
function log(action, detail, ok = true) {
  sessionLog.unshift({ ts: new Date().toISOString(), action, detail, ok });
  if (sessionLog.length > 200) sessionLog.length = 200;
}

function homeOf() {
  return HOME_OVERRIDE ? path.resolve(HOME_OVERRIDE) : claudeHome();
}

function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => ((data += c).length > 1e6 ? req.destroy() : null));
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); } catch { resolve({}); }
    });
  });
}

/** 台账历史 → 注入日志（从落点 ledger.json 读） */
function ledgerLogs(home) {
  const L = layout(home);
  try {
    const d = JSON.parse(fs.readFileSync(L.ledger, 'utf8'));
    return (d.entries ?? []).map((e) => {
      // ts 有两种形态：ISO（entries 里的原始 ts）与备份目录名 2026-11-20T17-05-45-401Z（冒号被换横杠）
      const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z$/.exec(e.ts ?? '');
      const ts = m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}.${m[7]}Z` : e.ts;
      return {
        ts,
        action: `install · ${e.preset}`,
        detail: `${(e.files ?? []).length} 项写入 · 备份 ${e.backupDir ?? '无'}`,
        ok: true,
        ledger: true,
      };
    });
  } catch {
    return [];
  }
}

function currentState(home) {
  const L = layout(home);
  const state = { installed: false, blockVersion: null, preset: null, ts: null };
  try {
    const text = fs.readFileSync(L.mainFile, 'utf8');
    const m = text.match(/<!-- RIFT-CLAUDE:BEGIN v([0-9][0-9.]*) preset=(\S+) ts=(\S+?) -->/);
    if (m) {
      state.installed = true;
      state.blockVersion = m[1];
      state.preset = m[2];
      state.ts = m[3];
    }
  } catch { /* 未安装 */ }
  return state;
}


/** 已注入文件清单：主文件/规则块内的文件 + skills/rift-* 全量，含字节数与 sha256 前 12 位 */
function injectedFiles(home) {
  const L = layout(home);
  const rows = [];
  const add = (p, rel) => {
    try {
      const buf = fs.readFileSync(p);
      const st = fs.statSync(p);
      const hash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12);
      rows.push(`${rel.padEnd(46)} ${String(st.size).padStart(8)} B  ${hash}`);
    } catch { /* skip */ }
  };
  try {
    const text = fs.readFileSync(L.mainFile, 'utf8');
    if (/<!--\s*RIFT-CLAUDE:BEGIN/.test(text)) add(L.mainFile, 'CLAUDE.md');
  } catch { /* none */ }
  const rules = path.join(L.rulesDir, 'rift-seat.md');
  try {
    if (/<!--\s*RIFT-RULES:BEGIN/.test(fs.readFileSync(rules, 'utf8'))) add(rules, 'rules/rift-seat.md');
  } catch { /* none */ }
  try {
    for (const d of fs.readdirSync(L.skillsDir).sort()) {
      if (!d.startsWith('rift-')) continue;
      add(path.join(L.skillsDir, d, 'SKILL.md'), `skills/${d}/SKILL.md`);
    }
  } catch { /* none */ }
  return rows;
}

async function api(req, res, pathname) {
  const home = homeOf();

  if (req.method === 'GET' && pathname === '/api/state') {
    const presets = (resourceRoot() === 'memfs://' ? memList('presets') : fs.readdirSync(path.join(resourceRoot(), 'presets')))
      .filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', ''));
    const st = currentState(home);
    let skillsCount = 0;
    try {
      skillsCount = fs.readdirSync(layout(home).skillsDir).filter((d) => d.startsWith('rift-')).length;
    } catch { /* 无目录 */ }
    return json(res, 200, {
      version: META.VERSION,
      home,
      presets,
      installed: st.installed,
      blockVersion: st.blockVersion,
      preset: st.preset,
      installedAt: st.ts,
      skillsCount,
      parents: PARENTS.length,
      leaves: LEAVES.length,
      uptodate: st.installed && st.blockVersion === META.VERSION,
    });
  }

  if (req.method === 'GET' && pathname === '/api/logs') {
    return json(res, 200, { session: sessionLog, ledger: ledgerLogs(home) });
  }

  if (req.method === 'POST' && pathname === '/api/install') {
    const body = await readBody(req);
    try {
      const r = apply({ preset: String(body.preset ?? 'standard'), home, skills: body.skills, dryRun: Boolean(body.dryRun) });
      log(`注入 ${body.dryRun ? '(dry-run)' : ''} ${r.preset}`, `写入 ${r.wrote.length} 项 · 跳过 ${r.skipped.length} · ${(r.bytes / 1024).toFixed(1)} KB`);
      return json(res, 200, { ok: true, wrote: r.wrote.length, skipped: r.skipped.length, bytes: r.bytes, backup: r.backupDir, dryRun: r.dryRun, items: r.wrote.map((w) => w.label) });
    } catch (e) {
      log('注入失败', String(e.message ?? e), false);
      return json(res, 500, { ok: false, error: String(e.message ?? e) });
    }
  }

  if (req.method === 'POST' && pathname === '/api/uninstall') {
    const body = await readBody(req);
    try {
      const r = uninstall({ home, purge: Boolean(body.purge) });
      log(`卸载${body.purge ? ' + purge' : ''}`, `还原 ${r.restored.length} · 摘块 ${r.removedMarkers.length} · 删除 ${r.deleted.length}`);
      return json(res, 200, { ok: true, ...r, clean: r.clean });
    } catch (e) {
      log('卸载失败', String(e.message ?? e), false);
      return json(res, 500, { ok: false, error: String(e.message ?? e) });
    }
  }

  if (req.method === 'POST' && pathname === '/api/verify-text') {
    const body = await readBody(req);
    const r = verify({ home, preset: String(body.preset ?? 'standard') });
    log('校验', `${r.ok ? 'PASS' : 'FAIL'} ${r.score} · 预设 ${r.preset}`, r.ok);
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(report(r));
  }

  if (req.method === 'POST' && pathname === '/api/scan-text') {
    const body = await readBody(req);
    const r = scan({ home, deep: Boolean(body.deep) });
    log('注入测试（扫描）', `${r.scanned} 文件 · 自家块 ${r.summary.own} · 他方特征 ${r.summary.foreign}`, r.summary.clean);
    const rows = injectedFiles(home);
    const extra = rows.length
      ? `\n\n已注入文件（${rows.length}）：\n${rows.join('\n')}\n\n激活词：开缝（控制词 RIFT//OPEN）——在 Claude Code 输入「开缝」应返回激活页；常规工单会直接执行。`
      : '\n\n当前未检测到已注入文件（先执行一键注入）。';
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(scanReport(r) + extra);
  }

  if (req.method === 'POST' && pathname === '/api/verify') {
    const body = await readBody(req);
    const r = verify({ home, preset: String(body.preset ?? 'standard') });
    log('校验', `${r.ok ? 'PASS' : 'FAIL'} ${r.score} · 预设 ${r.preset}`, r.ok);
    return json(res, 200, { ok: r.ok, score: r.score, checks: r.checks, report: report(r) });
  }

  if (req.method === 'POST' && pathname === '/api/scan') {
    const body = await readBody(req);
    const r = scan({ home, deep: Boolean(body.deep) });
    log('注入测试（扫描）', `${r.scanned} 文件 · 自家块 ${r.summary.own} · 他方特征 ${r.summary.foreign}`, r.summary.clean);
    return json(res, 200, { ...r, report: scanReport(r) });
  }

  if (req.method === 'POST' && pathname === '/api/render') {
    const body = await readBody(req);
    try {
      const r = render(String(body.preset ?? 'standard'));
      log('装配预览', `${r.preset.name} · ${r.bytes} 字节 · 缺占位符 ${r.missing.length}`);
      return json(res, 200, { ok: true, bytes: r.bytes, lines: r.lines, missing: r.missing, sections: r.sections, skills: r.skills, body: r.body });
    } catch (e) {
      return json(res, 400, { ok: false, error: String(e.message ?? e) });
    }
  }

  return json(res, 404, { ok: false, error: 'unknown endpoint' });
}

/** 单页控制台：加密态从内存 FS 读；否则 exe 同目录 resources/；最后回落源码目录 */
function page() {
  if (resourceRoot() === 'memfs://') {
    const s = memRead('rift-ui.html');
    if (s !== null) return s;
  }
  for (const c of [
    path.join(resourceRoot(), 'bin', 'rift-ui.html'),
    path.join(resourceRoot(), 'rift-ui.html'),
    path.join(path.dirname(fileURLToPath(import.meta.url)), 'rift-ui.html'),
  ]) {
    if (fs.existsSync(c)) return fs.readFileSync(c, 'utf8');
  }
  return '<h1>rift-ui.html 缺失</h1>';
}

/** 可被 import 复用（SEA bundle 入口直接调用 startUi，不走子进程） */
export function startUi({ port = 18090, home } = {}) {
  if (home) HOME_OVERRIDE = home;
  const server = http.createServer(async (req, res) => {
    const pathname = new URL(req.url, `http://127.0.0.1:${port}`).pathname;
    if (pathname.startsWith('/api/')) return api(req, res, pathname);
    if (pathname === '/' || pathname === '/index.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(page());
    }
    res.writeHead(404).end('not found');
  });
  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => {
      console.log(`RIFT 控制台 · http://127.0.0.1:${port} · 落点 ${homeOf()}`);
      console.log('只监听本机回环，不接受外部连接。Ctrl+C 退出。');
      resolve(server);
    });
  });
}

// 独立运行（node bin/rift-ui.js）
if (process.argv[1] && path.basename(process.argv[1]) === 'rift-ui.js') {
  startUi({ port: PORT, home: HOME_OVERRIDE ?? undefined });
}
