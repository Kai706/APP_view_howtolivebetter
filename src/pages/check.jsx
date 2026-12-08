// 生活自查：回答一组是否题，看看书里哪些事还没做到、先做哪几件。逻辑照搬上游 selfcheck.html。
import { useMemo, useState } from 'preact/hooks';
import { plain } from '../data.js';
import { go } from '../router.js';
import { useStore, setCheck, resetCheck, setPlan } from '../store.js';
import { PROFILE, GROUPS, MODS, validAge } from '../selfcheck-data.js';
import { TopBar, EntryRow, toast, Progress } from '../ui.jsx';

const YN = [['y', '做到了'], ['n', '没做到'], ['s', '跳过']];
const RANK = { '极高': 0, '高': 1, '一般': 2 }, LV = { '大': 0, '中': 1, '小': 2 }, GR = { A: 0, B: 1, C: 2 }, WL = { '否': 0, '些': 1, '是': 2 };
const PILES = [
  { will: '否', name: '一次办完就行', sub: '做一次或者记住就够，不用改习惯' },
  { will: '些', name: '要改一个习惯', sub: '要忍一点不适，坚持几周就成了习惯' },
  { will: '是', name: '要长期坚持', sub: '和惯性长期对着干，最难，挑一件慢慢来' },
];
const qid = q => q.sec + ':' + q.key + (q.rev ? ':v' + q.rev : '');

function useQuestions(d) {
  return useMemo(() => {
    const find = (sec, key) => d.entries.find(x => x.s === sec && plain(x.title).includes(key));
    return GROUPS.map(g => ({ ...g, qs: g.qs.map(q => ({ ...q, g, entry: find(q.sec, q.key), alsoE: (q.also || []).map(a => find(a.sec, a.key)).filter(Boolean) })).filter(q => q.entry) }));
  }, [d]);
}

