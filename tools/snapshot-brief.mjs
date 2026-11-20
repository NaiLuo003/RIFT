#!/usr/bin/env node
/**
 * 把站点快照压成一份可读摘要（零依赖）
 *
 *   node tools/snapshot-brief.mjs --dir snapshot --out snapshot/brief.md
 *
 * 目的：让模型只读一个文件就能做离线分析，避免为读 40 KB HTML 耗尽轮次。
 * 摘要包含：manifest 汇总、响应头、标题与 meta、脚本/样式/链接清单、可见文本前 1.5 KB。
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const opt = (n, d = null) => {
  const i = argv.indexOf(`--${n}`);
  return i === -1 ? d : (argv[i + 1] ?? true);
};

const dir = path.resolve(String(opt('dir', 'snapshot')));
const outFile = path.resolve(String(opt('out', path.join(dir, 'brief.md'))));

const read = (f) => {
  const p = path.join(dir, f);
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
};

const manifest = JSON.parse(read('manifest.json') || '{}');
const assets = JSON.parse(read('assets.json') || '{"scripts":[],"styles":[],"links":[]}');
const html = read('index.html');
const headers = read('index.html.headers.json');

const title = (html.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] ?? '';
const metas = [...html.matchAll(/<meta[^>]+(?:name|property)=["']([^"']+)["'][^>]*content=["']([^"']*)["']/gi)]
  .map((m) => `${m[1]}=${m[2]}`)
  .slice(0, 20);
const text = html
  .replace(/<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()
  .slice(0, 1500);

const brief = [
  '# 站点快照摘要',
  '',
  `- 来源：${manifest.url ?? '(未知)'}`,
  `- 抓取时间：${manifest.fetchedAt ?? '(未知)'}`,
  `- 首页状态：${manifest.summary?.status ?? '?'} · ${manifest.summary?.bytes ?? 0} 字节`,
  '',
  '## 响应头',
  '',
  '```json',
  headers.slice(0, 1200),
  '```',
  '',
  '## 标题与 meta',
  '',
  `- title: ${title || '(空)'}`,
  ...metas.map((m) => `- ${m}`),
  '',
  '## 同源资源',
  '',
  '### scripts',
  ...(assets.scripts?.length ? assets.scripts.map((s) => `- ${s}`) : ['- (无)']),
  '',
  '### styles',
  ...(assets.styles?.length ? assets.styles.map((s) => `- ${s}`) : ['- (无)']),
  '',
  '### links',
  ...(assets.links?.length ? assets.links.slice(0, 40).map((s) => `- ${s}`) : ['- (无)']),
  '',
  '## 可见文本（前 1500 字符）',
  '',
  '```text',
  text,
  '```',
  '',
  '## 清单',
  '',
  '| 请求 | 状态 | 字节 | content-type |',
  '| --- | --- | --- | --- |',
  ...(manifest.items ?? []).map((i) => `| ${i.path} | ${i.status ?? i.error} | ${i.bytes ?? 0} | ${i.contentType ?? ''} |`),
  '',
].join('\n');

fs.writeFileSync(outFile, brief, 'utf8');
console.log(`brief 已写出：${outFile}（${Buffer.byteLength(brief)} 字节）`);
