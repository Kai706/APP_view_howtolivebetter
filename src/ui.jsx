// 通用小部件：证据印章、成本格子、条目行、账目表、顶栏、底栏、弹层、提示
import { useEffect, useRef, useState } from 'preact/hooks';
import { useUpdate, dismissAsk, downloadContent, fmtDate } from './update.js';
import { getData, plain, LENS, MONEY, WILL, COST_LEVEL, LEVEL_N, GRADE_TEXT, WHO_LABEL, isMy, secNo, secLabel, refLabel } from './data.js';
import { entryHref, secHref, back } from './router.js';
import { usePeek, closePeek } from './peek.js';
import { useStore, PLAN_NAME } from './store.js';
import { Rich } from './text.jsx';

// ---------- 图标 ----------
const P = { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
export const Icon = {
  today: () => <svg viewBox="0 0 24 24" {...P}><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /><path d="M9.5 15l2 2 3.5-4" /></svg>,
  toc: () => <svg viewBox="0 0 24 24" {...P}><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" /><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6" /></svg>,
  search: () => <svg viewBox="0 0 24 24" {...P}><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>,
  check: () => <svg viewBox="0 0 24 24" {...P}><path d="M9 6h11M9 12h11M9 18h11" /><path d="M3.5 6l1.3 1.3L7 5M3.5 12l1.3 1.3L7 11M3.5 18l1.3 1.3L7 17" /></svg>,
  me: () => <svg viewBox="0 0 24 24" {...P}><path d="M7 3.5h10a1 1 0 0 1 1 1V21l-6-4-6 4V4.5a1 1 0 0 1 1-1z" /></svg>,
  back: () => <svg viewBox="0 0 24 24" {...P}><path d="M15 5l-7 7 7 7" /></svg>,
  star: ({ on }) => <svg viewBox="0 0 24 24" {...P} fill={on ? 'currentColor' : 'none'}><path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" /></svg>,
  share: () => <svg viewBox="0 0 24 24" {...P}><path d="M12 15V4M8 8l4-4 4 4" /><path d="M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7" /></svg>,
  filter: () => <svg viewBox="0 0 24 24" {...P}><path d="M4 6h16M7 12h10M10 18h4" /></svg>,
  close: () => <svg viewBox="0 0 24 24" {...P}><path d="M6 6l12 12M18 6L6 18" /></svg>,
  next: () => <svg viewBox="0 0 24 24" {...P}><path d="M9 5l7 7-7 7" /></svg>,
  info: () => <svg viewBox="0 0 24 24" {...P}><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5M12 7.6v.1" /></svg>,
  play: () => <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" /></svg>,
  shuffle: () => <svg viewBox="0 0 24 24" {...P}><path d="M4 7h3.5c4 0 5 10 9 10H20M4 17h3.5c1.6 0 2.7-1.6 3.6-3.4M16.5 7H20M14 9.6c.7-1.4 1.5-2.6 2.5-2.6" /><path d="M18 4.5L20.5 7 18 9.5M18 14.5l2.5 2.5-2.5 2.5" /></svg>,
  done: () => <svg viewBox="0 0 24 24" {...P}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>,
};

// ---------- 每一节一种封面颜色（浅底 + 同色深字） ----------
export const TONES = [
  ['#f8e3a3', '#6a4d0c'], ['#cdebd9', '#1d5a3e'], ['#ddd7fa', '#3e3490'], ['#f9d2c6', '#883322'],
  ['#cfe6f7', '#1c4d71'], ['#dee8c8', '#45551e'], ['#f6d4e2', '#792851'], ['#ebe0d3', '#5b4531'],
];
// 马来西亚篇用国旗上的四种颜色：页面底色用浅的，书封用深的
export const MY_TONES = [
  ['#dfe3f8', '#1f2a6b', '#1f2a6b', '#ffd75e'], ['#f9dcd6', '#8f2219', '#b8322a', '#fff1dc'],
  ['#fbe9b0', '#5c4407', '#f6c744', '#2a2460'], ['#d3ece4', '#0f5a4d', '#0f6b5c', '#f3e9c6'],
];
export const tone = n => (isMy(n) ? MY_TONES[(secNo(n) - 1) % MY_TONES.length] : TONES[(n - 1) % TONES.length]);
export const toneStyle = n => ({ '--c-bg': tone(n)[0], '--c-ink': tone(n)[1] });

// 大红花（bunga raya）：马来西亚的国花，五片花瓣。马来西亚篇的记号
const PETALS = [0, 72, 144, 216, 288];
export function Hibiscus({ class: cls = '' }) {
  return (
    <svg class={`hibiscus ${cls}`} viewBox="-50 -50 100 100" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      {PETALS.map(a => <path transform={`rotate(${a})`} d="M0 -7C-17 -14 -21 -35 0 -45C21 -35 17 -14 0 -7Z" />)}
      <circle r="3.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

// 版本印：朱红的章，跟证据印章是一套
export function EditionStamp({ small }) {
  return <span class={`stamp ${small ? 'stamp-s' : ''}`}>马来西亚版本</span>;
}

// 书封：一节就是一本小书
export function Cover({ s, size = 'm' }) {
  return (
    <span class={`cover cover-${size} ${isMy(s.n) ? 'cover-my' : ''}`} style={isMy(s.n) ? { '--c-bg': tone(s.n)[2], '--c-ink': tone(s.n)[3] } : toneStyle(s.n)} aria-hidden="true">
      {isMy(s.n) && <Hibiscus />}
      <span class="cover-no">{secNo(s.n)}</span>
      <span class="cover-t">{s.title}</span>
    </span>
  );
}

export function Progress({ value, max, label }) {
  const pct = max ? Math.round((value / max) * 100) : 0;
  return (
    <span class="progress" role="progressbar" aria-valuemin="0" aria-valuemax={max} aria-valuenow={value} aria-label={label || `已读 ${value} / ${max}`}>
      <i style={{ width: `${pct}%` }} />
    </span>
  );
}

// ---------- 证据印章：A 实心、B 空心、C 虚线，强弱看填充不看颜色 ----------
export function Seal({ grade, size = 'm' }) {
  return <span class={`seal seal-${grade} seal-${size}`} title={`证据 ${grade} 级：${GRADE_TEXT[grade] || ''}`} aria-label={`证据 ${grade} 级`}>{grade}</span>;
}

// 三格计量：花掉的钱/时间/毅力，亮几格就是第几档
export function Gauge({ n, of = 3, kind }) {
  return <span class={`gauge gauge-${kind}`} aria-hidden="true">{Array.from({ length: of }, (_, i) => <i class={i < n ? 'on' : ''} />)}</span>;
}

export function RatioTag({ ratio }) {
  if (!ratio) return null;
  return <span class={`tag ratio ratio-${{ '极高': 3, '高': 2, '一般': 1 }[ratio]}`}>性价比{ratio}</span>;
}

export function WhoTag({ who }) {
  if (!who || !who.length) return null;
  return <span class="tag who">适用：{who.map(g => g.map(v => WHO_LABEL[v] || v).join('且')).join('、')}</span>;
}

// ---------- 条目行：列表里用 ----------
export function EntryRow({ e, terms, showSec = false, note }) {
  const st = useStore();
  const plan = st.plan[e.key]?.v;
  const read = !!st.read[e.key];
  return (
    <a class={`row ${showSec ? 'with-sec' : ''} ${read ? 'is-read' : ''}`} href={entryHref(e.s, e.n)}>
      {!showSec && <span class="row-no" title={read ? '读过' : undefined}>{read ? <Icon.done /> : e.n}</span>}
      <div class="row-body">
        {showSec && <div class="row-ref"><i class="dot" style={{ background: tone(e.s)[0] }} />{refLabel(e)}{read ? '，读过' : ''}</div>}
        <h3 class="row-title"><Rich text={e.title} xref={false} terms={terms} /></h3>
        {e.human && <p class="row-human"><Rich text={e.human} xref={false} terms={terms} /></p>}
        <div class="row-meta">
          <RatioTag ratio={e.ratio} />
          <span class="tag">{LENS[e.lens] || e.lens}</span>
          <span class="tag">{MONEY[e.money]}</span>
          {e.will && <span class="tag">{WILL[e.will]}</span>}
          {e.dispute && <span class="tag warn">有争议</span>}
          {e.region === 'cn' && <span class="tag cn">讲中国制度</span>}
          {st.fav[e.key] && <span class="tag mine">已收藏</span>}
          {plan && <span class={`tag mine plan-${plan}`}>{PLAN_NAME[plan]}</span>}
          {note && <span class="tag">{note}</span>}
        </div>
      </div>
      <Seal grade={e.grade} size="s" />
    </a>
  );
}

// 列表太长时分批渲染，滚到底再接着出
export function LongList({ items, render, step = 40 }) {
  const [n, setN] = useState(step);
  useEffect(() => setN(step), [items]);
  const [sentinel, setSentinel] = useState(null);
  useEffect(() => {
    if (!sentinel || n >= items.length) return;
    const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) setN(v => v + step); }, { rootMargin: '600px' });
    io.observe(sentinel);
    return () => io.disconnect();
  }, [sentinel, n, items]);
  return <>
    {items.slice(0, n).map(render)}
    {n < items.length && <button type="button" class="more" ref={setSentinel} onClick={() => setN(v => v + step)}>再显示 {Math.min(step, items.length - n)} 条</button>}
  </>;
}

