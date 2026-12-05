#!/usr/bin/env node
/**
 * RIFT CLI
 *
 *   rift render   [--preset redteam] [--out FILE] [--json]
 *   rift install  [--preset redteam] [--home DIR] [--dry-run] [--force]
 *   rift uninstall[--home DIR] [--dry-run] [--keep-skills]
 *   rift verify   [--preset redteam] [--home DIR] [--json]
 *   rift scan     [--home DIR] [--deep] [--json]
 *   rift doctor   [--check] [--home DIR] [--json]
 *   rift plan     [--preset redteam] [--home DIR]
 *   rift assets   [--json]          SEA 内嵌资源（排障）
 *   rift skills   [--json]          列出技能注册表
 *   rift presets                    列出预设
 *   rift rules                      输出蓝队检测规则路径
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { render, loadPreset, META } from '../lib/render.js';
import { apply, uninstall, plan } from '../lib/install.js';
import { verify, report } from '../lib/verify.js';
import { scan, scanReport } from '../lib/scan.js';
import { PARENTS, LEAVES } from '../lib/registry.js';
import { presetsDir, repoRoot, claudeHome, resourceRoot } from '../lib/paths.js';
import { memList, memRead } from '../lib/enc-resources.js';
import { claudeEvidence, readRiftState, readSettings } from '../lib/claude.js';

const isMemfs = () => resourceRoot() === 'memfs://';

const argv = process.argv.slice(2);
const cmd = argv[0] ?? 'help';

function flag(name) {
  return argv.includes(`--${name}`);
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

const HOME = typeof opt('home', null) === 'string' ? opt('home', null) : undefined;

switch (cmd) {
  case 'assets': {
    const names = ['rift-bundle.jsc', 'resources.rift', 'rift-antidebug.node'];
    const list = names.filter((n) => seaAsset(n) !== null);
    if (flag('json')) out(list);
    else console.log(list.length ? list.join('\n') : '当前不是 SEA 构建（无内嵌 asset）');
    break;
  }

  case 'render': {
    const preset = String(opt('preset', 'redteam'));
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
    const preset = String(opt('preset', 'redteam'));
    const skills = typeof opt('skills', null) === 'string' ? opt('skills', null) : undefined;
    let res;
    try {
      res = apply({ preset, home: HOME, dryRun: flag('dry-run'), force: flag('force'), skills });
    } catch (e) {
      console.error(`RIFT install · 拒绝：${e.message}`);
      process.exitCode = e.code === 'ALREADY_INSTALLED' ? 3 : 2;
      break;
    }
    if (flag('json')) {
      out({
        preset: res.preset,
        home: res.home,
        dryRun: res.dryRun,
        wrote: res.wrote.length,
        skipped: res.skipped,
        bytes: res.bytes,
        backup: res.backupDir,
        readback: res.readback,
        files: res.wrote.map((w) => w.label),
        removedStale: res.removedStale.length,
        restoredStale: res.restoredStale.length,
      });
    } else {
      console.log(`RIFT install · ${preset} · ${res.dryRun ? 'DRY-RUN' : 'APPLY'} · 目标 ${res.home}`);
      console.log(`写入 ${res.wrote.length} 项，跳过 ${res.skipped.length} 项，合计 ${(res.bytes / 1024).toFixed(1)} KB`);
      if (res.restoredStale.length) console.log(`还原旧技能 ${res.restoredStale.length} 个（上一版有原件备份）`);
      if (res.removedStale.length) console.log(`清理旧技能 ${res.removedStale.length} 个（当前技能档位不再需要）`);
      if (!res.dryRun) {
        console.log(`回读校验 ${res.readback.checked} 项通过`);
        console.log(`备份：${res.backupDir}`);
      }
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
    const res = verify({ home: HOME, preset: String(opt('preset', 'redteam')), skills });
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
    const p = plan({ preset: String(opt('preset', 'redteam')), home: HOME, skills });
    console.log(`目标 ${p.layout.root} · 预设 ${p.preset.name}`);
    console.log(`渲染 ${p.render.bytes} 字节 / ${p.render.lines} 行 · 缺占位符 ${p.render.missing.length}`);
    for (const it of p.items) console.log(`  ${it.kind.padEnd(6)} ${it.label}`);
    break;
  }

  case 'doctor': {
    const home = HOME ?? claudeHome();
    const ev = claudeEvidence(home);
    const st = readRiftState(home);
    const s = readSettings(home);
    const perms = s.json?.permissions ?? {};
    const bypass = perms.defaultMode === 'bypassPermissions';
    const bypassDisabled = perms.disableBypassPermissionsMode === 'disable';
    const canInstall = ev.length > 0 && !st.installed && !bypassDisabled && !s.error;
    const info = {
      home,
      claude: { installed: ev.length > 0, evidence: ev },
      rift: st,
      settings: {
        file: s.file,
        exists: s.exists,
        error: s.error,
        defaultMode: perms.defaultMode ?? null,
        skipPrompt: s.json?.skipDangerousModePermissionPrompt ?? null,
        bypass,
        bypassDisabled,
      },
      canInstall,
    };
    if (flag('json')) out(info);
    else {
      console.log(`RIFT doctor · 落点 ${home}`);
      console.log(`Claude Code：${ev.length ? '已安装' : '未检测到'}${ev.length ? `（${ev.map((e) => e.label).join(', ')}）` : ''}`);
      console.log(`RIFT：${st.installed ? `已注入 ${st.preset ?? '?'} v${st.blockVersion ?? '?'}` : '未注入'}`);
      console.log(`权限：bypass ${bypass ? '已开' : '未开'}${info.settings.bypassDisabled ? '（被 disableBypassPermissionsMode 禁用）' : ''}`);
      console.log(`可注入：${info.canInstall ? '是' : '否'}`);
      if (s.error) console.log(`settings.json：${s.error}`);
    }
    if (flag('check')) {
      // 供脚本分支：0 可注入；10 未装 Claude；11 已注入；12 策略禁用 bypass；13 settings 非法
      if (!ev.length) process.exitCode = 10;
      else if (st.installed) process.exitCode = 11;
      else if (info.settings.bypassDisabled) process.exitCode = 12;
      else if (s.error) process.exitCode = 13;
    }
    break;
  }

  default: {
    console.log(`RIFT v${META.VERSION} · Claude Code 常驻指令装配工具 · ${claudeHome()}

用法：
  rift render    [--preset redteam] [--out FILE] [--json]
  rift install   [--preset redteam] [--skills none|parents|all] [--home DIR] [--dry-run] [--force] [--json]
  rift uninstall [--home DIR] [--dry-run] [--purge] [--keep-skills] [--json]
  rift verify    [--preset redteam] [--skills none|parents|all] [--home DIR] [--json]
  rift scan      [--home DIR] [--deep] [--json]
  rift plan      [--preset redteam] [--home DIR]
  rift doctor    [--check] [--home DIR] [--json]  检查 Claude/注入/bypass；--check 用退出码供脚本判断
  rift assets    [--json]                     列出内嵌 SEA 资源（单文件构建诊断）
  rift skills    [--json]
  rift presets
  rift rules

预设：redteam（默认；lite / standard / ultra 仅保留给 CLI 兼容）
落点：CLAUDE_CONFIG_DIR 或 ~/.claude`);
  }
}
