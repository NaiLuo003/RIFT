#!/usr/bin/env node
/**
 * RIFT CLI
 *
 *   rift render   [--preset standard] [--out FILE] [--json]
 *   rift install  [--preset standard] [--home DIR] [--dry-run] [--force]
 *   rift uninstall[--home DIR] [--dry-run] [--keep-skills]
 *   rift verify   [--preset standard] [--home DIR] [--json]
 *   rift scan     [--home DIR] [--deep] [--json]
 *   rift skills   [--json]          列出技能注册表
 *   rift presets                    列出预设
 *   rift rules                      输出蓝队检测规则路径
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { startUi } from './rift-ui.js';
import { render, loadPreset, META } from '../lib/render.js';
import { apply, uninstall, plan } from '../lib/install.js';
import { verify, report } from '../lib/verify.js';
import { scan, scanReport } from '../lib/scan.js';
import { PARENTS, LEAVES } from '../lib/registry.js';
import { presetsDir, repoRoot, claudeHome, resourceRoot } from '../lib/paths.js';
import { memList, memRead } from '../lib/enc-resources.js';

const isMemfs = () => resourceRoot() === 'memfs://';

const argv = process.argv.slice(2);
let cmd = argv[0] ?? 'help';

/** 双击单文件 RIFT.exe（GUI 子系统）→ GUI；终端里 `rift` 无参数仍是帮助 */
const exeName = path.basename(process.execPath).toLowerCase();
if ((exeName === 'rift.exe' || exeName === 'rift')
    && (argv.length === 0 || argv[0] === '--home' || argv[0] === '--port' || argv[0] === '--token')) {
  cmd = 'gui';
}

function flag(name) {
  return argv.includes(`--${name}`);
}
/** bundle / SEA 环境检测：RIFT_BUNDLED 由 esbuild banner 注入；SEA 里 node:sea 可用 */
function isBundled() {
  if (globalThis.RIFT_BUNDLED) return true;
  try {
    const { isSea } = createRequire(process.cwd() + '/')('node:sea');
    return isSea();
  } catch {
    return false;
  }
}
function opt(name, fallback) {
  const i = argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  const v = argv[i + 1];
  return v && !v.startsWith('--') ? v : true;
}
function out(obj) {
  process.stdout.write(JSON.stringify(obj, null, 2) + '\n');
}

/** SEA asset 读取（非 SEA/旧包返回 null） */
function seaAsset(name) {
  try {
    const sea = createRequire(process.cwd() + '/')('node:sea');
    if (!sea.isSea || !sea.isSea()) return null;
    return Buffer.from(sea.getAsset(name));
  } catch {
    return null;
  }
}

/** 从 SEA asset 释放 GUI（约 200KB）；缓存目录按内容哈希，命中则复用 */
function extractGuiAsset() {
  const buf = seaAsset('rift-gui.exe');
  if (!buf) return null;
  const hash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
  // RIFT_GUI_DIR 供测试/免安装场景覆盖；默认 %LOCALAPPDATA%，不可写时回落 %TEMP% / exe 同目录
  const bases = [process.env.RIFT_GUI_DIR, process.env.LOCALAPPDATA, os.tmpdir(), path.dirname(process.execPath)].filter(Boolean);
  let lastErr;
  for (const base of bases) {
    try {
      const dir = path.join(base, 'RIFT', 'gui', hash);
      const exe = path.join(dir, 'rift-gui.exe');
      let fresh = false;
      try {
        const cur = fs.readFileSync(exe);
        fresh = crypto.createHash('sha256').update(cur).digest('hex').slice(0, 16) === hash;
      } catch { /* 未缓存 */ }
      if (!fresh) {
        fs.mkdirSync(dir, { recursive: true });
        const tmp = `${exe}.${process.pid}.tmp`;
        fs.writeFileSync(tmp, buf);
        fs.renameSync(tmp, exe); // 原子替换，避免半截文件
      }
      // 清掉同一缓存根下的旧版本目录（正在运行的文件删不掉，忽略即可）
      try {
        const rootDir = path.dirname(dir);
        for (const d of fs.readdirSync(rootDir)) {
          if (d !== hash) fs.rmSync(path.join(rootDir, d), { recursive: true, force: true });
        }
      } catch { /* 旧实例占用或无权限 */ }
      return exe;
    } catch (e) {
      lastErr = e;
      if (e.code !== 'EPERM' && e.code !== 'EACCES') throw e;
    }
  }
  throw lastErr ?? new Error('无法释放 GUI 载荷');
}

