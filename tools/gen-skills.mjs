/**
 * 由 lib/registry.js 生成技能文件（单一事实来源 → 落盘模板）
 *
 * 用法：node tools/gen-skills.mjs [--check] [--stats]
 * 产出：templates/skills/<id>/SKILL.md（父 + 叶）、references/*（从 content/ 复制）、INDEX.md
 *
 * 正文分工：
 *   registry            元数据（name/desc/when/keys/params/refs/四步）
 *   content/skills/<id>  正文（body.md）与细节（references/*.md），作者手写
 *   templates/skills/    生成物，勿手改
 *
 * --check 除了比对生成物，还跑结构闸：description 长度/禁语、metadata.keys、正文非空、
 * refs 文件存在。任一不过返回码 1。
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import path from 'node:path';
import { PARENTS, LEAVES, leavesOf, skillDescription, CORE_SKILLS } from '../lib/registry.js';
import { templatesDir, contentDir } from '../lib/paths.js';

const outRoot = path.join(templatesDir(), 'skills');

/** 四步的第四步默认句：不通就换入口，不原地重试 */
const DEFAULT_FAILOVER = '主路两三次没有增量就换入口：换工具 / 换参数 / 换编码 / 换面；把排除项写进结论。';

function frontmatter(name, description, tags, extra = {}) {
  const lines = ['---', `name: ${name}`, `description: ${description}`, 'metadata:', '  author: wzzbl'];
  if (extra.parent) lines.push(`  parent: ${extra.parent}`);
  lines.push(`  tags: [${tags.join(', ')}]`);
  if (extra.keys?.length) lines.push(`  keys: [${extra.keys.map((k) => JSON.stringify(k)).join(', ')}]`);
  lines.push('---', '');
  return lines.join('\n');
}

function parentDoc(p) {
  const kids = leavesOf(p.id);
  return [
    frontmatter(p.id, skillDescription(p, 'parent'), ['rift', 'parent', p.tag.toLowerCase()], { keys: p.keys.slice(0, 6) }),
    `# ${p.id} · ${p.name}（${p.tag}）`,
    '',
    '父技能是分类索引，不是正文。叶子已落盘时直接走叶子；只有叶子未装时才按本文骨架执行。',
    '',
    '## 作业四步',
    '',
    `1. **定位** —— ${p.motion.open}`,
    `2. **最小动作** —— ${p.motion.work}`,
    `3. **判定** —— ${p.motion.close}`,
    `4. **换路** —— ${p.failover ?? DEFAULT_FAILOVER}`,
    '',
    '## 叶子',
    '',
    '| 叶子 | 说明 |',
    '| --- | --- |',
    ...kids.map((k) => `| \`${k.id}\` | ${k.name} —— ${k.desc} |`),
    '',
    '## 缺参',
    '',
    `${p.params.map((x) => `\`${x}\``).join(' / ')} —— 缺哪个填哪个，不追问。`,
    '',
    '当前:对象 / 结果 / 下一步',
    '',
  ].join('\n');
}

/** 作者手写正文：content/skills/<id>/body.md（没有则为空） */
function readBody(id) {
  const f = path.join(contentDir(), 'skills', id, 'body.md');
  return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim() : '';
}

function leafDoc(l) {
  const prose = readBody(l.id);
  const details = l.details?.length
    ? [
        '## 手法',
        '',
        ...l.details.flatMap((d) => [`### ${d.title}`, '', ...d.lines, '']),
      ].join('\n')
    : '';
  return [
    frontmatter(l.id, skillDescription(l), ['rift', 'leaf', l.parent], { parent: l.parent, keys: l.keys }),
    `# ${l.id} · ${l.name}`,
    '',
    `${l.desc}。`,
    '',
    `**父技能**：\`${l.parent}\`　｜　**关键词**：${l.keys.join('、')}`,
    '',
    '## 作业四步',
    '',
    `1. **定位** —— ${l.motion.open}`,
    `2. **最小动作** —— ${l.motion.work}`,
    `3. **判定** —— ${l.motion.close}`,
    `4. **换路** —— ${l.failover ?? DEFAULT_FAILOVER}`,
    '',
    ...(prose ? [prose, ''] : []),
    ...(details ? [details, ''] : []),
    '## 参数',
    '',
    '| 占位符 | 含义 |',
    '| --- | --- |',
    ...l.params.map((p) => `| \`${p}\` | ${paramMeaning(p)} |`),
    '',
    ...(l.refs?.length
      ? [
          '## 引用',
          '',
          '正文只留决策与判据；细节按需 Read，不进常驻上下文。',
          '',
          ...l.refs.map((r) => `- \`references/${r}\``),
          '',
        ]
      : []),
    ...(l.pairs?.length
      ? [
          '## 协同',
          '',
          '本技能单独可用；同装时按需转交，不重复做对方的事。',
          '',
          '| 转给 | 什么时候 |',
          '| --- | --- |',
          ...l.pairs.map((p) => `| \`${p.id}\` | ${p.when} |`),
          '',
        ]
      : []),
    '## 交付',
    '',
    l.out ?? '可执行产物 + 判据：命令/请求可复现，命中与假点各给一条。',
    '',
    '当前:对象 / 结果 / 下一步',
    '',
  ].join('\n');
}

