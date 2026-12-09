import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import './styles.css';
import { loadData } from './data.js';
import { useRoute } from './router.js';
import { useStore } from './store.js';
import { TabBar, PeekSheet, Toast, TopBar, Empty, UpdateDialog } from './ui.jsx';
import { Today } from './pages/today.jsx';
import { Toc, Section, Doc, Glossary } from './pages/toc.jsx';
import { Entry } from './pages/entry.jsx';
import { Search } from './pages/search.jsx';
import { Check } from './pages/check.jsx';
import { Me, About } from './pages/me.jsx';
import { isNative } from './native.js';
import { checkForUpdates } from './update.js';
import { SystemBars, SystemBarsStyle } from '@capacitor/core';

function useTheme() {
  const { settings } = useStore();
  useEffect(() => {
    const root = document.documentElement;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = settings.theme === 'dark' || (settings.theme === 'auto' && mq.matches);
      root.dataset.theme = dark ? 'dark' : 'light';
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#111218' : '#f4f4f1');
      // 安卓状态栏的字跟着 App 的深浅色走：深色页面配浅色字
      if (isNative()) SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {});
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [settings.theme]);
  useEffect(() => { document.documentElement.dataset.font = settings.font; }, [settings.font]);
}

// 开场动画写在 index.html 里。正文载入好、动画也放完了才收起；点一下可以提前跳过
const splash = document.getElementById('splash');
const SPLASH_MS = 1900;
let splashReady = false;
function hideSplash() {
  if (!splash || splash.dataset.done) return;
  splash.dataset.done = '1';
  splash.classList.add('out');
  setTimeout(() => splash.remove(), 900);
}
function splashWhenReady() {
  splashReady = true;
  setTimeout(hideSplash, Math.max(0, SPLASH_MS - performance.now()));
}
splash?.addEventListener('click', () => { if (splashReady) hideSplash(); });

function Page({ d, route }) {
  const [a, b, c] = route.path;
  switch (a) {
    case undefined: return <Today d={d} />;
    case 'toc': return <Toc d={d} />;
    case 's': return <Section d={d} n={b} />;
    case 'e': return <Entry d={d} s={b} n={c} />;
    case 'search': return <Search d={d} route={route} />;
    case 'check': return <Check d={d} route={route} />;
    case 'me': return <Me d={d} route={route} />;
    case 'about': return <About d={d} />;
    case 'doc': return <Doc d={d} slug={b} />;
    case 'glossary': return <Glossary d={d} />;
    default: return <div class="page"><TopBar title="找不到这个页面" backTo="/" /><Empty title="这个页面不存在"><a class="btn primary" href="#/">回到今天</a></Empty></div>;
  }
}

function App() {
  useTheme();
  const route = useRoute();
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const tryLoad = () => { setErr(null); loadData().then(d => { setD(d); setTimeout(() => checkForUpdates(d), SPLASH_MS + 400); }, setErr).finally(splashWhenReady); };
  useEffect(tryLoad, []);
  // 换页回到顶部（条目页自己处理）
  useEffect(() => { if (route.path[0] !== 'e') scrollTo(0, 0); }, [route.path.join('/')]);

  if (err) return <main class="app"><div class="page"><Empty title="正文没有载入成功">
    <p>{navigator.onLine ? `出错原因：${err.message}` : '设备没有联网。第一次打开要联网载入一次，之后断网也能看。'}</p>
    <button type="button" class="btn primary" onClick={tryLoad}>再试一次</button>
  </Empty></div></main>;
  if (!d) return <main class="app"><div class="loading" role="status"><span class="seal seal-A seal-l">A</span><p>正在载入</p></div></main>;

  return <>
    <main class="app" key={route.path[0] || 'home'}><Page d={d} route={route} /></main>
    <TabBar route={route} />
    <UpdateDialog />
      <PeekSheet />
    <Toast />
  </>;
}

render(<App />, document.getElementById('root'));

// 网页版注册离线缓存；安卓 App 里资源本来就在本机，不需要
if ('serviceWorker' in navigator && !isNative() && import.meta.env.PROD) {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
