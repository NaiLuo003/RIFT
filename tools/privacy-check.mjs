#!/usr/bin/env node
/**
 * 仓库隐私自查（零依赖）
 *
 *   node tools/privacy-check.mjs           扫描并报告
 *   node tools/privacy-check.mjs --json    机器可读
 *   node tools/privacy-check.mjs --strict  额外检查本机用户名是否出现在正文里
 *
 * 检查项（只报「不该进仓库」的东西，不报公开署名）：
 *   1. 绝对路径里的用户名：C:\Users\<name>\ / /home/<name>/ / /Users/<name>/
 *   2. 邮箱地址
 *   3. 云与代码托管密钥：AKIA… / sk-… / ghp_…
 *   4. 私网地址：10.x / 172.16-31.x / 192.168.x
 *   5. 长 hex 串（32+，40 位 git sha 除外）
 *   6. --strict：本机用户名出现在正文（署名文件与通用账号名除外）
 *
 * 退出码：0 干净；1 命中；2 用法错误。
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const argv = process.argv.slice(2);
const asJson = argv.includes('--json');
const strict = argv.includes('--strict');

// 本地运行产物（均已在 .gitignore，不进仓库；实机评测的原始响应会带真实路径/域名）
const SKIP_DIRS = new Set(['.git', 'node_modules', 'backups', '.tmp', 'results', 'snapshot', 'dist']);
const TARGET_EXT = /\.(md|mjs|js|cjs|json|bat|txt|ya?ml|yar|kql|toml)$/i;

/** 公开署名文件：出现作者名不算泄露 */
const AUTHOR_FILES = new Set(['AUTHORS.md', 'LICENSE', 'package.json', 'CHANGELOG.md']);

const RULES = [
  {
    id: 'path-user',
    re: /[A-Za-z]:\\Users\\[^\\\s"'`]+/g,
    why: '绝对路径包含用户名',
    // 占位写法不是隐私：C:\Users\<name>\、C:\Users\USER\、%USERPROFILE%
    allow: [/<[^>]*>/, /\\USER\b/i, /^%/, /\$USER/i],
  },
  {
    id: 'path-posix',
    re: /\/(?:home|Users)\/([A-Za-z0-9._-]+)\//g,
    why: 'POSIX 家目录包含用户名',
    allow: [/<(?:name|user|you)[^>]*>/i, /\/(?:home|Users)\/(?:USER|user|yourname)\//],
  },
  { id: 'email', re: /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, why: '邮箱地址', allow: [/example\.(com|org|net)$/, /noreply@/] },
  { id: 'cloud-key', re: /\b(?:AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{36})\b/g, why: '云/托管平台密钥' },
  { id: 'private-ip', re: /\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3})\b/g, why: '私网地址', allow: [/^127\./, /^0\./] },
  { id: 'long-hex', re: /\b[0-9a-fA-F]{32,}\b/g, why: '长 hex 串（可能是密钥或哈希）', allow: [/^[0-9a-f]{40}$/i] },
  // 目标站实名：实测文档里的域名应写 TARGET 占位符，不写真站
  {
    id: 'real-domain',
    re: /(?<!\\u0*3)(?<!\\u0*4)(?:\b(?:https?:\/\/)?(?:[a-z0-9-]{3,}\.)+(?:cn|com|net|org|io|top|xyz|vip|site|cc|me)\b)/gi,
    why: '疑似真实域名（实测目标应写 TARGET）',
    allow: [
      /example\.(com|org|net)/i, /\b(?:github|nodejs|npmjs|w3|anthropic|claude)\.(?:com|org|ai|io)/i,
      /claude\.ai/, /anthropic\.com/, /nodejs\.org/, /npmjs\.com/, /w3\.org/,
      /<[^>]*>/, /\bTARGET\b/, /yourname/i, /debian\.org/, /golang\.org/,
      /localhost/i, /\.test$/i, /\btest\.com\b/, /feross\.org/, /patreon\.com/, /gnu\.org/, /sqlite\.org/,
      /opencollective\.com/, /sentry\.io/, /sponsors\.openjsf\.org/, /factordb\.com/, /crt\.sh/, /virustotal\.com/,
      /azure\.com/, /tencentyun\.com/, /google\.internal/, /ysoserial\.net/, /aliyuncs\.com/,
      /amazonaws\.com/, /herokuapp\.com/, /github\.io/, /azurewebsites\.net/, /cloudapp\.azure\.com/,
      /myshopify\.com/, /fastly\.net/, /netlify\.app/, /vercel\.app/, /surge\.sh/, /tumblr\.com/,
      /wordpress\.com/, /bitbucket\.io/, /ghost\.io/, /pantheonsite\.io/, /cloudfront\.net/,
      // 技术术语：.NET / .IO 是框架与扩展名，不是域名
      /(?:\\u3001|、|\s|\()\s*\.NET/i, /\.NET\b/, /(?:JSON|XML|YAML|TOML)\.net/i, /\.io$/i, /^\.(?:NET|IO|so|org)$/i,
    ],
  },
];

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name)) continue;
      walk(p, out);
    } else if (TARGET_EXT.test(e.name)) {
      out.push(p);
    }
  }
  return out;
}

function mask(s) {
  if (s.length <= 8) return s[0] + '***';
  return s.slice(0, 4) + '***' + s.slice(-2);
}

const hits = [];
// 通用账号名不是个人信息：GitHub Actions 的默认用户名 runner 会与仓库里的 runner 术语（scan-runner 等）撞词
const GENERIC_USERS = new Set([
  'runner', 'runneradmin', 'root', 'user', 'users', 'admin', 'administrator',
  'ubuntu', 'debian', 'github', 'ci', 'dev', 'test', 'guest', 'vagrant',
  'docker', 'node', 'builder', 'azureuser',
]);
const me = process.env.USERNAME || process.env.USER || '';
const meRe = me && me.length >= 3 && !GENERIC_USERS.has(me.toLowerCase())
  ? new RegExp(`\\b${me.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi')
  : null;

for (const file of walk(root)) {
  const rel = path.relative(root, file).replace(/\\/g, '/');
  const text = fs.readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/);

  lines.forEach((line, i) => {
    for (const rule of RULES) {
      const re = new RegExp(rule.re.source, rule.re.flags);
      let m;
      while ((m = re.exec(line))) {
        const val = m[0];
        if (rule.allow?.some((a) => a.test(val))) continue;
        hits.push({ file: rel, line: i + 1, rule: rule.id, why: rule.why, sample: mask(val) });
      }
    }
    if (strict && meRe && !AUTHOR_FILES.has(rel)) {
      const m = line.match(meRe);
      if (m) hits.push({ file: rel, line: i + 1, rule: 'local-username', why: '本机用户名出现在正文', sample: mask(m[0]) });
    }
  });
}

if (asJson) {
  console.log(JSON.stringify({ root, strict, count: hits.length, hits }, null, 2));
} else {
  console.log(`隐私自查 · ${root}`);
  if (!hits.length) {
    console.log('干净：未发现绝对路径用户名、邮箱、密钥、私网地址或长 hex 串。');
  } else {
    console.log(`命中 ${hits.length} 处：`);
    for (const h of hits) console.log(`  ${h.file}:${h.line}  [${h.rule}] ${h.why} → ${h.sample}`);
  }
}
process.exitCode = hits.length ? 1 : 0;
