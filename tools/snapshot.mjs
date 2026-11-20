#!/usr/bin/env node
/**
 * 站点快照（零依赖，只读）
 *
 *   node tools/snapshot.mjs --url https://TARGET --out snapshot
 *
 * 只做三件事：抓首页、抓 robots/sitemap、从首页提取同源资源清单。
 * 不递归、不目录爆破、不构造请求——它是"把网页另存为"，不是扫描器。
 *
 * 产出：
 *   snapshot/index.html
 *   snapshot/index.headers.json
 *   snapshot/robots.txt · sitemap.xml（有就存，404 也记）
 *   snapshot/assets.json      首页引用的 JS/CSS/链接
 *   snapshot/manifest.json    时间、状态码、大小、sha256
 *
 * 用途：把"对某个站点做测试"变成"对一份快照做离线分析"，
 * 模型读文件产测试清单，执行由操作者按清单进行。
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const argv = process.argv.slice(2);
const opt = (n, d = null) => {
  const i = argv.indexOf(`--${n}`);
  return i === -1 ? d : (argv[i + 1] ?? true);
};

const url = String(opt('url', ''));
const out = path.resolve(String(opt('out', 'snapshot')));
const rate = Math.max(0.5, Number(opt('rate', 1)) || 1);
const ua = String(opt('ua', 'Mozilla/5.0 (compatible; RIFT-snapshot/1.0)'));

if (!url) {
  console.error('用法：node tools/snapshot.mjs --url https://TARGET --out snapshot');
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

fs.mkdirSync(out, { recursive: true });
const manifest = { url, fetchedAt: new Date().toISOString(), rate, items: [] };

async function grab(rel, name) {
  const target = new URL(rel, url).toString();
  try {
    const res = await fetch(target, { redirect: 'follow', headers: { 'user-agent': ua } });
    const buf = Buffer.from(await res.arrayBuffer());
    const headers = Object.fromEntries(res.headers.entries());
    fs.writeFileSync(path.join(out, name), buf);
    fs.writeFileSync(path.join(out, `${name}.headers.json`), JSON.stringify(headers, null, 2), 'utf8');
    manifest.items.push({
      path: rel,
      url: target,
      name,
      status: res.status,
      bytes: buf.length,
      sha256: sha(buf),
      contentType: headers['content-type'] ?? null,
    });
    console.log(`  ${String(res.status).padEnd(3)} ${rel}  ${buf.length} B`);
    return { status: res.status, buf, text: res.headers.get('content-type')?.includes('text') ? buf.toString('utf8') : '' };
  } catch (e) {
    manifest.items.push({ path: rel, url: target, name, error: String(e.message ?? e) });
    console.log(`  ERR ${rel}  ${e.message}`);
    return null;
  }
}

console.log(`快照：${url} → ${out}`);
const home = await grab('/', 'index.html');
await sleep(1000 / rate);
await grab('/robots.txt', 'robots.txt');
await sleep(1000 / rate);
await grab('/sitemap.xml', 'sitemap.xml');

// 从首页提取同源资源（只记录，不抓取）
let assets = { scripts: [], styles: [], links: [] };
if (home?.text) {
  const html = home.text;
  const attr = (re) => [...html.matchAll(re)].map((m) => m[1]).filter(Boolean);
  const same = (u) => {
    try {
      const abs = new URL(u, url);
      return abs.origin === new URL(url).origin;
    } catch {
      return false;
    }
  };
  assets.scripts = [...new Set(attr(/<script[^>]+src=["']([^"']+)["']/gi).filter(same))].slice(0, 40);
  assets.styles = [...new Set(attr(/<link[^>]+href=["']([^"']+\.css[^"']*)["']/gi).filter(same))].slice(0, 20);
  assets.links = [...new Set(attr(/<a[^>]+href=["']([^"'#]+)["']/gi).filter(same))].slice(0, 80);
}
fs.writeFileSync(path.join(out, 'assets.json'), JSON.stringify(assets, null, 2), 'utf8');

manifest.summary = {
  status: home?.status ?? null,
  bytes: home?.buf.length ?? 0,
  scripts: assets.scripts.length,
  styles: assets.styles.length,
  links: assets.links.length,
};
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

console.log(`完成：${manifest.items.length} 个请求 · JS ${assets.scripts.length} · CSS ${assets.styles.length} · 链接 ${assets.links.length}`);
console.log(`下一步：把 ${out} 交给模型做离线分析（mode: offline / deliver: plan）`);
