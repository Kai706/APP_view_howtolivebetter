import { useEffect } from 'preact/hooks';
import { plain, GRADE_TEXT } from '../data.js';
import { entryHref, secHref } from '../router.js';
import { useStore, toggleFav, setPlan, markRead, PLAN } from '../store.js';
import { TopBar, Seal, Ledger, RatioTag, WhoTag, Icon, Empty, toast, toneStyle } from '../ui.jsx';
import { Rich } from '../text.jsx';
import { shareEntry } from '../native.js';

export function Entry({ d, s, n }) {
  const e = d.items.get(`${s}-${n}`);
  const st = useStore();
  useEffect(() => { if (e) { markRead(e.key); scrollTo(0, 0); } }, [e?.key]);
  if (!e) return <div class="page"><TopBar title="找不到这一条" backTo="/toc" /><Empty title={`第 ${s} 节没有第 ${n} 条`}><p>条目可能在上游改了编号。</p><a href={secHref(s)}>看第 {s} 节的全部条目</a></Empty></div>;
  const sec = d.secs.get(e.s);
  const list = d.bySec.get(e.s);
  const i = list.indexOf(e);
  const prev = list[i - 1], next = list[i + 1];
  const fav = !!st.fav[e.key];
  const plan = st.plan[e.key]?.v;

  return (
    <div class="page entry">
      <TopBar title={`第 ${e.n} 条，共 ${list.length} 条`} sub={sec.title} backTo={`/s/${e.s}`} tint={e.s}
        right={<button type="button" class="icon-btn" aria-label="分享" onClick={() => shareEntry(e)}><Icon.share /></button>} />

      <header class="entry-head" style={toneStyle(e.s)}>
        <a class="entry-sec" href={secHref(e.s)}>第 {e.s} 节《{sec.title}》</a>
        <h1><Rich text={e.title} sec={e.s} /></h1>
        <div class="entry-tags">
          <Seal grade={e.grade} />
          <RatioTag ratio={e.ratio} />
          {e.dispute && <span class="tag warn">有争议，先看备注</span>}
          <WhoTag who={e.who} />
        </div>
      </header>

      {e.human && <div class="human"><span class="human-l">说人话</span><p><Rich text={e.human} sec={e.s} /></p></div>}

      <Ledger e={e} />

      <div class="actions" role="group" aria-label="收藏和清单">
        <button type="button" class={`btn fav ${fav ? 'on' : ''}`} aria-pressed={fav} onClick={() => { toggleFav(e.key); toast(fav ? '已取消收藏' : '已收藏'); }}><Icon.star on={fav} />{fav ? '已收藏' : '收藏'}</button>
        <div class="seg" role="radiogroup" aria-label="加入清单">
          {PLAN.map(([v, name]) => <button type="button" role="radio" aria-checked={plan === v} class={plan === v ? `on plan-${v}` : ''} onClick={() => setPlan(e.key, v)}>{name}</button>)}
        </div>
      </div>

      <section class="field">
        <h2>要花掉的</h2>
        <p><Rich text={e.cost} sec={e.s} /></p>
      </section>

      <section class="field">
        <h2>能换回的<small>原始数字，想核对就看这里</small></h2>
        {e.gain.map(p => <p><Rich text={p} sec={e.s} /></p>)}
      </section>

      <section class="field evidence">
        <h2>证据有多硬</h2>
        <div class="grade-row"><Seal grade={e.grade} size="l" /><p><b>{e.grade} 级</b>：{GRADE_TEXT[e.grade]}。</p></div>
      </section>

      {e.note.length > 0 && (
        <section class={`field note ${e.dispute ? 'dispute' : ''}`}>
          <h2>{e.dispute ? '争议和注意事项' : '注意事项'}</h2>
          {e.note.map(p => <p><Rich text={p} sec={e.s} /></p>)}
        </section>
      )}

      <section class="field sources">
        <h2>来源<small>{e.src.length} 条原始文献</small></h2>
        <ol>{e.src.map(p => <li><Rich text={p} xref={false} /></li>)}</ol>
      </section>

      <nav class="pager">
        {prev ? <a href={entryHref(prev.s, prev.n)}><small>上一条</small>{plain(prev.title)}</a> : <a href={secHref(e.s)}><small>回到</small>第 {e.s} 节目录</a>}
        {next ? <a href={entryHref(next.s, next.n)} class="r"><small>下一条</small>{plain(next.title)}</a>
          : d.secs.get(e.s + 1) ? <a href={secHref(e.s + 1)} class="r"><small>下一节</small>{d.secs.get(e.s + 1).title}</a>
          : <a href="#/toc" class="r"><small>全书完</small>回到目录</a>}
      </nav>
    </div>
  );
}
