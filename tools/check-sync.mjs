#!/usr/bin/env node
/**
 * 同步状态校验：版本号、examples 生成物、CHANGELOG、技能生成物
 *
 * 检查项：
 *   1. package.json / lib/render.js META.VERSION 一致（META.VERSION 现在直接读 package.json，此项防回退）
 *   2. CHANGELOG.md 有当前版本的条目
 *   3. examples/*.rendered.md 头部的 `RIFT v…` 与 package.json 一致
 *   4. examples/README.md 标注的对应版本与 package.json 一致
 *   5. README 顶部 / enable.bat / disable.bat / ARCHITECTURE 示例版本与 package.json 一致
 *   6. templates/skills/ 生成物与 registry 一致（复用 gen-skills.mjs --check）
 *
 * 用法：node tools/check-sync.mjs [--json]
 * 退出码：0 全同步；1 有漂移。CI / 发版前跑一遍即可。
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { repoRoot } from '../lib/paths.js';

const root = repoRoot();
const jsonOut = process.argv.includes('--json');
const checks = [];
const push = (id, ok, detail) => checks.push({ id, ok: Boolean(ok), detail });

const pkgVersion = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const changelog = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8');
const readme = fs.readFileSync(path.join(root, 'examples/README.md'), 'utf8');

// 1. render.js 里的 VERSION 必须是从 package.json 读的（防有人改回硬编码）
const renderSrc = fs.readFileSync(path.join(root, 'lib/render.js'), 'utf8');
const hardcoded = renderSrc.match(/VERSION:\s*'(?!<\/?[a-z])\d[\d.]*'/);
push(
  'meta.version-source',
  !hardcoded,
  hardcoded ? `META.VERSION 硬编码了 '${hardcoded[1]}'，应改为读 package.json` : 'META.VERSION 读自 package.json',
);

// 2. CHANGELOG 有当前版本条目（允许 "## <version>" 或 "## Unreleased" 暂代，但不能两边都缺）
const head = changelog.match(/^##\s+(.+)$/m)?.[1] ?? '';
const hasCurrent = new RegExp(`^##\\s+${pkgVersion.replace(/\./g, '\\.')}`, 'm').test(changelog);
const hasUnreleased = /^##\s+Unreleased/im.test(changelog);
push(
  'changelog.current',
  hasCurrent || hasUnreleased,
  hasCurrent ? `CHANGELOG 有 ${pkgVersion} 条目` : hasUnreleased ? `CHANGELOG 只有 Unreleased，尚无 ${pkgVersion} 条目` : `CHANGELOG 头部是 "${head}"，无 ${pkgVersion} 条目`,
);

// 3. examples 头部版本
const exampleFiles = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.rendered.md'));
for (const f of exampleFiles) {
  const text = fs.readFileSync(path.join(root, 'examples', f), 'utf8');
  const v = text.match(/RIFT v(\d[\d.]*)/)?.[1] ?? null;
  push(`examples.${f}`, v === pkgVersion, v === pkgVersion ? `头部 v${v}` : `头部 v${v} ≠ v${pkgVersion}`);
}

// 4. examples/README.md 的对应版本行
const readmeV = readme.match(/对应版本[：:]\s*\*\*v?([\d.]+)\*\*/)?.[1] ?? null;
push('examples.readme', readmeV === pkgVersion, readmeV === pkgVersion ? `标注 v${readmeV}` : `标注 v${readmeV} ≠ v${pkgVersion}`);

// 4.1 README 顶部版本
const topReadme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
const topV = topReadme.match(/^>\s*版本\s*v?([\d.]+)/m)?.[1] ?? null;
push('readme.version', topV === pkgVersion, topV === pkgVersion ? `顶部 v${topV}` : `顶部 v${topV} ≠ v${pkgVersion}`);

// 4.2 bat 横幅版本
for (const f of ['enable.bat', 'disable.bat']) {
  const text = fs.readFileSync(path.join(root, f), 'latin1');
  const v = text.match(/version:\s*([\d.]+)/)?.[1] ?? null;
  push(`bat.${f}.version`, v === pkgVersion, v === pkgVersion ? `横幅 v${v}` : `横幅 v${v} ≠ v${pkgVersion}`);
}

// 4.3 架构文档示例标记块版本
const arch = fs.readFileSync(path.join(root, 'docs/ARCHITECTURE.md'), 'utf8');
const archV = arch.match(/RIFT-CLAUDE:BEGIN v([\d.]+)/)?.[1] ?? null;
push('docs.architecture.version', archV === pkgVersion, archV === pkgVersion ? `示例 v${archV}` : `示例 v${archV} ≠ v${pkgVersion}`);

// 5. 技能生成物新鲜度（gen-skills.mjs --check，一致时输出不含"落后"）
let genOut = '';
try {
  genOut = execFileSync(process.execPath, [path.join(root, 'tools/gen-skills.mjs'), '--check'], { encoding: 'utf8' });
} catch (err) {
  genOut = String(err.stdout ?? err);
}
push('skills.generated', !/落后|stale|mismatch/i.test(genOut), genOut.trim().split('\n')[0] || genOut.trim());

// 6. 预设版本一致性：四个预设应保持同一 version（预设独立于包版本）
const presetFiles = fs.readdirSync(path.join(root, 'presets')).filter((f) => f.endsWith('.json'));
const presetVersions = new Map();
for (const f of presetFiles) {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(root, 'presets', f), 'utf8'));
    presetVersions.set(j.name ?? f, j.version ?? null);
  } catch { /* 非法 JSON 由其他检查覆盖 */ }
}
const distinct = new Set([...presetVersions.values()]);
push(
  'presets.version',
  distinct.size <= 1 && !distinct.has(null),
  distinct.size <= 1
    ? `四个预设同为 v${[...distinct][0] ?? '?'}（${[...presetVersions.keys()].join(' / ')}）`
    : `预设版本不一致：${[...presetVersions].map(([k, v]) => `${k}=v${v}`).join(' ')}`,
);

const failed = checks.filter((c) => !c.ok);
if (jsonOut) {
  console.log(JSON.stringify({ version: pkgVersion, ok: failed.length === 0, checks }, null, 2));
} else {
  console.log(`RIFT 同步校验 · v${pkgVersion}`);
  for (const c of checks) console.log(`  ${c.ok ? '✓' : '✗'} ${c.id}: ${c.detail}`);
  console.log(failed.length === 0 ? '全部同步' : `${failed.length} 项漂移`);
}
process.exit(failed.length === 0 ? 0 : 1);
