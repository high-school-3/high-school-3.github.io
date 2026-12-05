/* High School 3 — الورد اليومي: نص جزء في اليوم، عدّاد صفحات، سلسلة أيام، وتنبيه يومي مش بيمنع حاجة. */
(function () {
  'use strict';
  var TARGET = 10;               // نص جزء = 10 صفحات
  var K = 'hs3:wird:';
  var AR = function (n) { return Number(n).toLocaleString('ar-EG'); };
  var iso = function (d) { var x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  var today = function () { return iso(new Date()); };
  var addD = function (s, n) { var p = s.split('-').map(Number); var d = new Date(p[0], p[1] - 1, p[2]); d.setDate(d.getDate() + n); return iso(d); };
  var icon = function (n) { return '<i data-lucide="' + n + '" style="width:14px;height:14px;vertical-align:-2px"></i>'; };

  var S = { pages: 0, target: TARGET, done: false, streak: 0, loaded: false, rows: [] };

  function cloud() { return !!(window.Store && window.Store.user && window.Store.tbl); }
  function uid() { return window.Store && window.Store.user ? window.Store.user.id : null; }

  function localKey() { return K + 'day'; }
  function readLocal() {
    try { var j = JSON.parse(localStorage.getItem(localKey()) || 'null'); if (j && j.day === today()) return j; } catch (e) {}
    return { day: today(), pages: 0, done: false };
  }
  function writeLocal(o) { try { localStorage.setItem(localKey(), JSON.stringify(o)); } catch (e) {} }

  function streakFrom(rows) {
    // rows: [{day:'YYYY-MM-DD', done:bool}]
    var map = {}; (rows || []).forEach(function (r) { if (r.done) map[r.day] = 1; });
    var d = today(), n = 0;
    if (!map[d]) d = addD(d, -1);
    while (map[d]) { n++; d = addD(d, -1); }
    return n;
  }

  async function load() {
    var t = today();
    if (cloud()) {
      try {
        var r = await window.Store.tbl('wird_log').select('day,pages,target,done')
          .eq('user_id', uid()).order('day', { ascending: false }).limit(90);
        if (!r.error) {
          S.rows = r.data || [];
          var row = S.rows.filter(function (x) { return x.day === t; })[0];
          S.pages = row ? Number(row.pages) || 0 : 0;
          S.target = row ? Number(row.target) || TARGET : TARGET;
          S.done = row ? !!row.done : false;
          S.streak = streakFrom(S.rows);
          S.loaded = true;
          writeLocal({ day: t, pages: S.pages, done: S.done });
          return S;
        }
      } catch (e) {}
    }
    var l = readLocal();
    S.pages = l.pages || 0; S.done = !!l.done; S.target = TARGET; S.loaded = true;
    S.streak = streakFrom([{ day: l.day, done: !!l.done }]);
    return S;
  }

  async function save() {
    writeLocal({ day: today(), pages: S.pages, done: S.done });
    if (!cloud()) return;
    try {
      await window.Store.tbl('wird_log').upsert({
        user_id: uid(), day: today(), pages: S.pages, target: S.target,
        done: S.done, updated_at: new Date().toISOString()
      }, { onConflict: 'user_id,day' });
      var l = await window.Store.tbl('wird_log').select('day,pages,target,done')
        .eq('user_id', uid()).order('day', { ascending: false }).limit(90);
      if (!l.error) { S.rows = l.data || []; S.streak = streakFrom(S.rows); }
    } catch (e) {}
  }

  /* ---------- الواجهة ---------- */
  var CSS = '#wirdBar{position:fixed;left:8px;right:8px;bottom:12px;z-index:7900;background:rgba(16,16,24,.97);border:1px solid rgba(255,122,24,.4);border-radius:16px;padding:11px 12px;color:#f4f4f8;direction:rtl;box-shadow:0 16px 40px -14px rgba(0,0,0,.9);display:flex;gap:10px;align-items:center;flex-wrap:wrap}' +
    '#wirdBar .wb-t{flex:1;min-width:140px;font-size:12.5px;line-height:1.5;font-weight:700}' +
    '#wirdBar .wb-t small{display:block;color:#8b8b9e;font-weight:600;font-size:11px;margin-top:2px}' +
    '#wirdBar .wb-b{background:linear-gradient(135deg,#ff7a18,#ffa03a);border:0;color:#fff;border-radius:10px;padding:8px 12px;font:inherit;font-size:12px;font-weight:800;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:5px}' +
    '#wirdBar .wb-g{background:#1b1b27;border:1px solid rgba(255,255,255,.14);color:#f4f4f8;border-radius:10px;padding:8px 12px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;text-decoration:none}' +
    '#wirdBar .wb-x{background:none;border:0;color:#8b8b9e;font-size:18px;cursor:pointer;line-height:1;padding:2px 4px}' +
    '#wirdBar .wb-p{height:6px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden;margin-top:6px;width:150px}' +
    '#wirdBar .wb-p i{display:block;height:100%;background:linear-gradient(90deg,#ff9d2e,#ff5c00)}' +
    '@media(max-width:860px){#wirdBar{bottom:calc(66px + env(safe-area-inset-bottom))}}';
  function css() { if (document.getElementById('wirdCss')) return; var s = document.createElement('style'); s.id = 'wirdCss'; s.textContent = CSS; document.head.appendChild(s); }

  function barHtml() {
    var pct = Math.min(100, Math.round(S.pages / S.target * 100));
    return '<div class="wb-t">' + icon('book-open') + ' ورد النهاردة: <b>' + AR(S.pages) + ' / ' + AR(S.target) + '</b> صفحة' +
      '<div class="wb-p"><i style="width:' + pct + '%"></i></div>' +
      '<small>' + (S.streak ? 'سلسلتك ' + AR(S.streak) + ' يوم' : 'ابدأ سلسلتك النهاردة') + ' · باقي ' + AR(Math.max(0, S.target - S.pages)) + ' صفحة</small></div>' +
      '<a class="wb-b" href="#/quran">افتح الورد</a>' +
      '<button class="wb-g" onclick="HS3Wird.done()">تم</button>' +
      '<button class="wb-x" onclick="HS3Wird.dismiss()" aria-label="بعدين">×</button>';
  }
  function draw() {
    if (S.done || localStorage.getItem(K + 'hide') === today()) { var b = document.getElementById('wirdBar'); if (b) b.remove(); return; }
    if (/^#?\/?quran/.test(location.hash.replace(/^#/, ''))) { var q = document.getElementById('wirdBar'); if (q) q.remove(); return; }
    var el = document.getElementById('wirdBar');
    if (!el) { el = document.createElement('div'); el.id = 'wirdBar'; document.body.appendChild(el); }
    el.innerHTML = barHtml();
    try { if (window.lucide && lucide.createIcons) lucide.createIcons(); } catch (e) {}
  }

  async function maybeShow() {
    if (S.done || !S.loaded) return;
    if (localStorage.getItem(K + 'hide') === today()) return;
    if (sessionStorage.getItem(K + 'shown') === today()) return;
    sessionStorage.setItem(K + 'shown', today());
    draw();
  }

  function toast(msg) {
    try {
      var t = document.createElement('div');
      t.textContent = msg;
      t.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:130px;z-index:9500;background:#171008;border:1px solid rgba(255,122,24,.5);color:#f4f4f8;border-radius:12px;padding:9px 16px;font:700 12.5px Cairo,Tahoma,sans-serif;direction:rtl';
      document.body.appendChild(t);
      setTimeout(function () { t.remove(); }, 2200);
    } catch (e) {}
  }

  window.HS3Wird = {
    get state() { return S; },
    load: load,
    async credit(n) {
      S.pages = Math.min(604, (S.pages || 0) + (n || 1));
      if (S.pages >= S.target) S.done = true;
      await save(); draw();
      if (window.HS3Quran) { /* refresh the wird card on the quran index if open */ }
      try { if (window.HS3Quran && window.HS3Quran.refreshWird) window.HS3Quran.refreshWird(); } catch (e) {}
      toast(S.done ? 'خلصت ورد النهاردة، ربنا يبارك' : 'زاد صفحة: ' + AR(S.pages) + ' / ' + AR(S.target));
    },
    async done() {
      S.pages = Math.max(S.pages || 0, S.target); S.done = true;
      await save();
      var b = document.getElementById('wirdBar'); if (b) b.remove();
      toast('تسجيل ورد النهاردة تم');
      try { if (window.lucide && lucide.createIcons) lucide.createIcons(); } catch (e) {}
    },
    dismiss() {
      localStorage.setItem(K + 'hide', today());
      var b = document.getElementById('wirdBar'); if (b) b.remove();
    },
    refresh: async function () { await load(); if (!S.done) draw(); },
    _target: TARGET
  };

  /* ---------- التشغيل ---------- */
  css();
  function waitUser(tries) {
    if (window.Store && window.Store.user) return Promise.resolve(true);
    if (tries <= 0) return Promise.resolve(false);
    return new Promise(function (r) { setTimeout(r, 500); }).then(function () { return waitUser(tries - 1); });
  }
  function boot() {
    waitUser(40).then(function (ok) {
      if (!ok) return;
      load().then(maybeShow).catch(function () {});
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.addEventListener('hashchange', function () { setTimeout(draw, 60); });
  try { new MutationObserver(function () { if (!S.done && S.loaded && localStorage.getItem(K + 'hide') !== today() && !document.getElementById('wirdBar')) setTimeout(draw, 0); }).observe(document.body, { childList: true }); } catch (e) {}
})();
