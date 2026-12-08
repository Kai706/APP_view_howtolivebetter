import { useRef, useState } from 'preact/hooks';
import { go } from '../router.js';
import { useStore, setSetting, exportBackup, importBackup, PLAN } from '../store.js';
import { TopBar, EntryRow, Empty, Icon, toast } from '../ui.jsx';
import { saveFile, isNative, copyText } from '../native.js';
import { Rich } from '../text.jsx';
import { useUpdate, checkForUpdates, applyContent, fmtDate } from '../update.js';

const TABS = [['fav', '收藏'], ...PLAN, ['recent', '最近读过']];
const APP_REPO = 'https://github.com/Kai706/APP_view_howtolivebetter';
const localDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function Me({ d, route }) {
  const st = useStore();
  const upd = useUpdate();
  const tab = route.query.get('t') || 'fav';
  const fileIn = useRef(null);
  const [panel, setPanel] = useState(null); // null | 'out' | 'in'
  const [pasted, setPasted] = useState('');
  // 嵌在别的页面里（比如 Claude 的 artifact）时浏览器不许下载文件，只能复制
  const framed = (() => { try { return window.self !== window.top; } catch { return true; } })();

  let keys;
  if (tab === 'fav') keys = Object.entries(st.fav).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  else if (tab === 'recent') keys = st.recent;
  else keys = Object.entries(st.plan).filter(([, p]) => p.v === tab).sort((a, b) => b[1].t - a[1].t).map(x => x[0]);
  const items = keys.map(k => d.items.get(k)).filter(Boolean);
  const countOf = t => t === 'fav' ? Object.keys(st.fav).length : t === 'recent' ? st.recent.length : Object.values(st.plan).filter(p => p.v === t).length;

  const onImport = async ev => {
    const file = ev.currentTarget.files?.[0];
    if (!file) return;
    try { importBackup(await file.text()); setPanel(null); toast('已导入备份'); } catch (err) { toast(err.message || '导入没成功'); }
    ev.currentTarget.value = '';
  };

  return (
    <div class="page me">
      <header class="page-title row-title-bar">
        <h1>我的</h1>
        <a class="icon-btn" href="#/about" aria-label="关于这个 App"><Icon.info /></a>
      </header>
      <div class="profile">
        <span class="avatar big">我</span>
        <div class="profile-stats">
          <span><b>{Object.keys(st.read).filter(k => d.items.has(k)).length}</b>读过</span>
          <span><b>{Object.keys(st.fav).length}</b>收藏</span>
          <span><b>{countOf('done')}</b>做到了</span>
        </div>
      </div>
      <p class="hint">收藏、清单和读过的记录只存在这台设备上。</p>
      <div class="tabs" role="tablist">
        {TABS.map(([k, name]) => <button type="button" role="tab" aria-selected={tab === k} class={tab === k ? 'on' : ''} onClick={() => go(`/me?t=${k}`, true)}>{name}<small>{countOf(k)}</small></button>)}
      </div>
      {items.length
        ? <div class="list">{items.map(e => <EntryRow e={e} showSec />)}</div>
        : <Empty title={{ fav: '还没有收藏', want: '「想做」清单是空的', doing: '「在做」清单是空的', done: '还没有标记「做到了」的', recent: '还没读过任何一条' }[tab]}>
            <p>打开任意一条，点「收藏」或「想做」「在做」「做到了」，它就会出现在这里。</p>
            <a class="btn primary" href="#/search?ratio=极高">从性价比极高的条目挑起</a>
          </Empty>}

      <section class="block settings">
        <h2 class="block-h">阅读设置</h2>
        <div class="q">
          <span class="q-t">配色</span>
          <div class="seg">{[['auto', '跟随系统'], ['light', '浅色'], ['dark', '深色']].map(([v, n]) => <button type="button" class={st.settings.theme === v ? 'on' : ''} aria-pressed={st.settings.theme === v} onClick={() => setSetting('theme', v)}>{n}</button>)}</div>
        </div>
        <div class="q">
          <span class="q-t">字号</span>
          <div class="seg">{[['m', '标准'], ['l', '大'], ['xl', '特大']].map(([v, n]) => <button type="button" class={st.settings.font === v ? 'on' : ''} aria-pressed={st.settings.font === v} onClick={() => setSetting('font', v)}>{n}</button>)}</div>
        </div>
      </section>

      <section class="block settings">
        <h2 class="block-h">更新</h2>
        <div class="q">
          <span class="q-t">自动更新内容</span>
          <div class="seg">{[[true, '开'], [false, '关']].map(([v, n]) => <button type="button" class={(st.settings.autoUpdate !== false) === v ? 'on' : ''} aria-pressed={(st.settings.autoUpdate !== false) === v} onClick={() => setSetting('autoUpdate', v)}>{n}</button>)}</div>
        </div>
        <p class="hint">现在的内容是 {fmtDate(d.version.built)} 的版本，共 {d.stats.entries} 条。打开自动更新后，App 联网时会自己取新的内容，不用重装。{isNative() ? '界面和功能有改动时，会提示你下载新的安装包。' : ''}</p>
        <div class="btn-row">
          <button type="button" class="btn" disabled={upd.checking} onClick={async () => { const r = await checkForUpdates(d, true); toast(r.error || (r.content || r.app ? '找到更新了' : '已经是最新的')); }}>{upd.checking ? '正在检查' : '现在检查'}</button>
          {upd.content && <button type="button" class="btn primary" onClick={applyContent}>刷新，用新内容</button>}
          {upd.app && <a class="btn primary" href={upd.app.url} target="_blank" rel="noopener">下载新版 App</a>}
        </div>
      </section>

      <section class="block settings">
        <h2 class="block-h">备份</h2>
        <p class="hint">换手机或清理数据之前，先导出一份。导入时会和现有的收藏、清单合并。</p>
        <div class="btn-row">
          <button type="button" class={`btn ${panel === 'out' ? 'on' : ''}`} onClick={() => setPanel(panel === 'out' ? null : 'out')}>导出备份</button>
          <button type="button" class={`btn ${panel === 'in' ? 'on' : ''}`} onClick={() => setPanel(panel === 'in' ? null : 'in')}>导入备份</button>
        </div>
        {panel === 'out' && (
          <div class="backup">
            <textarea readonly rows="6" value={exportBackup()} aria-label="备份内容" onFocus={ev => ev.currentTarget.select()} />
            <div class="btn-row">
              <button type="button" class="btn primary" onClick={async () => toast(await copyText(exportBackup()) ? '已复制，粘贴到备忘录或发给自己保存' : '复制没成功，请长按文本框全选复制')}>复制备份内容</button>
              {!framed && <button type="button" class="btn" onClick={() => saveFile(`人生指南备份-${localDate()}.json`, exportBackup())}>{isNative() ? '分享或保存' : '下载成文件'}</button>}
            </div>
          </div>
        )}
        {panel === 'in' && (
          <div class="backup">
            <textarea rows="6" placeholder="把之前复制的备份内容粘贴到这里" value={pasted} onInput={ev => setPasted(ev.currentTarget.value)} aria-label="粘贴备份内容" />
            <div class="btn-row">
              <button type="button" class="btn primary" disabled={!pasted.trim()} onClick={() => { try { importBackup(pasted); setPasted(''); setPanel(null); toast('已导入备份'); } catch (err) { toast(err.message || '导入没成功'); } }}>导入粘贴的内容</button>
              <button type="button" class="btn" onClick={() => fileIn.current?.click()}>选择备份文件</button>
              <input ref={fileIn} type="file" accept="application/json,.json,text/plain" hidden onChange={onImport} />
            </div>
          </div>
        )}
      </section>

      <section class="block">
        <a class="way" href="#/about"><span><b>关于这个 App</b><small>内容出处、版本、许可和免责说明</small></span><Icon.next /></a>
      </section>
    </div>
  );
}

