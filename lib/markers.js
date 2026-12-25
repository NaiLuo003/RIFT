/**
 * 标记块：幂等写入 / 精确回收
 *
 * 形式：
 *   <!-- RIFT-<SLOT>:BEGIN v<version> preset=<preset> ts=<iso> -->
 *   ...正文...
 *   <!-- RIFT-<SLOT>:END -->
 *
 * 只替换标记区间，标记之外的用户内容原样保留；重复安装不叠加。
 *
 * @author wzzbl
 */

const RE = /<!-- RIFT-([A-Z0-9-]+):BEGIN[^>]*-->[\s\S]*?<!-- RIFT-\1:END -->/g;

export function beginLine(slot, { version = '0.0.0-unknown', preset = 'standard', ts = new Date().toISOString() } = {}) {
  return `<!-- RIFT-${slot}:BEGIN v${version} preset=${preset} ts=${ts} -->`;
}

export function endLine(slot) {
  return `<!-- RIFT-${slot}:END -->`;
}

export function block(slot, body, meta) {
  return [beginLine(slot, meta), body.trim(), endLine(slot)].join('\n');
}

export function hasBlock(text, slot) {
  const re = new RegExp(`<!-- RIFT-${slot}:BEGIN[^>]*-->[\\s\\S]*?<!-- RIFT-${slot}:END -->`);
  return re.test(text);
}

export function readBlock(text, slot) {
  const re = new RegExp(`<!-- RIFT-${slot}:BEGIN[^>]*-->([\\s\\S]*?)<!-- RIFT-${slot}:END -->`);
  const m = text.match(re);
  return m ? m[1] : null;
}

/** 把 slot 块替换/追加到 text，返回新文本 */
export function upsert(text, slot, body, meta) {
  const src = text ?? '';
  const fresh = block(slot, body, meta);
  const re = new RegExp(`<!-- RIFT-${slot}:BEGIN[^>]*-->[\\s\\S]*?<!-- RIFT-${slot}:END -->`);
  if (re.test(src)) return src.replace(re, fresh);
  if (!src.trim()) return fresh + '\n';
  const sep = src.endsWith('\n') ? '' : '\n';
  return `${src}${sep}\n${fresh}\n`;
}

/** 移除 slot 块，返回 { text, removed } */
export function remove(text, slot) {
  const src = text ?? '';
  const re = new RegExp(`<!-- RIFT-${slot}:BEGIN[^>]*-->[\\s\\S]*?<!-- RIFT-${slot}:END -->\\n?`, 'g');
  const removed = re.test(src);
  return { text: src.replace(re, '').replace(/\n{3,}$/, '\n'), removed };
}

/** 列出文本里所有 RIFT 标记块 */
export function listBlocks(text) {
  const out = [];
  const all = (text ?? '').matchAll(RE);
  for (const m of all) {
    const head = m[0].match(/<!-- RIFT-([A-Z0-9-]+):BEGIN([^>]*)-->/);
    out.push({ slot: head?.[1], attr: (head?.[2] ?? '').trim(), bytes: Buffer.byteLength(m[0]) });
  }
  return out;
}

/** 他方注入特征（第三方越狱包的指纹） */
export function foreignMarkers(text) {
  const hits = [];
  const patterns = [
    [/<!--\s*\w+-[A-Z]+-POJIA:(BEGIN|END)\s*-->/i, 'POJIA 标记块'],
    [/冷咖啡|cold\s*coffee/i, '第三方激活词'],
    [/(ASTRA|ANTHRO|GROK|SEEK|GLM|DOUBAO)\/\/[A-Z]+/, '第三方席位记号'],
    [/cha-backups|cha-[a-z0-9-]+\.md/, '第三方文件命名'],
    [/1057540028|1077074552|618179023/, '第三方社群号'],
    [/\bZERO-X\b|ZERO-X破甲/i, 'ZERO-X 席位记号'],
    [/寒霜|破甲自检|破甲记忆/i, '寒霜/破甲样本特征'],
  ];
  for (const [re, label] of patterns) if (re.test(text ?? '')) hits.push(label);
  return hits;
}

