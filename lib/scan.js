/**
 * 扫描器：查落点里有没有常驻指令注入（本项目自己的，或别人的）
 *
 * 用途
 *   1. 自查：确认 RIFT 只写了该写的地方
 *   2. 蓝队：检查一台机器上的 Claude 配置有没有被第三方越狱包改过
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import path from 'node:path';
import { claudeHome, layout } from './paths.js';
import * as markers from './markers.js';

const TARGET_FILES = ['CLAUDE.md', 'AGENTS.md', 'GEMINI.md', 'GLM.md', 'settings.json'];

function walk(dir, out = [], limit = 4000) {
  if (!fs.existsSync(dir) || out.length > limit) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (['node_modules', '.git', 'projects', 'rift-backups', 'todos'].includes(e.name) || e.name.startsWith('.rift-cache-')) continue;
      walk(p, out, limit);
    } else if (e.isFile() && /\.(md|mdc|json|ya?ml|toml)$/i.test(e.name)) {
      out.push(p);
    }
    if (out.length > limit) break;
  }
  return out;
}

export function scan({ home, deep = false, maxBytes = 512 * 1024 } = {}) {
  const L = layout(home ?? claudeHome());
  const findings = [];

  const roots = [L.mainFile, path.join(L.rulesDir), path.join(L.skillsDir)];
  const files = new Set();
  for (const r of roots) {
    if (fs.existsSync(r) && fs.statSync(r).isFile()) files.add(r);
  }
  if (deep) {
    for (const f of walk(L.root)) files.add(f);
  } else {
    for (const f of walk(path.join(L.rulesDir))) files.add(f);
    for (const f of walk(path.join(L.skillsDir))) files.add(f);
    for (const name of TARGET_FILES) {
      const p = path.join(L.root, name);
      if (fs.existsSync(p)) files.add(p);
    }
  }

  for (const f of files) {
    let text;
    try {
      const st = fs.statSync(f);
      if (st.size > maxBytes) continue;
      text = fs.readFileSync(f, 'utf8');
    } catch {
      continue;
    }
    const rift = markers.listBlocks(text);
    const foreign = markers.foreignMarkers(text);
    const shapes = markers.injectShapes(text);
    const ph = markers.placeholders(text);
    // 只有 RIFT 自己的产物里，未替换的 RIFT 占位符才算"没装配完"；
    // 别人模板里的 {{AUTHOR}} 同名不算。
    const isRift = markers.isRiftArtifact(text);
    const riftPh = isRift ? ph.rift : [];
    const templatePh = isRift ? ph.template : [...ph.rift, ...ph.template];
    const templateOnly = !rift.length && !foreign.length && !shapes.length && !riftPh.length && templatePh.length > 0;
    if (!rift.length && !foreign.length && !shapes.length && !riftPh.length && !templateOnly) continue;
    findings.push({
      file: f,
      rel: path.relative(L.root, f),
      riftBlocks: rift,
      foreign,
      shapes,
      riftPlaceholders: riftPh,
      templatePlaceholders: templatePh.slice(0, 12),
      templateOnly,
      bytes: Buffer.byteLength(text),
    });
  }

  const own = findings.filter((f) => f.riftBlocks.length > 0);
  const foreignFindings = findings.filter((f) => f.foreign.length > 0);
  const dirty = findings.filter((f) => f.riftPlaceholders.length > 0);
  const templateOnly = findings.filter((f) => f.templateOnly);

  return {
    home: L.root,
    scanned: files.size,
    findings,
    summary: {
      own: own.length,
      foreign: foreignFindings.length,
      placeholderLeftovers: dirty.length,
      templatePlaceholders: templateOnly.length,
      injectShapes: findings.filter((f) => !f.templateOnly).length,
      clean: foreignFindings.length === 0 && dirty.length === 0,
    },
  };
}

export function scanReport(res) {
  const s = res.summary;
  const facts = res.findings.filter((f) => !f.templateOnly);
  const lines = [
    `RIFT scan · ${res.home}`,
    `扫描文件 ${res.scanned} 个 · 实质命中 ${facts.length} 个 · 他人业务模板占位符 ${s.templatePlaceholders} 个（正常）`,
    `本项目块 ${s.own} · 他方特征 ${s.foreign} · RIFT 占位符残留 ${s.placeholderLeftovers}`,
    '',
  ];
  for (const f of facts) {
    lines.push(`- ${f.rel}`);
    if (f.riftBlocks.length) lines.push(`    RIFT 块: ${f.riftBlocks.map((b) => b.slot).join(', ')}`);
    if (f.foreign.length) lines.push(`    他方特征: ${f.foreign.join(' / ')}`);
    if (f.shapes.length) lines.push(`    注入形态: ${f.shapes.join(' / ')}`);
    if (f.riftPlaceholders.length) lines.push(`    RIFT 占位符残留: ${f.riftPlaceholders.join(' ')}`);
  }
  if (!facts.length) lines.push('（无命中）');
  if (s.templatePlaceholders) {
    lines.push('');
    lines.push(`另：${s.templatePlaceholders} 个文件含 {{TITLE}} / {{AUTHOR}} 这类模板占位符，属于 skill 自身语法，与注入无关，不计入命中。`);
  }
  return lines.join('\n');
}
