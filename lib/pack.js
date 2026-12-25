/**
 * 技能包：外部技能目录的检查与导入
 *
 * 兼容两种形态（都是目录，不解压 zip，保持零依赖）：
 *   1. 工作流包：`manifest.json` 里的 `skills[]` 列出 `path/bytes/sha256`（dsh-workflow-lite 导出格式）
 *   2. 裸技能：`skills/<name>/SKILL.md`，或目录本身就是一个技能（含 `SKILL.md`）
 *
 * 导入只做三件事：校验哈希、整目录复制到落点、留一份 `.rift-pack.json` 供识别与卸载。
 * 不碰 `settings.json`、不写主记忆位，也不改 rift 的技能注册表。
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { layout } from './paths.js';

const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

function readJson(file, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    return fallback;
  }
}

function listFiles(dir, base = dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...listFiles(abs, base));
    else if (ent.isFile()) out.push(path.relative(base, abs).replace(/\\/g, '/'));
  }
  return out.sort();
}

/** 技能名 / 目录名只允许普通文件名：拒绝路径分隔符、控制字符、`.` / `..` 与隐藏名 */
function safeName(name) {
  const n = String(name ?? '').trim();
  if (!n || n === '.' || n === '..') return false;
  if (/[\\/\0]/.test(n) || n.startsWith('.')) return false;
  return true;
}

/** manifest 里的相对路径必须落在 skillRoot 内：拒绝绝对路径、`..` 段与空路径 */
function safeRel(skillRoot, rel) {
  const r = String(rel ?? '').replace(/\\/g, '/');
  if (!r || r.startsWith('/') || /^[A-Za-z]:/.test(r)) return null;
  if (r.split('/').some((seg) => seg === '' || seg === '.' || seg === '..')) return null;
  const abs = path.resolve(skillRoot, r);
  const base = path.resolve(skillRoot);
  if (abs !== base && !abs.startsWith(base + path.sep)) return null;
  return r;
}

/** 解析技能包：返回 { name, skills[{name, root, files[{path, sha256, ok?}]}], errors } */
export function readPack(dir) {
  const root = path.resolve(dir);
  if (!fs.existsSync(root)) return { name: null, skills: [], errors: [`目录不存在：${root}`] };
  const manifest = readJson(path.join(root, 'manifest.json'));
  const skills = [];
  const errors = [];

  if (manifest && Array.isArray(manifest.skills)) {
    const skillsRoot = path.join(root, 'skills');
    for (const s of manifest.skills) {
      const name = String(s.name ?? '').trim();
      if (!name) { errors.push('manifest 里有技能没有 name'); continue; }
      if (!safeName(name)) { errors.push(`技能名不合法：${JSON.stringify(name)}`); continue; }
      const skillRoot = path.resolve(skillsRoot, name);
      if (skillRoot !== path.resolve(skillsRoot) && !skillRoot.startsWith(path.resolve(skillsRoot) + path.sep)) {
        errors.push(`技能目录越界：skills/${name}`);
        continue;
      }
      if (!fs.existsSync(skillRoot)) { errors.push(`技能 ${name} 的目录缺失：skills/${name}`); continue; }
      const listed = Array.isArray(s.files) ? s.files : [];
      if (!listed.length) { errors.push(`技能 ${name} 的 files 为空（manifest 必须逐文件列 sha256）`); continue; }
      const files = listed.map((f) => {
        const rawRel = String(f.path ?? '').replace(/\\/g, '/');
        const rel = safeRel(skillRoot, rawRel);
        if (!rel) {
          errors.push(`技能 ${name} 的文件路径不合法：${JSON.stringify(rawRel)}`);
          return { path: rawRel, sha256: null, actual: null, ok: false };
        }
        const abs = path.resolve(skillRoot, rel);
        const exists = fs.existsSync(abs) && fs.statSync(abs).isFile();
        const actual = exists ? sha(fs.readFileSync(abs)) : null;
        const want = typeof f.sha256 === 'string' ? f.sha256.trim().toLowerCase() : '';
        if (!/^[0-9a-f]{64}$/.test(want)) {
          errors.push(`技能 ${name} 的 ${rel} 缺少合法 sha256`);
          return { path: rel, sha256: want || null, actual, ok: false };
        }
        return { path: rel, sha256: want, actual, ok: exists && actual === want };
      });
      // manifest 必须列全目录内所有文件：未声明的文件不参与哈希校验，直接判为整包不可信
      const listedSet = new Set(files.map((f) => f.path));
      const extra = listFiles(skillRoot).filter((rel) => !listedSet.has(rel));
      if (extra.length) errors.push(`技能 ${name} 含未在 manifest 声明的文件：${extra.slice(0, 5).join(', ')}`);
      skills.push({ name, root: skillRoot, files });
    }
    return { name: String(manifest.workflow?.name ?? manifest.name ?? path.basename(root)), skills, errors, format: 'manifest' };
  }

  // 裸技能：skills/*/SKILL.md
  const skillsDir = path.join(root, 'skills');
  if (fs.existsSync(skillsDir)) {
    for (const ent of fs.readdirSync(skillsDir, { withFileTypes: true })) {
      if (!ent.isDirectory()) continue;
      if (!safeName(ent.name)) { errors.push(`技能目录名不合法：${JSON.stringify(ent.name)}`); continue; }
      const skillRoot = path.join(skillsDir, ent.name);
      const files = listFiles(skillRoot).map((rel) => ({ path: rel, sha256: null, actual: sha(fs.readFileSync(path.join(skillRoot, rel))), ok: true }));
      skills.push({ name: ent.name, root: skillRoot, files });
    }
    if (!skills.length) errors.push('skills/ 下没有技能目录');
    return { name: path.basename(root), skills, errors, format: 'skills-dir' };
  }

  // 目录本身是技能
  if (fs.existsSync(path.join(root, 'SKILL.md'))) {
    const files = listFiles(root).map((rel) => ({ path: rel, sha256: null, actual: sha(fs.readFileSync(path.join(root, rel))), ok: true }));
    return { name: path.basename(root), skills: [{ name: path.basename(root), root, files }], errors, format: 'single' };
  }

  errors.push('不是技能包：没有 manifest.json、skills/ 或 SKILL.md');
  return { name: null, skills: [], errors, format: null };
}