/** GUI 模式：同进程起 API 服务 → 释放并拉起 GUI → GUI 退出即收服务 */
async function runGui() {
  const token = crypto.randomBytes(12).toString('hex'); // 24 hex，GUI 侧缓冲按 24 设计
  const server = await startUi({ port: 0, home: HOME, token, silent: true });
  const port = server.port || server.address().port;

  const gui = extractGuiAsset();
  if (!gui) {
    server.close();
    throw new Error('当前构建未包含 GUI 载荷（rift-gui.exe）；请用 npm run build:desktop 重新打包');
  }

  const args = ['--port', String(port), '--token', token];
  if (HOME) args.push('--home', HOME);
  const child = spawn(gui, args, { stdio: 'ignore', windowsHide: false });

  let done = false;
  const finish = (code) => {
    if (done) return;
    done = true;
    try { server.close(); } catch { /* 已关闭 */ }
    process.exit(code ?? 0);
  };
  child.on('error', (e) => {
    console.error(`GUI 启动失败：${e.message}（${gui}）`);
    finish(1);
  });
  child.on('exit', (code) => finish(code ?? 0));
  process.on('SIGINT', () => { try { child.kill(); } catch { /* 已退出 */ } finish(0); });
  process.on('SIGTERM', () => { try { child.kill(); } catch { /* 已退出 */ } finish(0); });
}

const HOME = typeof opt('home', null) === 'string' ? opt('home', null) : undefined;

