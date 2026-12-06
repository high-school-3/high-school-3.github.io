/* ============================================================
   High School 3 — طبقة البيانات
   وضعان: cloud (Supabase) و demo (localStorage على الجهاز).
   نفس الواجهة في الحالتين، فالموقع شغّال قبل وبعد ربط Supabase.
   ============================================================ */
window.Store = (function () {
  const CFG = window.HS3_CONFIG || {};
  const SEED = window.HS3_DATA || { subjects: [] };
  const EXPL = window.HS3_EXPL || {};
  const K = 'hs3:';
  const isCloud = !!window.HS3_IS_CLOUD;
  let sb = null;
  // تشخيص مخفي: بيسجل زمن كل طلب Supabase (آخر 60) — افتح الكونسول واكتب HS3Diag.report() أو ضيف ?diag=1 للرابط
  const DIAG = { log: [] };
  DIAG.pending = {};
  let diagSeq = 0;
  function timedFetch(input, init) {
    const t0 = performance.now();
    const id = ++diagSeq;
    const url = String(typeof input === 'string' ? input : (input && input.url) || '');
    const rec = { path: url.replace(/^https?:\/\/[^/]+/, '').split('?')[0].slice(0, 60), ms: 0, status: 0 };
    DIAG.pending[id] = { path: rec.path, t0 };
    // fail fast: أي طلب بيستنى أكتر من 45 ثانية يتقفل بخطأ واضح بدل ما يعلّق الموقع
    let ctl = null, timer = null;
    try {
      ctl = new AbortController();
      if (init && init.signal) { try { init.signal.addEventListener('abort', () => ctl.abort()); } catch (e) {} }
      timer = setTimeout(() => { rec.timeout = true; ctl.abort(); }, 45000);
      init = Object.assign({}, init || {}, { signal: ctl.signal });
    } catch (e) {}
    return fetch(input, init).then((r) => { rec.ms = Math.round(performance.now() - t0); rec.status = r.status; return r; },
      (e) => { rec.ms = Math.round(performance.now() - t0); rec.status = -1; if (rec.timeout) throw new Error('انتهت مهلة الاتصال بالسيرفر'); throw e; })
      .finally(() => { clearTimeout(timer); delete DIAG.pending[id]; DIAG.log.push(rec); if (DIAG.log.length > 60) DIAG.log.shift(); });
  }
  DIAG.report = function () {
    const by = {};
    DIAG.log.forEach((r) => { (by[r.path] = by[r.path] || []).push(r.ms); });
    const rows = Object.keys(by).map((k) => { const a = by[k].slice().sort((x, y) => x - y); return { path: k, n: a.length, min: a[0], med: a[Math.floor(a.length / 2)], max: a[a.length - 1] }; });
    const all = DIAG.log.map((r) => r.ms).sort((x, y) => x - y);
    const out = { requests: DIAG.log.length, median_ms: all.length ? all[Math.floor(all.length / 2)] : null, max_ms: all.length ? all[all.length - 1] : null, failed: DIAG.log.filter((r) => r.status <= 0 || r.status >= 500).length, by_path: rows };
    try { console.info('[hs3-diag]', JSON.stringify(out)); } catch (e) {}
    return out;
  };
  DIAG.ping = async function () {
    const res = [];
    for (let i = 0; i < 3; i++) {
      const t0 = performance.now();
      try { await fetch(CFG.SUPABASE_URL + '/auth/v1/health', { headers: { apikey: CFG.SUPABASE_ANON_KEY }, cache: 'no-store' }); res.push(Math.round(performance.now() - t0)); }
      catch (e) { res.push(-1); }
    }
    const out = { rtt_ms: res, ua: navigator.userAgent.slice(0, 80), conn: (navigator.connection && { type: navigator.connection.effectiveType, rtt: navigator.connection.rtt, down: navigator.connection.downlink }) || null, t: new Date().toISOString() };
    try { console.info('[hs3-diag] ping', JSON.stringify(out)); localStorage.setItem('hs3:diag', JSON.stringify(out)); } catch (e) {}
    return out;
  };
  window.HS3Diag = DIAG;
  if (isCloud && window.supabase) {
    try {
      sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {
        global: { fetch: timedFetch },
        auth: {
          persistSession: true, autoRefreshToken: true,
          storage: {
            getItem: (k) => { const v = localStorage.getItem(k); return v !== null ? v : sessionStorage.getItem(k); },
            setItem: (k, v) => { (localStorage.getItem('hs3:remember') === '1' ? localStorage : sessionStorage).setItem(k, v); },
            removeItem: (k) => { localStorage.removeItem(k); sessionStorage.removeItem(k); }
          }
        }
      });
    } catch (e) { console.error('supabase init', e); }
  }
  const cloud = !!sb;

  /* ---------- local storage helpers (demo) ---------- */
  const L = (k, d) => { try { const v = localStorage.getItem(K + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  const S = (k, v) => { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch (e) {} };
  const uid = (p) => (p || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function seedTables() {
    if (L('seeded')) return;
    const subjects = [], chapters = [], questions = [], exams = [];
    SEED.subjects.forEach((s, si) => {
      subjects.push({ id: s.slug, slug: s.slug, name: s.name, short: s.short, color: s.color, icon: s.icon, sort: si + 1 });
      s.chapters.forEach(c => chapters.push({ id: c.id, subject: s.slug, title: c.title, sort: c.sort }));
      s.exams.forEach(ex => {
        ex.questions.forEach(q => questions.push({
          id: q.id, subject: s.slug, chapter: q.chapter, exam_id: ex.id, text: q.text,
          options: q.options, correct: q.correct, ltr: !!q.ltr, difficulty: 'medium',
          explanation: EXPL[ex.id + '|' + ex.questions.indexOf(q)] || q.explanation || '', active: true
        }));
        exams.push({ id: ex.id, subject: s.slug, title: ex.title, minutes: ex.minutes, type: ex.type || 'model', question_ids: ex.questions.map(q => q.id), published: true });
      });
    });
    S('t:subjects', subjects); S('t:chapters', chapters); S('t:questions', questions); S('t:exams', exams);
    S('seeded', 1);
  }

  /* ---------- generic table layer ---------- */
  const db = {
    async select(table) {
      if (cloud) {
        if (table === 'questions') {
          if (state.profile && state.profile.role && state.profile.role !== 'student') {
            const r = await sb.rpc('admin_questions'); if (!r.error && r.data) return r.data;
          }
          const r2 = await sb.from(table).select('id,subject,chapter,exam_id,text,options,ltr,difficulty,active,created_at,publish_at'); if (r2.error) throw r2.error; return r2.data || [];
        }
        const { data, error } = await sb.from(table).select('*');
        if (error) throw error;
        return data || [];
      }
      seedTables();
      return L('t:' + table, []);
    },
    async insert(table, row) {
      if (cloud) {
        if (table === 'questions') { const r = await sb.rpc('admin_save_question', { p: row }); if (r.error) throw r.error; return r.data; }
        const { data, error } = await sb.from(table).insert(row).select().single();
        if (error) throw error;
        return data;
      }
      seedTables();
      const rows = L('t:' + table, []);
      const rec = Object.assign({ id: row.id || uid(table), created_at: new Date().toISOString() }, row);
      rows.push(rec); S('t:' + table, rows);
      return rec;
    },
    async update(table, id, patch) {
      if (cloud) {
        if (table === 'questions') { const r = await sb.rpc('admin_save_question', { p: Object.assign({}, patch, { id }) }); if (r.error) throw r.error; return r.data; }
        const { data, error } = await sb.from(table).update(patch).eq('id', id).select().single();
        if (error) throw error;
        return data;
      }
      const rows = L('t:' + table, []);
      const i = rows.findIndex(r => String(r.id) === String(id));
      if (i < 0) return null;
      rows[i] = Object.assign({}, rows[i], patch); S('t:' + table, rows);
      return rows[i];
    },
    async remove(table, id) {
      if (cloud) {
        const { error } = await sb.from(table).delete().eq('id', id);
        if (error) throw error;
        return true;
      }
      const rows = L('t:' + table, []).filter(r => String(r.id) !== String(id));
      S('t:' + table, rows);
      return true;
    }
  };

  /* ---------- state ---------- */
  const state = { user: null, profile: null, content: null };

  function normalize(row) { return row; }

  /* ---------- auth ---------- */
  let initPromise = null;
  function init() {
    if (initPromise) return initPromise;         // idempotent: no double listeners / double work
    initPromise = doInit().catch(e => { initPromise = null; throw e; });
    return initPromise;
  }
  function readStoredSession() {
    try {
      const scan = (st) => {
        for (let i = 0; i < st.length; i++) {
          const k = st.key(i) || '';
          if (/-auth-token$/.test(k)) {
            try { const v = JSON.parse(st.getItem(k) || 'null'); if (v && (v.access_token || (v.user && v.user.id))) return v; } catch (e) {}
          }
        }
        return null;
      };
      return scan(localStorage) || scan(sessionStorage);
    } catch (e) { return null; }
  }
  function hasStoredSession() { return !!readStoredSession(); }
  // دخول مؤقت من الجلسة المحفوظة من غير شبكة — الواجهة تفتح والبيانات تلحق لما الاتصال يرجع
  function hydrateFromStoredSession() {
    const v = readStoredSession();
    if (!v || !v.user || !v.user.id) return false;
    state.user = v.user;
    let cached = null;
    try { const c = JSON.parse(localStorage.getItem(K + 'prof') || 'null'); if (c && c.id === v.user.id && c.p) cached = c.p; } catch (e) {}
    if (!state.profile && cached) state.profile = Object.assign({}, cached, { _provisional: true });
    if (!state.profile) state.profile = {
      id: v.user.id,
      full_name: (v.user.user_metadata && v.user.user_metadata.full_name) || String(v.user.email || '').split('@')[0],
      role: 'student', level: 1, xp: 0, _provisional: true
    };
    return true;
  }
  async function doInit() {
    if (cloud) {
      const { data } = await sb.auth.getSession();
      if (data && data.session) {
        state.user = data.session.user; await loadProfile();
        try { await applyPendingProfile(); } catch (e) {}
        deviceRegister().catch((e) => { if (e && e.message) console.warn('device', e.message); });   // في الخلفية: مش بتأخر فتح الموقع
      }
      sb.auth.onAuthStateChange(async (ev, session) => {
        state.user = session ? session.user : null;
        if (state.user) touchLogin();
        if (state.user) await loadProfile(); else state.profile = null;
        if (window.App && window.App.onAuthChange) window.App.onAuthChange();
      });
    } else {
      const sess = L('session', null);
      if (sess) { state.user = sess; await loadProfile(); }
    }
    return state;
  }

  async function loadProfile() {
    if (!state.user) { state.profile = null; return null; }
    try {
      let found = null;
      const contactsP = cloud ? myContacts() : null;   // بالتوازي مع جلب البروفايل
      if (cloud) {
        const { data: own } = await sb.from('profiles').select('*').eq('id', state.user.id);
        found = (own && own[0]) || null;
      } else {
        const rows = await db.select('profiles');
        found = rows.find(r => String(r.id) === String(state.user.id));
      }
      if (!found) {
        found = await db.insert('profiles', {
          id: state.user.id,
          full_name: (state.user.user_metadata && state.user.user_metadata.full_name) || (state.user.name) || String(state.user.email || '').split('@')[0],
          role: 'student',
          level: 1, xp: 0
        });
        try { await db.insert('profile_private', { user_id: state.user.id, email: state.user.email }); } catch (e) {}
      }
      const c = contactsP ? await contactsP : await myContacts();
      state.profile = Object.assign({}, found, { email: c.email || state.user.email || '', phone: c.phone || '' });
      try { localStorage.setItem(K + 'prof', JSON.stringify({ id: state.user.id, p: state.profile })); } catch (e) {}
      return state.profile;
    } catch (e) { console.error('profile', e); return null; }
  }

  // contacts live in the private table; RLS returns the caller's row, or every row for staff
  async function myContacts() {
    if (!cloud || !state.user) return {};
    try {
      const { data, error } = await sb.from('profile_private').select('user_id,email,phone').eq('user_id', state.user.id);
      if (error) throw error;
      return (data && data[0]) || {};
    } catch (e) { return {}; }
  }
  async function allContacts() {
    if (!cloud) return {};
    try {
      const { data, error } = await sb.from('profile_private').select('user_id,email,phone');
      if (error) throw error;
      const map = {};
      (data || []).forEach(r => { map[String(r.user_id)] = r; });
      return map;
    } catch (e) { return {}; }
  }

  async function signUp(email, pass, name) {
    email = String(email).trim().toLowerCase();
    if (cloud) {
      const { data, error } = await sb.auth.signUp({ email, password: pass, options: { data: { full_name: name } } });
      if (error) throw new Error(error.message);
      if (data.session) { state.user = data.user; await loadProfile(); }
      else throw new Error('تم إنشاء الحساب. افتح إيميلك لتأكيد الحساب ثم سجّل الدخول.');
      return state.profile;
    }
    const users = L('users', {});
    if (users[email]) throw new Error('الإيميل ده مسجل بالفعل');
    users[email] = { email, name, pass, at: Date.now() }; S('users', users);
    state.user = { id: email, email, name };
    S('session', state.user);
    await loadProfile();
    return state.profile;
  }

  async function signIn(email, pass) {
    email = String(email).trim().toLowerCase();
    if (cloud) {
      const { data, error } = await sb.auth.signInWithPassword({ email, password: pass });
      if (error) throw new Error(error.message);
      state.user = data.user; await loadProfile();
      await applyPendingProfile();
      const dev = await deviceRegister();
      await secLog('login', { device: dev && dev.label });
      if (dev && dev.isNew) await secLog('new_device', { device: dev.label });
      return state.profile;
    }
    const users = L('users', {});
    const u = users[email];
    if (!u || u.pass !== pass) throw new Error('الإيميل أو كلمة المرور غلط');
    state.user = { id: email, email, name: u.name };
    S('session', state.user);
    await loadProfile();
    return state.profile;
  }

  async function signOut() {
    try { localStorage.removeItem(K + 'prof'); localStorage.removeItem(K + 'content'); } catch (e) {}
    if (cloud) { await sb.auth.signOut(); }
    else { localStorage.removeItem(K + 'session'); }
    state.user = null; state.profile = null;
  }

  /* ---------- content ---------- */
  async function fetchContent() {
    const [subjects, chapters, questions, exams] = await Promise.all([
      db.select('subjects'), db.select('chapters'), db.select('questions'), db.select('exams')
    ]);
    const c = {
      subjects: subjects.slice().sort((a, b) => (a.sort || 0) - (b.sort || 0)),
      chapters, questions,
      exams: exams.filter(e => e.published !== false)
    };
    if (cloud) { try { localStorage.setItem(K + 'content', JSON.stringify({ t: Date.now(), c })); } catch (e) {} }
    return c;
  }
  async function loadContent(force) {
    if (state.content && !force) return state.content;
    // كاش محلي: الموقع يفتح فورًا من آخر نسخة، والتحديث بيحصل في الخلفية (مهم لو الاتصال بطيء)
    if (cloud && !force && state.user) {
      let cached = null;
      try { cached = JSON.parse(localStorage.getItem(K + 'content') || 'null'); } catch (e) {}
      if (cached && cached.c && cached.c.subjects) {
        state.content = cached.c;
        fetchContent().then((c) => { state.content = c; }).catch(() => {});
        return state.content;
      }
    }
    state.content = await fetchContent();
    return state.content;
  }

  const content = () => state.content || { subjects: [], chapters: [], questions: [], exams: [] };
  const subject = (slug) => content().subjects.find(s => s.slug === slug || s.id === slug);
  const exam = (id) => content().exams.find(e => String(e.id) === String(id));
  const question = (id) => content().questions.find(q => String(q.id) === String(id));
  const questionsOf = (ids) => (ids || []).map(question).filter(Boolean);
  const chaptersOf = (slug) => content().chapters.filter(c => c.subject === slug).sort((a, b) => (a.sort || 0) - (b.sort || 0));
  const questionsOfChapter = (cid) => content().questions.filter(q => q.chapter === cid && q.active !== false);
  const questionsOfSubject = (slug) => content().questions.filter(q => q.subject === slug && q.active !== false);

  /* ---------- results ---------- */
  async function saveResult(r) {
    const row = Object.assign({
      user_id: state.user ? state.user.id : 'guest',
      created_at: new Date().toISOString()
    }, r);
    return db.insert('results', row);
  }
  async function rpc(n, a) { const { data, error } = await sb.rpc(n, a || {}); if (error) throw error; return data; }
  async function fn(n, b) { const { data, error } = await sb.functions.invoke(n, { body: b }); if (error) { let m = error.message; try { const j = await error.context.json(); m = j.error || m; } catch (e) {} throw new Error(m); } return data; }
  function tbl(t) { return sb.from(t); }
  function touchLogin() {
    try {
      if (!cloud || !state.user) return;
      const k = 'hs3:ip:' + state.user.id, n = Date.now();
      if (n - Number(sessionStorage.getItem(k) || 0) < 6e5) return;
      sessionStorage.setItem(k, String(n));
      sb.rpc('touch_login').then(() => {}, () => {});
    } catch (e) {}
  }
  async function allIps() { const { data } = await sb.from('user_ips').select('*'); return data || []; }
  async function submitExam(examId, title, subject, answers, seconds) {
    const { data, error } = await sb.rpc('submit_exam', { p_exam_id: examId, p_title: title, p_subject: subject, p_answers: answers, p_seconds: seconds });
    if (error) throw error;
    return data;
  }
  async function myResults() {
    if (!state.user) return [];
    const rows = await db.select('results');
    return rows.filter(r => String(r.user_id) === String(state.user.id)).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  }
  async function allResults() {
    const rows = await db.select('results');
    return rows.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  }

  async function leaderboard(period) {
    if (cloud) {
      try {
        const days = period === 'week' ? 7 : period === 'month' ? 30 : 3650;
        const { data, error } = await sb.rpc('leaderboard', { period_days: days });
        if (error) throw error;
        return (data || []).map(r => ({ user_id: r.user_id, name: r.name, percent: r.percent, exams: r.exams, xp: 0, level: 1 }));
      } catch (e) { console.error('leaderboard rpc', e); }
    }
    const rows = await allResults();
    const profiles = await db.select('profiles');
    const since = period === 'week' ? Date.now() - 7 * 864e5 : period === 'month' ? Date.now() - 30 * 864e5 : 0;
    const map = {};
    rows.forEach(r => {
      const t = new Date(r.created_at || 0).getTime();
      if (t < since) return;
      const key = String(r.user_id);
      map[key] = map[key] || { user_id: key, total: 0, sum: 0, exams: 0 };
      map[key].total++; map[key].sum += Number(r.percent || 0); map[key].exams++;
    });
    const out = Object.keys(map).map(k => {
      const p = profiles.find(x => String(x.id) === k) || {};
      return {
        user_id: k,
        name: p.full_name || (state.user && String(state.user.id) === k ? state.user.name : 'طالب'),
        percent: Math.round(map[k].sum / Math.max(1, map[k].total)),
        exams: map[k].exams,
        xp: p.xp || 0, level: p.level || 1
      };
    }).sort((a, b) => b.percent - a.percent || b.exams - a.exams);
    return out;
  }

  /* ---------- mistakes ---------- */
  async function recordAnswers(items) {
    if (!state.user || !items.length) return;
    const rows = await db.select('mistakes');
    const mine = rows.filter(r => String(r.user_id) === String(state.user.id));
    for (const it of items) {
      if (it.ok) continue;
      const found = mine.find(r => String(r.question_id) === String(it.qid));
      if (found) {
        await db.update('mistakes', found.id, { wrong_count: (found.wrong_count || 1) + 1, last_wrong_at: new Date().toISOString(), resolved: false });
      } else {
        await db.insert('mistakes', { user_id: state.user.id, question_id: it.qid, subject: it.subject, wrong_count: 1, last_wrong_at: new Date().toISOString(), resolved: false });
      }
    }
  }
  async function myMistakes() {
    if (!state.user) return [];
    const rows = await db.select('mistakes');
    return rows.filter(r => String(r.user_id) === String(state.user.id) && !r.resolved)
      .sort((a, b) => (b.wrong_count || 0) - (a.wrong_count || 0));
  }
  async function resolveMistake(id) { return db.update('mistakes', id, { resolved: true }); }

  /* ---------- bookmarks ---------- */
  async function myBookmarks() {
    if (!state.user) return [];
    const rows = await db.select('bookmarks');
    return rows.filter(r => String(r.user_id) === String(state.user.id));
  }
  async function toggleBookmark(qid) {
    if (!state.user) return false;
    const rows = await myBookmarks();
    const found = rows.find(r => String(r.question_id) === String(qid));
    if (found) { await db.remove('bookmarks', found.id); return false; }
    await db.insert('bookmarks', { user_id: state.user.id, question_id: qid, created_at: new Date().toISOString() });
    return true;
  }

  /* ---------- study plans ---------- */
  async function getPlan(from, to) {
    if (!state.user) return [];
    const rows = await db.select('study_plans');
    return rows.filter(r => String(r.user_id) === String(state.user.id) && r.day >= from && r.day <= to);
  }
  async function addPlanItem(day, item) {
    const rows = await getPlan(day, day);
    if (rows.length) {
      const r = rows[0];
      const items = (r.items || []).concat([item]);
      return db.update('study_plans', r.id, { items });
    }
    return db.insert('study_plans', { user_id: state.user.id, day, items: [item] });
  }
  async function removePlanItem(day, itemId) {
    const rows = await getPlan(day, day);
    if (!rows.length) return;
    const items = (rows[0].items || []).filter(i => i.id !== itemId);
    return db.update('study_plans', rows[0].id, { items });
  }
  async function togglePlanItem(day, itemId) {
    const rows = await getPlan(day, day);
    if (!rows.length) return;
    const items = (rows[0].items || []).map(i => i.id === itemId ? Object.assign({}, i, { done: !i.done }) : i);
    return db.update('study_plans', rows[0].id, { items });
  }

  /* ---------- profile ---------- */
  async function updateProfile(patch) {
    if (!state.profile) return null;
    const body = Object.assign({}, patch);
    const phone = Object.prototype.hasOwnProperty.call(body, 'phone') ? body.phone : undefined;
    delete body.phone;
    let p = state.profile;
    if (Object.keys(body).length) p = await db.update('profiles', state.profile.id, body);
    if (phone !== undefined && cloud) {
      const row = { user_id: state.profile.id, phone: phone || null, updated_at: new Date().toISOString() };
      const { error } = await sb.from('profile_private').upsert(row, { onConflict: 'user_id' });
      if (error) throw error;
    }
    state.profile = Object.assign({}, state.profile, patch);
    return p;
  }

  // public, non-sensitive profile fields for anyone signed in
  async function publicProfiles() {
    if (!cloud) return db.select('profiles');
    try {
      const { data, error } = await sb.from('public_profiles').select('id,full_name,avatar_url,bio,level,xp,role');
      if (error) throw error;
      return data || [];
    } catch (e) { return []; }
  }
  async function refreshProfile() { return loadProfile(); }
  async function aiUsage() {
    if (!cloud) return [];
    const { data, error } = await sb.from('ai_usage').select('*');
    if (error) return [];
    return data || [];
  }
  async function uploadAvatar(blob) {
    if (!state.user) throw new Error('لازم تسجل دخول الأول');
    if (!cloud || !sb) throw new Error('رفع الصور شغال بعد ربط Supabase بس');
    const path = state.user.id + '/avatar.jpg';
    const up = await sb.storage.from('avatars').upload(path, blob, { upsert: true, contentType: 'image/jpeg', cacheControl: '3600' });
    if (up.error) throw up.error;
    const pub = sb.storage.from('avatars').getPublicUrl(path);
    const url = pub.data.publicUrl + '?v=' + Date.now();
    await updateProfile({ avatar_url: url });
    return url;
  }


  const isAdmin = () => !!(state.profile && state.profile.role === 'admin');

  /* ---------- admin writes ---------- */
  const addSubject = (row) => db.insert('subjects', row);
  const updateSubject = (id, patch) => db.update('subjects', id, patch);
  const removeSubject = (id) => db.remove('subjects', id);
  const addChapter = (row) => db.insert('chapters', row);
  const removeChapter = (id) => db.remove('chapters', id);
  const addQuestion = (row) => db.insert('questions', row);
  const updateQuestion = (id, patch) => db.update('questions', id, patch);
  const removeQuestion = (id) => db.remove('questions', id);
  const addExam = (row) => db.insert('exams', row);
  const updateExam = (id, patch) => db.update('exams', id, patch);
  const removeExam = (id) => db.remove('exams', id);
  async function allProfiles() {
    const rows = await db.select('profiles');
    const contacts = await allContacts();
    return rows.map(r => Object.assign({}, r, {
      email: (contacts[String(r.id)] || {}).email || '',
      phone: (contacts[String(r.id)] || {}).phone || ''
    }));
  }


  /* ---------- إدارة متقدمة ---------- */
  function deviceInfo() {
    try {
      const ua = navigator.userAgent || '';
      const mobile = /Mobi|Android|iPhone|iPad|iPod/i.test(ua);
      const os = /Windows/i.test(ua) ? 'Windows' : /Android/i.test(ua) ? 'Android'
        : /iPhone|iPad|iPod/i.test(ua) ? 'iOS' : /Mac OS X/i.test(ua) ? 'macOS'
        : /Linux/i.test(ua) ? 'Linux' : 'أخرى';
      const br = /Edg\//i.test(ua) ? 'Edge' : /Chrome\//i.test(ua) ? 'Chrome'
        : /Firefox\//i.test(ua) ? 'Firefox' : /Safari\//i.test(ua) ? 'Safari' : 'متصفح';
      return (mobile ? 'موبايل' : 'كمبيوتر') + ' · ' + os + ' · ' + br;
    } catch (e) { return 'غير معروف'; }
  }
  async function touch() {
    if (!cloud || !state.user) return;
    const now = Date.now();
    if (state._touched && now - state._touched < 300000) return;
    state._touched = now;
    try { await db.update('profiles', state.user.id, { last_seen: new Date().toISOString(), device_info: deviceInfo() }); } catch (e) {}
  }
  async function notificationsList() {
    if (!cloud || !state.user) return [];
    try {
      const rows = await db.select('notifications');
      const me = String(state.user.id);
      return rows.filter(n => String(n.user_id) === me || n.audience === 'all')
        .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    } catch (e) { return []; }
  }
  async function markNotificationsRead() {
    if (!cloud || !state.user) return;
    const rows = await notificationsList();
    const me = String(state.user.id);
    for (const n of rows) {
      const rb = Array.isArray(n.read_by) ? n.read_by.map(String) : [];
      const already = rb.indexOf(me) >= 0 || (n.read && String(n.user_id) === me);
      if (!already) {
        try { await db.update('notifications', n.id, { read_by: rb.concat([state.user.id]) }); } catch (e) {}
      }
    }
  }
  async function sendNotification(row) {
    return db.insert('notifications', Object.assign({ audience: 'user', created_by: state.user && state.user.id }, row));
  }
  async function logAdmin(action, target, details) {
    if (!cloud) return;
    try {
      await db.insert('admin_audit', {
        actor: state.user && state.user.id,
        actor_email: (state.user && state.user.email) || (state.profile && state.profile.email) || '',
        actor_role: (state.profile && state.profile.role) || 'staff',
        action: action, target: target || '', details: details || {}
      });
    } catch (e) { console.warn('audit', e); }
  }
  async function auditList() {
    if (!cloud) return [];
    try { return (await db.select('admin_audit')).sort((a, b) => Number(b.id) - Number(a.id)); } catch (e) { return []; }
  }
  async function reportQuestion(question_id, reason) {
    return db.insert('question_reports', { question_id: question_id, user_id: state.user && state.user.id, reason: reason || '' });
  }
  async function reportsList() {
    if (!cloud) return [];
    try { return (await db.select('question_reports')).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))); } catch (e) { return []; }
  }
  async function updateReport(id, status) { return db.update('question_reports', id, { status: status }); }

  /* ---------- chat (public room) ---------- */
  async function chatList(limit, channelId) {
    if (!cloud) return L('t:chat', []);
    let q = sb.from('chat_messages').select('*').order('created_at', { ascending: false }).limit(limit || 100);
    if (channelId) q = q.eq('channel_id', channelId);
    const { data, error } = await q;
    if (error) throw error;
    return (data || []).reverse();
  }
  async function chatSend(body, imageUrl, fileInfo, channelId) {
    if (!state.user) throw new Error('لازم تسجل دخول الأول');
    if (!cloud) {
      const rows = L('t:chat', []);
      const row = { id: uid('chat'), user_id: state.user.id, body: body || null, image_url: imageUrl || null, channel_id: channelId || 'general', created_at: new Date().toISOString() };
      rows.push(row); S('t:chat', rows); return row;
    }
    const row = { user_id: state.user.id, body: body || null, image_url: imageUrl || null, channel_id: channelId || 'general' };
    if (fileInfo) { row.file_url = fileInfo.url; row.file_name = fileInfo.name; row.file_size = fileInfo.size; }
    const { data, error } = await sb.from('chat_messages').insert(row).select().single();
    if (error) throw error;
    return data;
  }
  async function chatChannels() {
    if (!cloud) return [{ id: 'general', name: 'عام', kind: 'text', position: 1 }];
    const { data, error } = await sb.from('chat_channels').select('*').order('position');
    if (error) { console.error('channels', error); return [{ id: 'general', name: 'عام', kind: 'text', position: 1 }]; }
    return data || [];
  }
  async function chatCreateChannel(name, kind) {
    if (!cloud) throw new Error('سحابي فقط');
    const id = 'ch-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const { data, error } = await sb.from('chat_channels').insert({ id, name, kind: kind || 'text', position: 50 }).select().single();
    if (error) throw error;
    return data;
  }
  async function chatRenameChannel(id, name) {
    if (!cloud) return;
    const { error } = await sb.from('chat_channels').update({ name }).eq('id', id);
    if (error) throw error;
  }
  async function chatDeleteChannel(id) {
    if (!cloud) return;
    const { error } = await sb.from('chat_channels').delete().eq('id', id);
    if (error) throw error;
  }
  async function chatLatestByChannel() {
    if (!cloud) return {};
    const { data, error } = await sb.from('chat_messages').select('channel_id, created_at, user_id').order('created_at', { ascending: false }).limit(300);
    if (error) return {};
    const out = {};
    (data || []).forEach(r => { if (!out[r.channel_id]) out[r.channel_id] = r; });
    return out;
  }
  async function chatMyReads() {
    if (!state.user || !cloud) return {};
    const { data, error } = await sb.from('chat_reads').select('channel_id, last_read_at');
    if (error) return {};
    const out = {};
    (data || []).forEach(r => { out[r.channel_id] = r.last_read_at; });
    return out;
  }
  async function chatMarkRead(channelId) {
    if (!state.user || !cloud) return;
    await sb.from('chat_reads').upsert({ user_id: state.user.id, channel_id: channelId, last_read_at: new Date().toISOString() });
  }
  async function chatUploadFile(file) {
    if (!state.user || !cloud) throw new Error('لازم تسجل دخول الأول');
    if (file.size > 10 * 1024 * 1024) throw new Error('الملف أكبر من 10MB');
    const ext = (String(file.name).split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
    const path = state.user.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
    const { error } = await sb.storage.from('chat-files').upload(path, file, { cacheControl: '3600', upsert: false });
    if (error) throw error;
    return { url: sb.storage.from('chat-files').getPublicUrl(path).data.publicUrl, name: file.name, size: file.size };
  }
  async function chatUploadImage(file) {
    if (!state.user || !cloud) throw new Error('لازم تسجل دخول الأول');
    if (file.size > 2 * 1024 * 1024) throw new Error('الصورة أكبر من 2MB');
    const ext = (String(file.name).split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const path = state.user.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
    const { error } = await sb.storage.from('chat-images').upload(path, file, { cacheControl: '3600', upsert: false });
    if (error) throw error;
    return sb.storage.from('chat-images').getPublicUrl(path).data.publicUrl;
  }
  async function chatUpdate(id, body) {
    if (!cloud) return;
    const { error } = await sb.from('chat_messages').update({ body: body, edited_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
  }
  async function chatDelete(id, imageUrl, fileUrl) {
    if (!cloud) return;
    if (imageUrl && imageUrl.indexOf('/object/public/chat-images/') >= 0) {
      try {
        const p = decodeURIComponent(imageUrl.split('/object/public/chat-images/')[1]);
        if (p) await sb.storage.from('chat-images').remove([p]);
      } catch (e) { console.error('chat image delete', e); }
    }
    if (fileUrl && fileUrl.indexOf('/object/public/chat-files/') >= 0) {
      try {
        const p = decodeURIComponent(fileUrl.split('/object/public/chat-files/')[1]);
        if (p) await sb.storage.from('chat-files').remove([p]);
      } catch (e) { console.error('chat file delete', e); }
    }
    const { error } = await sb.from('chat_messages').delete().eq('id', id);
    if (error) throw error;
  }
  async function chatReactionsFor(messageIds) {
    if (!cloud || !messageIds.length) return [];
    const { data } = await sb.from('chat_reactions').select('message_id,user_id,emoji').in('message_id', messageIds.slice(0, 200));
    return data || [];
  }
  async function chatToggleReaction(messageId, emoji) {
    if (!state.user || !cloud) throw new Error('لازم تسجل دخول الأول');
    const { data: ex } = await sb.from('chat_reactions').select('emoji')
      .eq('message_id', messageId).eq('user_id', state.user.id).eq('emoji', emoji).maybeSingle();
    if (ex) {
      const { error } = await sb.from('chat_reactions').delete()
        .eq('message_id', messageId).eq('user_id', state.user.id).eq('emoji', emoji);
      if (error) throw error;
      return false;
    }
    const { error } = await sb.from('chat_reactions').insert({ message_id: messageId, user_id: state.user.id, emoji });
    if (error) throw error;
    return true;
  }

  async function chatReport(msg, reason, type) {
    if (!state.user || !cloud) throw new Error('لازم تسجل دخول الأول');
    const { error } = await sb.from('chat_reports').insert({
      reporter_id: state.user.id, message_id: msg.id, message_user_id: msg.user_id,
      message_body: msg.body || null, message_image_url: msg.image_url || null, reason: reason || '',
      type: type || 'other'
    });
    if (error) throw error;
  }
  async function chatReportsList() {
    if (!cloud) return [];
    try {
      const { data, error } = await sb.from('chat_reports').select('*').order('created_at', { ascending: false }).limit(200);
      if (error) throw error;
      return data || [];
    } catch (e) { return []; }
  }
  async function updateChatReport(id, status) {
    if (!cloud) return;
    await sb.from('chat_reports').update({ status: status }).eq('id', id);
  }
  async function updateStudent(id, patch) {
    const body = Object.assign({}, patch);
    const phone = Object.prototype.hasOwnProperty.call(body, 'phone') ? body.phone : undefined;
    delete body.phone;
    let r = null;
    if (Object.keys(body).length) r = await db.update('profiles', id, body);
    if (phone !== undefined && cloud) {
      const { error } = await sb.from('profile_private').upsert({ user_id: id, phone: phone || null, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
      if (error) throw error;
    }
    return r;
  }
  /* ---------- paused exam attempts ---------- */
  async function myAttempts() {
    if (!state.user || !cloud) return [];
    try {
      const { data, error } = await sb.from('exam_attempts').select('*').eq('status', 'paused').order('updated_at', { ascending: false });
      if (error) throw error;
      return data || [];
    } catch (e) { console.error('myAttempts', e); return []; }
  }
  async function saveAttempt(ex, rowId) {
    if (!state.user || !cloud) return null;
    const now = new Date().toISOString();
    const row = {
      user_id: state.user.id, exam_id: String(ex.id), title: ex.title, subject: ex.subject,
      minutes: ex.minutes, questions: ex.questions, answers: ex.answers, idx: ex.idx,
      left_seconds: Math.max(0, Math.round(ex.left)), practice: !!ex.practice, status: 'paused',
      paused_at: now, updated_at: now
    };
    if (rowId) {
      const { data, error } = await sb.from('exam_attempts').update(row).eq('id', rowId).select().single();
      if (error) { console.error('attempt update', error); return rowId; }
      return data && data.id;
    }
    const { data, error } = await sb.from('exam_attempts').insert(row).select().single();
    if (error) { console.error('attempt insert', error); return null; }
    return data && data.id;
  }
  async function deleteAttempt(rowId) {
    if (!cloud || !rowId) return;
    const { error } = await sb.from('exam_attempts').delete().eq('id', rowId);
    if (error) console.error('attempt delete', error);
  }
  async function examAttempts(examId) {
    try {
      const rows = await myResults();
      return rows.filter(r => String(r.exam_id) === String(examId)).length;
    } catch (e) { return 0; }
  }
  function hasPerm(p) {
    const pr = state.profile || {};
    if (pr.role === 'admin') return true;
    return !!(pr.permissions && pr.permissions[p]);
  }
  function isStaff() {
    const pr = state.profile || {};
    if (pr.role === 'admin') return true;
    const perms = pr.permissions || {};
    return Object.keys(perms).some(k => perms[k]);
  }

  /* ---------- Phase 5a: identity, devices, security ---------- */
  function setRemember(on) { try { localStorage.setItem('hs3:remember', on ? '1' : '0'); } catch (e) {} }
  function rememberedPref() { try { return localStorage.getItem('hs3:remember') !== '0'; } catch (e) { return true; } }

  const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;
  async function usernameCheck(username) {
    username = String(username || '').trim();
    if (!USERNAME_RE.test(username)) return 'format';
    if (!cloud) return 'ok';
    const low = username.toLowerCase();
    const [{ data: res }, { data: taken }] = await Promise.all([
      sb.from('reserved_usernames').select('username').eq('username', low).maybeSingle(),
      sb.from('profiles').select('id').ilike('username', low).maybeSingle()
    ]);
    if (res) return 'reserved';
    if (taken && (!state.user || String(taken.id) !== String(state.user.id))) return 'taken';
    return 'ok';
  }

  async function signUpFull(email, pass, info) {
    email = String(email).trim().toLowerCase();
    const chk = await usernameCheck(info.username);
    if (chk === 'format') throw new Error('اسم المستخدم: 3-20 حرف، حروف إنجليزية أو أرقام أو _ فقط');
    if (chk === 'reserved') throw new Error('اسم المستخدم ده محجوز');
    if (chk === 'taken') throw new Error('اسم المستخدم ده ماخوذ، جرّب غيره');
    if (!info.termsOk) throw new Error('لازم توافق على الشروط');
    if (cloud) {
      const { data, error } = await sb.auth.signUp({ email, password: pass, options: { data: { full_name: info.name } } });
      if (error) throw new Error(error.message);
      // حفظ البيانات الإضافية لأول دخول بعد تأكيد الإيميل
      try {
        localStorage.setItem(K + 'pending_profile', JSON.stringify({
          username: info.username.trim(), display_name: info.displayName || info.name,
          dob: info.dob || null, terms_accepted_at: new Date().toISOString()
        }));
      } catch (e) {}
      if (data.session) { state.user = data.user; await loadProfile(); await applyPendingProfile(); }
      else throw new Error('تم إنشاء الحساب. افتح إيميلك واكتب كود التأكيد أو اضغط الرابط، وبعدين سجّل الدخول.');
      return state.profile;
    }
    return signUp(email, pass, info.name);
  }

  async function applyPendingProfile() {
    if (!cloud || !state.user) return;
    let pend = null;
    try { pend = JSON.parse(localStorage.getItem(K + 'pending_profile') || 'null'); } catch (e) {}
    if (!pend) return;
    try {
      const chk = await usernameCheck(pend.username);
      const upd = {};
      if (chk === 'ok') upd.username = pend.username;
      if (pend.display_name) upd.display_name = pend.display_name;
      if (Object.keys(upd).length) await sb.from('profiles').update(upd).eq('id', state.user.id);
      const priv = {};
      if (pend.dob) priv.dob = pend.dob;
      if (pend.terms_accepted_at) priv.terms_accepted_at = pend.terms_accepted_at;
      if (Object.keys(priv).length) await sb.from('profile_private').update(priv).eq('user_id', state.user.id);
      await loadProfile(true);
    } catch (e) {}
    try { localStorage.removeItem(K + 'pending_profile'); } catch (e) {}
  }

  function deviceKey() {
    let k = null;
    try { k = localStorage.getItem(K + 'dk'); } catch (e) {}
    if (!k) { k = uid('dev'); try { localStorage.setItem(K + 'dk', k); } catch (e) {} }
    return k;
  }
  function parseUA() {
    const ua = navigator.userAgent || '';
    let browser = 'متصفح', os = 'جهاز';
    if (/Edg\//.test(ua)) browser = 'Edge'; else if (/Chrome\//.test(ua)) browser = 'Chrome';
    else if (/Firefox\//.test(ua)) browser = 'Firefox'; else if (/Safari\//.test(ua)) browser = 'Safari';
    if (/Windows/.test(ua)) os = 'Windows'; else if (/Android/.test(ua)) os = 'Android';
    else if (/iPhone|iPad/.test(ua)) os = 'iOS'; else if (/Mac OS/.test(ua)) os = 'macOS'; else if (/Linux/.test(ua)) os = 'Linux';
    return { browser, os, label: browser + ' · ' + os };
  }
  async function deviceRegister() {
    if (!cloud || !state.user) return null;
    const ua = parseUA();
    const key = deviceKey();
    const { data: existing } = await sb.from('devices').select('*').eq('user_id', state.user.id).eq('device_key', key).maybeSingle();
    if (existing && existing.revoked) {
      await secLog('revoked_device_used', { device: ua.label });
      await signOut();
      throw new Error('تم تسجيل خروج هذا الجهاز من حسابك');
    }
    const isNew = !existing;
    if (isNew) {
      await sb.from('devices').insert({ user_id: state.user.id, device_key: key, browser: ua.browser, os: ua.os, label: ua.label });
    } else if (Date.now() - new Date(existing.last_seen).getTime() > 10 * 60 * 1000) {
      await sb.from('devices').update({ last_seen: new Date().toISOString() }).eq('id', existing.id);
    }
    return { isNew, label: ua.label };
  }
  async function devicesList() {
    if (!cloud || !state.user) return [];
    const { data } = await sb.from('devices').select('*').eq('user_id', state.user.id).order('last_seen', { ascending: false });
    return (data || []).map(d => Object.assign(d, { current: d.device_key === deviceKey() }));
  }
  async function deviceRevoke(id) {
    if (!cloud || !state.user) throw new Error('لازم تسجل دخول');
    const { error } = await sb.from('devices').update({ revoked: true }).eq('id', id).eq('user_id', state.user.id);
    if (error) throw error;
    await secLog('device_revoked', { device_id: id });
  }
  async function deviceTrust(id, on) {
    if (!cloud || !state.user) throw new Error('لازم تسجل دخول');
    const { error } = await sb.from('devices').update({ trusted: !!on }).eq('id', id).eq('user_id', state.user.id);
    if (error) throw error;
  }
  async function signOutOthers() {
    if (cloud) await sb.auth.signOut({ scope: 'others' });
    if (state.user) await secLog('signout_others', {});
  }

  async function secLog(event, meta) {
    if (!cloud || !state.user) return;
    try { await sb.from('security_log').insert({ user_id: state.user.id, event, meta: meta || {} }); } catch (e) {}
  }
  async function secLogList(limit) {
    if (!cloud || !state.user) return [];
    const { data } = await sb.from('security_log').select('*').eq('user_id', state.user.id).order('created_at', { ascending: false }).limit(limit || 50);
    return data || [];
  }

  /* حد المحاولات الفاشلة: طبقة واجهة رادعة؛ الحماية الحقيقية من rate limits بتاعة Supabase نفسها */
  function lockRec(email) { try { return JSON.parse(localStorage.getItem(K + 'lock:' + email) || '{"n":0}'); } catch (e) { return { n: 0 }; } }
  function loginGuard(email) {
    const r = lockRec(email);
    if (r.until && Date.now() < r.until) {
      const mins = Math.ceil((r.until - Date.now()) / 60000);
      throw new Error('محاولات كتير غلط. الحساب متقفل مؤقتًا، جرّب بعد ' + mins + ' دقيقة');
    }
  }
  function loginFailed(email) {
    const r = lockRec(email); r.n = (r.n || 0) + 1;
    if (r.n >= 10) { r.until = Date.now() + 60 * 60000; r.n = 0; }
    else if (r.n >= 5) { r.until = Date.now() + 10 * 60000; r.n = 0; }
    try { localStorage.setItem(K + 'lock:' + email, JSON.stringify(r)); } catch (e) {}
    return r;
  }
  function loginReset(email) { try { localStorage.removeItem(K + 'lock:' + email); } catch (e) {} }

  async function sha256hex(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  async function recoveryGenerate() {
    if (!cloud || !state.user) throw new Error('لازم تسجل دخول');
    const codes = [];
    for (let i = 0; i < 8; i++) {
      const c = [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(16).padStart(2, '0')).join('');
      codes.push(c.slice(0, 4) + '-' + c.slice(4));
    }
    await sb.from('recovery_codes').delete().eq('user_id', state.user.id);
    for (const c of codes) await sb.from('recovery_codes').insert({ user_id: state.user.id, code_hash: await sha256hex(c) });
    await secLog('recovery_codes_generated', {});
    return codes;
  }

  async function profileUpdate(fields) {
    if (!cloud || !state.user) throw new Error('لازم تسجل دخول');
    const upd = {};
    if (fields.display_name !== undefined) upd.display_name = String(fields.display_name).slice(0, 60);
    if (fields.bio !== undefined) upd.bio = String(fields.bio).slice(0, 300);
    if (fields.cover_url !== undefined) upd.cover_url = fields.cover_url;
    if (fields.username !== undefined && fields.username !== (state.profile && state.profile.username)) {
      const last = state.profile && state.profile.username_changed_at;
      if (last && Date.now() - new Date(last).getTime() < 30 * 864e5) {
        const days = Math.ceil((30 * 864e5 - (Date.now() - new Date(last).getTime())) / 864e5);
        throw new Error('تقدر تغيّر اسم المستخدم بعد ' + days + ' يوم');
      }
      const chk = await usernameCheck(fields.username);
      if (chk === 'format') throw new Error('اسم المستخدم: 3-20 حرف، حروف إنجليزية أو أرقام أو _ فقط');
      if (chk === 'reserved') throw new Error('اسم المستخدم ده محجوز');
      if (chk === 'taken') throw new Error('اسم المستخدم ده ماخوذ');
      upd.username = String(fields.username).trim();
      upd.username_changed_at = new Date().toISOString();
    }
    if (!Object.keys(upd).length) return;
    const { error } = await sb.from('profiles').update(upd).eq('id', state.user.id);
    if (error) throw error;
    await secLog('profile_updated', { fields: Object.keys(upd) });
    await loadProfile(true);
  }
  async function privacyUpdate(fields) {
    const upd = {};
    ['show_activity', 'allow_messages', 'discoverable'].forEach(k => { if (fields[k] !== undefined) upd[k] = !!fields[k]; });
    if (!Object.keys(upd).length) return;
    const { error } = await sb.from('profiles').update(upd).eq('id', state.user.id);
    if (error) throw error;
    await secLog('privacy_updated', upd);
    await loadProfile(true);
  }
  async function profileByUsername(username) {
    if (!cloud) return null;
    const { data } = await sb.from('profiles').select('id,username,display_name,full_name,bio,avatar_url,cover_url,verified,role,created_at,discoverable').ilike('username', String(username).trim()).maybeSingle();
    return data;
  }

  async function passwordChange(newPass) {
    if (!cloud || !state.user) throw new Error('لازم تسجل دخول');
    const { error } = await sb.auth.updateUser({ password: newPass });
    if (error) throw new Error(error.message);
    await secLog('password_change', {});
    try { await sb.auth.signOut({ scope: 'others' }); } catch (e) {}
  }
  async function emailChange(newEmail) {
    if (!cloud || !state.user) throw new Error('لازم تسجل دخول');
    const { error } = await sb.auth.updateUser({ email: String(newEmail).trim().toLowerCase() });
    if (error) throw new Error(error.message);
    await secLog('email_change_requested', {});
  }
  async function passwordResetRequest(email) {
    if (!cloud) throw new Error('غير متاح في الوضع التجريبي');
    const { error } = await sb.auth.resetPasswordForEmail(String(email).trim().toLowerCase(), { redirectTo: location.origin + location.pathname });
    if (error) throw new Error(error.message);
  }
  async function passwordResetFinish(newPass) {
    if (!cloud) throw new Error('غير متاح');
    const { error } = await sb.auth.updateUser({ password: newPass });
    if (error) throw new Error(error.message);
  }

  async function blockUser(id) {
    if (!cloud || !state.user) throw new Error('لازم تسجل دخول');
    const { error } = await sb.from('user_blocks').insert({ blocker_id: state.user.id, blocked_id: id });
    if (error && !String(error.message).includes('duplicate')) throw error;
  }
  async function unblockUser(id) {
    if (!cloud || !state.user) return;
    await sb.from('user_blocks').delete().eq('blocker_id', state.user.id).eq('blocked_id', id);
  }
  async function myBlocks() {
    if (!cloud || !state.user) return [];
    const { data } = await sb.from('user_blocks').select('blocked_id,created_at').eq('blocker_id', state.user.id);
    return data || [];
  }

  async function mfaEnrollTOTP() {
    if (!cloud || !state.user) throw new Error('لازم تسجل دخول');
    const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp' });
    if (error) throw new Error(error.message);
    return { factorId: data.id, secret: data.totp.secret, uri: data.totp.uri };
  }
  async function mfaVerifyTOTP(factorId, code) {
    const ch = await sb.auth.mfa.challenge({ factorId });
    if (ch.error) throw new Error(ch.error.message);
    const v = await sb.auth.mfa.verify({ factorId, challengeId: ch.data.id, code });
    if (v.error) throw new Error(v.error.message);
    return true;
  }
  async function mfaUnenroll(factorId) {
    const { error } = await sb.auth.mfa.unenroll({ factorId });
    if (error) throw new Error(error.message);
  }
  async function mfaFactors() {
    if (!cloud) return [];
    const { data } = await sb.auth.mfa.listFactors();
    return (data && data.totp) || [];
  }

  /* live reports feed for the admin panel */
  function watchReports(cb) {
    if (!cloud || !sb) return function () {};
    try {
      var ch = sb.channel('adm-reports-' + Date.now())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_reports' }, function () { cb(); })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'question_reports' }, function () { cb(); })
        .subscribe();
      return function () { try { sb.removeChannel(ch); } catch (e) {} };
    } catch (e) { return function () {}; }
  }

  return {
    mode: cloud ? 'cloud' : 'demo', isCloud: cloud, sb,
    touch, deviceInfo, notificationsList, markNotificationsRead, sendNotification,
    logAdmin, auditList, reportQuestion, reportsList, updateReport, updateStudent, examAttempts, hasPerm, isStaff,
    chatList, chatSend, chatUploadImage, chatUploadFile, chatUpdate, chatDelete, chatReport, chatReportsList, updateChatReport, watchReports,
    chatChannels, chatCreateChannel, chatRenameChannel, chatDeleteChannel, chatLatestByChannel, chatMyReads, chatMarkRead,
    chatReactionsFor, chatToggleReaction,
    myAttempts, saveAttempt, deleteAttempt,
    init, hasStoredSession, hydrateFromStoredSession, signIn, signUp, signOut, signUpFull, setRemember, rememberedPref, usernameCheck, applyPendingProfile,
    deviceKey, deviceRegister, devicesList, deviceRevoke, deviceTrust, signOutOthers,
    secLog, secLogList, loginGuard, loginFailed, loginReset, recoveryGenerate,
    profileUpdate, privacyUpdate, profileByUsername, passwordChange, emailChange, passwordResetRequest, passwordResetFinish,
    blockUser, unblockUser, myBlocks, mfaEnrollTOTP, mfaVerifyTOTP, mfaUnenroll, mfaFactors,
    get user() { return state.user; }, get profile() { return state.profile; }, isAdmin,
    loadContent, content, subject, exam, question, questionsOf, chaptersOf, questionsOfChapter, questionsOfSubject,
    saveResult, submitExam, allIps, touchLogin, rpc, fn, tbl, myResults, allResults, leaderboard,
    recordAnswers, myMistakes, resolveMistake,
    myBookmarks, toggleBookmark,
    getPlan, addPlanItem, removePlanItem, togglePlanItem,
    updateProfile, refreshProfile, loadProfile, uploadAvatar, aiUsage, publicProfiles, myContacts, allContacts,
    addSubject, updateSubject, removeSubject, addChapter, removeChapter,
    addQuestion, updateQuestion, removeQuestion, addExam, updateExam, removeExam, allProfiles,
    uid, CFG
  };
})();
