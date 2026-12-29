// 앱 껍데기 캐시. 네트워크 우선이라 저장소에 올린 수정(데이터 포함)이 바로 반영되고, 끊겼을 때만 캐시를 씀.
// 주소 뒤 ?숫자(캐시 무시용)는 떼고 한 칸에 저장
const CACHE = 'poe2note-v114';
const SHELL = ['./', 'index.html', 'tr.js', 'data.json', 'dict.json', 'tree.json', 'gem_tiers.json', 'manifest.webmanifest', 'icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const key = u.origin + u.pathname;
  e.respondWith(fetch(e.request, { cache: 'no-store' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(key, c)); } return r; })
    .catch(() => caches.match(key).then(r => r || caches.match('index.html'))));
});
