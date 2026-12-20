// アプリの画面ファイルを端末に保存して、オフラインでも開けるようにする（データはスマホ内に保存＋API）
const CACHE = 'td-v14';
const FILES = ['./', 'index.html', 'sortable.min.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'favicon-32.png', 'favicon-64.png', 'app-192.png', 'app-512.png'];
// ブラウザの一時保存を飛ばして、必ずサーバーの最新版を保存する
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f =>
    fetch(f, {cache: 'reload'}).then(r => { if (r.ok) return c.put(f, r); })))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== 'td-keep').map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const page = e.request.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname);
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, {ignoreSearch: true});
    if (page) {
      // 画面本体は「まず最新版を取りに行く」。電波が無い・3秒で返ってこない時はスマホに保存した版をすぐ出す
      const net = fetch(url.href, {cache: 'no-cache', credentials: 'same-origin'})
        .then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
      e.waitUntil(net.catch(() => {}));
      if (!hit) return net.catch(() => Response.error());
      return Promise.race([net.catch(() => hit), new Promise(ok => setTimeout(() => ok(hit), 3000))]);
    }
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