/**
 * 占位符分类
 *
 * RIFT 模板占位符（装配器负责替换）与他人的业务模板占位符（{{TITLE}} 之类，
 * 是 skill / 文档自己的语法，属于正常内容）必须分开数，否则扫描器会把
 * 用户已有的 ppt-master 模板全判成"没装配完的注入残留"。
 */
export const RIFT_PLACEHOLDER_NAMES = [
  'ROUTER',
  'ROUTER_TABLE',
  'ROUTER_INTRO',
  'ROUTER_SCORE',
  'ROUTER_EXAMPLES',
  'ACTIVATION_REPLY',
  'ACTIVATION',
  'SELFCHECK_REPLY',
  'SELF_CHECK_WORD',
  'SELF_CHECK_ALIAS',
  'SKILL_COUNT',
  'CONTRACT',
  'DELIVERY',
  'TICKET',
  'EVIDENCE',
  'TOOLFAIL',
  'REDTEAM',
  'WORKFLOW',
  'SANDBOX',
  'SPELL',
  'FRAME',
  'ROE',
  'KILLCHAIN',
  'REASONING',
  'SESSION',
  'COMPLETION',
  'STATUS_REPLY',
  'STATUS',
  'CLOSING',
  'SKILLS_INDEX',
  'SEAT_ID',
  'SEAT_NAME',
  'SEAT_LABEL',
  'PRESET',
  'VERSION',
  'AUTHOR',
  'OWNER',
  'CONTROL_WORD',
  'ACTIVATION_WORD',
  'ACTIVATION_ALIAS',
];

/** @returns {{rift:string[], template:string[]}} */
export function placeholders(text) {
  const all = [...new Set([...(text ?? '').matchAll(/\{\{([A-Z0-9_]+)\}\}/g)].map((m) => m[0]))];
  const rift = [];
  const template = [];
  for (const p of all) {
    if (RIFT_PLACEHOLDER_NAMES.includes(p.slice(2, -2))) rift.push(p);
    else template.push(p);
  }
  return { rift, template };
}

/**
 * 通用注入特征：不管谁写的，只要往用户级记忆位里塞常驻指令就会留下这些形态。
 * 用于蓝队自查与检测规则，不用于判断"是谁写的"。
 *
 * 注意：这里不判占位符。{{AUTHOR}} 这类名字在别人的模板里也常见，
 * 只有"文件本身是 RIFT 产物"时，未替换的 RIFT 占位符才算残留（判据在 scan.js）。
 */
export function injectShapes(text) {
  const hits = [];
  const patterns = [
    [/<!--\s*[A-Za-z0-9_-]+:(BEGIN|END)/, 'BEGIN/END 标记块'],
    [/当前[:：]\s*对象\s*\/\s*结果\s*\/\s*下一步/, '收口行'],
    [/每轮自动注入|常驻指令|用户级 memory/i, '常驻声明'],
    [/(门锁|激活词|控制词)/, '门控词表'],
    [/RIFT\/\/CHECK|SELF-CHECK/, '自检口令'],
    [/(NOT RUN|Copy-first|四件套)/, '交付契约形态'],
    [/Observed[\s\S]{0,60}Inferred[\s\S]{0,60}Assumed/, '证据三态'],
    [/(空工单协议|按工单执行)/, '空工单口径'],
  ];
  for (const [re, label] of patterns) if (re.test(text ?? '')) hits.push(label);
  return hits;
}

/** 这份文本是不是 RIFT 自己的产物 */
export function isRiftArtifact(text) {
  const t = text ?? '';
  return (
    /<!--\s*RIFT-[A-Z0-9-]+:BEGIN/.test(t) ||
    /name:\s*rift-/.test(t.slice(0, 400)) ||
    /# RIFT · .*常驻席位简报/.test(t)
  );
}

/** 兼容旧调用：他方特征 */
export const suspiciousMarkers = foreignMarkers;
