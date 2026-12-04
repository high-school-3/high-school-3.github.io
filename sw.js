/* Service worker: كاش للملفات الثابتة عشان الزيارات التانية تفتح فورًا حتى لو النت بطيء.
   مبيلمسش أي طلب لسيرفر البيانات (Supabase) ولا أي دومين تاني. */
const V = 'hs3-sw-v1';
self.addEventListener('install', (e) => { self.skipWaiting(); });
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
    // الصفحة: الشبكة أولًا بمهلة 4 ثواني، وبعدها آخر نسخة محفوظة
    e.respondWith((async () => {
      const cache = await caches.open(V);
      try {
        const r = await Promise.race([fetch(req), timeout(4000)]);
        if (r && r.ok) cache.put(req, r.clone());
        return r;
      } catch (err) {
        const hit = await cache.match(req, { ignoreSearch: true });
        if (hit) return hit;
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
    const net = fetch(req).then((r) => { if (r && r.ok) cache.put(req, r.clone()); return r; });
    if (hit) { net.catch(() => {}); return hit; }             // غير مرقّم: من الكاش وبيتحدّث في الخلفية
    return net;
  })());
});
