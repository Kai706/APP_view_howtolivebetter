// 更新。每次打开 App 联网看一下，有新的就弹出来问要不要更新。两件事分开：
// 1. 内容：GitHub 仓库里的 book.json 比本机的新。点「更新」才下载，存进本机（IndexedDB），然后刷新。不用重装 App。
// 2. App 本身（界面、功能）：安卓 App 里去看 GitHub Releases 有没有比自己新的 APK。点「下载」才打开下载链接。
// 没网、被拦截时静悄悄跳过，照常用本机的内容。
import { useEffect, useState } from 'preact/hooks';
import { getState } from './store.js';
import { Capacitor } from '@capacitor/core';

const isNative = () => Capacitor.isNativePlatform();

const REPO = 'Kai706/APP_view_howtolivebetter';
const RAW = `https://raw.githubusercontent.com/${REPO}/main/public/data/`;
const RELEASE_API = `https://api.github.com/repos/${REPO}/releases/latest`;
const APP_SLACK = 45 * 60e3;          // 打包到发布之间有十来分钟，留出余量免得自己提示自己
const BUILD_TIME = Date.parse(typeof __BUILD_TIME__ === 'string' ? __BUILD_TIME__ : '') || 0;

// ---------- 本机存放下载回来的内容 ----------
const DB = 'htlb-data', STORE = 'kv';
function idb(mode, fn) {
  return new Promise((resolve, reject) => {
    let open;
    try { open = indexedDB.open(DB, 1); } catch (err) { reject(err); return; }
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => { open.result.close(); resolve(req?.result); };
      tx.onerror = tx.onabort = () => { open.result.close(); reject(tx.error); };
    };
  });
}
export const loadCachedBook = () => idb('readonly', s => s.get('book')).catch(() => null);
const saveBook = book => idb('readwrite', s => s.put(book, 'book'));
export const clearCachedBook = () => idb('readwrite', s => s.delete('book')).catch(() => {});

export const builtOf = d => Date.parse(d?.version?.built || '') || 0;

// ---------- 状态 ----------
// content: null | { built, entries }（仓库里有新内容，还没下载）；app: null | { url, page, date }
// ask：要不要把询问的对话框弹出来；busy：正在下载内容
let state = { checking: false, content: null, app: null, ask: false, busy: false, error: '', dlError: '' };
const subs = new Set();
const set = patch => { state = { ...state, ...patch }; subs.forEach(f => f(state)); };
export function useUpdate() {
  const [s, setS] = useState(state);
  useEffect(() => { subs.add(setS); return () => subs.delete(setS); }, []);
  return s;
}

const getJSON = async (url, ms = 20000) => {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { cache: 'no-store', signal: ctl.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally { clearTimeout(t); }
};

// 只取几百字节的版本文件来比，不下载正文
async function checkContent(current) {
  const v = await getJSON(RAW + 'version.json');
  if (builtOf({ version: v }) <= builtOf(current) + 60e3) return null;
  return { built: v.built, entries: v.entries };
}

// 用户点了「更新」才下载整份正文，存好以后刷新
export async function downloadContent() {
  if (state.busy) return;
  set({ busy: true, dlError: '' });
  try {
    const book = await getJSON(RAW + 'book.json', 90000);
    if (!Array.isArray(book.entries) || !book.entries.length) throw new Error('内容不完整');
    await saveBook(book);
    location.reload();
  } catch (err) {
    set({ busy: false, dlError: '没下载成功，检查一下网络再试' });
  }
}

async function checkApp() {
  if (!isNative() || !BUILD_TIME) return null;
  const rel = await getJSON(RELEASE_API);
  const apk = (rel.assets || []).find(a => /\.apk$/i.test(a.name));
  const at = Date.parse(apk?.updated_at || rel.published_at || '');
  if (!apk || !at || at <= BUILD_TIME + APP_SLACK) return null;
  return { url: apk.browser_download_url, page: rel.html_url, date: new Date(at).toISOString() };
}

// force：用户手动点「现在检查」。平时每次打开 App 检查一次
export async function checkForUpdates(current, force = false) {
  if (state.checking) return state;
  if (!force && getState().settings.autoUpdate === false) return state;
  if (!navigator.onLine) { if (force) set({ error: '设备没有联网' }); return state; }
  set({ checking: true, error: '' });
  const [content, app] = await Promise.allSettled([checkContent(current), checkApp()]);
  const failed = content.status === 'rejected' && (app.status === 'rejected' || !isNative());
  const c = content.status === 'fulfilled' ? content.value : null;
  const a = app.status === 'fulfilled' ? app.value : null;
  set({ checking: false, content: c, app: a, ask: !!(c || a), dlError: '', error: failed && force ? '没连上更新服务器，过一会儿再试' : '' });
  return state;
}
export const dismissAsk = () => set({ ask: false, dlError: '' });
export const askAgain = () => set({ ask: true });

export const fmtDate = iso => {
  const d = new Date(iso);
  return isNaN(d) ? '未知' : `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
