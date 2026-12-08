// 离线缓存：第一次打开时把页面和全书正文存下来，之后断网也能看。
// 页面和正文先走网络（拿到最新的），网络不通再用缓存；带哈希的静态资源直接用缓存。
const CACHE = 'htlb-v2';
const CORE = ['./', './index.html', './manifest.webmanifest', './data/book.json', './icons/icon-192.png', './icons/icon.svg'];

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', ev => {
  ev.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const withTimeout = (p, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('timeout')), ms); p.then(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); no(e); }); });

async function networkFirst(req, key, ms) {
  const cache = await caches.open(CACHE);
  try {
    const res = await withTimeout(fetch(req, { cache: 'no-cache' }), ms);
    if (res.ok) cache.put(key || req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(key || req, { ignoreSearch: true });
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') { ev.respondWith(networkFirst(req, './index.html', 4000)); return; }
  if (url.pathname.endsWith('/data/book.json')) { ev.respondWith(networkFirst(req, './data/book.json', 6000)); return; }
  ev.respondWith(cacheFirst(req));
});
