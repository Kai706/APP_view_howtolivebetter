// 点「见第 8 节第 17 条」时，在底部弹出被指的那条，不用跳走
import { useEffect, useState } from 'preact/hooks';

let current = null;
const subs = new Set();
export const openPeek = (label, keys) => { current = { label, keys }; subs.forEach(f => f(current)); };
export const closePeek = () => { current = null; subs.forEach(f => f(current)); };
export function usePeek() {
  const [p, set] = useState(current);
  useEffect(() => { subs.add(set); return () => subs.delete(set); }, []);
  return p;
}
addEventListener('hashchange', () => { if (current) closePeek(); });