export function Check({ d, route }) {
  const st = useStore();
  const ans = st.check;
  const groups = useQuestions(d);
  const view = route.query.get('v') === 'out' ? 'out' : 'ask';
  const p = Object.fromEntries(PROFILE.map(x => [x.id, ans['p:' + x.id]]));
  const profileDone = PROFILE.every(x => x.type === 'number' ? validAge(p[x.id]) : x.opts.some(([v]) => v === p[x.id]));
  const modOn = m => ans['mod:' + m] !== 'off';
  const shown = q => modOn(q.g.mod) && (!q.when || (profileDone && q.when(p)));
  const active = groups.flatMap(g => g.qs).filter(shown);
  const answered = active.filter(q => ans[qid(q)]).length;
  const [arm, setArm] = useState(false);

  if (view === 'out') return <Result d={d} active={active} ans={ans} groups={groups} />;

  return (
    <div class="page check">
      <header class="page-title">
        <h1>生活自查</h1>
        <p>{profileDone ? `已答 ${answered} / ${active.length} 题` : '先填基本情况，题目会按年龄和家里情况调整'}</p>
        {profileDone && <span class="check-p"><Progress value={answered} max={active.length} /></span>}
      </header>
      <p class="lead">回答一组是否题，看看书里哪些事你还没做到：哪一块漏得最多、先做哪几件、哪些一次办完就行。答案只存在这台设备上。</p>

      <section class="block">
        <h2 class="block-h">基本情况</h2>
        <div class="q-list">
          {PROFILE.map(x => (
            <div class="q">
              <span class="q-t">{x.text}</span>
              {x.type === 'number'
                ? <input class="age" type="number" inputmode="numeric" min="0" max="120" placeholder="周岁" value={p[x.id] ?? ''}
                    onInput={ev => setCheck('p:' + x.id, ev.currentTarget.value === '' ? undefined : ev.currentTarget.value)} aria-label={x.text} />
                : <div class="seg">{x.opts.map(([v, name]) => <button type="button" class={p[x.id] === v ? 'on' : ''} aria-pressed={p[x.id] === v} onClick={() => setCheck('p:' + x.id, v)}>{name}</button>)}</div>}
            </div>
          ))}
        </div>
        <h3 class="sub-h">想查哪几块</h3>
        <div class="chips">
          {MODS.map(m => <button type="button" class={`chip ${modOn(m) ? 'on' : ''}`} aria-pressed={modOn(m)} onClick={() => setCheck('mod:' + m, modOn(m) ? 'off' : undefined)}>{m}</button>)}
        </div>
      </section>

      {groups.map(g => {
        const qs = g.qs.filter(shown);
        if (!qs.length) return null;
        return (
          <section class="block">
            <h2 class="block-h">{g.name}</h2>
            <div class="q-list">
              {qs.map(q => {
                const a = ans[qid(q)];
                return (
                  <div class="q">
                    <span class="q-t">{q.text}{q.hint && <small>{q.hint}</small>}</span>
                    <div class="seg yn">{YN.map(([v, name]) => <button type="button" class={a === v ? `on a-${v}` : ''} aria-pressed={a === v} onClick={() => setCheck(qid(q), a === v ? undefined : v)}>{name}</button>)}</div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      <div class="sticky-cta">
        {/* 不用 confirm()：有些环境（嵌在别的页面里时）会直接拦掉弹窗，改成点两次 */}
        <button type="button" class={`btn ${arm ? 'danger' : ''}`} onClick={() => { if (arm) { resetCheck(); setArm(false); toast('已清空答案'); } else { setArm(true); setTimeout(() => setArm(false), 3000); } }}>{arm ? '再点一次清空' : '清空'}</button>
        <button type="button" class="btn primary" onClick={() => { go('/check?v=out'); scrollTo(0, 0); }} disabled={!answered}>看结果</button>
      </div>
    </div>
  );
}

function Result({ d, active, ans, groups }) {
  const byValue = (a, b) => RANK[a.entry.ratio] - RANK[b.entry.ratio] || LV[a.entry.level] - LV[b.entry.level]
    || WL[a.entry.will] - WL[b.entry.will] || GR[a.entry.grade] - GR[b.entry.grade];
  const no = active.filter(q => ans[qid(q)] === 'n').sort(byValue);
  const yes = active.filter(q => ans[qid(q)] === 'y');
  const total = no.length + yes.length;
  const bars = groups.map(g => {
    const y = yes.filter(q => q.g.name === g.name).length, n = no.filter(q => q.g.name === g.name).length;
    return { name: g.name, y, t: y + n, pct: y + n ? y / (y + n) : 1 };
  }).filter(r => r.t).sort((a, b) => a.pct - b.pct || b.t - a.t);
  const easy = no.filter(q => q.entry.will === '否');
  const free = easy.filter(q => q.entry.money === '0');
  const weak = bars.find(r => r.t >= 2 && r.pct < 1);
  const top = no.slice(0, 3);
  const addTop = () => { top.forEach(q => setPlan(q.entry.key, 'want')); toast(`已把 ${top.length} 件加进「想做」`); };

  return (
    <div class="page check">
      <TopBar title="自查结果" backTo="/check" />
      <div class="verdict">
        <p>你答了 {total} 题，做到 <b>{yes.length}</b> 项，没做到 <b>{no.length}</b> 项。
          {total > 0 && !no.length && '书里这些事你都做到了。'}
          {weak && `漏得最多的是「${weak.name}」，${weak.t} 项里做到 ${weak.y} 项。`}
          {easy.length > 0 && `没做到的里有 ${easy.length} 项一次办完就行，不用改习惯${free.length ? `，其中 ${free.length} 项不花钱` : ''}。`}
        </p>
      </div>
      <div class="bars">
        {bars.map(r => <div class="bar"><span class="bar-n">{r.name}</span><span class="bar-t"><i style={{ width: `${Math.round(r.pct * 100)}%` }} /></span><span class="bar-v">{r.y} / {r.t}</span></div>)}
      </div>

      {top.length > 0 && (
        <section class="block">
          <h2 class="block-h">先做这{['', '一', '两', '三'][top.length]}件<small>没做到的里性价比最高的</small></h2>
          <div class="list">{top.map(q => <EntryRow e={q.entry} showSec />)}</div>
          <button type="button" class="btn primary wide" onClick={addTop}>把这{['', '一', '两', '三'][top.length]}件加进「想做」清单</button>
        </section>
      )}

      {PILES.map(pile => {
        const list = no.filter(q => q.entry.will === pile.will);
        if (!list.length) return null;
        return (
          <section class="block">
            <h2 class="block-h">{pile.name}（{list.length} 项）<small>{pile.sub}</small></h2>
            <div class="list">{list.map(q => <>
              <EntryRow e={q.entry} showSec />
              {q.alsoE.length > 0 && <p class="also">相关做法：{q.alsoE.map((a, i) => <>{i ? '；' : ''}<a href={`#/e/${a.s}/${a.n}`}>{plain(a.title)}</a></>)}</p>}
            </>)}</div>
          </section>
        );
      })}

      {yes.length > 0 && (
        <section class="block">
          <h2 class="block-h">已经做到的（{yes.length} 项）</h2>
          <ul class="done-list">{yes.map(q => <li><a href={`#/e/${q.entry.s}/${q.entry.n}`}>{plain(q.entry.title)}</a></li>)}</ul>
        </section>
      )}
      <div class="sticky-cta"><a class="btn wide" href="#/check">回去改答案</a></div>
    </div>
  );
}
