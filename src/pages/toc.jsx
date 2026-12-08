import { useEffect, useRef } from 'preact/hooks';
import { LENS } from '../data.js';
import { secHref } from '../router.js';
import { TopBar, EntryRow, Icon, Empty } from '../ui.jsx';
import { Rich, linkifyXrefs } from '../text.jsx';

export function Toc({ d }) {
  return (
    <div class="page">
      <TopBar title="目录" sub={`${d.sections.length} 节，${d.stats.entries} 条`} />
      <ol class="toc">
        {d.sections.map(s => (
          <li><a href={secHref(s.n)} class="toc-item">
            <span class="toc-n">{s.n}</span>
            <span class="toc-b">
              <b>{s.title}</b>
              <small>{s.summary}</small>
              <span class="toc-meta">{s.count} 条{s.lens ? `，口径：${s.lens}` : ''}</span>
            </span>
          </a></li>
        ))}
      </ol>
      <section class="block">
        <h2 class="block-h">长文</h2>
        <div class="ways">
          {d.docs.map(x => <a class="way" href={`#/doc/${encodeURIComponent(x.slug)}`}><span><b>{x.title.split('：')[0]}</b>{x.title.includes('：') && <small>{x.title.split('：').slice(1).join('：')}</small>}</span><Icon.next /></a>)}
        </div>
      </section>
      <section class="block">
        <h2 class="block-h">工具</h2>
        <div class="ways">
          <a class="way" href="#/glossary"><span><b>读懂数字（术语表）</b><small>HR、RR、95% CI、荟萃分析这些词是什么意思</small></span><Icon.next /></a>
          <a class="way" href="#/about"><span><b>证据分级和性价比怎么定</b><small>A、B、C 三级和极高、高、一般三档的含义</small></span><Icon.next /></a>
        </div>
      </section>
    </div>
  );
}

export function Section({ d, n }) {
  const s = d.secs.get(+n);
  if (!s) return <div class="page"><TopBar title="找不到这一节" backTo="/toc" /><Empty title={`没有第 ${n} 节`}><a href="#/toc">回到目录</a></Empty></div>;
  const list = d.bySec.get(s.n);
  const prev = d.secs.get(s.n - 1), next = d.secs.get(s.n + 1);
  return (
    <div class="page">
      <TopBar title={`第 ${s.n} 节`} backTo="/toc" />
      <header class="sec-head">
        <span class="sec-n">{s.n}</span>
        <h1>{s.title}</h1>
        <p class="sec-meta">{s.count} 条{s.lens ? `，口径：${s.lens}` : ''}</p>
      </header>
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
  if (!x) return <div class="page"><TopBar title="找不到这篇长文" backTo="/toc" /><Empty title="这篇长文不在了"><a href="#/toc">回到目录</a></Empty></div>;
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