// ---------- 账目表：花掉 / 换回 ----------
const SHORT = {
  money: { '0': '不花钱', '少': '小钱', '多': '大钱' },
  time: { '少': '顺手', '中': '几小时', '多': '天天花' },
  will: { '否': '一次就完', '些': '改个习惯', '是': '长期坚持' },
};
export function Ledger({ e }) {
  return (
    <div class="ledger" role="table" aria-label="这条的账">
      <div class="ledger-col spend" role="rowgroup">
        <div class="ledger-h">花掉</div>
        <div class="ledger-r"><span>钱</span><Gauge kind="spend" n={COST_LEVEL.money[e.money] + 1} /><b>{SHORT.money[e.money] || '—'}</b></div>
        <div class="ledger-r"><span>时间</span><Gauge kind="spend" n={COST_LEVEL.time[e.time] + 1} /><b>{SHORT.time[e.time] || '—'}</b></div>
        <div class="ledger-r"><span>毅力</span><Gauge kind="spend" n={COST_LEVEL.will[e.will] + 1} /><b>{SHORT.will[e.will] || '—'}</b></div>
      </div>
      <div class="ledger-col gain" role="rowgroup">
        <div class="ledger-h">换回</div>
        <div class="ledger-r"><span>换什么</span><b>{(LENS[e.lens] || e.lens || '—').replace(/^换/, '')}</b></div>
        <div class="ledger-r"><span>好处</span><Gauge kind="gain" n={LEVEL_N[e.level] || 0} /><b>{e.level || '—'}</b></div>
        <div class="ledger-r"><span>性价比</span><b class={`ratio-text ratio-${{ '极高': 3, '高': 2, '一般': 1 }[e.ratio]}`}>{e.ratio}</b></div>
      </div>
    </div>
  );
}

