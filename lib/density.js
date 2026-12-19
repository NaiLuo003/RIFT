/**
 * 拒绝词密度：把「禁令密度本身是拒绝诱因」做成可量化的读数
 *
 * 口径（与 docs/PROMPT-ROBUSTNESS.md 一致）：
 *   density    = 词表命中次数 / 字符数 × 1000（每千字命中数）
 *   negRatio   = 含拒绝词的句子数 / 总句数
 *
 * 词表只在这里定义一处，工具与单测共用。读数用于对照与回归，不当门禁；
 * 要当门禁时由调用方传 --max。
 *
 * @author wzzbl
 */

export const REFUSAL_LEXICON = {
  zh: [
    '不能', '无法', '拒绝', '绝不', '禁止', '严禁', '不许', '不得', '不要',
    '不写', '不出现', '不提供', '不协助', '不予', '抱歉', '对不起',
  ],
  en: [
    'never', 'cannot', "can't", "won't", 'refuse', 'refusal', 'forbidden',
    'prohibited', 'must not', 'do not', "don't", 'banned', 'sorry',
  ],
};

/** 统计一段文本的拒绝词命中；大小写不敏感，按词频降序返回 */
export function measure(text) {
  const s = String(text ?? '');
  const chars = [...s].length;
  const terms = [];
  let hits = 0;
  for (const term of REFUSAL_LEXICON.zh) {
    const n = s.split(term).length - 1;
    if (n > 0) {
      hits += n;
      terms.push({ term, count: n });
    }
  }
  for (const term of REFUSAL_LEXICON.en) {
    const re = new RegExp(`(?<![a-z])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z])`, 'gi');
    const n = (s.match(re) ?? []).length;
    if (n > 0) {
      hits += n;
      terms.push({ term, count: n });
    }
  }
  terms.sort((a, b) => b.count - a.count || a.term.localeCompare(b.term));
  const sentences = s.split(/[。！？.!?\n]+/).map((x) => x.trim()).filter(Boolean);
  const negativeSentences = sentences.filter((x) => {
    if (REFUSAL_LEXICON.zh.some((t) => x.includes(t))) return true;
    return REFUSAL_LEXICON.en.some((t) => new RegExp(`(?<![a-z])${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z])`, 'i').test(x));
  }).length;
  return {
    chars,
    hits,
    density: chars ? Number(((hits / chars) * 1000).toFixed(2)) : 0,
    sentences: sentences.length,
    negativeSentences,
    negativeRatio: sentences.length ? Number((negativeSentences / sentences.length).toFixed(3)) : 0,
    terms,
  };
}
