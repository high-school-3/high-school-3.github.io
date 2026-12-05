/* High School 3 — الأدعية والأذكار: حصن المسلم كامل بالنص المشكول، لكل دعاء مصدر وباب، مع بحث وحفظ وتشغيل. */
(function () {
  'use strict';
  var H = { icon: function () { return ''; }, esc: function (s) { return String(s); } };
  var $ = function (id) { return document.getElementById(id); };
  var AR = function (n) { return Number(n).toLocaleString('ar-EG'); };
  var V = '20261205a';
  var K = 'hs3:duaa:fav';
  var D = null, S = { q: '', n: 0, fav: false };
  var AU = null, curId = '';

  function ls() { try { return JSON.parse(localStorage.getItem(K) || '[]'); } catch (e) { return []; } }
  function saveFav(a) { try { localStorage.setItem(K, JSON.stringify(a)); } catch (e) {} }
  function isFav(id) { return ls().indexOf(id) >= 0; }

  var CSS = '.du-cats{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}' +
    '.du-c{display:flex;align-items:center;gap:9px;padding:11px 12px;border:1px solid var(--line);border-radius:12px;background:var(--panel2);color:var(--txt);text-decoration:none;transition:var(--tr)}' +
    '.du-c:hover{border-color:rgba(255,122,24,.5);background:var(--panel3)}' +
    '.du-c .du-n{flex:0 0 28px;height:28px;border-radius:8px;background:rgba(255,122,24,.12);color:var(--orange);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:11.5px}' +
    '.du-c .du-nm{font-weight:700;font-size:13px;line-height:1.35}.du-c .du-mt{font-size:10.5px;color:var(--mut)}' +
    '.du-card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin-bottom:10px}' +
    '.du-txt{font-family:"Amiri Quran",serif;font-size:20px;line-height:2.05;color:var(--txt);margin:4px 0 10px}' +
    '.du-src{font-size:11px;color:var(--mut);border-top:1px dashed var(--line);padding-top:8px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center}' +
    '.du-btns{display:flex;gap:6px}' +
    '.du-b{background:var(--panel2);border:1px solid var(--line);color:var(--txt2);border-radius:9px;padding:5px 10px;font:inherit;font-size:11.5px;cursor:pointer;display:inline-flex;align-items:center;gap:4px}' +
    '.du-b.on{border-color:rgba(255,122,24,.6);color:var(--orange)}' +
    '.qr-in{width:100%;background:var(--panel2);border:1px solid var(--line);color:var(--txt);border-radius:11px;padding:10px 12px;font:inherit;font-size:13px;outline:none}' + '.du-h{display:flex;align-items:center;gap:8px;margin-bottom:10px}.du-h b{flex:1;font-size:16px}';
  function css() {
    if (document.getElementById('duCss')) return;
    var s = document.createElement('style'); s.id = 'duCss'; s.textContent = CSS; document.head.appendChild(s);
    var f = document.createElement('style');
    f.textContent = '@font-face{font-family:"Amiri Quran";src:url("assets/fonts/quran.woff2") format("woff2");font-display:swap;font-weight:400}';
    document.head.appendChild(f);
  }

  function load() {
    if (D) return Promise.resolve(D);
    try { var c = localStorage.getItem('hs3:duaa'); if (c) { D = JSON.parse(c); return Promise.resolve(D); } } catch (e) {}
    return fetch('https://bwbwhhphdhupylewwfab.supabase.co/storage/v1/object/public/content/duaa/data.json?v=' + V, { cache: 'force-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (d) { D = d; try { localStorage.setItem('hs3:duaa', JSON.stringify(d)); } catch (e) {} return d; });
  }
  var PINNED = [43, 34, 35, 30, 26];
  function items() { return D ? D.items : []; }
  function catName(n) { var c = (D.cats || []).filter(function (x) { return x.n === n; })[0]; return c ? c.name : ''; }

  function itemHtml(it) {
    var fav = isFav(it.i);
    return '<div class="du-card" id="du-' + it.i + '">' +
      '<div class="du-txt">' + H.esc(it.t).replace(/\n\n/g, '<br><br>') + '</div>' +
      '<div class="du-src"><span>' + H.esc(D.source) + ' · ' + H.esc(catName(it.c)) + (it.r ? ' · رقم ' + H.esc(it.r) : '') + '</span>' +
      '<span class="du-btns">' +
      (it.a ? '<button class="du-b" onclick="HS3Duaa.play(\'' + it.i + '\')">' + H.icon('play') + ' تشغيل</button>' : '') +
      '<button class="du-b" onclick="HS3Duaa.copy(\'' + it.i + '\')">' + H.icon('copy') + ' نسخ</button>' +
      '<button class="du-b' + (fav ? ' on' : '') + '" onclick="HS3Duaa.fav(\'' + it.i + '\')">' + H.icon('bookmark') + ' ' + (fav ? 'محفوظ' : 'حفظ') + '</button>' +
      '</span></div></div>';
  }

  function indexHtml() {
    var q = (S.q || '').trim();
    if (q) {
      var norm = function (s) { return String(s).replace(/[\u064B-\u0652\u0670\u0640]/g, ''); };
      var hits = items().filter(function (it) { return norm(it.t).indexOf(norm(q)) >= 0 || norm(catName(it.c)).indexOf(norm(q)) >= 0; });
      return '<div class="du-h"><b>' + ' نتايج البحث (' + AR(hits.length) + ')</b><a class="btn ghost" href="#/duaa">كل الأبواب</a></div>' +
        (hits.length ? hits.slice(0, 120).map(itemHtml).join('') : '<div class="empty">مفيش دعاء بالكلمة دي</div>');
    }
    var favs = ls();
    var pin = items().filter(function (it) { return PINNED.indexOf(it.c) >= 0; });
    return '<div class="phead"><h2>' + H.icon('heart') + ' الأدعية والأذكار</h2><div class="sub">' + AR(items().length) + ' دعاء وذكر من «حصن المسلم»، لكل واحد بابه ورقمه في الكتاب</div></div>' +
      (favs.length ? '<div class="card" style="margin-bottom:12px"><div class="card-h"><h3>' + H.icon('bookmark') + ' المحفوظات (' + AR(favs.length) + ')</h3></div>' +
        items().filter(function (it) { return favs.indexOf(it.i) >= 0; }).map(itemHtml).join('') + '</div>' : '') +
      '<div class="card" style="margin-bottom:12px"><div class="card-h"><h3>' + H.icon('graduation-cap') + ' للمذاكرة والامتحان</h3></div>' +
      '<div class="xs mut" style="margin-bottom:8px">أدعية الهم والحزن، والكرب، والقلق، والاستخارة، واللي يستصعب عليه أمر</div>' +
      pin.map(itemHtml).join('') + '</div>' +
      '<div class="card"><div class="card-h"><h3>' + H.icon('layout-grid') + ' الأبواب</h3></div>' +
      '<input class="qr-in" id="duSearch" placeholder="ابحث في الأدعية أو الأبواب" oninput="HS3Duaa.search(this.value)" value="" style="margin-bottom:10px">' +
      '<div class="du-cats">' + D.cats.map(function (c) {
        return '<a class="du-c" href="#/duaa/' + c.n + '"><span class="du-n">' + AR(c.n) + '</span><span><span class="du-nm">' + H.esc(c.name) + '</span><span class="du-mt">' + AR(c.count) + ' دعاء</span></span></a>';
      }).join('') + '</div></div>';
  }

  function catHtml() {
    var list = items().filter(function (it) { return it.c === S.n; });
    return '<div class="du-h"><a class="iconbtn" href="#/duaa">' + H.icon('arrow-left') + '</a><b>' + H.esc(catName(S.n)) + '</b><span class="xs mut">' + AR(list.length) + ' دعاء</span></div>' +
      (list.length ? list.map(itemHtml).join('') : '<div class="empty">مفيش أدعية في الباب ده</div>');
  }

  function body() { return S.n ? catHtml() : indexHtml(); }
  function paint() {
    var m = $('duRoot'); if (!m) return;
    m.innerHTML = body();
    if (window.lucide && lucide.createIcons) try { lucide.createIcons(); } catch (e) {}
  }

  window.HS3Duaa = {
    async view(h) {
      H = h; css();
      try { await load(); } catch (e) {
        return '<div class="card"><div class="empty">' + H.esc(e.message || 'تعذر تحميل الأدعية') + '</div><button class="btn ghost" onclick="location.reload()">جرب تاني</button></div>';
      }
      var parts = String(location.hash || '').replace(/^#\/?/, '').split('/');
      S.n = parts[0] === 'duaa' && parts[1] ? parseInt(parts[1], 10) : 0;
      return '<div id="duRoot">' + body() + '</div>';
    },
    search(v) { S.q = v || ''; var m = $('duRoot'); if (m) { m.innerHTML = body(); try { if (window.lucide && lucide.createIcons) lucide.createIcons(); } catch (e) {} var i = $('duSearch'); if (i) { i.focus(); i.value = v; } } },
    fav(id) {
      var a = ls(), i = a.indexOf(id);
      if (i >= 0) a.splice(i, 1); else a.push(id);
      saveFav(a); paint();
    },
    copy(id) {
      var it = items().filter(function (x) { return x.i === id; })[0]; if (!it) return;
      var txt = it.t + '\n\n(' + D.source + ' · ' + catName(it.c) + ')';
      try {
        if (navigator.clipboard) navigator.clipboard.writeText(txt);
        else { var t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
        this.toast('اتنسخ');
      } catch (e) { this.toast('مش قادر أنسخ'); }
    },
    play(id) {
      var it = items().filter(function (x) { return x.i === id; })[0]; if (!it || !it.a) return;
      if (!AU) { AU = new Audio(); AU.preload = 'auto'; }
      if (curId === id && !AU.paused) { AU.pause(); curId = ''; return; }
      curId = id; AU.src = it.a;
      AU.play().catch(function () { window.HS3Duaa.toast('الصوت مش بيتحمّل'); });
    },
    toast(m) {
      try {
        var t = document.createElement('div'); t.textContent = m;
        t.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:130px;z-index:9500;background:#171008;border:1px solid rgba(255,122,24,.5);color:#f4f4f8;border-radius:12px;padding:9px 16px;font:700 12.5px Cairo,Tahoma,sans-serif;direction:rtl';
        document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2000);
      } catch (e) {}
    },
    _d: function () { return D; }
  };
})();
