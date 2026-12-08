import { useEffect, useRef } from 'preact/hooks';
import { LENS } from '../data.js';
import { secHref, entryHref } from '../router.js';
import { useStore, readIn } from '../store.js';
import { TopBar, EntryRow, Icon, Empty, Cover, Progress, toneStyle } from '../ui.jsx';
import { Rich, linkifyXrefs } from '../text.jsx';

export function Toc({ d }) {
  const st = useStore();
  return (
    <div class="page">
      <header class="page-title">
        <h1>书架</h1>
        <p>{d.sections.length} 节，{d.stats.entries} 条建议。一节就是一本小册子，按需要挑着读。</p>
      </header>
      <div class="shelf-grid">
        {d.sections.map(s => {
          const r = readIn(st, d.bySec.get(s.n));
          return (
            <a href={secHref(s.n)} class="book">
              <Cover s={s} size="l" />
              <span class="book-sum">{s.summary}</span>
              <span class="book-p"><Progress value={r} max={s.count} /><em>{r ? `${r} / ${s.count}` : `${s.count} 条`}</em></span>
            </a>
          );
        })}
      </div>
      <section class="block">
        <div class="block-head"><h2>长文</h2></div>
        <div class="ways">
          {d.docs.map((x, i) => <a class="way" href={`#/doc/${encodeURIComponent(x.slug)}`}><span class="way-ic" style={toneStyle(i + 3)}>文</span><span><b>{x.title.split('：')[0]}</b>{x.title.includes('：') && <small>{x.title.split('：').slice(1).join('：')}</small>}</span><Icon.next /></a>)}
        </div>
      </section>
      <section class="block">
        <div class="block-head"><h2>工具</h2></div>
        <div class="ways">
          <a class="way" href="#/glossary"><span class="way-ic" style={toneStyle(5)}>数</span><span><b>读懂数字（术语表）</b><small>HR、RR、95% CI、荟萃分析这些词是什么意思</small></span><Icon.next /></a>
          <a class="way" href="#/about"><span class="way-ic" style={toneStyle(4)}>级</span><span><b>证据分级和性价比怎么定</b><small>A、B、C 三级和极高、高、一般三档的含义</small></span><Icon.next /></a>
        </div>
      </section>
    </div>
  );
}

export function Section({ d, n }) {
  const st = useStore();
  const s = d.secs.get(+n);
  if (!s) return <div class="page"><TopBar title="找不到这一节" backTo="/toc" /><Empty title={`没有第 ${n} 节`}><a href="#/toc">回到书架</a></Empty></div>;
  const list = d.bySec.get(s.n);
  const r = readIn(st, list);
  const firstUnread = list.find(e => !st.read[e.key]) || list[0];
  const prev = d.secs.get(s.n - 1), next = d.secs.get(s.n + 1);
  return (
    <div class="page">
      <TopBar title="" backTo="/toc" tint={s.n} />
      <header class="sec-hero" style={toneStyle(s.n)}>
        <Cover s={s} size="l" />
        <div class="sec-info">
          <span class="sec-kicker">第 {s.n} 节</span>
          <h1>{s.title}</h1>
          <p class="sec-sum">{s.summary}</p>
          <div class="sec-stats">
            <span><b>{s.count}</b>条</span>
            <span><b>{list.filter(e => e.grade === 'A').length}</b>A 级证据</span>
            <span><b>{list.filter(e => e.ratio === '极高').length}</b>性价比极高</span>
          </div>
        </div>
      </header>
      <div class="sec-cta">
        <a class="btn dark wide-btn" href={entryHref(firstUnread.s, firstUnread.n)}><Icon.play />{r === 0 ? '从第 1 条开始读' : r >= s.count ? '全部读过，再读一遍' : `接着读第 ${firstUnread.n} 条`}</a>
        <span class="sec-progress"><Progress value={r} max={s.count} /><em>已读 {r} / {s.count}</em></span>
      </div>
      {s.lens && <p class="sec-lens">口径：{s.lens}</p>}
      {s.intro.length > 0 && (
        <details class="intro" open={s.intro.length <= 3}>
          <summary>这一节讲什么，按主题怎么挑</summary>
          {s.intro.map(p => <p><Rich text={p} sec={s.n} /></p>)}
        </details>
      )}
      <div class="list">
        {list.map(e => <EntryRow e={e} />)}
      </div>
      <nav class="pager">
        {prev ? <a href={secHref(prev.n)}><small>上一节</small>{prev.n}. {prev.title}</a> : <span />}
        {next ? <a href={secHref(next.n)} class="r"><small>下一节</small>{next.n}. {next.title}</a> : <span />}
      </nav>
    </div>
  );
}

export function Doc({ d, slug }) {
  const x = d.docsBy.get(slug);
  const ref = useRef(null);
  useEffect(() => { linkifyXrefs(ref.current); }, [slug]);
  if (!x) return <div class="page"><TopBar title="找不到这篇长文" backTo="/toc" /><Empty title="这篇长文不在了"><a href="#/toc">回到书架</a></Empty></div>;
  return (
    <div class="page">
      <TopBar title="长文" backTo="/toc" />
      <article class="doc">
        <h1>{x.title}</h1>
        <div ref={ref} dangerouslySetInnerHTML={{ __html: x.html }} />
      </article>
    </div>
  );
}

export function Glossary({ d }) {
  return (
    <div class="page">
      <TopBar title="读懂数字" sub={`${d.glossary.length} 个术语`} backTo="/toc" />
      <p class="lead">正文尽量用日常说法，但引用研究时免不了出现几个统计名词。看不懂就查这张表。</p>
      <dl class="gloss">
        {d.glossary.map(g => <div><dt>{g.term}</dt><dd><Rich text={g.meaning} xref={false} /></dd></div>)}
      </dl>
    </div>
  );
}

export const lensName = l => LENS[l] || l;
