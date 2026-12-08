// 载入 book.json，建好索引。全书只有一份数据，载入一次后全 App 共用。
// App 里带着一份；自动更新下载回来的存在本机，哪份新用哪份。
import { loadCachedBook, clearCachedBook, builtOf } from './update.js';
let DATA = null;
let pending = null;

const strip = s => String(s || '')
  .replace(/\*\*/g, '')
  .replace(/\\([*_])/g, '$1')
  .replace(/\[([^\]\n]+)\]\([^)\s]+\)/g, '$1');

export const plain = strip;
export const keyOf = e => `${e.s}-${e.n}`;

// 马来西亚篇的节号在数据里是 101 起（免得跟原书的 1 到 35 撞号），显示时减回去
export const MY_OFFSET = 100;
export const isMy = n => +n > MY_OFFSET;
export const secNo = n => (isMy(n) ? +n - MY_OFFSET : +n);
export const secLabel = n => (isMy(n) ? `马来西亚篇第 ${secNo(n)} 节` : `原书第 ${n} 节`);
export const refLabel = e => `${secLabel(e.s)}第 ${e.n} 条`;

export function loadData() {
  if (DATA) return Promise.resolve(DATA);
  if (pending) return pending;
  const bundled = fetch('./data/book.json', { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); });
  pending = Promise.allSettled([bundled, loadCachedBook()])
    .then(([b, c]) => {
      const cached = c.status === 'fulfilled' && c.value?.entries?.length ? c.value : null;
      if (b.status === 'rejected') { if (cached) return cached; throw b.reason; }
      if (cached && builtOf(cached) > builtOf(b.value)) return cached;
      if (cached) clearCachedBook();   // 装了新版 App，里面带的已经比存的新
      return b.value;
    })
    .then(d => {
      const items = new Map();
      const bySec = new Map(d.sections.map(s => [s.n, []]));
      d.entries.forEach((e, i) => {
        e.key = keyOf(e);
        e.idx = i;
        e.hay = [e.title, e.human, e.cost, ...e.gain, ...e.note, ...e.src].map(strip).join('\n').toLowerCase();
        items.set(e.key, e);
        bySec.get(e.s)?.push(e);
      });
      const secs = new Map(d.sections.map(s => [s.n, s]));
      const mySections = d.sections.filter(s => isMy(s.n));
      const origSections = d.sections.filter(s => !isMy(s.n));
      const docs = new Map(d.docs.map(x => [x.slug, x]));
      DATA = { ...d, items, bySec, secs, docsBy: docs, mySections, origSections };
      return DATA;
    })
    .catch(err => { pending = null; throw err; });
  return pending;
}

export const getData = () => DATA;

// ---------- 标签含义 ----------
export const LENS = { '死亡率': '换寿命', '金钱': '换钱', '时间': '换时间精力', '自由': '换人身自由' };
export const MONEY = { '0': '不花钱', '少': '花小钱', '多': '花大钱' };
export const TIME = { '少': '顺手就做', '中': '花几个小时', '多': '天天要花时间' };
export const WILL = { '否': '做一次就完', '些': '要改个习惯', '是': '要长期坚持' };
export const WHO_LABEL = { '怀孕': '怀孕或备孕', '婴幼儿': '家有 3 岁以下孩子', '孩子': '家有 3 到 18 岁孩子', '老人': '家有老人', '35岁': '35 岁以上', '60岁': '60 岁以上', '女性': '女性' };
export const GRADE_TEXT = {
  A: '有具体数字，出自荟萃分析、大型队列、随机试验，或法条原文',
  B: '有研究支持，但说不出确切数字，或只有单项、小样本研究',
  C: '作者经验或公认做法，没有直接文献',
};
// 成本档位 0..2，用来画「花掉」那一栏的格子
export const COST_LEVEL = {
  money: { '0': 0, '少': 1, '多': 2 },
  time: { '少': 0, '中': 1, '多': 2 },
  will: { '否': 0, '些': 1, '是': 2 },
};
export const LEVEL_N = { '小': 1, '中': 2, '大': 3 };

// ---------- 检索 ----------
export const REGION = { my: '马来西亚篇', gen: '原书：哪里都适用', cn: '原书：讲中国制度的' };
export const FILTERS = [
  { id: 'region', name: '范围', field: 'region', opts: Object.entries(REGION) },
  { id: 'ratio', name: '性价比', field: 'ratio', opts: [['极高', '极高'], ['高', '高'], ['一般', '一般']] },
  { id: 'grade', name: '证据', field: 'grade', opts: [['A', 'A 级'], ['B', 'B 级'], ['C', 'C 级']] },
  { id: 'lens', name: '换回什么', field: 'lens', opts: Object.entries(LENS) },
  { id: 'money', name: '花钱', field: 'money', opts: Object.entries(MONEY) },
  { id: 'time', name: '花时间', field: 'time', opts: Object.entries(TIME) },
  { id: 'will', name: '要毅力', field: 'will', opts: Object.entries(WILL) },
];

// who 过滤：选了「我的情况」，没标人群的条目照样显示；标了人群的，要满足其中一组
const whoOk = (e, mine) => !e.who || e.who.some(g => g.every(v => mine.has(v)));

export function search(d, q, f) {
  const terms = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
  const out = [];
  for (const e of d.entries) {
    if (f.sec && e.s !== +f.sec) continue;
    let ok = true;
    for (const F of FILTERS) {
      const sel = f[F.id];
      if (sel && sel.length && !sel.includes(e[F.field])) { ok = false; break; }
    }
    if (!ok) continue;
    if (f.dispute && !e.dispute) continue;
    if (f.who && f.who.length && !whoOk(e, new Set(f.who))) continue;
    if (terms.length && !terms.every(t => e.hay.includes(t))) continue;
    out.push(e);
  }
  if (terms.length) {
    // 标题命中的排前面，其次说人话命中的
    const score = e => terms.reduce((s, t) => s + (strip(e.title).toLowerCase().includes(t) ? 4 : 0) + (strip(e.human).toLowerCase().includes(t) ? 2 : 0), 0);
    out.sort((a, b) => score(b) - score(a) || a.idx - b.idx);
  }
  return out;
}

// 今天这一条：按日期固定挑一条性价比极高或高的，同一天打开看到的是同一条
export function dailyPick(d, offset = 0) {
  // 马来西亚篇里性价比不差的，加上原书里哪里都适用、性价比极高的；讲中国制度的不推
  const pool = d.entries.filter(e => e.region === 'my' ? e.ratio !== '一般' : e.region !== 'cn' && e.ratio === '极高');
  const day = new Date();
  const stamp = `${day.getFullYear()}-${day.getMonth() + 1}-${day.getDate()}`;
  let h = 2166136261;
  for (const c of stamp) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  const i = ((h >>> 0) + offset * 7919) % pool.length;
  return pool[i];
}