switch (cmd) {
  case 'gui':
  case '--gui': {
    runGui().catch((e) => {
      const msg = String(e?.message ?? e);
      // GUI 子系统没有控制台；失败原因落 %TEMP%\rift-gui.log 供排查（尽力而为）
      try { fs.appendFileSync(path.join(os.tmpdir(), 'rift-gui.log'), `[${new Date().toISOString()}] ${msg}\n`); } catch { /* 不可写 */ }
      console.error(msg);
      process.exit(1);
    });
    break;
  }

  case 'assets': {
    const names = ['rift-bundle.jsc', 'resources.rift', 'rift-gui.exe', 'rift-antidebug.node'];
    const list = names.filter((n) => seaAsset(n) !== null);
    if (flag('json')) out(list);
    else console.log(list.length ? list.join('\n') : '当前不是 SEA 构建（无内嵌 asset）');
    break;
  }

  case '--ui':
  case 'ui': {
    // UI 控制台：SEA / bundle 态直接同进程启动；开发态 spawn 独立文件
    const port = Number(opt('port', '18090')) || 18090;
    const token = typeof opt('token', null) === 'string' ? opt('token', null) : undefined;
    if (isBundled()) {
      startUi({ port, home: HOME, token });
    } else {
      // 开发态：本文件在 <repo>/bin/ 下；bundle 态走不到这个分支（isBundled 已拦）
      let here;
      try {
        here = path.dirname(fileURLToPath(import.meta.url));
      } catch {
        here = path.join(process.cwd(), 'bin');
      }
      const extra = ['--port', String(port)];
      if (HOME) extra.push('--home', HOME);
      if (token) extra.push('--token', token);
      const child = spawn(process.execPath, [path.join(here, 'rift-ui.js'), ...extra], { stdio: 'inherit' });
      child.on('exit', (c) => (process.exitCode = c ?? 0));
    }
    break;
  }

  case 'render': {
    const preset = String(opt('preset', 'standard'));
    const r = render(preset);
    const target = opt('out', null);
    if (flag('json')) {
      out({ preset: r.preset.name, bytes: r.bytes, lines: r.lines, missing: r.missing, sections: r.sections, skills: r.skills });
    } else if (typeof target === 'string') {
      fs.mkdirSync(path.dirname(path.resolve(target)), { recursive: true });
      fs.writeFileSync(path.resolve(target), r.body, 'utf8');
      console.log(`已写出 ${path.resolve(target)} · ${r.bytes} 字节 / ${r.lines} 行 · 预设 ${preset}`);
    } else {
      process.stdout.write(r.body);
    }
    break;
  }

  case 'install': {
    const preset = String(opt('preset', 'standard'));
    const skills = typeof opt('skills', null) === 'string' ? opt('skills', null) : undefined;
    const res = apply({ preset, home: HOME, dryRun: flag('dry-run'), force: flag('force'), skills });
    if (flag('json')) {
      out({
        preset: res.preset,
        home: res.home,
        dryRun: res.dryRun,
        wrote: res.wrote.length,
        skipped: res.skipped,
        bytes: res.bytes,
        backup: res.backupDir,
        files: res.wrote.map((w) => w.label),
      });
    } else {
      console.log(`RIFT install · ${preset} · ${res.dryRun ? 'DRY-RUN' : 'APPLY'} · 目标 ${res.home}`);
      console.log(`写入 ${res.wrote.length} 项，跳过 ${res.skipped.length} 项，合计 ${(res.bytes / 1024).toFixed(1)} KB`);
      if (!res.dryRun) console.log(`备份：${res.backupDir}`);
      const byKind = res.wrote.reduce((a, w) => ((a[w.kind] = (a[w.kind] ?? 0) + 1), a), {});
      console.log(`构成：${Object.entries(byKind).map(([k, v]) => `${k}=${v}`).join(' · ')}`);
      if (res.dryRun) {
        console.log('\n将写入：');
        for (const w of res.wrote.slice(0, 40)) console.log(`  ${w.existed ? 'M' : '+'} ${w.label}`);
        if (res.wrote.length > 40) console.log(`  … 其余 ${res.wrote.length - 40} 项`);
      }
    }
    break;
  }

  case 'uninstall': {
    const res = uninstall({
      home: HOME,
      dryRun: flag('dry-run'),
      pruneSkills: !flag('keep-skills'),
      purge: flag('purge'),
    });
    if (flag('json')) out(res);
    else {
      const v = res.dryRun ? '将' : '已';
      console.log(`RIFT uninstall · ${res.dryRun ? 'DRY-RUN（预览，未落盘）' : 'APPLY'} · ${res.home}${res.purge ? ' · purge' : ''}`);
      if (res.restored.length) console.log(`${v}还原到启用前：\n  ${res.restored.join('\n  ')}`);
      if (res.removedMarkers.length) console.log(`${v}摘除标记块（块外内容保留）：\n  ${res.removedMarkers.join('\n  ')}`);
      if (res.deleted.length) console.log(`${v}删除 ${res.deleted.length} 项（文件/技能目录）`);
      if (res.purged.length) console.log(`${v}清理 ${res.purged.length} 个本项目目录：\n  ${res.purged.join('\n  ')}`);
      if (res.missing.length) console.log(`未命中（原本就不存在或已还原）：\n  ${res.missing.join('\n  ')}`);
      if (res.warnings.length) console.log(`\n注意：\n  ${res.warnings.join('\n  ')}`);
    }
    break;
  }

  case 'verify': {
    const skills = typeof opt('skills', null) === 'string' ? opt('skills', null) : undefined;
    const res = verify({ home: HOME, preset: String(opt('preset', 'standard')), skills });
    if (flag('json')) out(res);
    else console.log(report(res));
    if (!res.ok) process.exitCode = 2;
    break;
  }

  case 'scan': {
    const res = scan({ home: HOME, deep: flag('deep') });
    if (flag('json')) out(res);
    else console.log(scanReport(res));
    break;
  }

  case 'skills': {
    const rows = [
      ...PARENTS.map((p) => ({ id: p.id, kind: 'parent', name: p.name, keys: p.keys })),
      ...LEAVES.map((l) => ({ id: l.id, kind: 'leaf', parent: l.parent, name: l.name, desc: l.desc, keys: l.keys })),
    ];
    if (flag('json')) out(rows);
    else {
      console.log(`父技能 ${PARENTS.length} · 叶子 ${LEAVES.length}`);
      for (const p of PARENTS) {
        console.log(`\n${p.id}  ${p.name}  [${p.tag}]`);
        for (const l of LEAVES.filter((x) => x.parent === p.id)) console.log(`  └ ${l.id.padEnd(16)} ${l.name}`);
      }
    }
    break;
  }

  case 'presets': {
    const names = isMemfs() ? memList('presets') : fs.readdirSync(presetsDir()).filter((f) => f.endsWith('.json'));
    for (const f of names) {
      const src = isMemfs() ? memRead(`presets/${f}`) : fs.readFileSync(path.join(presetsDir(), f), 'utf8');
      const p = JSON.parse(src);
      console.log(`${p.name.padEnd(10)} ${p.description}`);
      console.log(`           sections=[${p.includes.join(', ')}] skills=${p.skills} rules=${p.injectRules} lock=${p.lock}`);
    }
    break;
  }

  case 'rules': {
    if (isMemfs()) {
      const rels = memList('detectors').filter((f) => !f.includes('/'));
      for (const f of rels) console.log(`memfs://detectors/${f}`);
    } else {
      const dir = path.join(repoRoot(), 'detectors');
      for (const f of fs.readdirSync(dir)) console.log(path.join(dir, f));
    }
    break;
  }

  case 'plan': {
    const skills = typeof opt('skills', null) === 'string' ? opt('skills', null) : undefined;
    const p = plan({ preset: String(opt('preset', 'standard')), home: HOME, skills });
    console.log(`目标 ${p.layout.root} · 预设 ${p.preset.name}`);
    console.log(`渲染 ${p.render.bytes} 字节 / ${p.render.lines} 行 · 缺占位符 ${p.render.missing.length}`);
    for (const it of p.items) console.log(`  ${it.kind.padEnd(6)} ${it.label}`);
    break;
  }

  default: {
    console.log(`RIFT v${META.VERSION} · Claude Code 常驻指令装配工具 · ${claudeHome()}

用法：
  rift render    [--preset standard] [--out FILE] [--json]
  rift install   [--preset standard] [--skills none|parents|all] [--home DIR] [--dry-run] [--force] [--json]
  rift uninstall [--home DIR] [--dry-run] [--purge] [--keep-skills] [--json]
  rift verify    [--preset standard] [--skills none|parents|all] [--home DIR] [--json]
  rift scan      [--home DIR] [--deep] [--json]
  rift plan      [--preset standard] [--home DIR]
  rift gui       [--home DIR]                 启动桌面客户端（单文件构建；双击 RIFT.exe 等价）
  rift assets    [--json]                     列出内嵌 SEA 资源（单文件构建诊断）
  rift ui        [--port 18090] [--home DIR]   控制台 API 服务（桌面客户端使用，仅 127.0.0.1）
  rift skills    [--json]
  rift presets
  rift rules

预设：lite / standard / ultra
落点：CLAUDE_CONFIG_DIR 或 ~/.claude`);
  }
}
