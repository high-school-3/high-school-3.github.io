/* ============================================================
   لوحة تحكم High School 3 — صفحة مستقلة /admin.html
   ============================================================ */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const avImg = (url, uid) => {
    if (url) return `<img src="${esc(url)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block">`;
    let h = 0; const s2 = String(uid || 'student');
    for (let i = 0; i < s2.length; i++) h = (h * 31 + s2.charCodeAt(i)) >>> 0;
    return `<img src="assets/img/avatars/a${(h % 8) + 1}.svg" alt="" style="width:100%;height:100%;object-fit:cover;display:block">`;
  };
  const icon = (n) => `<i data-lucide="${n}"></i>`;
  const paint = () => { if (window.lucide) window.lucide.createIcons(); };
  const nf = (n) => Number(n || 0).toLocaleString('en-US');
  let TAB = 'overview';
  let repUnsub = null;
  function syncReportsWatch() {
    if (TAB === 'reports') {
      if (repUnsub) return;
      repUnsub = Store.watchReports(function () {
        if (document.querySelector('.modal-bg')) return;
        var sy = window.scrollY || 0;
        Promise.resolve(render()).then(function () { try { window.scrollTo(0, sy); } catch (e) {} });
      });
    } else if (repUnsub) { try { repUnsub(); } catch (e) {} repUnsub = null; }
  }
  function _tabFromHash() {
    var k = (location.hash || '').replace(/^#\/?/, '').split('/')[0];
    return (k && TABS.some(function (t) { return t[0] === k; })) ? k : null;
  }
  window.addEventListener('hashchange', function () {
    var k = _tabFromHash();
    if (k && k !== TAB) { TAB = k; render(); }
  });
  let QFILTER = { subject: '', chapter: '', q: '' };

  function toast(m) {
    const d = document.createElement('div'); d.className = 'toast'; d.textContent = m;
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


  /* ---------- auth gate ---------- */
  function loginView() {
    return `<div class="auth-wrap"><div class="auth-card">
      <div class="brand"><span class="cap">${icon('shield-check')}</span><div>لوحة التحكم<small>High School 3 Admin</small></div></div>
      <h2>دخول الأدمن</h2>
      <p class="sub">الصفحة دي مخصصة للإدارة فقط</p>
      <label class="field"><span>الإيميل</span><input id="ae" type="email" class="ltr" placeholder="admin@example.com"></label>
      <label class="field"><span>كلمة المرور</span><input id="ap" type="password" placeholder="••••••••"></label>
      <div id="aerr" class="sm" style="color:#f87171;margin-bottom:8px"></div>
      <button class="btn primary" style="width:100%" onclick="A.login()">دخول ${icon('arrow-left')}</button>
      <div class="center sm mut" style="margin-top:14px"><a class="link" href="/">← رجوع للموقع</a></div>
      <div class="notice" style="margin-top:16px">${icon('info')}<div>سجّل بنفس إيميل حسابك في الموقع، ولازم يكون دوره admin.</div></div>
    </div></div>`;
  }
  function deniedView() {
    return `<div class="auth-wrap"><div class="auth-card" style="text-align:center">
      <div style="color:var(--orange)">${icon('shield-alert')}</div>
      <h2 style="margin-top:10px">مش مصرح</h2>
      <p class="sub">الحساب ده مش أدمن. ادخل بحساب الأدمن.</p>
      <button class="btn ghost" onclick="A.logout()">تغيير الحساب</button>
      <div class="center sm mut" style="margin-top:14px"><a class="link" href="/">← رجوع للموقع</a></div></div></div>`;
  }

  /* ---------- shell ---------- */
  const TABS = [
    ['overview', 'نظرة عامة', 'layout-dashboard'],
    ['subjects', 'المواد والأبواب', 'layers'],
    ['questions', 'بنك الأسئلة', 'library-big'],
    ['exams', 'الامتحانات', 'file-text'],
    ['students', 'الطلاب', 'users'],
    ['grades', 'الدرجات', 'file-text'],
    ['staff', 'فريق الإدارة', 'shield-check'],
    ['tutor', 'المدرس الذكي', 'sparkles'],
    ['bkai', 'ذكاء أنهي المتراكم', 'key-round'],
    ['reports', 'البلاغات', 'flag'],
    ['audit', 'سجل العمليات', 'history'],
    ['perf', 'الأداء', 'activity'],
    ['settings', 'الإعدادات', 'settings']
  ];
  try { var _h0 = _tabFromHash(); if (_h0) TAB = _h0; } catch (e) {}
  const GROUPS = [
    ['الرئيسية', ['overview']],
    ['إدارة الطلاب', ['students', 'grades', 'staff']],
    ['المحتوى', ['subjects', 'questions', 'exams', 'tutor', 'bkai']],
    ['المتابعة', ['reports', 'audit', 'perf']],
    ['النظام', ['settings']]
  ];
  function shell(content) {
    const p = Store.profile || {};
    const tabOf = (k) => TABS.find(t => t[0] === k) || [k, k, 'circle'];
    return `<div class="adm-shell">
      <header class="adm-top">
        <div class="brand"><span class="cap">${icon('shield-check')}</span><div>لوحة التحكم<small>High School 3 Admin</small></div></div>
        <div class="tb-right">
          <span class="chip-live">${icon('database')} ${Store.isCloud ? 'متصل بـ Supabase' : 'وضع تجريبي'}</span>
          <a class="btn sm ghost" href="/">${icon('external-link')} الموقع</a>
          <div class="tb-user">
            <div class="ta-r"><b>${esc(p.full_name || 'أدمن')}</b><small>${esc(roleLabel(p.role))}</small></div>
            <div class="avatar" title="${esc(p.full_name || '')}">${avImg(p.avatar_url, Store.user && Store.user.id)}</div>
          </div>
          <button class="iconbtn" onclick="A.logout()" title="خروج">${icon('log-out')}</button>
        </div>
      </header>
      <aside class="adm-side">
        ${GROUPS.map(([g, keys]) => `<div class="side-h">${g}</div>` + keys.map(k => { const t3 = tabOf(k); return `<a class="nav ${TAB === t3[0] ? 'on' : ''}" onclick="A.tab('${t3[0]}')">${icon(t3[2])}<span>${t3[1]}</span></a>`; }).join('')).join('')}
      </aside>
      <main class="adm-main">${content}</main>
    </div>`;
  }
  function roleLabel(r) {
    return ({ admin: 'مدير المنصة', content: 'مدير محتوى', exams: 'مشرف امتحانات', support: 'دعم فني', student: 'طالب' })[r] || 'عضو';
  }
  function ago(ts) {
    if (!ts) return '—';
    const d = (Date.now() - new Date(ts).getTime()) / 1000;
    if (d < 90) return 'الآن';
    if (d < 3600) return `منذ ${Math.round(d / 60)} دقيقة`;
    if (d < 86400) return `منذ ${Math.round(d / 3600)} ساعة`;
    if (d < 172800) return 'أمس';
    return new Date(ts).toLocaleDateString('ar-EG');
  }
  function devShort(t) {
    if (!t) return '—';
    const v = String(t);
    const os = /Windows/i.test(v) ? 'Windows' : /Android/i.test(v) ? 'Android' : /iPhone|iPad|iOS/i.test(v) ? 'iOS' : /Mac/i.test(v) ? 'macOS' : /Linux/i.test(v) ? 'Linux' : '';
    const br = /Chrome/i.test(v) ? 'Chrome' : /Safari/i.test(v) ? 'Safari' : /Firefox/i.test(v) ? 'Firefox' : /Edge/i.test(v) ? 'Edge' : '';
    return [os, br].filter(Boolean).join(' · ') || v.slice(0, 24);
  }
  function devIcon(t) {
    const v = String(t || '');
    if (/iPhone|iPad|iOS/i.test(v)) return 'smartphone';
    if (/Android/i.test(v)) return 'tablet-smartphone';
    return 'monitor';
  }

  async function vOverview() {
    const [profs, results, content, audit] = await Promise.all([
      Store.allProfiles(), Store.allResults(), Store.loadContent(), Store.auditList().catch(() => [])
    ]);
    const students = profs.filter(p => !p.role || p.role === 'student');
    const staff = profs.filter(p => p.role && p.role !== 'student');
    const qs = content.questions || [], exs = content.exams || [], subs = content.subjects || [];
    const avg = results.length ? Math.round(results.reduce((a, r) => a + Number(r.percent || 0), 0) / results.length) : null;
    const day = 864e5, now = Date.now();
    const active24 = students.filter(p => p.last_seen && now - new Date(p.last_seen).getTime() < day).length;

    const days = [], counts = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now - i * day);
      const key = d.toISOString().slice(0, 10);
      days.push(d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'numeric' }));
      counts.push(profs.filter(p => String(p.created_at || '').slice(0, 10) === key).length);
    }
    const newMonth = counts.reduce((a, b) => a + b, 0);
    const bySubject = subs.map(s2 => ({ name: s2.name, n: qs.filter(q => q.subject === s2.slug).length }));
    window.__ov = { days, counts, bySubject };

    const kpi = (ic, label, val, foot, tone) => `<div class="card kpi-card">
      <div class="kpi"><div style="min-width:0">
        <div class="kpi-lbl">${label}</div>
        <div class="kpi-val num">${val}</div>
        <div class="kpi-foot ${tone || 'mut'}">${foot}</div>
      </div><div class="kpi-ic ${tone || ''}">${icon(ic)}</div></div>
    </div>`;

    const feed = (audit || []).slice(0, 5);
    const recent = [...students].sort((a, b) => new Date(b.last_seen || b.created_at || 0) - new Date(a.last_seen || a.created_at || 0)).slice(0, 6);
    const me = Store.profile || {};

    return `<div class="ov-hero card">
        <div class="avatar lg">${avImg(me.avatar_url, Store.user && Store.user.id)}</div>
        <div style="flex:1;min-width:180px">
          <div class="sm mut">لوحة التحكم الرئيسية</div>
          <h2 style="font-size:20px;margin:2px 0 4px">أهلاً، ${esc(me.full_name || 'أدمن')}</h2>
          <div class="xs mut">${esc(roleLabel(me.role))} · آخر دخول: ${me.last_seen ? new Date(me.last_seen).toLocaleString('ar-EG') : 'الآن'}</div>
        </div>
        <div class="row wrap" style="gap:8px">
          <button class="btn sm ghost" onclick="A.tab('questions');setTimeout(()=>A.qModal(),250)">${icon('plus')} سؤال</button>
          <button class="btn sm ghost" onclick="A.tab('exams');setTimeout(()=>A.exModal(),250)">${icon('plus')} امتحان</button>
          <button class="btn sm ghost" onclick="A.tab('students')">${icon('users')} الطلاب</button>
        </div>
      </div>

      <div class="grid g4" style="margin:14px 0">
        ${kpi('users', 'الطلاب', nf(students.length), newMonth ? '+' + nf(newMonth) + ' في آخر 30 يوم' : 'مفيش تسجيلات جديدة في 30 يوم', '')}
        ${kpi('activity', 'نشط آخر 24 ساعة', nf(active24), active24 ? 'دخلوا الموقع النهاردة' : 'محدش دخل آخر 24 ساعة', active24 ? 'ok' : '')}
        ${kpi('check-circle-2', 'امتحانات مكتملة', nf(results.length), results.length ? 'متوسط ' + avg + '%' : 'مفيش نتائج مسجلة', '')}
        ${kpi('library-big', 'أسئلة البنك', nf(qs.length), nf(exs.length) + ' امتحان · ' + nf(staff.length) + ' عضو فريق', '')}
      </div>

      <div class="ov-charts">
        <div class="card">
          <div class="card-h"><h3>${icon('trending-up')} التسجيلات آخر 30 يوم</h3><span class="xs mut">إجمالي ${nf(newMonth)}</span></div>
          <div class="chart-box"><canvas id="ovLine"></canvas></div>
          ${newMonth === 0 ? '<div class="xs mut center" style="margin-top:6px">مفيش تسجيلات جديدة في آخر 30 يوم — الرسم بيوضح الأيام الفاضية.</div>' : ''}
        </div>
        <div class="card">
          <div class="card-h"><h3>${icon('pie-chart')} توزيع الأسئلة على المواد</h3></div>
          <div class="donut-wrap"><canvas id="ovDonut"></canvas>
            <div class="donut-mid"><div class="center"><div class="num" style="font-size:24px;font-weight:800">${nf(qs.length)}</div><div class="xs mut">سؤال</div></div></div>
          </div>
          <div class="row wrap" style="gap:10px;margin-top:10px;justify-content:center">
            ${bySubject.map((b, i) => `<span class="xs mut"><span class="dot" style="background:${['#ff7a18', '#3b82f6', '#a855f7', '#22c55e', '#14b8a6'][i % 5]}"></span> ${esc(b.name)} ${nf(b.n)}</span>`).join('')}
          </div>
        </div>
      </div>

      <div class="ov-charts" style="margin-top:14px">
        <div class="card">
          <div class="card-h"><h3>${icon('users')} آخر الطلاب نشاطاً</h3><span class="link" onclick="A.tab('students')">الكل</span></div>
          ${recent.length ? `<table class="tbl"><thead><tr><th>الطالب</th><th>الإيميل</th><th>الجهاز</th><th>آخر ظهور</th><th>الحالة</th><th></th></tr></thead><tbody>
            ${recent.map(p => `<tr>
              <td><div class="stu-cell"><div class="av-sm">${avImg(p.avatar_url, p.id)}</div><div><b>${esc(p.full_name || 'طالب')}</b><div class="xs mut ltr">${esc(String(p.id).slice(0, 8))}</div></div></div></td>
              <td class="xs ltr">${esc(p.email || '—')}</td>
              <td class="xs"><span class="row" style="gap:5px">${icon(devIcon(p.device_info))} ${esc(devShort(p.device_info))}</span></td>
              <td class="xs">${ago(p.last_seen)}</td>
              <td><span class="badge ${p.blocked ? 'r' : (p.suspended_until && new Date(p.suspended_until) > new Date()) ? 'p' : 'g'}">${p.blocked ? 'محظور' : (p.suspended_until && new Date(p.suspended_until) > new Date()) ? 'موقوف' : 'نشط'}</span></td>
              <td><button class="btn sm ghost" onclick="A.tab('students');setTimeout(()=>A.student('${p.id}'),300)">ملف</button></td>
            </tr>`).join('')}</tbody></table>` : '<div class="empty">مفيش طلاب مسجلين لسه</div>'}
        </div>
        <div class="card">
          <div class="card-h"><h3>${icon('history')} آخر عمليات الإدارة</h3><span class="link" onclick="A.tab('audit')">الكل</span></div>
          ${feed.length ? `<div class="feed">${feed.map(a => `<div class="feed-it">
              <div class="feed-ic">${icon('activity')}</div>
              <div style="flex:1;min-width:0"><div class="feed-t">${esc(a.action)}</div>
              <div class="feed-s">${esc(a.actor_email || '')} · ${new Date(a.created_at).toLocaleString('ar-EG')}</div></div>
            </div>`).join('')}</div>` : '<div class="empty">مفيش عمليات إدارية مسجلة بعد. أي تعديل من اللوحة هيتسجل هنا.</div>'}
        </div>
      </div>

      <div class="card" style="margin-top:14px">
        <div class="card-h"><h3>${icon('server')} حالة النظام</h3><span class="badge g">بيانات حقيقية</span></div>
        <div class="grid g3">
          <div class="sys-row"><div class="sys-ic ok">${icon('database')}</div><div><b>قاعدة البيانات</b><div class="xs mut">${Store.isCloud ? 'Supabase متصل — القراءة والكتابة شغالين' : 'وضع تجريبي محلي'}</div></div></div>
          <div class="sys-row"><div class="sys-ic">${icon('hard-drive')}</div><div><b>النسخ الاحتياطي التلقائي</b><div class="xs mut">مش متاح على خطة Supabase الحالية — التصدير يدوي من المشروع</div></div></div>
          <div class="sys-row"><div class="sys-ic">${icon('cpu')}</div><div><b>موارد السيرفر (CPU / ذاكرة / تخزين)</b><div class="xs mut">مش بنعرضها: الموقع على GitHub Pages ومفيش سيرفر خاص بينا نقيس عليه</div></div></div>
        </div>
      </div>`;
  }

  async function vSubjects() {
    const c = Store.content();
    return `<div class="phead"><h2>${icon('layers')} المواد والأبواب</h2><div class="sub">أضف أو عدّل المواد والفصول</div></div>
      <div class="grid g2">
        <div class="card"><div class="card-h"><h3>${icon('book')} المواد</h3></div>
          ${c.subjects.map(s => {
            const chs = c.chapters.filter(x => x.subject === s.slug).length;
            const qs = c.questions.filter(x => x.subject === s.slug).length;
            return `<div class="row sp" style="padding:9px 0;border-bottom:1px dashed var(--line)">
              <div class="row"><span class="dotc" style="background:${s.color};width:11px;height:11px"></span><b>${esc(s.name)}</b></div>
              <div class="row"><span class="xs mut">${chs} باب · ${qs} سؤال</span>
                <button class="btn sm danger" onclick="A.delSubject('${s.id}')">${icon('trash-2')}</button></div></div>`;
          }).join('')}
        </div>
        <div class="card"><div class="card-h"><h3>${icon('plus')} إضافة</h3></div>
          <label class="field"><span>اسم المادة</span><input id="sName" placeholder="مثال: الفيزياء"></label>
          <div class="row" style="gap:8px">
            <label class="field grow"><span>الاختصار</span><input id="sShort" placeholder="فيزياء"></label>
            <label class="field grow"><span>اللون</span><input id="sColor" type="color" value="#3b82f6" style="height:44px;padding:4px"></label>
          </div>
          <button class="btn primary" style="width:100%" onclick="A.addSubject()">${icon('plus')} إضافة مادة</button>
          <hr style="border:0;border-top:1px solid var(--line);margin:16px 0">
          <label class="field"><span>المادة</span><select id="cSubj">${c.subjects.map(s => `<option value="${s.slug}">${esc(s.name)}</option>`).join('')}</select></label>
          <label class="field"><span>عنوان الباب / الفصل</span><input id="cTitle" placeholder="مثال: الباب الرابع: الكيمياء الكهربية"></label>
          <button class="btn ghost" style="width:100%" onclick="A.addChapter()">${icon('plus')} إضافة باب</button>
        </div>
      </div>`;
  }

  async function vQuestions() {
    const c = Store.content();
    const subs = c.subjects;
    const list = c.questions.filter(q =>
      (!QFILTER.subject || q.subject === QFILTER.subject) &&
      (!QFILTER.chapter || q.chapter === QFILTER.chapter) &&
      (!QFILTER.q || q.text.toLowerCase().includes(QFILTER.q.toLowerCase())));
    const chapters = c.chapters.filter(x => !QFILTER.subject || x.subject === QFILTER.subject);
    return `<div class="phead"><h2>${icon('library-big')} بنك الأسئلة</h2><div class="sub">${list.length} سؤال</div>
      <div class="grow"></div><button class="btn sm primary" onclick="A.qModal()">${icon('plus')} سؤال جديد</button>
      <button class="btn sm ghost" onclick="A.importModal()">${icon('upload')} استيراد JSON</button></div>
      <div class="card" style="margin-bottom:14px"><div class="row wrap" style="gap:8px">
        <select id="fSubj" style="max-width:170px" onchange="A.filter('subject',this.value)">
          <option value="">كل المواد</option>
          ${subs.map(s => `<option value="${s.slug}" ${QFILTER.subject === s.slug ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>
        <select id="fChap" style="max-width:260px" onchange="A.filter('chapter',this.value)">
          <option value="">كل الأبواب</option>
          ${chapters.map(x => `<option value="${x.id}" ${QFILTER.chapter === x.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select>
        <input id="fQ" placeholder="بحث..." style="max-width:220px" value="${esc(QFILTER.q)}" oninput="A.filter('q',this.value)">
        <button class="btn sm ghost" onclick="A.filter('clear','')">مسح</button>
      </div></div>
      <div class="card">
        <table class="tbl"><thead><tr><th>السؤال</th><th>المادة</th><th>الفصل</th><th></th></tr></thead><tbody>
        ${list.slice(0, 120).map(q => `<tr>
          <td style="max-width:420px">${esc(q.text.slice(0, 90))}${q.text.length > 90 ? '…' : ''}</td>
          <td>${esc((subs.find(s => s.slug === q.subject) || {}).short || '')}</td>
          <td class="mut" style="max-width:200px">${esc(((c.chapters.find(x => x.id === q.chapter) || {}).title || '').slice(0, 30))}</td>
          <td><div class="row" style="gap:6px;justify-content:flex-end">
            <button class="btn sm ghost" onclick="A.qModal('${q.id}')">${icon('pencil')}</button>
            <button class="btn sm danger" onclick="A.delQuestion('${q.id}')">${icon('trash-2')}</button></div></td></tr>`).join('')}
        </tbody></table>
        ${list.length > 120 ? '<div class="sm mut center" style="padding:10px">بيتم عرض أول 120 سؤال</div>' : ''}
      </div>`;
  }

  async function vExams() {
    const c = Store.content();
    return `<div class="phead"><h2>${icon('file-text')} الامتحانات</h2><div class="sub">${c.exams.length} امتحان</div>
      <div class="grow"></div><button class="btn sm primary" onclick="A.exModal()">${icon('plus')} امتحان جديد</button></div>
      <div class="card"><table class="tbl"><thead><tr><th>الامتحان</th><th>المادة</th><th>الأسئلة</th><th>المدة</th><th>منشور</th><th></th></tr></thead><tbody>
        ${c.exams.map(e => `<tr>
          <td><b>${esc(e.title)}</b></td>
          <td>${esc((c.subjects.find(s => s.slug === e.subject) || {}).short || '—')}</td>
          <td class="num">${(e.question_ids || []).length}</td>
          <td class="num">${e.minutes}</td>
          <td><span class="badge ${e.published === false ? 'r' : 'g'}">${e.published === false ? 'مخفي' : 'منشور'}</span></td>
          <td><div class="row" style="gap:6px;justify-content:flex-end">
            <button class="btn sm ghost" onclick="A.toggleExam('${e.id}',${e.published === false})">${e.published === false ? 'نشر' : 'إخفاء'}</button>
            <button class="btn sm danger" onclick="A.delExam('${e.id}')">${icon('trash-2')}</button></div></td></tr>`).join('')}
      </tbody></table></div>`;
  }

  let STU_Q = '';

  function statusOf(p) {
    if (p.blocked) return { k: 'blocked', t: 'محظور' };
    if (p.suspended_until && new Date(p.suspended_until).getTime() > Date.now()) return { k: 'susp', t: 'موقوف مؤقتًا' };
    return { k: 'ok', t: 'نشط' };
  }
  function seenText(ts) {
    if (!ts) return '—';
    const mins = Math.round((Date.now() - new Date(ts).getTime()) / 60000);
    if (mins < 2) return 'الآن';
    if (mins < 60) return `قبل ${mins} دقيقة`;
    if (mins < 1440) return `قبل ${Math.round(mins / 60)} ساعة`;
    return `قبل ${Math.round(mins / 1440)} يوم`;
  }

  async function vStudents() {
    const [profs, results, ipRows] = await Promise.all([Store.allProfiles(), Store.allResults(), Store.allIps().catch(() => [])]);
    const ipOf = {}; ipRows.forEach(r => { ipOf[String(r.user_id)] = r; });
    const q = (STU_Q || '').trim().toLowerCase();
    const list = profs.filter(p => !q || String(p.full_name || '').toLowerCase().includes(q) || String(p.email || '').toLowerCase().includes(q) || String(p.id).toLowerCase().includes(q));
    const rows = list.map(p => {
      const rs = results.filter(r => String(r.user_id) === String(p.id));
      const avg = rs.length ? Math.round(rs.reduce((a, r) => a + Number(r.percent || 0), 0) / rs.length) : 0;
      const st = statusOf(p);
      return `<tr>
        <td><div class="stu-cell"><div class="av-sm">${avImg(p.avatar_url, p.id)}</div>
          <div><b>${esc(p.full_name || '—')}</b><div class="xs mut ltr">${esc(String(p.id).slice(0, 8))}</div></div></div></td>
        <td class="ltr" style="font-size:12px">${esc(p.email || '')}</td>
        <td class="xs ltr">${esc(p.phone || '—')}</td>
        <td class="xs">${esc(devShort(p.device_info))}</td>
        <td class="xs ltr">${esc((ipOf[String(p.id)] || {}).last_ip || '—')}</td>
        <td class="xs">${seenText(p.last_seen)}</td>
        <td><span class="badge ${st.k === 'ok' ? 'g' : 'p'}">${st.t}</span></td>
        <td class="num">${rs.length}</td>
        <td class="num">${avg}%</td>
        <td class="num">${nf(p.xp || 0)}</td>
        <td><button class="btn sm ghost" onclick="A.student('${p.id}')">${icon('eye')} ملف</button></td>
      </tr>`;
    }).join('');
    return `<div class="phead"><h2>${icon('users')} إدارة الطلاب</h2><div class="sub">${profs.length} حساب · ${results.length} نتيجة</div></div>
      <div class="card" style="margin-bottom:12px">
        <div class="row wrap" style="gap:8px">
          <input id="stuQ" class="grow" placeholder="ابحث بالاسم أو الإيميل أو ID" value="${esc(STU_Q)}" oninput="A.stuSearch(this.value)">
          <button class="btn sm ghost" onclick="A.exportCsv()">${icon('download')} تصدير Excel (CSV)</button>
        </div>
      </div>
      <div class="card"><table class="tbl"><thead><tr><th>الطالب</th><th>الإيميل</th><th>الموبايل</th><th>الجهاز</th><th>IP</th><th>آخر ظهور</th><th>الحالة</th><th>امتحانات</th><th>المتوسط</th><th>XP</th><th></th></tr></thead>
        <tbody>${rows || '<tr><td colspan="11" class="empty">مفيش نتايج</td></tr>'}</tbody></table></div>`;
  }

  async function vStaff() {
    const profs = await Store.allProfiles();
    const staff = profs.filter(p => p.role && p.role !== 'student');
    const audit = await Store.auditList();
    const permList = [['content', 'إدارة المحتوى'], ['exams', 'الامتحانات'], ['students', 'الطلاب'], ['notify', 'إرسال إشعارات'], ['staff', 'إدارة الفريق']];
    return `<div class="phead"><h2>${icon('shield-check')} فريق الإدارة</h2><div class="sub">${staff.length} عضو · الصلاحيات بتتطبق على قاعدة البيانات نفسها</div></div>
      <div class="card" style="margin-bottom:12px">
        <div class="sm mut">الأدوار: <b>admin</b> (كل الصلاحيات + العمليات الحساسة) · <b>content</b> (محتوى) · <b>exams</b> (امتحانات) · <b>support</b> (طلاب وإشعارات).<br>
        عشان تضيف عضو: خليه يسجل في الموقع الأول، وبعدها غيّر دوره من هنا.</div>
      </div>
      ${staff.length ? staff.map(p => {
        const perms = p.permissions || {};
        const log = audit.filter(a => String(a.actor) === String(p.id)).slice(0, 5);
        return `<div class="card" style="margin-bottom:10px">
          <div class="row sp wrap" style="gap:10px">
            <div><b>${esc(p.full_name || '—')}</b><div class="xs mut ltr">${esc(p.email || '')}</div></div>
            <div class="row wrap" style="gap:6px">
              <select onchange="A.setRole('${p.id}', this.value)" class="sm">
                ${[['admin', 'مدير عام'], ['content', 'مدير محتوى'], ['exams', 'مشرف امتحانات'], ['support', 'دعم فني'], ['student', 'طالب (إزالة)']].map(([v, t]) => `<option value="${v}" ${p.role === v ? 'selected' : ''}>${t}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="row wrap" style="gap:12px;margin-top:10px">
            ${permList.map(([k, t]) => { const isAdmin = p.role === 'admin'; const on = isAdmin || !!perms[k]; return `<label class="row xs" style="gap:6px"><input type="checkbox" style="width:auto" ${on ? 'checked' : ''} ${isAdmin ? 'disabled' : ''} onchange="A.setPerm('${p.id}', '${k}', this.checked)"> ${t}</label>`; }).join('')}
          </div>
          ${log.length ? `<div class="xs mut" style="margin-top:10px"><b>آخر عملياته:</b> ${log.map(a => `${esc(a.action)} (${new Date(a.created_at).toLocaleString('ar-EG')})`).join(' · ')}</div>` : ''}
        </div>`;
      }).join('') : '<div class="card"><div class="empty">مفيش أعضاء فريق غير حسابك</div></div>'}`;
  }

  async function vGrades() {
    const [rows, profs] = await Promise.all([Store.allResults(), Store.allProfiles()]);
    const pm = {}; profs.forEach(p => { pm[String(p.id)] = p; });
    const dur = (s) => { s = Math.max(0, Math.round(Number(s) || 0)); const m = Math.floor(s / 60), r = s % 60; return m ? `${m} د ${r} ث` : `${r} ث`; };
    const list = rows.map(r => {
      const items = Array.isArray(r.answers) ? r.answers : [];
      const total = Number(r.total) || items.length;
      const answered = items.length ? items.filter(i => Number(i.pick) >= 0).length : (Number(r.answered) || 0);
      return { r, p: pm[String(r.user_id)] || {}, total, answered, blank: Math.max(0, total - answered) };
    });
    window.__grades = list;
    const body = (l) => l.map(x => `<tr data-q="${esc(((x.p.full_name || '') + ' ' + (x.p.username || '') + ' ' + (x.r.title || '')).toLowerCase())}">
      <td><b>${esc(x.p.full_name || x.p.display_name || 'طالب')}</b>${x.p.username ? `<div class="xs mut ltr">@${esc(x.p.username)}</div>` : ''}</td>
      <td>${esc(x.r.title || '')}<div class="xs mut">${esc(x.r.subject || '')}</div></td>
      <td class="xs">${new Date(x.r.created_at).toLocaleString('ar-EG')}</td>
      <td class="num">${dur(x.r.seconds)}</td>
      <td class="num">${x.answered} / ${x.total}</td>
      <td class="num">${x.blank}</td>
      <td class="num"><b>${Number(x.r.score) || 0} / ${x.total}</b> <span class="xs mut">(${Number(x.r.percent) || 0}%)</span></td></tr>`).join('');
    return `<div class="phead"><h2>${icon('file-text')} الدرجات</h2><div class="sub">كل تسليم لكل طالب: الامتحان، وقت الانتهاء، المدة، كام سؤال جاوب وكام ساب فاضي</div></div>
      <div class="card" style="margin-bottom:12px"><input class="input" id="gradeQ" placeholder="ابحث باسم الطالب أو الامتحان" oninput="A.gradeFilter(this.value)"></div>
      <div class="card" style="overflow:auto"><table class="tbl"><thead><tr><th>الطالب</th><th>الامتحان</th><th>انتهى في</th><th>المدة</th><th>جاوب</th><th>فاضي</th><th>الدرجة</th></tr></thead>
      <tbody id="gradeBody">${body(list) || ''}</tbody></table>
      ${list.length ? '' : '<div class="empty">مفيش تسليمات لسه</div>'}</div>`;
  }

  async function vAudit() {
    const rows = (await Store.auditList()).slice(0, 120);
    return `<div class="phead"><h2>${icon('history')} سجل العمليات</h2><div class="sub">آخر ${rows.length} عملية إدارية</div></div>
      <div class="card"><table class="tbl"><thead><tr><th>الوقت</th><th>العضو</th><th>الدور</th><th>العملية</th><th>الهدف</th></tr></thead><tbody>
        ${rows.map(a => `<tr><td class="xs">${new Date(a.created_at).toLocaleString('ar-EG')}</td>
          <td class="xs ltr">${esc(a.actor_email || '—')}</td><td class="xs">${esc(a.actor_role || '')}</td>
          <td><b>${esc(a.action)}</b>${a.details && Object.keys(a.details).length ? `<div class="xs mut">${esc(JSON.stringify(a.details).slice(0, 90))}</div>` : ''}</td>
          <td class="xs ltr">${esc(a.target || '')}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">مفيش عمليات مسجلة بعد</td></tr>'}
      </tbody></table></div>`;
  }

  async function vPerf() {
    let rows = [], err = '';
    try {
      const r = await Store.tbl('perf_samples').select('route,ttfb_ms,load_ms,render_ms,js_errors,device,created_at').order('created_at', { ascending: false }).limit(500);
      if (r.error) err = r.error.message; else rows = r.data || [];
    } catch (e) { err = e.message || String(e); }
    const pct = (a, q) => { const v = a.filter(x => x != null).sort((x, y) => x - y); return v.length ? v[Math.min(v.length - 1, Math.floor(v.length * q))] : null; };
    const ms = (v) => v == null ? '—' : Number(v).toLocaleString('ar-EG') + ' م.ث';
    const grp = (key) => { const m = {}; rows.forEach(r => { (m[r[key] || '—'] = m[r[key] || '—'] || []).push(r); }); return Object.keys(m).map(k => ({ k, n: m[k].length, load: pct(m[k].map(x => x.load_ms), .5), p95: pct(m[k].map(x => x.load_ms), .95), render: pct(m[k].map(x => x.render_ms), .5), err: m[k].reduce((s, x) => s + (x.js_errors || 0), 0) })).sort((a, b) => b.n - a.n); };
    const tbl = (title, g) => `<div class="card" style="margin-bottom:14px"><h3 style="margin:0 0 10px">${title}</h3><table class="tbl"><thead><tr><th>${title === 'حسب الجهاز' ? 'الجهاز' : 'الصفحة'}</th><th>العينات</th><th>تحميل (وسيط)</th><th>تحميل (P95)</th><th>ظهور الواجهة (وسيط)</th><th>أخطاء JS</th></tr></thead><tbody>${g.map(x => `<tr><td>${esc(x.k)}</td><td>${x.n.toLocaleString('ar-EG')}</td><td>${ms(x.load)}</td><td>${ms(x.p95)}</td><td>${ms(x.render)}</td><td>${x.err.toLocaleString('ar-EG')}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">مفيش بيانات</td></tr>'}</tbody></table></div>`;
    return `<div class="phead"><h2>${icon('activity')} مراقبة الأداء</h2><div class="sub">عينة واحدة لكل جلسة من أجهزة الطلاب (آخر ${rows.length.toLocaleString('ar-EG')} عينة). مفيش بيانات شخصية بتتخزن غير رقم الحساب.</div></div>
      ${err ? `<div class="card"><div class="empty">${esc(err)}</div></div>` : tbl('حسب الصفحة', grp('route')) + tbl('حسب الجهاز', grp('device'))}`;
  }

  async function vBkai() {
    let st = { set: false };
    try { st = await Store.rpc('admin_secret_status', { p_name: 'groq_backlog' }); } catch (e) { return `<div class="card"><div class="empty">${esc(e.message)}</div></div>`; }
    return `<div class="phead"><h2>${icon('key-round')} ذكاء قسم أنهي المتراكم</h2><div class="sub">مفتاح Groq بيتخزن في مكان السيرفر بس يقدر يقراه. مش بيرجع للصفحة تاني، وعمره ما بيظهر لأي طالب.</div></div>
      <div class="card" style="max-width:560px">
        <div class="row sp" style="margin-bottom:12px"><b>حالة المفتاح</b>
          ${st.set ? `<span class="badge g">مسجّل · ينتهي بـ ••••${esc(st.last4 || '')}</span>` : `<span class="badge">غير مضاف</span>`}</div>
        ${st.set && st.updated_at ? `<div class="xs mut" style="margin-bottom:12px">آخر تحديث: ${new Date(st.updated_at).toLocaleString('ar-EG')}</div>` : ''}
        <label class="field"><span>${st.set ? 'مفتاح جديد (يستبدل القديم)' : 'مفتاح Groq API'}</span>
          <input id="bkKey" type="password" class="ltr" autocomplete="off" spellcheck="false" placeholder="gsk_..."></label>
        <div class="row" style="gap:8px;margin-top:12px">
          <button class="btn" onclick="A.saveBkKey()">${icon('save')} حفظ المفتاح</button>
          ${st.set ? `<button class="btn ghost danger" onclick="A.clearBkKey()">${icon('trash-2')} حذف المفتاح</button>` : ''}
        </div>
        <div class="xs mut" style="margin-top:12px">الطالب بيستخدم الذكاء الاصطناعي في القسم ده بحد أقصى 12 طلب يوميًا.</div>
      </div>`;
  }

  async function vTutor() {
    const [usage, profs] = await Promise.all([Store.aiUsage(), Store.allProfiles()]);
    const today = new Date().toISOString().slice(0, 10);
    const total = usage.reduce((a, u) => a + Number(u.count || 0), 0);
    const todayCount = usage.filter(u => String(u.day) === today).reduce((a, u) => a + Number(u.count || 0), 0);
    const users = new Set(usage.map(u => String(u.user_id))).size;
    const days = [], counts = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 864e5);
      const key = d.toISOString().slice(0, 10);
      days.push(d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'numeric' }));
      counts.push(usage.filter(u => String(u.day) === key).reduce((a, u) => a + Number(u.count || 0), 0));
    }
    window.__ai = { days, counts };
    const perUser = {};
    usage.forEach(u => { const k = String(u.user_id); perUser[k] = (perUser[k] || 0) + Number(u.count || 0); });
    const rows = Object.keys(perUser).sort((a, b) => perUser[b] - perUser[a]).slice(0, 20).map(id => {
      const p = profs.find(x => String(x.id) === id) || {};
      return `<tr><td>${esc(p.full_name || 'طالب')}</td><td class="xs ltr">${esc(p.email || id.slice(0, 8))}</td><td class="num">${nf(perUser[id])}</td></tr>`;
    }).join('');

    return `<div class="phead"><h2>${icon('sparkles')} المدرس الذكي</h2><div class="sub">استخدام المساعد الذكي — أرقام حقيقية من جدول ai_usage</div></div>
      <div class="grid g4" style="margin-bottom:14px">
        <div class="card kpi-card"><div class="kpi"><div><div class="kpi-lbl">إجمالي الرسائل</div><div class="kpi-val num">${nf(total)}</div><div class="kpi-foot mut">من أول تشغيل</div></div><div class="kpi-ic">${icon('message-square')}</div></div></div>
        <div class="card kpi-card"><div class="kpi"><div><div class="kpi-lbl">رسائل النهاردة</div><div class="kpi-val num">${nf(todayCount)}</div><div class="kpi-foot mut">الحد 40 لكل طالب/يوم</div></div><div class="kpi-ic ${todayCount ? 'ok' : ''}">${icon('activity')}</div></div></div>
        <div class="card kpi-card"><div class="kpi"><div><div class="kpi-lbl">طلاب استخدموه</div><div class="kpi-val num">${nf(users)}</div><div class="kpi-foot mut">حساب واحد على الأقل</div></div><div class="kpi-ic">${icon('users')}</div></div></div>
        <div class="card kpi-card"><div class="kpi"><div><div class="kpi-lbl">متوسط لكل طالب</div><div class="kpi-val num">${users ? Math.round(total / users) : 0}</div><div class="kpi-foot mut">رسالة</div></div><div class="kpi-ic">${icon('bar-chart-3')}</div></div></div>
      </div>
      <div class="ov-charts">
        <div class="card">
          <div class="card-h"><h3>${icon('trending-up')} رسائل آخر 14 يوم</h3></div>
          <div class="chart-box"><canvas id="aiLine"></canvas></div>
          ${total === 0 ? '<div class="xs mut center" style="margin-top:6px">مفيش استخدام مسجل لحد الآن — الرسم هيتعمر أول ما الطلاب يسألوا.</div>' : ''}
        </div>
        <div class="card">
          <div class="card-h"><h3>${icon('users')} أكثر الطلاب استخداماً</h3></div>
          ${rows ? `<table class="tbl"><thead><tr><th>الطالب</th><th>الإيميل</th><th>رسائل</th></tr></thead><tbody>${rows}</tbody></table>`
                 : '<div class="empty">مفيش استخدام مسجل لحد الآن</div>'}
        </div>
      </div>`;
  }

  async function vReports() {
    const [reps, creps, c, profs] = await Promise.all([Store.reportsList(), Store.chatReportsList ? Store.chatReportsList() : [], Store.loadContent(), Store.allProfiles()]);
    const openQ = reps.filter(r => r.status === 'open').length;
    const openC = creps.filter(r => r.status === 'open').length;
    const nameOf = (id) => { const p = (profs || []).find(x => String(x.id) === String(id)); return p ? (p.full_name || p.email || 'طالب') : '—'; };
    return `<div class="phead"><h2>${icon('flag')} البلاغات</h2><div class="sub">${openQ + openC} بلاغ مفتوح · ${openQ} أسئلة · ${openC} محادثة</div></div>
      <div class="card-h" style="margin:6px 0 10px"><h3>${icon('message-circle')} بلاغات المحادثة</h3><span class="chip">${creps.length}</span></div>
      ${creps.length ? creps.map(r => { const TYPES = { spam: 'سبام', harassment: 'تحرش أو إساءة', inappropriate: 'محتوى غير لائق', other: 'أخرى' };
        return `<div class="card" style="margin-bottom:8px">
          <div class="row sp"><b>بلاغ عن رسالة ${r.message_id ? '' : '(محذوفة)'} <span class="chip" style="font-size:11px">${esc(TYPES[r.type] || 'أخرى')}</span></b>
            <span class="badge ${r.status === 'open' ? 'p' : 'g'}">${r.status === 'open' ? 'مفتوح' : 'تم'}</span></div>
          <div class="xs mut" style="margin-top:4px">المبلّغ: ${esc(nameOf(r.reporter_id))} · صاحب الرسالة: ${esc(nameOf(r.message_user_id))} · ${new Date(r.created_at).toLocaleString('ar-EG')}</div>
          ${r.message_body ? `<div class="chat-snapshot">${esc(r.message_body)}</div>` : ''}
          ${r.message_image_url ? `<img class="chat-img" src="${esc(r.message_image_url)}">` : ''}
          ${r.reason ? `<div class="sm mut" style="margin-top:6px">السبب: ${esc(r.reason)}</div>` : ''}
          <div class="row" style="gap:8px;margin-top:8px">
            ${r.message_id ? `<button class="btn sm danger" onclick="A.deleteChatMsg('${r.message_id}', '${r.id}')">${icon('trash-2')} حذف الرسالة</button>` : ''}
            ${r.status === 'open' ? `<button class="btn sm ghost" onclick="A.closeChatReport('${r.id}')">${icon('check')} تم الحل</button>` : ''}
          </div>
          <div class="row wrap" style="gap:8px;margin-top:8px">
            ${r.message_user_id ? `<button class="btn sm ghost" onclick="A.penalize('${r.message_user_id}','${r.id}','accused','chat')">${icon('shield')} عقوبة على صاحب الرسالة</button>` : ''}
            ${r.reporter_id ? `<button class="btn sm ghost" onclick="A.penalize('${r.reporter_id}','${r.id}','reporter','chat')">${icon('flag')} إبلاغ كاذب · عقوبة المبلّغ</button>` : ''}
          </div>
        </div>`; }).join('') : '<div class="card" style="margin-bottom:8px"><div class="empty">مفيش بلاغات محادثة</div></div>'}
      <div class="card-h" style="margin:18px 0 10px"><h3>${icon('file-question')} بلاغات الأسئلة</h3><span class="chip">${reps.length}</span></div>
      ${reps.length ? reps.map(r => {
        const q = (c.questions || []).find(x => String(x.id) === String(r.question_id));
        return `<div class="card" style="margin-bottom:8px">
          <div class="row sp"><b>${esc(q ? String(q.text).slice(0, 90) : r.question_id)}</b>
            <span class="badge ${r.status === 'open' ? 'p' : 'g'}">${r.status === 'open' ? 'مفتوح' : 'تم'}</span></div>
          ${r.reason ? `<div class="sm mut" style="margin-top:6px">${esc(r.reason)}</div>` : ''}
          <div class="row" style="gap:8px;margin-top:8px">
            ${q ? `<button class="btn sm ghost" onclick="A.editQ('${q.id}')">${icon('pencil')} تعديل السؤال</button>` : ''}
            ${r.status === 'open' ? `<button class="btn sm ghost" onclick="A.closeReport('${r.id}')">${icon('check')} تم الحل</button>` : ''}
          </div>
          ${r.user_id ? `<div class="row wrap" style="gap:8px;margin-top:8px"><button class="btn sm ghost" onclick="A.penalize('${r.user_id}','${r.id}','reporter','q')">${icon('flag')} إبلاغ كاذب · عقوبة المبلّغ</button></div>` : ''}
        </div>`;
      }).join('') : '<div class="card"><div class="empty">مفيش بلاغات أسئلة</div></div>'}`;
  }

  async function vSettings() {
    return `<div class="phead"><h2>${icon('settings')} الإعدادات</h2></div>
      <div class="grid g2">
        <div class="card"><div class="card-h"><h3>${icon('database')} الاتصال</h3></div>
          <div class="statline"><span>وضع التشغيل</span><b>${Store.isCloud ? 'Supabase (سحابي)' : 'محلي تجريبي'}</b></div>
          <div class="statline"><span>رابط المشروع</span><b class="ltr" style="font-size:11px">${esc((window.HS3_CONFIG.SUPABASE_URL || '—'))}</b></div>
          <div class="notice" style="margin-top:12px">${icon('info')}<div>لتفعيل السحابة: املأ SUPABASE_URL و SUPABASE_ANON_KEY في <span class="num">assets/js/config.js</span> ونفّذ ملف <span class="num">supabase/schema.sql</span>.</div></div>
        </div>
        <div class="card"><div class="card-h"><h3>${icon('shield')} صلاحيات</h3></div>
          <div class="sm mut" style="margin-top:10px">في وضع Supabase، الدور بيتحدد من عمود role في جدول profiles، وسياسات RLS بتمنع أي طالب من الكتابة في الأسئلة أو الامتحانات.</div>
        </div>
      </div>`;
  }

  /* ---------- actions ---------- */
  const A = {
    gradeFilter(v) { v = String(v || '').toLowerCase(); document.querySelectorAll('#gradeBody tr').forEach(t => { t.style.display = (t.dataset.q || '').indexOf(v) >= 0 ? '' : 'none'; }); },
    tab(t) { TAB = t; try { if (location.hash !== '#/' + t) history.replaceState(null, '', '#/' + t); } catch (e) {} render(); },
    async saveBkKey() {
      const el = document.getElementById('bkKey'); const v = el ? el.value.trim() : '';
      if (v.length < 20) return toast('اكتب المفتاح كامل');
      try { await Store.rpc('admin_set_secret', { p_name: 'groq_backlog', p_value: v }); if (el) el.value = ''; toast('تم حفظ المفتاح'); render(); }
      catch (e) { toast('تعذر الحفظ: ' + (e.message || '')); }
    },
    async clearBkKey() {
      if (!confirm('تحذف المفتاح؟ القسم هيشتغل بنصايح جاهزة لحد ما تضيف مفتاح جديد.')) return;
      try { await Store.rpc('admin_clear_secret', { p_name: 'groq_backlog' }); toast('تم الحذف'); render(); } catch (e) { toast('تعذر الحذف'); }
    },
    filter(k, v) {
      if (k === 'clear') QFILTER = { subject: '', chapter: '', q: '' };
      else QFILTER[k] = v;
      if (k === 'subject') QFILTER.chapter = '';
      render();
    },
    async login() {
      try {
        await Store.signIn($('#ae').value, $('#ap').value);
        await Store.loadContent(true);
        render();
      } catch (e) { $('#aerr').textContent = e.message; }
    },
    async logout() { await Store.signOut(); location.reload(); },
    async addSubject() {
      const name = $('#sName').value.trim(), short = $('#sShort').value.trim() || name, color = $('#sColor').value;
      if (!name) return toast('اكتب اسم المادة');
      const slug = 's' + Date.now().toString(36);
      await Store.addSubject({ slug, name, short, color, icon: 'book-open', sort: 99 });
      await Store.loadContent(true); toast('تمت إضافة المادة'); render();
    },
    async delSubject(id) { if (!await uiConfirm('حذف المادة؟', 'حذف')) return; await Store.removeSubject(id); await Store.loadContent(true); render(); },
    async addChapter() {
      const subject = $('#cSubj').value, title = $('#cTitle').value.trim();
      if (!title) return toast('اكتب عنوان الباب');
      await Store.addChapter({ id: 'c' + Date.now().toString(36), subject, title, sort: 99 });
      await Store.loadContent(true); toast('تمت إضافة الباب'); render();
    },
    async delQuestion(id) { if (!await uiConfirm('حذف السؤال؟', 'حذف')) return; await Store.removeQuestion(id); await Store.loadContent(true); render(); },
    async delExam(id) { if (!await uiConfirm('حذف الامتحان؟', 'حذف')) return; await Store.removeExam(id); await Store.loadContent(true); render(); },
    async toggleExam(id, pub) { await Store.updateExam(id, { published: pub }); await Store.loadContent(true); render(); },

    qModal(id) {
      const c = Store.content();
      const q = id ? c.questions.find(x => String(x.id) === String(id)) : null;
      const opts = q ? q.options : ['', '', '', ''];
      const el = document.createElement('div'); el.className = 'modal-bg';
      el.onclick = e => { if (e.target === el) el.remove(); };
      el.innerHTML = `<div class="modal">
        <div class="row sp" style="margin-bottom:14px"><h3>${q ? 'تعديل سؤال' : 'سؤال جديد'}</h3>
          <button class="iconbtn" onclick="this.closest('.modal-bg').remove()">${icon('x')}</button></div>
        <label class="field"><span>المادة</span><select id="qmSubj" onchange="A.refreshChapters()">${c.subjects.map(s => `<option value="${s.slug}" ${q && q.subject === s.slug ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
        <label class="field"><span>الفصل</span><select id="qmChap">${c.chapters.filter(x => !q || x.subject === q.subject).map(x => `<option value="${x.id}" ${q && q.chapter === x.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label>
        <label class="field"><span>نص السؤال</span><textarea id="qmText" style="min-height:70px">${esc(q ? q.text : '')}</textarea></label>
        ${opts.map((o, i) => `<label class="field"><span>الاختيار ${['أ', 'ب', 'ج', 'د'][i]}</span><input id="qmO${i}" value="${esc(o)}"></label>`).join('')}
        <label class="field"><span>الإجابة الصحيحة</span><select id="qmCorrect">${[0, 1, 2, 3].map(i => `<option value="${i}" ${q && q.correct === i ? 'selected' : ''}>${['أ', 'ب', 'ج', 'د'][i]}</option>`).join('')}</select></label>
        <label class="field"><span>الشرح (اختياري)</span><textarea id="qmExpl" style="min-height:60px">${esc(q ? q.explanation || '' : '')}</textarea></label>
        <label class="field row" style="gap:8px"><input type="checkbox" id="qmLtr" style="width:auto" ${q && q.ltr ? 'checked' : ''}><span style="margin:0">سؤال إنجليزي (اتجاه LTR)</span></label>
        <div class="row" style="gap:8px">
          <label class="field grow"><span>مستوى الصعوبة</span>
            <select id="qmDiff">${[['easy', 'سهل'], ['medium', 'متوسط'], ['hard', 'صعب']].map(([v, t]) => `<option value="${v}" ${(q ? q.difficulty : 'medium') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          <label class="field grow"><span>النشر</span>
            <select id="qmPub"><option value="1" ${!q || q.active !== false ? 'selected' : ''}>منشور</option><option value="0" ${q && q.active === false ? 'selected' : ''}>مسودة</option></select></label>
        </div>
        <button class="btn primary" style="width:100%" onclick="A.saveQ(${q ? `'${q.id}'` : 'null'},this)">${icon('check')} حفظ</button>
      </div>`;
      document.body.appendChild(el); paint();
    },
    refreshChapters() {
      const c = Store.content(); const s = $('#qmSubj').value;
      $('#qmChap').innerHTML = c.chapters.filter(x => x.subject === s).map(x => `<option value="${x.id}">${esc(x.title)}</option>`).join('');
    },
    async saveQ(id, btn) {
      const row = {
        subject: $('#qmSubj').value, chapter: $('#qmChap').value, text: $('#qmText').value.trim(),
        options: [0, 1, 2, 3].map(i => $('#qmO' + i).value.trim()), correct: Number($('#qmCorrect').value),
        explanation: $('#qmExpl').value.trim(), ltr: $('#qmLtr').checked,
        difficulty: ($('#qmDiff') || {}).value || 'medium', active: ($('#qmPub') || {}).value !== '0'
      };
      if (!row.text || row.options.some(o => !o)) return toast('اكمل نص السؤال والاختيارات');
      if (id) await Store.updateQuestion(id, row); else await Store.addQuestion(row);
      await Store.logAdmin(id ? 'تعديل سؤال' : 'إضافة سؤال', row.chapter || '', { difficulty: row.difficulty });
      btn.closest('.modal-bg').remove(); await Store.loadContent(true); toast('تم الحفظ'); render();
    },
    importModal() {
      const el = document.createElement('div'); el.className = 'modal-bg';
      el.onclick = e => { if (e.target === el) el.remove(); };
      el.innerHTML = `<div class="modal"><div class="row sp" style="margin-bottom:14px"><h3>استيراد أسئلة JSON</h3>
        <button class="iconbtn" onclick="this.closest('.modal-bg').remove()">${icon('x')}</button></div>
        <p class="sm mut" style="margin-bottom:10px">الصيغة: <span class="num" style="font-size:11px">[{"subject":"chemistry","chapter":"chemistry-c1","text":"...","options":["أ","ب","ج","د"],"correct":0,"explanation":"..."}]</span></p>
        <textarea id="impJson" style="min-height:180px;direction:ltr;text-align:left;font-family:monospace;font-size:12px"></textarea>
        <button class="btn primary" style="width:100%;margin-top:10px" onclick="A.doImport(this)">${icon('upload')} استيراد</button></div>`;
      document.body.appendChild(el); paint();
    },
    async doImport(btn) {
      try {
        const rows = JSON.parse($('#impJson').value);
        if (!Array.isArray(rows)) throw new Error('لازم تكون مصفوفة');
        for (const r of rows) await Store.addQuestion(r);
        btn.closest('.modal-bg').remove(); await Store.loadContent(true); toast(`تم استيراد ${rows.length} سؤال`); render();
      } catch (e) { toast('JSON غير صالح: ' + e.message); }
    },
    exModal() {
      const c = Store.content();
      const el = document.createElement('div'); el.className = 'modal-bg';
      el.onclick = e => { if (e.target === el) el.remove(); };
      el.innerHTML = `<div class="modal">
        <div class="row sp" style="margin-bottom:14px"><h3>امتحان جديد</h3><button class="iconbtn" onclick="this.closest('.modal-bg').remove()">${icon('x')}</button></div>
        <label class="field"><span>العنوان</span><input id="exTitle" placeholder="نموذج 4"></label>
        <label class="field"><span>المادة</span><select id="exSubj" onchange="A.exPick()">${c.subjects.map(s => `<option value="${s.slug}">${esc(s.name)}</option>`).join('')}</select></label>
        <div class="row" style="gap:8px">
          <label class="field grow"><span>المدة (دقيقة)</span><input id="exMin" type="number" value="15" min="1"></label>
          <label class="field grow"><span>عدد الأسئلة</span><input id="exCount" type="number" value="10" min="1"></label>
        </div>
        <label class="field"><span>الفصل (اختياري)</span><select id="exChap"><option value="">كل الفصول</option></select></label>
        <div class="row" style="gap:8px">
          <label class="field grow"><span>عدد المحاولات (0 = بلا حد)</span><input id="exAtt" type="number" value="0" min="0"></label>
          <label class="field grow"><span>تمديد (دقائق)</span><input id="exExtra" type="number" value="0" min="0"></label>
        </div>
        <div class="row" style="gap:8px">
          <label class="field grow"><span>يفتح في (اختياري)</span><input id="exFrom" type="datetime-local"></label>
          <label class="field grow"><span>يقفل في (اختياري)</span><input id="exTo" type="datetime-local"></label>
        </div>
        <button class="btn primary" style="width:100%" onclick="A.saveEx(this)">${icon('check')} إنشاء الامتحان</button>
        <div class="xs mut center" style="margin-top:8px">هيتم اختيار الأسئلة عشوائيًا من الفصل المحدد</div>
      </div>`;
      document.body.appendChild(el); paint(); A.exPick();
    },
    exPick() {
      const c = Store.content(); const s = $('#exSubj').value;
      $('#exChap').innerHTML = '<option value="">كل الفصول</option>' + c.chapters.filter(x => x.subject === s).map(x => `<option value="${x.id}">${esc(x.title)}</option>`).join('');
    },
    async saveEx(btn) {
      const c = Store.content();
      const subject = $('#exSubj').value, title = $('#exTitle').value.trim() || 'نموذج جديد';
      const minutes = Number($('#exMin').value) || 15, count = Number($('#exCount').value) || 10;
      const chap = $('#exChap').value;
      let pool = c.questions.filter(q => q.subject === subject && (!chap || q.chapter === chap));
      pool = pool.sort(() => Math.random() - .5).slice(0, count);
      if (!pool.length) return toast('مفيش أسئلة كافية');
      const attempts = Number($('#exAtt').value) || 0;
      const extra = Number($('#exExtra').value) || 0;
      const from = $('#exFrom').value ? new Date($('#exFrom').value).toISOString() : null;
      const to = $('#exTo').value ? new Date($('#exTo').value).toISOString() : null;
      await Store.addExam({ id: 'ex' + Date.now().toString(36), subject, title, minutes, type: 'model', question_ids: pool.map(q => q.id), published: true, attempts, extra_minutes: extra, starts_at: from, ends_at: to, status: 'published' });
      await Store.logAdmin('إنشاء امتحان', title, { subject, minutes, count: pool.length, attempts });
      btn.closest('.modal-bg').remove(); await Store.loadContent(true); toast('تم إنشاء الامتحان'); render();
    }
,
    stuSearch(v) { STU_Q = v; const m = document.getElementById('adm-main') || document.querySelector('.adm-main'); render(); },
    async student(id) {
      const [profs, results, ipRows] = await Promise.all([Store.allProfiles(), Store.allResults(), Store.allIps().catch(() => [])]);
      const ipr = ipRows.find(x => String(x.user_id) === String(id)) || {};
      const p = profs.find(x => String(x.id) === String(id)); if (!p) return;
      const rs = results.filter(r => String(r.user_id) === String(id));
      const st = statusOf(p);
      const c = Store.content() || {};
      const bySubject = {};
      rs.forEach(r => { const k = r.subject || '—'; bySubject[k] = bySubject[k] || { n: 0, sum: 0 }; bySubject[k].n++; bySubject[k].sum += Number(r.percent || 0); });
      const el = document.createElement('div'); el.className = 'modal-bg';
      el.onclick = e => { if (e.target === el) el.remove(); };
      el.innerHTML = `<div class="modal" style="max-width:640px">
        <div class="row sp" style="margin-bottom:12px">
          <div class="stu-cell">
            <div class="av-sm">${avImg(p.avatar_url, p.id)}</div>
            <h3>${esc(p.full_name || 'طالب')}</h3>
          </div>
          <button class="iconbtn" onclick="this.closest('.modal-bg').remove()">${icon('x')}</button></div>
        <div class="row wrap sm" style="gap:14px">
          <div><div class="xs mut">الإيميل</div><b class="ltr">${esc(p.email || '')}</b></div>
          <div><div class="xs mut">الموبايل</div><b class="ltr">${esc(p.phone || '—')}</b></div>
          <div><div class="xs mut">الحالة</div><b>${st.t}</b></div>
          <div><div class="xs mut">الجهاز</div><b class="xs">${esc(p.device_info || '—')}</b></div>
          <div><div class="xs mut">آخر ظهور</div><b class="xs">${seenText(p.last_seen)}</b></div>
          <div><div class="xs mut">IP آخر دخول</div><b class="ltr">${esc(ipr.last_ip || '—')}</b></div>
          <div><div class="xs mut">IP أول دخول</div><b class="ltr">${esc(ipr.signup_ip || '—')}</b></div>
          <div><div class="xs mut">عدد مرات الدخول</div><b class="num">${nf(ipr.logins || 0)}</b></div>
          <div><div class="xs mut">XP</div><b class="num">${nf(p.xp || 0)}</b></div>
        </div>
        <div class="card" style="margin-top:12px"><b class="sm">التقدم في المواد</b>
          ${Object.keys(bySubject).length ? Object.keys(bySubject).map(k => {
            const v = bySubject[k]; const avg = Math.round(v.sum / v.n);
            const nm = ((c.subjects || []).find(s => s.slug === k) || {}).name || k;
            return `<div class="row sp sm" style="margin-top:6px"><span>${esc(nm)}</span><span class="num">${avg}% · ${v.n} امتحان</span></div>`;
          }).join('') : '<div class="xs mut">مفيش امتحانات بعد</div>'}
        </div>
        <div class="card" style="margin-top:10px"><b class="sm">سجل الامتحانات</b>
          ${rs.length ? rs.slice(0, 8).map(r => `<div class="row sp xs" style="margin-top:6px"><span>${esc(r.title || r.exam_id || '')}</span><span class="num">${r.score}/${r.total} · ${r.percent}%</span></div>`).join('') : '<div class="xs mut">مفيش</div>'}
        </div>
        <label class="field" style="margin-top:10px"><span>ملاحظات إدارية (داخلية)</span>
          <textarea id="stNotes" style="min-height:60px">${esc(p.admin_notes || '')}</textarea></label>
        <div class="row wrap" style="gap:8px">
          <button class="btn sm primary" onclick="A.saveNotes('${p.id}', this)">${icon('check')} حفظ الملاحظات</button>
          <button class="btn sm ghost" onclick="A.notifyStudent('${p.id}')">${icon('bell')} إرسال إشعار</button>
          ${p.blocked ? `<button class="btn sm ghost" onclick="A.block('${p.id}', false)">${icon('unlock')} فك الحظر</button>`
                      : `<button class="btn sm danger" onclick="A.block('${p.id}', true)">${icon('ban')} حظر الحساب</button>`}
          <button class="btn sm ghost" onclick="A.suspend('${p.id}')">${icon('clock')} إيقاف ٧ أيام</button>
        </div>
      </div>`;
      document.body.appendChild(el); paint();
    },
    async saveNotes(id, btn) {
      const notes = document.getElementById('stNotes').value;
      await Store.updateStudent(id, { admin_notes: notes });
      await Store.logAdmin('حفظ ملاحظات إدارية', id, {});
      toast('تم الحفظ'); btn.closest('.modal-bg').remove(); render();
    },
    async block(id, on) {
      const reason = on ? (await uiPrompt('سبب الحظر (اختياري):', '') || '') : '';
      await Store.updateStudent(id, { blocked: on, blocked_reason: on ? reason : null });
      await Store.logAdmin(on ? 'حظر حساب' : 'فك حظر حساب', id, { reason });
      toast(on ? 'تم الحظر' : 'تم فك الحظر');
      document.querySelectorAll('.modal-bg').forEach(m => m.remove()); render();
    },
    async penalize(userId, reportId, role, kind) {
      if (!userId) return toast('مفيش مستخدم محدد');
      const profs = await Store.allProfiles();
      const p = profs.find(x => String(x.id) === String(userId));
      const nm = p ? (p.full_name || p.email || p.username || 'طالب') : 'طالب';
      const isRep = role === 'reporter';
      const el = document.createElement('div'); el.className = 'modal-bg';
      el.innerHTML = `<div class="modal" style="max-width:460px">
        <div class="row sp" style="margin-bottom:10px"><h3>${icon('shield')} عقوبة — ${esc(nm)}</h3>
          <button class="iconbtn" onclick="this.closest('.modal-bg').remove()">${icon('x')}</button></div>
        <div class="xs mut" style="margin-bottom:10px">${isRep ? 'المبلّغ — الحالة: إبلاغ كاذب' : 'صاحب الرسالة اللي اتبلغ عنها'}</div>
        <label class="field"><span>سبب العقوبة</span><textarea id="penReason" style="min-height:54px">${esc(isRep ? 'إبلاغ كاذب' : '')}</textarea></label>
        <div class="row wrap" style="gap:8px;margin-top:10px">
          <button class="btn sm ghost" data-k="warn">${icon('bell')} تنبيه</button>
          <button class="btn sm ghost" data-k="s3">${icon('clock')} إيقاف ٣ أيام</button>
          <button class="btn sm ghost" data-k="s7">${icon('clock')} إيقاف ٧ أيام</button>
          <button class="btn sm danger" data-k="ban">${icon('ban')} حظر الحساب</button>
          <button class="btn sm ghost" data-k="none">${icon('check')} إغلاق البلاغ بدون عقوبة</button>
        </div></div>`;
      document.body.appendChild(el); paint();
      el.querySelectorAll('[data-k]').forEach(b => b.onclick = async () => {
        const k = b.getAttribute('data-k');
        const reason = ((document.getElementById('penReason') || {}).value || '').trim();
        b.disabled = true;
        try {
          if (k === 'warn') {
            const prev = (p && p.admin_notes) ? (p.admin_notes + '\n') : '';
            await Store.updateStudent(userId, { admin_notes: prev + '[' + new Date().toLocaleDateString('ar-EG') + '] تنبيه: ' + (reason || 'مخالفة') });
            await Store.sendNotification({ user_id: userId, title: 'تنبيه إداري', body: reason || 'رجاء الالتزام بقواعد المنصة' });
          } else if (k === 's3' || k === 's7') {
            const days = k === 's3' ? 3 : 7;
            const until = new Date(Date.now() + days * 864e5).toISOString();
            await Store.updateStudent(userId, { suspended_until: until, blocked_reason: reason || null });
            await Store.sendNotification({ user_id: userId, title: 'إيقاف مؤقت ' + days + ' أيام', body: reason || '' });
          } else if (k === 'ban') {
            await Store.updateStudent(userId, { blocked: true, blocked_reason: reason || null });
          }
          if (reportId) {
            if (kind === 'q') await Store.updateReport(reportId, 'dismissed');
            else await Store.updateChatReport(reportId, k === 'none' ? 'dismissed' : (isRep ? 'false' : 'resolved'));
          }
          await Store.logAdmin('عقوبة من بلاغ: ' + k, userId, { report: reportId || '', role: role, reason: reason });
          toast('تم تنفيذ العقوبة');
          document.querySelectorAll('.modal-bg').forEach(m => m.remove());
          render();
        } catch (e) { b.disabled = false; toast('تعذر التنفيذ: ' + (e.message || '')); }
      });
    },
    async suspend(id) {
      const until = new Date(Date.now() + 7 * 864e5).toISOString();
      await Store.updateStudent(id, { suspended_until: until });
      await Store.logAdmin('إيقاف مؤقت ٧ أيام', id, { until });
      toast('تم الإيقاف ٧ أيام');
      document.querySelectorAll('.modal-bg').forEach(m => m.remove()); render();
    },
    async notifyStudent(id) {
      const title = await uiPrompt('عنوان الإشعار:'); if (!title) return;
      const body = await uiPrompt('نص الإشعار (اختياري):', '') || '';
      await Store.sendNotification({ user_id: id, title, body });
      await Store.logAdmin('إرسال إشعار', id, { title });
      toast('تم الإرسال');
    },
    async setRole(id, role) {
      await Store.updateStudent(id, { role });
      await Store.logAdmin('تغيير دور عضو', id, { role });
      toast('تم تحديث الدور'); render();
    },
    async setPerm(id, perm, on) {
      const profs = await Store.allProfiles();
      const p = profs.find(x => String(x.id) === String(id)); if (!p) return;
      const perms = Object.assign({}, p.permissions || {}); perms[perm] = !!on;
      await Store.updateStudent(id, { permissions: perms });
      await Store.logAdmin('تعديل صلاحية', id, { perm, on });
      toast('تم تحديث الصلاحيات');
    },
    async closeReport(id) {
      await Store.updateReport(id, 'resolved');
      await Store.logAdmin('إغلاق بلاغ سؤال', id, {});
      toast('تم'); render();
    },
    async closeChatReport(id) {
      await Store.updateChatReport(id, 'resolved');
      await Store.logAdmin('إغلاق بلاغ محادثة', id, {});
      toast('تم'); render();
    },
    async deleteChatMsg(mid, rid) {
      if (!await uiConfirm('حذف الرسالة نهائيًا (مع الصورة لو فيها)؟', 'حذف')) return;
      try {
        const reps = await Store.chatReportsList();
        const rep = reps.find(r => String(r.message_id) === String(mid));
        await Store.chatDelete(mid, rep ? rep.message_image_url : null);
        if (rid) await Store.updateChatReport(rid, 'resolved');
        await Store.logAdmin('حذف رسالة محادثة', mid, {});
        toast('تم حذف الرسالة'); render();
      } catch (e) { console.error(e); toast('تعذر الحذف'); }
    },
    editQ(id) { document.querySelectorAll('.modal-bg').forEach(m => m.remove()); A.qModal(id); },
    async exportCsv() {
      const [profs, results] = await Promise.all([Store.allProfiles(), Store.allResults()]);
      const head = ['الاسم', 'الإيميل', 'الموبايل', 'ID', 'الدور', 'الحالة', 'الجهاز', 'آخر ظهور', 'XP', 'عدد الامتحانات', 'المتوسط'];
      const lines = [head.join(',')];
      profs.forEach(p => {
        const rs = results.filter(r => String(r.user_id) === String(p.id));
        const avg = rs.length ? Math.round(rs.reduce((a, r) => a + Number(r.percent || 0), 0) / rs.length) : 0;
        const row = [p.full_name || '', p.email || '', p.phone || '', p.id, p.role || 'student', statusOf(p).t, p.device_info || '', p.last_seen || '', p.xp || 0, rs.length, avg + '%'];
        lines.push(row.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(','));
      });
      const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'students.csv'; a.click();
      await Store.logAdmin('تصدير بيانات الطلاب', 'students.csv', { rows: profs.length });
    }
  };
  window.A = A;

  let renderSeq = 0;
  function destroyAllCharts() {
    OVCHARTS.forEach(c => { try { c.destroy(); } catch (e) {} });
    OVCHARTS = [];
  }
  async function render() {
    const my = ++renderSeq;
    if (!Store.user) { document.body.innerHTML = loginView(); paint(); return; }
    if (!Store.isAdmin()) { document.body.innerHTML = deniedView(); paint(); return; }
    if (!Store.content()) await Store.loadContent();
    const views = { overview: vOverview, subjects: vSubjects, questions: vQuestions, exams: vExams, students: vStudents, grades: vGrades, staff: vStaff, tutor: vTutor, bkai: vBkai, reports: vReports, audit: vAudit, perf: vPerf, settings: vSettings };
    let content = '';
    try { content = await (views[TAB] || vOverview)(); } catch (e) { content = `<div class="card"><div class="empty">خطأ: ${esc(e.message)}</div></div>`; }
    if (my !== renderSeq) return;                 // a newer tab click took over
    destroyAllCharts();
    document.body.innerHTML = shell(content);
    paint();
    if (TAB === 'overview') drawOverview();
    if (TAB === 'tutor') drawAi();
    syncReportsWatch();
  }


  function drawAi() {
    if (!window.Chart || !window.__ai) return;
    const el = document.getElementById('aiLine');
    if (!el) return;
    const cs = getComputedStyle(document.documentElement);
    const line = cs.getPropertyValue('--line').trim() || 'rgba(255,255,255,.08)';
    const g = el.getContext('2d').createLinearGradient(0, 0, 0, 240);
    g.addColorStop(0, 'rgba(59,130,246,.35)'); g.addColorStop(1, 'rgba(59,130,246,0)');
    OVCHARTS.push(new Chart(el, {
      type: 'bar',
      data: { labels: window.__ai.days, datasets: [{ data: window.__ai.counts, backgroundColor: 'rgba(255,122,24,.75)', borderRadius: 6, maxBarThickness: 26 }] },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { rtl: true, callbacks: { label: (c) => ' ' + c.parsed.y + ' رسالة' } } },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 11 }, maxTicksLimit: 7 } },
          y: { beginAtZero: true, grid: { color: line }, border: { display: false }, ticks: { font: { size: 11 }, precision: 0, maxTicksLimit: 4 } }
        }
      }
    }));
  }

  let OVCHARTS = [];
  function drawOverview() {
    if (!window.Chart || !window.__ov) return;
    destroyAllCharts();
    const cs = getComputedStyle(document.documentElement);
    const line = cs.getPropertyValue('--line').trim() || 'rgba(255,255,255,.08)';
    const mut = cs.getPropertyValue('--mut').trim() || '#8b8b9e';
    const fnt = { size: 11 };
    Chart.defaults.font.family = 'inherit';
    Chart.defaults.color = mut;

    const c1 = document.getElementById('ovLine');
    if (c1) {
      const g = c1.getContext('2d').createLinearGradient(0, 0, 0, 240);
      g.addColorStop(0, 'rgba(255,122,24,.35)'); g.addColorStop(1, 'rgba(255,122,24,0)');
      OVCHARTS.push(new Chart(c1, {
        type: 'line',
        data: { labels: window.__ov.days, datasets: [{ data: window.__ov.counts, borderColor: '#ff7a18', backgroundColor: g, fill: true, tension: .38, borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 4 }] },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { rtl: true, callbacks: { label: (c) => ' ' + c.parsed.y + ' تسجيل' } } },
          scales: {
            x: { grid: { display: false }, ticks: { font: fnt, maxTicksLimit: 6 } },
            y: { beginAtZero: true, grid: { color: line }, border: { display: false }, ticks: { font: fnt, precision: 0, maxTicksLimit: 4 } }
          }
        }
      }));
    }
    const c2 = document.getElementById('ovDonut');
    if (c2) {
      const bs = window.__ov.bySubject.filter(b => b.n > 0);
      OVCHARTS.push(new Chart(c2, {
        type: 'doughnut',
        data: { labels: bs.map(b => b.name), datasets: [{ data: bs.map(b => b.n), backgroundColor: ['#ff7a18', '#3b82f6', '#a855f7', '#22c55e', '#14b8a6', '#ec4899'], borderWidth: 0, hoverOffset: 6 }] },
        options: { responsive: true, maintainAspectRatio: false, cutout: '66%', plugins: { legend: { display: false }, tooltip: { rtl: true, callbacks: { label: (c) => ' ' + c.label + ': ' + c.parsed + ' سؤال' } } } }
      }));
    }
  }

  (async function boot() {
    await Store.init();
    if (Store.user) { try { Store.touch && Store.touch(); } catch (e) {}
      try { await Store.loadContent(); } catch (e) {} }
    await render();
  })();
})();
