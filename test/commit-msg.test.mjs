#!/usr/bin/env node
/**
 * 提交信息校验器自测
 *
 *   node test/commit-msg.test.mjs
 *
 * 覆盖：合法 type / scope / 中文描述 / merge 与 revert 放行；非法 type / 缺冒号 /
 * 句号结尾 / 大写 scope / 超长标题 / 空 subject。
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const here = import.meta.dirname;
const checker = path.join(here, '..', 'tools', 'check-commit-msg.mjs');

const cases = [
  ['feat(cli): 新增 --skills 覆盖技能档位', 0, '标准 feat + scope'],
  ['fix(scan): 按文件身份判定占位符归属，避免误报他人模板', 0, '中文描述'],
  ['docs(readme): 删除与参考样本的对比章节', 0, 'docs'],
  ['chore: 更新依赖', 0, '无 scope'],
  ['feat(templates,skills): 修正占位符归属', 0, '多 scope'],
  ['Merge branch main into dev', 0, 'merge 放行'],
  ['Revert "feat(cli): 新增 --skills"', 0, 'revert 放行'],
  ['feat(cli)!: 移除 --legacy 参数', 0, 'breaking 用 !'],
  ['fix: bug', 0, '语料空洞但格式合规（不阻断）'],
  ['update code', 1, '缺 type'],
  ['Feat: 新功能', 1, 'type 大写'],
  ['feat 新功能', 1, '缺冒号'],
  ['fix: 修复了一个问题。', 1, '结尾句号'],
  ['feat(CLI): 大写 scope', 1, 'scope 非 kebab'],
  ['feat: ', 1, '空 subject'],
  ['feat: ' + '超长描述'.repeat(20), 1, 'subject 超长（80 字符）'],
];

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rift-cm-'));
let pass = 0;
for (const [msg, want, label] of cases) {
  const f = path.join(dir, 'm.txt');
  fs.writeFileSync(f, msg + '\n', 'utf8');
  const r = spawnSync(process.execPath, [checker, f], { encoding: 'utf8' });
  const ok = r.status === want;
  if (ok) pass++;
  console.log(`${ok ? '  ok ' : '  !! '} ${String(r.status).padStart(2)} 期望 ${want}  ${label}`);
  if (!ok) console.log(`      ${r.stderr.split('\n').filter(Boolean).slice(0, 2).join(' | ')}`);
}
fs.rmSync(dir, { recursive: true, force: true });

console.log(`\n${pass}/${cases.length} 通过`);
process.exitCode = pass === cases.length ? 0 : 1;
