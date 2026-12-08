// 极简的 hash 路由：#/e/1/5?x=1 → { path: ['e','1','5'], query: URLSearchParams }
import { useEffect, useState } from 'preact/hooks';

export function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [p, q = ''] = raw.split('?');
  return { path: p.split('/').filter(Boolean).map(decodeURIComponent), query: new URLSearchParams(q), raw };
}

export function useRoute() {
  const [r, set] = useState(parseHash);
  useEffect(() => {
    const on = () => set(parseHash());
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return r;
}

export const go = (to, replace = false) => {
  const h = to.startsWith('#') ? to : '#' + to;
  if (replace) history.replaceState(null, '', h), dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = h;
};

export const back = fallback => {
  if (history.length > 1 && sessionStorage.getItem('htlb-nav')) history.back();
  else go(fallback || '/');
};
// 记一下本次打开 App 后是否在 App 内跳转过，决定「返回」是回上一页还是回首页
addEventListener('hashchange', () => { try { sessionStorage.setItem('htlb-nav', '1'); } catch { /* 无所谓 */ } });

export const entryHref = (s, n) => `#/e/${s}/${n}`;
export const secHref = s => `#/s/${s}`;
