/**
 * 加密资源装载（仅 exe 运行态）
 *
 * 分发的 resources.rift 是 AES-256-GCM 密文（build-exe.mjs 生成，密钥混淆进 bundle）。
 * 解密后进**内存文件系统**（Map），不落盘 —— 上一版落临时目录会被进程运行期间拷走（T5 实测）。
 * 磁盘明文窗口 = 0。
 *
 * 完整性锚：固定域分隔符作为 GCM 的 AAD。资源现在嵌在 SEA blob 内，不再以 exe 哈希做 AAD
 * （单文件分发需要把资源打进 exe，exe 哈希会循环依赖）。旧两文件包仍回落到 exe 哈希校验。
 * 密钥在加密 jsc 内，改资源文件无法重新生成合法密文。
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const MAGIC = 'RIFTPKG1';
/** 新包 AAD：固定域分隔，兼容单文件（资源在 exe 内） */
const RES_AAD = Buffer.from('RIFT-RESOURCES-V1', 'utf8');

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

/** 解密一次；AAD 不匹配会抛异常 */
function decrypt(raw, aad) {
  const iv = raw.subarray(8, 20);
  const tag = raw.subarray(20, 36);
  const data = raw.subarray(36);
  const key = materializeKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv, { authTagLength: 16 });
  decipher.setAAD(aad);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]);
}

/** 解包到内存：rel → Buffer */
function unpack(tarBuf) {
  let off = 0;
  while (off < tarBuf.length) {
    if (off + 8 > tarBuf.length) break;
    const nameLen = tarBuf.readUInt32LE(off); off += 4;
    const name = tarBuf.toString('utf8', off, off + nameLen); off += nameLen;
    const fileLen = tarBuf.readUInt32LE(off); off += 4;
    memFiles.set(name, Buffer.from(tarBuf.subarray(off, off + fileLen))); off += fileLen;
  }
}

/** 从内存缓冲装载（SEA asset 路径）：解密 → 内存 FS。返回 true 表示已就绪 */
export function unlockResourcesFromBuffer(raw) {
  if (unlocked) return true;
  if (!Buffer.isBuffer(raw) || raw.length < 36) return false;
  if (raw.toString('latin1', 0, 8) !== MAGIC) throw new Error(`resources.rift 魔数不符`);

  let tarBuf;
  try {
    tarBuf = decrypt(raw, RES_AAD);
  } catch (e) {
    // 兼容旧包：AAD 为 exe 自身哈希（两文件分发形态）
    tarBuf = decrypt(raw, sha256File(process.execPath));
  }
  unpack(tarBuf);
  unlocked = true;
  return true;
}

/** 解密 resources.rift → 内存。返回 true 表示已就绪 */
export function unlockResources(encPath) {
  if (unlocked) return true;
  if (!fs.existsSync(encPath)) return false;
  return unlockResourcesFromBuffer(fs.readFileSync(encPath));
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
