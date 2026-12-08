import { useState } from 'preact/hooks';
import { dailyPick, plain, LENS, secLabel } from '../data.js';
import { entryHref, secHref } from '../router.js';
import { useStore, readIn } from '../store.js';
import { Seal, RatioTag, Icon, Cover, Progress, toneStyle, EditionStamp } from '../ui.jsx';
import { Rich } from '../text.jsx';
import { useUpdate, applyContent } from '../update.js';

const greet = () => {
  const h = new Date().getHours();
  return h < 5 ? '夜深了' : h < 11 ? '早上好' : h < 13 ? '中午好' : h < 18 ? '下午好' : '晚上好';
};

export function Today({ d }) {
  const st = useStore();
  const upd = useUpdate();
  const [offset, setOffset] = useState(0);
  const e = dailyPick(d, offset);
  const sec = d.secs.get(e.s);
  const now = new Date();
  const last = st.last && d.items.get(st.last);
  const lastSec = last && d.secs.get(last.s);
  const lastList = last && d.bySec.get(last.s);
  const lastNext = last && (lastList[lastList.indexOf(last) + 1] || last);
  const plans = Object.values(st.plan);
  const count = v => plans.filter(p => p.v === v).length;
  const countBy = f => d.entries.filter(f).length;
  const totalRead = Object.keys(st.read).filter(k => d.items.has(k)).length;

  // 原书的书架：先放没读完的，按顺序
  const shelf = [...d.origSections].sort((a, b) => {
    const ra = readIn(st, d.bySec.get(a.n)), rb = readIn(st, d.bySec.get(b.n));
    const fa = ra >= a.count ? 1 : 0, fb = rb >= b.count ? 1 : 0;
    return fa - fb || a.n - b.n;
  }).slice(0, 12);
  const shelfItem = s => {
    const r = readIn(st, d.bySec.get(s.n));
    return (
      <a class="shelf-item" href={secHref(s.n)}>
        <Cover s={s} />
        <span class="shelf-meta">{r ? `读了 ${r} / ${s.count}` : `${s.count} 条`}</span>
      </a>
    );
  };

  const quick = [
    ['#/search?ratio=极高', '性价比极高', `${d.stats.top} 条`, 2],
    ['#/search?grade=A', '证据最硬', `A 级 ${d.stats.A} 条`, 5],
    ['#/search?will=否&ratio=极高,高', '做一次就完', `${countBy(x => x.will === '否' && x.ratio !== '一般')} 条`, 1],
    ['#/s/108', '出事了先看', '999、997、15999', 4],
    ['#/s/116', '能领的援助', '别漏掉', 3],
    ['#/s/112', '遇到警察', '你的权利', 5],
  ];

  return (
    <div class="page today">
      <header class="hello">
        <div>
          <p class="hello-hi">{greet()}，{now.getMonth() + 1} 月 {now.getDate()} 日</p>
          <h1 class="brand"><span>人生指南</span><EditionStamp /></h1>
        </div>
        <a class="avatar" href="#/me" aria-label="我的">我</a>
      </header>

      {upd.app && (
        <a class="notice" href={upd.app.url} target="_blank" rel="noopener">
          <span><b>App 有新版本</b><small>点这里下载，装好以后收藏和清单都还在</small></span><Icon.next />
        </a>
      )}
      {upd.content && (
        <button type="button" class="notice" onClick={applyContent}>
          <span><b>内容更新了，现在有 {upd.content.entries} 条</b><small>点这里刷新，换成新的内容</small></span><Icon.next />
        </button>
      )}

      <a class="search-pill" href="#/search?focus=1"><Icon.search /><span>搜 {d.stats.entries} 条建议，如 KWSP、血压</span></a>

      <nav class="lens-chips" aria-label="按换回什么找">
        {d.stats.my > 0 && <a class="chip chip-my" href="#/search?region=my">只看马来西亚篇</a>}
        {Object.entries(LENS).map(([k, v]) => <a class="chip" href={`#/search?lens=${k}`}>{v}</a>)}
        <a class="chip" href="#/search?dispute=1">有争议的</a>
      </nav>

      <section class="feature" style={toneStyle(e.s)} aria-labelledby="feature-t">
        <div class="feature-top">
          <span class="feature-label">{offset ? '再来一条' : '今天这一条'}</span>
          <button type="button" class="icon-btn feature-shuffle" aria-label="换一条" onClick={() => setOffset(o => o + 1)}><Icon.shuffle /></button>
        </div>
        <a href={entryHref(e.s, e.n)} class="feature-body">
          <span class="feature-ref">{secLabel(e.s)}《{sec.title}》第 {e.n} 条</span>
          <h2 id="feature-t">{plain(e.title)}</h2>
          <p><Rich text={e.human} xref={false} /></p>
        </a>
        <div class="feature-foot">
          <Seal grade={e.grade} />
          <RatioTag ratio={e.ratio} />
          <span class="tag on-tone">{LENS[e.lens]}</span>
          <a class="btn dark small" href={entryHref(e.s, e.n)}>读这一条</a>
        </div>
      </section>

      {last && (
        <section class="block">
          <div class="block-head"><h2>接着读</h2></div>
          <a class="resume" href={entryHref(lastNext.s, lastNext.n)}>
            <Cover s={lastSec} size="s" />
            <span class="resume-b">
              <small>{secLabel(lastSec.n)}《{lastSec.title}》</small>
              <b>{plain(lastNext.title)}</b>
              <span class="resume-p"><Progress value={readIn(st, lastList)} max={lastSec.count} /><em>{readIn(st, lastList)} / {lastSec.count}</em></span>
            </span>
            <span class="play"><Icon.play /></span>
          </a>
        </section>
      )}

      {d.mySections.length > 0 && (
        <section class="block">
          <div class="block-head"><h2>马来西亚篇</h2><a href="#/search?region=my">{d.stats.my} 条</a></div>
          <div class="shelf">{d.mySections.map(shelfItem)}</div>
        </section>
      )}

      <section class="block">
        <div class="block-head"><h2>原书</h2><a href="#/toc">全部 {d.origSections.length} 节</a></div>
        <div class="shelf">{shelf.map(shelfItem)}</div>
      </section>

      <section class="block">
        <div class="block-head"><h2>快速找</h2></div>
        <div class="quick">
          {quick.map(([href, t, sub, n]) => <a class="quick-item" href={href} style={toneStyle(n)}><b>{t}</b><small>{sub}</small></a>)}
        </div>
      </section>

      <section class="block">
        <div class="block-head"><h2>我的进度</h2><a href="#/me">清单</a></div>
        <a class="stats" href="#/me">
          <span><b>{totalRead}</b>读过</span>
          <span><b>{Object.keys(st.fav).length}</b>收藏</span>
          <span><b>{count('want') + count('doing')}</b>想做和在做</span>
          <span><b>{count('done')}</b>做到了</span>
        </a>
        <a class="promo" href="#/check">
          <span><b>生活自查</b><small>答几十道是否题，找出最该先做的三件事</small></span>
          <span class="play"><Icon.next /></span>
        </a>
      </section>

      <p class="fineprint">不用全做：这是一份备选单，不是任务清单，挑走一两条就算数。马来西亚篇是为这个 App 另写的，核对到 2026 年 12 月；原书按中国大陆的情况写。两边都可能过时或有错，真去办事、看病、打官司时，以官方机构、医生和律师的说法为准。</p>
    </div>
  );
}
