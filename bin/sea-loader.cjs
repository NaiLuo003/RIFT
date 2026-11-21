/**
 * bytenode loader（SEA 自包含版 + 可测函数）
 *
 * SEA main 就是这个文件：从 node:sea assets 读 rift-bundle.jsc，修复 runtime header，
 * 以 CJS 模块语义执行。零依赖（node:sea / vm / zlib / module 内建）。
 *
 * @author wzzbl
 */
'use strict';
const vm = require('node:vm');
const zlib = require('node:zlib');
const crypto = require('node:crypto');
const Module = require('node:module');
const path = require('node:path');

// ── 反调试闸：inspector 附加 / 调试端口 / NODE_OPTIONS 注入，任一命中即拒绝执行 ──
// RIFT_LOADER_TEST=1 豁免（仅构建期 smoke / dev 测试使用；分发 exe 无此变量）。
// 说明：这挡的是 inspector 协议层的动态调试（VSCode attach、--inspect、chrome devtools）。
// 原生调试器（x64dbg）不受此闸管，那层需要 native code（无编译环境，见 build-exe.mjs 注记）。
function inSeaEnv() {
  try { return require('node:sea').isSea(); } catch { return false; }
}

(function antiDebug() {
  if (process.env.RIFT_LOADER_TEST === '1') return;
  try {
    const inspector = require('node:inspector');
    if (typeof inspector.url === 'function' && inspector.url()) fail();
  } catch { /* 非调试环境 */ }
  const bad = (process.env.NODE_OPTIONS ?? '').match(/--inspect|--debug|--check/) || process.execArgv.join(' ').match(/--inspect|--debug/);
  if (bad) fail();
  // 原生层：x64dbg 等调试器附加检测（N-API addon，SEA asset 释放后即删）
  if (inSeaEnv() && process.env.RIFT_NATIVE_AD === '1') {  // 默认关：SEA 装载外部 addon 会挂起
    try {
      const { getAsset } = require('node:sea');
      const fs = require('node:fs');
      const path = require('node:path');
      const buf = Buffer.from(getAsset('rift-antidebug.node'));
      // 依次尝试 Temp 与 exe 同目录（受限环境 Temp 可能不可写）
      const dirs = [require('node:os').tmpdir(), path.dirname(process.execPath)];
      let loaded = false;
      for (const dir of dirs) {
        const tmp = path.join(dir, `rift-ad-${process.pid}-${Date.now()}.node`);
        try {
          fs.writeFileSync(tmp, buf);
          try {
            // SEA 的 require 只解析内建模块；原生 addon 用 process.dlopen 装载（需 NODE_GYP_MODULE_NAME）
            const mod = { exports: {} };
            process.dlopen(mod, tmp);
            const ad = mod.exports;
            loaded = true;
            if (ad.isDebuggerPresent()) fail();
          } finally {
            try { fs.rmSync(tmp, { force: true }); } catch { /* ignore */ }
          }
          break;
        } catch (e) {
          if (process.env.RIFT_AD_DEBUG) console.error('[ad] attempt failed:', dir, '-', e && e.message);
          if (e && /拒绝执行/.test(String(e.message))) throw e;
          try { fs.rmSync(tmp, { force: true }); } catch { /* ignore */ }
        }
      }
      void loaded;
    } catch (e) {
      if (process.env.RIFT_AD_DEBUG) console.error('[ad] native check skipped:', e && e.message);
      if (e && /拒绝执行/.test(String(e.message))) throw e;
    }
  }
  if (process.env.RIFT_AD_DEBUG) console.error('[ad] native check passed or not applicable');
  function fail() {
    console.error('检测到调试环境，拒绝执行。');
    process.exit(3);
  }
})();

const MAGIC_NUMBER = Buffer.from([0xde, 0xc0]);
const JSC_MAGIC = Buffer.from('RIFTJSC01', 'latin1'); // 加密 jsc 容器

function isBytecode(buf) {
  return buf.subarray(2, 4).equals(MAGIC_NUMBER);
}

/** 加密 jsc 容器：[RIFTJSC01][iv 12][tag 16][aes-256-gcm(jsc)] → 内存解密，不落盘 */
function decryptJsc(raw) {
  if (raw.subarray(0, 9).equals(JSC_MAGIC)) {
    const keyHexParts = globalThis.RIFT_JSC_KEY;
    if (!keyHexParts) throw new Error('RIFT_JSC_KEY 未注入');
    const key = Buffer.from(keyHexParts.join(''), 'hex');
    const iv = raw.subarray(9, 21);
    const tag = raw.subarray(21, 37);
    const d = crypto.createDecipheriv('aes-256-gcm', key, iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(raw.subarray(37)), d.final()]);
  }
  return raw;
}

function isBytecode(buf) {
  return buf.subarray(2, 4).equals(MAGIC_NUMBER);
}

function patchRuntimeHeader(bytecode, dummy) {
  dummy.copy(bytecode, 12, 12, 16); // node>=12：flagHash 区段 [12,16)
}

function compileDummy() {
  const s = new vm.Script('"ಠ_ಠ"', { produceCachedData: true });
  return s.createCachedData ? s.createCachedData() : s.cachedData;
}

/** CJS 包装函数（与 Node module.wrap 相同） */
const WRAP = ['(function (exports, require, module, __filename, __dirname) { ', '\n});'];

/** 编译产物 → 以 CJS 模块语义执行（供 dev 测试与 SEA 共用） */
function runJsc(cachedData, filename) {
  if (!isBytecode(cachedData)) cachedData = zlib.brotliDecompressSync(cachedData);
  patchRuntimeHeader(cachedData, compileDummy());
  const len = cachedData.readUInt32LE(8); // sourceHash → dummy 源长度对齐
  const dummyCode = len > 1 ? '"' + '​'.repeat(len - 2) + '"' : '';
  const script = new vm.Script(dummyCode, { cachedData, filename });
  if (script.cachedDataRejected) throw new Error('字节码与运行时 V8 不兼容（cachedDataRejected）');
  // 以 CJS 语义执行：jsc 里保存的是模块源码的字节码，需要 exports/require/module 上下文
  const fn = script.runInThisContext({ filename });
  const wrapped = typeof fn === 'function' ? fn : null;
  const sourceLen = len; // 保持与 cachedData 对应的源长度一致性
  const mod = new Module(filename, null);
  mod.filename = filename;
  mod.paths = Module._nodeModulePaths(path.dirname(filename));
  const compileFn = wrapped
    ? () => wrapped(mod.exports, mod.require.bind(mod), mod, filename, path.dirname(filename))
    : () => { throw new Error('字节码未包含可执行函数'); };
  void sourceLen;
  const result = compileFn();
  return result === undefined ? mod.exports : result;
}

// SEA 入口：从 assets 读加密 jsc → 内存解密 → 执行（require node:sea 只在 SEA 里可用）
// RIFT_LOADER_TEST=1 → 只导出 runJsc 供 dev 测试
const inSea = (() => { try { return require('node:sea').isSea(); } catch { return false; } })();
if (inSea) {
  const { getAsset } = require('node:sea');
  const jsc = decryptJsc(Buffer.from(getAsset('rift-bundle.jsc')));
  runJsc(jsc, 'rift-bundle.jsc');
}

module.exports = { runJsc };
