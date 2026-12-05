/* High School 3 — إضافات الدفعة 2: تخصيص الواجهة، المشاهدة مؤخرًا، المفضلة، سجل النشاط، الشارات، مراقبة الأداء الخفيفة. */
(function () {
  'use strict';
  var UIK = 'hs3:ui';
  var ACCENTS = {
    orange: ['#ff7a18', '#ffa03a', '#e85f00', 'برتقالي'],
    blue: ['#3b82f6', '#60a5fa', '#2563eb', 'أزرق'],
    green: ['#22c55e', '#4ade80', '#16a34a', 'أخضر'],
    purple: ['#a855f7', '#c084fc', '#9333ea', 'بنفسجي'],
    pink: ['#ec4899', '#f472b6', '#db2777', 'وردي'],
    red: ['#ef4444', '#f87171', '#dc2626', 'أحمر']
  };
  var SIZES = { s: [0.92, 'صغير'], m: [1, 'متوسط'], l: [1.12, 'كبير'], xl: [1.25, 'كبير جدًا'] };
  var AR = function (n) { return Number(n).toLocaleString('ar-EG'); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---------- تخصيص الواجهة ---------- */
  function readUI() { try { return JSON.parse(localStorage.getItem(UIK) || '{}') || {}; } catch (e) { return {}; } }
  function applyUI(u) {
    u = u || readUI();
    var r = document.documentElement, a = ACCENTS[u.accent] || ACCENTS.orange;
    r.style.setProperty('--orange', a[0]); r.style.setProperty('--orange2', a[1]); r.style.setProperty('--orange-d', a[2]);
    r.style.zoom = (SIZES[u.size] || SIZES.m)[0] === 1 ? '' : String((SIZES[u.size] || SIZES.m)[0]);
    r.classList.toggle('hs3-rm', !!u.rm);
  }
  function setUI(k, v) { var u = readUI(); u[k] = v; try { localStorage.setItem(UIK, JSON.stringify(u)); } catch (e) {} applyUI(u); refreshAppearance(); }
  function refreshAppearance() { var b = document.getElementById('uiCust'); if (b) b.outerHTML = appearanceHtml(); }
  function appearanceHtml() {
    var u = readUI(), cur = ACCENTS[u.accent] ? u.accent : 'orange', sz = SIZES[u.size] ? u.size : 'm';
    var sw = Object.keys(ACCENTS).map(function (k) {
      return '<button class="tab' + (k === cur ? ' on' : '') + '" onclick="HS3X.ui(\'accent\',\'' + k + '\')" aria-label="' + ACCENTS[k][3] + '"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:' + ACCENTS[k][0] + ';vertical-align:-1px;margin-inline-end:6px"></span>' + ACCENTS[k][3] + '</button>';
    }).join('');
    var sizes = Object.keys(SIZES).map(function (k) {
      return '<button class="tab' + (k === sz ? ' on' : '') + '" onclick="HS3X.ui(\'size\',\'' + k + '\')">' + SIZES[k][1] + '</button>';
    }).join('');
    return '<div id="uiCust" style="margin-top:22px">' +
      '<div class="acc-h"><h3>لون التطبيق</h3></div><div class="row" style="gap:8px;flex-wrap:wrap">' + sw + '</div>' +
      '<div class="acc-h" style="margin-top:18px"><h3>حجم الخط</h3></div><div class="row" style="gap:8px;flex-wrap:wrap">' + sizes + '</div>' +
      '<div class="row sp acc-row" style="margin-top:18px"><span class="sm">تقليل الحركة (بدون انيميشن)</span><button class="tab' + (u.rm ? ' on' : '') + '" onclick="HS3X.ui(\'rm\',' + (u.rm ? 'false' : 'true') + ')">' + (u.rm ? 'مفعّل' : 'متوقف') + '</button></div>' +
      '<div class="xs mut" style="margin-top:8px">الإعدادات دي بتتحفظ على جهازك.</div></div>';
  }

  var css = document.createElement('style');
  css.textContent = 'html.hs3-rm *,html.hs3-rm *::before,html.hs3-rm *::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important;scroll-behavior:auto!important}' +
    '#favBtn.on{color:var(--orange);border-color:color-mix(in srgb,var(--orange) 55%,transparent)}#favBtn.on svg{fill:currentColor}' +
    '.hx-list{display:flex;flex-direction:column;gap:8px}.hx-item{display:flex;align-items:center;gap:10px;justify-content:space-between;background:var(--panel2,#14141c);border:1px solid var(--line,rgba(255,255,255,.1));border-radius:12px;padding:10px 12px;text-decoration:none;color:inherit}' +
    '.hx-item:hover{border-color:var(--orange)}.hx-item b{font-size:13.5px}.hx-item small{color:var(--mut,#8b8b9e);font-size:11.5px;display:block}' +
    '.hx-sec{margin:0 0 22px}.hx-sec h4{margin:0 0 10px;font-size:14px}' +
    '.hx-tl{border-inline-start:2px solid var(--line,rgba(255,255,255,.12));padding-inline-start:14px;display:flex;flex-direction:column;gap:12px;margin-inline-start:6px}' +
    '.hx-tl>div{position:relative}.hx-tl>div::before{content:"";position:absolute;inset-inline-start:-20px;top:6px;width:10px;height:10px;border-radius:50%;background:var(--orange)}' +
    '.hx-bd{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.hx-b{border:1px solid var(--line,rgba(255,255,255,.1));border-radius:14px;padding:12px;text-align:center;background:var(--panel2,#14141c)}' +
    '.hx-b.off{opacity:.45;filter:grayscale(1)}.hx-b .e{font-size:26px;line-height:1.2}.hx-b b{display:block;font-size:13px;margin-top:4px}.hx-b small{color:var(--mut,#8b8b9e);font-size:11px}' +
    '.hx-x{background:none;border:0;color:var(--mut,#8b8b9e);cursor:pointer;font-size:16px;padding:2px 6px}';
  document.head.appendChild(css);
  applyUI();

  /* ---------- العناوين والمسارات ---------- */
  var TITLES = { home: 'الرئيسية', exams: 'الامتحانات', bank: 'بنك الأسئلة', quran: 'القرآن الكريم', duaa: 'الأدعية والأذكار', analysis: 'التحليل والإحصائيات', schedule: 'جدول المذاكرة', chat: 'المحادثة', mistakes: 'مراجعة الأخطاء', tutor: 'المدرس الذكي', backlog: 'أنهي المتراكم', calc: 'الآلة الحاسبة', leaderboard: 'لوحة الترتيب', library: 'المكتبة التعليمية' };
  var SKIP = { settings: 1, account: 1, reset: 1, exam: 1, result: 1, u: 1 };
  function routeInfo() {
    var h = location.hash || '#/home', p = h.replace(/^#\/?/, '').split('/'), n = p[0] || 'home';
    if (SKIP[n] || !TITLES[n]) return null;
    var ref = '#/' + n + (p[1] && (n === 'quran' || n === 'library' || n === 'exams' || n === 'bank') ? '/' + p[1] : '');
    var t = TITLES[n];
    if (n === 'quran' && p[1] && /^\d+$/.test(p[1])) t += ' · سورة رقم ' + AR(p[1]);
    return { ref: ref, title: t, name: n };
  }

  function cloud() { return !!(window.Store && Store.isCloud && Store.user && Store.tbl); }
  function uid() { return Store.user && Store.user.id; }
  function lk(k) { return 'hs3:x:' + (Store.user ? uid() : 'anon') + ':' + k; }
  function lget(k, d) { try { return JSON.parse(localStorage.getItem(lk(k)) || 'null') || d; } catch (e) { return d; } }
  function lset(k, v) { try { localStorage.setItem(lk(k), JSON.stringify(v)); } catch (e) {} }

  /* ---------- المشاهدة مؤخرًا + السجل ---------- */
  var lastLog = { ref: null, t: 0 };
  function track() {
    var ri = routeInfo(); if (!ri || !Store.user) return;
    var now = Date.now();
    if (lastLog.ref === ri.ref && now - lastLog.t < 20 * 60 * 1000) return;
    lastLog = { ref: ri.ref, t: now };
    var local = lget('recent', []).filter(function (x) { return x.ref !== ri.ref; });
    local.unshift({ ref: ri.ref, title: ri.title, at: new Date().toISOString() });
    lset('recent', local.slice(0, 30));
    if (cloud()) { try { Store.tbl('user_activity').insert({ user_id: uid(), kind: 'view', ref: ri.ref, title: ri.title }).then(function () {}, function () {}); } catch (e) {} }
  }

  /* ---------- المفضلة ---------- */
  var FAV = null;
  async function loadFav() {
    if (!Store.user) return [];
    var rows = null;
    if (cloud()) {
      try { var r = await Store.tbl('user_favorites').select('ref,title,created_at').eq('user_id', uid()).order('created_at', { ascending: false }).limit(100); if (!r.error) rows = r.data || []; } catch (e) {}
    }
    if (!rows) rows = lget('favs', []);
    FAV = rows; lset('favs', rows); return rows;
  }
  function isFav(ref) { return !!(FAV && FAV.some(function (f) { return f.ref === ref; })); }
  async function fav() {
    var ri = routeInfo();
    if (!ri) { if (window.App && App.toast) App.toast('الصفحة دي مش ممكن تتضاف للمفضلة'); else alert('الصفحة دي مش ممكن تتضاف للمفضلة'); return; }
    if (!FAV) await loadFav();
    var on = isFav(ri.ref);
    FAV = on ? FAV.filter(function (f) { return f.ref !== ri.ref; }) : [{ ref: ri.ref, title: ri.title, created_at: new Date().toISOString() }].concat(FAV);
    lset('favs', FAV); refreshFav();
    if (cloud()) {
      try {
        if (on) await Store.tbl('user_favorites').delete().eq('user_id', uid()).eq('ref', ri.ref);
        else await Store.tbl('user_favorites').upsert({ user_id: uid(), ref: ri.ref, title: ri.title }, { onConflict: 'user_id,ref' });
      } catch (e) {}
    }
  }
  function refreshFav() {
    var b = document.getElementById('favBtn'); if (!b) return;
    var ri = routeInfo(); b.style.display = ri ? '' : 'none';
    b.classList.toggle('on', !!(ri && isFav(ri.ref)));
    b.title = ri && isFav(ri.ref) ? 'شيل من المفضلة' : 'ضيف للمفضلة';
  }

  /* ---------- صفحة نشاطي ---------- */
  var fmt = function (iso) {
    try { return new Date(iso).toLocaleString('ar-EG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; }
  };
  function hubHtml() {
    setTimeout(fillHub, 30);
    return '<div class="acc-h"><h3>نشاطي ومفضلتي</h3><div class="xs mut">اللي شفته قريب، صفحاتك المفضلة، وسجل نشاطك وإنجازاتك</div></div><div id="hubBody"><div class="sm mut">بنحمّل...</div></div>';
  }
  async function fillHub() {
    var box = document.getElementById('hubBody'); if (!box) return;
    await loadFav();
    var recent = [], acts = [], results = [], wird = [];
    if (cloud()) {
      try { var a = await Store.tbl('user_activity').select('id,ref,title,created_at').eq('user_id', uid()).order('created_at', { ascending: false }).limit(60); if (!a.error) acts = a.data || []; } catch (e) {}
      try { var w = await Store.tbl('wird_log').select('day,pages,done').eq('user_id', uid()).order('day', { ascending: false }).limit(60); if (!w.error) wird = w.data || []; } catch (e) {}
    }
    if (!acts.length) acts = lget('recent', []).map(function (x) { return { ref: x.ref, title: x.title, created_at: x.at }; });
    try { results = await Store.myResults(); } catch (e) { results = []; }
    var seen = {};
    acts.forEach(function (x) { if (!seen[x.ref] && recent.length < 8) { seen[x.ref] = 1; recent.push(x); } });

    var h = '';
    h += '<div class="hx-sec"><h4>⭐ المفضلة</h4>' + (FAV.length ? '<div class="hx-list">' + FAV.map(function (f) {
      return '<div class="hx-item"><a href="' + esc(f.ref) + '" style="flex:1;color:inherit;text-decoration:none"><b>' + esc(f.title || f.ref) + '</b></a><button class="hx-x" onclick="HS3X.unfav(\'' + esc(f.ref) + '\')" title="شيل">×</button></div>';
    }).join('') + '</div>' : '<div class="sm mut">لسه مفيش مفضلة. افتح أي قسم واضغط النجمة اللي فوق جنب الجرس.</div>') + '</div>';
    h += '<div class="hx-sec"><h4>🕘 اتشاف مؤخرًا</h4>' + (recent.length ? '<div class="hx-list">' + recent.map(function (x) {
      return '<a class="hx-item" href="' + esc(x.ref) + '"><span><b>' + esc(x.title || x.ref) + '</b><small>' + fmt(x.created_at) + '</small></span></a>';
    }).join('') + '</div>' : '<div class="sm mut">مفيش حاجة لسه.</div>') + '</div>';

    var tl = [];
    acts.slice(0, 25).forEach(function (x) { tl.push({ at: x.created_at, t: 'فتحت ' + (x.title || x.ref) }); });
    results.slice(0, 25).forEach(function (r) { tl.push({ at: r.created_at, t: 'خلّصت ' + (r.title || 'امتحان') + ' · ' + AR(r.percent || 0) + '٪' }); });
    wird.filter(function (x) { return x.done; }).slice(0, 15).forEach(function (x) { tl.push({ at: x.day + 'T12:00:00', t: 'خلّصت ورد القرآن (' + AR(x.pages || 0) + ' صفحة)' }); });
    tl.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
    h += '<div class="hx-sec"><h4>🧭 سجل النشاط</h4>' + (tl.length ? '<div class="hx-tl">' + tl.slice(0, 30).map(function (e) {
      return '<div><b style="font-size:13px">' + esc(e.t) + '</b><small style="display:block;color:var(--mut,#8b8b9e);font-size:11.5px">' + fmt(e.at) + '</small></div>';
    }).join('') + '</div>' : '<div class="sm mut">السجل فاضي.</div>') + '</div>';

    h += '<div class="hx-sec"><h4>🏅 الشارات</h4>' + badgesHtml(results, wird) + '</div>';
    box.innerHTML = h;
    if (window.lucide) try { lucide.createIcons(); } catch (e) {}
  }

  function badgesHtml(results, wird) {
    var n = results.length, best = results.reduce(function (m, r) { return Math.max(m, Number(r.percent || 0)); }, 0);
    var avg = n ? results.reduce(function (s, r) { return s + Number(r.percent || 0); }, 0) / n : 0;
    var perfect = results.some(function (r) { return Number(r.percent) >= 100; });
    var subj = {}; results.forEach(function (r) { if (r.subject) subj[r.subject] = 1; });
    var wdays = wird.filter(function (x) { return x.done; }).length;
    var days = {}; results.forEach(function (r) { days[String(r.created_at || '').slice(0, 10)] = 1; });
    var xp = (Store.profile && Store.profile.xp) || 0;
    var B = [
      ['🚀', 'البداية', 'حل أول امتحان', n >= 1],
      ['🔥', 'مجتهد', 'حل 5 امتحانات', n >= 5],
      ['💪', 'مثابر', 'حل 20 امتحان', n >= 20],
      ['⭐', 'متفوق', 'متوسط 85٪ أو أكتر', n >= 3 && avg >= 85],
      ['💯', 'درجة كاملة', 'امتحان بنسبة 100٪', perfect],
      ['🎯', 'قناص', 'أعلى نتيجة 90٪ أو أكتر', best >= 90],
      ['📚', 'متنوع', 'امتحان في 3 مواد', Object.keys(subj).length >= 3],
      ['📅', 'منتظم', 'نشاط في 5 أيام مختلفة', Object.keys(days).length >= 5],
      ['📖', 'ورد يومي', 'خلّص الورد 3 أيام', wdays >= 3],
      ['🕌', 'مداوم', 'خلّص الورد 14 يوم', wdays >= 14],
      ['⭐', 'جامع المفضلة', 'ضيف 3 صفحات للمفضلة', FAV && FAV.length >= 3],
      ['👑', 'نجم', 'وصلت 1000 XP', xp >= 1000]
    ];
    var got = B.filter(function (b) { return b[3]; }).length;
    return '<div class="xs mut" style="margin-bottom:10px">حققت ' + AR(got) + ' من ' + AR(B.length) + '</div><div class="hx-bd">' + B.map(function (b) {
      return '<div class="hx-b' + (b[3] ? '' : ' off') + '"><div class="e">' + b[0] + '</div><b>' + b[1] + '</b><small>' + b[2] + '</small></div>';
    }).join('') + '</div>';
  }

  /* ---------- مراقبة الأداء الخفيفة ---------- */
  var errs = 0, sent = false, t0 = performance.now();
  window.addEventListener('error', function () { errs++; });
  function devClass() { var w = Math.min(screen.width || 0, window.innerWidth || 0) || window.innerWidth; return w < 768 ? 'mobile' : (w < 1100 ? 'tablet' : 'desktop'); }
  function sendPerf() {
    if (sent || !cloud()) return;
    try { if (sessionStorage.getItem('hs3:perf')) { sent = true; return; } } catch (e) {}
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (!nav || !nav.loadEventEnd) return;
    sent = true; try { sessionStorage.setItem('hs3:perf', '1'); } catch (e) {}
    var ri = routeInfo();
    var row = {
      user_id: uid(), route: ri ? ri.name : ((location.hash || '#/home').replace(/^#\/?/, '').split('/')[0] || 'home'),
      ttfb_ms: Math.round(nav.responseStart), load_ms: Math.round(nav.loadEventEnd), render_ms: Math.round(renderMs),
      js_errors: errs, device: devClass()
    };
    try { Store.tbl('perf_samples').insert(row).then(function () {}, function () {}); } catch (e) {}
  }
  var renderMs = 0;
  (function watchReady() {
    var tick = setInterval(function () {
      if (document.querySelector('.sidebar,.mobnav')) { renderMs = Math.min(performance.now() - t0, 60000); clearInterval(tick); setTimeout(sendPerf, 4000); }
      else if (performance.now() - t0 > 30000) clearInterval(tick);
    }, 150);
  })();

  /* ---------- ربط بالتطبيق ---------- */
  var busy = null;
  function onDom() {
    if (busy) return;
    busy = setTimeout(function () {
      busy = null;
      if (Store && Store.user) { if (FAV === null) { FAV = lget('favs', []); loadFav().then(refreshFav); } refreshFav(); }
    }, 120);
  }
  new MutationObserver(onDom).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('hashchange', function () { setTimeout(track, 400); setTimeout(refreshFav, 500); });
  setTimeout(track, 2500); setTimeout(track, 6000);

  window.HS3X = {
    ui: setUI, fav: fav, appearanceHtml: appearanceHtml, hubHtml: hubHtml,
    unfav: async function (ref) {
      FAV = (FAV || []).filter(function (f) { return f.ref !== ref; }); lset('favs', FAV);
      if (cloud()) { try { await Store.tbl('user_favorites').delete().eq('user_id', uid()).eq('ref', ref); } catch (e) {} }
      refreshFav(); fillHub();
    },
    perf: function () { return { renderMs: renderMs, errs: errs }; }
  };
  /* ---------- إظهار الإجابة (بعد التسليم فقط) ---------- */
  window.HS3Ans = {
    html: function (q, escFn) {
      var e = escFn || esc, r = (window.__rev || {})[q.id];
      if (r && r.correct != null) return 'الإجابة: ' + e((q.options || [])[r.correct] || '') + (r.explanation ? ' — ' + e(r.explanation) : '');
      return '<button class="chip" onclick="HS3Ans.show(\'' + q.id + '\',this)">إظهار الإجابة</button>';
    },
    show: async function (qid, el) {
      var q = window.Store && Store.question ? Store.question(qid) : null;
      if (window.Store && Store.reviewIfNeeded) { try { await Store.reviewIfNeeded([qid]); } catch (e) {} }
      var r = (window.__rev || {})[qid];
      if (!r || !q) { if (el) el.outerHTML = '<span class="xs mut">حل السؤال في امتحان الأول عشان تشوف إجابته</span>'; return; }
      if (el) el.outerHTML = esc('الإجابة: ' + ((q.options || [])[r.correct] || '') + (r.explanation ? ' — ' + r.explanation : ''));
    }
  };

})();