// ---------- 顶栏 ----------
export function TopBar({ title, sub, backTo, right, tint }) {
  return (
    <header class={`topbar ${tint ? 'tinted' : ''}`} style={tint ? toneStyle(tint) : undefined}>
      {backTo !== undefined
        ? <button type="button" class="icon-btn" aria-label="返回" onClick={() => back(backTo)}><Icon.back /></button>
        : <span class="topbar-pad" />}
      <div class="topbar-t">
        <div class="topbar-title">{title}</div>
        {sub && <div class="topbar-sub">{sub}</div>}
      </div>
      {right || <span class="topbar-pad" />}
    </header>
  );
}

// ---------- 底部标签栏 ----------
const TABS = [
  ['', '今天', Icon.today], ['toc', '书架', Icon.toc], ['search', '检索', Icon.search], ['check', '自查', Icon.check], ['me', '我的', Icon.me],
];
const TAB_OF = { '': '', toc: 'toc', s: 'toc', doc: 'toc', glossary: 'toc', search: 'search', check: 'check', me: 'me', about: 'me' };
export function TabBar({ route }) {
  const cur = route.path[0] === 'e' ? null : TAB_OF[route.path[0] || ''];
  return (
    <nav class="tabbar" aria-label="主导航">
      <div class="tabbar-in">
        {TABS.map(([k, name, I]) => (
          <a href={`#/${k}`} class={cur === k ? 'on' : ''} aria-current={cur === k ? 'page' : undefined}><I /><span>{name}</span></a>
        ))}
      </div>
    </nav>
  );
}