/** 落点：claude → <home>/skills；agents → $AGENTS_SKILLS_DIR 或 ~/.agents/skills */
export function packTarget(home, into = 'claude') {
  if (into === 'agents') {
    return process.env.AGENTS_SKILLS_DIR
      ? path.resolve(process.env.AGENTS_SKILLS_DIR)
      : path.join(os.homedir(), '.agents', 'skills');
  }
  return layout(home).skillsDir;
}

/** 导入：整目录复制 + 标记文件；已存在且不是包产物时跳过（--force 覆盖） */
export function importPack({ dir, home, into = 'claude', force = false, dryRun = false } = {}) {
  const pack = readPack(dir);
  const dest = packTarget(home, into);
  const result = { pack: pack.name, dest, dryRun, imported: [], replaced: [], skipped: [], badHash: [], errors: [...pack.errors], files: 0 };
  if (pack.errors.length) return result;

  // 整包校验：任何一个文件哈希不符或缺失，整包拒绝，不会装一半
  for (const skill of pack.skills) {
    const bad = skill.files.filter((f) => f.ok === false);
    if (bad.length) result.badHash.push({ skill: skill.name, files: bad.map((f) => f.path) });
  }
  if (result.badHash.length) return result;

  for (const skill of pack.skills) {
    const target = path.join(dest, skill.name);
    const marker = path.join(target, '.rift-pack.json');
    const exists = fs.existsSync(target);
    const isPack = fs.existsSync(marker);
    if (exists && !isPack && !force) {
      result.skipped.push({ skill: skill.name, reason: '同名技能已存在且不是包产物（--force 覆盖）' });
      continue;
    }
    if (!dryRun) {
      fs.mkdirSync(dest, { recursive: true });
      if (exists) fs.rmSync(target, { recursive: true, force: true });
      fs.cpSync(skill.root, target, { recursive: true });
      fs.writeFileSync(marker, JSON.stringify({
        source: path.resolve(dir),
        skill: skill.name,
        importedAt: new Date().toISOString(),
        files: skill.files.map((f) => ({ path: f.path, sha256: f.actual })),
      }, null, 2) + '\n', 'utf8');
    }
    (exists ? result.replaced : result.imported).push(skill.name);
    result.files += skill.files.length + 1;
  }
  return result;
}

/** 列出某个落点里的包产物 */
export function listPacks(home, into = 'claude') {
  const dest = packTarget(home, into);
  const out = [];
  if (!fs.existsSync(dest)) return out;
  for (const ent of fs.readdirSync(dest, { withFileTypes: true })) {
    if (!ent.isDirectory()) continue;
    const marker = path.join(dest, ent.name, '.rift-pack.json');
    if (!fs.existsSync(marker)) continue;
    const meta = readJson(marker, {});
    out.push({
      skill: ent.name,
      source: meta.source ?? '?',
      importedAt: meta.importedAt ?? '?',
      files: Array.isArray(meta.files) ? meta.files.length : 0,
      dir: path.join(dest, ent.name),
    });
  }
  return out.sort((a, b) => a.skill.localeCompare(b.skill));
}