export function About({ d }) {
  const v = d.version;
  const date = v.commitDate ? new Date(v.commitDate).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' }) : '未知';
  return (
    <div class="page about">
      <TopBar title="关于" backTo="/me" />
      <article class="doc">
        <h1>人生指南 - 马来西亚版本</h1>
        <p>这个 App 里有两部分内容。一部分是《高性价比人生指南》原书，{d.stats.orig} 条，按中国大陆的情况写的。另一部分是马来西亚篇，{d.stats.my} 条，按马来西亚的法律、机构和价钱另写的，写给马来西亚公民。</p>

        <h2>马来西亚篇是怎么来的</h2>
        <p>马来西亚篇不是原书作者写的。它是这个 App 的主人请 AI 助手 Claude 整理的，写法照原书的格式：每条写明花掉什么、换回什么、证据等级和来源。内容分 {d.mySections.length} 节，从公积金、报税、看病、打工的权利，到买车买房、结婚离婚、遇到警察时的权利、日常开销和能领的各种援助。</p>
        <p>数字核对到 2026 年 12 月，主要来自公积金局、内陆税收局、卫生部、社险机构这些官方机构的公布，和 Bernama、The Star、Malay Mail 等媒体对官方数字的报道。来源里带网址的可以点开核对；只写了法律或机构名称、没有网址的，是整理时没有找到可以直接引用的页面，请到官方网站查原文。</p>
        <p>援助金额、税务减免、最低工资这些每年跟着预算案变。沙巴和砂拉越的劳工法、土地法和半岛不一样，马来西亚篇主要按半岛的规定写。这部分没有经过律师、医生或会计师审阅。</p>

        <h2>原书里讲中国制度的条目</h2>
        <p>原书有 {d.stats.cn} 条的标题或正文讲到中国的法律、机构、热线、医保社保这些制度。打开这些条目时，上面会有提示，其中 {d.stats.mapped} 条指到了马来西亚篇里对应的条目，其余的指到相近的一节。这个标记是按关键词自动判断的，会有漏掉和误标的。原书里的金额都是人民币。</p>
        <p>原书里运动、饮食、睡眠、急救手法这些内容在哪里都适用，没有改动。</p>

        <h2>原书简介</h2>
        {d.description.split('\n').map(p => <p><Rich text={p} xref={false} /></p>)}

        <h2>证据分级</h2>
        <ul>
          <li><b>A 级</b>：有具体数字可查，出处是荟萃分析、大型队列或随机分组试验；法律和政策类条目指引到了法条或官方文件原文。两部分合计 {d.stats.A} 条。</li>
          <li><b>B 级</b>：有研究支持，但说不出确切数字，或只有小样本、单项研究。合计 {d.stats.B} 条。</li>
          <li><b>C 级</b>：作者经验或公认做法，没有直接文献。合计 {d.stats.C} 条。</li>
        </ul>
        <p>A 级只说明数字有出处可核，不说明一定是因果。印章实心是 A，空心是 B，虚线是 C。</p>

        <h2>性价比怎么定</h2>
        <p>每条按「换回什么」分成换寿命、换钱、换时间精力、换人身自由四类，不同类之间不比较。好处大、三项成本（花钱、花时间、要毅力）都在最低档的是极高；好处大、成本不高，或好处中等、成本都在最低档的是高；其余是一般。这一档是作者的判断，不是证据，和证据等级互不影响。「一般」不等于不该做。</p>

        <h2>内容版本</h2>
        <p>原书正文取自上游仓库，最后更新于 {date}（提交 <a href={`${v.source}/commit/${v.commit}`} target="_blank" rel="noopener">{v.commit.slice(0, 7)}</a>）。每次重新打包 App 都会拉取原书最新的正文。马来西亚篇放在这个 App 自己的仓库里。仓库里的内容一更新，App 联网时会自动取回来（可以在「我的」里关掉）。{isNative() ? '安卓 App 要下载新版本才能拿到新内容。' : ''}</p>

        <h2>出处和许可</h2>
        <p>原书的作者是 <a href="https://github.com/eternity4719" target="_blank" rel="noopener">eternity4719</a>，原文在 <a href={v.source} target="_blank" rel="noopener">github.com/eternity4719/HowToLiveBetter</a>，正文按 <a href="https://creativecommons.org/licenses/by/4.0/deed.zh-hans" target="_blank" rel="noopener">CC BY 4.0</a> 发布。这个 App 没有改动原书正文的字，只在讲中国制度的条目上加了提示。生活自查的题目和拆段规则取自上游（MIT 许可）。</p>
        <p>这个 App 是读者做的非官方版本，和原书作者无关。原书内容可能落后于原仓库，有出入的以原仓库中文原文为准。App 的源码在 <a href={APP_REPO} target="_blank" rel="noopener">{APP_REPO.replace('https://', '')}</a>，按 MIT 许可发布。</p>

        <h2>免责</h2>
        <p>两部分内容都可能过时，也可能有错。真去办事、看病、打官司时，以官方机构、医生和律师的说法为准。原书正文写错了，请到原仓库提 issue；马来西亚篇写错了，改这个 App 仓库里 content/my 下面的文件。</p>
      </article>
    </div>
  );
}
