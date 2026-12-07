/* Service worker: بيحفظ ملفات المنصة على الموبايل أول زيارة، فالزيارات اللي بعدها بتفتح فورًا
   حتى لو النت بطيء أو قاطع. مبيلمسش أي طلب لسيرفر البيانات (Supabase) ولا أي دومين تاني. */
const V = 'hs3-sw-v10';
const CORE = [
  './', 'index.html', 'admin.html', 'favicon.svg',
  'fonts.css?v=20261205q',
  'assets/css/app.min.css?v=20261205q',
  'assets/js/config.js?v=20261205q',
  'assets/js/store.js?v=20261205r',
  'assets/js/admin.js?v=20261205v',
  'assets/js/handlers.js?v=20261205v',
  'assets/js/boot-theme.js?v=20261205v',
  'assets/js/boot-ver.js?v=20261205v',
  'assets/js/boot-diag.js?v=20261205v',
  'assets/js/boot-sw.js?v=20261205v',
  'assets/js/bundle-a.js?v=20261205q',
  'assets/js/bundle-b.js?v=20261205u',
  'assets/js/bundle-c.js?v=20261205s',
  'assets/js/extras.js?v=20261205q',
  'assets/js/wird.js?v=20261205q',
  'assets/fonts/8-Cairo-400.woff2',
  'assets/fonts/10-Cairo-700.woff2'
];
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await Promise.all(CORE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== V).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('t')), ms)); }
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;           // Supabase وغيره: مفيش تدخل
  if (url.pathname.endsWith('/sw.js')) return;
  const isDoc = req.mode === 'navigate' || /\/(index|admin)?\.?html?$/.test(url.pathname) || url.pathname === '/';
  if (isDoc) {
    // الصفحة: الشبكة أولًا بمهلة قصيرة، وبعدها آخر نسخة محفوظة على الجهاز
    e.respondWith((async () => {
      const cache = await caches.open(V);
      try {
        const r = await Promise.race([fetch(req), timeout(2500)]);
        if (r && r.ok) { try { cache.put(req, r.clone()); } catch (err) {} }
        return r;
      } catch (err) {
        const hit = await cache.match(req, { ignoreSearch: true });
        if (hit) return hit;
        const hit2 = await cache.match('./', { ignoreSearch: true });
        if (hit2) return hit2;
        return fetch(req);
      }
    })());
    return;
  }
  const versioned = url.searchParams.has('v') || /\/assets\/(fonts|vendor|img)\//.test(url.pathname) || /\.woff2$/.test(url.pathname);
  e.respondWith((async () => {
    const cache = await caches.open(V);
    const hit = await cache.match(req);
    if (versioned && hit) return hit;                         // نسخة بنفس رقم الإصدار: من الكاش على طول
    const net = fetch(req).then((r) => { if (r && r.ok) { try { cache.put(req, r.clone()); } catch (err) {} } return r; });
    if (hit) { net.catch(() => {}); return hit; }             // غير مرقّم: من الكاش وبيتحدّث في الخلفية
    return net;
  })());
});
