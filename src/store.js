// 本机存储：收藏、清单状态、读到哪、设置、自查答案。只存在这台设备上，不上传。
import { useEffect, useState } from 'preact/hooks';

const KEY = 'htlb-app-v1';
const DEFAULT = { fav: {}, plan: {}, read: {}, last: null, recent: [], settings: { theme: 'auto', font: 'm', autoUpdate: true }, check: {}, updateChecked: 0 };

let state = DEFAULT;
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (saved) state = { ...DEFAULT, ...saved, settings: { ...DEFAULT.settings, ...saved.settings } };
  // 旧版本没有「读过」记录，用最近读过的补上
  if (!saved?.read) state.read = Object.fromEntries((state.recent || []).map(k => [k, 1]));
} catch { /* 取不到就用默认值 */ }

const subs = new Set();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 存不进也照常能用 */ } };

export const getState = () => state;
export function update(fn) {
  state = fn(state);
  save();
  subs.forEach(f => f(state));
}
export function useStore() {
  const [s, set] = useState(state);
  useEffect(() => { subs.add(set); return () => subs.delete(set); }, []);
  return s;
}

// 清单状态：want 想做 / doing 在做 / done 做到了
export const PLAN = [['want', '想做'], ['doing', '在做'], ['done', '做到了']];
export const PLAN_NAME = Object.fromEntries(PLAN);

export const toggleFav = key => update(s => {
  const fav = { ...s.fav };
  if (fav[key]) delete fav[key]; else fav[key] = Date.now();
  return { ...s, fav };
});
export const setPlan = (key, v) => update(s => {
  const plan = { ...s.plan };
  if (!v || plan[key]?.v === v) delete plan[key]; else plan[key] = { v, t: Date.now() };
  return { ...s, plan };
});
export const markRead = key => update(s => ({
  ...s, last: key, recent: [key, ...s.recent.filter(k => k !== key)].slice(0, 30),
  read: s.read[key] ? s.read : { ...s.read, [key]: Date.now() },
}));
export const readIn = (st, list) => list.filter(e => st.read[e.key]).length;
export const setSetting = (k, v) => update(s => ({ ...s, settings: { ...s.settings, [k]: v } }));
export const setCheck = (k, v) => update(s => {
  const check = { ...s.check };
  if (v === undefined) delete check[k]; else check[k] = v;
  return { ...s, check };
});
export const resetCheck = () => update(s => ({ ...s, check: {} }));

export function exportBackup() {
  const { fav, plan, check, settings } = state;
  return JSON.stringify({ app: 'APP_view_howtolivebetter', v: 1, at: new Date().toISOString(), fav, plan, check, settings }, null, 2);
}
export function importBackup(text) {
  const d = JSON.parse(text);
  if (!d || typeof d !== 'object' || !d.fav || !d.plan) throw new Error('这不是本 App 导出的备份文件');
  update(s => ({ ...s, fav: { ...s.fav, ...d.fav }, plan: { ...s.plan, ...d.plan }, check: { ...s.check, ...(d.check || {}) } }));
}