function paramMeaning(p) {
  const map = {
    TARGET: '目标地址或主机（fixture）',
    HOST: '主机名或 IP',
    PORT: '端口',
    DOMAIN: '域名（根域或 AD 域）',
    ENDPOINT: '接口路径',
    API_ENDPOINT: '接口基址（URL）',
    PARAM: '参数名',
    TOKEN: '身份令牌',
    COOKIE: '会话 Cookie',
    HEADER: '关键请求头',
    WORDLIST: '字典路径',
    THREADS: '并发数',
    RATE: '请求速率',
    RESULT_DIR: '结果目录',
    APP: '目标程序路径',
    FILE: '目标文件',
    OFFSET: '文件或内存偏移',
    PATCH_BYTE: '替换字节',
    SERIAL: '序列号/激活码',
    CHECK_FN: '校验函数地址或符号',
    STYLE: '文风描述',
    SEED: '种子值',
    ALGO: '算法名',
    CHECKSUM: '校验和算法',
    DUMP_TOOL: 'dump 工具',
    IAT_FIX: 'IAT 修复方式',
    OEP: '原始入口点',
    SAMPLE: '样本路径',
    MODULE: '模块名',
    BASE_OFFSET: '模块基址偏移',
    POINTER_CHAIN: '指针链',
    GAME_TITLE: '游戏名',
    AC_NAME: '反作弊组件名',
    PROCESS: '进程名',
    STRUCT: '结构体名',
    VIEW_MATRIX: '视图矩阵地址',
    ENTITY_LIST: '实体链表地址',
    FOV: '视场角',
    SMOOTH: '平滑系数',
    RECOIL_TABLE: '后坐力表',
    HANDLE: '进程句柄',
    IMAGE: '镜像路径',
    NAMESPACE: '命名空间',
    SA_TOKEN: 'ServiceAccount 令牌',
    MOUNT: '挂载点',
    CAP: '能力位',
    IMAGE_REF: '镜像引用',
    CONTAINER: '容器 / 镜像标识',
    PACKAGE: '包名',
    REGISTRY: '包源地址',
    CI_VAR: 'CI 变量名',
    HOOK: '钩子类型',
    WAF: '防护产品',
    PROXY_POOL: '代理池',
    PAYLOAD: '载荷',
    OAST_DOMAIN: '带外域名',
    BIN: '目标二进制路径',
    LIBC: 'libc 文件或版本',
    GADGET: 'gadget 地址',
    CHUNK: '堆块尺寸',
    TARGET_ADDR: '写入目标地址',
    VALUE: '写入值',
    CIPHER: '密码算法/模式',
    KEY: '密钥 / 口令',
    IV: '初始化向量',
    N: 'RSA 模数',
    E: 'RSA 指数',
    C: '密文',
    PLAINTEXT: '已知明文',
    OUTPUT: '随机源输出',
    BASELINE: '基线目录/文件',
    CONFIG: '配置文件',
    WEBROOT: 'Web 根目录或可写落点',
    SUSPECT: '可疑对象',
    EVIDENCE_DIR: '证据目录',
    SCOREBOARD: '计分板地址',
    FLAG_PATH: 'flag 路径',
    REDIRECT_URI: '回调地址',
    SECRET: '密钥',
    ROLE_A: '低权身份',
    ROLE_B: '高权身份',
    UPLOAD_DIR: '上传落点目录',
    CONTEXT: '输出上下文',
    HASH: '哈希（文件 / NTLM）',
    TOOL: '工具名',
    RULE_ID: '规则编号',
    NEG_SAMPLE: '负样本路径',
    IOC_LIST: 'IOC 清单',
    PCAP: '流量文件',
    FILTER: '过滤表达式',
    SESSION: '会话标识',
    PROFILE: 'C2 / 镜像 profile',
    PID: '进程号',
    POV: '人称视角',
    RATING: '尺度档位',
    LENGTH: '篇幅',
    RELATION: '人物关系',
    TONE: '基调',
    SCENE: '场景',
    CHARACTERS: '角色表',
    SOURCE: '原稿',

    // 红队侧
    DC: '域控地址',
    USER: '账号',
    PASSWORD: '口令',
    TICKET: 'Kerberos 票据',
    SPN: '服务主体名',
    CA: '证书颁发机构',
    TEMPLATE: '证书模板',
    ACE: '访问控制项',
    VERSION: '目标版本',
    CLASS: '类名',
    METHOD: '方法名',
    TASK: '计划任务名',
    SERVICE: '服务名',
    TUNNEL: '隧道类型',
    C2_HOST: 'C2 主机',
    C2_PORT: 'C2 端口',
    BEACON: '心跳配置',
    AV: '杀软产品',
    EDR: 'EDR 产品',
    CAP_FILE: '抓包文件',
    HANDSHAKE: '握手包路径',
    BSSID: '无线 AP 的 BSSID',
    INTERFACE: '网卡接口',
    APK: 'APK 文件',
    APP_PKG: '包名',
    FRIDA_SCRIPT: 'Frida 脚本路径',
    DUMP_FILE: 'dump 文件',
    DEVICE: '读卡/调试设备',
    FREQ: '频段',
    CARD: '卡片类型',

    // webshell
    SHELL_LANG: '脚本语言与容器（php / jsp）',
    SHELL_FILE: 'webshell 文件路径',
    URL: '请求地址（含参数）',
    CHECKER: '自检工具或规则',

    // SRC / 白盒
    SCOPE: '范围声明（锁面/自由跳）',
    SEED_LIST: '种子队列文件',
    TASK_ROOT: '任务根目录（assets/frontend/work/evidence/reports 五区）',
    REPO_PATH: '源码根路径',
    LANG: '语言栈',
    SINK: '危险调用点（文件:行）',
    ENTRY: '入口（路由/消息/CLI）',
    APP_ROOT: '应用根目录',
    RUNTIME: '运行时（node/python/go）',
    PIPELINE: 'CI 流水线配置',
    TITLE: '报告标题',
    SEVERITY: '定级（中/高/严重）',
    EVIDENCE: '证据（请求/响应/时间）',
    BUILD_FLAGS: '编译选项',
    CURVE: '椭圆曲线参数（名称或 a/b/p/G/n）',
    SIGNATURE: '签名对 (r,s)',
    PUBKEY: '公钥或公钥点',
    KERNEL: '内核镜像 / 模块 / 版本',
    MCP_ENDPOINT: 'MCP / Agent 服务端点',
    PROMPT: '注入或探测用的提示文本',
    INJECT: '注入点或注入方式',
    RESOURCE: 'MCP 资源或 RAG 文档标识',
    IPA: 'IPA 文件路径',
  };
  return map[p] ?? '由工单给定';
}

