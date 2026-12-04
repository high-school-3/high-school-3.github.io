/* High School 3 - أنهي المتراكم. الحسابات والجدول بالكود. الذكاء الاصطناعي بيكتب النصايح ويقرا المهام الحرة بس. */
(function () {
  'use strict';
  let H = { icon: () => '', esc: (s) => String(s) };
  const $ = (id) => document.getElementById(id);
  const AR = (n) => Number(n).toLocaleString('ar-EG');
  const DAYN = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const iso = (d) => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addD = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const fmtD = (s) => { const d = parse(s); return DAYN[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1); };
  const hm = (min) => { min = Math.round(min); const h = Math.floor(min / 60), m = min % 60; return h ? (m ? AR(h) + ' س ' + AR(m) + ' د' : AR(h) + ' س') : AR(m) + ' د'; };
  const todayS = () => iso(new Date());
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let S = { plan: null, prog: [], last: null, results: [], wiz: null, busy: false, msg: '' };

  /* ---------- الحسابات (بالكود فقط) ---------- */
  function lectureMin(w, s) {            // مدة المحاضرة حسب الصعوبة، جوه أقل وأقصى مدة
    const d = clamp(s.difficulty || 2, 1, 3);
    return clamp(w.avgLen * 60 * (1 + 0.15 * (d - 2)), w.minLen * 60, w.maxLen * 60);
  }
  function capacity(w, tasks) {          // دقايق المحاضرات في يوم المذاكرة بعد المهام والمراجعة والراحة
    const taskMin = (tasks || []).reduce((a, t) => a + t.minutes_per_day * Math.min(7, t.days_per_week) / 7, 0);
    const eff = Math.max(30, w.hoursPerDay * 60 - taskMin);
    const afterReview = eff * 0.85;                 // 15% مراجعة
    return { effective: eff, lecture: afterReview / (1 + 1 / 6), reviewMin: eff * 0.15, breakMin: afterReview - afterReview / (1 + 1 / 6) };
  }
  function analyze(w, tasks) {
    const cap = capacity(w, tasks);
    const totalLect = w.subjects.reduce((a, s) => a + s.lectures, 0);
    const totalMin = w.subjects.reduce((a, s) => a + s.lectures * lectureMin(w, s), 0);
    const perWeekCap = cap.lecture * w.daysPerWeek;
    const inflowMin = w.keepsComing ? (w.newPerWeek || 0) * w.avgLen * 60 : 0;
    const net = perWeekCap - inflowMin;
    const endless = totalMin > 0 && net <= 0;
    const studyDays = endless ? Infinity : Math.ceil(totalMin / (net / w.daysPerWeek));
    const calDays = endless ? Infinity : Math.ceil(studyDays / w.daysPerWeek * 7);
    const finish = endless ? null : addD(w.start, Math.max(0, calDays - 1));
    const daysLeft = endless ? null : Math.max(0, Math.round((parse(finish) - parse(todayS())) / 864e5) + 1);
    const in30 = endless ? 0 : clamp(Math.round(net / 7 * 30 / Math.max(1, totalMin) * 100), 0, 100);
    const burnout = w.hoursPerDay > 8 || cap.lecture > 360 || endless || calDays > 150 || w.daysPerWeek === 7 && w.hoursPerDay > 6;
    return { totalLect, totalHours: totalMin / 60, lecPerDay: studyDays && isFinite(studyDays) ? totalLect / studyDays : null, studyDays, calDays, finish, daysLeft, in30, endless, burnout,
      capMin: cap.lecture, effMin: cap.effective, reviewMin: cap.reviewMin, inflowMin };
  }
  function buildPlan(w, tasks, an) {
    const cap = capacity(w, tasks);
    const left = {}; w.subjects.forEach(s => left[s.id] = s.lectures);
    const dur = {}; w.subjects.forEach(s => dur[s.id] = Math.round(lectureMin(w, s)));
    const diff = {}; w.subjects.forEach(s => diff[s.id] = s.difficulty || 2);
    const days = [], learned = [];            // learned: {date,s}
    let d = w.start, guard = 0, k = {}; w.subjects.forEach(s => k[s.id] = 0);
    const sdays = w.weekdays;
    while (Object.values(left).some(v => v > 0) && guard++ < 400) {
      const wd = parse(d).getDay();
      if (!sdays.includes(wd)) { days.push({ date: d, type: 'rest' }); d = addD(d, 1); continue; }
      let used = 0; const lect = [];
      for (;;) {                                       // الأكتر تراكم وصعوبة الأول
        const pick = w.subjects.filter(s => left[s.id] > 0).sort((a, b) => (left[b.id] * (1 + .1 * diff[b.id])) - (left[a.id] * (1 + .1 * diff[a.id])))[0];
        if (!pick) break;
        if (used + dur[pick.id] > cap.lecture + 1 && lect.length) break;
        left[pick.id]--; k[pick.id]++; used += dur[pick.id];
        lect.push({ s: pick.id, k: k[pick.id] }); learned.push({ date: d, s: pick.id, k: k[pick.id] });
        if (used >= cap.lecture) break;
      }
      const rev = []; let rmin = 0;
      learned.forEach(l => { const gap = Math.round((parse(d) - parse(l.date)) / 864e5); if ((gap === 2 || gap === 7 || gap === 21) && rmin + 10 <= cap.reviewMin) { rev.push({ s: l.s, k: l.k, gap }); rmin += 10; } });
      days.push({ date: d, type: 'study', lectures: lect, reviews: rev, minutes: Math.round(used), reviewMin: rmin, breakMin: Math.round(used / 6) });
      d = addD(d, 1);
    }
    return { days, dur, cap: Math.round(cap.lecture), version: 1 };
  }
  function perDayDone(plan, prog) {
    const m = {}; prog.forEach(p => m[p.day] = p); return m;
  }
  function state(plan, prog) {          // اللي اتعمل واللي فاضل + اليوم + المتأخر
    const pr = perDayDone(plan.plan, prog), t = todayS();
    let total = 0, done = 0, missedLect = 0, plannedMin = 0, actualMin = 0;
    const subjLeft = {};
    plan.plan.days.forEach(d => {
      if (d.type !== 'study') return;
      total += d.lectures.length;
      const p = pr[d.date];
      if (p) {
        const ld = p.status === 'done' ? d.lectures.length : p.status === 'partial' ? Math.min(p.lectures_done, d.lectures.length) : 0;
        done += ld; missedLect += d.lectures.length - ld;
        plannedMin += d.minutes; actualMin += p.actual_min || (p.status === 'done' ? d.minutes : 0);
      }
    });
    const remaining = total - done;
    return { total, done, remaining, missedLect, plannedMin, actualMin, pr, pct: total ? Math.round(done / total * 100) : 0, t };
  }

  /* ---------- تحميل ---------- */
  async function load() {
    const [pl, last, res] = await Promise.all([
      Store.tbl('backlog_plans').select('*').eq('status', 'active').maybeSingle(),
      Store.tbl('backlog_plans').select('created_at').order('created_at', { ascending: false }).limit(1),
      Store.myResults().catch(() => [])]);
    S.plan = pl && pl.data || null; S.last = last && last.data && last.data[0] ? last.data[0].created_at : null; S.results = res || [];
    S.prog = [];
    if (S.plan) { const r = await Store.tbl('backlog_progress').select('*').eq('plan_id', S.plan.id); S.prog = r.data || []; }
  }
  function subjects() {
    const c = (Store.content && Store.content() || {}).subjects || [];
    const want = ['arabic', 'english', 'chemistry'];
    const list = c.filter(s => want.includes(s.slug)).map(s => ({ id: s.slug, name: s.name, short: s.short || s.name }));
    return want.map(id => list.find(x => x.id === id) || { id, name: { arabic: 'اللغة العربية', english: 'اللغة الإنجليزية', chemistry: 'الكيمياء' }[id], short: id });
  }
  function avgFor(sub) {
    const rs = S.results.filter(r => String(r.subject || '').includes(sub.name) || String(r.subject || '').toLowerCase().includes(sub.id) || String(r.exam_id || '').startsWith(sub.id));
    return rs.length ? Math.round(rs.reduce((a, r) => a + Number(r.percent || 0), 0) / rs.length) : null;
  }
  const locked = () => S.last && (Date.now() - new Date(S.last).getTime() < 3 * 864e5) ? new Date(new Date(S.last).getTime() + 3 * 864e5) : null;

  /* ---------- الواجهة ---------- */
  const card = (t, body, cls) => `<div class="card bk-card ${cls || ''}">${t ? `<div class="card-h"><h3>${t}</h3></div>` : ''}${body}</div>`;
  function wizardHtml() {
    const w = S.wiz || (S.wiz = { subjects: subjects().map(s => ({ ...s, lectures: 0, difficulty: (() => { const a = avgFor(s); return a == null ? 2 : a < 60 ? 3 : a < 80 ? 2 : 1; })() })), hoursPerDay: 4, avgLen: 1.5, minLen: 1, maxLen: 2, daysPerWeek: 6, weekdays: [6, 0, 1, 2, 3, 4], keepsComing: false, newPerWeek: 3, start: todayS(), tasksText: '', tasks: [], step: 1 });
    const lk = locked();
    if (lk) return card(H.icon('lock') + ' مينفعش تعمل خطة جديدة دلوقتي', `<div class="sm">أقل مدة بين خطتين 3 أيام. تقدر تعمل خطة جديدة من ${fmtD(iso(lk))} الساعة ${lk.getHours()}:${String(lk.getMinutes()).padStart(2, '0')}.</div>`);
    const st = w.step;
    const steps = ['التراكم', 'وقتك', 'مهامك', 'التحليل'];
    const bar = `<div class="bk-steps">${steps.map((s, i) => `<span class="${st === i + 1 ? 'on' : st > i + 1 ? 'ok' : ''}">${i + 1}. ${s}</span>`).join('')}</div>`;
    let body = '';
    if (st === 1) body = `<div class="sm mut" style="margin-bottom:10px">كام محاضرة متراكمة في كل مادة؟ ودرجة صعوبتها عندك (من نتايج امتحاناتك لو موجودة).</div>` +
      w.subjects.map((s, i) => { const a = avgFor(s); return `<div class="bk-sub"><div><b>${H.esc(s.name)}</b>${a != null ? `<div class="xs mut">متوسطك فيها ${AR(a)}%</div>` : ''}</div>
        <input type="number" min="0" max="300" inputmode="numeric" value="${s.lectures || ''}" placeholder="0" oninput="HS3Bk.set('lec',${i},this.value)" aria-label="محاضرات ${H.esc(s.name)}">
        <select onchange="HS3Bk.set('dif',${i},this.value)"><option value="1" ${s.difficulty === 1 ? 'selected' : ''}>سهلة</option><option value="2" ${s.difficulty === 2 ? 'selected' : ''}>متوسطة</option><option value="3" ${s.difficulty === 3 ? 'selected' : ''}>صعبة</option></select></div>`; }).join('') +
      `<div class="xs mut" style="margin-top:8px">المادة الأكتر تراكمًا: <b id="bkMost">${mostLine(w)}</b></div>`;
    if (st === 2) body = `<div class="bk-grid">
      <label class="field"><span>بتذاكر كام ساعة في اليوم؟</span><input type="number" step="0.5" min="1" max="14" value="${w.hoursPerDay}" oninput="HS3Bk.set('hpd',0,this.value)"></label>
      <label class="field"><span>متوسط مدة المحاضرة (ساعات)</span><input type="number" step="0.25" min="0.25" max="4" value="${w.avgLen}" oninput="HS3Bk.set('avg',0,this.value)"></label>
      <label class="field"><span>أقل مدة للمحاضرة (ساعات)</span><input type="number" step="0.25" min="0.25" max="4" value="${w.minLen}" oninput="HS3Bk.set('min',0,this.value)"></label>
      <label class="field"><span>أقصى مدة للمحاضرة (ساعات)</span><input type="number" step="0.25" min="0.25" max="6" value="${w.maxLen}" oninput="HS3Bk.set('max',0,this.value)"></label></div>
      <div class="sm" style="margin:12px 0 6px">أنهي أيام الأسبوع بتذاكر فيها؟ <span class="xs mut">(${AR(w.weekdays.length)} يوم)</span></div>
      <div class="row" style="gap:6px;flex-wrap:wrap">${[6, 0, 1, 2, 3, 4, 5].map(d => `<button class="tab ${w.weekdays.includes(d) ? 'on' : ''}" onclick="HS3Bk.set('wd',${d})">${DAYN[d]}</button>`).join('')}</div>
      <div class="sm" style="margin:14px 0 6px">محاضرات جديدة بتنزل باستمرار؟</div>
      <div class="row" style="gap:8px;align-items:center"><button class="tab ${w.keepsComing ? 'on' : ''}" onclick="HS3Bk.set('kc',1)">أيوه</button><button class="tab ${!w.keepsComing ? 'on' : ''}" onclick="HS3Bk.set('kc',0)">لأ</button>
      ${w.keepsComing ? `<label class="field" style="margin:0"><span class="xs">كام محاضرة جديدة في الأسبوع؟</span><input type="number" min="1" max="30" value="${w.newPerWeek}" style="width:90px" oninput="HS3Bk.set('npw',0,this.value)"></label>` : ''}</div>
      <label class="field" style="margin-top:14px"><span>تبدأ من أنهي يوم؟</span><input type="date" value="${w.start}" min="${addD(todayS(), 0)}" max="${addD(todayS(), 60)}" onchange="HS3Bk.set('start',0,this.value)"></label>`;
    if (st === 3) body = `<div class="sm mut" style="margin-bottom:8px">اكتب مهامك اليومية غير المحاضرات (درس خصوصي، رياضة، مواصلات...). الذكاء الاصطناعي بيقراها ويخصم وقتها من وقت مذاكرتك. اختياري.</div>
      <textarea id="bkTasks" maxlength="800" style="min-height:96px" placeholder="مثال: عندي درس فيزياء ساعتين الثلاثاء والخميس، وبمشي ساعة كل يوم">${H.esc(w.tasksText)}</textarea>
      <div id="bkTaskOut">${tasksOut(w)}</div>
      <div class="row" style="margin-top:10px"><button class="btn sm ghost" onclick="HS3Bk.readTasks()">${H.icon('sparkles')} اقرا مهامي</button></div>`;
    if (st === 4) { const an = analyze(w, w.tasks); body = analysisHtml(an, w); }
    const nav = `<div class="row sp" style="margin-top:16px">${st > 1 ? `<button class="btn ghost" onclick="HS3Bk.step(-1)">رجوع</button>` : '<span></span>'}
      ${st < 4 ? `<button class="btn primary" onclick="HS3Bk.step(1)">التالي</button>` : `<button class="btn primary" id="bkMake" onclick="HS3Bk.create()">${H.icon('check-circle-2')} اعمل الخطة</button>`}</div>`;
    return card(H.icon('target') + ' ابدأ خطة إنهاء المتراكم', bar + body + `<div id="bkErr" class="xs" style="color:#ff6b6b;margin-top:8px">${S.msg || ''}</div>` + nav);
  }
  const mostLine = (w) => { const m = w.subjects.slice().sort((a, b) => b.lectures - a.lectures)[0]; return m && m.lectures ? `${H.esc(m.name)} (${AR(m.lectures)} محاضرة)` : 'لسه'; };
  function tasksOut(w) {
    if (!w.tasks.length) return w.tasksRead ? '<div class="xs mut" style="margin-top:8px">مفيش مهام واضحة اتفهمت من الكلام.</div>' : '';
    return `<div style="margin-top:8px">${w.tasks.map(t => `<div class="statline">${H.esc(t.title)}<b>${hm(t.minutes_per_day)} × ${AR(t.days_per_week)} أيام</b></div>`).join('')}</div>`;
  }
  function analysisHtml(an, w) {
    if (!an.totalLect) return '<div class="sm mut">اكتب عدد المحاضرات المتراكمة الأول (رجوع).</div>';
    const stat = (l, v) => `<div class="bk-stat"><div class="xs mut">${l}</div><b>${v}</b></div>`;
    return `<div class="bk-stats">${stat('إجمالي ساعات المتراكم', an.endless ? '—' : hm(an.totalHours * 60))}
      ${stat('الأيام المطلوبة', an.endless ? 'مش هيخلص' : AR(an.studyDays) + ' يوم مذاكرة')}
      ${stat('محاضرات في اليوم', an.lecPerDay ? AR(Math.round(an.lecPerDay * 10) / 10) : '—')}
      ${stat('الوقت المتبقي', an.endless ? '—' : AR(an.daysLeft) + ' يوم (لحد ' + fmtD(an.finish) + ')')}
      ${stat('الإنجاز المتوقع بعد 30 يوم', AR(an.in30) + '%')}
      ${stat('طاقتك اليومية للمحاضرات', hm(an.capMin))}</div>
      ${an.endless ? `<div class="bk-warn">${H.icon('alert-triangle')} المحاضرات الجديدة بتنزل أسرع من قدرتك. زوّد ساعات المذاكرة أو أيامها، أو قلل المتراكم، وإلا مش هتخلص أبدًا.</div>` : ''}
      ${an.burnout && !an.endless ? `<div class="bk-warn">${H.icon('alert-triangle')} الجدول ده مجهد: ${w.hoursPerDay > 8 ? 'أكتر من 8 ساعات يوميًا' : an.calDays > 150 ? 'هياخد أكتر من 5 شهور' : 'ضغط عالي'}. الأفضل تخفف أو تطول المدة عشان متحرقش.</div>` : ''}
      <div class="xs mut" style="margin-top:8px">الحسابات بالكود: 15% من وقتك مراجعة، واستراحة 10 دقايق لكل ساعة محاضرة${w.tasks.length ? '، ومهامك اتخصمت' : ''}. المحاضرة الصعبة بتاخد وقت أطول جوه الحد الأقصى اللي كتبته.</div>`;
  }
  function dashHtml() {
    const p = S.plan, st = state(p, S.prog), w = p.wizard, subs = subjects(), nm = (id) => { const a = (w.subjects || []).find(s => s.id === id) || subs.find(s => s.id === id) || {}; return a.short || a.name || id; };
    const t = todayS(), days = p.plan.days;
    const study = days.filter(d => d.type === 'study');
    const last = study[study.length - 1];
    const ask = study.filter(d => d.date <= t && !st.pr[d.date] && (d.date < t || new Date().getHours() >= 18)).slice(-1)[0];
    const today = days.find(d => d.date === t);
    const lateDays = study.filter(d => d.date < t && !st.pr[d.date]).length;
    const catchUp = st.missedLect > 0 && (st.missedLect >= 2 || lateDays >= 1);
    const remDays = study.filter(d => d.date >= t).length;
    const perDayExtra = catchUp && remDays ? Math.ceil(st.missedLect / Math.min(remDays, 7)) : 0;
    const rc = (pct) => `<div class="bk-ring" style="--p:${pct}"><b>${AR(pct)}%</b></div>`;
    const lecLine = (d) => { const c = {}; d.lectures.forEach(l => c[l.s] = (c[l.s] || 0) + 1); return Object.keys(c).map(k => `${nm(k)} × ${AR(c[k])}`).join('، '); };
    const rvLine = (d) => d.reviews && d.reviews.length ? ' · مراجعة ' + AR(d.reviews.length) + ' (' + hm(d.reviewMin) + ')' : '';
    let h = `<div class="phead"><h2>${H.icon('list-checks')} أنهي المتراكم</h2><div class="sub">خطتك ثابتة لحد ما تخلصها. بدأت ${fmtD(p.start_date)}${last ? ' · آخر يوم متوقع ' + fmtD(last.date) : ''}</div></div>`;
    if (ask) h += card(H.icon('help-circle') + ' خلصت نصيب ' + (ask.date === t ? 'النهاردة' : fmtD(ask.date)) + '؟', `<div class="sm" style="margin-bottom:10px">${lecLine(ask)} (${hm(ask.minutes)})</div>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn primary" onclick="HS3Bk.ans('${ask.date}','done')">${H.icon('check-circle-2')} خلصته كله</button>
      <button class="btn ghost" onclick="HS3Bk.partial('${ask.date}')">خلصت جزء</button><button class="btn ghost danger" onclick="HS3Bk.ans('${ask.date}','missed')">معرفتش أذاكر</button></div>`, 'bk-ask');
    h += `<div class="grid g2"><div class="card bk-card"><div class="row" style="gap:16px">${rc(st.pct)}<div><div class="sm">اتخلص <b>${AR(st.done)}</b> من <b>${AR(st.total)}</b> محاضرة</div><div class="xs mut">فاضل ${AR(st.remaining)}${st.missedLect ? ' · متأخر ' + AR(st.missedLect) : ''}</div></div></div></div>
      ${card(H.icon('calendar-check') + ' النهاردة', today && today.type === 'study' ? `<div class="sm">${lecLine(today)}</div><div class="xs mut">${hm(today.minutes)} محاضرات${rvLine(today)} · راحة ${hm(today.breakMin)}</div>${sessions(today, nm)}` : today ? '<div class="sm">يوم راحة. ارتاح وراجع لو حابب.</div>' : '<div class="sm mut">النهاردة برة الخطة.</div>')}</div>`;
    if (catchUp) h += card(H.icon('rotate-ccw') + ' وضع التعويض', `<div class="sm">متأخر ${AR(st.missedLect)} محاضرة. أسهل طريقة: زوّد <b>${AR(perDayExtra)}</b> محاضرة كل يوم في الـ${AR(Math.min(remDays, 7))} أيام الجاية، أو ضيف يوم مذاكرة زيادة. الخطة الأصلية ما اتغيرتش، دي حسبة مساعدة.</div>`, 'bk-note');
    const an = p.analysis || {};
    if (an.burnout) h += `<div class="bk-warn">${H.icon('alert-triangle')} الخطة دي مجهدة. لو حسيت بإرهاق احذفها واعمل خطة أخف بعد 3 أيام.</div>`;
    if (p.advice) h += card(H.icon('sparkles') + ' نصيحة المدرب', `<div class="sm" style="line-height:1.9">${H.esc(p.advice)}</div>${(p.tips || []).length ? '<ul class="bk-tips">' + p.tips.map(x => `<li>${H.esc(x)}</li>`).join('') + '</ul>' : ''}`);
    h += `<div class="grid g2">${weekCard(p, st, days)}${predCard(days, st, nm, p)}</div>`;
    h += card(H.icon('calendar') + ' جدول الخطة', `<div class="bk-cal">${days.slice(0, 120).map(d => dayRow(d, st, nm, t)).join('')}</div>${days.length > 120 ? '<div class="xs mut">اتعرض أول 120 يوم.</div>' : ''}`);
    h += `<div class="row" style="gap:8px;margin:14px 0 30px;flex-wrap:wrap"><button class="btn ghost" onclick="HS3Bk.finish()">${H.icon('flag')} خلصت المتراكم</button><button class="btn ghost danger" onclick="HS3Bk.del()">${H.icon('trash-2')} احذف الخطة</button></div>`;
    return h;
  }
  function sessions(d, nm) {            // محسّن وقت المذاكرة: الصعب الأول، جلسات 45-50 دقيقة
    const items = d.lectures.slice().sort((a, b) => 0);
    if (!items.length) return '';
    const diff = {}; (S.plan.wizard.subjects || []).forEach(s => diff[s.id] = s.difficulty || 2);
    items.sort((a, b) => (diff[b.s] || 2) - (diff[a.s] || 2));
    return `<div class="xs mut" style="margin-top:8px">ترتيب مقترح: ${items.map(l => nm(l.s)).filter((x, i, a) => a.indexOf(x) === i).join(' ← ')} (الأصعب أول اليوم وانت متركز). جلسة 45 دقيقة وبعدها 10 راحة.</div>`;
  }
  function dayRow(d, st, nm, t) {
    if (d.type === 'rest') return `<div class="bk-day rest"><span>${fmtD(d.date)}</span><em>راحة</em></div>`;
    const p = st.pr[d.date];
    const cls = p ? p.status : d.date < t ? 'late' : d.date === t ? 'today' : '';
    const c = {}; d.lectures.forEach(l => c[l.s] = (c[l.s] || 0) + 1);
    return `<div class="bk-day ${cls}"><span>${fmtD(d.date)}</span><em>${Object.keys(c).map(k => nm(k) + ' ' + AR(c[k])).join('، ')}${d.reviews && d.reviews.length ? ' + مراجعة' : ''}</em><i>${p ? ({ done: 'تم', partial: 'جزء', missed: 'فاتني' }[p.status]) : d.date < t ? 'مش مسجل' : ''}</i></div>`;
  }
  function weekCard(p, st, days) {
    const t = todayS(), from = addD(t, -6);
    let pl = 0, ac = 0, dn = 0, ms = 0, ans = 0;
    days.forEach(d => { if (d.type !== 'study' || d.date < from || d.date > t) return; const x = st.pr[d.date]; if (!x) return; ans++; pl += d.minutes; ac += x.actual_min || (x.status === 'done' ? d.minutes : 0); dn += x.status === 'done' ? d.lectures.length : x.status === 'partial' ? x.lectures_done : 0; if (x.status === 'missed') ms++; });
    return card(H.icon('bar-chart-3') + ' إحصائيات الأسبوع', ans ? `<div class="statline">أيام سجلتها<b>${AR(ans)}</b></div><div class="statline">محاضرات خلصتها<b>${AR(dn)}</b></div>
      <div class="statline">مخطط مقابل فعلي<b>${hm(pl)} / ${hm(ac)}</b></div><div class="statline">أيام فاتتك<b>${AR(ms)}</b></div>` : '<div class="sm mut">لسه مفيش أيام مسجلة الأسبوع ده. الإحصائيات بتظهر من إجاباتك الحقيقية.</div>');
  }
  function predCard(days, st, nm, p) {
    const t = todayS(), nxt = days.filter(d => d.date >= t).slice(0, 7);
    const cap = p.plan.cap || 1;
    const rows = nxt.map(d => { const m = d.type === 'study' ? d.minutes + (d.reviewMin || 0) : 0; const pct = clamp(Math.round(m / ((p.wizard.hoursPerDay || 4) * 60) * 100), 0, 130); return `<div class="bk-load"><span>${fmtD(d.date)}</span><div class="bar"><i style="width:${Math.min(100, pct)}%;${pct > 100 ? 'background:#ff6b6b' : ''}"></i></div><b>${m ? hm(m) : 'راحة'}</b></div>`; }).join('');
    const heavy = nxt.filter(d => d.type === 'study' && d.minutes + (d.reviewMin || 0) > (p.wizard.hoursPerDay || 4) * 60 * 1.05).length;
    return card(H.icon('trending-up') + ' ضغط الأيام الجاية', rows + (heavy ? `<div class="xs" style="color:#ff6b6b;margin-top:6px">${AR(heavy)} يوم فيهم ضغط أعلى من وقتك.</div>` : ''));
  }

  /* ---------- أفعال ---------- */
  const errMsg = (e) => { const m = String((e && e.message) || e || ''); if (m.includes('TOO_SOON')) return 'أقل مدة بين خطتين 3 أيام'; if (m.includes('ACTIVE_PLAN')) return 'عندك خطة شغالة بالفعل'; if (m.includes('BAD_START')) return 'يوم البداية لازم يكون خلال 60 يوم من النهاردة'; return 'حصلت مشكلة، جرب تاني'; };
  function wval(w) {
    w.subjects.forEach(s => { s.lectures = clamp(Math.round(s.lectures || 0), 0, 300); });
    w.minLen = Math.min(w.minLen, w.avgLen); w.maxLen = Math.max(w.maxLen, w.avgLen);
    w.daysPerWeek = w.weekdays.length;
  }
  function paint() { const m = document.getElementById('bkRoot'); if (m) m.innerHTML = body(); if (window.lucide && lucide.createIcons) try { lucide.createIcons(); } catch (e) {} }
  const body = () => S.plan ? dashHtml() : `<div class="phead"><h2>${H.icon('list-checks')} أنهي المتراكم</h2><div class="sub">جاوب على كام سؤال والموقع يعملك خطة تخلص بيها المتراكم ويتابعك كل يوم</div></div>` + wizardHtml();
  window.HS3Bk = {
    async view(h) { H = h; try { await load(); } catch (e) { return `<div class="card"><div class="empty">${H.esc(e.message || 'تعذر التحميل')}</div></div>`; } return `<div id="bkRoot">${body()}</div>`; },
    set(k, i, v) {
      const w = S.wiz; if (!w) return;
      if (k === 'lec') { w.subjects[i].lectures = Number(v) || 0; const el = $('bkMost'); if (el) el.innerHTML = mostLine(w); return; }
      if (k === 'dif') w.subjects[i].difficulty = Number(v);
      if (k === 'hpd') w.hoursPerDay = clamp(Number(v) || 1, 1, 14);
      if (k === 'avg') w.avgLen = clamp(Number(v) || 1, .25, 4);
      if (k === 'min') w.minLen = clamp(Number(v) || .25, .25, 4);
      if (k === 'max') w.maxLen = clamp(Number(v) || .25, .25, 6);
      if (k === 'npw') w.newPerWeek = clamp(Number(v) || 1, 1, 30);
      if (k === 'start') w.start = v || todayS();
      if (k === 'kc') { w.keepsComing = !!Number(i); paint(); }
      if (k === 'wd') { const d = i; w.weekdays = w.weekdays.includes(d) ? w.weekdays.filter(x => x !== d) : w.weekdays.concat(d); if (!w.weekdays.length) w.weekdays = [d]; paint(); }
    },
    step(n) {
      const w = S.wiz; S.msg = '';
      if (n > 0 && w.step === 1 && !w.subjects.some(s => s.lectures > 0)) { S.msg = 'اكتب عدد محاضرات مادة واحدة على الأقل'; return paint(); }
      if (n > 0 && w.step === 2 && !(w.minLen <= w.avgLen && w.avgLen <= w.maxLen)) { S.msg = 'لازم: أقل مدة ≤ المتوسط ≤ أقصى مدة'; return paint(); }
      const tx = $('bkTasks'); if (tx) w.tasksText = tx.value;
      w.step = clamp(w.step + n, 1, 4); wval(w); paint();
    },
    async readTasks() {
      const w = S.wiz, tx = $('bkTasks'); w.tasksText = tx ? tx.value.trim() : '';
      const out = $('bkTaskOut'); if (!w.tasksText) { w.tasks = []; return; }
      if (out) out.innerHTML = '<div class="xs mut" style="margin-top:8px">بقرا مهامك...</div>';
      try { const r = await Store.fn('backlog-ai', { action: 'tasks', text: w.tasksText }); w.tasks = r.tasks || []; w.tasksRead = true; }
      catch (e) { w.tasks = []; if (out) out.innerHTML = `<div class="xs" style="color:#ff6b6b;margin-top:8px">${String(e.message).includes('limit') ? 'وصلت الحد اليومي للذكاء الاصطناعي' : 'الذكاء الاصطناعي مش متاح دلوقتي، كمّل من غير المهام'}</div>`; return; }
      if (out) out.innerHTML = tasksOut(w);
    },
    async create() {
      const w = S.wiz, btn = $('bkMake'); if (S.busy) return; S.busy = true; if (btn) btn.disabled = true;
      try {
        wval(w); const tx = $('bkTasks'); if (tx) w.tasksText = tx.value;
        const an = analyze(w, w.tasks); if (an.endless) throw new Error('ENDLESS');
        const plan = buildPlan(w, w.tasks, an);
        const wiz = { subjects: w.subjects.map(s => ({ id: s.id, name: s.name, lectures: s.lectures, difficulty: s.difficulty })), hoursPerDay: w.hoursPerDay, avgLen: w.avgLen, minLen: w.minLen, maxLen: w.maxLen, daysPerWeek: w.daysPerWeek, weekdays: w.weekdays, keepsComing: w.keepsComing, newPerWeek: w.newPerWeek };
        const id = await Store.rpc('create_backlog_plan', { p_start: w.start, p_wizard: wiz, p_analysis: an, p_plan: plan, p_tasks_text: w.tasksText || '', p_tasks: w.tasks });
        let advice = null;
        try {
          const r = await Store.fn('backlog-ai', { action: 'advice', context: { subjects: wiz.subjects.map(s => ({ name: s.name, lectures: s.lectures, difficulty: s.difficulty })), total_hours: an.totalHours, hours_per_day: w.hoursPerDay, study_days_per_week: w.daysPerWeek, days_needed: an.studyDays, lectures_per_day: an.lecPerDay, keeps_coming: w.keepsComing, burnout: an.burnout, tasks: w.tasks } });
          advice = r;
        } catch (e) { advice = { advice: 'خليك ثابت على نصيبك اليومي، وراجع محاضرات امبارح قبل ما تبدأ الجديدة. الاستمرار أهم من الضغط.', tips: ['ابدأ بالمادة الأصعب وانت متركز', 'خد راحة 10 دقايق بعد كل 45 دقيقة', 'سجل خلصت ولا لأ آخر اليوم'] }; }
        try { await Store.rpc('set_backlog_advice', { p_id: id, p_advice: advice.advice, p_tips: advice.tips || [] }); } catch (e) {}
        S.wiz = null; S.msg = ''; await load(); paint(); window.scrollTo(0, 0);
      } catch (e) { S.msg = e.message === 'ENDLESS' ? 'الأرقام دي مش هتخلص أبدًا. زوّد الوقت.' : errMsg(e); if (btn) btn.disabled = false; paint(); }
      S.busy = false;
    },
    async ans(day, status, n) {
      const p = S.plan, d = p.plan.days.find(x => x.date === day); if (!d) return;
      const lect = status === 'done' ? d.lectures.length : status === 'partial' ? n : 0;
      const min = status === 'done' ? d.minutes : status === 'partial' ? Math.round(d.minutes * n / Math.max(1, d.lectures.length)) : 0;
      try { await Store.rpc('set_backlog_progress', { p_id: p.id, p_day: day, p_status: status, p_min: min, p_lect: lect, p_note: '' }); await load(); paint(); }
      catch (e) { alert('حصلت مشكلة في الحفظ، جرب تاني'); }
    },
    partial(day) {
      const d = S.plan.plan.days.find(x => x.date === day); const n = Number(prompt('خلصت كام محاضرة من ' + d.lectures.length + '؟', '1'));
      if (!isFinite(n) || n < 0 || n > d.lectures.length) return; this.ans(day, n === 0 ? 'missed' : n >= d.lectures.length ? 'done' : 'partial', n);
    },
    async del() { if (!confirm('تحذف الخطة؟ مش هتقدر تعمل خطة جديدة قبل 3 أيام من إنشاء الحالية.')) return; try { await Store.rpc('delete_backlog_plan', { p_id: S.plan.id }); S.wiz = null; await load(); paint(); } catch (e) { alert('تعذر الحذف'); } },
    async finish() { if (!confirm('خلصت المتراكم كله؟')) return; try { await Store.rpc('finish_backlog_plan', { p_id: S.plan.id }); S.wiz = null; await load(); paint(); } catch (e) { alert('تعذر الإنهاء'); } },
    _calc: { analyze, buildPlan, state }
  };
})();
