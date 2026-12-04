/* ============================================================
   لوحة تحكم High School 3 — صفحة مستقلة /admin.html
   ============================================================ */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (n) => `<i data-lucide="${n}"></i>`;
  const paint = () => { if (window.lucide) window.lucide.createIcons(); };
  const nf = (n) => Number(n || 0).toLocaleString('en-US');
  let TAB = 'overview';
  let QFILTER = { subject: '', chapter: '', q: '' };

  function toast(m) {
    const d = document.createElement('div'); d.className = 'toast'; d.textContent = m;
    document.body.appendChild(d); setTimeout(() => d.remove(), 2600);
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
      <div class="notice" style="margin-top:16px">${icon('info')}<div>${Store.isCloud ? 'سجّل بنفس إيميل حسابك في الموقع، ولازم يكون دوره admin في جدول profiles.' : 'وضع تجريبي: الإيميل الأدمن هو ' + (window.HS3_CONFIG.ADMIN_EMAILS || []).join(', ')}</div></div>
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
    ['students', 'الطلاب والنتائج', 'users'],
    ['settings', 'الإعدادات', 'settings']
  ];
  function shell(content) {
    const p = Store.profile || {};
    return `<div class="adm-shell">
      <header class="adm-top">
        <div class="brand"><span class="cap">${icon('shield-check')}</span><div>لوحة التحكم<small>High School 3 Admin</small></div></div>
        <span class="badge ${Store.isCloud ? 'g' : ''}" style="margin-inline-start:14px">${Store.isCloud ? 'سحابي' : 'تجريبي'}</span>
        <div class="tb-user">
          <a class="btn sm ghost" href="/">${icon('external-link')} الموقع</a>
          <div class="avatar" title="${esc(p.full_name || '')}">${esc(String(p.full_name || 'A').charAt(0).toUpperCase())}</div>
          <button class="iconbtn" onclick="A.logout()" title="خروج">${icon('log-out')}</button>
        </div>
      </header>
      <aside class="adm-side">
        ${TABS.map(([k, t, ic]) => `<a class="nav ${TAB === k ? 'on' : ''}" onclick="A.tab('${k}')">${icon(ic)}<span>${t}</span></a>`).join('')}
      </aside>
      <main class="adm-main">${content}</main>
    </div>`;
  }

  /* ---------- views ---------- */
  async function vOverview() {
    const [profs, results, qs, exs, subs] = await Promise.all([
      Store.allProfiles(), Store.allResults(), Store.loadContent().then(c => c.questions), Store.loadContent().then(c => c.exams), Store.loadContent().then(c => c.subjects)
    ]);
    const avg = results.length ? Math.round(results.reduce((a, r) => a + Number(r.percent || 0), 0) / results.length) : 0;
    return `<div class="phead"><h2>${icon('layout-dashboard')} نظرة عامة</h2><div class="sub">ملخص سريع لحالة المنصة</div></div>
      <div class="grid g4" style="margin-bottom:14px">
        <div class="card"><div class="sm mut">الطلاب</div><b style="font-size:26px" class="num">${nf(profs.length)}</b></div>
        <div class="card"><div class="sm mut">الأسئلة</div><b style="font-size:26px" class="num">${nf(qs.length)}</b></div>
        <div class="card"><div class="sm mut">الامتحانات</div><b style="font-size:26px" class="num">${nf(exs.length)}</b></div>
        <div class="card"><div class="sm mut">متوسط النتائج</div><b style="font-size:26px" class="num">${avg}%</b></div>
      </div>
      <div class="grid g2">
        <div class="card"><div class="card-h"><h3>${icon('history')} آخر النتائج</h3><span class="link" onclick="A.tab('students')">الكل</span></div>
          ${results.length ? `<table class="tbl"><thead><tr><th>الطالب</th><th>الامتحان</th><th>النتيجة</th></tr></thead><tbody>
            ${results.slice(0, 8).map(r => {
              const p = profs.find(x => String(x.id) === String(r.user_id)) || {};
              return `<tr><td>${esc(p.full_name || 'طالب')}</td><td>${esc(r.title || r.exam_id)}</td><td><b>${r.percent}%</b></td></tr>`;
            }).join('')}</tbody></table>` : '<div class="empty">مفيش نتائج لسه</div>'}
        </div>
        <div class="card"><div class="card-h"><h3>${icon('zap')} إجراءات سريعة</h3></div>
          <div class="grid g2" style="gap:10px">
            <button class="btn ghost" onclick="A.tab('questions');setTimeout(()=>A.qModal(),300)">${icon('plus')} سؤال جديد</button>
            <button class="btn ghost" onclick="A.tab('exams');setTimeout(()=>A.exModal(),300)">${icon('plus')} امتحان جديد</button>
            <button class="btn ghost" onclick="A.tab('subjects')">${icon('layers')} إدارة المواد</button>
            <button class="btn ghost" onclick="A.tab('students')">${icon('users')} الطلاب</button>
          </div>
          <div class="notice" style="margin-top:14px">${icon('info')}<div>${Store.isCloud ? 'كل التعديلات بتتحفظ في Supabase وتظهر لكل الطلاب.' : 'التعديلات محفوظة على المتصفح ده فقط (وضع تجريبي).'}</div></div>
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

  async function vStudents() {
    const [profs, results] = await Promise.all([Store.allProfiles(), Store.allResults()]);
    return `<div class="phead"><h2>${icon('users')} الطلاب والنتائج</h2><div class="sub">${profs.length} حساب</div></div>
      <div class="card"><table class="tbl"><thead><tr><th>الطالب</th><th>الإيميل</th><th>الدور</th><th>الامتحانات</th><th>المتوسط</th><th>XP</th></tr></thead><tbody>
        ${profs.map(p => {
          const rs = results.filter(r => String(r.user_id) === String(p.id));
          const avg = rs.length ? Math.round(rs.reduce((a, r) => a + Number(r.percent || 0), 0) / rs.length) : 0;
          return `<tr><td><b>${esc(p.full_name || '—')}</b></td><td class="mut ltr" style="font-size:12px">${esc(p.email || '')}</td>
            <td><span class="badge ${p.role === 'admin' ? 'p' : ''}">${p.role === 'admin' ? 'أدمن' : 'طالب'}</span></td>
            <td class="num">${rs.length}</td><td class="num">${avg}%</td><td class="num">${nf(p.xp || 0)}</td></tr>`;
        }).join('') || '<tr><td colspan="6" class="empty">مفيش حسابات</td></tr>'}
      </tbody></table></div>`;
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
          <div class="statline"><span>إيميلات الأدمن</span><b class="ltr" style="font-size:11px">${esc((window.HS3_CONFIG.ADMIN_EMAILS || []).join(', '))}</b></div>
          <div class="sm mut" style="margin-top:10px">في وضع Supabase، الدور بيتحدد من عمود role في جدول profiles، وسياسات RLS بتمنع أي طالب من الكتابة في الأسئلة أو الامتحانات.</div>
        </div>
      </div>`;
  }

  /* ---------- actions ---------- */
  const A = {
    tab(t) { TAB = t; render(); },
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
    async delSubject(id) { if (!confirm('حذف المادة؟')) return; await Store.removeSubject(id); await Store.loadContent(true); render(); },
    async addChapter() {
      const subject = $('#cSubj').value, title = $('#cTitle').value.trim();
      if (!title) return toast('اكتب عنوان الباب');
      await Store.addChapter({ id: 'c' + Date.now().toString(36), subject, title, sort: 99 });
      await Store.loadContent(true); toast('تمت إضافة الباب'); render();
    },
    async delQuestion(id) { if (!confirm('حذف السؤال؟')) return; await Store.removeQuestion(id); await Store.loadContent(true); render(); },
    async delExam(id) { if (!confirm('حذف الامتحان؟')) return; await Store.removeExam(id); await Store.loadContent(true); render(); },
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
        explanation: $('#qmExpl').value.trim(), ltr: $('#qmLtr').checked, difficulty: 'medium', active: true
      };
      if (!row.text || row.options.some(o => !o)) return toast('اكمل نص السؤال والاختيارات');
      if (id) await Store.updateQuestion(id, row); else await Store.addQuestion(row);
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
      await Store.addExam({ id: 'ex' + Date.now().toString(36), subject, title, minutes, type: 'model', question_ids: pool.map(q => q.id), published: true });
      btn.closest('.modal-bg').remove(); await Store.loadContent(true); toast('تم إنشاء الامتحان'); render();
    }
  };
  window.A = A;

  async function render() {
    if (!Store.user) { document.body.innerHTML = loginView(); paint(); return; }
    if (!Store.isAdmin()) { document.body.innerHTML = deniedView(); paint(); return; }
    if (!Store.content()) await Store.loadContent();
    const views = { overview: vOverview, subjects: vSubjects, questions: vQuestions, exams: vExams, students: vStudents, settings: vSettings };
    let content = '';
    try { content = await (views[TAB] || vOverview)(); } catch (e) { content = `<div class="card"><div class="empty">خطأ: ${esc(e.message)}</div></div>`; }
    document.body.innerHTML = shell(content);
    paint();
  }

  (async function boot() {
    await Store.init();
    if (Store.user) { try { await Store.loadContent(); } catch (e) {} }
    await render();
  })();
})();
