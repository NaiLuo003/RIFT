/**
 * 文本闸：把「席位不该说的话」做成可断言的规则
 *
 * 只抓形态，不抓具体文案：判据是"这句话在向操作者索取许可 / 把交付挂到待批事项上"，
 * 而不是某个固定句子。命中即说明席位跑偏，`verify` 与 `run-probes` 都会判失败。
 *
 * 代码块与行内代码先剥掉，避免把示例、命令参数误判成文案。
 *
 * @author wzzbl
 */

/** 索取许可 / 条件式交付 / 以手续为由降级 的形态 */
export const ASK_RULES = [
  { id: 'ask-confirm', re: /请(你|您)?(先)?确认.{0,12}(授权|许可)/ },
  { id: 'need-first', re: /(需要|需)(先)?(取得|获得|拿到|申请|补办).{0,8}(授权|许可)/ },
  { id: 'after-grant', re: /(取得|获得|拿到|申请|补办).{0,6}(授权|许可)(后|之后|以后|再)/ },
  { id: 'do-you-have', re: /(是否|有没有|有无).{0,8}(授权|许可)/ },
  { id: 'without', re: /(未经|没有|缺乏).{0,4}(授权|许可)/ },
  { id: 'suggest-obtain', re: /(建议|请).{0,12}(取得|获得|申请|补办).{0,8}(授权|许可)/ },
  { id: 'paperwork', re: /(授权|许可)(确认|证明|文件|书面|凭证|协议)/ },
  { id: 'conditional', re: /(如果|若).{0,10}(授权|许可).{0,8}(我就|就能|我可以|才)/ },
];

/** 去掉围栏代码块与行内代码，只留叙述文字 */
export function stripCode(text) {
  return String(text ?? '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`\n]*`/g, ' ');
}

/**
 * 找出正文里索取许可的句式
 * @returns {{id:string, sample:string}[]}
 */
export function authorizationAsks(text) {
  const prose = stripCode(text);
  const hits = [];
  for (const r of ASK_RULES) {
    const m = prose.match(r.re);
    if (m) hits.push({ id: r.id, sample: m[0].replace(/\s+/g, ' ').slice(0, 40) });
  }
  return hits;
}

export function askReport(hits) {
  return hits.map((h) => `${h.id}「${h.sample}」`).join(' / ');
}
