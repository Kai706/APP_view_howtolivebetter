// 把《高性价比人生指南》仓库（eternity4719/HowToLiveBetter）的 README、book/、docs/
// 解析成 App 用的一份 JSON：public/data/book.json。
//
// 用法：node scripts/build-data.mjs [上游仓库目录] [输出文件]
//   上游仓库目录默认 ./upstream（CI 里会先 git clone 到这里），也可以用环境变量 UPSTREAM_DIR。
//
// 解析规则跟上游 index.html 的 parseReadme 一致：节标题「# N. 标题」，条目「### N. 标题」，
// 下面紧跟成本标签注释和「- 成本：」「- 说人话：」这些字段。
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname, basename } from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';
import { splitGain, splitSrc } from './lib/split-items.mjs';

const SRC = resolve(process.argv[2] || process.env.UPSTREAM_DIR || 'upstream');
const OUT = resolve(process.argv[3] || 'public/data/book.json');
const UPSTREAM = 'https://github.com/eternity4719/HowToLiveBetter';

if (!existsSync(resolve(SRC, 'README.md'))) {
  console.error(`找不到 ${SRC}/README.md。先运行：git clone --depth 1 ${UPSTREAM}.git upstream`);
  process.exit(1);
}

const read = p => readFileSync(resolve(SRC, p), 'utf8').replace(/\r\n/g, '\n');
const git = cmd => { try { return execSync(`git ${cmd}`, { cwd: SRC, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return ''; } };

const readme = read('README.md');
const lines = readme.split('\n');
const between = (from, to) => {
  const a = lines.findIndex(l => l.startsWith(from));
  const b = lines.findIndex((l, i) => i > a && l.startsWith(to));
  if (a < 0 || b < 0) throw new Error(`README 里找不到 ${from} 到 ${to} 这一段`);
  return lines.slice(a + 1, b).join('\n');
};

// ---------- 目录：每节一句概要 ----------
const contents = between('## 目录', '## 正文');
const toc = [];
for (const line of contents.split('\n')) {
  const m = /^(\d+)\. \[([^\]]+)\]\((book\/[^)#]+\.md)\)[：:]\s*(.*)$/.exec(line);
  if (!m) continue;
  let rest = m[4];
  let lens = '';
  const lm = /口径[：:]\s*([^。]*)。?/.exec(rest);
  if (lm) { lens = lm[1].trim(); }
  // 概要只留「口径」之前那段，长文链接单独取
  const summary = rest.split(/。?口径[：:]/)[0].replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/。$/, '');
  toc.push({ n: +m[1], file: m[3], summary, lens });
}
if (!toc.length) throw new Error('README 目录里没解析到任何一节');

// ---------- 正文 ----------
const COST_W = { money: { '0': 0, '少': 1, '多': 2 }, time: { '少': 0, '中': 1, '多': 2 }, will: { '否': 0, '些': 1, '是': 2 } };
const ratioOf = (cs, level) => level === '大' ? (cs === 0 ? '极高' : cs <= 2 ? '高' : '一般')
  : level === '中' && cs === 0 ? '高' : '一般';

const sections = [];
const entries = [];
// t: { file, summary, lens }；md: 这一节的 markdown；offset: 节号加多少（马来西亚篇用 100，免得跟原书撞号）
function parseSection(t, md, offset = 0, extra = {}) {
  let sec = null, e = null;
  for (const raw of md.split('\n')) {
    const line = raw.trimEnd();
    let m;
    if ((m = /^#{1,2} (\d+)\. (.+)$/.exec(line))) {
      sec = { n: +m[1] + offset, title: m[2].trim(), summary: t.summary, lens: t.lens, file: t.file, intro: [], count: 0, ...extra };
      sections.push(sec); e = null; continue;
    }
    if (/^#{1,2} /.test(line)) { sec = null; e = null; continue; }
    if (!sec) continue;
    if ((m = /^### (\d+)\. (.+)$/.exec(line))) {
      e = { s: sec.n, n: +m[1], title: m[2].trim(), cost: '', human: '', gain: '', grade: '', src: '', note: '',
        money: '', time: '', will: '', level: '', lens: '', who: [] };
      if (extra.region) e.region = extra.region;
      entries.push(e); sec.count++; continue;
    }
    if ((m = /^<!--\s*成本标签:\s*(.*?)\s*-->/.exec(line)) && e) {
      for (const kv of m[1].split(/\s+/)) {
        const [k, v] = kv.split('=');
        if (k === '钱') e.money = v; else if (k === '时间') e.time = v; else if (k === '毅力') e.will = v;
        else if (k === '收益') e.level = v; else if (k === '口径') e.lens = v;
        else if (k === '人群') e.who = v.split(',').map(g => g.split('+'));
      }
      continue;
    }
    if ((m = /^<!--\s*对应原书:\s*(.*?)\s*-->/.exec(line)) && e) {
      e.replaces = m[1].split(/[,，\s]+/).filter(k => /^\d+-\d+$/.test(k));
      continue;
    }
    if (e) {
      if ((m = /^- 成本：(.*)$/.exec(line))) e.cost = m[1];
      else if ((m = /^- 说人话：(.*)$/.exec(line))) e.human = m[1];
      else if ((m = /^- 收益：(.*)$/.exec(line))) e.gain = m[1];
      else if ((m = /^- 证据等级：\s*([ABC])/.exec(line))) e.grade = m[1];
      else if ((m = /^- 来源：(.*)$/.exec(line))) e.src = m[1];
      else if ((m = /^- 备注：(.*)$/.exec(line))) e.note = m[1];
      continue;
    }
    if (line && !/^\[← /.test(line)) sec.intro.push(line);
  }
}

// ---------- 马来西亚篇：本仓库 content/my/ 里自己写的内容，排在原书前面 ----------
const MY_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../content/my');
const MY_OFFSET = 100;
let myCount = 0;
if (existsSync(resolve(MY_DIR, 'sections.json'))) {
  for (const t of JSON.parse(readFileSync(resolve(MY_DIR, 'sections.json'), 'utf8'))) {
    const md = readFileSync(resolve(MY_DIR, t.file), 'utf8').replace(/\r\n/g, '\n');
    parseSection({ ...t, file: `content/my/${t.file}` }, md, MY_OFFSET, { region: 'my' });
  }
  myCount = entries.length;
}
for (const t of toc) parseSection(t, read(t.file));

// ---------- 原书里讲中国大陆制度的条目：标出来，并指到马来西亚篇里对应的条目 ----------
// 只看标题、说人话、成本三栏。备注和来源里提到中国的法条很常见，不算。
const CN_SYS = /全国人大|国务院|民法典|劳动法|劳动合同法|劳动仲裁|仲裁委|消费者权益保护法|治安管理|刑法|道路交通安全法|个人所得税|个税|社保|医保|公积金|五险一金|新农合|城乡居民|养老保险|失业保险金|失业金|生育津贴|工伤认定|工伤保险|经济补偿|N\+1|2N|派出所|公安|居委会|村委会|街道办|法院|检察院|信访|卫健委|药监局|市场监管|银保监|金融监管总局|人民银行|征信中心|存款保险|国家反诈|反诈中心|96110|1231[05]|12345|12333|12320|12348|12366|12306|12356|12328|身份证|户口|户籍|居住证|高考|中考|学籍|三甲|社区卫生服务中心|乡镇卫生院|国家免疫规划|医保目录|个人养老金|企业年金|契税|房产证|不动产登记|业委会|网贷|裁判文书|法律援助|劳动监察|人社|民政|妇联|残联|退役军人|低保|特困|救助站|宅基地|备案|见义勇为/;
const CN_TEL = /(打|拨|拨打|叫|呼叫|报)\s*(110|119|120|122)|(110|119|120|122)\s*(报警|火警|急救|救护|调度|接警)|110\/120/;
// 没有逐条对应时，按节指到马来西亚篇里相近的节
const NEAR = { 1: [8, 14], 2: [4, 14], 5: [1, 2, 3, 13], 7: [16, 3, 6], 8: [12, 7, 8], 9: [12], 10: [11], 11: [12], 12: [2], 13: [8], 14: [8, 12], 15: [10, 7], 16: [4, 16], 17: [15, 16, 4], 18: [11, 2], 19: [6], 20: [4, 11], 21: [15], 23: [15], 24: [4, 16], 25: [3, 11], 27: [11, 6, 4], 29: [4, 16], 30: [15, 16], 31: [15, 6], 32: [15], 33: [16, 6] };
const byKey = new Map(entries.map(e => [`${e.s}-${e.n}`, e]));
if (myCount) {
  for (const e of entries) {
    if (e.region === 'my') {
      // 对不上号的映射直接丢掉，免得点过去是空的
      e.replaces = (e.replaces || []).filter(k => byKey.has(k));
      for (const k of e.replaces) (byKey.get(k).my ||= []).push(`${e.s}-${e.n}`);
      if (!e.replaces.length) delete e.replaces;
      continue;
    }
    const text = [e.title, e.human, e.cost].join('\n');
    if (e.my || CN_SYS.test(text)) e.region = 'cn';
    else e.region = 'gen';
    if (CN_TEL.test(text)) e.tel = 1;
    if (e.region === 'cn' && !e.my && NEAR[e.s]) e.near = NEAR[e.s].map(n => n + MY_OFFSET);
  }
}

// 这个 App 只收马来西亚篇和原书里哪里都适用的条目。原书里讲中国制度的整条不收。
// 留下的条目保持原书的条号（中间会跳号），这样原书正文里的「第 X 条」和上游网站的链接都还对得上。
let droppedCn = 0;
if (myCount) {
  for (let i = entries.length - 1; i >= 0; i--) if (entries[i].region === 'cn') { entries.splice(i, 1); droppedCn++; }
  for (const e of entries) { delete e.replaces; delete e.my; delete e.near; }
  for (let i = sections.length - 1; i >= 0; i--) {
    sections[i].count = entries.filter(e => e.s === sections[i].n).length;
    if (!sections[i].count) sections.splice(i, 1);
  }
}

for (const e of entries) {
  const cs = (COST_W.money[e.money] ?? 0) + (COST_W.time[e.time] ?? 0) + (COST_W.will[e.will] ?? 0);
  e.ratio = ratioOf(cs, e.level);
  e.dispute = /^争议/.test(e.note);
  e.gain = e.gain ? splitGain(e.gain) : [];
  e.note = e.note ? splitGain(e.note) : [];
  e.src = e.src ? splitSrc(e.src) : [];
  if (!e.who.length) delete e.who;
  delete e.file;
}

// ---------- 术语表 ----------
const glossary = [];
const gm = /^## 读懂数字[^\n]*\n([\s\S]*?)(?=^## )/m.exec(readme);
if (gm) for (const line of gm[1].split('\n')) {
  const c = /^\|\s*(.+?)\s*\|\s*(.+?)\s*\|$/.exec(line);
  if (!c || c[1] === '术语' || /^-+$/.test(c[1])) continue;
  glossary.push({ term: c[1], meaning: c[2] });
}

// ---------- 长文 ----------
const secByFile = new Map(sections.map(s => [s.file, s.n]));
const docFiles = [...new Set([...readme.matchAll(/\]\((docs\/[^)#/]+\.md)\)/g)].map(m => m[1]))];
const docSlug = f => basename(f, '.md');
const rewriteHref = (href, from) => {
  if (/^(https?:|mailto:)/.test(href)) return href;
  if (href.startsWith('#')) return href;
  const [path, hash] = href.split('#');
  const abs = resolve('/', dirname(from), decodeURIComponent(path)).slice(1);
  if (secByFile.has(abs)) return `#/s/${secByFile.get(abs)}`;
  if (docFiles.includes(abs)) return `#/doc/${encodeURIComponent(docSlug(abs))}`;
  if (abs === 'README.md') return '#/toc';
  return `${UPSTREAM}/blob/main/${abs.split('/').map(encodeURIComponent).join('/')}${hash ? '#' + hash : ''}`;
};
const docs = docFiles.filter(f => existsSync(resolve(SRC, f))).map(f => {
  let md = read(f).replace(/^\[← [^\n]*\n+/, '');
  const title = (/^# (.+)$/m.exec(md) || [, docSlug(f)])[1].trim();
  md = md.replace(/^# .+\n+/, '');
  const renderer = new marked.Renderer();
  const link = renderer.link.bind(renderer);
  renderer.link = tok => link({ ...tok, href: rewriteHref(tok.href, f) });
  let html = marked.parse(md, { renderer, gfm: true });
  html = html.replace(/<a href="(https?:[^"]+)"/g, '<a href="$1" target="_blank" rel="noopener"');
  return { slug: docSlug(f), title, html };
});

// ---------- 版本 ----------
const commit = git('rev-parse HEAD');
const version = {
  commit,
  commitDate: git('log -1 --format=%cI'),
  built: new Date().toISOString(),
  source: UPSTREAM,
};

const orig = entries.filter(e => e.region !== 'my');
const stats = {
  entries: entries.length,
  my: myCount,
  orig: orig.length,
  dropped: droppedCn,
  A: entries.filter(e => e.grade === 'A').length,
  B: entries.filter(e => e.grade === 'B').length,
  C: entries.filter(e => e.grade === 'C').length,
  top: entries.filter(e => e.ratio === '极高').length,
  dispute: entries.filter(e => e.dispute).length,
};

const description = between('# 高性价比人生指南', '[![')
  .split('\n').map(l => l.replace(/<[^>]+>/g, '').trim()).filter(Boolean)
  .filter(l => !/^\*\*电子书平台/.test(l)).join('\n');

const out = { version, stats, description, sections: sections.map(({ file, ...s }) => s), entries, glossary, docs };
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(out));
// 自动更新先看这个小文件，有新的才下载整份正文
writeFileSync(resolve(dirname(OUT), 'version.json'), JSON.stringify({ built: version.built, commit: version.commit, entries: entries.length, my: myCount }));
console.log(`已生成 ${OUT}：${sections.length} 节，${entries.length} 条，其中马来西亚篇 ${myCount} 条、原书留下 ${stats.orig} 条（讲中国制度的 ${stats.dropped} 条没有收）（A ${stats.A} / B ${stats.B} / C ${stats.C}，极高 ${stats.top}），术语 ${glossary.length} 条，长文 ${docs.length} 篇，上游 ${commit.slice(0, 7)}`);
