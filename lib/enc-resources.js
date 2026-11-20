/**
 * 加密资源装载（仅 exe 运行态）
 *
 * 分发的 resources.rift 是 AES-256-GCM 密文（build-exe.mjs 生成，密钥混淆进 bundle）。
 * 解密后进**内存文件系统**（Map），不落盘 —— 上一版落临时目录会被进程运行期间拷走（T5 实测）。
 * 磁盘明文窗口 = 0。
 *
 * 完整性锚：exe 自身哈希作为 GCM 的 AAD（构建时掺入）。
 * 改 exe 任何字节 → AAD 不匹配 → 解密认证失败 → 拒绝运行。密钥在加密 jsc 内，无法重签。
 *
 * @author wzzbl
 */
import fs from 'node:fs';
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

/** 内存文件系统：rel → Buffer */
const memFiles = new Map();
let unlocked = false;

function sha256File(p) {
  const h = crypto.createHash('sha256');
  h.update(fs.readFileSync(p));
  return h.digest();
}

/** 解密 resources.rift → 内存。返回 true 表示已就绪 */
export function unlockResources(encPath) {
  if (unlocked) return true;
  if (!fs.existsSync(encPath)) return false;

  const raw = fs.readFileSync(encPath);
  if (raw.toString('latin1', 0, 8) !== MAGIC) throw new Error(`resources.rift 魔数不符`);
  const iv = raw.subarray(8, 20);
  const tag = raw.subarray(20, 36);
  const data = raw.subarray(36);

  const exeHash = sha256File(process.execPath);
  const key = materializeKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv, { authTagLength: 16 });
  decipher.setAAD(exeHash);
  decipher.setAuthTag(tag);
  const tarBuf = Buffer.concat([decipher.update(data), decipher.final()]);

  // 解包到内存
  let off = 0;
  while (off < tarBuf.length) {
    if (off + 8 > tarBuf.length) break;
    const nameLen = tarBuf.readUInt32LE(off); off += 4;
    const name = tarBuf.toString('utf8', off, off + nameLen); off += nameLen;
    const fileLen = tarBuf.readUInt32LE(off); off += 4;
    memFiles.set(name, Buffer.from(tarBuf.subarray(off, off + fileLen))); off += fileLen;
  }
  unlocked = true;
  return true;
}

/** 内存 FS 是否就绪 */
export const memReady = () => unlocked;

/** 列出某个顶层目录下的相对路径（如 list('presets') → ['lite.json', …]） */
export function memList(dir) {
  const prefix = dir.endsWith('/') ? dir : dir + '/';
  return [...memFiles.keys()]
    .filter((k) => k.startsWith(prefix))
    .map((k) => k.slice(prefix.length))
    .filter((k) => !k.includes('/')); // 顶层条目；要递归再传更深路径
}

/** 读内存文件，返回 string；不存在返回 null */
export function memRead(rel) {
  const buf = memFiles.get(rel.replace(/\\/g, '/'));
  return buf ? buf.toString('utf8') : null;
}

/** 读内存文件（Buffer）；不存在返回 null */
export function memReadBuf(rel) {
  const buf = memFiles.get(rel.replace(/\\/g, '/'));
  return buf ? Buffer.from(buf) : null;
}

/** 是否启用加密资源（bundle 注入 RIFT_KEY_PARTS 即启用） */
export const RESOURCES_ENCRYPTED = Array.isArray(globalThis.RIFT_KEY_PARTS);