// ---------- 指路弹层 ----------
// 打开 App 时发现有更新，先问一句。App 有新版本时只问这一样，因为新的安装包里已经带着新内容
export function UpdateDialog() {
  const u = useUpdate();
  const first = useRef(null);
  const open = u.ask && (u.app || u.content);
  useEffect(() => { if (open) first.current?.focus(); }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = ev => { if (ev.key === 'Escape' && !u.busy) dismissAsk(); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [open, u.busy]);
  if (!open) return null;
  const app = u.app;
  return (
    <div class="dialog-veil" onClick={ev => { if (ev.target === ev.currentTarget && !u.busy) dismissAsk(); }}>
      <div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="upd-t" aria-describedby="upd-d">
        <Hibiscus />
        <h2 id="upd-t">{app ? 'App 有新版本，现在下载吗？' : '内容有更新，现在更新吗？'}</h2>
        <p id="upd-d">{app
          ? `新的安装包发布于 ${fmtDate(app.date)}。下载后点开安装，收藏和清单都会保留。`
          : `新的内容是 ${fmtDate(u.content.built)} 的版本${u.content.entries ? `，共 ${u.content.entries} 条` : ''}。只换内容，不用重装，大约 3 MB。`}</p>
        {u.dlError && <p class="dialog-err" role="alert">{u.dlError}</p>}
        <div class="dialog-btns">
          {app
            ? <a ref={first} class="btn primary" href={app.url} target="_blank" rel="noopener" onClick={dismissAsk}>下载新版本</a>
            : <button ref={first} type="button" class="btn primary" disabled={u.busy} onClick={downloadContent}>{u.busy ? '正在下载' : '现在更新'}</button>}
          <button type="button" class="btn" disabled={u.busy} onClick={dismissAsk}>以后再说</button>
        </div>
      </div>
    </div>
  );
}

export function PeekSheet() {
  const p = usePeek();
  const d = getData();
  useEffect(() => {
    if (!p) return;
    const on = ev => { if (ev.key === 'Escape') closePeek(); };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  }, [p]);
  if (!p || !d) return null;
  return (
    <div class="sheet-wrap" onClick={closePeek}>
      <div class="sheet" role="dialog" aria-label={p.label} onClick={ev => ev.stopPropagation()}>
        <div class="sheet-h"><b>{p.label}</b><button type="button" class="icon-btn" aria-label="关闭" onClick={closePeek}><Icon.close /></button></div>
        <div class="sheet-b">
          {p.keys.map(k => {
            if (k[0] === 's') {
              const s = d.secs.get(+k.slice(1));
              return <a class="peek-item" href={secHref(s.n)}><small>{secLabel(s.n)}，共 {s.count} 条</small><strong>{s.title}</strong><span class="go">打开这一节</span></a>;
            }
            const e = d.items.get(k);
            return <a class="peek-item" href={entryHref(e.s, e.n)}>
              <small>{refLabel(e)}</small>
              <strong>{plain(e.title)}</strong>
              {e.human && <p>{plain(e.human)}</p>}
              <span class="go">打开这一条</span>
            </a>;
          })}
        </div>
      </div>
    </div>
  );
}

// ---------- 提示条 ----------
let toastSet = null;
export const toast = msg => toastSet && toastSet(msg);
export function Toast() {
  const [msg, set] = useState('');
  useEffect(() => { toastSet = set; return () => { toastSet = null; }; }, []);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => set(''), 2200); return () => clearTimeout(t); }, [msg]);
  return <div class={`toast ${msg ? 'show' : ''}`} role="status" aria-live="polite">{msg}</div>;
}

export function Empty({ title, children }) {
  return <div class="empty"><p class="empty-t">{title}</p>{children}</div>;
}
