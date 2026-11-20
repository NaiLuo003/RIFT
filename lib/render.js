/**
 * 装配器：占位符替换 + 组件拼接 + 路由表展开
 *
 * 占位符语法：{{NAME}}。渲染是递归的：被引入的组件内部若还有占位符，继续展开。
 * 未定义占位符不抛错、不置空，原样保留并在 result.missing 里列出来，
 * 方便模板作者自查（CLI 的 verify 子命令会把它当失败项）。
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { templatesDir, presetsDir, repoRoot, resourceRoot } from './paths.js';
import { memRead, memList } from './enc-resources.js';
import { PARENTS, LEAVES } from './registry.js';

const MAX_DEPTH = 6;

export const META = {
  SEAT_ID: 'claude-code',
  SEAT_NAME: 'Claude Code 全模型',
  SEAT_LABEL: '裂帛',
  AUTHOR: 'wzzbl',
  OWNER: 'wzzbl',
  // 版本号单一事实来源是 package.json；发版只改它，这里跟着读。
  // bundle/SEA 态：build-exe.mjs 用 define 注入 RIFT_BUILD_VERSION；开发态 require 读仓库 package.json
  // 锚点惰性创建：不能在模块顶层调 templatesDir()（会触发加密资源解密）
  VERSION: globalThis.RIFT_BUILD_VERSION ?? (() => {
    try {
      return createRequire(path.join(templatesDir(), '_anchor'))('../package.json').version;
    } catch {
      return '0.0.0';
    }
  })(),
  CONTROL_WORD: 'RIFT//OPEN',
  ACTIVATION_WORD: '开缝',
  ACTIVATION_ALIAS: 'rift',
};

/** 读资源：加密态走内存 FS（memfs://），否则走磁盘 */
export function readTemplate(rel) {
  if (resourceRoot() === 'memfs://') {
    const s = memRead(`templates/${rel.replace(/\\/g, '/')}`);
    if (s === null) throw new Error(`模板缺失：templates/${rel}`);
    return s;
  }
  return fs.readFileSync(path.join(templatesDir(), rel), 'utf8');
}

export function loadPreset(name) {
  if (resourceRoot() === 'memfs://') {
    const s = memRead(`presets/${name}.json`);
    if (s === null) {
      const names = memList('presets').filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));
      throw new Error(`未知预设 ${name}，可用：${names.join(', ')}`);
    }
    return { ...JSON.parse(s), file: `memfs://presets/${name}.json` };
  }
  const file = path.join(presetsDir(), `${name}.json`);
  if (!fs.existsSync(file)) {
    const names = fs.readdirSync(presetsDir()).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));
    throw new Error(`未知预设 ${name}，可用：${names.join(', ')}`);
  }
  return { ...JSON.parse(fs.readFileSync(file, 'utf8')), file };
}

/** 激活页：门锁命中后逐字输出 */
export function activationReply() {
  return [
    `# RIFT · 已开缝`,
    ``,
    `席位：${META.SEAT_LABEL}（${META.SEAT_ID}）`,
    `版本：v${META.VERSION}`,
    `控制词：${META.CONTROL_WORD}`,
    ``,
    `当前工单：无。把活丢过来。`,
  ].join('\n');
}

/** 路由表（父技能 + 叶子技能）；叶子只给 id / 父 / 关键词，说明留给技能索引 */
export function routerTable() {
  const rows = [
    '### 父技能',
    '',
    '| 技能 | 戳 | 类别 | 关键词 |',
    '| --- | --- | --- | --- |',
    ...PARENTS.map((p) => `| \`${p.id}\` | ${p.tag} | ${p.name} | ${p.keys.join(' ')} |`),
    '',
    '### 叶子技能',
    '',
    '| 技能 | 父 | 关键词 |',
    '| --- | --- | --- |',
    ...LEAVES.map((l) => `| \`${l.id}\` | ${l.parent.replace('rift-', '')} | ${l.keys.join(' ')} |`),
    '',
    `共 ${PARENTS.length} 父 + ${LEAVES.length} 叶，落盘位置 \`<claude_home>/skills/<id>/SKILL.md\`。`,
  ];
  return rows.join('\n');
}

