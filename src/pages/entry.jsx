import { useEffect } from 'preact/hooks';
import { plain, GRADE_TEXT, secLabel, secNo, isMy, refLabel } from '../data.js';
import { entryHref, secHref } from '../router.js';
import { useStore, toggleFav, setPlan, markRead, PLAN } from '../store.js';
import { TopBar, Seal, Ledger, RatioTag, WhoTag, Icon, Empty, toast, toneStyle, Hibiscus } from '../ui.jsx';
import { Rich } from '../text.jsx';
import { shareEntry } from '../native.js';

export function Entry({ d, s, n }) {
  const e = d.items.get(`${s}-${n}`);
  const st = useStore();
  useEffect(() => { if (e) { markRead(e.key); scrollTo(0, 0); } }, [e?.key]);
  if (!e) return <div class="page"><TopBar title="找不到这一条" backTo="/toc" /><Empty title={`${secLabel(s)}没有第 ${n} 条`}><p>{isMy(s) ? '条目可能改了编号。' : '原书的这一条可能讲的是中国的制度，这个版本没有收录；也可能是改了编号。'}</p><a href={secHref(s)}>看这一节的全部条目</a></Empty></div>;
  const sec = d.secs.get(e.s);
  const list = d.bySec.get(e.s);
  const i = list.indexOf(e);
  const prev = list[i - 1], next = list[i + 1];
  const fav = !!st.fav[e.key];
  const plan = st.plan[e.key]?.v;
  const myList = (e.my || []).map(k => d.items.get(k)).filter(Boolean);
  const nearList = (e.near || []).map(k => d.secs.get(k)).filter(Boolean);
  const origList = (e.replaces || []).map(k => d.items.get(k)).filter(Boolean);

  return (
    <div class="page entry">
      <TopBar title={`${i + 1} / ${list.length}`} sub={sec.title} backTo={`/s/${e.s}`} tint={e.s}
        right={<button type="button" class="icon-btn" aria-label="分享" onClick={() => shareEntry(e)}><Icon.share /></button>} />

      <header class="entry-head" style={toneStyle(e.s)}>
        <a class="entry-sec" href={secHref(e.s)}>{secLabel(e.s)}《{sec.title}》</a>
        <h1><Rich text={e.title} sec={e.s} /></h1>
        <div class="entry-tags">
          <Seal grade={e.grade} />
          <RatioTag ratio={e.ratio} />
          {e.dispute && <span class="tag warn">有争议，先看备注</span>}
          <WhoTag who={e.who} />
        </div>
      </header>

      {e.region === 'cn' && (
        <aside class="local" aria-label="在马来西亚">
          <div class="local-h"><Hibiscus /><b>这一条讲的是中国大陆的制度</b></div>
          <p>里面的法律、机构、热线和金额在马来西亚不适用，道理可以参考，办事不能照搬。</p>
          {myList.length > 0 && <>
            <p class="local-l">在马来西亚看这{myList.length > 1 ? '几' : '一'}条：</p>
            {myList.map(m => <a class="local-a" href={entryHref(m.s, m.n)}><small>{refLabel(m)}</small><span>{plain(m.title)}</span><Icon.next /></a>)}
          </>}
          {!myList.length && nearList.length > 0 && <>
            <p class="local-l">马来西亚篇里没有逐条对应的，相近的内容在：</p>
            {nearList.map(x => <a class="local-a" href={secHref(x.n)}><small>{secLabel(x.n)}</small><span>{x.title}</span><Icon.next /></a>)}
          </>}
          {!myList.length && !nearList.length && <p class="local-l">马来西亚篇里暂时没有对应的内容。</p>}
        </aside>
      )}
      {e.tel && (
        <aside class="local tel" aria-label="紧急号码">
          <div class="local-h"><Hibiscus /><b>在马来西亚，紧急情况打 999</b></div>
          <p>这一条里的 110、119、120 是中国的号码。马来西亚的警察、救护车、消防都打 999；被骗了打 997。</p>
          <a class="local-a" href={entryHref(108, 1)}><small>马来西亚篇第 8 节第 1 条</small><span>报警、叫救护车、火警都打 999</span><Icon.next /></a>
        </aside>
      )}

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
        <h2>来源<small>{e.src.length} 条{isMy(e.s) ? '，法律只写了名称的请到官方网站查原文' : '原始文献'}</small></h2>
        <ol>{e.src.map(p => <li><Rich text={p} xref={false} /></li>)}</ol>
      </section>

      {origList.length > 0 && (
        <section class="field origin">
          <h2>原书里对应的条目<small>讲的是中国大陆的做法，可以对照着看</small></h2>
          {origList.map(o => <a class="local-a" href={entryHref(o.s, o.n)}><small>{refLabel(o)}</small><span>{plain(o.title)}</span><Icon.next /></a>)}
        </section>
      )}

      <nav class="pager">
        {prev ? <a href={entryHref(prev.s, prev.n)}><small>上一条</small>{plain(prev.title)}</a> : <a href={secHref(e.s)}><small>回到</small>{secLabel(e.s)}目录</a>}
        {next ? <a href={entryHref(next.s, next.n)} class="r"><small>下一条</small>{plain(next.title)}</a>
          : d.secs.get(e.s + 1) ? <a href={secHref(e.s + 1)} class="r"><small>下一节</small>{d.secs.get(e.s + 1).title}</a>
          : <a href="#/toc" class="r"><small>{isMy(e.s) ? '马来西亚篇读完了' : '全书完'}</small>回到书架</a>}
      </nav>
    </div>
  );
}
