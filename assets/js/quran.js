/* High School 3 — القرآن الكريم: مصحف كامل (نص عثماني)، ٤٢ قارئًا، تشغيل متصل بدون فجوات، ومشغّل بيكمل مع التنقل. */
(function () {
  'use strict';
  var H = { icon: function () { return ''; }, esc: function (s) { return String(s); } };
  var $ = function (id) { return document.getElementById(id); };
  var AR = function (n) { return Number(n).toLocaleString('ar-EG'); };
  var V = '20261205q';
  var EA = 'https://everyayah.com/data/';
  /* كل قارئ هنا اتأكدنا إن ملفاته الصوتية موجودة فعلاً على السيرفر (٦٢٣٦ آية لكل مصحف). */
  var RECS = [
    { id: 'Alafasy_128kbps', name: 'مشاري راشد العفاسي', alt: 'Alafasy_64kbps' },
    { id: 'Abdul_Basit_Murattal_192kbps', name: 'عبدالباسط عبدالصمد', alt: 'Abdul_Basit_Murattal_64kbps' },
    { id: 'Abdul_Basit_Mujawwad_128kbps', name: 'عبدالباسط عبدالصمد (مجوّد)' },
    { id: 'Minshawy_Murattal_128kbps', name: 'محمد صديق المنشاوي', alt: 'Menshawi_32kbps' },
    { id: 'Minshawy_Mujawwad_192kbps', name: 'محمد صديق المنشاوي (مجوّد)', alt: 'Minshawy_Mujawwad_64kbps' },
    { id: 'Minshawy_Teacher_128kbps', name: 'محمد صديق المنشاوي (المعلّم)' },
    { id: 'Husary_128kbps', name: 'محمود خليل الحصري', alt: 'Husary_64kbps' },
    { id: 'Husary_128kbps_Mujawwad', name: 'محمود خليل الحصري (مجوّد)', alt: 'Husary_Mujawwad_64kbps' },
    { id: 'Husary_Muallim_128kbps', name: 'محمود خليل الحصري (المعلّم)' },
    { id: 'MaherAlMuaiqly128kbps', name: 'ماهر المعليقي', alt: 'Maher_AlMuaiqly_64kbps' },
    { id: 'Abdurrahmaan_As-Sudais_192kbps', name: 'عبدالرحمن السديس', alt: 'Abdurrahmaan_As-Sudais_64kbps' },
    { id: 'Saood_ash-Shuraym_128kbps', name: 'سعود الشريم', alt: 'Saood_ash-Shuraym_64kbps' },
    { id: 'Abu_Bakr_Ash-Shaatree_128kbps', name: 'أبو بكر الشاطري', alt: 'Abu_Bakr_Ash-Shaatree_64kbps' },
    { id: 'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net', name: 'أحمد بن علي العجمي', alt: 'ahmed_ibn_ali_al_ajamy_128kbps' },
    { id: 'Hudhaify_128kbps', name: 'علي بن عبدالرحمن الحذيفي', alt: 'Hudhaify_64kbps' },
    { id: 'Muhammad_Ayyoub_128kbps', name: 'محمد أيوب', alt: 'Muhammad_Ayyoub_64kbps' },
    { id: 'Muhammad_Jibreel_128kbps', name: 'محمد جبريل', alt: 'Muhammad_Jibreel_64kbps' },
    { id: 'Yasser_Ad-Dussary_128kbps', name: 'ياسر الدوسري' },
    { id: 'Nasser_Alqatami_128kbps', name: 'ناصر القطامي' },
    { id: 'Abdullah_Basfar_192kbps', name: 'عبدالله بصفر', alt: 'Abdullah_Basfar_64kbps' },
    { id: 'Abdullaah_3awwaad_Al-Juhaynee_128kbps', name: 'عبدالله عواد الجهني' },
    { id: 'Ali_Hajjaj_AlSuesy_128kbps', name: 'علي حجاج السويسي' },
    { id: 'Ali_Jaber_64kbps', name: 'علي جابر' },
    { id: 'Ayman_Sowaid_64kbps', name: 'أيمن سويد' },
    { id: 'Fares_Abbad_64kbps', name: 'فارس عباد' },
    { id: 'Ghamadi_40kbps', name: 'سعد الغامدي' },
    { id: 'Hani_Rifai_192kbps', name: 'هاني الرفاعي', alt: 'Hani_Rifai_64kbps' },
    { id: 'Ibrahim_Akhdar_32kbps', name: 'إبراهيم الأخضر' },
    { id: 'Khaalid_Abdullaah_al-Qahtaanee_192kbps', name: 'خالد القحطاني' },
    { id: 'Muhammad_AbdulKareem_128kbps', name: 'محمد عبدالكريم' },
    { id: 'Muhsin_Al_Qasim_192kbps', name: 'محسن القاسم' },
    { id: 'Nabil_Rifa3i_48kbps', name: 'نبيل الرفاعي' },
    { id: 'Sahl_Yassin_128kbps', name: 'سهل ياسين' },
    { id: 'Salaah_AbdulRahman_Bukhatir_128kbps', name: 'صلاح بوخاطر' },
    { id: 'Salah_Al_Budair_128kbps', name: 'صلاح البدير' },
    { id: 'Yaser_Salamah_128kbps', name: 'ياسر سلامة' },
    { id: 'aziz_alili_128kbps', name: 'عزيز عليلي' },
    { id: 'khalefa_al_tunaiji_64kbps', name: 'خليفة الطنيجي' },
    { id: 'mahmoud_ali_al_banna_32kbps', name: 'محمود علي البنا' },
    { id: 'Ahmed_Neana_128kbps', name: 'أحمد نعينع' },
    { id: 'Akram_AlAlaqimy_128kbps', name: 'أكرم العلاقمي' },
    { id: 'Karim_Mansoori_40kbps', name: 'كريم منصوري' },
    { id: 'Abdullah_Matroud_128kbps', name: 'عبدالله المطرود' },
    { id: 'Mohammad_al_Tablaway_128kbps', name: 'محمد محمود الطبلاوي', alt: 'Mohammad_al_Tablaway_64kbps' },
    { id: 'Mustafa_Ismail_48kbps', name: 'مصطفى إسماعيل' },
    { id: 'Parhizgar_48kbps', name: 'شهريار پرهیزگار' },
    { id: 'warsh/warsh_Abdul_Basit_128kbps', name: 'عبدالباسط عبدالصمد (رواية ورش)' },
    { id: 'warsh/warsh_ibrahim_aldosary_128kbps', name: 'إبراهيم الدوسري (رواية ورش)' },
    { id: 'warsh/warsh_yassin_al_jazaery_64kbps', name: 'ياسين الجزائري (رواية ورش)' }
  ];
  var K = { rec: 'hs3:quran:rec', last: 'hs3:quran:last' };
  function ls(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsw(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var META = null, PARTS = {}, S = { n: 0, ayahs: null, busy: false, err: '' };

  /* ---------- styles ---------- */
  var PAT = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='30' height='30' viewBox='0 0 30 30'><g fill='none' stroke='%23d4a456' stroke-width='.6'><path d='M15 2.2l3.4 6.6 7.4-1.6-1.6 7.4 6.6 3.4-6.6 3.4 1.6 7.4-7.4-1.6L15 27.8l-3.4-6.6-7.4 1.6 1.6-7.4L-.8 15l6.6-3.4L4.2 4.2l7.4 1.6z'/></g></svg>\")";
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
    '.qr-in{width:100%;background:var(--panel2);border:1px solid var(--line);color:var(--txt);border-radius:11px;padding:10px 12px;font:inherit;font-size:13px;outline:none}.qr-in:focus{border-color:rgba(255,122,24,.6)}' +
    '.qr-recbtn{display:flex;align-items:center;gap:9px;width:100%;padding:9px 12px;border:1px solid var(--line);border-radius:12px;background:var(--panel2);color:var(--txt);font:inherit;cursor:pointer;text-align:right}' +
    '.qr-recbtn:hover{border-color:rgba(255,122,24,.5);background:var(--panel3)}' +
    '.qr-recbtn .qr-rb-ic{width:34px;height:34px;border-radius:10px;flex:0 0 auto;display:flex;align-items:center;justify-content:center;background:rgba(255,122,24,.12);color:var(--orange)}' +
    '.qr-recbtn .qr-rb-t{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.35}' +
    '.qr-recbtn .qr-rb-t i{font-style:normal;font-size:10.5px;color:var(--mut)}' +
    '.qr-recbtn .qr-rb-t b{font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.qr-sh{position:fixed;inset:0;z-index:9500;background:rgba(4,4,6,.62);backdrop-filter:blur(3px);display:flex;align-items:flex-end;justify-content:center;direction:rtl}' +
    '.qr-sh-card{width:100%;max-width:560px;max-height:82vh;display:flex;flex-direction:column;background:var(--panel,#12141a);border:1px solid var(--line);border-radius:18px 18px 0 0;padding:12px 12px 16px;box-shadow:0 -18px 50px rgba(0,0,0,.6)}' +
    '.qr-sh-h{display:flex;align-items:center;gap:8px;padding:2px 4px 10px;font-weight:800;font-size:15px}' +
    '.qr-sh-h .qr-sh-n{font-size:11px;font-weight:600;color:var(--mut);flex:1}' +
    '.qr-sh-x{width:30px;height:30px;border-radius:9px;border:1px solid var(--line);background:var(--panel2);color:var(--txt);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}' +
    '.qr-sh-in{width:100%;background:var(--panel2);border:1px solid var(--line);color:var(--txt);border-radius:11px;padding:10px 12px;font:inherit;font-size:13px;outline:none;margin-bottom:8px}' +
    '.qr-sh-list{overflow:auto;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column;gap:6px;padding-bottom:4px}' +
    '.qr-sh-item{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 13px;border:1px solid var(--line);border-radius:12px;background:var(--panel2);color:var(--txt);font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;text-align:right}' +
    '.qr-sh-item.on{border-color:var(--orange);background:rgba(255,122,24,.1);color:var(--orange)}' +
    '.qr-sh-item b{color:var(--orange)}' +
    '.qr-sh-empty{padding:16px;text-align:center;font-size:12.5px;color:var(--mut)}' +
    '.qr-sel{background:var(--panel2);border:1px solid var(--line);color:var(--txt);border-radius:10px;padding:7px 9px;font:inherit;font-size:12px;max-width:210px}' +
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
    '.qr-nav{display:flex;gap:4px;align-items:center}' +
    '.qr-nav a{width:34px;height:34px;border-radius:10px;border:1px solid var(--line);background:var(--panel2);color:var(--txt);display:flex;align-items:center;justify-content:center;text-decoration:none}' +
    '.qr-nav a.off{opacity:.3;pointer-events:none}' +
    '.qr-srch{margin-bottom:8px}' +
    '.qr-res{display:flex;flex-direction:column;gap:4px;margin-top:6px}' +
    '.qr-res a{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 11px;border:1px solid var(--line);border-radius:10px;background:var(--panel2);color:var(--txt);text-decoration:none;font-size:13px}' +
    '.qr-res a b{color:var(--orange);font-size:11px;font-weight:700}' +
    /* ---- مشغّل القرآن ---- */
    '#qrPlayer{position:fixed;left:10px;right:10px;bottom:12px;z-index:8000;direction:rtl;color:#f6f1e7;max-width:600px;margin:0 auto;' +
    'background:radial-gradient(130% 100% at 50% -10%,#221808 0%,#15100a 52%,#0c0906 100%);border:1px solid rgba(212,164,86,.5);border-radius:16px;' +
    'padding:7px 11px 9px;box-shadow:0 18px 46px -14px rgba(0,0,0,.95),inset 0 1px 0 rgba(255,224,170,.07)}' +
    '#qrPlayer:before{content:"";position:absolute;inset:4px;border:1px solid rgba(212,164,86,.16);border-radius:12px;pointer-events:none}' +
    '#qrPlayer .qp-pat{position:absolute;inset:0;border-radius:16px;overflow:hidden;pointer-events:none;opacity:.14;background-image:' + PAT + ';background-size:30px 30px}' +
    '#qrPlayer .qp-cart{display:flex;align-items:center;justify-content:center;gap:8px;font-family:"Amiri Quran",serif;font-size:15px;line-height:1.7;' +
    'color:#f2cb8f;position:relative;z-index:1;padding:0 0 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#qrPlayer .qp-cart .qp-d{width:5px;height:5px;background:#d4a456;transform:rotate(45deg);opacity:.9;flex:0 0 auto}' +
    '#qrPlayer .qp-cart .qp-line{flex:1;height:1px;background:linear-gradient(90deg,transparent,rgba(212,164,86,.45),transparent);max-width:60px}' +
    '#qrPlayer .qp-row{display:flex;align-items:center;gap:8px;position:relative;z-index:1;margin-top:2px}' +
    '#qrPlayer .qp-b{width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.045);border:1px solid rgba(212,164,86,.35);color:#f6f1e7;' +
    'display:flex;align-items:center;justify-content:center;cursor:pointer;flex:0 0 auto;padding:0}' +
    '#qrPlayer .qp-b:active{transform:scale(.94)}' +
    '#qrPlayer .qp-b.main{width:42px;height:42px;background:linear-gradient(135deg,#ff7a18,#ffb44f);border-color:transparent;color:#1a1005;' +
    'box-shadow:0 6px 16px -6px rgba(255,122,24,.9)}' +
    '#qrPlayer .qp-b svg{width:17px;height:17px;stroke-width:2.2}' +
    '#qrPlayer .qp-b.main svg{width:19px;height:19px}' +
    '#qrPlayer .qp-mid{flex:1;min-width:0;display:flex;align-items:center;gap:9px}' +
    '#qrPlayer .qp-star{position:relative;width:40px;height:40px;flex:0 0 auto;display:flex;align-items:center;justify-content:center}' +
    '#qrPlayer .qp-star:before,#qrPlayer .qp-star:after{content:"";position:absolute;inset:4px;border:1px solid rgba(212,164,86,.8);border-radius:2px}' +
    '#qrPlayer .qp-star:after{transform:rotate(45deg);border-color:rgba(212,164,86,.5)}' +
    '#qrPlayer .qp-star b{position:relative;z-index:1;font-family:Cairo,sans-serif;font-size:12px;font-weight:800;color:#ffbe72;line-height:1}' +
    '#qrPlayer .qp-txt{min-width:0;flex:1}' +
    '#qrPlayer .qp-ax{font-size:10.5px;color:#9d9585;font-weight:600;letter-spacing:.2px}' +
    '#qrPlayer .qp-rec{font-size:12.5px;font-weight:700;color:#f6f1e7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}' +
    '#qrPlayer .qp-rec .qp-eq{color:#ff8a2b;font-size:10px;margin-left:3px}' +
    '#qrPlayer .qp-x{width:26px;height:26px;border-radius:8px;background:transparent;border:0;color:#8a8272;cursor:pointer;flex:0 0 auto;display:flex;align-items:center;justify-content:center;padding:0}' +
    '#qrPlayer .qp-x svg{width:15px;height:15px}' +
    '#qrPlayer .qp-bar{margin-top:8px;height:2px;background:rgba(212,164,86,.16);border-radius:2px;overflow:hidden;position:relative;z-index:1}' +
    '#qrPlayer .qp-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ff7a18,#ffc978);transition:width .3s linear}' +
    '@media(max-width:860px){#qrPlayer{bottom:calc(66px + env(safe-area-inset-bottom));padding:6px 9px 8px}.qr-page{font-size:21px;line-height:2.2}.qr-grid{grid-template-columns:repeat(2,1fr)}}' +
    '@media(max-width:380px){#qrPlayer .qp-cart{font-size:13.5px}#qrPlayer .qp-b{width:32px;height:32px}#qrPlayer .qp-b.main{width:38px;height:38px}#qrPlayer .qp-star{width:36px;height:36px}}' +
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
  function norm(s) {
    return String(s == null ? '' : s)
      .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/\s+/g, ' ').trim().toLowerCase();
  }

  /* ---------- audio ---------- */
  /* عنصرين صوت بالتناوب: واحد شغال وواحد محمّل الآية الجاية، فالصوت بيكمل من غير فجوة. */
  var AU = { els: [], k: 0, q: [], i: -1, n: 0, playing: false, rec: null, err: '', fb: null, primed: false, dur: 0, pos: 0, loading: false };
  function rec() {
    var id = ls(K.rec, null), r = null;
    for (var i = 0; i < RECS.length; i++) if (RECS[i].id === id) { r = RECS[i]; break; }
    return r || RECS[0];
  }
  function setRec(id) { lsw(K.rec, id); AU.rec = null; AU.fb = null; var p = $('qrRec'); if (p) p.value = id; }
  function cur() { return AU.rec || rec(); }
  function pad3(x) { x = String(x); while (x.length < 3) x = '0' + x; return x; }
  function srcOf(g) {
    var n = AU.n, a = g - meta(n).start + 1;
    return EA + (AU.fb || cur().id) + '/' + pad3(n) + pad3(a) + '.mp3';
  }
  function mkEl(k) {
    var a = new Audio(); a.preload = 'auto'; a.__k = k;
    a.addEventListener('ended', function () { if (a.__k === AU.k) onEnded(); });
    a.addEventListener('playing', function () {
      if (a.__k !== AU.k) return;
      AU.playing = true; AU.loading = false; AU.err = ''; drawPlayer();
    });
    a.addEventListener('pause', function () {
      if (a.__k !== AU.k || a.ended) return;
      AU.playing = false; drawPlayer();
    });
    a.addEventListener('timeupdate', function () {
      if (a.__k !== AU.k) return;
      AU.pos = a.currentTime || 0; AU.dur = (a.duration && isFinite(a.duration)) ? a.duration : 0; tick();
      /* وصلنا لآخر الآية واللي بعدها محمّل: نبدأه فورًا عشان مفيش سكتة بين الآيتين */
      if (AU.playing && AU.dur > 2 && (AU.dur - AU.pos) <= 0.5 && AU.i + 1 < AU.q.length) {
        var nx = stn(), ng = AU.q[AU.i + 1];
        if (nx.__pre === ng && nx.getAttribute('src') && nx.readyState >= 3) {
          AU.k = 1 - AU.k; AU.i = AU.i + 1; AU.pos = 0; AU.dur = 0;
          var pp = nx.play(); if (pp && pp.catch) pp.catch(function () {});
          preload(AU.i + 1); highlight(ng); drawPlayer(); saveLast();
        }
      }
    });
    a.addEventListener('waiting', function () { if (a.__k === AU.k) { AU.loading = true; drawPlayer(); } });
    a.addEventListener('error', function () { if (a.__k === AU.k) onErr(); });
    return a;
  }
  function els() { if (!AU.els.length) { AU.els = [mkEl(0), mkEl(1)]; } return AU.els; }
  function act() { return els()[AU.k]; }
  function stn() { return els()[1 - AU.k]; }
  function prime() {
    if (AU.primed) return; AU.primed = true;
    try {
      var s = stn(), g = AU.q[AU.i];
      if (g == null) return;
      s.muted = true; s.src = srcOf(g);
      var p = s.play();
      if (p && p.then) p.then(function () { try { s.pause(); s.currentTime = 0; } catch (e) {} s.muted = false; })
        .catch(function () { s.muted = false; });
      else s.muted = false;
    } catch (e) {}
  }
  function preload(i) {
    var s = stn(), g = AU.q[i];
    if (g == null) { try { s.removeAttribute('src'); } catch (e) {} s.__pre = null; return; }
    if (s.__pre === g && s.getAttribute('src')) return;
    s.__pre = g;
    try { s.src = srcOf(g); s.load(); } catch (e) {}
  }
  function onEnded() {
    var n = AU.i + 1;
    if (n >= AU.q.length) { return nextSurah(); }
    AU.k = 1 - AU.k; AU.i = n;
    var a = act(), g = AU.q[n];
    AU.playing = true; AU.pos = 0; AU.dur = 0;
    var p = a.play();
    if (p && p.catch) p.catch(function () { AU.k = 1 - AU.k; AU.i = n - 1; playAt(n); });
    preload(n + 1);
    highlight(g); drawPlayer(); saveLast();
  }
  function onErr() {
    var g = AU.q[AU.i]; if (g == null) return;
    var r = cur();
    if (!AU.fb && r.alt) { AU.fb = r.alt; playAt(AU.i); return; }
    AU.fails = (AU.fails || 0) + 1;
    if (AU.fails <= 5 && AU.i + 1 < AU.q.length) { AU.fb = null; playAt(AU.i + 1); return; }
    AU.fails = 0;
    AU.err = 'الصوت مش بيتحمّل دلوقتي'; AU.playing = false; AU.loading = false; drawPlayer();
  }
  function playAt(i) {
    if (i < 0) i = 0;
    AU.fails = 0;
    if (i >= AU.q.length) return nextSurah();
    AU.i = i; AU.err = ''; AU.playing = true; AU.loading = true; AU.pos = 0; AU.dur = 0;
    var g = AU.q[i], a = act();
    a.src = srcOf(g);
    prime();
    var p = a.play();
    if (p && p.catch) p.catch(function () { AU.loading = false; AU.playing = false; drawPlayer(); });
    preload(i + 1);
    highlight(g); drawPlayer(); saveLast();
  }
  function nextSurah() {
    var n = AU.n + 1;
    if (n > 114) { stop(); return; }
    loadSurah(n).then(function (ay) {
      AU.n = n; AU.q = ay.map(function (x) { return gNum(n, x[0]); });
      AU.rec = rec(); AU.fb = null;
      playAt(0);
      follow(n, ay);
    }).catch(function () { stop(); });
  }
  /* لو شاشة القراءة مفتوحة، تتنقل مع الصوت للسورة الجديدة */
  function follow(n, ay) {
    if (!S.n || S.n === n) return;
    S.n = n; S.ayahs = ay; S.q = '';
    try { paint(); } catch (e) {}
    try { history.replaceState(null, '', '#/quran/' + n); } catch (e) {}
  }
  function stop() {
    if (AU.els.length) {
      for (var i = 0; i < AU.els.length; i++) { try { AU.els[i].pause(); } catch (e) {} }
    }
    AU.playing = false; AU.loading = false; AU.i = -1; AU.pos = 0; AU.dur = 0; AU.fb = null;
    highlight(null); drawPlayer();
  }
  function toggle() {
    if (AU.playing) { try { act().pause(); } catch (e) {} }
    else if (AU.i >= 0) { AU.playing = true; var p = act().play(); if (p && p.catch) p.catch(function () { AU.playing = false; drawPlayer(); }); drawPlayer(); }
    else if (AU.q.length) playAt(0);
  }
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

  /* ---------- مشغّل القرآن ---------- */
  function tick() {
    var bar = document.querySelector('#qrPlayer .qp-bar i');
    if (!bar) return;
    var pct = AU.dur ? Math.min(100, AU.pos / AU.dur * 100) : 0;
    bar.style.width = pct.toFixed(1) + '%';
  }
  function drawPlayer() {
    var box = $('qrPlayer');
    if (!AU.playing && !AU.loading && AU.i < 0) { if (box) box.remove(); return; }
    if (!box) {
      box = document.createElement('div'); box.id = 'qrPlayer'; box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'مشغّل القرآن');
      document.body.appendChild(box);
    }
    var n = AU.n, m = meta(n);
    var g = AU.q[AU.i], a = g != null ? g - meta(n).start + 1 : 1;
    var total = m ? m.ayahs : 0;
    var nm = m ? m.name : '';
    var r = cur();
    box.innerHTML =
      '<div class="qp-pat"></div>' +
      '<div class="qp-cart"><span class="qp-d"></span><span class="qp-line"></span>' +
      '<span class="qp-sn">' + (nm ? 'سورة ' + H.esc(nm) : 'القرآن الكريم') + '</span>' +
      '<span class="qp-line"></span><span class="qp-d"></span></div>' +
      '<div class="qp-row">' +
      '<button class="qp-b" onclick="HS3Quran.prev()" aria-label="الآية السابقة">' + H.icon('chevron-right') + '</button>' +
      '<button class="qp-b main" onclick="HS3Quran.toggle()" aria-label="' + (AU.playing ? 'إيقاف مؤقت' : 'تشغيل') + '">' + H.icon(AU.playing ? 'pause' : 'play') + '</button>' +
      '<button class="qp-b" onclick="HS3Quran.next()" aria-label="الآية التالية">' + H.icon('chevron-left') + '</button>' +
      '<div class="qp-mid">' +
      '<div class="qp-star"><b>' + AR(a) + '</b></div>' +
      '<div class="qp-txt">' +
      '<div class="qp-ax">آية ' + AR(a) + (total ? ' من ' + AR(total) : '') + '</div>' +
      '<div class="qp-rec">' + (AU.err ? H.esc(AU.err) : H.esc(r.name)) + (AU.playing && !AU.err ? '<span class="qp-eq">●</span>' : '') + '</div>' +
      '</div></div>' +
      '<button class="qp-x" onclick="HS3Quran.close()" aria-label="إغلاق المشغّل">' + H.icon('x') + '</button>' +
      '</div>' +
      '<div class="qp-bar"><i></i></div>';
    tick();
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
    var nq = norm(q);
    var list = META.surahs.filter(function (s) {
      if (!q) return true;
      if (/^\d+$/.test(q)) return String(s.n).indexOf(q) === 0;
      return norm(s.name).indexOf(nq) >= 0 || norm(s.en).indexOf(nq) >= 0;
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

  function recOptions(r) {
    return RECS.map(function (x) { return '<option value="' + x.id + '"' + (x.id === r.id ? ' selected' : '') + '>' + H.esc(x.name) + '</option>'; }).join('');
  }

  function recBtn(r) {
    return '<button class="qr-recbtn" onclick="HS3Quran.pickRec()" aria-label="تغيير القارئ">' +
      '<span class="qr-rb-ic">' + H.icon('mic') + '</span>' +
      '<span class="qr-rb-t"><i>القارئ</i><b>' + H.esc(r.name) + '</b></span>' +
      H.icon('chevron-down') + '</button>';
  }
  function sheetItems(q, r) {
    var q2 = String(q || '').trim();
    var out = RECS.filter(function (x) { return !q2 || x.name.indexOf(q2) >= 0; });
    if (!out.length) return '<div class="qr-sh-empty">مفيش قارئ بالاسم ده</div>';
    return out.map(function (x) {
      return '<button class="qr-sh-item' + (x.id === r.id ? ' on' : '') + '" onclick="HS3Quran.chooseRec(\'' + x.id + '\')">' +
        '<span>' + H.esc(x.name) + '</span>' + (x.id === r.id ? '<b>✓</b>' : '') + '</button>';
    }).join('');
  }
  function openRecSheet() {
    if ($('qrSheet')) return;
    var r = cur();
    var d = document.createElement('div');
    d.id = 'qrSheet'; d.className = 'qr-sh';
    d.innerHTML = '<div class="qr-sh-card">' +
      '<div class="qr-sh-h"><b>اختار القارئ</b><span class="qr-sh-n">' + AR(RECS.length) + ' قارئ</span>' +
      '<button class="qr-sh-x" onclick="HS3Quran.closeRec()" aria-label="إغلاق">' + '✕' + '</button></div>' +
      '<input class="qr-sh-in" id="qrShIn" placeholder="ابحث باسم القارئ" autocomplete="off" oninput="HS3Quran.filterRec(this.value)">' +
      '<div class="qr-sh-list" id="qrShList">' + sheetItems('', r) + '</div></div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (e) { if (e.target === d) closeRecSheet(); });
    setTimeout(function () { var i = $('qrShIn'); if (i) try { i.focus(); } catch (e) {} }, 60);
  }
  function closeRecSheet() { var d = $('qrSheet'); if (d) d.remove(); }
  function filterRec(q) { var l = $('qrShList'); if (l) l.innerHTML = sheetItems(q, cur()); }
  function chooseRec(id) { setRec(id); closeRecSheet(); paint(); if (AU.i >= 0) playAt(AU.i); }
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
      recBtn(r) +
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
    var navPrev = n > 1
      ? '<a href="#/quran/' + (n - 1) + '" onclick="HS3Quran.jump(' + (n - 1) + ')" aria-label="السورة السابقة" title="السورة السابقة">' + H.icon('chevron-right') + '</a>'
      : '<a class="off" aria-hidden="true">' + H.icon('chevron-right') + '</a>';
    var navNext = n < 114
      ? '<a href="#/quran/' + (n + 1) + '" onclick="HS3Quran.jump(' + (n + 1) + ')" aria-label="السورة التالية" title="السورة التالية">' + H.icon('chevron-left') + '</a>'
      : '<a class="off" aria-hidden="true">' + H.icon('chevron-left') + '</a>';
    return '<div class="qr-top">' +
      '<a class="iconbtn" href="#/quran" aria-label="كل السور">' + H.icon('arrow-left') + '</a>' +
      '<div class="qr-h">' + H.esc(m.name) + '<small>سورة ' + AR(n) + ' · ' + (m.type === 'Meccan' ? 'مكية' : 'مدنية') + ' · ' + AR(m.ayahs) + ' آية</small></div>' +
      '<div class="qr-nav">' + navPrev + navNext + '</div>' +
      '<button class="btn primary" onclick="HS3Quran.playSurah(' + n + ',1)">' + H.icon('play') + ' من الأول</button>' +
      recBtn(r) +
      '</div>' +
      '<div class="qr-srch"><input class="qr-in" id="qrSearch2" placeholder="ابحث باسم سورة تانية" oninput="HS3Quran.search2(this.value)" autocomplete="off"><div id="qrList2" class="qr-res"></div></div>' +
      (last && last.n === n ? '<div class="notice" style="margin-bottom:8px">' + H.icon('bookmark') + ' وقفت عند آية ' + AR(last.a) + ' <a class="link" href="#" onclick="HS3Quran.goTo(' + last.a + ');return false">روح ليها</a></div>' : '') +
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
    pickRec: openRecSheet, closeRec: closeRecSheet, filterRec: filterRec, chooseRec: chooseRec,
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
    search2(v) {
      var box = $('qrList2'); if (!box) return;
      var q = norm(v || '');
      if (!q) { box.innerHTML = ''; return; }
      var hits = META.surahs.filter(function (s) {
        if (/^\d+$/.test(q)) return String(s.n).indexOf(q) === 0;
        return norm(s.name).indexOf(q) >= 0 || norm(s.en).indexOf(q) >= 0;
      }).slice(0, 8);
      box.innerHTML = hits.length ? hits.map(function (s) {
        return '<a href="#/quran/' + s.n + '" onclick="HS3Quran.jump(' + s.n + ')"><span>' + AR(s.n) + ' · ' + H.esc(s.name) + '</span><b>' + AR(s.ayahs) + ' آية</b></a>';
      }).join('') : '<div class="xs mut" style="padding:6px 2px">مفيش سورة بالاسم ده</div>';
    },
    jump(n) {
      if (!AU.playing) return;
      this.playSurah(n, 1);
    },
    setRec(id) {
      setRec(id);
      if (AU.i >= 0) playAt(AU.i);
    },
    playSurah(n, from) {
      AU.fb = null;
      loadSurah(n).then(function (ay) {
        AU.n = n; AU.q = ay.map(function (x) { return gNum(n, x[0]); }); AU.rec = rec();
        playAt(Math.max(0, (from || 1) - 1));
      });
    },
    tap(a) {
      var n = S.n; if (!n) return;
      AU.fb = null;
      if (AU.n !== n) { this.playSurah(n, a); return; }
      var i = a - 1;
      if (AU.i === i && AU.playing) { toggle(); return; }
      playAt(i);
    },
    toggle: toggle,
    next() { if (AU.i + 1 < AU.q.length) playAt(AU.i + 1); else nextSurah(); },
    prev() { if (AU.i > 0) playAt(AU.i - 1); },
    close() { stop(); },
    goTo(a) {
      var el = document.querySelector('.qr-a[data-a="' + a + '"]');
      if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    },
    refreshWird() { if (!S.n) paint(); },
    _state: { get meta() { return META; }, AU: AU, recs: RECS }
  };
})();