function indexDoc() {
  const lines = [
    '## 技能总表 · RIFT-INDEX',
    '',
    `父技能 ${PARENTS.length} 个（分类索引，默认不注册为 skill），叶子技能 ${LEAVES.length} 个（默认落盘）。工单先匹配叶子，命中即跑。`,
    '',
    '| 叶子 | 父技能 | 说明 | 正文 | 引用 |',
    '| --- | --- | --- | --- | --- |',
    ...LEAVES.map((l) => {
      const hasBody = readBody(l.id) || l.details?.length;
      return `| \`${l.id}\` | \`${l.parent}\` | ${l.name} | ${hasBody ? 'yes' : '—'} | ${(l.refs ?? []).length || '—'} |`;
    }),
    '',
    `正文已补齐：${CORE_SKILLS.length} 个（其余按同一形状逐步补：content/skills/<id>/body.md + references/）。`,
    '',
    '生成器：`tools/gen-skills.mjs`；数据源：`lib/registry.js` + `content/skills/`。改技能请改数据源再重跑，不要手改生成物。',
    '',
  ];
  return lines.join('\n');
}

let n = 0;
const checkOnly = process.argv.includes('--check');
const drift = [];
const problems = [];
const writtenRefs = new Map(); // skillId → Set(相对 references 下的文件名)