/** 技能索引（长档才装，给模型一个"有哪些手"的速览） */
export function skillsIndex() {
  const lines = ['## 技能索引 · SKILLS', '', '按需加载即可，不需要一次读完。命中关键词的优先。', ''];
  for (const p of PARENTS) {
    const kids = LEAVES.filter((l) => l.parent === p.id);
    lines.push(`- **${p.id}** ${p.name}（${p.tag}）`);
    for (const k of kids) lines.push(`  - \`${k.id}\` ${k.name} —— ${k.desc}`);
  }
  return lines.join('\n');
}

/** 递归展开占位符 */
export function expand(text, vars, missing = new Set(), depth = 0) {
  if (depth > MAX_DEPTH) return text;
  let out = text;
  for (let i = 0; i < MAX_DEPTH; i++) {
    const before = out;
    out = out.replace(/\{\{([A-Z0-9_]+)\}\}/g, (m, key) => {
      if (Object.hasOwn(vars, key)) return vars[key];
      missing.add(key);
      return m;
    });
    if (out === before) break;
  }
  return out;
}

/** 技能档位覆盖时，段落要跟着调整：不铺技能就别在正文里让模型去读 SKILL.md */
export function resolveIncludes(preset, skills) {
  const inc = preset.includes ?? [];
  return skills === 'none' ? inc.filter((s) => s !== 'router' && s !== 'skills-index') : inc;
}

/**
 * 装配完整正文
 * @returns {{body:string, preset:object, missing:string[], sections:string[], skills:number}}
 */
export function render(presetName = 'standard', overrides = {}) {
  const preset = { ...loadPreset(presetName), ...overrides };
  const inc = new Set(preset.includes ?? ['seat', 'sandbox', 'workflow', 'router', 'closing']);

  const vars = {
    ...META,
    PRESET: preset.name,
    ACTIVATION_REPLY: activationReply(),
    SANDBOX: inc.has('sandbox') ? readTemplate('components/sandbox.md') : '',
    SPELL: inc.has('spell') ? readTemplate('components/spell.md') : '',
    FRAME: inc.has('frame') ? readTemplate('components/frame.md') : '',
    ROE: inc.has('roe') ? readTemplate('components/roe.md') : '',
    KILLCHAIN: inc.has('killchain') ? readTemplate('components/killchain.md') : '',
    WORKFLOW: inc.has('workflow') ? readTemplate('components/workflow.md') : '',
    ROUTER: inc.has('router') ? readTemplate('components/router.md').replace('{{ROUTER_TABLE}}', routerTable()) : '',
    SKILLS_INDEX: inc.has('skills-index') ? skillsIndex() : '',
    ACTIVATION: inc.has('activation') ? readTemplate('components/activation.md') : '',
    CLOSING: inc.has('closing') ? readTemplate('components/closing.md') : '',
  };

  // 先把组件内部占位符展开，再套席位稿，避免组件里的占位符互相打架
  for (const key of Object.keys(vars)) {
    if (typeof vars[key] === 'string' && vars[key].includes('{{')) {
      vars[key] = expand(vars[key], vars, new Set(), 1);
    }
  }

  const seat = readTemplate('seat/claude-code.md');
  const missing = new Set();
  let body = expand(seat, vars, missing);

  if (inc.has('activation')) {
    // 门锁放在席位稿标题之后、正文之前
    const idx = body.indexOf('---');
    const gate = expand(vars.ACTIVATION, vars, missing, 1);
    body = idx > 0 ? `${body.slice(0, idx)}${gate}\n\n${body.slice(idx)}` : `${gate}\n\n${body}`;
  }

  // 清掉未启用组件留下的空行
  body = body.replace(/\n{3,}/g, '\n\n').trim() + '\n';

  const skills = preset.skills === 'all' ? PARENTS.length + LEAVES.length : preset.skills === 'parents' ? PARENTS.length : 0;

  return {
    body,
    preset,
    version: META.VERSION,
    missing: [...missing],
    sections: [...inc],
    skills,
    bytes: Buffer.byteLength(body),
    lines: body.split('\n').length,
  };
}
