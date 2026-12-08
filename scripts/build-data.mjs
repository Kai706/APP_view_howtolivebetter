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
for (const t of toc) {
  const md = read(t.file);
  let sec = null, e = null;
  for (const raw of md.split('\n')) {
    const line = raw.trimEnd();
    let m;
    if ((m = /^#{1,2} (\d+)\. (.+)$/.exec(line))) {
      sec = { n: +m[1], title: m[2].trim(), summary: t.summary, lens: t.lens, file: t.file, intro: [], count: 0 };
      sections.push(sec); e = null; continue;
    }
    if (/^#{1,2} /.test(line)) { sec = null; e = null; continue; }
    if (!sec) continue;
    if ((m = /^### (\d+)\. (.+)$/.exec(line))) {
      e = { s: sec.n, n: +m[1], title: m[2].trim(), cost: '', human: '', gain: '', grade: '', src: '', note: '',
        money: '', time: '', will: '', level: '', lens: '', who: [] };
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

for (const e of entries) {
  const cs = (COST_W.money[e.money] ?? 0) + (COST_W.time[e.time] ?? 0) + (COST_W.will[e.will] ?? 0);
  e.ratio = ratioOf(cs, e.level);
  e.dispute = /^争议/.test(e.note);
  e.gain = e.gain ? splitGain(e.gain) : [];
  e.note = e.note ? splitGain(e.note) : [];
  e.src = e.src ? splitSrc(e.src) : [];
  if (!e.who.length) delete e.who;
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

const stats = {
  entries: entries.length,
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
console.log(`已生成 ${OUT}：${sections.length} 节，${entries.length} 条（A ${stats.A} / B ${stats.B} / C ${stats.C}，极高 ${stats.top}），术语 ${glossary.length} 条，长文 ${docs.length} 篇，上游 ${commit.slice(0, 7)}`);