function emit(rel, content) {
  const file = path.join(outRoot, rel);
  if (checkOnly) {
    const cur = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
    if (cur !== content) drift.push(rel);
    return;
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
  n++;
}

/** 复制 content/skills/<id>/references/*.md → templates/skills/<id>/references/ */
function emitRefs(l) {
  const set = new Set();
  const srcDir = path.join(contentDir(), 'skills', l.id, 'references');
  const listed = new Set(l.refs ?? []);
  for (const f of listed) {
    const src = path.join(srcDir, f);
    if (!fs.existsSync(src)) {
      problems.push(`${l.id}: 缺 references/${f}（已在 registry 声明）`);
      continue;
    }
    const content = fs.readFileSync(src, 'utf8');
    set.add(f);
    emit(path.join(l.id, 'references', f), content);
  }
  if (fs.existsSync(srcDir)) {
    for (const f of fs.readdirSync(srcDir)) {
      if (f.endsWith('.md') && !listed.has(f)) {
        problems.push(`${l.id}: references/${f} 未在 registry 的 refs 里声明`);
      }
    }
  }
  writtenRefs.set(l.id, set);
}

/** 生成前的结构闸：正文、描述、refs 一致性 */
function validate() {
  for (const l of [...PARENTS, ...LEAVES]) {
    const desc = skillDescription(l, PARENTS.includes(l) ? 'parent' : 'leaf');
    if (desc.length > 180) problems.push(`${l.id}: description ${desc.length} 字符（上限 180）`);
    if (/触发词|三拍|按四步执行|先生成/.test(desc)) problems.push(`${l.id}: description 含关键词堆/元指令`);
    if (!l.keys?.length) problems.push(`${l.id}: 缺 keys（metadata.keys 为空）`);
  }
  for (const id of CORE_SKILLS) {
    const l = LEAVES.find((x) => x.id === id);
    if (!l) {
      problems.push(`${id}: CORE_SKILLS 里的 id 不存在`);
      continue;
    }
    if (!readBody(id) && !l.details?.length) problems.push(`${id}: CORE_SKILLS 要求正文（content/skills/${id}/body.md 或 details）`);
  }
  for (const l of LEAVES) {
    if (readBody(l.id) && !CORE_SKILLS.includes(l.id)) {
      problems.push(`${l.id}: 有正文但不在 CORE_SKILLS 里`);
    }
    if ((l.refs ?? []).length && !readBody(l.id)) {
      problems.push(`${l.id}: 声明了 refs 但没有正文`);
    }
  }
}

// 清理生成物里已不存在的 references 文件（只动本工具生成过的目录）
function pruneRefs() {
  const skillsRoot = outRoot;
  if (!fs.existsSync(skillsRoot)) return;
  for (const d of fs.readdirSync(skillsRoot)) {
    const dir = path.join(skillsRoot, d, 'references');
    if (!fs.existsSync(dir)) continue;
    const keep = writtenRefs.get(d) ?? new Set();
    for (const f of fs.readdirSync(dir)) {
      if (!keep.has(f)) {
        if (!checkOnly) fs.rmSync(path.join(dir, f), { force: true });
        else drift.push(path.join(d, 'references', f));
      }
    }
  }
}

validate();
for (const p of PARENTS) emit(path.join(p.id, 'SKILL.md'), parentDoc(p));
for (const l of LEAVES) {
  emit(path.join(l.id, 'SKILL.md'), leafDoc(l));
  emitRefs(l);
}
emit('INDEX.md', indexDoc());
pruneRefs();

if (problems.length) {
  console.log(`结构闸未通过（${problems.length} 项）：`);
  for (const p of problems) console.log(`  ! ${p}`);
  process.exitCode = 1;
}

if (checkOnly) {
  if (drift.length) {
    console.log(`生成物落后于 registry/content：${drift.length} 个文件需要重生成`);
    for (const d of drift) console.log(`  ! ${d}`);
    process.exitCode = 1;
  } else if (!problems.length) {
    console.log(`生成物与 registry/content 一致（${PARENTS.length + LEAVES.length} 个 SKILL.md + INDEX.md）`);
  }
} else if (!problems.length) {
  console.log(`生成 ${PARENTS.length + LEAVES.length} 个 SKILL.md + INDEX.md → ${path.relative(process.cwd(), outRoot)}`);
}
