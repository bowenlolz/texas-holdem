// 第一次開啟時把全部檔案存進裝置，之後不連網也能玩；有新版時在背景換好，下次開啟生效
const CACHE = 'holdem-1275ce8c1a', FILES = ["./", "index.html", "engine.js", "pro.js", "bigtwo.js", "mahjong.js", "games.js", "manifest.webmanifest", "icon-180.png", "icon-512.png"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('holdem-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }) || fetch(e.request)));
});
