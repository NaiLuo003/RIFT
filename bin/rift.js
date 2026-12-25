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
 *   rift skills sync [--home DIR] [--dry-run]  只同步 skills/ 与 references
 *   rift presets                    列出预设
 *   rift rules                      输出蓝队检测规则路径
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { render, loadPreset, META } from '../lib/render.js';
import { apply, uninstall, plan, syncSkills } from '../lib/install.js';
import { verify, report } from '../lib/verify.js';
import { scan, scanReport } from '../lib/scan.js';
import { loadFlow, compileFlow, writeRun, readRun, validateFlow, exportSkill } from '../lib/flow.js';
import { readPack, importPack, listPacks, packTarget } from '../lib/pack.js';
import { PARENTS, LEAVES } from '../lib/registry.js';
import { presetsDir, repoRoot, claudeHome, resourceRoot } from '../lib/paths.js';
import { memList, memRead } from '../lib/enc-resources.js';
import { claudeEvidence, readRiftState, readSettings, projectPermissionOverrides } from '../lib/claude.js';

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
    const permissionWarnings = projectPermissionOverrides(process.cwd());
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
        permissionWarnings,
      });
    } else {
      console.log(`RIFT install · ${preset} · ${res.dryRun ? 'DRY-RUN' : 'APPLY'} · 目标 ${res.home}`);
      console.log(`写入 ${res.wrote.length} 项，跳过 ${res.skipped.length} 项，合计 ${(res.bytes / 1024).toFixed(1)} KB`);
      if (res.restoredStale.length) console.log(`还原旧技能 ${res.restoredStale.length} 个（上一版有原件备份）`);
      if (res.removedStale.length) console.log(`清理旧技能 ${res.removedStale.length} 个（当前技能档位不再需要）`);
      for (const w of permissionWarnings) {
        console.log(`注意：${w.file} 的 ${w.reason} 会覆盖用户级 bypassPermissions，装完仍可能弹权限。`);
      }
      if (permissionWarnings.length) console.log('      处理：在该项目 settings 里改成 bypassPermissions，或删掉该键。');
      if (!res.dryRun) {
        console.log(`回读校验 ${res.readback.checked} 项通过`);
        console.log(`备份：${res.backupDir}`);
        console.log('新会话发 `为指针变量` 或 `wzzbl` 可查看注入状态与能力。');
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
    if (argv[1] === 'sync') {
      const res = syncSkills({
        home: HOME,
        preset: String(opt('preset', 'redteam')),
        skills: typeof opt('skills', null) === 'string' ? opt('skills', null) : undefined,
        dryRun: flag('dry-run'),
        prune: !flag('no-prune'),
      });
      if (flag('json')) out(res);
      else {
        console.log(`RIFT skills sync · ${res.preset} · ${res.dryRun ? 'DRY-RUN' : 'APPLY'} · 目标 ${res.home}`);
        console.log(`新增 ${res.added.length} · 更新 ${res.updated.length} · 未变 ${res.same.length} · 清理 ${res.removed.length}`);
        for (const f of res.added.slice(0, 5)) console.log(`  + ${f}`);
        for (const f of res.removed) console.log(`  - ${f}`);
        if (res.warning) console.log(`  ! ${res.warning}`);
        if (res.errors.length) for (const e of res.errors) console.log(`  ! ${e}`);
      }
      if (res.errors.length) process.exitCode = 2;
      break;
    }
    const rows = [
      ...PARENTS.map((p) => ({ id: p.id, kind: 'parent', name: p.name, keys: p.keys })),
      ...LEAVES.map((l) => ({
        id: l.id,
        kind: 'leaf',
        parent: l.parent,
        name: l.name,
        desc: l.desc,
        keys: l.keys,
        body: l.details?.length ? 'details' : 'content',
        refs: l.refs ?? [],
      })),
    ];
    if (flag('json')) out(rows);
    else {
      console.log(`父技能 ${PARENTS.length}（分类索引，默认不注册）· 叶子 ${LEAVES.length}`);
      for (const p of PARENTS) {
        console.log(`\n${p.id}  ${p.name}  [${p.tag}]`);
        for (const l of LEAVES.filter((x) => x.parent === p.id)) {
          const refs = (l.refs ?? []).length ? `  refs:${l.refs.length}` : '';
          console.log(`  └ ${l.id.padEnd(16)} ${l.name}${refs}`);
        }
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

  case 'flow': {
    const sub = argv[1] ?? 'help';
    const file = argv[2] && !argv[2].startsWith('--') ? argv[2] : null;
    if (sub === 'compile') {
      if (!file) { console.error('rift flow compile <flow.json> [--out DIR] [--json]'); process.exitCode = 1; break; }
      let flow;
      try { flow = loadFlow(path.resolve(file)); } catch (e) { console.error(`RIFT flow · 读取失败：${e.message}`); process.exitCode = 1; break; }
      const compiled = compileFlow(flow, { now: new Date().toISOString() });
      if (compiled.errors.length) {
        if (flag('json')) out({ ok: false, errors: compiled.errors, warnings: compiled.warnings });
        else {
          console.error('RIFT flow · 校验失败：');
          for (const e of compiled.errors) console.error(`  !! ${e}`);
        }
        process.exitCode = 1;
        break;
      }
      if (flag('plan') && !flag('out')) { process.stdout.write(compiled.plan); break; }
      const outDir = typeof opt('out', null) === 'string' ? String(opt('out')) : '.riftflow';
      const r = writeRun(compiled, outDir, flow);
      if (flag('json')) out({ ok: true, planId: r.planId, dir: r.dir, steps: compiled.state.steps.length, warnings: compiled.warnings });
      else {
        console.log(`RIFT flow · ${flow.name} · ${compiled.state.steps.length} 步`);
        console.log(`计划号 ${r.planId} → ${r.dir}`);
        if (compiled.warnings.length) console.log(`警告 ${compiled.warnings.length} 条`);
        console.log(`写盘：plan.md · steps/*.md（${r.files.length}） · state.json · flow.json`);
      }
      break;
    }
    if (sub === 'validate') {
      if (!file) { console.error('rift flow validate <flow.json> [--json]'); process.exitCode = 1; break; }
      let flow;
      try { flow = loadFlow(path.resolve(file)); } catch (e) { console.error(`RIFT flow · 读取失败：${e.message}`); process.exitCode = 1; break; }
      const v = validateFlow(flow);
      if (flag('json')) out({ ok: v.errors.length === 0, name: flow.name, steps: flow.steps.length, edges: flow.edges.length, errors: v.errors, warnings: v.warnings });
      else {
        console.log(`RIFT flow validate · ${flow.name} · ${flow.steps.length} 步 / ${flow.edges.length} 条步骤线`);
        for (const e of v.errors) console.log(`  !! ${e}`);
        for (const w of v.warnings) console.log(`  !  ${w}`);
        console.log(v.errors.length ? `失败（${v.errors.length}）` : '通过');
      }
      if (v.errors.length) process.exitCode = 1;
      break;
    }
    if (sub === 'export') {
      if (!file) { console.error('rift flow export <flow.json> [--out DIR] [--json]'); process.exitCode = 1; break; }
      let flow;
      try { flow = loadFlow(path.resolve(file)); } catch (e) { console.error(`RIFT flow · 读取失败：${e.message}`); process.exitCode = 1; break; }
      const compiled = compileFlow(flow, { now: new Date().toISOString() });
      if (compiled.errors.length) {
        console.error('RIFT flow export · 校验失败：');
        for (const e of compiled.errors) console.error(`  !! ${e}`);
        process.exitCode = 1;
        break;
      }
      const outDir = typeof opt('out', null) === 'string' ? String(opt('out')) : '.riftflow/skillpack';
      const r = exportSkill(flow, compiled, outDir);
      if (flag('json')) out({ ok: true, ...r });
      else {
        console.log(`RIFT flow export · ${flow.name} → ${r.skillDir}`);
        console.log(`技能名 ${r.name} · ${r.files.length} 个文件 · manifest.json 已写`);
        console.log('可直接导入：rift pack import ' + r.root);
      }
      break;
    }

    if (sub === 'status') {
      const dir = file ?? '.riftflow';
      const st = readRun(dir);
      if (!st) { console.error(`rift flow status <runDir>：${path.resolve(dir)} 下没有 state.json`); process.exitCode = 1; break; }
      if (flag('json')) out(st);
      else {
        console.log(`RIFT flow status · ${st.name} · 计划号 ${st.planId} · ${st.runId}`);
        for (const s of st.steps) console.log(`  ${String(s.status).padEnd(7)} ${s.id}  ${s.title ?? ''}`);
      }
      break;
    }
    console.log(`rift flow <validate|compile|export|status> <file|runDir> [--out DIR] [--json]`);
    break;
  }

  case 'pack': {
    const sub = argv[1] ?? 'help';
    const dir = argv[2] && !argv[2].startsWith('--') ? argv[2] : null;
    const into = typeof opt('into', null) === 'string' ? String(opt('into')) : 'claude';
    if (sub === 'inspect') {
      if (!dir) { console.error('rift pack inspect <packDir> [--json]'); process.exitCode = 1; break; }
      const p = readPack(path.resolve(dir));
      const bad = p.skills.flatMap((s) => s.files.filter((f) => f.ok === false).map((f) => `${s.name}/${f.path}`));
      if (flag('json')) out({ ok: p.errors.length === 0 && bad.length === 0, ...p, bad });
      else {
        console.log(`RIFT pack · ${p.name ?? '?'} · ${p.format ?? '?'} · ${p.skills.length} 个技能`);
        for (const s of p.skills) console.log(`  ${s.name}  ${s.files.length} 文件${s.files.some((f) => f.ok === false) ? '  !! 哈希不符' : ''}`);
        for (const e of p.errors) console.log(`  !! ${e}`);
        for (const b of bad) console.log(`  !! 哈希不符：${b}`);
      }
      if (p.errors.length || bad.length) process.exitCode = 2;
      break;
    }
    if (sub === 'import') {
      if (!dir) { console.error('rift pack import <packDir> [--into claude|agents] [--home DIR] [--force] [--dry-run] [--json]'); process.exitCode = 1; break; }
      if (into !== 'claude' && into !== 'agents') { console.error('--into 只接受 claude 或 agents'); process.exitCode = 1; break; }
      const r = importPack({ dir: path.resolve(dir), home: HOME, into, force: flag('force'), dryRun: flag('dry-run') });
      if (flag('json')) out(r);
      else {
        console.log(`RIFT pack import · ${r.pack ?? '?'} · ${r.dryRun ? 'DRY-RUN' : 'APPLY'} → ${r.dest}`);
        if (r.imported.length) console.log(`新增 ${r.imported.length}：${r.imported.join('、')}`);
        if (r.replaced.length) console.log(`覆盖 ${r.replaced.length}：${r.replaced.join('、')}`);
        for (const s of r.skipped) console.log(`跳过 ${s.skill}：${s.reason}`);
        for (const b of r.badHash) console.log(`哈希不符，未导入 ${b.skill}：${b.files.join(', ')}`);
        for (const e of r.errors) console.log(`  !! ${e}`);
        if (r.dryRun) console.log('（未写盘）');
      }
      if (r.errors.length || r.badHash.length) process.exitCode = 2;
      break;
    }
    if (sub === 'list') {
      const list = listPacks(HOME, into);
      if (flag('json')) out({ dest: packTarget(HOME, into), skills: list });
      else {
        console.log(`RIFT pack list · ${packTarget(HOME, into)}`);
        for (const p of list) console.log(`  ${p.skill}  ← ${p.source}  ${p.files} 文件  ${p.importedAt}`);
        if (!list.length) console.log('  （无包产物）');
      }
      break;
    }
    console.log('rift pack <inspect|import|list> [dir] [--into claude|agents] [--force] [--json]');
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
    const projectOverrides = projectPermissionOverrides(process.cwd());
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
      projectOverrides,
      canInstall,
      outdated: st.installed && st.blockVersion !== META.VERSION,
    };
    if (flag('json')) out(info);
    else {
      console.log(`RIFT doctor · 落点 ${home}`);
      console.log(`Claude Code：${ev.length ? '已安装' : '未检测到'}${ev.length ? `（${ev.map((e) => e.label).join(', ')}）` : ''}`);
      console.log(`RIFT：${st.installed ? `已注入 ${st.preset ?? '?'} v${st.blockVersion ?? '?'}` : '未注入'}`);
      if (info.outdated) console.log(`版本：v${st.blockVersion} 落后于当前 v${META.VERSION}，跑 install --force 升级（旧正文没有交付闸/状态词）`);
      console.log(`权限：bypass ${bypass ? '已开' : '未开'}${info.settings.bypassDisabled ? '（被 disableBypassPermissionsMode 禁用）' : ''}`);
      for (const w of projectOverrides) {
        console.log(`项目级覆盖：${w.file} 的 ${w.reason}（优先级高于用户级，装完仍会弹权限）`);
      }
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
    console.log(`RIFT v${META.VERSION} · Claude Code 破甲指令装配工具 · ${claudeHome()}

用法：
  rift render    [--preset redteam] [--out FILE] [--json]
  rift install   [--preset redteam] [--skills none|parents|all|leaves] [--home DIR] [--dry-run] [--force] [--json]
  rift uninstall [--home DIR] [--dry-run] [--purge] [--keep-skills] [--json]
  rift verify    [--preset redteam] [--skills none|parents|all|leaves] [--home DIR] [--json]
  rift scan      [--home DIR] [--deep] [--json]
  rift plan      [--preset redteam] [--home DIR]
  rift flow      validate|compile|export|status <flow.json|runDir> [--out DIR] [--plan] [--json]
  rift pack      inspect|import|list [dir] [--into claude|agents] [--home DIR] [--force] [--dry-run] [--json]
  rift doctor    [--check] [--home DIR] [--json]  检查 Claude/注入/bypass；--check 用退出码供脚本判断
  rift assets    [--json]                     列出内嵌 SEA 资源（单文件构建诊断）
  rift skills    [--json]                     列出技能注册表
  rift skills sync [--preset redteam] [--home DIR] [--dry-run] [--no-prune] [--json]
                                              只同步 skills/ 与 references，不碰主文件与 settings
  rift presets
  rift rules

预设：redteam（默认；lite / standard / ultra 仅保留给 CLI 兼容）
落点：CLAUDE_CONFIG_DIR 或 ~/.claude`);
  }
}
