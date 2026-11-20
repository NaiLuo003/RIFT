/**
 * 加密资源装载（仅 exe 运行态）
 *
 * 分发的 resources.rift 是 AES-256-GCM 密文（build-exe.mjs 生成，密钥混淆进 bundle）。
 * 首次使用时解密到 os.tmpdir() 下的随机目录，进程退出（含 Ctrl+C / 正常退出）清理。
 * 磁盘上明文模板存在的窗口 = 进程运行期，且目录名随机、权限限当前用户。
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

const MAGIC = 'RIFTPKG1';

/** 由构建期注入的碎片重建密钥（每片字符反转 + 运行时 join，静态扫描拿不到完整密钥） */
function materializeKey() {
  let parts = globalThis.RIFT_KEY_PARTS;
  if (Array.isArray(parts) && globalThis.RIFT_KEY_REV) parts = parts.map((p) => p.split('').reverse().join(''));
  if (!Array.isArray(parts) || parts.length !== 4) throw new Error('RIFT_KEY_PARTS 未注入');
  return Buffer.from(parts.join(''), 'hex');
}

let cacheDir = null;
let unlocked = false;

function cleanup() {
  if (cacheDir) {
    try { fs.rmSync(cacheDir, { recursive: true, force: true }); } catch { /* 退出竞态 */ }
    cacheDir = null;
  }
}

function registerExitHooks() {
  process.once('exit', cleanup);
  process.once('SIGINT', () => { cleanup(); process.exit(130); });
  process.once('SIGTERM', () => { cleanup(); process.exit(143); });
}

/** 解包 resources.rift → 临时目录，返回其根路径 */
export function unlockResources(encPath, resFallbackDir) {
  // 已有明文 resources/（开发态 / 老版本分发）→ 不动
  if (fs.existsSync(path.join(resFallbackDir, 'templates'))) return resFallbackDir;
  if (unlocked && cacheDir) return cacheDir;

  const raw = fs.readFileSync(encPath);
  if (raw.toString('latin1', 0, 8) !== MAGIC) throw new Error(`resources.rift 魔数不符`);
  const iv = raw.subarray(8, 20);
  const tag = raw.subarray(20, 36);
  const data = raw.subarray(36);

  // 完整性锚：exe 自身哈希作为 GCM 的 AAD（构建时掺入）。
  // 改 exe 任何字节 → AAD 不匹配 → 解密认证失败 → 拒绝运行。密钥在加密 jsc 内，无法重签。
  const exeHash = sha256File(process.execPath);
  const key = materializeKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv, { authTagLength: 16 });
  decipher.setAAD(exeHash);
  decipher.setAuthTag(tag);
  const tarBuf = Buffer.concat([decipher.update(data), decipher.final()]);

  // 临时目录：优先系统 Temp，失败（受限环境）回退 exe 同目录 .rift-cache/
  try {
    cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rift-res-'));
  } catch {
    cacheDir = fs.mkdtempSync(path.join(path.dirname(encPath), '.rift-cache-'));
  }
  unpackTar(tarBuf, cacheDir);
  registerExitHooks();
  unlocked = true;
  return cacheDir;
}

function sha256File(p) {
  const h = crypto.createHash('sha256');
  h.update(fs.readFileSync(p));
  return h.digest();
}

/** build 端打包格式：[nameLen u32][name utf8][fileLen u32][bytes]… */
function unpackTar(buf, dest) {
  let off = 0;
  while (off < buf.length) {
    if (off + 8 > buf.length) break;
    const nameLen = buf.readUInt32LE(off); off += 4;
    const name = buf.toString('utf8', off, off + nameLen); off += nameLen;
    const fileLen = buf.readUInt32LE(off); off += 4;
    const content = buf.subarray(off, off + fileLen); off += fileLen;
    const target = path.join(dest, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
}

/** 是否启用加密资源（bundle 注入 RIFT_KEY_PARTS 即启用） */
export const RESOURCES_ENCRYPTED = Array.isArray(globalThis.RIFT_KEY_PARTS);
