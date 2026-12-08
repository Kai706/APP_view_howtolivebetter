import { useState } from 'preact/hooks';
import { dailyPick, plain, LENS } from '../data.js';
import { entryHref } from '../router.js';
import { useStore } from '../store.js';
import { Seal, Ledger, RatioTag, EntryRow, Icon } from '../ui.jsx';
import { Rich } from '../text.jsx';

const WEEK = '日一二三四五六';

export function Today({ d }) {
  const st = useStore();
  const [offset, setOffset] = useState(0);
  const e = dailyPick(d, offset);
  const now = new Date();
  const last = st.last && d.items.get(st.last);
  const plans = Object.values(st.plan);
  const count = v => plans.filter(p => p.v === v).length;
  const countBy = (f) => d.entries.filter(f).length;

  const ways = [
    ['#/search?ratio=极高', '不花钱、不费劲，好处又大', `性价比极高的 ${d.stats.top} 条`],
    ['#/search?grade=A', '只看证据最硬的', `A 级证据 ${d.stats.A} 条`],
    ['#/search?will=否&ratio=极高,高', '做一次就完，不用坚持', `${countBy(x => x.will === '否' && x.ratio !== '一般')} 条`],
    ['#/s/13', '出事了，先做什么', '第 13 节 紧急情况'],
    ['#/s/7', '没钱的时候怎么活', '第 7 节 救助和补贴'],
    ['#/search?lens=自由', '哪些事会让人摊上官司', `${countBy(x => x.lens === '自由')} 条`],
  ];

  return (
    <div class="page today">
      <header class="masthead">
        <h1>高性价比人生指南</h1>
        <p>{d.stats.entries} 条建议，每条都算过账：花掉什么，换回什么，证据有多硬。</p>
      </header>

      <section class="daily" aria-labelledby="daily-h">
        <div class="daily-date" id="daily-h">
          <span class="day">{now.getDate()}</span>
          <span class="mon">{now.getMonth() + 1} 月<br />星期{WEEK[now.getDay()]}</span>
          <span class="daily-label">{offset ? '再看一条' : '今天这一条'}</span>
        </div>
        <a class="daily-card" href={entryHref(e.s, e.n)}>
          <div class="daily-ref">第 {e.s} 节《{d.secs.get(e.s).title}》第 {e.n} 条</div>
          <h2 class="daily-title">{plain(e.title)}</h2>
          <div class="daily-tags"><Seal grade={e.grade} /><RatioTag ratio={e.ratio} /><span class="tag">{LENS[e.lens]}</span></div>
          <p class="daily-human"><Rich text={e.human} xref={false} /></p>
          <Ledger e={e} />
        </a>
        <div class="daily-actions">
          <a class="btn primary" href={entryHref(e.s, e.n)}>读这一条的证据</a>
          <button type="button" class="btn" onClick={() => setOffset(o => o + 1)}>换一条</button>
        </div>
      </section>

      {last && (
        <section class="block">
          <h2 class="block-h">接着读</h2>
          <EntryRow e={last} showSec />
        </section>
      )}

      <section class="block">
        <h2 class="block-h">按需要找</h2>
        <div class="ways">
          {ways.map(([href, t, s]) => <a class="way" href={href}><span><b>{t}</b><small>{s}</small></span><Icon.next /></a>)}
        </div>
      </section>

      <section class="block">
        <h2 class="block-h">我的清单</h2>
        <a class="plan-sum" href="#/me">
          <span><b>{Object.keys(st.fav).length}</b>收藏</span>
          <span><b>{count('want')}</b>想做</span>
          <span><b>{count('doing')}</b>在做</span>
          <span><b>{count('done')}</b>做到了</span>
        </a>
        <a class="way check-promo" href="#/check">
          <span><b>生活自查</b><small>回答几十道是否题，看看书里哪些事你还没做到，先做哪几件</small></span><Icon.next />
        </a>
      </section>

      <p class="fineprint">不用全做：这是一份备选单，不是任务清单，挑走一两条就算数。书里的内容可能过时或有错，各地政策执行不一样。真去办事、看病、打官司时，以当地部门、医生和律师的说法为准。</p>
    </div>
  );
}
