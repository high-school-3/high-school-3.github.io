/* ============================================================
   High School 3 — التطبيق
   ============================================================ */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = (n) => Number(n || 0).toLocaleString('en-US');
  const CFG = window.HS3_CONFIG || {};
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const charts = {};
  let EX = null;           // الامتحان الحالي
  let LAST = null;         // آخر نتيجة
  let JUST_SUBMITTED = ''; // 'exam' | 'practice' بعد التسليم مباشرة
  let TUTOR = [];          // محادثة المدرس الذكي
  let booted = false;

  const fmtDate = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const icon = (n, cls) => `<i data-lucide="${n}"${cls ? ` class="${cls}"` : ''}></i>`;
  const paint = () => { if (window.lucide) window.lucide.createIcons(); };

  /* ---------- theme ---------- */
  function theme() { return document.documentElement.dataset.theme || 'dark'; }
  function setTheme(t) {
    if (t === 'system') t = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem('hs3:theme', t); } catch (e) {}
    render();
  }
  function toggleTheme() { setTheme(theme() === 'dark' ? 'light' : 'dark'); }

  /* ---------- router ---------- */
  function go(p) { location.hash = '#/' + String(p).replace(/^#?\/?/, ''); }
  function route() {
    const rawHash = location.hash;
    if (/type=recovery/.test(rawHash) || /^#\/?reset\b/.test(rawHash)) return { name: 'reset', param: '' };
    const raw = rawHash.replace(/^#\/?/, '') || 'home';
    const parts = raw.split('/');
    return { name: parts[0] || 'home', param: parts[1] || '' };
  }

  /* ---------- app shell ---------- */
  const NAV = [
    ['home', 'الرئيسية', 'home'],
    ['exams', 'الامتحانات', 'file-text'],
    ['bank', 'بنك الأسئلة', 'library-big'],
    ['analysis', 'التحليل والإحصائيات', 'trending-up'],
    ['schedule', 'جدول المذاكرة', 'calendar-days'],
    ['chat', 'المحادثة', 'message-circle'],
    ['mistakes', 'مراجعة الأخطاء', 'rotate-ccw'],
    ['tutor', 'المدرس الذكي', 'bot'],
    ['calc', 'الآلة الحاسبة', 'calculator'],
    ['leaderboard', 'لوحة الترتيب', 'trophy'],
    ['library', 'المكتبة التعليمية', 'book-open'],
    ['settings', 'الإعدادات', 'settings']
  ];

  function shell(active, content) {
    const p = Store.profile || {};
    const name = p.full_name || (Store.user && Store.user.name) || 'طالب';
    const xp = p.xp || 0;
    const level = Math.max(1, Math.floor(xp / 500) + 1);
    return `
    <div class="shell">
      <header class="topbar">
        <button class="iconbtn hamb" onclick="App.toggleNav()" aria-label="القائمة">${icon('menu')}</button>
        <div class="brand"><span class="cap">${icon('graduation-cap')}</span>
          <div>High School 3<small>Complete Study Platform</small></div></div>
        <div class="tb-user">
          <div class="lvl">${icon('crown')}<span>المستوى ${level}</span></div>
          <div class="xp">${icon('star')}<span class="num">${nf(xp)} XP</span></div>
          <button class="iconbtn" onclick="App.notify()" aria-label="الإشعارات">${icon('bell')}<span class="dot" id="notifDot" style="display:none">0</span></button>
          <button class="iconbtn" onclick="App.toggleTheme()" aria-label="الوضع الليلي">${icon(theme() === 'dark' ? 'sun' : 'moon')}</button>
          <div class="avatar" onclick="App.go('account')" title="${esc(name)}">${avatarImg(p.avatar_url, Store.user && Store.user.id)}</div>
        </div>
      </header>
      <aside class="sidebar" id="sidebar">
        ${NAV.map(([k, t, ic]) => `<a class="nav ${active === k ? 'on' : ''}" href="#/${k}" onclick="App.closeNav()">${icon(ic)}<span>${t}</span>${k === 'mistakes' ? '<span class="badge-mini">جديد</span>' : ''}</a>`).join('')}
        <button class="side-user" onclick="App.go('settings')" title="إعدادات الحساب">
          <span class="su-av">${avatarImg(p.avatar_url, Store.user && Store.user.id)}</span>
          <span class="su-info"><b>${esc(name)}</b><span class="su-handle">@${esc(p.username || 'student')}</span></span>
          ${icon('settings')}
        </button>
      </aside>
      <main class="main" id="view">${content}</main>
      <footer class="foot">
        <span>© 2026 High School 3</span>
        <a href="#/library">الدعم الفني</a><span>·</span>
        <a href="#/settings">الشروط والأحكام</a><span>·</span>
        <a href="#/settings">سياسة الخصوصية</a>
        <span style="margin-inline:auto;color:var(--mut)">High School 3 · نحو التفوق</span>
        <div class="socials">${icon('facebook')}${icon('youtube')}${icon('send')}${icon('twitter')}</div>
      </footer>
    </div>
    <nav class="mobnav">
      ${[['home', 'الرئيسية', 'home'], ['exams', 'الامتحانات', 'file-text'], ['bank', 'الأسئلة', 'library-big'], ['analysis', 'إحصائيات', 'trending-up'], ['tutor', 'المدرس', 'bot']]
        .map(([k, t, ic]) => `<a href="#/${k}" class="${active === k ? 'on' : ''}">${icon(ic)}<span>${t}</span></a>`).join('')}
    </nav>`;
  }

  /* ---------- charts (lazy) ---------- */
  const CHARTLIB = { loaded: false, loading: null };
  let CALC_LOADED = null;
  function loadCalc() {
    if (window.HS3Calc) return Promise.resolve();
    if (CALC_LOADED) return CALC_LOADED;
    CALC_LOADED = new Promise((res, rej) => {
      const sc = document.createElement('script');
      sc.src = 'assets/js/calc.js?v=2';
      sc.onload = () => res();
      sc.onerror = () => { CALC_LOADED = null; rej(new Error('calc failed')); };
      document.head.appendChild(sc);
    });
    return CALC_LOADED;
  }

  function loadChart() {
    if (CHARTLIB.loaded) return Promise.resolve();
    if (CHARTLIB.loading) return CHARTLIB.loading;
    CHARTLIB.loading = new Promise((res, rej) => {
      const sc = document.createElement('script');
      sc.src = 'assets/vendor/chart.umd.js?v=1';
      sc.onload = () => { CHARTLIB.loaded = true; res(); };
      sc.onerror = () => { CHARTLIB.loading = null; rej(new Error('chart lib failed')); };
      document.head.appendChild(sc);
    });
    return CHARTLIB.loading;
  }
  function lineChart(id, labels, data, opts) {
    const el = document.getElementById(id); if (!el || !window.Chart) return;
    if (charts[id]) charts[id].destroy();
    const ctx = el.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 190);
    g.addColorStop(0, 'rgba(255,122,24,.42)'); g.addColorStop(1, 'rgba(255,122,24,0)');
    charts[id] = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          data, borderColor: '#ff7a18', borderWidth: 2.5, fill: true, backgroundColor: g,
          tension: .38, pointBackgroundColor: '#ff9d2e', pointBorderColor: '#1a1a24',
          pointBorderWidth: 2, pointRadius: 4, pointHoverRadius: 6
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, animation: { duration: 700 },
        plugins: { legend: { display: false }, tooltip: { backgroundColor: '#1b1b27', borderColor: 'rgba(255,122,24,.4)', borderWidth: 1, padding: 10, displayColors: false, callbacks: { label: (c) => c.parsed.y + '%' } } },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#8b8b9e', font: { size: 10, family: 'Cairo' } }, border: { display: false } },
          y: { min: 0, max: 100, ticks: { color: '#8b8b9e', font: { size: 10, family: 'Inter' }, stepSize: 25, callback: v => v + '%' }, grid: { color: 'rgba(255,255,255,.05)' }, border: { display: false } }
        }
      }
    });
  }

  /* ---------- home ---------- */
  async function viewHome() {
    const [res, mistakes, plan] = await Promise.all([Store.myResults(), Store.myMistakes(), Store.getPlan(iso(new Date()), iso(new Date()))]);
    const subs = Store.content().subjects;
    const avg = res.length ? Math.round(res.reduce((a, r) => a + Number(r.percent || 0), 0) / res.length) : 0;
    const best = res.length ? Math.max(...res.map(r => Number(r.percent || 0))) : 0;
    const correct = res.reduce((a, r) => a + Number(r.score || 0), 0);
    const wrong = res.reduce((a, r) => a + (Number(r.total || 0) - Number(r.score || 0)), 0);
    const hours = (res.reduce((a, r) => a + Number(r.seconds || 0), 0) / 3600);
    const per = subs.map(s => {
      const rs = res.filter(r => r.subject === s.slug);
      return { s, p: rs.length ? Math.round(rs.reduce((a, r) => a + Number(r.percent || 0), 0) / rs.length) : 0, n: rs.length };
    });
    const today = new Date();
    const items = plan.length ? plan[0].items || [] : [];
    const doneN = items.filter(i => i.done).length;
    const planPct = items.length ? Math.round(doneN / items.length * 100) : 0;
    const recent = res.slice(0, 4);

    const html = `
      ${Store.isCloud ? '' : `<div class="notice" style="margin-bottom:14px">${icon('info')}<div><b>وضع تجريبي:</b> الحسابات والنتائج محفوظة على المتصفح ده فقط. لتفعيل الحسابات السحابية والمدرس الذكي اربط Supabase (التفاصيل في README).</div></div>`}
      <section class="hero">
        <div class="hero-art">${heroArt()}</div>
        <div class="hero-txt">
          <h1>مرحبًا بك في <em>High School 3</em></h1>
          <p>منصتك الشاملة لمذاكرة الثانوية العامة وتحقيق أعلى الدرجات</p>
          <button class="btn primary lg" onclick="App.go('exams')">${icon('play')} ابدأ الآن</button>
          <div class="tag">مذاكرة أذكى .. مستقبل أفضل</div>
        </div>
      </section>

      <section class="quick">
        <div class="qcard o" onclick="App.go('exams')"><div class="ic">${icon('file-text')}</div><div><h4>الامتحانات التدريبية</h4><p>اختبر نفسك الآن</p></div><span class="arw">${icon('arrow-left')}</span></div>
        <div class="qcard b" onclick="App.go('bank')"><div class="ic">${icon('library-big')}</div><div><h4>بنك الأسئلة</h4><p>كل الأسئلة في مكان واحد</p></div><span class="arw">${icon('arrow-left')}</span></div>
        <div class="qcard g" onclick="App.go('analysis')"><div class="ic">${icon('bar-chart-3')}</div><div><h4>تحليل مستواك</h4><p>اعرف نقاط قوتك وضعفك</p></div><span class="arw">${icon('arrow-left')}</span></div>
        <div class="qcard p" onclick="App.go('leaderboard')"><div class="ic">${icon('trophy')}</div><div><h4>لوحة الترتيب</h4><p>نافس وحقق المركز الأول</p></div><span class="arw">${icon('arrow-left')}</span></div>
      </section>

      <section class="dash" style="margin-top:14px">
        <div class="card">
          <div class="card-h"><h3>${icon('target')} نسبة النجاح العامة</h3><span class="link">${icon('trending-up')}</span></div>
          <div class="row" style="gap:16px">
            <div class="ring" style="--p:${avg};--c:${avg >= 70 ? '#22c55e' : avg >= 50 ? '#f59e0b' : '#ff7a18'}"><div>${avg}%<small>متوسطك</small></div></div>
            <div class="legend">
              ${per.map(x => `<div class="li"><span class="dotc" style="background:${x.s.color}"></span>${esc(x.s.short)}<b>${x.n ? x.p + '%' : '—'}</b></div>`).join('')}
            </div>
          </div>
          <div class="sm mut" style="margin-top:12px">${res.length ? `أعلى نتيجة <b style="color:var(--txt)" class="num">${best}%</b> · عدد الامتحانات <b style="color:var(--txt)" class="num">${res.length}</b>` : 'لسه محلتش أي امتحان، ابدأ بأول نموذج.'}</div>
        </div>

        <div class="card">
          <div class="card-h"><h3>${icon('activity')} تطور مستواك</h3><span class="link" onclick="App.go('analysis')">التفاصيل ${icon('arrow-left')}</span></div>
          ${res.length ? '<div class="chart-box"><canvas id="homeChart"></canvas></div>' : `<div class="empty">${icon('line-chart')}<div>لسه مفيش نتائج. حل أول امتحان وشوف تطورك هنا.</div><button class="btn sm primary" style="margin-top:10px" onclick="App.go('exams')">ابدأ امتحان</button></div>`}
        </div>

        <div class="card">
          <div class="card-h"><h3>${icon('zap')} معلومات سريعة</h3></div>
          <div class="statline"><span class="ic">${icon('file-check')}</span>عدد الامتحانات<b>${nf(res.length)}</b></div>
          <div class="statline"><span class="ic">${icon('check-circle-2')}</span>إجابات صحيحة<b>${nf(correct)}</b></div>
          <div class="statline"><span class="ic">${icon('x-circle')}</span>إجابات خاطئة<b>${nf(wrong)}</b></div>
          <div class="statline"><span class="ic">${icon('clock')}</span>وقت المذاكرة<b>${hours >= 1 ? hours.toFixed(1) + 'h' : Math.round(hours * 60) + 'm'}</b></div>
        </div>
      </section>

      <section class="dash" style="margin-top:14px">
        <div class="card">
          <div class="card-h"><h3>${icon('clock-3')} آخر الأنشطة</h3><span class="link" onclick="App.go('analysis')">عرض الكل ${icon('arrow-left')}</span></div>
          ${recent.length ? recent.map(r => {
            const s = Store.subject(r.subject) || { short: 'امتحان', color: '#ff7a18' };
            return `<div class="act"><span class="ic" style="background:${s.color}22;color:${s.color}">${icon('file-text')}</span>
              <span>${esc(Store.exam(r.exam_id) ? Store.exam(r.exam_id).title : 'امتحان')} · ${esc(s.short)}</span>
              <span class="t">${rel(r.created_at)}</span></div>`;
          }).join('') : `<div class="empty">${icon('inbox')}<div>مفيش نشاط لسه</div></div>`}
        </div>

        <div class="card">
          <div class="card-h"><h3>${icon('book-open')} المواد الدراسية</h3><span class="link" onclick="App.go('bank')">بنك الأسئلة ${icon('arrow-left')}</span></div>
          <div class="subj">
            ${subs.map(s => {
              const n = Store.questionsOfSubject(s.slug).length;
              return `<div class="subj-tile" onclick="App.go('bank/${s.slug}')">
                <div class="ic" style="background:linear-gradient(145deg,${s.color},${s.color}aa)">${icon(s.icon || 'book')}</div>
                <b>${esc(s.short)}</b><span>${n} سؤال</span></div>`;
            }).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-h"><h3>${icon('calendar-check')} جدول المذاكرة اليومي</h3><span class="link" onclick="App.go('schedule')">${icon('plus')} إضافة</span></div>
          <div class="row sp" style="margin-bottom:10px"><span class="chip on">${DAYS[today.getDay()]} ${fmtDate(today)}</span><span class="sm mut">${doneN}/${items.length} مكتمل</span></div>
          ${items.length ? items.slice(0, 4).map(i => `<div class="act"><span class="ic" style="background:${(Store.subject(i.subject) || {}).color || '#ff7a18'}22;color:${(Store.subject(i.subject) || {}).color || '#ff7a18'}">${icon(i.done ? 'check-circle-2' : 'circle')}</span>
            <span style="${i.done ? 'text-decoration:line-through;opacity:.6' : ''}">${esc(i.title)}</span><span class="t">${esc(i.time || '')}</span></div>`).join('')
            : `<div class="empty">${icon('calendar-plus')}<div>ابدأ بجدولة أول جلسة</div><button class="btn sm primary" style="margin-top:10px" onclick="App.go('schedule')">أضف جلسة</button></div>`}
          <div class="bar" style="margin-top:12px"><i style="width:${planPct}%"></i></div>
          <div class="row sp sm mut" style="margin-top:6px"><span>${planPct}%</span><span>إنجاز اليوم</span></div>
        </div>
      </section>`;
    return html;
  }

  function rel(t) {
    const d = new Date(t || Date.now()); const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return 'الآن';
    if (diff < 3600) return `منذ ${Math.round(diff / 60)} دقيقة`;
    if (diff < 86400) return `منذ ${Math.round(diff / 3600)} ساعة`;
    if (diff < 172800) return 'أمس';
    return fmtDate(d);
  }

  function heroArt() {
    return `<svg viewBox="0 0 220 170" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="hg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb056"/><stop offset="1" stop-color="#ff5c00"/></linearGradient>
        <linearGradient id="hg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a1a"/><stop offset="1" stop-color="#1c1409"/></linearGradient>
      </defs>
      <ellipse cx="112" cy="150" rx="70" ry="9" fill="#ff7a18" opacity=".16"/>
      <g stroke="url(#hg)" stroke-width="1.6" fill="url(#hg2)">
        <rect x="46" y="112" width="132" height="17" rx="5"/>
        <rect x="56" y="94" width="112" height="17" rx="5"/>
        <rect x="66" y="76" width="92" height="17" rx="5"/>
      </g>
      <g fill="url(#hg)" opacity=".95">
        <path d="M112 20 L176 48 L112 76 L48 48 Z"/>
        <path d="M112 76 L112 92 L96 92 L96 74 Z" opacity=".7"/>
      </g>
      <path d="M176 48 L176 78" stroke="#ff7a18" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="176" cy="82" r="4.6" fill="#ffc53d"/>
      <g opacity=".5" stroke="#ff9d2e" stroke-width="1.2">
        <path d="M40 30 l6 6 M46 30 l-6 6"/><path d="M186 108 l5 5 M191 108 l-5 5"/>
      </g>
    </svg>`;
  }

  /* ---------- bank ---------- */
  async function viewBank(param) {
    const subs = Store.content().subjects;
    const active = param || 'all';
    const chapters = active === 'all'
      ? subs.flatMap(s => Store.chaptersOf(s.slug).map(c => ({ c, s })))
      : Store.chaptersOf(active).map(c => ({ c, s: Store.subject(active) }));
    return `
      <div class="phead"><h2>${icon('library-big')} بنك الأسئلة</h2>
        <div class="sub">اختر المادة والفصل وابدأ حل الأسئلة</div></div>
      <div class="tabs" style="margin-bottom:16px">
        <a class="tab ${active === 'all' ? 'on' : ''}" href="#/bank">الكل</a>
        ${subs.map(s => `<a class="tab ${active === s.slug ? 'on' : ''}" href="#/bank/${s.slug}">${esc(s.name)}</a>`).join('')}
      </div>
      <div class="grid g3">
        ${chapters.map(({ c, s }) => {
          const qs = Store.questionsOfChapter(c.id);
          return `<div class="bank-card">
            <div class="top"><div class="ic" style="background:linear-gradient(145deg,${s.color},${s.color}aa)">${icon(s.icon || 'book')}</div>
              <div><h4>${esc(c.title)}</h4><div class="meta">${icon('file-question')} ${qs.length} سؤال</div></div></div>
            <div class="bar"><i style="width:${qs.length ? 100 : 0}%;background:linear-gradient(90deg,${s.color},${s.color}99)"></i></div>
            <div class="row sp"><span class="chip">${esc(s.short)}</span>
              <button class="btn sm primary" ${qs.length ? '' : 'disabled'} onclick="App.startPractice('${c.id}')">ابدأ الحل ${icon('arrow-left')}</button></div>
          </div>`;
        }).join('')}
      </div>`;
  }

  /* ---------- exams ---------- */
  async function viewExams() {
    const subs = Store.content().subjects;
    const res = await Store.myResults();
    const today = iso(new Date());
    const dailyDone = res.some(r => r.exam_id === 'daily-' + today);
    const mistakes = await Store.myMistakes();
    const pausedAttempts = Store.isCloud ? await Store.myAttempts() : [];
    return `
      <div class="phead"><h2>${icon('file-text')} الامتحانات</h2><div class="sub">نماذج تدريبية، تحدّي يومي، وامتحان لنقاط ضعفك</div></div>
      ${pausedAttempts.length ? `<div class="card" style="margin-bottom:16px;border-color:rgba(255,122,24,.45)">
        <div class="card-h"><h3>${icon('clock')} امتحانات متوقفة مؤقتًا</h3><span class="chip">${pausedAttempts.length}</span></div>
        ${pausedAttempts.map(a => {
          const mins = Math.floor((a.left_seconds || 0) / 60), secs = (a.left_seconds || 0) % 60;
          const hoursLeft = Math.max(0, 8 - Math.floor((Date.now() - new Date(a.paused_at).getTime()) / 3600000));
          const answeredCount = Object.keys(a.answers || {}).length;
          return `<div class="row sp wrap" style="gap:10px;padding:10px 0;border-top:1px solid var(--line)">
            <div><b style="font-size:14px">${esc(a.title || 'امتحان')}</b>
              <div class="xs mut">${answeredCount} إجابة محفوظة · متبقي ${mins}:${String(secs).padStart(2, '0')} · التسليم التلقائي خلال ~${hoursLeft} ساعة</div></div>
            <div class="row" style="gap:8px">
              <button class="btn sm primary" onclick="App.resumeAttempt('${a.id}')">${icon('play')} استكمال</button>
              <button class="btn sm ghost" onclick="App.discardAttempt('${a.id}')">${icon('trash-2')} حذف</button>
            </div></div>`;
        }).join('')}</div>` : ''}
      <div class="grid g2" style="margin-bottom:16px">
        <div class="card exam-card">
          <div class="strip" style="background:linear-gradient(180deg,#ff9d2e,#ff5c00)"></div>
          <div class="row sp"><div class="row"><span class="ic" style="width:42px;height:42px;border-radius:12px;display:grid;place-items:center;background:linear-gradient(145deg,#ff9d2e,#ff5c00)">${icon('flame')}</span>
            <div><h4 style="font-size:15px">تحدي اليوم</h4><p class="sm mut">${CFG.DAILY_CHALLENGE_SIZE || 10} أسئلة من كل المواد · ${CFG.DAILY_CHALLENGE_MINUTES || 5} دقائق</p></div></div>
            <span class="badge ${dailyDone ? 'g' : ''}">${dailyDone ? 'تم اليوم' : 'جديد'}</span></div>
          <p class="sm mut" style="margin:12px 0">امتحان جديد كل يوم، ووقت محدود. النتيجة بتتسجل في تحليل مستواك.</p>
          <button class="btn primary" ${dailyDone ? 'disabled' : ''} onclick="App.startDaily()">${dailyDone ? 'عد بكرة' : 'ابدأ التحدي'} ${icon('play')}</button>
        </div>
        <div class="card exam-card">
          <div class="strip" style="background:linear-gradient(180deg,#f87171,#dc2626)"></div>
          <div class="row sp"><div class="row"><span class="ic" style="width:42px;height:42px;border-radius:12px;display:grid;place-items:center;background:linear-gradient(145deg,#f87171,#dc2626)">${icon('target')}</span>
            <div><h4 style="font-size:15px">امتحان نقاط الضعف</h4><p class="sm mut">أسئلة من الأخطاء السابقة</p></div></div>
            <span class="badge r">${mistakes.length} سؤال</span></div>
          <p class="sm mut" style="margin:12px 0">المنصة تختار الأسئلة اللي غلطت فيها قبل كده، وتعيد تدريبك عليها.</p>
          <button class="btn" ${mistakes.length ? '' : 'disabled'} onclick="App.startWeak()">${mistakes.length ? 'ابدأ المراجعة' : 'مفيش أخطاء مسجلة'} ${icon('rotate-ccw')}</button>
        </div>
      </div>
      ${subs.map(s => {
        const exams = Store.content().exams.filter(e => e.subject === s.slug && e.type !== 'daily');
        return `<div class="card" style="margin-bottom:14px">
          <div class="card-h"><h3>${icon(s.icon || 'book')} ${esc(s.name)}</h3>
            <span class="chip">${Store.questionsOfSubject(s.slug).length} سؤال · ${exams.length} نموذج</span></div>
          <div class="grid g3">
            ${exams.map(e => {
              const rs = res.filter(r => r.exam_id === e.id);
              const best = rs.length ? Math.max(...rs.map(r => Number(r.percent || 0))) : null;
              return `<div class="bank-card">
                <div class="row sp"><b style="font-size:14px">${esc(e.title)}</b><span class="badge ${best == null ? '' : best >= 70 ? 'g' : 'r'}">${best == null ? 'جديد' : best + '%'}</span></div>
                <div class="meta">${icon('clock')} ${e.minutes} دقيقة · ${icon('file-question')} ${(e.question_ids || []).length} سؤال</div>
                <button class="btn sm primary" onclick="App.startExam('${e.id}')">${best == null ? 'ابدأ' : 'حاول تاني'} ${icon('arrow-left')}</button>
              </div>`;
            }).join('') || `<div class="empty">مفيش نماذج في المادة دي</div>`}
          </div></div>`;
      }).join('')}`;
  }

  /* ---------- exam engine ---------- */
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function buildFromQuestions(qs, meta) {
    return Object.assign({
      id: 'practice-' + Date.now(), title: 'تدريب', subject: qs[0] ? qs[0].subject : '', minutes: Math.max(5, Math.ceil(qs.length * 1.2)),
      questions: shuffle(qs), practice: false
    }, meta || {});
  }

  async function startExam(id) {
    const e = Store.exam(id); if (!e) return;
    if (e.status === 'canceled') return toast('الامتحان ده ملغي');
    const now = Date.now();
    if (e.starts_at && now < new Date(e.starts_at).getTime()) return toast('الامتحان لسه مفتحش');
    if (e.ends_at && now > new Date(e.ends_at).getTime()) return toast('وقت الامتحان خلص');
    if (e.attempts > 0) {
      const used = await Store.examAttempts(e.id);
      if (used >= e.attempts) return toast(`وصلت للحد الأقصى (${e.attempts} محاولة)`);
    }
    const qs = Store.questionsOf(e.question_ids);
    EX = { id: e.id, title: e.title, subject: e.subject, minutes: (e.minutes || 15) + (e.extra_minutes || 0), questions: shuffle(qs), practice: false, answers: {}, idx: 0, left: ((e.minutes || 15) + (e.extra_minutes || 0)) * 60, t0: Date.now(), rowId: null, calculator: !!(e.calculator_enabled || (e.settings && e.settings.calculator_enabled)) };
    go('exam/' + e.id);
  }
  function startPractice(cid) {
    const qs = Store.questionsOfChapter(cid);
    if (!qs.length) return toast('مفيش أسئلة في الفصل ده');
    const ch = Store.content().chapters.find(c => c.id === cid) || {};
    EX = { id: 'practice-' + cid, title: 'تدريب: ' + (ch.title || ''), subject: ch.subject, minutes: Math.max(5, Math.ceil(qs.length * 1.2)), questions: shuffle(qs), practice: true, answers: {}, idx: 0, left: Math.max(5, Math.ceil(qs.length * 1.2)) * 60, t0: Date.now(), rowId: null };
    go('exam/practice');
  }
  function startDaily() {
    const today = iso(new Date());
    const all = Store.content().questions.filter(q => q.active !== false);
    const size = CFG.DAILY_CHALLENGE_SIZE || 10;
    // اختيار ثابت لكل يوم (نفس الأسئلة لكل الطلاب)
    let seed = 0; for (const ch of today) seed = (seed * 31 + ch.charCodeAt(0)) % 100000;
    const pool = all.slice().sort((a, b) => ((a.id.charCodeAt(a.id.length - 1) + seed) % 97) - ((b.id.charCodeAt(b.id.length - 1) + seed) % 97));
    EX = { id: 'daily-' + today, title: 'تحدي اليوم ' + fmtDate(new Date()), subject: 'all', minutes: CFG.DAILY_CHALLENGE_MINUTES || 5, questions: pool.slice(0, size), practice: false, answers: {}, idx: 0, left: (CFG.DAILY_CHALLENGE_MINUTES || 5) * 60, t0: Date.now(), rowId: null };
    go('exam/daily');
  }
  async function startWeak() {
    const ms = await Store.myMistakes();
    const qs = ms.map(m => Store.question(m.question_id)).filter(Boolean);
    if (!qs.length) return toast('مفيش أخطاء مسجلة');
    EX = { id: 'weak-' + Date.now(), title: 'امتحان نقاط الضعف', subject: qs[0].subject, minutes: Math.max(5, Math.ceil(qs.length * 1.2)), questions: shuffle(qs), practice: false, answers: {}, idx: 0, left: Math.max(5, Math.ceil(qs.length * 1.2)) * 60, t0: Date.now(), rowId: null };
    go('exam/weak');
  }

  const ORDS = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'خامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'];
  const ordLabel = (i) => i < 10 ? `السؤال ${ORDS[i]}` : `السؤال ${i + 1}`;

  function viewExam() {
    if (!EX) return `<div class="card"><div class="empty">${icon('alert-circle')}<div>الامتحان مش محمّل. ابدأ من صفحة الامتحانات.</div><button class="btn primary" style="margin-top:12px" onclick="App.go('exams')">الامتحانات</button></div></div>`;
    const s = Store.subject(EX.subject) || { name: 'امتحان شامل', color: '#ff7a18', icon: 'file-text' };
    return `
      <div class="exam-top">
        <div class="exam-prog"><div class="bar grow"><i id="pg" style="width:0%"></i></div><b class="pct" id="pgpct">0%</b></div>
        <div><b style="font-size:13.5px">${esc(EX.title)}</b> <span class="sm mut">· ${esc(s.name)}</span></div>
        <div class="timer" id="timer">${icon('clock')}<span class="num" id="tval">--:--:--</span></div>
      </div>
      <div class="exam-wrap">
        <div>
          <div class="card qbox" id="qbox"></div>
          <div class="exam-actions">
            <button class="btn primary" id="btnNext" onclick="App.next()">${icon('chevron-left')} السؤال التالي</button>
            <button class="btn danger-ghost" onclick="App.quitExam()">${icon('log-out')} الخروج من الامتحان</button>
            <button class="btn warn-ghost" onclick="App.pauseExam()">${icon('pause')} إيقاف مؤقت</button>
            <button class="btn ghost" id="btnPrev" onclick="App.prev()" disabled>${icon('chevron-right')} السؤال السابق</button>
          </div>
        </div>
        <div class="card tight exam-nav-panel">
          <div class="card-h"><h3 style="font-size:13.5px">${icon('layout-grid')} الأسئلة</h3></div>
          <div class="qnav" id="qnav">${EX.questions.map((q, i) => `<button data-i="${i}" onclick="App.jump(${i})">${i + 1}</button>`).join('')}</div>
          <div class="legend-list">
            <span><i class="sw" style="background:var(--green)"></i> تم الإجابة عليه</span>
            <span><i class="sw" style="background:var(--orange)"></i> حاليًا</span>
            <span><i class="sw" style="background:var(--panel3);border:1px solid var(--line)"></i> لم يتم الإجابة عليه</span>
          </div>
          <div class="xs mut center" style="margin-top:12px">${EX.practice ? 'تدريب — مش هيتسجل في النتائج' : 'التسليم بعد نصف الوقت على الأقل · الإيقاف المؤقت بيحفظ تقدمك 8 ساعات'}</div>
        </div>
      </div>`;
  }

  function paintQ() {
    if (!EX) return;
    const q = EX.questions[EX.idx]; if (!q) return;
    const pick = EX.answers[q.id];
    $('#qbox').innerHTML = `
      <div class="row sp"><span class="chip on">${ordLabel(EX.idx)} من ${EX.questions.length}</span>
        <button class="iconbtn" onclick="App.bookmark('${q.id}',this)" title="حفظ السؤال">${icon('bookmark')}</button></div>
      <div class="qtext ${q.ltr ? 'en' : ''}">${esc(q.text)}</div>
      <div class="opts">
        ${(q.options || []).map((o, j) => `<div class="opt ${q.ltr ? 'en' : ''} ${pick === j ? 'sel' : ''}" onclick="App.pick(${j})">
          <span class="radio"></span><span>${esc(o)}</span></div>`).join('')}
      </div>`;
    const nb = $('#btnNext');
    if (nb) nb.innerHTML = EX.idx === EX.questions.length - 1 ? `${icon('check-circle-2')} تسليم الامتحان` : `${icon('chevron-left')} السؤال التالي`;
    const pb = $('#btnPrev');
    if (pb) pb.disabled = EX.idx === 0;
    $$('#qnav button').forEach((b, i) => {
      b.classList.toggle('done', EX.answers[EX.questions[i].id] != null);
      b.classList.toggle('cur', i === EX.idx);
    });
    const answered = Object.keys(EX.answers).length;
    const pct = Math.round(answered / EX.questions.length * 100);
    $('#pg').style.width = pct + '%';
    const pp = $('#pgpct'); if (pp) pp.textContent = pct + '%';
    paint();
  }

  function tick() {
    if (!EX) return;
    const t = $('#tval'); if (!t) return;
    const l = Math.max(0, EX.left);
    const h = Math.floor(l / 3600), m = Math.floor((l % 3600) / 60), ss = l % 60;
    t.textContent = [h, m, ss].map(v => String(v).padStart(2, '0')).join(':');
    const box = $('#timer'); if (box) box.classList.toggle('low', l <= 60);
  }
  let tickTimer = null;
  function startTick() {
    clearInterval(tickTimer);
    tickTimer = setInterval(() => {
      if (!EX) { clearInterval(tickTimer); return; }
      EX.left--; tick();
      autosaveAttempt(false);
      if (EX.left <= 0) { clearInterval(tickTimer); App.finish(true); }
    }, 1000);
  }

  let lastAutosave = 0, saveInflight = null;
  async function autosaveAttempt(force) {
    if (!EX || !Store.isCloud || !Store.user) return;
    if (saveInflight) { if (force) await saveInflight; else return; }
    if (!EX) return;
    const now = Date.now();
    if (!force && now - lastAutosave < 8000) return;
    lastAutosave = now;
    const ex = EX;
    saveInflight = Store.saveAttempt(ex, ex.rowId)
      .then(id => { if (id) ex.rowId = id; })
      .catch(e => console.error('autosave', e))
      .finally(() => { saveInflight = null; });
    if (force) await saveInflight;
  }

  function pick(j) { const q = EX.questions[EX.idx]; EX.answers[q.id] = j; paintQ(); autosaveAttempt(false); }
  function next() { if (EX.idx < EX.questions.length - 1) { EX.idx++; paintQ(); } else App.finish(false); }
  function prev() { if (EX.idx > 0) { EX.idx--; paintQ(); } }
  function jump(i) { EX.idx = i; paintQ(); }

  async function pauseExam() {
    if (!EX) return;
    clearInterval(tickTimer);
    await autosaveAttempt(true);
    EX = null;
    toast('تم حفظ تقدمك — كمّل في أي وقت خلال 8 ساعات');
    go('exams');
  }

  async function resumeAttempt(id) {
    const rows = await Store.myAttempts();
    const a = rows.find(x => String(x.id) === String(id));
    if (!a) return toast('المحاولة مش موجودة');
    EX = {
      id: a.exam_id, title: a.title, subject: a.subject, minutes: a.minutes,
      questions: a.questions || [], practice: !!a.practice,
      answers: a.answers || {}, idx: a.idx || 0,
      left: Math.max(1, Number(a.left_seconds) || 1),
      t0: Date.now() - Math.max(0, (a.minutes || 0) * 60 - (Number(a.left_seconds) || 0)) * 1000,
      rowId: a.id
    };
    if (Date.now() - new Date(a.paused_at).getTime() > 8 * 3600 * 1000) {
      toast('عدّت 8 ساعات على الإيقاف — هيتم تسليم الامتحان تلقائيًا');
      return finish(true);
    }
    go('exam/' + a.exam_id);
  }

  async function discardAttempt(id) {
    if (!await uiConfirm('تحذف المحاولة المتوقفة؟ إجاباتها مش هتتسجل.', 'حذف')) return;
    await Store.deleteAttempt(id);
    render();
  }

  async function quitExam() {
    if (!await uiConfirm('تخرج من الامتحان؟ تقدمك مش هيتسجل.', 'خروج')) return;
    clearInterval(tickTimer);
    const rowId = EX && EX.rowId;
    EX = null;
    if (rowId) Store.deleteAttempt(rowId).catch(() => {});
    go('exams');
  }

  function gateModal(wait) {
    const el = document.createElement('div');
    el.className = 'modal-bg'; el.onclick = (e) => { if (e.target === el) el.remove(); };
    el.innerHTML = `<div class="modal" style="max-width:380px;text-align:center">
      <div style="display:grid;place-items:center;margin-bottom:12px"><span style="width:52px;height:52px;border-radius:14px;display:grid;place-items:center;background:linear-gradient(145deg,#ff9d2e,#ff5c00);color:#fff">${icon('clock')}</span></div>
      <h3 style="margin-bottom:8px">التسليم لسه مش متاح</h3>
      <p class="sm mut" style="margin-bottom:16px;line-height:1.8">التسليم بيتاح بعد نصف وقت الامتحان على الأقل. متبقي حوالي <b class="num" style="color:var(--txt)">${wait}</b> دقيقة. راجع إجاباتك لحد ما الوقت يعدّي.</p>
      <button class="btn primary" style="width:100%" onclick="this.closest('.modal-bg').remove()">فهمت، هكمّل الحل</button></div>`;
    document.body.appendChild(el);
    paint();
  }

  async function finish(auto) {
    if (!EX) return;
    const totalSecs = (EX.minutes || 0) * 60;
    const activeSecs = totalSecs - EX.left;
    if (!auto && !EX.practice && activeSecs < totalSecs / 2) {
      const wait = Math.max(1, Math.ceil((totalSecs / 2 - activeSecs) / 60));
      return gateModal(wait);
    }
    clearInterval(tickTimer);
    const unanswered = EX.questions.filter(q => EX.answers[q.id] == null).length;
    if (!auto && unanswered && !await uiConfirm(`فيه ${unanswered} سؤال من غير إجابة. تسلّم؟`, 'تسليم')) return;
    const items = EX.questions.map(q => ({ qid: q.id, pick: EX.answers[q.id] == null ? -1 : EX.answers[q.id], ok: EX.answers[q.id] === q.correct, subject: q.subject }));
    const score = items.filter(i => i.ok).length, total = items.length;
    const percent = Math.round(score / total * 100);
    const seconds = Math.max(1, Math.round((Date.now() - EX.t0) / 1000));
    const subject = EX.subject === 'all' ? (EX.questions[0] ? EX.questions[0].subject : '') : EX.subject;
    const result = { exam_id: EX.id, subject, title: EX.title, score, total, percent, seconds, answers: items };
    if (!EX.practice) {
      try {
        const saved = await Store.saveResult(result);
        result.id = saved && saved.id;
        await Store.recordAnswers(items);
        const xp = (Store.profile && Store.profile.xp) || 0;
        await Store.updateProfile({ xp: xp + score * 10 + 20, level: Math.floor((xp + score * 10 + 20) / 500) + 1 });
        await Store.refreshProfile();
      } catch (e) { console.error(e); toast('تعذر حفظ النتيجة'); }
    }
    if (EX.rowId) { try { await Store.deleteAttempt(EX.rowId); } catch (e) {} }
    JUST_SUBMITTED = EX.practice ? 'practice' : 'exam';
    LAST = Object.assign({ questions: EX.questions, items }, result);
    EX = null;
    go('result/' + (result.id || 'last'));
  }

  /* ---------- chat (Discord-style: channels, realtime, attachments) ---------- */
  let CHAT = { channels: [], active: 'general', msgs: [], profiles: {}, reads: {}, latest: {}, typing: {}, rx: {},
    sending: false, file: null, filePrev: null, fileIsImage: false, editId: null, sub: null, typeCh: null,
    seq: 0, timer: null, lastTypeSent: 0, touchT: null };

  function chatErr(e) {
    const m = (e && e.message) || '';
    if (m.indexOf('rate_limited') >= 0) return 'بعت رسائل كتير بسرعة. استنى دقيقة وجرب تاني';
    if (m.indexOf('duplicate_message') >= 0) return 'نفس الرسالة اتبعتت قبل كده';
    if (m.indexOf('report_rate_limited') >= 0) return 'وصلت للحد الأقصى من البلاغات. جرب بعد ساعة';
    if (m.indexOf('too_many_open_reports') >= 0) return 'عندك بلاغات كتير مفتوحة بالفعل';
    if (m.indexOf('duplicate key') >= 0) return 'أنت مبلّغ عن الرسالة دي قبل كده';
    if (m.indexOf('row-level security') >= 0) return 'مش مسموح بالعملية دي';
    if (m.indexOf('2MB') >= 0) return 'الصورة أكبر من 2MB';
    if (m.indexOf('10MB') >= 0 || m.indexOf('exceeded') >= 0) return 'الملف أكبر من الحد المسموح';
    return 'حصل خطأ. جرب تاني';
  }

  function chatChannel(id) { return CHAT.channels.find(c => c.id === id) || null; }
  function chatUnread(chId) {
    const l = CHAT.latest[chId];
    if (!l) return false;
    if (Store.user && String(l.user_id) === String(Store.user.id)) return false;
    const r = CHAT.reads[chId];
    return !r || new Date(l.created_at) > new Date(r);
  }

  function viewChat() {
    if (!Store.isCloud) return `<div class="card"><div class="empty">${icon('message-circle')}<div>المحادثة بتشتغل على المنصة السحابية فقط</div></div></div>`;
    return `
      <div class="phead"><h2>${icon('message-circle')} المحادثة</h2>
        <div class="sub">قنوات لكل مادة + إعلانات الإدارة · الرسائل بتوصل لحظيًا · احترم زمايلك</div></div>
      <div class="chat-shell">
        <div class="chat-channels" id="chatChannels"></div>
        <div class="card chat-card">
          <div class="chat-head" id="chatHead"></div>
          <div class="chat-list" id="chatList"><div class="empty">${icon('clock')} بيحمّل...</div></div>
          <div class="chat-typing" id="chatTyping"></div>
          <div class="chat-composer" id="chatComposer">
            <div class="chat-editbar" id="chatEditBar" style="display:none">
              <span>${icon('pencil')} بتعدّل رسالة</span>
              <button class="iconbtn" onclick="App.chatCancelEdit()" title="إلغاء">${icon('x')}</button>
            </div>
            <div class="chat-imgprev" id="chatImgPrev"></div>
            <div class="chat-input-row">
              <button class="iconbtn" id="chatEmoji" title="إيموجي">${icon('smile')}</button>
              <button class="iconbtn" id="chatAttach" title="أرفق صورة أو ملف">${icon('paperclip')}</button>
              <input type="file" id="chatImgFile" accept="image/png,image/jpeg,image/webp,image/gif,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.csv,.zip,.mp3,.wav,.ogg,.m4a,.mp4,.webm,.mov" hidden>
              <textarea id="chatBody" rows="1" maxlength="1000" placeholder="اكتب رسالتك..."></textarea>
              <button class="btn primary" id="chatSend">${icon('send')} إرسال</button>
            </div>
            <div class="xs mut" style="margin-top:8px">صور حتى 2MB · ملفات (مستندات/صوت/فيديو قصير/zip) حتى 10MB · كليك يمين أو ضغطة مطوّلة على أي رسالة للخيارات</div>
          </div>
        </div>
      </div>`;
  }

  function chatWire() {
    const ta = $('#chatBody');
    if (ta) {
      ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); App.chatSend(); } });
      ta.addEventListener('input', () => App.chatTypingNow());
    }
    const af = $('#chatImgFile');
    if (af) af.addEventListener('change', () => App.chatFilePicked(af.files && af.files[0]));
    const eb = $('#chatEmoji');
    if (eb) eb.addEventListener('click', (ev) => openEmojiPicker(ev, chatInsertEmoji));
    const ab = $('#chatAttach');
    if (ab) ab.addEventListener('click', () => { const f = $('#chatImgFile'); if (f) f.click(); });
    const sb = $('#chatSend');
    if (sb) sb.addEventListener('click', () => App.chatSend());
    document.addEventListener('click', chatCloseMenu);
  }

  function paintChannels() {
    const el = $('#chatChannels'); if (!el) return;
    const staff = Store.isStaff();
    el.innerHTML = `<div class="chat-ch-title">القنوات</div>` + CHAT.channels.map(c => `
      <button class="chat-ch ${c.id === CHAT.active ? 'active' : ''}" onclick="App.chatOpenChannel('${c.id}')">
        ${icon(c.kind === 'announcement' ? 'megaphone' : 'hash')}
        <span>${esc(c.name)}</span>
        ${chatUnread(c.id) && c.id !== CHAT.active ? '<i class="chat-dot"></i>' : ''}
      </button>`).join('') +
      (staff ? `<button class="chat-ch chat-ch-add" onclick="App.chatAddChannel()">${icon('plus')}<span>قناة جديدة</span></button>` : '');
    paint();
  }

  function paintChatHead() {
    const el = $('#chatHead'); if (!el) return;
    const c = chatChannel(CHAT.active);
    const staff = Store.isStaff();
    const custom = c && c.id !== 'general' && c.id !== 'announcements';
    el.innerHTML = c ? `
      <div class="row" style="gap:8px"><button class="btn sm ghost chat-back" onclick="App.go('home')">${icon('arrow-right')} رجوع للموقع</button>
        <b>${icon(c.kind === 'announcement' ? 'megaphone' : 'hash')} ${esc(c.name)}</b>
        ${c.kind === 'announcement' ? '<span class="chip">للإدارة فقط</span>' : ''}</div>
      ${staff && custom ? `<div class="row" style="gap:6px">
        <button class="iconbtn" title="إعادة تسمية" onclick="App.chatRenameChannel()">${icon('pencil')}</button>
        <button class="iconbtn" title="حذف القناة" onclick="App.chatDeleteChannel()">${icon('trash-2')}</button></div>` : ''}` : '';
    const comp = $('#chatComposer');
    if (comp) comp.style.display = (c && c.kind === 'announcement' && !staff) ? 'none' : '';
    paint();
  }

  function chatDayLabel(ts) {
    const d = new Date(ts), now = new Date(), y = new Date(Date.now() - 864e5);
    if (d.toDateString() === now.toDateString()) return 'اليوم';
    if (d.toDateString() === y.toDateString()) return 'أمس';
    return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  const RX_QUICK = ['👍', '❤️', '😂', '😮', '😢', '🔥', '🎉', '👏', '🙏', '💯', '🤔', '👀'];
  const RX_MORE = ['👏', '🔥', '🎉', '😢', '🤔', '💯', '✨', '👀', '🤣', '😍', '🥳', '👎', '🤝', '💪', '🙂', '⚡'];
  function rxRowHtml(mid) {
    const rx = CHAT.rx[String(mid)] || {};
    const emojis = Object.keys(rx);
    if (!emojis.length) return '';
    const my = Store.user && String(Store.user.id);
    return `<div class="chat-rxrow">${emojis.map(e => {
      const users = rx[e] || [];
      return `<button class="chat-rx ${users.some(u => String(u) === my) ? 'on' : ''}" onclick="App.chatReact('${mid}','${e}')">${e} ${users.length}</button>`;
    }).join('')}</div>`;
  }
  function rxBarHtml(mid) {
    return `<div class="chat-rxbar">${RX_QUICK.map(e => `<button onclick="App.chatReact('${mid}','${e}')">${e}</button>`).join('')}
      <button class="chat-rxmore" onclick="App.chatRxPicker(event,'${mid}')">${icon('plus')}</button></div>`;
  }
  async function chatRxLoad() {
    try {
      const rows = await Store.chatReactionsFor(CHAT.msgs.map(m => m.id));
      const map = {};
      rows.forEach(r => { const k = String(r.message_id); (map[k] = map[k] || {}); (map[k][r.emoji] = map[k][r.emoji] || []).push(r.user_id); });
      CHAT.rx = map;
    } catch (e) {}
  }

  function chatMsgHtml(m, grouped) {
    const me = Store.user && String(m.user_id) === String(Store.user.id);
    const prof = CHAT.profiles[String(m.user_id)] || {};
    const d = new Date(m.created_at);
    const time = d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    const staff = prof.role && prof.role !== 'student';
    return `<div class="chat-msg ${grouped ? 'cont' : ''}" data-id="${m.id}"
        oncontextmenu="App.chatMenu(event,'${m.id}')"
        ontouchstart="App.chatTouchStart(event,'${m.id}')" ontouchend="App.chatTouchEnd()" ontouchmove="App.chatTouchEnd()">
      ${rxBarHtml(m.id)}
      ${grouped ? `<div class="chat-side"><span class="chat-side-time">${time}</span></div>` :
        `<div class="chat-av" onclick="App.openProfile('${m.user_id}')">${avatarImg(prof.avatar_url, m.user_id)}</div>`}
      <div class="chat-bubble">
        ${grouped ? '' : `<div class="chat-meta">
          <b onclick="App.openProfile('${m.user_id}')">${esc(prof.full_name || 'طالب')}</b>${staff ? '<span class="badge-mini">إدارة</span>' : ''}
          <span class="xs mut">${time}</span></div>`}
        ${m.body ? `<div class="chat-body">${esc(m.body)}${m.edited_at ? '<span class="chat-edited">(تم التعديل)</span>' : ''}</div>` : (m.edited_at ? '<div class="chat-edited">(تم التعديل)</div>' : '')}
        ${m.image_url ? `<img class="chat-img" src="${esc(m.image_url)}" loading="lazy" onclick="App.chatViewImage('${esc(m.image_url)}')">` : ''}
        ${m.file_url ? `<a class="chat-file" href="${esc(m.file_url)}" target="_blank" rel="noopener" download>
          ${icon('file-text')}<span class="chat-file-name">${esc(m.file_name || 'ملف')}</span>
          <span class="xs mut">${m.file_size ? Math.max(1, Math.round(m.file_size / 1024)) + ' KB' : ''}</span>${icon('download')}</a>` : ''}
        ${rxRowHtml(m.id)}
      </div>
    </div>`;
  }


  /* ---------- emoji picker (lazy dataset) ---------- */
  const EMOJI = { loaded: false, loading: null };
  function loadEmojiData() {
    if (EMOJI.loaded) return Promise.resolve();
    if (EMOJI.loading) return EMOJI.loading;
    EMOJI.loading = new Promise((res, rej) => {
      const sc = document.createElement('script');
      sc.src = 'assets/js/emoji-data.js?v=1';
      sc.onload = () => { EMOJI.loaded = true; res(); };
      sc.onerror = () => { EMOJI.loading = null; rej(new Error('emoji data failed')); };
      document.head.appendChild(sc);
    });
    return EMOJI.loading;
  }
  const EP_CATICONS = ['😀', '🧑', '🐱', '🍔', '🚗', '⚽', '💡', '❤️', '🏳️'];
  async function openEmojiPicker(ev, onPick) {
    ev.stopPropagation();
    ev.preventDefault();
    document.querySelectorAll('.emoji-picker').forEach(x => x.remove());
    const d = document.createElement('div');
    d.className = 'emoji-picker';
    d.innerHTML = `<div class="ep-search"><input id="epSearch" placeholder="ابحث عن إيموجي..." autocomplete="off"></div>
      <div class="ep-tabs" id="epTabs"></div>
      <div class="ep-grid" id="epGrid"><div class="ep-empty">بيحمّل...</div></div>`;
    document.body.appendChild(d);
    const anchor = ev.target.closest('button') || ev.target;
    const r = anchor.getBoundingClientRect();
    const place = () => {
      const w = d.offsetWidth, h = d.offsetHeight;
      const left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
      let top = r.top - h - 8;
      if (top < 8) top = Math.min(r.bottom + 8, Math.max(8, window.innerHeight - h - 8));
      d.style.left = left + 'px'; d.style.top = Math.max(8, top) + 'px';
    };
    place();
    try { await loadEmojiData(); } catch (e) { d.remove(); toast('مش قادر نحمّل الإيموجي'); return; }
    place();
    const D = window.EMOJI_DATA;
    const tabs = d.querySelector('#epTabs'), grid = d.querySelector('#epGrid'), inp = d.querySelector('#epSearch');
    let cat = 0, q = '';
    tabs.innerHTML = D.cats.map((c, i) => `<button data-c="${i}" title="${esc(c)}" class="${i === 0 ? 'on' : ''}">${EP_CATICONS[i] || '•'}</button>`).join('');
    const paintGrid = () => {
      const ql = q.trim().toLowerCase();
      const list = ql ? D.items.filter(it => it[1].toLowerCase().includes(ql)).slice(0, 120)
                      : D.items.filter(it => it[2] === cat);
      grid.innerHTML = list.length ? list.map(it => `<button data-e="${it[0]}">${it[0]}</button>`).join('') : '<div class="ep-empty">مفيش نتايج</div>';
      grid.scrollTop = 0;
    };
    tabs.addEventListener('click', (e2) => {
      const b = e2.target.closest('button[data-c]'); if (!b) return;
      cat = +b.dataset.c; q = ''; inp.value = '';
      tabs.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      paintGrid();
    });
    inp.addEventListener('input', () => { q = inp.value; paintGrid(); });
    grid.addEventListener('click', (e2) => {
      const b = e2.target.closest('button[data-e]'); if (!b) return;
      cleanup(); onPick(b.dataset.e);
    });
    const onDoc = (e2) => { if (!d.contains(e2.target)) cleanup(); };
    function cleanup() { document.removeEventListener('click', onDoc); d.remove(); }
    setTimeout(() => document.addEventListener('click', onDoc), 10);
    paintGrid();
    inp.focus();
  }
  function chatInsertEmoji(e) {
    const ta = $('#chatBody'); if (!ta) return;
    const st = ta.selectionStart == null ? ta.value.length : ta.selectionStart;
    const en = ta.selectionEnd == null ? st : ta.selectionEnd;
    ta.value = ta.value.slice(0, st) + e + ta.value.slice(en);
    const pos = st + e.length;
    ta.setSelectionRange(pos, pos);
    ta.focus();
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function chatListHtml() {
    const out = []; let lastDay = '', lastAuthor = '', lastTs = 0;
    CHAT.msgs.forEach(m => {
      const day = new Date(m.created_at).toDateString();
      if (day !== lastDay) { out.push(`<div class="chat-date"><span>${chatDayLabel(m.created_at)}</span></div>`); lastDay = day; lastAuthor = ''; }
      const t = new Date(m.created_at).getTime();
      const grouped = String(m.user_id) === String(lastAuthor) && t - lastTs < 5 * 60 * 1000;
      out.push(chatMsgHtml(m, grouped));
      lastAuthor = m.user_id; lastTs = t;
    });
    return out.join('');
  }

  function paintChat(initial) {
    const el = $('#chatList'); if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
    el.innerHTML = CHAT.msgs.length ? chatListHtml() : `<div class="empty">${icon('message-circle')}<div>مفيش رسائل لسه. ابدأ الكلام</div></div>`;
    paint();
    if (initial || nearBottom) el.scrollTop = el.scrollHeight;
  }

  function paintTyping() {
    const el = $('#chatTyping'); if (!el) return;
    const now = Date.now();
    const names = Object.values(CHAT.typing).filter(t => now - t.t < 4000).map(t => t.name);
    el.innerHTML = names.length ? `${icon('message-circle')} ${esc(names.slice(0, 2).join(' و'))} بيكتب${names.length > 1 ? 'وا' : ''}...` : '';
    paint();
  }

  async function chatLoadChannels() {
    const my = ++CHAT.seq;
    const [channels, reads, latest] = await Promise.all([Store.chatChannels(), Store.chatMyReads(), Store.chatLatestByChannel()]);
    if (my !== CHAT.seq) return;
    CHAT.channels = channels;
    CHAT.reads = reads;
    CHAT.latest = latest;
    if (!chatChannel(CHAT.active)) CHAT.active = (channels[0] && channels[0].id) || 'general';
    paintChannels();
    paintChatHead();
  }

  async function chatLoad(initial) {
    const my = ++CHAT.seq;
    try {
      const [msgs, profs] = await Promise.all([Store.chatList(100, CHAT.active), Store.publicProfiles()]);
      if (my !== CHAT.seq) return;
      CHAT.msgs = msgs;
      await chatRxLoad();
      if (my !== CHAT.seq) return;
      CHAT.profiles = {};
      (profs || []).forEach(p => { CHAT.profiles[String(p.id)] = p; });
      paintChat(initial);
      Store.chatMarkRead(CHAT.active);
      CHAT.reads[CHAT.active] = new Date().toISOString();
      paintChannels();
    } catch (e) { console.error('chat load', e); const el = $('#chatList'); if (el) el.innerHTML = '<div class="empty">تعذر تحميل المحادثة</div>'; }
  }

  async function chatPoll() {
    try {
      const msgs = await Store.chatList(100, CHAT.active);
      const sig = (a) => a.map(m => m.id + '|' + (m.edited_at || '')).join(',');
      if (sig(msgs) !== sig(CHAT.msgs)) {
        const profs = await Store.publicProfiles();
        CHAT.profiles = {};
        (profs || []).forEach(p => { CHAT.profiles[String(p.id)] = p; });
        CHAT.msgs = msgs;
        paintChat(false);
      }
    } catch (e) { /* silent */ }
  }

  function chatSubscribe() {
    chatTeardown();
    if (!Store.isCloud || !Store.sb) return;
    const sub = Store.sb.channel('chat-live-' + Date.now())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, async (p) => {
        const m = p.new;
        CHAT.latest[m.channel_id] = m;
        if (m.channel_id === CHAT.active) {
          if (!CHAT.msgs.some(x => String(x.id) === String(m.id))) {
            if (!CHAT.profiles[String(m.user_id)]) {
              const profs = await Store.publicProfiles();
              (profs || []).forEach(x => { CHAT.profiles[String(x.id)] = x; });
            }
            CHAT.msgs.push(m);
            paintChat(false);
          }
          CHAT.reads[CHAT.active] = new Date().toISOString();
          Store.chatMarkRead(CHAT.active);
        }
        paintChannels();
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'chat_messages' }, (p) => {
        const m = p.new;
        const i = CHAT.msgs.findIndex(x => String(x.id) === String(m.id));
        if (i >= 0) { CHAT.msgs[i] = Object.assign({}, CHAT.msgs[i], m); paintChat(false); }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_reactions' }, async (p) => {
        const mid = (p.new && p.new.message_id) || (p.old && p.old.message_id);
        if (!mid || !CHAT.msgs.some(x => String(x.id) === String(mid))) return;
        await chatRxLoad();
        paintChat(false);
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'chat_messages' }, (p) => {
        const id = p.old && p.old.id;
        if (!id) return;
        const n = CHAT.msgs.length;
        CHAT.msgs = CHAT.msgs.filter(x => String(x.id) !== String(id));
        if (CHAT.msgs.length !== n) paintChat(false);
      })
      .subscribe((status) => {
        if ((status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') && route().name === 'chat') {
          setTimeout(() => { if (route().name === 'chat') chatSubscribe(); }, 3000);
        }
      });
    CHAT.sub = sub;
    const tc = Store.sb.channel('chat-typing-' + CHAT.active);
    tc.on('broadcast', { event: 'typing' }, (p) => {
      const d = p.payload || {};
      if (Store.user && String(d.uid) === String(Store.user.id)) return;
      if (d.ch !== CHAT.active) return;
      CHAT.typing[String(d.uid)] = { name: d.name || 'حد', t: Date.now() };
      paintTyping();
      setTimeout(paintTyping, 4200);
    }).subscribe();
    CHAT.typeCh = tc;
  }

  function chatTeardown() {
    if (CHAT.sub && Store.sb) { try { Store.sb.removeChannel(CHAT.sub); } catch (e) {} }
    if (CHAT.typeCh && Store.sb) { try { Store.sb.removeChannel(CHAT.typeCh); } catch (e) {} }
    CHAT.sub = null; CHAT.typeCh = null; CHAT.typing = {};
  }

  /* ---------- context menu (right-click / long-press) ---------- */
  function chatCloseMenu() { const m = $('#chatCtxMenu'); if (m) m.remove(); }

  function chatOpenMenu(x, y, id) {
    chatCloseMenu();
    const m = CHAT.msgs.find(x2 => String(x2.id) === String(id)); if (!m) return;
    const me = Store.user && String(m.user_id) === String(Store.user.id);
    const staff = Store.isStaff();
    const items = [];
    if (m.body) items.push(`<button data-a="copy">${icon('file-text')} نسخ الرسالة</button>`);
    if (m.image_url) {
      items.push(`<button data-a="saveimg">${icon('download')} تحميل الصورة</button>`);
      items.push(`<button data-a="copyimg">${icon('external-link')} نسخ رابط الصورة</button>`);
    }
    if (me) items.push(`<button data-a="edit">${icon('pencil')} تعديل${m.image_url && !m.body ? ' (كابشن)' : ''}</button>`);
    if (me || staff) items.push(`<button data-a="del" class="danger">${icon('trash-2')} مسح</button>`);
    if (!me) items.push(`<button data-a="report">${icon('flag')} بلاغ</button>`);
    if (!items.length) return;
    const d = document.createElement('div');
    d.id = 'chatCtxMenu';
    d.className = 'chat-ctxmenu';
    d.innerHTML = `<div class="chat-ctxrx">${RX_QUICK.map(e => `<button data-rx="${e}">${e}</button>`).join('')}</div>` + items.join('');
    document.body.appendChild(d);
    const mw = d.offsetWidth, mh = d.offsetHeight;
    d.style.left = Math.max(8, Math.min(x, window.innerWidth - mw - 8)) + 'px';
    d.style.top = Math.max(8, Math.min(y, window.innerHeight - mh - 8)) + 'px';
    d.querySelectorAll('button[data-a]').forEach(b => b.addEventListener('click', () => { const a = b.dataset.a; chatCloseMenu(); App.chatMenuAction(a, id); }));
    d.querySelectorAll('button[data-rx]').forEach(b => b.addEventListener('click', () => { const e = b.dataset.rx; chatCloseMenu(); App.chatReact(id, e); }));
    paint();
  }

  /* ---------- attachments preview ---------- */
  function paintChatPrev() {
    const el = $('#chatImgPrev'); if (!el) return;
    if (!CHAT.filePrev && !CHAT.file) { el.innerHTML = ''; return; }
    el.innerHTML = CHAT.fileIsImage
      ? `<div class="row" style="gap:8px;align-items:center"><img src="${CHAT.filePrev}" alt=""><button class="iconbtn" onclick="App.chatClearFile()" title="إزالة">${icon('x')}</button></div>`
      : `<div class="chat-fileprev">${icon('file-text')}<span>${esc(CHAT.file ? CHAT.file.name : '')}</span><button class="iconbtn" onclick="App.chatClearFile()" title="إزالة">${icon('x')}</button></div>`;
    paint();
  }

  /* ---------- result ---------- */
  async function viewResult(id) {
    let r = LAST && (String(LAST.id) === String(id) || id === 'last') ? LAST : null;
    if (!r) {
      const all = await Store.myResults();
      r = all.find(x => String(x.id) === String(id));
    }
    if (!r) return `<div class="card"><div class="empty">${icon('alert-circle')}<div>النتيجة غير موجودة</div><button class="btn primary" style="margin-top:12px" onclick="App.go('exams')">الامتحانات</button></div></div>`;
    const pct = r.percent, good = pct >= 85, mid = pct >= 50;
    const msg = good ? 'ممتاز!' : mid ? 'كويس، كمّل' : 'محتاج مراجعة';
    const color = good ? '#22c55e' : mid ? '#f59e0b' : '#ef4444';
    const wrong = r.total - r.score;
    const secs = Number(r.seconds || 0);
    const review = (r.items || []).map(it => {
      const q = Store.question(it.qid) || (r.questions || []).find(x => x.id === it.qid);
      if (!q) return '';
      const ok = it.ok;
      return `<div class="review-item">
        <div class="row sp"><span class="tag" style="background:${ok ? 'rgba(34,197,94,.15)' : 'rgba(239,68,68,.15)'};color:${ok ? '#34d399' : '#f87171'}">${ok ? 'صح' : it.pick < 0 ? 'من غير إجابة' : 'غلط'}</span>
          <span class="xs mut">${esc((Store.subject(q.subject) || {}).short || '')}</span></div>
        <div class="qtext ${q.ltr ? 'en' : ''}" style="font-size:14.5px;margin:8px 0">${esc(q.text)}</div>
        ${(q.options || []).map((o, j) => `<div class="opt ${q.ltr ? 'en' : ''} ${j === q.correct ? 'ok' : j === it.pick ? 'bad' : ''}" style="pointer-events:none;margin-bottom:6px">
          <span class="l">${q.ltr ? String.fromCharCode(65 + j) : ['أ', 'ب', 'ج', 'د'][j]}</span><span>${esc(o)}</span></div>`).join('')}
        ${q.explanation ? `<div class="notice blue" style="margin-top:8px">${icon('info')}<div><b>الشرح:</b> ${esc(q.explanation)}</div></div>` : ''}
        <div style="margin-top:8px"><button class="chip" onclick="App.reportQ('${q.id}')">${icon('flag')} بلّغ عن خطأ في السؤال</button></div>
      </div>`;
    }).join('');

    const justSubmitted = JUST_SUBMITTED && LAST && (String(LAST.id) === String(id) || id === 'last');
    const banner = justSubmitted
      ? (JUST_SUBMITTED === 'practice'
        ? `<div class="notice" style="margin-bottom:16px;border-color:rgba(34,197,94,.5);background:rgba(34,197,94,.1)">${icon('check-circle-2')}<div><b>انتهى التدريب.</b> النتيجة دي للتدريب بس ومش بتتسجل في سجل نتائجك.</div></div>`
        : `<div class="notice" style="margin-bottom:16px;border-color:rgba(34,197,94,.5);background:rgba(34,197,94,.1)">${icon('check-circle-2')}<div><b>تم تسليم الامتحان بنجاح.</b> نتيجتك اتسجلت وتقدر تراجع إجاباتك تحت.</div></div>`)
      : '';
    JUST_SUBMITTED = '';

    return `
      ${banner}
      <div class="card result-hero">
        <div class="trophy">🏆</div>
        <h2 style="margin-top:8px">${msg}</h2>
        <p class="mut sm">${good ? 'لقد حققت نتيجة رائعة' : mid ? 'أداء جيد، راجع الأخطاء وكمّل' : 'راجع الأسئلة الغلط وحاول تاني'}</p>
        <div class="row" style="justify-content:center;gap:20px;margin-top:16px;flex-wrap:wrap">
          <div class="ring" style="--p:${pct};--c:${color};--sz:132px"><div>${pct}%<small>نسبة النجاح</small></div></div>
        </div>
        <div class="result-grid">
          <div class="rstat"><b style="color:#34d399">${r.score} / ${r.total}</b><span>إجابات صحيحة</span></div>
          <div class="rstat"><b style="color:#f87171">${wrong} / ${r.total}</b><span>إجابات خاطئة</span></div>
          <div class="rstat"><b class="num">${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}</b><span>الوقت المستغرق</span></div>
        </div>
        <div class="row" style="justify-content:center;margin-top:18px;gap:10px;flex-wrap:wrap">
          <button class="btn primary" onclick="App.go('exams')">${icon('rotate-ccw')} العودة للامتحانات</button>
          <button class="btn ghost" onclick="App.go('analysis')">${icon('trending-up')} تحليل مستواك</button>
          <button class="btn ghost" onclick="App.go('mistakes')">${icon('target')} مراجعة الأخطاء</button>
        </div>
      </div>
      <div class="phead" style="margin-top:20px"><h2>${icon('list-checks')} مراجعة الإجابات</h2></div>
      ${review || '<div class="empty">مفيش تفاصيل</div>'}`;
  }

  /* ---------- analysis ---------- */
  async function viewAnalysis() {
    const res = await Store.myResults();
    const subs = Store.content().subjects;
    const per = subs.map(s => {
      const rs = res.filter(r => r.subject === s.slug);
      return { s, n: rs.length, p: rs.length ? Math.round(rs.reduce((a, r) => a + Number(r.percent || 0), 0) / rs.length) : 0 };
    });
    const last = res.slice(0, 10).reverse();
    const chapters = Store.content().chapters.map(c => {
      const qs = Store.questionsOfChapter(c.id);
      const answers = res.flatMap(r => (r.answers || [])).filter(a => qs.some(q => q.id === a.qid));
      const ok = answers.filter(a => a.ok).length;
      return { c, total: answers.length, p: answers.length ? Math.round(ok / answers.length * 100) : null };
    }).filter(x => x.total > 0).sort((a, b) => a.p - b.p).slice(0, 5);
    return `
      <div class="phead"><h2>${icon('trending-up')} التحليل والإحصائيات</h2><div class="sub">متابعة أدائك وتطورك على مدار الوقت</div></div>
      <div class="grid g2" style="margin-bottom:14px">
        <div class="card"><div class="card-h"><h3>${icon('activity')} تطور مستواك</h3></div>
          ${res.length ? '<div class="chart-box tall"><canvas id="anChart"></canvas></div>' : `<div class="empty">${icon('line-chart')}<div>مفيش بيانات كافية لعرض التطور</div></div>`}</div>
        <div class="card"><div class="card-h"><h3>${icon('pie-chart')} متوسط كل مادة</h3></div>
          <div class="row wrap" style="gap:18px;justify-content:center">
            ${per.map(x => `<div style="text-align:center">
              <div class="ring sm" style="--p:${x.p};--c:${x.s.color};margin:0 auto"><div>${x.n ? x.p + '%' : '—'}</div></div>
              <div class="sm" style="margin-top:6px">${esc(x.s.short)}</div><div class="xs mut"><bdi>${x.n}</bdi> امتحان</div></div>`).join('')}
          </div>
          <div class="notice" style="margin-top:14px">${icon('info')}<div>${res.length ? 'المتوسط محسوب من كل امتحاناتك المسجلة.' : 'لسه مفيش بيانات. حل أول امتحان عشان تبدأ التحليل.'}</div></div>
        </div>
      </div>
      <div class="grid g2">
        <div class="card"><div class="card-h"><h3>${icon('alert-triangle')} أضعف الفصول</h3></div>
          ${chapters.length ? chapters.map(x => `<div style="margin-bottom:12px">
            <div class="row sp sm"><span>${esc(x.c.title)}</span><b class="num">${x.p}%</b></div>
            <div class="bar" style="margin-top:5px"><i style="width:${x.p}%;background:linear-gradient(90deg,#f87171,#ef4444)"></i></div></div>`).join('')
            : '<div class="empty">لسه مفيش بيانات كافية</div>'}
        </div>
        <div class="card"><div class="card-h"><h3>${icon('history')} آخر النتائج</h3><span class="link" onclick="App.go('exams')">امتحان جديد ${icon('arrow-left')}</span></div>
          ${res.length ? `<table class="tbl"><thead><tr><th>الامتحان</th><th>المادة</th><th>النتيجة</th><th>التاريخ</th></tr></thead><tbody>
            ${res.slice(0, 8).map(r => `<tr><td>${esc(r.title || (Store.exam(r.exam_id) || {}).title || 'امتحان')}</td>
              <td>${esc((Store.subject(r.subject) || {}).short || '—')}</td>
              <td><b style="color:${r.percent >= 70 ? '#34d399' : r.percent >= 50 ? '#fbbf24' : '#f87171'}">${r.percent}%</b></td>
              <td class="mut">${rel(r.created_at)}</td></tr>`).join('')}
          </tbody></table>` : '<div class="empty">مفيش نتائج مسجلة</div>'}
        </div>
      </div>`;
  }

  /* ---------- schedule ---------- */
  function startOfWeek(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - x.getDay()); return x; } // الأحد
  async function viewSchedule() {
    const start = startOfWeek(new Date());
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
    const rows = await Store.getPlan(iso(days[0]), iso(days[6]));
    const byDay = {}; rows.forEach(r => { byDay[r.day] = r.items || []; });
    const todayKey = iso(new Date());
    const subs = Store.content().subjects;
    return `
      <div class="phead"><h2>${icon('calendar-days')} جدول المذاكرة</h2>
        <div class="sub">خطتك الأسبوعية وأفضل تنظيم لوقتك</div>
        <div class="grow"></div>
        <button class="btn primary sm" onclick="App.openSession('${todayKey}')">${icon('plus')} جلسة جديدة</button></div>
      <div class="card" style="margin-bottom:14px">
        <div class="row sp"><div class="row"><span class="chip on">${fmtDate(days[0])} — ${fmtDate(days[6])}</span></div>
          <span class="sm mut">${Object.values(byDay).flat().length} جلسة هذا الأسبوع</span></div>
      </div>
      <div class="week">
        ${days.map(d => {
          const k = iso(d), items = byDay[k] || [];
          return `<div class="day ${k === todayKey ? 'today' : ''}">
            <h5>${DAYS[d.getDay()]}<b>${d.getDate()}</b></h5>
            ${items.map(i => `<div class="sess ${cls(i.subject)}" onclick="App.toggleSession('${k}','${i.id}')" title="اضغط للتحديد">
              <span class="t">${esc(i.time || '')}</span>${esc(i.title)}</div>`).join('')}
            <button class="btn sm ghost" style="width:100%;font-size:11px;padding:4px" onclick="App.openSession('${k}')">+</button>
          </div>`;
        }).join('')}
      </div>
      <div class="card" style="margin-top:14px"><div class="card-h"><h3>${icon('lightbulb')} نصيحة</h3></div>
        <p class="sm mut">خصّص 45 دقيقة للمذاكرة و10 دقائق راحة، وابدأ بأصعب مادة وإنت في أفضل تركيز. اضغط على أي جلسة عشان تحدّدها كـ«تمت».</p></div>`;
  }
  const cls = (s) => s === 'arabic' ? 'ar' : s === 'english' ? 'en' : s === 'chemistry' ? 'ch' : 'other';

  /* ---------- mistakes ---------- */
  async function viewMistakes(param) {
    const subs = Store.content().subjects;
    const active = param || 'all';
    const ms = (await Store.myMistakes()).filter(m => active === 'all' || m.subject === active);
    return `
      <div class="phead"><h2>${icon('rotate-ccw')} مراجعة الأخطاء</h2><div class="sub">راجع الأسئلة اللي أخطأت فيها قبل كده</div></div>
      <div class="tabs" style="margin-bottom:14px">
        <a class="tab ${active === 'all' ? 'on' : ''}" href="#/mistakes">الكل</a>
        ${subs.map(s => `<a class="tab ${active === s.slug ? 'on' : ''}" href="#/mistakes/${s.slug}">${esc(s.name)}</a>`).join('')}
      </div>
      ${ms.length ? `<div class="card"><div class="card-h"><h3>${icon('list-x')} ${ms.length} سؤال محتاج مراجعة</h3>
        <button class="btn sm primary" onclick="App.startWeak()">${icon('play')} امتحان نقاط الضعف</button></div>
        ${ms.map(m => {
          const q = Store.question(m.question_id); if (!q) return '';
          const s = Store.subject(q.subject) || {};
          return `<div class="review-item">
            <div class="row sp"><span class="chip" style="color:${s.color};border-color:${s.color}55">${esc(s.short || '')}</span>
              <span class="badge r">${m.wrong_count || 1} خطأ</span></div>
            <div class="qtext ${q.ltr ? 'en' : ''}" style="font-size:14.5px;margin:8px 0">${esc(q.text)}</div>
            <div class="opt ok" style="pointer-events:none"><span class="l">${q.ltr ? String.fromCharCode(65 + q.correct) : ['أ', 'ب', 'ج', 'د'][q.correct]}</span><span>${esc(q.options[q.correct])}</span></div>
            ${q.explanation ? `<div class="notice blue" style="margin-top:8px">${icon('info')}<div>${esc(q.explanation)}</div></div>` : ''}
            <div class="row" style="margin-top:10px"><button class="btn sm ghost" onclick="App.resolve('${m.id}')">${icon('check')} تمت المراجعة</button></div>
          </div>`;
        }).join('')}</div>`
      : `<div class="card"><div class="empty">${icon('party-popper')}<div>مفيش أخطاء مسجلة — كمّل كده!</div><button class="btn primary" style="margin-top:12px" onclick="App.go('exams')">ابدأ امتحان</button></div></div>`}`;
  }
  async function resolveMistake(id) { await Store.resolveMistake(id); toast('تمت المراجعة ✓'); render(); }

  /* ---------- tutor ---------- */
  function norm(s) { return String(s || '').replace(/[\u064B-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\w\u0600-\u06FF ]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase(); }

  function localAnswer(text) {
    const t = norm(text);
    const lib = window.HS3_LIBRARY || {};
    // 1) سؤال من البنك
    const qs = Store.content().questions;
    let best = null, score = 0;
    qs.forEach(q => {
      const nq = norm(q.text);
      let s = 0;
      const words = nq.split(' ').filter(w => w.length > 3);
      words.forEach(w => { if (t.includes(w)) s++; });
      if (nq && t.includes(nq.slice(0, 20))) s += 8;
      if (s > score) { score = s; best = q; }
    });
    if (best && score >= 2) {
      const s = Store.subject(best.subject) || {};
      return `الإجابة الصحيحة: **${best.options[best.correct]}**\n\n${best.explanation || 'راجع قاعدة الفصل في المكتبة التعليمية.'}\n\nالمادة: ${s.name || ''} · الفصل: ${(Store.content().chapters.find(c => c.id === best.chapter) || {}).title || ''}`;
    }
    // 2) فصل من المكتبة
    const chs = Store.content().chapters;
    for (const c of chs) {
      const nc = norm(c.title);
      const key = nc.split(' ').filter(w => w.length > 3).slice(0, 3);
      if (key.length && key.every(w => t.includes(w))) {
        const L = lib[c.id];
        if (L) return `**${c.title}**\n\n${L.summary}\n\nالقواعد الأساسية:\n${(L.rules || []).map(r => '• ' + r).join('\n')}`;
      }
    }
    // 3) أسئلة شائعة
    if (/امتحان|اختبر|تدريب/.test(t)) return 'تقدر تبدأ من صفحة «الامتحانات»: نماذج لكل مادة، وتحدي يومي، وامتحان مخصوص لنقاط ضعفك.';
    if (/جدول|خطه|تنظيم/.test(t)) return 'افتح «جدول المذاكرة» وأضف جلساتك. أنصح بـ45 دقيقة مذاكرة + 10 راحة، وابدأ بأصعب مادة.';
    if (/درجاتي|نتيجتي|مستواي|احصائ/.test(t)) return 'كل نتائجك موجودة في «التحليل والإحصائيات»: تطور مستواك، متوسط كل مادة، وأضعف الفصول.';
    if (/ازاي اذاكر|نصيحه|مذاكره/.test(t)) return 'أفضل طريقة: مذاكرة نشطة (تلخيص بصياغتك) + حل أسئلة بعد كل فصل + مراجعة الأخطاء كل أسبوع. ابدأ بالفصول اللي فيها أعلى نسبة خطأ.';
    return 'أنا المدرس الذكي في High School 3. اسألني عن أي سؤال في بنك الأسئلة (اكتب جزء منه)، أو عن فصل (مثل «الاتزان الكيميائي»)، أو عن طريقة المذاكرة.';
  }

  async function askTutor(text) {
    TUTOR.push({ r: 'me', t: text });
    paintTutor();
    const box = $('#chatBody');
    if (box) box.insertAdjacentHTML('beforeend', `<div class="msg ai" id="typing"><span class="typing"><span></span><span></span><span></span></span></div>`);
    let answer = '';
    const endpoint = CFG.AI_ENDPOINT;
    if (endpoint && Store.isCloud && Store.user) {
      try {
        const { data } = await Store.sb.auth.getSession();
        const token = data && data.session ? data.session.access_token : '';
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
          body: JSON.stringify({ messages: TUTOR.slice(-8).map(m => ({ role: m.r === 'me' ? 'user' : 'assistant', content: m.t })) })
        });
        if (!res.ok) throw new Error('AI ' + res.status);
        const j = await res.json();
        answer = j.reply || j.content || localAnswer(text);
      } catch (e) { answer = localAnswer(text) + '\n\n(المدرس الذكي مش متاح دلوقتي، دي إجابة من مكتبة الموقع.)'; }
    } else {
      await new Promise(r => setTimeout(r, 420));
      answer = localAnswer(text);
    }
    TUTOR.push({ r: 'ai', t: answer });
    paintTutor();
  }

  function paintTutor() {
    const box = $('#chatBody'); if (!box) return;
    box.innerHTML = TUTOR.map(m => m.r === 'me'
      ? `<div class="msg me">${esc(m.t)}</div>`
      : `<div class="row" style="align-items:flex-start;gap:8px"><div class="bot-ava">${icon('bot')}</div><div class="msg ai">${md(m.t)}</div></div>`).join('');
    box.scrollTop = box.scrollHeight;
    paint();
  }
  const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');

  function viewTutor() {
    if (!TUTOR.length) TUTOR = [{ r: 'ai', t: 'أهلًا 👋 أنا المدرس الذكي في High School 3. اسألني عن أي سؤال أو قاعدة في المنهج، أو خليني أساعدك ترتب مذاكرتك.' }];
    const suggestions = ['اشرح لي الاتزان الكيميائي', 'إمتى أستخدم has been؟', 'ما هو اسم الآلة؟', 'إزاي أذاكر بفاعلية؟'];
    const aiOn = !!CFG.AI_ENDPOINT;
    return `
      <div class="phead"><h2>${icon('bot')} المدرس الذكي</h2><div class="sub">اسأل أي سؤال واحصل على شرح مبسّط</div></div>
      ${aiOn ? '' : `<div class="notice" style="margin-bottom:12px">${icon('info')}<div><b>الوضع الحالي:</b> شرح من مكتبة الموقع وبنك الأسئلة (بدون إنترنت). الذكاء الاصطناعي الكامل يشتغل بعد ربط Supabase وتشغيل دالة <span class="num">ai-tutor</span> بمفتاح Groq.</div></div>`}
      <div class="card">
        <div class="row" style="margin-bottom:12px"><div class="bot-ava">${icon('bot')}</div>
          <div><b>المدرس الذكي</b><div class="xs mut">${aiOn ? 'متصل بالذكاء الاصطناعي' : 'وضع محلي'}</div></div></div>
        <div class="chat">
          <div class="chat-body" id="chatBody"></div>
          <div class="row wrap" style="gap:6px;margin-top:10px">
            ${suggestions.map(s => `<button class="chip" onclick="App.ask('${esc(s)}')">${esc(s)}</button>`).join('')}
          </div>
          <div class="chat-input">
            <input id="chatIn" placeholder="اكتب سؤالك..." onkeydown="if(event.key==='Enter')App.ask()">
            <button class="btn primary" onclick="App.ask()">${icon('send')}</button>
          </div>
        </div>
      </div>`;
  }
  function ask(preset) {
    const inp = $('#chatIn');
    const text = preset || (inp ? inp.value.trim() : '');
    if (!text) return;
    if (inp) inp.value = '';
    askTutor(text);
  }

  /* ---------- leaderboard ---------- */
  async function viewLeaderboard(param) {
    const period = param || 'all';
    const rows = await Store.leaderboard(period === 'week' ? 'week' : period === 'month' ? 'month' : 'all');
    const me = Store.user && String(Store.user.id);
    return `
      <div class="phead"><h2>${icon('trophy')} لوحة الترتيب</h2><div class="sub">نافس زملاءك وحقق المركز الأول</div></div>
      <div class="tabs" style="margin-bottom:14px">
        <a class="tab ${period === 'all' ? 'on' : ''}" href="#/leaderboard/all">الكل</a>
        <a class="tab ${period === 'month' ? 'on' : ''}" href="#/leaderboard/month">الشهرية</a>
        <a class="tab ${period === 'week' ? 'on' : ''}" href="#/leaderboard/week">الأسبوعية</a>
      </div>
      <div class="card">
        ${rows.length ? `<table class="tbl"><thead><tr><th>#</th><th>الطالب</th><th>المتوسط</th><th>الامتحانات</th></tr></thead><tbody>
          ${rows.map((r, i) => `<tr ${String(r.user_id) === me ? 'style="background:rgba(255,122,24,.06)"' : ''}>
            <td><span class="rank ${i === 0 ? 'r1' : i === 1 ? 'r2' : i === 2 ? 'r3' : ''}">${i + 1}</span></td>
            <td><div class="row" style="cursor:pointer" onclick="App.openProfile('${r.user_id}')"><div class="avatar sm">${avatarImg(null, r.user_id)}</div><span>${esc(r.name)}${String(r.user_id) === me ? ' <span class="badge">أنت</span>' : ''}</span>${i === 0 ? ' 👑' : ''}</div></td>
            <td><b style="color:var(--orange)">${r.percent}%</b></td>
            <td class="mut">${r.exams}</td></tr>`).join('')}
        </tbody></table>` : `<div class="empty">${icon('users')}<div>لسه مفيش نتائج مسجلة. أول امتحان يظهرك في الترتيب.</div><button class="btn primary" style="margin-top:12px" onclick="App.go('exams')">ابدأ امتحان</button></div>`}
      </div>`;
  }

  /* ---------- calculator ---------- */
  function viewCalc() {
    // ممنوع أثناء الامتحان إلا لو الأدمن فعّلها للامتحان ده
    if (EX && !EX.calculator) {
      return `<div class="card"><div class="empty">${icon('calculator')}<div>الآلة الحاسبة مقفولة أثناء الامتحان</div><small>الأدمن يقدر يفعّلها لامتحانات معينة</small><button class="btn primary" style="margin-top:12px" onclick="App.go('exam')">ارجع للامتحان</button></div></div>`;
    }
    setTimeout(() => { loadCalc().then(() => window.HS3Calc && window.HS3Calc.mount()).catch(() => toast('مش قادر أحمّل الآلة الحاسبة')); }, 0);
    return `<div class="calc-page">
      <div class="card calc-card" dir="ltr">
        <div class="calc-screen">
          <div class="calc-topbar"><span id="calcShiftTag"></span><span id="calcHypTag"></span><span id="calcMemTag"></span><span id="calcModeTag">DEG</span></div>
          <div class="calc-expr" id="calcExpr"></div>
          <div class="calc-ans" id="calcAns">0</div>
        </div>
        <div class="calc-pad" id="calcPad"></div>
      </div>
      <div class="card calc-histcard">
        <div class="card-h"><h3>${icon('history')} السجل</h3><span class="link" onclick="document.getElementById('calcHist').innerHTML=''">مسح</span></div>
        <div class="calc-hist" id="calcHist"></div>
        <div class="xs mut" style="margin-top:8px">اضغط على أي نتيجة عشان ترجعها · الكيبورد شغال (أرقام، + − * / ^ ! % ، Enter يساوي، Backspace مسح، Esc تصفير، p = π ، e = e ، s/c/t للدوال المثلثية)</div>
      </div>
    </div>`;
  }

  /* ---------- library ---------- */
  async function viewLibrary(param) {
    const subs = Store.content().subjects;
    const active = param || subs[0] && subs[0].slug;
    const lib = window.HS3_LIBRARY || {};
    const chs = Store.chaptersOf(active);
    return `
      <div class="phead"><h2>${icon('book-open')} المكتبة التعليمية</h2><div class="sub">ملخصات وقوانين وتعريفات لكل فصل</div></div>
      <div class="tabs" style="margin-bottom:14px">${subs.map(s => `<a class="tab ${active === s.slug ? 'on' : ''}" href="#/library/${s.slug}">${esc(s.name)}</a>`).join('')}</div>
      ${chs.map(c => {
        const L = lib[c.id] || { summary: 'لسه مفيش ملخص للفصل ده.', rules: [] };
        const n = Store.questionsOfChapter(c.id).length;
        return `<div class="card" style="margin-bottom:12px">
          <div class="card-h"><h3>${icon('bookmark')} ${esc(c.title)}</h3><span class="chip">${n} سؤال</span></div>
          <p class="sm" style="color:var(--txt2)">${esc(L.summary)}</p>
          ${(L.rules || []).length ? `<div style="margin-top:12px"><b class="sm">القواعد والقوانين:</b>
            <ul class="sm mut" style="margin:8px 0 0;padding-inline-start:18px;line-height:1.9">${L.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>` : ''}
          ${(L.terms || []).length ? `<div class="grid g2" style="margin-top:12px">
            ${L.terms.map(([t, d]) => `<div style="background:var(--panel3);border:1px solid var(--line);border-radius:10px;padding:10px"><b class="sm">${esc(t)}</b><div class="xs mut">${esc(d)}</div></div>`).join('')}</div>` : ''}
          <div class="row" style="margin-top:12px"><button class="btn sm primary" onclick="App.startPractice('${c.id}')">${icon('play')} حل أسئلة الفصل</button></div>
        </div>`;
      }).join('')}`;
  }

  /* ---------- settings ---------- */
  function prefs() { try { return JSON.parse(localStorage.getItem('hs3:prefs') || '{}'); } catch (e) { return {}; } }
  function setPref(k, v) { const p = prefs(); p[k] = v; localStorage.setItem('hs3:prefs', JSON.stringify(p)); }
  async function viewSettings() {
    const p = prefs();
    return `
      <div class="phead"><h2>${icon('settings')} الإعدادات</h2><div class="sub">خصص تجربتك حسب راحتك</div></div>
      <div class="grid g2">
        <div class="card"><div class="card-h"><h3>${icon('palette')} المظهر</h3></div>
          <div class="row" style="gap:8px">
            <button class="tab ${theme() === 'dark' ? 'on' : ''}" onclick="App.setTheme('dark')">${icon('moon')} داكن</button>
            <button class="tab ${theme() === 'light' ? 'on' : ''}" onclick="App.setTheme('light')">${icon('sun')} فاتح</button>
            <button class="tab" onclick="App.setTheme('system')">${icon('monitor')} النظام</button>
          </div>
          <div class="sm mut" style="margin-top:12px">الوضع الداكن هو الافتراضي، والفاتح مريح للعين في النهار.</div>
        </div>
        <div class="card"><div class="card-h"><h3>${icon('bell')} الإشعارات</h3></div>
          <div class="row sp" style="padding:8px 0"><span class="sm">تذكير بمواعيد المذاكرة</span>
            <button class="tab ${p.notify !== false ? 'on' : ''}" onclick="App.togglePref('notify')">${p.notify !== false ? 'مفعّل' : 'متوقف'}</button></div>
          <div class="row sp" style="padding:8px 0"><span class="sm">صوت عند الإجابة</span>
            <button class="tab ${p.sound ? 'on' : ''}" onclick="App.togglePref('sound')">${p.sound ? 'مفعّل' : 'متوقف'}</button></div>
          <div class="row sp" style="padding:8px 0"><span class="sm">تحدي يومي</span>
            <button class="tab ${p.daily !== false ? 'on' : ''}" onclick="App.togglePref('daily')">${p.daily !== false ? 'مفعّل' : 'متوقف'}</button></div>
        </div>
        <div class="card"><div class="card-h"><h3>${icon('database')} البيانات</h3></div>
          <div class="row sp" style="padding:8px 0"><span class="sm">وضع التشغيل</span>
            <span class="badge ${Store.isCloud ? 'g' : ''}">${Store.isCloud ? 'سحابي (Supabase)' : 'تجريبي محلي'}</span></div>
          <div class="sm mut" style="margin:8px 0 12px">${Store.isCloud ? 'حسابك ونتائجك محفوظة على السحابة وتظهر على أي جهاز.' : 'البيانات محفوظة على المتصفح فقط. لتفعيل الحسابات الحقيقية لازم ربط Supabase.'}</div>
          <button class="btn sm ghost" onclick="App.exportData()">${icon('download')} تصدير بياناتي</button>
        </div>
        <div class="card"><div class="card-h"><h3>${icon('user')} الحساب</h3></div>
          <div class="row"><div class="avatar">${avatarImg((Store.profile || {}).avatar_url, Store.user && Store.user.id)}</div>
            <div><b>${esc((Store.profile || {}).full_name || '')}</b><div class="xs mut">${esc((Store.user || {}).email || '')}</div></div></div>
          <div class="row" style="margin-top:14px;gap:8px;flex-wrap:wrap">
            <button class="btn sm ghost" onclick="App.go('account')">${icon('user-cog')} صفحة الحساب</button>
            <button class="btn sm danger" onclick="App.signOut()">${icon('log-out')} خروج</button>
          </div>
        </div>
        ${Store.isCloud ? secCardHtml() : ''}
      </div>`;
  }

  /* ---------- account ---------- */
  async function viewAccount() {
    const p = Store.profile || {};
    const res = await Store.myResults();
    const bm = await Store.myBookmarks();
    const avg = res.length ? Math.round(res.reduce((a, r) => a + Number(r.percent || 0), 0) / res.length) : 0;
    const xp = p.xp || 0, level = Math.max(1, Math.floor(xp / 500) + 1);
    const toNext = 500 - (xp % 500);
    const badges = [
      { t: 'البداية', ic: 'rocket', ok: res.length >= 1, d: 'حل أول امتحان' },
      { t: 'مجتهد', ic: 'flame', ok: res.length >= 5, d: '5 امتحانات' },
      { t: 'متفوق', ic: 'star', ok: avg >= 85, d: 'متوسط 85%' },
      { t: 'مثابر', ic: 'calendar-check', ok: true, d: 'حساب نشط' },
      { t: 'جامع الأسئلة', ic: 'bookmark', ok: bm.length >= 5, d: '5 أسئلة محفوظة' },
      { t: 'بطل التحدي', ic: 'trophy', ok: res.some(r => String(r.exam_id).startsWith('daily-')), d: 'تحدي يومي' }
    ];
    return `
      <div class="phead"><h2>${icon('user')} صفحة الحساب</h2></div>
      <div class="grid g3">
        <div class="card" style="text-align:center">
          <div class="avatar lg av-pick" style="margin:0 auto 10px" onclick="document.getElementById('avFile').click()" title="تغيير الصورة">
            ${avatarImg(p.avatar_url, Store.user && Store.user.id)}
          </div>
          <input type="file" id="avFile" accept="image/*" style="display:none" onchange="App.uploadAvatar(this)">
          <button class="btn sm ghost" onclick="document.getElementById('avFile').click()">${icon('camera')} ${p.avatar_url ? 'تغيير الصورة' : 'إضافة صورة'}</button>
          <h3 style="margin-top:10px">${esc(p.display_name || p.full_name || '')} ${p.verified ? `<span class="vbadge" title="حساب موثّق">${icon('check-circle-2')}</span>` : ''}</h3>
          ${p.username ? `<div class="sm mut ltr">@${esc(p.username)}</div>` : ''}
          <div class="sm mut">${esc((Store.user || {}).email || '')}</div>
          <div class="row" style="justify-content:center;margin-top:10px"><span class="chip on">${icon('crown')} المستوى ${level}</span></div>
          <div class="bar" style="margin-top:14px"><i style="width:${(xp % 500) / 5}%"></i></div>
          <div class="xs mut" style="margin-top:6px">${toNext} XP للمستوى ${level + 1}</div>
          <button class="btn sm ghost" style="margin-top:14px" onclick="App.editName()">${icon('pencil')} تعديل الاسم</button>
          <label class="field" style="text-align:start;margin-top:14px"><span>اسم المستخدم (لرابط ملفك الشخصي)</span>
            <input id="accUser" class="ltr" placeholder="username" value="${esc(p.username || '')}">
          </label>
          ${p.username ? `<div class="xs mut" style="text-align:start;margin-top:-4px">رابطك: <span class="ltr">${location.origin}${location.pathname}#/u/${esc(p.username)}</span> · تقدر تغيّره كل 30 يوم</div>` : ''}
          <button class="btn sm ghost" style="margin-top:8px;width:100%" onclick="App.saveUsername()">${icon('save')} حفظ اسم المستخدم</button>
          <label class="field" style="text-align:start;margin-top:14px"><span>الاسم المستعار (يظهر للناس)</span>
            <input id="accNick" placeholder="مثال: كابتن كيميا" value="${esc(p.display_name || '')}">
          </label>
          <button class="btn sm ghost" style="margin-top:8px;width:100%" onclick="App.saveNick()">${icon('save')} حفظ الاسم المستعار</button>
          <input type="file" id="coverFile" accept="image/*" style="display:none" onchange="App.uploadCover(this)">
          <button class="btn sm ghost" style="margin-top:8px;width:100%" onclick="document.getElementById('coverFile').click()">${icon('image')} ${p.cover_url ? 'تغيير صورة الغلاف' : 'إضافة صورة غلاف'}</button>
          <label class="field" style="text-align:start;margin-top:14px"><span>رقم الموبايل (اختياري)</span>
            <input id="accPhone" class="ltr" inputmode="tel" placeholder="01xxxxxxxxx" value="${esc(p.phone || '')}">
          </label>
          <div class="xs mut" style="text-align:start;margin-top:-4px">مش إجباري. بيظهر للإدارة بس ومش بيظهر لأي طالب تاني.</div>
          <button class="btn sm ghost" style="margin-top:8px;width:100%" onclick="App.savePhone()">${icon('save')} حفظ الرقم</button>
          <label class="field" style="text-align:start;margin-top:14px"><span>نبذة عنك (تظهر في ملفك العام)</span>
            <textarea id="accBio" style="min-height:70px" maxlength="240" placeholder="مثال: طالب علمي، بحب الكيمياء وبذاكر يوميًا">${esc(p.bio || '')}</textarea>
          </label>
          <button class="btn sm ghost" style="margin-top:8px;width:100%" onclick="App.saveBio()">${icon('save')} حفظ النبذة</button>
        </div>
        <div class="card">
          <div class="card-h"><h3>${icon('bar-chart-3')} إحصائياتي</h3></div>
          <div class="statline"><span class="ic">${icon('star')}</span>نقاط الخبرة<b class="num">${nf(xp)}</b></div>
          <div class="statline"><span class="ic">${icon('file-check')}</span>الامتحانات<b>${res.length}</b></div>
          <div class="statline"><span class="ic">${icon('target')}</span>المتوسط<b>${avg}%</b></div>
          <div class="statline"><span class="ic">${icon('bookmark')}</span>أسئلة محفوظة<b>${bm.length}</b></div>
        </div>
        <div class="card">
          <div class="card-h"><h3>${icon('award')} الإنجازات</h3></div>
          <div class="grid g2" style="gap:8px">
            ${badges.map(b => `<div style="text-align:center;padding:10px;border-radius:12px;border:1px solid var(--line);background:${b.ok ? 'rgba(255,122,24,.08)' : 'var(--panel3)'};opacity:${b.ok ? 1 : .45}">
              <div style="color:${b.ok ? 'var(--orange)' : 'var(--mut)'}">${icon(b.ic)}</div>
              <div class="xs b">${b.t}</div><div style="font-size:10px;color:var(--mut)">${b.d}</div></div>`).join('')}
          </div>
        </div>
      </div>
      <div class="card" style="margin-top:14px"><div class="card-h"><h3>${icon('bookmark')} الأسئلة المحفوظة</h3></div>
        ${bm.length ? bm.map(b => { const q = Store.question(b.question_id); if (!q) return ''; return `<div class="review-item"><div class="qtext ${q.ltr ? 'en' : ''}" style="font-size:14px">${esc(q.text)}</div>
          <div class="xs mut" style="margin-top:6px">الإجابة: ${esc(q.options[q.correct])}</div></div>`; }).join('')
          : `<div class="empty">${icon('bookmark')}<div>مفيش أسئلة محفوظة. اضغط أيقونة الحفظ وإنت بتحل.</div></div>`}
      </div>`;
  }

  /* ---------- Phase 5a: security & identity UI ---------- */
  function secCardHtml() {
    const pf = Store.profile || {};
    const admin = Store.isAdmin && Store.isAdmin();
    return `
      <div class="card"><div class="card-h"><h3>${icon('shield-check')} الأمان</h3></div>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button class="btn sm ghost" onclick="App.changePass()">${icon('settings')} تغيير كلمة المرور</button>
          <button class="btn sm ghost" onclick="App.changeEmail()">${icon('send')} تغيير الإيميل</button>
          <button class="btn sm ghost" onclick="App.openSecurity('devices')">${icon('monitor')} الأجهزة والجلسات</button>
          <button class="btn sm ghost" onclick="App.openSecurity('log')">${icon('history')} سجل الأمان</button>
          <button class="btn sm ghost" onclick="App.recoveryGen()">${icon('save')} رموز الاسترداد</button>
          ${admin ? `<button class="btn sm ghost" onclick="App.mfaStart()">${icon('shield')} المصادقة الثنائية (TOTP)</button>` : ''}
        </div>
        <div class="xs mut" style="margin-top:10px">تغيير كلمة المرور بيسجّل خروج كل أجهزتك التانية تلقائيًا.</div>
      </div>
      <div class="card"><div class="card-h"><h3>${icon('user')} الخصوصية</h3></div>
        <div class="row sp" style="padding:8px 0"><span class="sm">إظهار نشاطي (آخر ظهور ونتائجي)</span>
          <button class="tab ${pf.show_activity !== false ? 'on' : ''}" onclick="App.privacyToggle('show_activity')">${pf.show_activity !== false ? 'مفعّل' : 'متوقف'}</button></div>
        <div class="row sp" style="padding:8px 0"><span class="sm">السماح بالرسائل الخاصة</span>
          <button class="tab ${pf.allow_messages !== false ? 'on' : ''}" onclick="App.privacyToggle('allow_messages')">${pf.allow_messages !== false ? 'مفعّل' : 'متوقف'}</button></div>
        <div class="row sp" style="padding:8px 0"><span class="sm">الظهور في البحث ولوحة الترتيب</span>
          <button class="tab ${pf.discoverable !== false ? 'on' : ''}" onclick="App.privacyToggle('discoverable')">${pf.discoverable !== false ? 'مفعّل' : 'متوقف'}</button></div>
        <div class="row" style="margin-top:8px"><button class="btn sm ghost" onclick="App.openSecurity('blocks')">${icon('shield-alert')} المستخدمون المحظورون</button></div>
      </div>`;
  }

  function changePass() {
    const el = document.createElement('div');
    el.className = 'modal-bg'; el.onclick = (e) => { if (e.target === el) el.remove(); };
    el.innerHTML = `<div class="modal"><div class="row sp" style="margin-bottom:12px"><h3>${icon('settings')} تغيير كلمة المرور</h3>
      <button class="iconbtn" onclick="this.closest('.modal-bg').remove()">${icon('x')}</button></div>
      <label class="field"><span>كلمة المرور الجديدة</span>
        <div class="pw-wrap"><input id="cpPass" type="password" autocomplete="new-password" oninput="App.pwMeter(this.value)"><button type="button" class="pw-eye" onclick="App.pwToggle('cpPass',this)">${icon('eye')}</button></div></label>
      ${passMeterHtml()}
      <label class="field"><span>تأكيد كلمة المرور</span><input id="cpPass2" type="password" autocomplete="new-password"></label>
      <div class="xs mut" style="margin-bottom:10px">كل أجهزتك التانية هتسجّل خروج فورًا بعد التغيير.</div>
      <div id="cpErr" class="sm" style="color:#f87171;margin-bottom:8px"></div>
      <button class="btn primary" style="width:100%" onclick="App.secAction('pass',this)">${icon('check')} حفظ</button></div>`;
    document.body.appendChild(el); paint();
  }
  function changeEmail() {
    const el = document.createElement('div');
    el.className = 'modal-bg'; el.onclick = (e) => { if (e.target === el) el.remove(); };
    el.innerHTML = `<div class="modal"><div class="row sp" style="margin-bottom:12px"><h3>${icon('send')} تغيير الإيميل</h3>
      <button class="iconbtn" onclick="this.closest('.modal-bg').remove()">${icon('x')}</button></div>
      <p class="sm mut">هيتبعت رابط تأكيد للإيميلين القديم والجديد قبل ما التغيير يتم.</p>
      <label class="field"><span>الإيميل الجديد</span><input id="ceEmail" type="email" class="ltr" placeholder="you@example.com"></label>
      <div id="ceErr" class="sm" style="color:#f87171;margin-bottom:8px"></div>
      <button class="btn primary" style="width:100%" onclick="App.secAction('email',this)">${icon('check')} إرسال التأكيد</button></div>`;
    document.body.appendChild(el); paint();
  }

  const SEC_EVENTS = {
    login: 'تسجيل دخول', new_device: 'جهاز جديد سجّل دخول', password_change: 'تغيير كلمة المرور',
    email_change_requested: 'طلب تغيير الإيميل', device_revoked: 'إخراج جهاز', signout_others: 'تسجيل خروج كل الأجهزة الأخرى',
    privacy_updated: 'تحديث الخصوصية', profile_updated: 'تحديث الملف', recovery_codes_generated: 'إنشاء رموز استرداد',
    revoked_device_used: 'جهاز مُخرَج حاول الدخول', account_disabled: 'تعطيل الحساب', account_delete_requested: 'طلب حذف الحساب'
  };

  async function openSecurity(tab) {
    const el = document.createElement('div');
    el.className = 'modal-bg'; el.id = 'secModal';
    el.onclick = (e) => { if (e.target === el) el.remove(); };
    el.innerHTML = `<div class="modal" style="width:min(560px,100%)"><div class="row sp" style="margin-bottom:12px">
      <h3>${icon('shield-check')} ${tab === 'devices' ? 'الأجهزة والجلسات' : tab === 'log' ? 'سجل الأمان' : 'المستخدمون المحظورون'}</h3>
      <button class="iconbtn" onclick="this.closest('.modal-bg').remove()">${icon('x')}</button></div>
      <div id="secBody"><div class="empty">${icon('clock')} بيحمّل...</div></div></div>`;
    document.body.appendChild(el); paint();
    const body = () => $('#secBody');
    try {
      if (tab === 'devices') {
        const ds = await Store.devicesList();
        body().innerHTML = (ds.length ? ds.map(d => `<div class="dev-row">
            <div class="dev-ic">${icon('monitor')}</div>
            <div style="flex:1"><b>${esc(d.label || 'جهاز')}</b> ${d.current ? '<span class="chip on">هذا الجهاز</span>' : ''} ${d.trusted ? '<span class="chip">موثوق</span>' : ''} ${d.revoked ? '<span class="chip" style="color:#f87171">مُخرَج</span>' : ''}
              <div class="xs mut">أول دخول ${new Date(d.first_seen).toLocaleDateString('ar-EG')} · آخر نشاط ${new Date(d.last_seen).toLocaleString('ar-EG')}</div></div>
            ${!d.current && !d.revoked ? `<button class="btn sm danger" onclick="App.secAction('revoke:${d.id}',this)">إخراج</button>` : ''}
            ${!d.revoked ? `<button class="btn sm ghost" onclick="App.secAction('trust:${d.id}:${d.trusted ? 0 : 1}',this)">${d.trusted ? 'إلغاء الثقة' : 'وثّق'}</button>` : ''}
          </div>`).join('') : '<div class="empty">مفيش أجهزة مسجلة</div>') +
          `<button class="btn danger" style="width:100%;margin-top:12px" onclick="App.secAction('outothers',this)">${icon('log-out')} تسجيل خروج كل الأجهزة الأخرى</button>`;
      } else if (tab === 'log') {
        const rows = await Store.secLogList(30);
        body().innerHTML = rows.length ? rows.map(r => `<div class="dev-row">
            <div class="dev-ic">${icon(r.event === 'new_device' || r.event === 'revoked_device_used' ? 'shield-alert' : 'check')}</div>
            <div style="flex:1"><b>${esc(SEC_EVENTS[r.event] || r.event)}</b>
              <div class="xs mut">${new Date(r.created_at).toLocaleString('ar-EG')}${r.meta && r.meta.device ? ' · ' + esc(r.meta.device) : ''}</div></div>
          </div>`).join('') : '<div class="empty">مفيش أحداث لسه</div>';
      } else if (tab === 'blocks') {
        const blocks = await Store.myBlocks();
        const profs = Store.state && Store.state.profiles ? Store.state.profiles : [];
        body().innerHTML = blocks.length ? blocks.map(b => {
          const pr = profs.find(x => String(x.id) === String(b.blocked_id)) || {};
          return `<div class="dev-row"><div class="dev-ic">${icon('user')}</div>
            <div style="flex:1"><b>${esc(pr.full_name || 'طالب')}</b><div class="xs mut">محظور منذ ${new Date(b.created_at).toLocaleDateString('ar-EG')}</div></div>
            <button class="btn sm ghost" onclick="App.unblockUser('${b.blocked_id}')">إلغاء الحظر</button></div>`;
        }).join('') : '<div class="empty">مفيش مستخدمين محظورين</div>';
      }
    } catch (e) { body().innerHTML = `<div class="empty">حصل خطأ: ${esc(e.message)}</div>`; }
    paint();
  }

  async function secAction(act, btn) {
    try {
      if (act === 'pass') {
        const p1 = $('#cpPass').value, p2 = $('#cpPass2').value;
        if (passScore(p1) < 2) { $('#cpErr').textContent = 'كلمة المرور ضعيفة — 8 حروف على الأقل وفيها حروف وأرقام'; return; }
        if (p1 !== p2) { $('#cpErr').textContent = 'كلمتا المرور مش متطابقتين'; return; }
        await Store.passwordChange(p1);
        btn.closest('.modal-bg').remove(); toast('تم تغيير كلمة المرور ✓ سجّلت خروج باقي الأجهزة');
      } else if (act === 'email') {
        const em = $('#ceEmail').value.trim();
        if (!/^\S+@\S+\.\S+$/.test(em)) { $('#ceErr').textContent = 'اكتب إيميل صحيح'; return; }
        await Store.emailChange(em);
        btn.closest('.modal-bg').remove(); toast('تم إرسال رابط التأكيد للإيميل الجديد');
      } else if (act.startsWith('revoke:')) {
        await Store.deviceRevoke(act.split(':')[1]); toast('تم إخراج الجهاز'); openSecurityRefresh('devices');
      } else if (act.startsWith('trust:')) {
        const [, id, on] = act.split(':');
        await Store.deviceTrust(id, on === '1'); openSecurityRefresh('devices');
      } else if (act === 'outothers') {
        await Store.signOutOthers(); toast('تم تسجيل خروج كل الأجهزة الأخرى');
      }
    } catch (e) { toast(e.message || 'حصل خطأ'); }
  }
  function openSecurityRefresh(tab) {
    const m = $('#secModal'); if (m) m.remove();
    openSecurity(tab);
  }

  async function recoveryGen() {
    try {
      const codes = await Store.recoveryGenerate();
      const el = document.createElement('div');
      el.className = 'modal-bg'; el.onclick = (e) => { if (e.target === el) el.remove(); };
      el.innerHTML = `<div class="modal"><div class="row sp" style="margin-bottom:12px"><h3>${icon('save')} رموز الاسترداد</h3>
        <button class="iconbtn" onclick="this.closest('.modal-bg').remove()">${icon('x')}</button></div>
        <p class="sm" style="color:#fbbf24">احفظ الرموز دي في مكان آمن. بتظهر مرة واحدة بس، وكل رمز بيتستخدم مرة واحدة.</p>
        <div class="rcode-grid">${codes.map(c => `<code>${esc(c)}</code>`).join('')}</div>
        <button class="btn ghost" style="width:100%;margin-top:12px" onclick="navigator.clipboard && navigator.clipboard.writeText('${codes.join('\n')}');this.textContent='تم النسخ ✓'">${icon('copy')} نسخ كل الرموز</button></div>`;
      document.body.appendChild(el); paint();
    } catch (e) { toast(e.message || 'حصل خطأ'); }
  }

  async function privacyToggle(k) {
    const pf = Store.profile || {};
    const cur = pf[k] !== false;
    try { await Store.privacyUpdate({ [k]: !cur }); render(); }
    catch (e) { toast(e.message || 'حصل خطأ'); }
  }

  async function unblockUser(id) {
    try { await Store.unblockUser(id); openSecurityRefresh('blocks'); toast('تم إلغاء الحظر'); }
    catch (e) { toast(e.message || 'حصل خطأ'); }
  }

  async function saveUsername() {
    const v = (($('#accUser') || {}).value || '').trim();
    if (!v) return toast('اكتب اسم المستخدم');
    try { await Store.profileUpdate({ username: v }); toast('تم حفظ اسم المستخدم ✓'); render(); }
    catch (e) { toast(e.message); }
  }
  async function saveNick() {
    const v = (($('#accNick') || {}).value || '').trim();
    if (!v) return toast('اكتب الاسم المستعار');
    try { await Store.profileUpdate({ display_name: v }); toast('تم الحفظ ✓'); render(); }
    catch (e) { toast(e.message); }
  }
  async function uploadCover(input) {
    const f = input && input.files && input.files[0];
    if (!f) return;
    if (!/^image\//.test(f.type) || f.size > 2 * 1024 * 1024) { toast('صورة حتى 2MB'); input.value = ''; return; }
    try {
      const url = await Store.chatUploadImage(f);
      await Store.profileUpdate({ cover_url: url });
      toast('تم تحديث الغلاف ✓'); render();
    } catch (e) { toast(e.message || 'الرفع فشل'); }
    input.value = '';
  }

  let MFA = null;
  async function mfaStart() {
    try {
      MFA = await Store.mfaEnrollTOTP();
      const el = document.createElement('div');
      el.className = 'modal-bg'; el.id = 'mfaModal';
      el.innerHTML = `<div class="modal"><div class="row sp" style="margin-bottom:12px"><h3>${icon('shield')} المصادقة الثنائية</h3>
        <button class="iconbtn" onclick="this.closest('.modal-bg').remove()">${icon('x')}</button></div>
        <p class="sm mut">افتح تطبيق Authenticator وضيف الحساب بالكود ده:</p>
        <code class="rcode" style="display:block;text-align:center;font-size:15px;padding:10px">${esc(MFA.secret)}</code>
        <label class="field" style="margin-top:10px"><span>كود التحقق (6 أرقام)</span><input id="mfaCode" class="ltr" inputmode="numeric" maxlength="6" placeholder="123456" style="text-align:center;letter-spacing:6px;font-size:20px"></label>
        <div id="mfaErr" class="sm" style="color:#f87171;margin-bottom:8px"></div>
        <button class="btn primary" style="width:100%" onclick="App.mfaConfirm()">${icon('check')} تفعيل</button></div>`;
      document.body.appendChild(el); paint();
    } catch (e) { toast(e.message || 'حصل خطأ'); }
  }
  async function mfaConfirm() {
    const code = (($('#mfaCode') || {}).value || '').trim();
    try {
      await Store.mfaVerifyTOTP(MFA.factorId, code);
      const m = $('#mfaModal'); if (m) m.remove();
      toast('المصادقة الثنائية مفعّلة ✓');
    } catch (e) { const el = $('#mfaErr'); if (el) el.textContent = 'الكود غلط، جرّب تاني'; }
  }
  async function mfaDisable() {
    try {
      const fs = await Store.mfaFactors();
      for (const f of fs) await Store.mfaUnenroll(f.id);
      toast('تم إيقاف المصادقة الثنائية');
    } catch (e) { toast(e.message || 'حصل خطأ'); }
  }

  async function viewPublicProfile(username) {
    const pr = await Store.profileByUsername(username || '');
    if (!pr || pr.discoverable === false) {
      return `<div class="card"><div class="empty">${icon('user')}<div>الملف ده مش موجود أو مخفي</div></div></div>`;
    }
    const res = await Store.allResults();
    const mine = res.filter(r => String(r.user_id) === String(pr.id));
    const avg = mine.length ? Math.round(mine.reduce((a, r) => a + Number(r.percent || 0), 0) / mine.length) : 0;
    return `<div class="card" style="padding:0;overflow:hidden">
      <div class="pcover" ${pr.cover_url ? `style="background-image:url('${esc(pr.cover_url)}')"` : ''}></div>
      <div style="padding:0 20px 20px;text-align:center">
        <div class="avatar lg" style="margin:-36px auto 8px;border:3px solid var(--panel)">
          ${avatarImg(pr.avatar_url, pr.id)}</div>
        <h3>${esc(pr.display_name || pr.full_name || 'طالب')} ${pr.verified ? `<span class="vbadge" title="حساب موثّق">${icon('check-circle-2')}</span>` : ''}</h3>
        <div class="sm mut ltr">@${esc(pr.username || '')}</div>
        ${pr.role && pr.role !== 'student' ? '<span class="badge-mini">إدارة</span>' : ''}
        ${pr.bio ? `<div class="sm mut" style="margin-top:10px">${esc(pr.bio)}</div>` : ''}
        <div class="row" style="justify-content:center;gap:8px;margin-top:12px">
          <span class="chip">${icon('file-check')} ${mine.length} امتحان</span>
          ${pr.show_activity !== false ? `<span class="chip">${icon('target')} متوسط ${avg}%</span>` : ''}
          <span class="chip">${icon('calendar-days')} عضو منذ ${new Date(pr.created_at).toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' })}</span>
        </div>
      </div>
    </div>`;
  }

  /* ---------- avatar + phone ---------- */
  let CROP = null;
  async function uploadAvatar(input) {
    const f = input && input.files && input.files[0];
    if (!f) return;
    if (!/^image\//.test(f.type)) { toast('اختار صورة (JPG أو PNG).'); return; }
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => { CROP = { img, url, s: 1, x: 0, y: 0 }; openCrop(); };
    img.onerror = () => { URL.revokeObjectURL(url); toast('الصورة مش مقروءة'); };
    img.src = url;
    input.value = '';
  }
  function openCrop() {
    const el = document.createElement('div');
    el.className = 'modal-bg';
    el.id = 'cropModal';
    el.innerHTML = `<div class="modal" style="max-width:420px">
      <div class="row sp" style="margin-bottom:12px"><h3>${icon('camera')} تعديل الصورة</h3>
        <button class="iconbtn" onclick="App.cropCancel()">${icon('x')}</button></div>
      <div class="xs mut" style="margin-bottom:8px">اسحب الصورة بصباعك أو بالماوس، وكبّر بالشريط.</div>
      <canvas id="cropCanvas" width="320" height="320" style="width:100%;max-width:320px;display:block;margin:0 auto;border-radius:50%;touch-action:none;cursor:grab;background:#0b0b11"></canvas>
      <input id="cropZoom" type="range" min="1" max="3" step="0.01" value="1" style="width:100%;margin-top:14px" oninput="App.cropSetZoom(this.value)">
      <div class="row" style="gap:8px;margin-top:14px">
        <button class="btn primary" style="flex:1" onclick="App.cropSave(this)">${icon('check')} حفظ الصورة</button>
        <button class="btn ghost" onclick="App.cropCancel()">إلغاء</button>
      </div>
    </div>`;
    document.body.appendChild(el);
    paint();
    cropDraw();
    const cv = document.getElementById('cropCanvas');
    let drag = null;
    cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, ox: CROP.x, oy: CROP.y }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => {
      if (!drag) return;
      const k = 320 / cv.getBoundingClientRect().width;
      CROP.x = drag.ox + (e.clientX - drag.x) * k;
      CROP.y = drag.oy + (e.clientY - drag.y) * k;
      cropDraw();
    });
    cv.addEventListener('pointerup', () => { drag = null; });
    cv.addEventListener('pointercancel', () => { drag = null; });
  }
  function cropBase() {
    const { img } = CROP;
    return Math.max(320 / img.width, 320 / img.height);
  }
  function cropDraw() {
    const cv = document.getElementById('cropCanvas');
    if (!cv || !CROP) return;
    const x = cv.getContext('2d');
    x.clearRect(0, 0, 320, 320);
    const k = cropBase() * CROP.s;
    const w = CROP.img.width * k, h = CROP.img.height * k;
    // keep the image covering the square
    CROP.x = Math.min(0, Math.max(320 - w, CROP.x));
    CROP.y = Math.min(0, Math.max(320 - h, CROP.y));
    x.drawImage(CROP.img, CROP.x, CROP.y, w, h);
  }
  function cropSetZoom(v) { if (!CROP) return; CROP.s = Number(v) || 1; cropDraw(); }
  async function cropSave(btn) {
    if (!CROP) return;
    if (btn) { btn.disabled = true; btn.textContent = 'جاري الرفع...'; }
    try {
      const cv = document.getElementById('cropCanvas');
      const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.88));
      const url = await Store.uploadAvatar(blob);
      if (Store.profile) Store.profile.avatar_url = url;
      closeCrop();
      toast('تم حفظ الصورة');
      render();
    } catch (e) {
      toast('مش قدرنا نحفظ الصورة: ' + (e.message || e));
      if (btn) { btn.disabled = false; btn.textContent = 'حفظ الصورة'; }
    }
  }
  function closeCrop() {
    const m = document.getElementById('cropModal');
    if (m) m.remove();
    if (CROP && CROP.url) URL.revokeObjectURL(CROP.url);
    CROP = null;
  }
  function cropCancel() { closeCrop(); }
  function shrinkImage(file, size) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const c = document.createElement('canvas');
        const r = Math.min(size / img.width, size / img.height, 1);
        c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(b => b ? resolve(b) : reject(new Error('تحويل الصورة فشل')), 'image/jpeg', 0.86);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('الصورة مش مقروءة')); };
      img.src = url;
    });
  }
  async function saveBio() {
    const el = document.getElementById('accBio');
    if (!el) return;
    const v = String(el.value || '').trim().slice(0, 240);
    try { await Store.updateProfile({ bio: v || null }); toast(v ? 'تم حفظ النبذة' : 'تم مسح النبذة'); }
    catch (e) { toast('مش قدرنا نحفظ: ' + (e.message || e)); }
  }

  async function savePhone() {
    const el = document.getElementById('accPhone');
    if (!el) return;
    const v = String(el.value || '').trim();
    if (v && !/^[0-9+\-\s()]{6,20}$/.test(v)) { toast('اكتب رقم موبايل صحيح أو سيب الخانة فاضية.'); return; }
    try {
      await Store.updateProfile({ phone: v || null });
      toast(v ? 'تم حفظ رقم الموبايل' : 'تم مسح الرقم');
    } catch (e) { toast('مش قدرنا نحفظ: ' + (e.message || e)); }
  }

  async function openProfile(userId) {
    let rows = [];
    try { rows = await Store.publicProfiles(); } catch (e) {}
    const p = rows.find(r => String(r.id) === String(userId)) || {};
    const el = document.createElement('div');
    el.className = 'modal-bg';
    el.innerHTML = `<div class="modal" style="max-width:380px;text-align:center">
      <div class="row sp" style="margin-bottom:6px"><span></span>
        <button class="iconbtn" onclick="this.closest('.modal-bg').remove()">${icon('x')}</button></div>
      <div class="avatar lg" style="margin:0 auto 10px;overflow:hidden">${avatarImg(p.avatar_url, p.id)}</div>
      <h3>${esc(p.full_name || 'طالب')}</h3>
      <div class="row" style="justify-content:center;gap:8px;margin-top:6px">
        <span class="chip on">${icon('crown')} المستوى ${p.level || 1}</span>
        <span class="chip">${nf(p.xp || 0)} XP</span>
      </div>
      <div class="sm mut" style="margin-top:14px;line-height:1.7">${p.bio ? esc(p.bio) : 'مفيش نبذة لسه.'}</div>
    </div>`;
    document.body.appendChild(el);
    paint();
  }

  /* ---------- auth ---------- */
  function passScore(v) {
    let sc = 0;
    if (v.length >= 8) sc++;
    if (v.length >= 12) sc++;
    if (/[0-9]/.test(v) && /[a-zA-Z]/.test(v)) sc++;
    if (/[^a-zA-Z0-9]/.test(v)) sc++;
    return sc; // 0..4
  }
  function passMeterHtml() {
    return `<div class="pwmeter" id="pwMeter" style="display:none"><i></i><i></i><i></i><i></i></div><div class="xs mut" id="pwLabel"></div>`;
  }
  function authScreen(mode) {
    const up = mode === 'register';
    return `<div class="auth-wrap"><div class="auth-card">
      <div class="brand"><span class="cap">${icon('graduation-cap')}</span><div>High School 3<small>Complete Study Platform</small></div></div>
      <h2>${up ? 'إنشاء حساب جديد' : 'تسجيل الدخول'}</h2>
      <p class="sub">${up ? 'اعمل حسابك وابدأ مذاكرتك' : 'ادخل لمتابعة تقدمك ونتائجك'}</p>
      ${up ? `
      <label class="field"><span>الاسم بالكامل</span><input id="auName" placeholder="اسمك الثلاثي"></label>
      <div class="grid g2" style="gap:10px">
        <label class="field"><span>اسم المستخدم</span><input id="auUser" class="ltr" placeholder="username" autocomplete="username"></label>
        <label class="field"><span>الاسم المستعار (يظهر للناس)</span><input id="auNick" placeholder="مثال: كابتن كيميا"></label>
      </div>` : ''}
      <label class="field"><span>الإيميل</span><input id="auEmail" type="email" class="ltr" placeholder="you@example.com" autocomplete="email"></label>
      <label class="field"><span>كلمة المرور</span>
        <div class="pw-wrap"><input id="auPass" type="password" placeholder="••••••••" autocomplete="${up ? 'new-password' : 'current-password'}"
          ${up ? `oninput="App.pwMeter(this.value)"` : ''}><button type="button" class="pw-eye" onclick="App.pwToggle('auPass',this)">${icon('eye')}</button></div>
      </label>
      ${up ? passMeterHtml() + `
      <label class="field"><span>تأكيد كلمة المرور</span>
        <div class="pw-wrap"><input id="auPass2" type="password" placeholder="••••••••" autocomplete="new-password"><button type="button" class="pw-eye" onclick="App.pwToggle('auPass2',this)">${icon('eye')}</button></div>
      </label>
      <label class="field"><span>تاريخ الميلاد</span><input id="auDob" type="date" min="2005-01-01" max="2014-12-31"></label>
      <label class="row" style="gap:8px;margin:4px 0 10px;cursor:pointer;font-size:13px"><input type="checkbox" id="auTerms" style="width:17px;height:17px"> <span>أوافق على شروط استخدام المنصة وقواعد المحادثة</span></label>
      <div class="xs mut" style="margin-top:-6px">تاريخ ميلادك خاص — يظهر للإدارة فقط.</div>` : `
      <label class="row" style="gap:8px;margin:-4px 0 10px;cursor:pointer;font-size:13px"><input type="checkbox" id="auRemember" ${Store.rememberedPref() ? 'checked' : ''} style="width:17px;height:17px"> <span>افتكرني على هذا الجهاز</span></label>`}
      <div id="auErr" class="sm" style="color:#f87171;margin-bottom:8px"></div>
      <button class="btn primary" style="width:100%" onclick="App.submitAuth('${up ? 'up' : 'in'}')">${up ? 'إنشاء الحساب' : 'دخول'} ${icon('arrow-left')}</button>
      ${up ? '' : `<div class="center sm" style="margin-top:12px"><a class="link" onclick="App.forgotPass()">نسيت كلمة المرور؟</a></div>`}
      <div class="center sm mut" style="margin-top:10px">${up ? 'عندك حساب؟' : 'مفيش حساب؟'} <a class="link" href="#/${up ? 'login' : 'register'}">${up ? 'سجّل دخول' : 'اعمل حساب'}</a></div>
    </div></div>`;
  }

  function pwToggle(id, btn) {
    const el = $('#' + id); if (!el) return;
    el.type = el.type === 'password' ? 'text' : 'password';
    btn.style.color = el.type === 'text' ? 'var(--orange)' : '';
  }
  function pwMeter(v) {
    const m = $('#pwMeter'), l = $('#pwLabel');
    if (!m) return;
    if (!v) { m.style.display = 'none'; l.textContent = ''; return; }
    m.style.display = 'flex';
    const sc = passScore(v);
    const labels = ['ضعيفة جدًا', 'ضعيفة', 'وسط', 'قوية', 'قوية جدًا'];
    const cols = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#22c55e'];
    [...m.children].forEach((bar, i) => { bar.style.background = i < Math.max(1, sc) ? cols[sc] : 'var(--line)'; });
    l.textContent = 'قوة كلمة المرور: ' + labels[sc];
    l.style.color = cols[sc];
  }

  async function submitAuth(mode) {
    const email = (($('#auEmail') || {}).value || '').trim();
    const pass = ($('#auPass') || {}).value || '';
    const err = $('#auErr');
    const fail = (m) => { err.textContent = m; };
    if (!/^\S+@\S+\.\S+$/.test(email)) return fail('اكتب إيميل صحيح');
    if (pass.length < 8) return fail('كلمة المرور 8 حروف على الأقل');
    err.textContent = '';
    const em = email.toLowerCase();
    try {
      if (mode === 'up') {
        const name = (($('#auName') || {}).value || '').trim();
        const username = (($('#auUser') || {}).value || '').trim();
        const nick = (($('#auNick') || {}).value || '').trim();
        const pass2 = ($('#auPass2') || {}).value || '';
        const dob = ($('#auDob') || {}).value || '';
        const terms = $('#auTerms') && $('#auTerms').checked;
        if (!name) return fail('اكتب اسمك بالكامل');
        if (!username) return fail('اختار اسم مستخدم');
        if (!nick) return fail('اختار اسم مستعار يظهر للناس');
        if (pass !== pass2) return fail('كلمتا المرور مش متطابقتين');
        if (passScore(pass) < 2) return fail('كلمة المرور ضعيفة — خلّيها 8 حروف على الأقل وفيها حروف وأرقام');
        if (!dob) return fail('اختار تاريخ ميلادك');
        if (!terms) return fail('لازم توافق على الشروط');
        await Store.signUpFull(email, pass, { name, username, displayName: nick, dob, termsOk: terms });
      } else {
        Store.loginGuard(em);
        Store.setRemember($('#auRemember') ? $('#auRemember').checked : true);
        try { await withTimeout(Store.signIn(email, pass), 25000); Store.loginReset(em); }
        catch (e) { Store.loginFailed(em); throw e; }
      }
      try { await withTimeout(Store.loadContent(true), 45000); } catch (e) {}
      go('home'); render();
    } catch (e) { fail(e.message || 'حصل خطأ'); }
  }

  function forgotPass() {
    const el = document.createElement('div');
    el.className = 'modal-bg'; el.onclick = (e) => { if (e.target === el) el.remove(); };
    el.innerHTML = `<div class="modal"><div class="row sp" style="margin-bottom:12px"><h3>${icon('shield-check')} استعادة كلمة المرور</h3>
      <button class="iconbtn" onclick="this.closest('.modal-bg').remove()">${icon('x')}</button></div>
      <p class="sm mut">هنبعت لإيميلك رابط تعيين كلمة مرور جديدة.</p>
      <label class="field"><span>الإيميل</span><input id="fpEmail" type="email" class="ltr" placeholder="you@example.com"></label>
      <div id="fpMsg" class="sm" style="margin-bottom:8px"></div>
      <button class="btn primary" style="width:100%" onclick="App.forgotPassSend(this)">${icon('send')} إرسال الرابط</button></div>`;
    document.body.appendChild(el); paint();
  }
  async function forgotPassSend(btn) {
    const email = ($('#fpEmail') || {}).value || '';
    const msg = $('#fpMsg');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { msg.style.color = '#f87171'; msg.textContent = 'اكتب إيميل صحيح'; return; }
    try {
      await Store.passwordResetRequest(email);
      msg.style.color = '#22c55e'; msg.textContent = 'تم الإرسال. افتح إيميلك واضغط الرابط.';
    } catch (e) { msg.style.color = '#f87171'; msg.textContent = e.message; }
  }

  function resetScreen() {
    return `<div class="auth-wrap"><div class="auth-card">
      <div class="brand"><span class="cap">${icon('graduation-cap')}</span><div>High School 3<small>Complete Study Platform</small></div></div>
      <h2>تعيين كلمة مرور جديدة</h2>
      <p class="sub">اختار كلمة مرور قوية لحسابك</p>
      <label class="field"><span>كلمة المرور الجديدة</span>
        <div class="pw-wrap"><input id="rsPass" type="password" placeholder="••••••••" autocomplete="new-password" oninput="App.pwMeter(this.value)"><button type="button" class="pw-eye" onclick="App.pwToggle('rsPass',this)">${icon('eye')}</button></div>
      </label>
      ${passMeterHtml()}
      <label class="field"><span>تأكيد كلمة المرور</span><input id="rsPass2" type="password" placeholder="••••••••" autocomplete="new-password"></label>
      <div id="rsErr" class="sm" style="color:#f87171;margin-bottom:8px"></div>
      <button class="btn primary" style="width:100%" onclick="App.resetFinish()">${icon('check')} حفظ ودخول</button>
    </div></div>`;
  }
  async function resetFinish() {
    const p1 = ($('#rsPass') || {}).value || '', p2 = ($('#rsPass2') || {}).value || '';
    const err = $('#rsErr');
    if (passScore(p1) < 2) return err.textContent = 'كلمة المرور ضعيفة — 8 حروف على الأقل وفيها حروف وأرقام';
    if (p1 !== p2) return err.textContent = 'كلمتا المرور مش متطابقتين';
    try {
      await Store.passwordResetFinish(p1);
      toast('تم تغيير كلمة المرور ✓');
      history.replaceState(null, '', location.pathname);
      go('home'); render();
    } catch (e) { err.textContent = e.message; }
  }

  /* ---------- modals / toast ---------- */
  function avatarImg(url, uid) {
    if (url) return `<img src="${esc(url)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block">`;
    let h = 0; const s = String(uid || 'student');
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return `<img src="assets/img/avatars/a${(h % 8) + 1}.svg" alt="" style="width:100%;height:100%;object-fit:cover;display:block">`;
  }
  async function updateNotifDot() {
    const d = document.getElementById('notifDot');
    if (!d || !Store.user || !Store.isCloud) return;
    try {
      const rows = await Store.notificationsList();
      const me = String(Store.user.id);
      const n = rows.filter(r => !(Array.isArray(r.read_by) && r.read_by.some(u => String(u) === me)) && !(r.read && String(r.user_id) === me)).length;
      d.style.display = n ? '' : 'none';
      d.textContent = n > 99 ? '99+' : String(n);
    } catch (e) {}
  }
  function toast(msg) {
    const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg;
    document.body.appendChild(d); setTimeout(() => d.remove(), 2600);
  }
  function uiConfirm(msg, okLabel) {
    return new Promise(res => {
      const el = document.createElement('div');
      el.className = 'modal-bg';
      el.innerHTML = `<div class="modal" style="max-width:380px">
        <p style="margin:0 0 18px;line-height:1.8">${esc(msg)}</p>
        <div class="row" style="justify-content:flex-end;gap:8px">
          <button class="btn" data-x="0">إلغاء</button>
          <button class="btn primary" data-x="1">${esc(okLabel || 'تأكيد')}</button>
        </div></div>`;
      el.onclick = (e) => { const b = e.target.closest('[data-x]'); if (e.target === el || b) { el.remove(); res(!!(b && b.dataset.x === '1')); } };
      document.body.appendChild(el);
    });
  }
  function uiPrompt(msg, ph, defVal) {
    return new Promise(res => {
      const el = document.createElement('div');
      el.className = 'modal-bg';
      el.innerHTML = `<div class="modal" style="max-width:380px">
        <p style="margin:0 0 12px;line-height:1.8">${esc(msg)}</p>
        <label class="field"><input id="uiPromptIn" placeholder="${esc(ph || '')}" value="${esc(defVal || '')}"></label>
        <div class="row" style="justify-content:flex-end;gap:8px;margin-top:14px">
          <button class="btn" data-x="0">إلغاء</button>
          <button class="btn primary" data-x="1">حسنًا</button>
        </div></div>`;
      const done = (v) => { el.remove(); res(v); };
      el.onclick = (e) => { const b = e.target.closest('[data-x]'); if (e.target === el) done(null); else if (b) done(b.dataset.x === '1' ? el.querySelector('#uiPromptIn').value : null); };
      el.onkeydown = (e) => { if (e.key === 'Enter') done(el.querySelector('#uiPromptIn').value); if (e.key === 'Escape') done(null); };
      document.body.appendChild(el);
      el.querySelector('#uiPromptIn').focus();
    });
  }

  function openSession(day) {
    const subs = Store.content().subjects;
    const el = document.createElement('div');
    el.className = 'modal-bg'; el.onclick = (e) => { if (e.target === el) el.remove(); };
    el.innerHTML = `<div class="modal">
      <div class="row sp" style="margin-bottom:14px"><h3>جلسة مذاكرة جديدة</h3><button class="iconbtn" onclick="this.closest('.modal-bg').remove()">${icon('x')}</button></div>
      <label class="field"><span>المادة</span><select id="ssSubj">${subs.map(s => `<option value="${s.slug}">${esc(s.name)}</option>`).join('')}</select></label>
      <label class="field"><span>العنوان</span><input id="ssTitle" placeholder="مثال: مراجعة الاتزان الكيميائي"></label>
      <label class="field"><span>الوقت</span><input id="ssTime" type="time" value="18:00"></label>
      <label class="field"><span>اليوم</span><input id="ssDay" type="date" value="${day}"></label>
      <button class="btn primary" style="width:100%" onclick="App.saveSession(this)">${icon('check')} حفظ الجلسة</button>
    </div>`;
    document.body.appendChild(el); paint();
  }
  async function saveSession(btn) {
    const day = $('#ssDay').value, title = $('#ssTitle').value.trim(), time = $('#ssTime').value, subject = $('#ssSubj').value;
    if (!title) return toast('اكتب عنوان الجلسة');
    await Store.addPlanItem(day, { id: Store.uid('s'), title, time, subject, done: false });
    btn.closest('.modal-bg').remove();
    toast('تمت إضافة الجلسة ✓');
    render();
  }
  async function toggleSession(day, id) { await Store.togglePlanItem(day, id); render(); }
  function editName() {
    const el = document.createElement('div');
    el.className = 'modal-bg'; el.onclick = (e) => { if (e.target === el) el.remove(); };
    el.innerHTML = `<div class="modal"><div class="row sp" style="margin-bottom:14px"><h3>تعديل الاسم</h3><button class="iconbtn" onclick="this.closest('.modal-bg').remove()">${icon('x')}</button></div>
      <label class="field"><span>الاسم</span><input id="nm" value="${esc((Store.profile || {}).full_name || '')}"></label>
      <button class="btn primary" style="width:100%" onclick="App.saveName(this)">حفظ</button></div>`;
    document.body.appendChild(el); paint();
  }
  async function saveName(btn) {
    const v = $('#nm').value.trim(); if (!v) return;
    await Store.updateProfile({ full_name: v });
    btn.closest('.modal-bg').remove(); toast('تم الحفظ'); render();
  }
  function exportData() {
    const data = { profile: Store.profile, results: Store.myResults ? null : null };
    Store.myResults().then(r => {
      const blob = new Blob([JSON.stringify({ profile: Store.profile, results: r }, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'high-school-3-data.json'; a.click();
    });
  }

  /* ---------- render ---------- */
  let currentRoute = 'home';
  function blockedScreen(pf, suspended) {
    const until = pf.suspended_until ? new Date(pf.suspended_until).toLocaleString('ar-EG') : '';
    return `<div class="auth-wrap"><div class="auth-card" style="text-align:center">
      <div style="color:var(--orange)">${icon('shield-alert')}</div>
      <h2 style="margin-top:10px">${suspended ? 'الحساب موقوف مؤقتًا' : 'الحساب محظور'}</h2>
      <p class="sub">${suspended ? `الحساب موقوف لحد ${esc(until)}` : 'تم إيقاف حسابك. كلّم إدارة المدرسة.'}</p>
      ${pf.blocked_reason ? `<div class="notice" style="margin-top:10px">${icon('info')}<div>${esc(pf.blocked_reason)}</div></div>` : ''}
      <button class="btn ghost" style="margin-top:14px" onclick="App.signOut()">خروج</button>
    </div></div>`;
  }

  function showFatal(e) {
    try {
      document.body.innerHTML = `<div style="min-height:60vh;display:grid;place-items:center;padding:24px">
        <div class="card" style="max-width:420px;text-align:center">
          <h3>حصلت مشكلة في تحميل الصفحة</h3>
          <div class="xs mut" style="margin:8px 0 14px">${esc(String((e && e.message) || e || ''))}</div>
          <button class="btn primary" onclick="location.reload()">إعادة تحميل</button>
        </div></div>`;
    } catch (_) {}
  }

  let renderSeq = 0;
  function destroyCharts() {
    Object.keys(charts).forEach(k => { try { charts[k].destroy(); } catch (e) {} delete charts[k]; });
  }

  /* تحميل المحتوى في الخلفية مع إعادة محاولة تلقائية ومؤشر تقدّم (للنت البطيء) */
  let cLoading = false, cTries = 0;
  function cDetail() {
    try {
      const log = (window.HS3Diag && window.HS3Diag.log) || [];
      const bad = log.filter((x) => x.status <= 0 || x.status >= 400).slice(-2).map((x) => x.path + ' → ' + (x.status <= 0 ? 'فشل/مهلة' : x.status) + ' (' + x.ms + 'ms)');
      return bad.join(' | ');
    } catch (e) { return ''; }
  }
  async function ensureContent(now) {
    if (cLoading && !now) return;
    if (cLoading) return;
    cLoading = true;
    const max = 8;
    for (let i = 1; i <= max; i++) {
      cTries = i;
      const m = document.getElementById('cLoadMsg'); if (m) m.textContent = 'بنحمّل المحتوى... محاولة ' + i + ' من ' + max;
      try {
        await withTimeout(Store.loadContent(true), 45000);
        if (Store.content() && Store.content().subjects && Store.content().subjects.length) { cLoading = false; try { await render(); } catch (e) {} return; }
        throw new Error('المحتوى فاضي');
      } catch (e) {
        const d = document.getElementById('cLoadDetail'); if (d) d.textContent = (e && e.message ? e.message : 'خطأ') + (cDetail() ? ' — ' + cDetail() : '');
        await new Promise((r) => setTimeout(r, Math.min(2000 * i, 10000)));
      }
    }
    cLoading = false;
    const m = document.getElementById('cLoadMsg'); if (m) m.textContent = 'لسه مش قادرين نحمّل المحتوى. اضغط جرّب دلوقتي.';
  }
  window.__ensureContent = (n) => { cLoading = false; return ensureContent(n); };

  async function render() {
    const my = ++renderSeq;
    const r = route();
    const view = $('#view');
    if (r.name === 'reset') { document.body.classList.remove('chat-focus'); document.body.innerHTML = resetScreen(); paint(); return; }
    document.body.classList.toggle('chat-focus', r.name === 'chat');
    if (r.name !== 'exam') clearInterval(tickTimer);
    if (r.name !== 'chat') { clearInterval(CHAT.timer); chatTeardown(); chatCloseMenu(); }
    if (Store.user && Store.isCloud) {
      const pf = Store.profile || {};
      const until = pf.suspended_until ? new Date(pf.suspended_until) : null;
      const suspended = until && until.getTime() > Date.now();
      if (pf.blocked || suspended) { document.body.innerHTML = blockedScreen(pf, suspended); paint(); return; }
    }
    if (!Store.user) {
      document.body.innerHTML = authScreen(r.name === 'register' ? 'register' : 'login');
      document.body.classList.toggle('no-copy', true);
      paint(); return;
    }
    const provisional = Store.profile && Store.profile._provisional;
    try { if (!Store.content() && !provisional) await withTimeout(Store.loadContent(), 3000); }
    catch (e) { console.error('content', e); }
    if (my !== renderSeq) return;                 // a newer navigation took over
    destroyCharts();
    if (r.name !== currentRoute) { currentRoute = r.name; }
    if (r.name !== 'calc' && window.HS3Calc) window.HS3Calc.unmount();
    const map = {
      home: viewHome, bank: viewBank, exams: viewExams, exam: viewExam, result: viewResult,
      analysis: viewAnalysis, schedule: viewSchedule, mistakes: viewMistakes, tutor: viewTutor,
      leaderboard: viewLeaderboard, library: viewLibrary, settings: viewSettings, account: viewAccount,
      calc: viewCalc,
      chat: viewChat, u: () => viewPublicProfile(r.param)
    };
    const fn = map[r.name] || viewHome;
    const cc = Store.content() || {};
    const needsContent = ['home', 'bank', 'exams', 'exam', 'analysis', 'mistakes', 'leaderboard'].indexOf(r.name) >= 0;
    if (needsContent && !(cc.subjects && cc.subjects.length)) {
      document.body.innerHTML = shell(r.name, `<div class="card"><div class="empty">${icon('wifi-off')}
        <b id="cLoadMsg">بنحمّل المحتوى...</b><br><small>النت بطيء شوية، هنحاول تلقائيًا ومش محتاج تعمل حاجة</small>
        <div style="margin:14px auto 0;width:140px;height:4px;border-radius:4px;background:var(--card-2,#1c1f26);overflow:hidden"><div style="width:40%;height:100%;background:var(--orange,#ff7a18);animation:h3s 1.1s ease-in-out infinite alternate"></div></div>
        <div id="cLoadDetail" class="xs mut" style="margin-top:10px;direction:ltr;word-break:break-all"></div>
        <div style="margin-top:12px"><button class="btn primary sm" onclick="window.__ensureContent(true)">جرّب دلوقتي</button></div></div></div>`);
      paint();
      ensureContent();
      return;
    }
    let content = '';
    let __d = false;
    const __tm = (r.name === 'exam' || r.name === 'chat') ? 0 : setTimeout(() => { if (my === renderSeq && !__d) { document.body.innerHTML = shell(r.name === 'result' ? 'exams' : r.name, '<div class="card"><div class="empty"><div style="margin:18px auto;width:140px;height:4px;border-radius:4px;background:var(--card-2,#1c1f26);overflow:hidden"><div style="width:40%;height:100%;background:var(--orange,#ff7a18);animation:h3s 1.1s ease-in-out infinite alternate"></div></div></div></div>'); paint(); } }, 120);
    try { content = await (async () => { try { return await fn(r.param); } finally { __d = true; if (__tm) clearTimeout(__tm); } })(); } catch (e) { console.error(e); content = `<div class="card"><div class="empty">حصل خطأ في تحميل الصفحة<br><small>${esc(e.message)}</small></div></div>`; }
    if (my !== renderSeq) return;                 // stale render: drop it
    const navKey = r.name === 'exam' ? 'exams' : r.name === 'result' ? 'exams' : r.name;
    document.body.innerHTML = shell(navKey, content);
    document.body.classList.toggle('no-copy', !(Store.isAdmin && Store.isAdmin()));
    paint();
    updateNotifDot();
    if (my !== renderSeq) return;
    // charts
    if (r.name === 'home') {
      const res = await Store.myResults();
      await loadChart().catch(() => {});
      const pts = res.slice(0, 7).reverse();
      lineChart('homeChart', pts.length ? pts.map(x => new Date(x.created_at).getDate() + '/' + (new Date(x.created_at).getMonth() + 1)) : ['—'], pts.length ? pts.map(x => Number(x.percent || 0)) : [0]);
    }
    if (r.name === 'analysis') {
      const res = await Store.myResults();
      await loadChart().catch(() => {});
      const pts = res.slice(0, 10).reverse();
      lineChart('anChart', pts.length ? pts.map(x => new Date(x.created_at).getDate() + '/' + (new Date(x.created_at).getMonth() + 1)) : ['—'], pts.length ? pts.map(x => Number(x.percent || 0)) : [0]);
    }
    if (r.name === 'exam') { paintQ(); startTick(); tick(); }
    if (r.name === 'tutor') paintTutor();
    if (r.name === 'chat') {
      chatWire();
      (async () => { await chatLoadChannels(); await chatLoad(true); chatSubscribe(); })();
      clearInterval(CHAT.timer);
      CHAT.timer = setInterval(() => { if (route().name === 'chat' && !document.hidden) chatPoll(); }, 60000);
      const chatCard = $('.chat-card');
      if (chatCard) {
        chatCard.addEventListener('dragover', (e) => { e.preventDefault(); chatCard.classList.add('drag'); });
        chatCard.addEventListener('dragleave', () => chatCard.classList.remove('drag'));
        chatCard.addEventListener('drop', (e) => {
          e.preventDefault(); chatCard.classList.remove('drag');
          const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
          if (f) App.chatFilePicked(f);
        });
      }
      const chatTa = $('#chatBody');
      if (chatTa) chatTa.addEventListener('paste', (e) => {
        const items = e.clipboardData && e.clipboardData.items;
        if (!items) return;
        for (const it of items) {
          if (it.kind === 'file') { e.preventDefault(); const f = it.getAsFile(); if (f) App.chatFilePicked(f); break; }
        }
      });
    }
    window.scrollTo(0, 0);
  }

  /* ---------- boot ---------- */
  const App = {
    go, render,
    toggleNav() { const s = $('#sidebar'); if (s) s.classList.toggle('open'); },
    closeNav() { const s = $('#sidebar'); if (s) s.classList.remove('open'); },
    toggleTheme, setTheme,
    notify: async () => {
      let rows = [];
      try { rows = await Store.notificationsList(); } catch (e) {}
      const el = document.createElement('div'); el.className = 'modal-bg';
      el.onclick = (e) => { if (e.target === el) el.remove(); };
      el.innerHTML = `<div class="modal"><div class="row sp" style="margin-bottom:12px"><h3>الإشعارات</h3>
        <button class="iconbtn" onclick="this.closest('.modal-bg').remove()">${icon('x')}</button></div>
        ${rows.length ? rows.map(n => `<div class="card" style="margin-bottom:8px">
            <div class="row sp"><b>${esc(n.title)}</b><span class="xs mut">${new Date(n.created_at).toLocaleDateString('ar-EG')}</span></div>
            ${n.body ? `<div class="sm mut" style="margin-top:4px">${esc(n.body)}</div>` : ''}
          </div>`).join('') : '<div class="empty">مفيش إشعارات جديدة</div>'}
      </div>`;
      document.body.appendChild(el); paint();
      try { await Store.markNotificationsRead(); } catch (e) {}
    },
    async reportQ(qid) {
      const reason = await uiPrompt('اكتب المشكلة في السؤال (اختياري):', 'مثال: الإجابة الصحيحة غلط');
      if (reason === null) return;
      try { await Store.reportQuestion(qid, reason); toast('تم إرسال البلاغ، شكرًا لك'); }
      catch (e) { toast('مش قادر أرسل البلاغ دلوقتي'); }
    },
    startExam, startPractice, startDaily, startWeak,
    pick, next, prev, jump, finish, quitExam, pauseExam, resumeAttempt, discardAttempt, bookmark: async (qid, el) => {
      const on = await Store.toggleBookmark(qid); if (el) el.style.color = on ? 'var(--orange)' : '';
      toast(on ? 'تم حفظ السؤال ★' : 'تم إزالة الحفظ');
    },
    resolve: resolveMistake, ask, submitAuth, signOut: async () => { await Store.signOut(); render(); },
    pwToggle, pwMeter, forgotPass, forgotPassSend, resetFinish,
    changePass, changeEmail, openSecurity, secAction, recoveryGen, privacyToggle,
    unblockUser, saveUsername, saveNick, uploadCover, mfaStart, mfaConfirm, mfaDisable,
    togglePref(k) { const p = prefs(); setPref(k, p[k] === false ? true : false); render(); },
    openSession, saveSession, toggleSession, editName, saveName, exportData,
    uploadAvatar, savePhone, saveBio, openProfile, cropSave, cropCancel, cropSetZoom,
    async chatSend() {
      const ta = $('#chatBody');
      const body = ((ta && ta.value) || '').trim();
      if (CHAT.editId) {
        const m = CHAT.msgs.find(x => String(x.id) === String(CHAT.editId));
        if (!m) { App.chatCancelEdit(); return; }
        if (!body && !m.image_url && !m.file_url) return toast('الرسالة فاضية');
        try {
          await Store.chatUpdate(CHAT.editId, body || null);
          m.body = body || null; m.edited_at = new Date().toISOString();
          App.chatCancelEdit();
          paintChat(false); toast('تم التعديل');
        } catch (e) { toast(chatErr(e)); }
        return;
      }
      if (!body && !CHAT.file) return;
      if (CHAT.sending) return;
      CHAT.sending = true;
      try {
        let imageUrl = null, fileInfo = null;
        if (CHAT.file && CHAT.fileIsImage) imageUrl = await Store.chatUploadImage(CHAT.file);
        else if (CHAT.file) fileInfo = await Store.chatUploadFile(CHAT.file);
        const msg = await Store.chatSend(body || null, imageUrl, fileInfo, CHAT.active);
        if (ta) ta.value = '';
        App.chatClearFile();
        if (!CHAT.msgs.some(x => String(x.id) === String(msg.id))) { CHAT.msgs.push(msg); }
        paintChat(true);
        CHAT.reads[CHAT.active] = new Date().toISOString();
        Store.chatMarkRead(CHAT.active);
      } catch (e) { console.error(e); toast(chatErr(e)); }
      CHAT.sending = false;
    },
    chatFilePicked(f) {
      if (!f) return;
      const isImage = /^image\//.test(f.type || '');
      if (isImage && f.size > 2 * 1024 * 1024) { toast('الصورة أكبر من 2MB'); const inp = $('#chatImgFile'); if (inp) inp.value = ''; return; }
      if (!isImage && f.size > 10 * 1024 * 1024) { toast('الملف أكبر من 10MB'); const inp = $('#chatImgFile'); if (inp) inp.value = ''; return; }
      CHAT.file = f; CHAT.fileIsImage = isImage; CHAT.filePrev = null;
      if (isImage) {
        const rd = new FileReader();
        rd.onload = () => { CHAT.filePrev = rd.result; paintChatPrev(); };
        rd.readAsDataURL(f);
      } else paintChatPrev();
    },
    chatClearFile() {
      CHAT.file = null; CHAT.filePrev = null; CHAT.fileIsImage = false;
      const inp = $('#chatImgFile'); if (inp) inp.value = '';
      paintChatPrev();
    },
    chatEdit(id) {
      const m = CHAT.msgs.find(x => String(x.id) === String(id)); if (!m) return;
      CHAT.editId = id;
      const ta = $('#chatBody');
      if (ta) { ta.value = m.body || ''; ta.focus(); }
      const bar = $('#chatEditBar'); if (bar) bar.style.display = '';
    },
    chatCancelEdit() {
      CHAT.editId = null;
      const ta = $('#chatBody'); if (ta) ta.value = '';
      const bar = $('#chatEditBar'); if (bar) bar.style.display = 'none';
    },
    async chatDelete(id) {
      const m = CHAT.msgs.find(x => String(x.id) === String(id)); if (!m) return;
      if (!await uiConfirm('تمسح الرسالة؟', 'مسح')) return;
      try {
        await Store.chatDelete(id, m.image_url, m.file_url);
        CHAT.msgs = CHAT.msgs.filter(x => String(x.id) !== String(id));
        paintChat(false); toast('اتمسحت');
      } catch (e) { toast(chatErr(e)); }
    },
    chatReport(id) {
      const m = CHAT.msgs.find(x => String(x.id) === String(id)); if (!m) return;
      const bg = document.createElement('div');
      bg.className = 'modal-bg';
      bg.innerHTML = `<div class="modal" style="width:min(440px,100%)">
        <div class="card-h"><h3>${icon('flag')} بلاغ عن رسالة</h3>
          <button class="iconbtn" data-x="1">${icon('x')}</button></div>
        <label class="lbl">نوع البلاغ</label>
        <select id="repType" class="inp">
          <option value="spam">سبام</option>
          <option value="harassment">تحرش أو إساءة</option>
          <option value="inappropriate">محتوى غير لائق</option>
          <option value="other" selected>أخرى</option>
        </select>
        <label class="lbl" style="margin-top:10px">تفاصيل (اختياري)</label>
        <textarea id="repDetails" class="inp" rows="3" maxlength="500" placeholder="اكتب تفاصيل تساعد الإدارة في المراجعة..."></textarea>
        <button class="btn primary" style="width:100%;margin-top:14px" id="repSend">${icon('send')} إرسال البلاغ</button>
      </div>`;
      document.body.appendChild(bg); paint();
      const close = () => bg.remove();
      bg.addEventListener('click', (e) => { if (e.target === bg) close(); });
      bg.querySelector('[data-x]').addEventListener('click', close);
      bg.querySelector('#repSend').addEventListener('click', async () => {
        const type = bg.querySelector('#repType').value;
        const details = bg.querySelector('#repDetails').value.trim();
        try {
          await Store.chatReport(m, details, type);
          close(); toast('تم إرسال البلاغ للإدارة');
        } catch (e) { close(); toast(chatErr(e)); }
      });
    },
    chatViewImage(url) { window.open(url, '_blank'); },
    chatMenu(ev, id) {
      ev.preventDefault(); ev.stopPropagation();
      chatOpenMenu(ev.clientX, ev.clientY, id);
    },
    chatTouchStart(ev, id) {
      CHAT.touchT = setTimeout(() => {
        const t = ev.touches && ev.touches[0];
        if (t) chatOpenMenu(t.clientX, t.clientY, id);
      }, 500);
    },
    chatTouchEnd() { if (CHAT.touchT) { clearTimeout(CHAT.touchT); CHAT.touchT = null; } },
    async chatReact(id, emoji) {
      if (!Store.user) return;
      const k = String(id);
      const cur = (CHAT.rx[k] && CHAT.rx[k][emoji]) || [];
      const my = String(Store.user.id);
      const has = cur.some(u => String(u) === my);
      CHAT.rx[k] = CHAT.rx[k] || {};
      CHAT.rx[k][emoji] = has ? cur.filter(u => String(u) !== my) : cur.concat([Store.user.id]);
      if (!CHAT.rx[k][emoji].length) delete CHAT.rx[k][emoji];
      paintChat(false);
      try { await Store.chatToggleReaction(id, emoji); }
      catch (e) { await chatRxLoad(); paintChat(false); toast(chatErr(e)); }
    },
    chatRxPicker(ev, id) {
      openEmojiPicker(ev, (e) => App.chatReact(id, e));
    },
    chatMenuAction(a, id) {
      const m = CHAT.msgs.find(x => String(x.id) === String(id)); if (!m) return;
      if (a === 'copy') { try { navigator.clipboard.writeText(m.body || ''); toast('اتنسخت'); } catch (e) { toast('مش قادر أنسخ'); } }
      else if (a === 'saveimg') { const l = document.createElement('a'); l.href = m.image_url; l.download = 'image'; l.target = '_blank'; l.rel = 'noopener'; document.body.appendChild(l); l.click(); l.remove(); }
      else if (a === 'copyimg') { try { navigator.clipboard.writeText(m.image_url || ''); toast('الرابط اتنسخ'); } catch (e) { toast('مش قادر أنسخ'); } }
      else if (a === 'edit') App.chatEdit(id);
      else if (a === 'del') App.chatDelete(id);
      else if (a === 'report') App.chatReport(id);
    },
    async chatOpenChannel(id) {
      if (CHAT.active === id) return;
      CHAT.active = id;
      App.chatCancelEdit();
      App.chatClearFile();
      CHAT.msgs = [];
      const el = $('#chatList'); if (el) el.innerHTML = `<div class="empty">${icon('clock')} بيحمّل...</div>`;
      paintChannels(); paintChatHead();
      await chatLoad(true);
      chatSubscribe();
    },
    chatTypingNow() {
      if (!CHAT.typeCh || !Store.user) return;
      const now = Date.now();
      if (now - CHAT.lastTypeSent < 2500) return;
      CHAT.lastTypeSent = now;
      try {
        CHAT.typeCh.send({ type: 'broadcast', event: 'typing', payload: { uid: Store.user.id, name: (Store.profile && Store.profile.full_name) || 'طالب', ch: CHAT.active } });
      } catch (e) {}
    },
    async chatAddChannel() {
      const name = await uiPrompt('اسم القناة الجديدة:', 'مثال: مراجعة كيمياء');
      if (!name || !name.trim()) return;
      try {
        await Store.chatCreateChannel(name.trim(), 'text');
        await chatLoadChannels();
        toast('القناة اتضافت');
      } catch (e) { toast(chatErr(e)); }
    },
    async chatRenameChannel() {
      const c = chatChannel(CHAT.active); if (!c) return;
      const name = await uiPrompt('اسم القناة:', '', c.name);
      if (!name || !name.trim()) return;
      try {
        await Store.chatRenameChannel(c.id, name.trim());
        await chatLoadChannels();
        toast('اتعدّلت');
      } catch (e) { toast(chatErr(e)); }
    },
    async chatDeleteChannel() {
      const c = chatChannel(CHAT.active); if (!c) return;
      if (!await uiConfirm('تمسح قناة "' + c.name + '"؟', 'مسح')) return;
      try {
        await Store.chatDeleteChannel(c.id);
        CHAT.active = 'general';
        await chatLoadChannels();
        await chatLoad(true);
        chatSubscribe();
        toast('القناة اتمسحت');
      } catch (e) {
        const msg = (e && e.message) || '';
        toast(msg.indexOf('violates foreign key') >= 0 ? 'القناة فيها رسائل — امسح رسائلها الأول' : chatErr(e));
      }
    },
    onAuthChange() { render(); }
  };
  window.App = App;

  let notifSub = null;
  function notifSubscribe() {
    if (!Store.isCloud || !Store.sb || !Store.user || notifSub) return;
    notifSub = Store.sb.channel('notif-' + Store.user.id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: 'user_id=eq.' + Store.user.id }, (p) => {
        updateNotifDot();
        const n = p.new || {};
        if (n.title) toast('🔔 ' + String(n.title).slice(0, 60));
      })
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') { notifSub = null; }
      });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    updateNotifDot();
    if (route().name === 'chat') { chatPoll(); chatSubscribe(); }
  });
  window.addEventListener('online', () => {
    updateNotifDot();
    if (route().name === 'chat') { chatPoll(); chatSubscribe(); }
  });

  let antiCopyWired = false;
  function wireAntiCopy() {
    if (antiCopyWired) return;
    antiCopyWired = true;
    const allow = (e) => !!(e.target && e.target.closest && e.target.closest('input,textarea,[contenteditable="true"],.chat-msg,.chat-input-row,.chat-ctxmenu'));
    const guard = (e) => {
      if (Store.isAdmin && Store.isAdmin()) return;
      if (allow(e)) return;
      e.preventDefault();
    };
    ['copy', 'cut', 'contextmenu', 'dragstart', 'selectstart'].forEach(ev => document.addEventListener(ev, guard, true));
  }

  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('boot-timeout')), ms))]);
  function showBootFallback(slow) {
    let d = document.getElementById('bootFallback');
    if (!d) {
      d = document.createElement('div');
      d.id = 'bootFallback';
      d.innerHTML = '<div style="text-align:center"><div class="boot-spin"></div><div class="boot-msg" id="bootMsg">بيحمّل...</div></div>';
      document.body.appendChild(d);
    }
    const m = d.querySelector('#bootMsg');
    if (m && slow) m.innerHTML = 'الاتصال بطيء جدًا — <button class="btn primary sm" onclick="location.reload()">إعادة المحاولة</button>';
  }
  function hideBootFallback() { const d = document.getElementById('bootFallback'); if (d) d.remove(); }

  async function boot() {
    if (booted) return;
    booted = true;
    try { document.documentElement.dataset.theme = localStorage.getItem('hs3:theme') || 'dark'; } catch (e) {}
    showBootFallback(false);
    const watchdog = setTimeout(() => showBootFallback(true), 12000);
    wireAntiCopy();
    document.body.classList.toggle('no-copy', !(Store.isAdmin && Store.isAdmin()));
    window.addEventListener('hashchange', () => { render().catch((e) => { console.error(e); showFatal(e); }); });
    window.addEventListener('error', (e) => console.error('app error', e && e.message));
    window.addEventListener('unhandledrejection', (e) => console.error('app rejection', e && e.reason));
    window.addEventListener('online', () => { if (Store.user) { Store.loadContent(true).then(() => render()).catch(() => {}); } });
    let initOk = false;
    try { await withTimeout(Store.init(), (Store.hasStoredSession && Store.hasStoredSession()) ? 4000 : 15000); initOk = true; } catch (e) { console.error('init', e); }
    if (!initOk && Store.hasStoredSession && Store.hasStoredSession()) {
      // جلسة محفوظة موجودة لكن الشبكة بطيئة: منعرضش شاشة الدخول أبدًا.
      // نفتح الواجهة من الجلسة المحفوظة ونرجّع الاتصال في الخلفية.
      Store.hydrateFromStoredSession();
      clearTimeout(watchdog); hideBootFallback();
      if (!location.hash) location.hash = '#/home';
      try { await render(); } catch (e) { console.error(e); showFatal(e); }
      toast('الاتصال بالسيرفر بطيء — بنحاول نرجّعه في الخلفية');
      let tries = 0;
      const retry = async () => {
        tries++;
        let ok = false;
        try { await Store.init(); ok = true; } catch (e) { console.error('init retry', tries, e); }
        if (ok) {
          if (Store.user) {
            notifSubscribe();
            try { await withTimeout(Store.loadContent(true), 45000); } catch (e) {}
            try { Store.touch(); } catch (e) {}
            try { await render(); } catch (e) {}
          } else {
            try { await render(); } catch (e) {}   // الجلسة انتهت فعلًا → شاشة الدخول
          }
          return;
        }
        if (tries < 10) setTimeout(retry, 5000);
        else toast('لسه مفيش اتصال — هنفضل نحاول. افتح الصفحة تاني لما الشبكة تظبط.');
      };
      setTimeout(retry, 1500);
      return;
    }
    if (!location.hash) location.hash = '#/home';
    try { await render(); } catch (e) { console.error(e); showFatal(e); }
    clearTimeout(watchdog);
    hideBootFallback();
    if (Store.user) {
      setTimeout(notifSubscribe, 2500);              // الـrealtime بعد ما الصفحة تظهر
      if (!Store.content()) {
        try { await withTimeout(Store.loadContent(), 45000); } catch (e) { console.error(e); }
        try { await render(); } catch (e) { console.error(e); showFatal(e); }
      }
      setTimeout(() => { try { Store.touch(); } catch (e) {} }, 3000);
    }
    // تشخيص مخفي: ?diag=1 يعرض أزمنة الاتصال بسوبابيز
    try {
      if (window.HS3Diag && /[?&]diag=1/.test(location.search)) {
        window.HS3Diag.ping().then((r) => toast('Supabase RTT: ' + r.rtt_ms.join(' / ') + ' ms'));
      } else if (window.HS3Diag) { setTimeout(() => window.HS3Diag.ping(), 6000); }
    } catch (e) {}
  }
  document.addEventListener('DOMContentLoaded', boot);
  if (document.readyState !== 'loading') boot();
})();
