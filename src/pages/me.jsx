import { useRef, useState } from 'preact/hooks';
import { go } from '../router.js';
import { useStore, setSetting, exportBackup, importBackup, PLAN } from '../store.js';
import { TopBar, EntryRow, Empty, Icon, toast } from '../ui.jsx';
import { saveFile, isNative, copyText } from '../native.js';
import { Rich } from '../text.jsx';

const TABS = [['fav', '收藏'], ...PLAN, ['recent', '最近读过']];
const APP_REPO = 'https://github.com/Kai706/APP_view_howtolivebetter';
const localDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function Me({ d, route }) {
  const st = useStore();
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
        <h1>高性价比人生指南</h1>
        {d.description.split('\n').map(p => <p><Rich text={p} xref={false} /></p>)}

        <h2>证据分级</h2>
        <ul>
          <li><b>A 级</b>：有具体数字可查，出处是荟萃分析、大型队列或随机分组试验；法律和政策类条目指引到了法条或官方文件原文。全书 {d.stats.A} 条。</li>
          <li><b>B 级</b>：有研究支持，但说不出确切数字，或只有小样本、单项研究。全书 {d.stats.B} 条。</li>
          <li><b>C 级</b>：作者经验或公认做法，没有直接文献。全书 {d.stats.C} 条。</li>
        </ul>
        <p>A 级只说明数字有出处可核，不说明一定是因果。印章实心是 A，空心是 B，虚线是 C。</p>

        <h2>性价比怎么定</h2>
        <p>每条按「换回什么」分成换寿命、换钱、换时间精力、换人身自由四类，不同类之间不比较。好处大、三项成本（花钱、花时间、要毅力）都在最低档的是极高；好处大、成本不高，或好处中等、成本都在最低档的是高；其余是一般。这一档是作者的判断，不是证据，和证据等级互不影响。「一般」不等于不该做。</p>

        <h2>内容版本</h2>
        <p>正文取自上游仓库，最后更新于 {date}（提交 <a href={`${v.source}/commit/${v.commit}`} target="_blank" rel="noopener">{v.commit.slice(0, 7)}</a>）。App 每次重新打包都会拉取最新正文；网页版每天自动更新。{isNative() ? '安卓 App 要下载新版本才能拿到新内容。' : ''}</p>

        <h2>出处和许可</h2>
        <p>书的作者是 <a href="https://github.com/eternity4719" target="_blank" rel="noopener">eternity4719</a>，原文在 <a href={v.source} target="_blank" rel="noopener">github.com/eternity4719/HowToLiveBetter</a>，正文按 <a href="https://creativecommons.org/licenses/by/4.0/deed.zh-hans" target="_blank" rel="noopener">CC BY 4.0</a> 发布。本 App 只改了排版和阅读方式，没有改动正文的字。生活自查的题目和拆段规则取自上游（MIT 许可）。</p>
        <p>这个 App 是读者做的非官方版本，内容可能落后于原仓库，有出入的以原仓库中文原文为准。App 的源码在 <a href={APP_REPO} target="_blank" rel="noopener">{APP_REPO.replace('https://', '')}</a>，按 MIT 许可发布。</p>

        <h2>免责</h2>
        <p>书里的内容可能过时，也可能有错。不少政策各地执行不一样。真去办事、看病、打官司时，以当地部门、医生和律师的说法为准。发现正文写错了，请到原仓库提 issue。</p>
      </article>
    </div>
  );
}
