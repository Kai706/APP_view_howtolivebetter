import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { search, FILTERS, WHO_LABEL, secLabel } from '../data.js';
import { go } from '../router.js';
import { EntryRow, LongList, Icon, Empty } from '../ui.jsx';

const LIST_KEYS = [...FILTERS.map(f => f.id), 'who'];

function fromQuery(q) {
  const f = {};
  for (const k of LIST_KEYS) { const v = q.get(k); if (v) f[k] = v.split(',').filter(Boolean); }
  if (q.get('dispute')) f.dispute = true;
  if (q.get('sec')) f.sec = q.get('sec');
  return { text: q.get('q') || '', f };
}
function toQuery(text, f) {
  const p = new URLSearchParams();
  if (text) p.set('q', text);
  for (const k of LIST_KEYS) if (f[k]?.length) p.set(k, f[k].join(','));
  if (f.dispute) p.set('dispute', '1');
  if (f.sec) p.set('sec', f.sec);
  const s = p.toString();
  return '/search' + (s ? '?' + s : '');
}

export function Search({ d, route }) {
  const init = useMemo(() => fromQuery(route.query), [route.raw]);
  const [text, setText] = useState(init.text);
  const [f, setF] = useState(init.f);
  const [open, setOpen] = useState(false);
  const input = useRef(null);

  // 从别处带着参数跳进来（比如首页的「只看证据最硬的」）时同步一下
  useEffect(() => { setText(init.text); setF(init.f); }, [route.raw]);
  // 从首页的搜索框点进来时直接弹出键盘
  useEffect(() => { if (route.query.get('focus')) input.current?.focus(); }, []);
  useEffect(() => {
    const t = setTimeout(() => {
      const to = toQuery(text, f);
      if ('#' + to !== location.hash.replace(/^#\/?/, '#/')) go(to, true);
    }, 250);
    return () => clearTimeout(t);
  }, [text, f]);

  const terms = text.toLowerCase().split(/\s+/).filter(Boolean);
  const results = useMemo(() => search(d, text, f), [d, text, f]);
  const active = LIST_KEYS.reduce((n, k) => n + (f[k]?.length || 0), 0) + (f.dispute ? 1 : 0) + (f.sec ? 1 : 0);

  const toggle = (k, v) => setF(old => {
    const cur = new Set(old[k] || []);
    cur.has(v) ? cur.delete(v) : cur.add(v);
    return { ...old, [k]: [...cur] };
  });
  const chips = [];
  for (const F of FILTERS) for (const v of f[F.id] || []) chips.push([F.id, v, `${F.name}：${F.opts.find(o => o[0] === v)?.[1] || v}`]);
  for (const v of f.who || []) chips.push(['who', v, WHO_LABEL[v] || v]);

  return (
    <div class="page search">
      <header class="page-title"><h1>检索</h1></header>
      <div class="search-bar">
        <label class="search-box">
          <Icon.search />
          <input ref={input} type="search" enterkeyhint="search" placeholder="搜关键词，如 KWSP、血压" value={text}
            onInput={ev => setText(ev.currentTarget.value)} aria-label="搜索全部条目" />
          {text && <button type="button" class="icon-btn small" aria-label="清空" onClick={() => { setText(''); input.current?.focus(); }}><Icon.close /></button>}
        </label>
        <button type="button" class={`btn filter-btn ${active ? 'on' : ''}`} aria-expanded={open} onClick={() => setOpen(o => !o)}>
          <Icon.filter />筛选{active ? ` ${active}` : ''}
        </button>
      </div>

      {open && (
        <div class="filters">
          {FILTERS.map(F => (
            <fieldset>
              <legend>{F.name}</legend>
              <div class="chips">{F.opts.map(([v, name]) => <button type="button" class={`chip ${f[F.id]?.includes(v) ? 'on' : ''}`} aria-pressed={!!f[F.id]?.includes(v)} onClick={() => toggle(F.id, v)}>{name}</button>)}</div>
            </fieldset>
          ))}
          <fieldset>
            <legend>我的情况<small>选了以后，只针对别的人群的条目会藏起来</small></legend>
            <div class="chips">{Object.entries(WHO_LABEL).map(([v, name]) => <button type="button" class={`chip ${f.who?.includes(v) ? 'on' : ''}`} aria-pressed={!!f.who?.includes(v)} onClick={() => toggle('who', v)}>{name}</button>)}</div>
          </fieldset>
          <fieldset>
            <legend>其他</legend>
            <div class="chips">
              <button type="button" class={`chip ${f.dispute ? 'on' : ''}`} aria-pressed={!!f.dispute} onClick={() => setF(o => ({ ...o, dispute: !o.dispute }))}>只看有争议的</button>
            </div>
            <select class="sec-select" value={f.sec || ''} onChange={ev => setF(o => ({ ...o, sec: ev.currentTarget.value || undefined }))} aria-label="限定在某一节">
              <option value="">全部 {d.sections.length} 节</option>
              {d.sections.map(s => <option value={s.n}>{secLabel(s.n)} {s.title}</option>)}
            </select>
          </fieldset>
          <div class="filters-foot">
            <button type="button" class="btn" onClick={() => setF({})} disabled={!active}>清除筛选</button>
            <button type="button" class="btn primary" onClick={() => setOpen(false)}>看 {results.length} 条结果</button>
          </div>
        </div>
      )}

      {!open && (chips.length > 0 || f.dispute || f.sec) && (
        <div class="active-chips">
          {chips.map(([k, v, label]) => <button type="button" class="chip on" onClick={() => toggle(k, v)}>{label}<Icon.close /></button>)}
          {f.dispute && <button type="button" class="chip on" onClick={() => setF(o => ({ ...o, dispute: false }))}>有争议<Icon.close /></button>}
          {f.sec && <button type="button" class="chip on" onClick={() => setF(o => ({ ...o, sec: undefined }))}>{secLabel(f.sec)}<Icon.close /></button>}
        </div>
      )}

      <p class="count" aria-live="polite">{text || active ? `找到 ${results.length} 条` : `全部 ${results.length} 条，马来西亚篇排在前面。输入关键词或打开筛选`}</p>

      {results.length
        ? <div class="list"><LongList items={results} render={e => <EntryRow e={e} terms={terms} showSec />} /></div>
        : <Empty title="没有符合条件的条目">
            <p>换个说法试试，比如把「房东不退押金」改成「押金」。也可以少选几个筛选条件。</p>
            {active > 0 && <button type="button" class="btn" onClick={() => setF({})}>清除筛选</button>}
          </Empty>}
    </div>
  );
}
