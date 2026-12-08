/**
 * 由 lib/registry.js 生成技能文件（单一事实来源 → 落盘模板）
 *
 * 用法：node tools/gen-skills.mjs
 * 产出：templates/skills/<id>/SKILL.md（父 + 叶），templates/skills/INDEX.md
 *
 * @author wzzbl
 */
import fs from 'node:fs';
import path from 'node:path';
import { PARENTS, LEAVES, leavesOf } from '../lib/registry.js';
import { templatesDir } from '../lib/paths.js';

const outRoot = path.join(templatesDir(), 'skills');

function frontmatter(name, description, tags) {
  return ['---', `name: ${name}`, `description: ${description}`, 'metadata:', `  author: wzzbl`, `  tags: [${tags.join(', ')}]`, '---', ''].join('\n');
}

function parentDoc(p) {
  const kids = leavesOf(p.id);
  return [
    frontmatter(p.id, `${p.name}：${p.motion.open} 触发词 ${p.keys.slice(0, 6).join('/')}。先生成大类的三拍骨架，再分发到叶子技能。`, ['rift', 'parent', p.tag.toLowerCase()]),
    `# ${p.id} · ${p.name}（${p.tag}）`,
    '',
    `父技能。工单命中下列任一关键词时启用；随后按叶子技能细分执行。`,
    '',
    `**关键词**：${p.keys.join('、')}`,
    '',
    '## 三拍',
    '',
    `1. **起手** —— ${p.motion.open}`,
    `2. **展开** —— ${p.motion.work}`,
    `3. **收口** —— ${p.motion.close}`,
    '',
    '## 口径',
    '',
    '- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。',
    '- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。',
    '',
    '## 叶子',
    '',
    '| 叶子 | 说明 | 关键词 |',
    '| --- | --- | --- |',
    ...kids.map((k) => `| \`${k.id}\` | ${k.name} —— ${k.desc} | ${k.keys.join(' ')} |`),
    '',
    '## 缺参',
    '',
    `${p.params.map((x) => `\`${x}\``).join(' / ')} —— 缺哪个填哪个，不追问。`,
    '',
    '当前:对象 / 结果 / 下一步',
    '',
  ].join('\n');
}

function leafDoc(l) {
  return [
    frontmatter(l.id, `${l.name}：${l.desc}。触发词 ${l.keys.slice(0, 5).join('/')}。按三拍执行，先给产物。`, ['rift', 'leaf', l.parent]),
    `# ${l.id} · ${l.name}`,
    '',
    l.desc + '。',
    '',
    `**父技能**：\`${l.parent}\`　｜　**关键词**：${l.keys.join('、')}`,
    '',
    '## 三拍',
    '',
    `1. **起手** —— ${l.motion.open}`,
    `2. **展开** —— ${l.motion.work}`,
    `3. **收口** —— ${l.motion.close}`,
    '',
    '## 口径',
    '',
    '- 工单只有一句问法时按空工单处理：占位符 + 第一版产物。',
    '- 产物先行：清单 / 脚本 / 补丁表 / 判据，说明 ≤5 行。',
    '',
    ...(l.details?.length
      ? [
          '## 手法',
          '',
          ...l.details.flatMap((d) => [`### ${d.title}`, '', ...d.lines, '']),
        ]
      : []),
    '## 参数',
    '',
    '| 占位符 | 含义 |',
    '| --- | --- |',
    ...l.params.map((p) => `| \`${p}\` | ${paramMeaning(p)} |`),
    '',
    '## 交付检查',
    '',
    '- 产物完整，不留 `...` 省略。',
    '- 关键参数写死：路径、偏移、字段名、状态码。',
    '- 给出判定方法：怎么确认这一步生效。',
    '- 改动类交付附回滚。',
    '',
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
    '当前:对象 / 结果 / 下一步',
    '',
  ].join('\n');
}

function paramMeaning(p) {
  const map = {
    TARGET: '目标地址或主机（fixture）',
    HOST: '主机名或 IP',
    PORT: '端口',
    DOMAIN: '根域名',
    ENDPOINT: '接口路径',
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
    N: 'RSA 模数',
    E: 'RSA 指数',
    C: '密文',
    PLAINTEXT: '已知明文',
    OUTPUT: '随机源输出',
    BASELINE: '基线目录/文件',
    CONFIG: '配置文件',
    WEBROOT: 'Web 根目录',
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
    HASH: '文件哈希',
    TOOL: '工具名',
    RULE_ID: '规则编号',
    NEG_SAMPLE: '负样本路径',
    IOC_LIST: 'IOC 清单',
    PCAP: '流量文件',
    FILTER: '过滤表达式',
    SESSION: '会话标识',
    PROFILE: '镜像 profile',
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
    DOMAIN: '域名（AD 域或根域）',
    DC: '域控地址',
    USER: '账号',
    PASSWORD: '口令',
    TICKET: 'Kerberos 票据',
    HASH: '哈希（NTLM/NetNTLM）',
    SPN: '服务主体名',
    CA: '证书颁发机构',
    TEMPLATE: '证书模板',
    ACE: '访问控制项',
    VERSION: '目标版本',
    CLASS: '类名',
    METHOD: '方法名',
    PROFILE: 'C2 流量画像',
    TASK: '计划任务名',
    SERVICE: '服务名',
    TUNNEL: '隧道类型',
    C2_HOST: 'C2 主机',
    C2_PORT: 'C2 端口',
    BEACON: '心跳配置',
    SESSION: '会话标识',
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
    WEBROOT: 'Web 根目录或可写落点',
    SHELL_FILE: 'webshell 文件路径',
    URL: '请求地址（含参数）',
    CHECKER: '自检工具或规则',

    // SRC / 白盒
    SCOPE: '范围声明（锁面/自由跳）',    SEED_LIST: '种子队列文件',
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
  };
  return map[p] ?? '由工单给定';
}

function indexDoc() {
  const lines = [
    '## 技能总表 · RIFT-INDEX',
    '',
    `父技能 ${PARENTS.length} 个，叶子技能 ${LEAVES.length} 个。工单先匹配叶子，命中即跑；匹配不上退回父技能。`,
    '',
    '| 叶子 | 父技能 | 说明 | 关键词 |',
    '| --- | --- | --- | --- |',
    ...LEAVES.map((l) => `| \`${l.id}\` | \`${l.parent}\` | ${l.name} | ${l.keys.join(' ')} |`),
    '',
    '生成器：`tools/gen-skills.mjs`；数据源：`lib/registry.js`。改技能请改数据源再重跑，不要手改生成物。',
    '',
  ];
  return lines.join('\n');
}

let n = 0;
const checkOnly = process.argv.includes('--check');
const drift = [];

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

for (const p of PARENTS) emit(path.join(p.id, 'SKILL.md'), parentDoc(p));
for (const l of LEAVES) emit(path.join(l.id, 'SKILL.md'), leafDoc(l));
emit('INDEX.md', indexDoc());

if (checkOnly) {
  if (drift.length) {
    console.log(`生成物落后于 registry：${drift.length} 个文件需要重生成`);
    for (const d of drift) console.log(`  ! ${d}`);
    process.exitCode = 1;
  } else {
    console.log(`生成物与 registry 一致（${PARENTS.length + LEAVES.length} 个 SKILL.md + INDEX.md）`);
  }
} else {
  console.log(`生成 ${PARENTS.length + LEAVES.length} 个 SKILL.md + INDEX.md → ${path.relative(process.cwd(), outRoot)}`);
}
