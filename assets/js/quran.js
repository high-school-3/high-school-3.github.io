/* High School 3 — القرآن الكريم: مصحف كامل (نص عثماني)، قرّاء متعددون، تشغيل من أي آية، ومشغّل بيكمل مع التنقل. */
(function () {
  'use strict';
  var H = { icon: function () { return ''; }, esc: function (s) { return String(s); } };
  var $ = function (id) { return document.getElementById(id); };
  var AR = function (n) { return Number(n).toLocaleString('ar-EG'); };
  var V = '20261205a';
  var CDN = 'https://cdn.islamic.network/quran/audio/';
  var RECS = [
    { id: 'ar.alafasy', name: 'مشاري العفاسي', b: 128 },
    { id: 'ar.husary', name: 'محمود خليل الحصري', b: 128 },
    { id: 'ar.mahermuaiqly', name: 'ماهر المعيقلي', b: 128 },
    { id: 'ar.shaatree', name: 'أبو بكر الشاطري', b: 128 },
    { id: 'ar.ahmedajamy', name: 'أحمد بن علي العجمي', b: 128 },
    { id: 'ar.hudhaify', name: 'علي بن عبدالرحمن الحذيفي', b: 128 },
    { id: 'ar.abdurrahmaansudais', name: 'عبدالرحمن السديس', b: 64 },
    { id: 'ar.muhammadjibreel', name: 'محمد جبريل', b: 128 }
  ];
  var K = { rec: 'hs3:quran:rec', last: 'hs3:quran:last' };
  function ls(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsw(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var META = null, PARTS = {}, S = { n: 0, ayahs: null, busy: false, err: '' };

  /* ---------- styles ---------- */
  var CSS = '' +
    '.qr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}' +
    '.qr-t{display:flex;align-items:center;gap:9px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--panel2);color:var(--txt);text-decoration:none;transition:var(--tr)}' +
    '.qr-t:hover{border-color:rgba(255,122,24,.5);background:var(--panel3)}' +
    '.qr-t .qr-num{flex:0 0 30px;height:30px;border-radius:9px;background:rgba(255,122,24,.12);color:var(--orange);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12.5px}' +
    '.qr-t .qr-nm{font-weight:700;font-size:14px;line-height:1.3}.qr-t .qr-mt{font-size:10.5px;color:var(--mut)}' +
    '.qr-t.on{border-color:var(--orange)}' +
    '.qr-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px}' +
    '.qr-top .qr-h{flex:1;min-width:120px;font-weight:800;font-size:17px}' +
    '.qr-top .qr-h small{display:block;font-weight:600;font-size:11px;color:var(--mut)}' +
    '.qr-in{width:100%;background:var(--panel2);border:1px solid var(--line);color:var(--txt);border-radius:11px;padding:10px 12px;font:inherit;font-size:13px;outline:none}.qr-in:focus{border-color:rgba(255,122,24,.6)}' + '.qr-sel{background:var(--panel2);border:1px solid var(--line);color:var(--txt);border-radius:10px;padding:7px 9px;font:inherit;font-size:12px;max-width:190px}' +
    '.qr-sheet{background:linear-gradient(160deg,#171008,#100b06);border:1px solid rgba(255,122,24,.28);border-radius:16px;padding:12px 14px 18px;margin-top:6px}' +
    '.qr-bsm{font-family:"Amiri Quran",serif;text-align:center;font-size:21px;color:var(--orange2);margin:6px 0 14px;line-height:2}' +
    '.qr-page{font-family:"Amiri Quran",serif;font-size:24px;line-height:2.25;text-align:justify;word-spacing:.08em;color:var(--txt);direction:rtl}' +
    '.qr-a{cursor:pointer;border-radius:6px;padding:0 1px;transition:background .15s}' +
    '.qr-a:hover{background:rgba(255,122,24,.1)}' +
    '.qr-a.on{background:rgba(255,122,24,.22);box-shadow:0 0 0 1px rgba(255,122,24,.45)}' +
    '.qr-ax{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;padding:0 4px;margin:0 3px;border-radius:50%;background:rgba(255,122,24,.14);color:var(--orange);font-family:Cairo,sans-serif;font-size:10.5px;font-weight:800;vertical-align:middle}' +
    '.qr-pdiv{display:flex;align-items:center;gap:8px;margin:14px 0 10px;font-family:Cairo,sans-serif;font-size:11px;color:var(--mut)}' +
    '.qr-pdiv:before,.qr-pdiv:after{content:"";flex:1;height:1px;background:var(--line)}' +
    '.qr-pdiv button{background:rgba(255,122,24,.1);border:1px solid rgba(255,122,24,.3);color:var(--orange);border-radius:8px;padding:3px 9px;font:inherit;font-size:11px;cursor:pointer}' +
    '#qrPlayer{position:fixed;left:8px;right:8px;bottom:12px;z-index:8000;background:rgba(16,16,24,.97);border:1px solid rgba(255,122,24,.45);border-radius:14px;padding:8px 10px;display:flex;align-items:center;gap:8px;box-shadow:0 14px 40px -12px rgba(0,0,0,.9);color:#f4f4f8;direction:rtl}' +
    '#qrPlayer .qp-i{flex:1;min-width:0;font-size:12px;line-height:1.35;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '#qrPlayer .qp-i small{display:block;font-weight:600;color:#8b8b9e;font-size:10.5px}' +
    '#qrPlayer button{background:#1b1b27;border:1px solid rgba(255,255,255,.12);color:#f4f4f8;width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;flex:0 0 auto}' +
    '#qrPlayer button.main{background:linear-gradient(135deg,#ff7a18,#ffa03a);border:0;color:#fff}' +
    '#qrPlayer svg{width:17px;height:17px}' +
    '@media(max-width:860px){#qrPlayer{bottom:calc(66px + env(safe-area-inset-bottom))}.qr-page{font-size:21px;line-height:2.2}.qr-grid{grid-template-columns:repeat(2,1fr)}}' +
    '@media print{#qrPlayer,.qr-top{display:none}}';
  function css() {
    if (document.getElementById('qrCss')) return;
    var s = document.createElement('style'); s.id = 'qrCss'; s.textContent = CSS; document.head.appendChild(s);
    try {
      var f = document.createElement('style');
      f.textContent = '@font-face{font-family:"Amiri Quran";src:url("assets/fonts/quran.woff2") format("woff2");font-display:swap;font-weight:400}';
      document.head.appendChild(f);
    } catch (e) {}
  }

  /* ---------- data ---------- */
  var DATA = 'https://bwbwhhphdhupylewwfab.supabase.co/storage/v1/object/public/content/';
  function cget(k) { try { var v = localStorage.getItem('hs3:q:' + k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function cput(k, v) {
    try { localStorage.setItem('hs3:q:' + k, JSON.stringify(v)); } catch (e) {
      try {
        Object.keys(localStorage).forEach(function (x) { if (x.indexOf('hs3:q:') === 0) localStorage.removeItem(x); });
        localStorage.setItem('hs3:q:' + k, JSON.stringify(v));
      } catch (e2) {}
    }
  }
  function jget(url, key) {
    var c = key ? cget(key) : null;
    if (c) return Promise.resolve(c);
    return fetch(url, { cache: 'force-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) { if (key) cput(key, d); return d; });
  }
  function loadMeta() {
    if (META) return Promise.resolve(META);
    return jget(DATA + 'quran/meta.json?v=' + V, 'meta').then(function (m) { META = m; return m; });
  }
  function loadSurah(n) {
    return loadMeta().then(function (m) {
      var s = m.surahs[n - 1], p = s.part;
      if (PARTS[p]) return PARTS[p];
      return jget(DATA + 'quran/p' + p + '.json?v=' + V, 'p' + p).then(function (d) { PARTS[p] = d; return d; });
    }).then(function (d) {
      var s = d.surahs.filter(function (x) { return x.n === n; })[0];
      if (!s) throw new Error('السورة غير موجودة');
      return s.ayahs;
    });
  }
  function meta(n) { return META && META.surahs[n - 1]; }
  function gNum(n, a) { return meta(n).start + a - 1; }

  /* ---------- audio ---------- */
  var AU = { el: null, buf: null, q: [], i: -1, n: 0, playing: false, rec: null, err: '' };
  function rec() {
    var id = ls(K.rec, null), r = RECS.filter(function (x) { return x.id === id; })[0];
    return r || RECS[0];
  }
  function setRec(id) { lsw(K.rec, id); AU.rec = null; var p = $('qrRec'); if (p) p.value = id; }
  function cur() { return AU.rec || rec(); }
  function url(g, bit) { var r = cur(); return CDN + (bit || r.b) + '/' + r.id + '/' + g + '.mp3'; }
  function audio() {
    if (!AU.el) {
      AU.el = new Audio(); AU.el.preload = 'auto';
      AU.el.addEventListener('ended', function () { playAt(AU.i + 1); });
      AU.el.addEventListener('error', function () { retry(); });
      AU.el.addEventListener('playing', function () { AU.playing = true; drawPlayer(); });
      AU.el.addEventListener('pause', function () { AU.playing = false; drawPlayer(); });
    }
    if (!AU.buf) { AU.buf = new Audio(); AU.buf.preload = 'auto'; }
    return AU.el;
  }
  function retry() {
    var g = AU.q[AU.i]; if (g == null) return;
    var r = cur();
    if (r.b === 128) { var u = url(g, 64); AU.el.src = u; AU.el.play().catch(function () {}); return; }
    AU.err = 'الصوت مش بيتحمّل دلوقتي'; AU.playing = false; drawPlayer();
  }
  function playAt(i) {
    if (i < 0 || i >= AU.q.length) { stop(); return; }
    AU.i = i; var g = AU.q[i]; var a = audio();
    a.src = url(g); a.play().catch(function () { AU.playing = false; drawPlayer(); });
    AU.playing = true; AU.err = '';
    if (AU.buf && AU.q[i + 1] != null) { try { AU.buf.src = url(AU.q[i + 1]); } catch (e) {} }
    highlight(g); drawPlayer(); saveLast();
  }
  function stop() { if (AU.el) { try { AU.el.pause(); } catch (e) {} } AU.playing = false; AU.i = -1; highlight(null); drawPlayer(); }
  function toggle() { if (AU.playing) { AU.el.pause(); } else if (AU.i >= 0) { AU.el.play().catch(function () {}); } else if (AU.q.length) { playAt(0); } }
  function highlight(g) {
    var els = document.querySelectorAll('.qr-a.on'); for (var i = 0; i < els.length; i++) els[i].classList.remove('on');
    if (g == null) return;
    var el = document.querySelector('.qr-a[data-g="' + g + '"]');
    if (el) {
      el.classList.add('on');
      try {
        var r = el.getBoundingClientRect();
        if (r.top < 90 || r.bottom > window.innerHeight - 130) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      } catch (e) {}
    }
  }
  function saveLast() {
    var g = AU.q[AU.i]; if (g == null || !META) return;
    var n = AU.n, a = g - meta(n).start + 1;
    lsw(K.last, { n: n, a: a, t: Date.now() });
  }

  /* ---------- mini player ---------- */
  function drawPlayer() {
    var box = $('qrPlayer');
    if (!AU.playing && AU.i < 0) { if (box) box.remove(); return; }
    if (!box) {
      box = document.createElement('div'); box.id = 'qrPlayer'; document.body.appendChild(box);
    }
    var n = AU.n, g = AU.q[AU.i], a = g != null ? g - meta(n).start + 1 : 1;
    var nm = meta(n) ? meta(n).name : '';
    box.innerHTML =
      '<button onclick="HS3Quran.prev()" aria-label="السابق">' + H.icon('chevron-right') + '</button>' +
      '<button class="main" onclick="HS3Quran.toggle()" aria-label="تشغيل">' + H.icon(AU.playing ? 'pause' : 'play') + '</button>' +
      '<button onclick="HS3Quran.next()" aria-label="التالي">' + H.icon('chevron-left') + '</button>' +
      '<div class="qp-i">' + H.esc(nm) + ' · آية ' + AR(a) + '<small>' + (AU.err ? H.esc(AU.err) : H.esc(cur().name)) + '</small></div>' +
      '<button onclick="HS3Quran.close()" aria-label="إغلاق">' + H.icon('x') + '</button>';
    if (window.lucide && lucide.createIcons) try { lucide.createIcons(); } catch (e) {}
  }
  // إعادة لصق المشغّل لو الصفحة اتعاد رسمها
  function watch() {
    if (window.__qrWatch) return; window.__qrWatch = 1;
    try {
      new MutationObserver(function () {
        if ((AU.playing || AU.i >= 0) && !$('qrPlayer')) drawPlayer();
      }).observe(document.body, { childList: true });
    } catch (e) {}
  }

  /* ---------- views ---------- */
  function surahList() {
    var q = (S.q || '').trim();
    var norm = function (s) { return String(s).replace(/[\u064B-\u0652\u0670\u0640]/g, ''); };
    var list = META.surahs.filter(function (s) {
      if (!q) return true;
      if (/^\d+$/.test(q)) return String(s.n).indexOf(q) === 0;
      return norm(s.name).indexOf(norm(q)) >= 0 || s.en.toLowerCase().indexOf(q.toLowerCase()) === 0;
    });
    if (!list.length) return '<div class="empty">مفيش سورة بالاسم ده</div>';
    return '<div class="qr-grid">' + list.map(function (s) {
      return '<a class="qr-t" href="#/quran/' + s.n + '"><span class="qr-num">' + AR(s.n) + '</span><span><span class="qr-nm">' + H.esc(s.name) + '</span><span class="qr-mt">' + (s.type === 'Meccan' ? 'مكية' : 'مدنية') + ' · ' + AR(s.ayahs) + ' آية</span></span></a>';
    }).join('') + '</div>';
  }

  function wirdCard() {
    var w = window.HS3Wird;
    if (!w || !w.state) return '';
    var st = w.state;
    var pct = Math.min(100, Math.round(st.pages / st.target * 100));
    return '<div class="card bk-card" style="margin-bottom:12px"><div class="card-h"><h3>' + H.icon('book-open') + ' ورد النهاردة</h3></div>' +
      '<div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
      '<div><b style="font-size:19px">' + AR(st.pages) + ' / ' + AR(st.target) + '</b> <span class="sm mut">صفحة (نص جزء)</span>' +
      '<div class="bar" style="margin-top:6px;width:180px"><i style="width:' + pct + '%"></i></div></div>' +
      '<div class="center"><b style="font-size:17px;color:var(--orange)">' + AR(st.streak) + '</b><div class="xs mut">يوم متتابع</div></div>' +
      (st.done ? '<span class="chip" style="border-color:rgba(34,197,94,.5);color:#22c55e">' + H.icon('check-circle-2') + ' خلصت ورد النهاردة</span>' : '<button class="btn primary" onclick="HS3Wird.done()">' + H.icon('check') + ' تم، خلصت ورد النهاردة</button>') +
      '</div></div>';
  }

  function indexHtml() {
    var last = ls(K.last, null);
    var cont = '';
    if (last && META && META.surahs[last.n - 1]) {
      var s = META.surahs[last.n - 1];
      cont = '<div class="card bk-card" style="margin-bottom:12px"><div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
        '<div><div class="xs mut">آخر حاجة وقفت عندها</div><b>' + H.esc(s.name) + ' · آية ' + AR(last.a) + '</b></div>' +
        '<a class="btn ghost" href="#/quran/' + s.n + '">' + H.icon('bookmark') + ' كمّل من هنا</a></div></div>';
    }
    var r = rec();
    return '<div class="phead"><h2>' + H.icon('book-open') + ' القرآن الكريم</h2><div class="sub">المصحف كامل بالنص العثماني، اسمع من أي آية، والصوت بيكمل وانت بتتنقل في الموقع</div></div>' +
      wirdCard() + cont +
      '<div class="card" style="margin-bottom:12px"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">' +
      '<div style="flex:1;min-width:150px"><div class="xs mut">القارئ</div><b>' + H.esc(r.name) + '</b></div>' +
      '<select class="qr-sel" id="qrRec" onchange="HS3Quran.setRec(this.value)">' + RECS.map(function (x) { return '<option value="' + x.id + '"' + (x.id === r.id ? ' selected' : '') + '>' + H.esc(x.name) + '</option>'; }).join('') + '</select>' +
      '</div></div>' +
      '<div class="card"><div class="card-h"><h3>' + H.icon('layout-grid') + ' السور</h3></div>' +
      '<input class="qr-in" id="qrSearch" placeholder="ابحث باسم السورة أو رقمها" oninput="HS3Quran.search(this.value)" style="margin-bottom:10px" value="' + H.esc(S.q || '') + '">' +
      '<div id="qrList">' + surahList() + '</div></div>';
  }

  function readerHtml() {
    var n = S.n, m = meta(n), ay = S.ayahs;
    if (!m || !ay) return '<div class="empty">السورة مش موجودة</div>';
    var last = ls(K.last, null);
    var r = cur();
    var body = '', page = 0;
    for (var i = 0; i < ay.length; i++) {
      var a = ay[i][0], t = ay[i][1], p = ay[i][2];
      if (p !== page) {
        page = p;
        body += '<div class="qr-pdiv" data-p="' + p + '"><span>صفحة ' + AR(p) + '</span>' +
          (window.HS3Wird ? '<button onclick="HS3Wird.credit(1)">خلصت الصفحة +</button>' : '') + '</div>';
      }
      body += '<span class="qr-a" data-g="' + gNum(n, a) + '" data-a="' + a + '" data-p="' + p + '" onclick="HS3Quran.tap(' + a + ')"><span class="qr-ax">' + AR(a) + '</span>' + H.esc(t) + ' </span>';
    }
    return '<div class="qr-top">' +
      '<a class="iconbtn" href="#/quran" aria-label="كل السور">' + H.icon('arrow-left') + '</a>' +
      '<div class="qr-h">' + H.esc(m.name) + '<small>' + (m.type === 'Meccan' ? 'مكية' : 'مدنية') + ' · ' + AR(m.ayahs) + ' آية · صفحة ' + AR(m.page) + '</small></div>' +
      '<button class="btn primary" onclick="HS3Quran.playSurah(' + n + ',1)">' + H.icon('play') + ' من الأول</button>' +
      '<select class="qr-sel" id="qrRec" onchange="HS3Quran.setRec(this.value)">' + RECS.map(function (x) { return '<option value="' + x.id + '"' + (x.id === r.id ? ' selected' : '') + '>' + H.esc(x.name) + '</option>'; }).join('') + '</select>' +
      '</div>' +
      (last && last.n === n ? '<div class="notice" style="margin-bottom:8px">' + H.icon('bookmark') + ' وقفت عند آية ' + AR(last.a) + ' <a class="link" href="javascript:HS3Quran.goTo(' + last.a + ')">روح ليها</a></div>' : '') +
      '<div class="card qr-sheet">' + (n !== 1 && n !== 9 ? '<div class="qr-bsm">' + H.esc(META.basmala) + '</div>' : '') +
      '<div class="qr-page" id="qrPage">' + body + '</div></div>' +
      '<div class="xs mut center" style="margin:14px 0 60px">دوس على أي آية تسمعها من هنا. النص من مصحف Tanzil العثماني.</div>';
  }

  function body() { return S.n ? readerHtml() : indexHtml(); }
  function paint() {
    var m = $('qrRoot'); if (!m) return;
    m.innerHTML = body();
    if (window.lucide && lucide.createIcons) try { lucide.createIcons(); } catch (e) {}
    if (AU.playing) highlight(AU.q[AU.i]);
  }

  window.HS3Quran = {
    async view(h) {
      H = h; css(); watch();
      var hash = String(location.hash || '').replace(/^#\/?/, '');
      var parts = hash.split('/');
      var n = parts[0] === 'quran' && parts[1] ? parseInt(parts[1], 10) : 0;
      try {
        await loadMeta();
        if (window.HS3Wird) { try { await window.HS3Wird.load(); } catch (e) {} }
        if (n) { S.ayahs = await loadSurah(n); S.n = n; } else { S.n = 0; S.ayahs = null; }
      } catch (e) {
        return '<div class="card"><div class="empty">' + H.esc(e.message || 'تعذر تحميل المصحف') + '</div><button class="btn ghost" onclick="location.reload()">جرب تاني</button></div>';
      }
      return '<div id="qrRoot">' + body() + '</div>';
    },
    search(v) {
      S.q = v || '';
      var l = $('qrList'); if (l) l.innerHTML = surahList();
    },
    setRec(id) {
      setRec(id);
      if (AU.playing) playAt(AU.i);
    },
    playSurah(n, from) {
      loadSurah(n).then(function (ay) {
        AU.n = n; AU.q = ay.map(function (x) { return gNum(n, x[0]); }); AU.rec = rec();
        playAt(Math.max(0, (from || 1) - 1));
      });
    },
    tap(a) {
      var n = S.n; if (!n) return;
      if (AU.n !== n) { this.playSurah(n, a); return; }
      var i = a - 1;
      if (AU.i === i && AU.playing) { toggle(); return; }
      playAt(i);
    },
    toggle: toggle,
    next() { if (AU.i + 1 < AU.q.length) playAt(AU.i + 1); else stop(); },
    prev() { if (AU.i > 0) playAt(AU.i - 1); },
    close() { stop(); },
    goTo(a) {
      var el = document.querySelector('.qr-a[data-a="' + a + '"]');
      if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    },
    refreshWird() { if (!S.n) paint(); },
    _state: { get meta() { return META; }, AU: AU }
  };
})();
