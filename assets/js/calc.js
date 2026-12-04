/* ============================================================
   High School 3 — الآلة الحاسبة العلمية (Phase A)
   Safe tokenizer + recursive-descent parser. No eval, no Function().
   ============================================================ */
(function () {
  'use strict';

  /* ---------- tokenizer model ---------- */
  // tokens: {k:'n',v:'12.5'} {k:'op',v:'+'|'-'|'*'|'/'|'^'|'P'|'C'|'R'} R = x-th root
  //         {k:'fn',v:'sin'|...} {k:'lp'} {k:'rp'} {k:'comma'} {k:'neg'}
  //         {k:'post',v:'!'|'%'|'2'|'3'|'inv'}  (²,³,1/x)   {k:'const',v:'pi'|'e'|'ans'|'mem'}
  let T = [], ans = 0, mem = 0, mode = 'DEG', shift = false, hyp = false;
  let history = [];
  const vars = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
  let stoMode = false, fracMode = false, lastV = null;

  const isValEnd = (tk) => tk && (tk.k === 'n' || tk.k === 'rp' || tk.k === 'post' || tk.k === 'const');
  const isValStart = (tk) => tk && (tk.k === 'n' || tk.k === 'fn' || tk.k === 'lp' || tk.k === 'const');

  function push(tk) {
    const prev = T[T.length - 1];
    if (isValStart(tk) && isValEnd(prev)) T.push({ k: 'op', v: '*' });
    if (tk.k === 'op' && prev && prev.k === 'op' && (tk.v === '*' || tk.v === '/') && (prev.v === '*' || prev.v === '/')) return;
    T.push(tk);
  }
  function insNum(d) {
    const prev = T[T.length - 1];
    if (d === '.' && prev && prev.k === 'n' && prev.v.includes('.')) return;
    if (prev && prev.k === 'n') { if (prev.v.replace('-', '').replace('.', '').length >= 15) return; prev.v += d; }
    else push({ k: 'n', v: d === '.' ? '0.' : d });
  }
  function clearAns() {
    lastV = null;
    const a = document.querySelector('#calcAns');
    if (a) { a.textContent = '0'; a.classList.remove('calc-err'); a.style.fontSize = ''; }
  }
  function clearAll() { T = []; clearAns(); }
  function del() {
    const prev = T[T.length - 1];
    if (!prev) { clearAns(); return; }
    if (prev.k === 'n' && prev.v.length > 1) prev.v = prev.v.slice(0, -1);
    else T.pop();
  }
  function negate() {
    const prev = T[T.length - 1];
    if (prev && prev.k === 'n') prev.v = prev.v.startsWith('-') ? prev.v.slice(1) : '-' + prev.v;
    else push({ k: 'neg' });
  }

  /* ---------- display ---------- */
  const FN_LABEL = { floor: 'Floor', ceil: 'Ceil', gcd: 'GCD', lcm: 'LCM', sin: 'sin', cos: 'cos', tan: 'tan', asin: 'sin⁻¹', acos: 'cos⁻¹', atan: 'tan⁻¹', sinh: 'sinh', cosh: 'cosh', tanh: 'tanh', asinh: 'sinh⁻¹', acosh: 'cosh⁻¹', atanh: 'tanh⁻¹', ln: 'ln', log: 'log', log2: 'log₂', logab: 'log', sqrt: '√', cbrt: '∛', exp: 'e^', pow10: '10^', abs: 'Abs' };
  function disp() {
    return T.map(t => {
      if (t.k === 'n') return t.v;
      if (t.k === 'op') return { '+': '+', '-': '−', '*': '×', '/': '÷', '^': '^', 'P': ' P ', 'C': ' C ', 'R': ' x√', 'M': ' mod ' }[t.v];
      if (t.k === 'fn') return FN_LABEL[t.v] + '(';
      if (t.k === 'lp') return '(';
      if (t.k === 'rp') return ')';
      if (t.k === 'comma') return ',';
      if (t.k === 'neg') return '(-)';
      if (t.k === 'post') return { '!': '!', '%': '%', '2': '²', '3': '³', 'inv': '⁻¹' }[t.v];
      if (t.k === 'const') return { pi: 'π', e: 'e', ans: 'Ans', mem: 'M', A: 'A', B: 'B', C: 'C', D: 'D', E: 'E', F: 'F' }[t.v];
      return '';
    }).join('');
  }

  /* ---------- math helpers ---------- */
  const toRad = (x) => mode === 'DEG' ? x * Math.PI / 180 : mode === 'GRAD' ? x * Math.PI / 200 : x;
  const fromRad = (x) => mode === 'DEG' ? x * 180 / Math.PI : mode === 'GRAD' ? x * 200 / Math.PI : x;
  function fact(x) {
    if (x < 0 && Number.isInteger(x)) throw new Error('Math Error');
    if (Number.isInteger(x) && x <= 170) { let r = 1; for (let i = 2; i <= x; i++) r *= i; return r; }
    return gamma(x + 1);
  }
  function gamma(z) { // Lanczos
    const g = 7, C = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
    z -= 1; let x = C[0];
    for (let i = 1; i < g + 2; i++) x += C[i] / (z + i);
    const t = z + g + 0.5;
    return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
  }
  function nPr(n, r) { chkInt(n, r); if (r < 0 || n < 0 || r > n) throw new Error('Math Error'); return fact(n) / fact(n - r); }
  function nCr(n, r) { chkInt(n, r); if (r < 0 || n < 0 || r > n) throw new Error('Math Error'); return fact(n) / (fact(r) * fact(n - r)); }
  function chkInt(n, r) { if (!Number.isInteger(n) || !Number.isInteger(r)) throw new Error('Math Error'); }

  /* ---------- parser ---------- */
  let pos = 0;
  const peek = () => T[pos];
  const next = () => T[pos++];

  function parseExpr() { let v = parseAdd(); return v; }
  function parseAdd() {
    let v = parseMul();
    while (peek() && peek().k === 'op' && (peek().v === '+' || peek().v === '-')) { const o = next().v; const r = parseMul(); v = o === '+' ? v + r : v - r; }
    return v;
  }
  function parseMul() {
    let v = parsePow();
    while (peek() && peek().k === 'op' && ['*', '/', 'P', 'C', 'R', 'M'].includes(peek().v)) {
      const o = next().v; const r = parsePow();
      if (o === '*') v = v * r;
      else if (o === '/') { if (r === 0) throw new Error('Math Error'); v = v / r; }
      else if (o === 'M') { if (r === 0) throw new Error('Math Error'); v = ((v % r) + r) % r; }
      else if (o === 'P') v = nPr(v, r);
      else if (o === 'C') v = nCr(v, r);
      else if (o === 'R') { if (v === 0) throw new Error('Math Error'); v = Math.sign(r) * Math.pow(Math.abs(r), 1 / v); if (r < 0 && Number.isInteger(v) && v % 2 !== 0) v = -Math.pow(-r, 1 / v); }
    }
    return v;
  }
  function parsePow() {
    const b = parseUnary();
    if (peek() && peek().k === 'op' && peek().v === '^') { next(); const e = parsePow(); return Math.pow(b, e); }
    return b;
  }
  function parseUnary() {
    if (peek() && peek().k === 'neg') { next(); return -parseUnary(); }
    if (peek() && peek().k === 'op' && peek().v === '-') { next(); return -parseUnary(); }
    return parsePost();
  }
  function parsePost() {
    let v = parsePrim();
    while (peek() && peek().k === 'post') {
      const p = next().v;
      if (p === '!') v = fact(v);
      else if (p === '%') v = v / 100;
      else if (p === '2') v = v * v;
      else if (p === '3') v = v * v * v;
      else if (p === 'inv') { if (v === 0) throw new Error('Math Error'); v = 1 / v; }
    }
    return v;
  }
  function parsePrim() {
    const t = next();
    if (!t) throw new Error('Syntax Error');
    if (t.k === 'n') { const v = parseFloat(t.v); if (isNaN(v)) throw new Error('Syntax Error'); return v; }
    if (t.k === 'const') return ('ABCDEF'.indexOf(t.v) >= 0 && t.v.length === 1) ? vars[t.v] : { pi: Math.PI, e: Math.E, ans, mem }[t.v];
    if (t.k === 'lp') { const v = parseAdd(); if (peek() && peek().k === 'rp') next(); else throw new Error('Syntax Error'); return v; }
    if (t.k === 'fn') {
      const f = t.v;
      if (f === 'logab') {
        if (!peek() || peek().k !== 'lp') throw new Error('Syntax Error');
        next(); const bse = parseAdd();
        if (!peek() || peek().k !== 'comma') throw new Error('Syntax Error');
        next(); const arg = parseAdd();
        if (peek() && peek().k === 'rp') next(); else throw new Error('Syntax Error');
        if (bse <= 0 || bse === 1 || arg <= 0) throw new Error('Math Error');
        return Math.log(arg) / Math.log(bse);
      }
      if (f === 'gcd' || f === 'lcm') {
        if (!peek() || peek().k !== 'lp') throw new Error('Syntax Error');
        next(); const x = parseAdd();
        if (!peek() || peek().k !== 'comma') throw new Error('Syntax Error');
        next(); const y = parseAdd();
        if (peek() && peek().k === 'rp') next(); else throw new Error('Syntax Error');
        if (!Number.isInteger(x) || !Number.isInteger(y)) throw new Error('Math Error');
        let p = Math.abs(x), q = Math.abs(y); while (q) { const t2 = q; q = p % q; p = t2; }
        return f === 'gcd' ? p : (p === 0 ? 0 : Math.abs(x * y) / p);
      }
      let a;
      if (peek() && peek().k === 'lp') { next(); a = parseAdd(); if (peek() && peek().k === 'rp') next(); else throw new Error('Syntax Error'); }
      else a = parseUnary();
      switch (f) {
        case 'sin': return Math.sin(toRad(a));
        case 'cos': return Math.cos(toRad(a));
        case 'tan': { const c = Math.cos(toRad(a)); if (Math.abs(c) < 1e-15) throw new Error('Math Error'); return Math.tan(toRad(a)); }
        case 'asin': if (Math.abs(a) > 1) throw new Error('Math Error'); return fromRad(Math.asin(a));
        case 'acos': if (Math.abs(a) > 1) throw new Error('Math Error'); return fromRad(Math.acos(a));
        case 'atan': return fromRad(Math.atan(a));
        case 'sinh': return Math.sinh(a);
        case 'cosh': return Math.cosh(a);
        case 'tanh': return Math.tanh(a);
        case 'asinh': return Math.asinh(a);
        case 'acosh': if (a < 1) throw new Error('Math Error'); return Math.acosh(a);
        case 'atanh': if (Math.abs(a) >= 1) throw new Error('Math Error'); return Math.atanh(a);
        case 'ln': if (a <= 0) throw new Error('Math Error'); return Math.log(a);
        case 'log': if (a <= 0) throw new Error('Math Error'); return Math.log10(a);
        case 'log2': if (a <= 0) throw new Error('Math Error'); return Math.log2(a);
        case 'sqrt': if (a < 0) throw new Error('Math Error'); return Math.sqrt(a);
        case 'cbrt': return Math.cbrt(a);
        case 'exp': return Math.exp(a);
        case 'pow10': return Math.pow(10, a);
        case 'abs': return Math.abs(a);
        case 'floor': return Math.floor(a);
        case 'ceil': return Math.ceil(a);
      }
    }
    throw new Error('Syntax Error');
  }

  function fmt(v) {
    if (typeof v !== 'number' || isNaN(v)) throw new Error('Math Error');
    if (!isFinite(v)) throw new Error('Math Error');
    if (v === 0) return '0';
    const a = Math.abs(v);
    if (a >= 1e12 || a < 1e-9) {
      let s = v.toExponential(8).replace(/\.?0+e/, 'e');
      return s.replace('e+', '×10^').replace('e-', '×10^-').replace('e', '×10^');
    }
    let s = String(parseFloat(v.toPrecision(12)));
    if (s.includes('e')) return v.toFixed(10).replace(/\.?0+$/, '');
    return s;
  }

  function evaluate() {
    if (!T.length) return;
    let open = 0;
    T.forEach(t => { if (t.k === 'lp') open++; else if (t.k === 'rp') open--; });
    while (open-- > 0) T.push({ k: 'rp' });   // Casio-style: أقفال الأقواس المفتوحة عند =
    pos = 0;
    const v = parseExpr();
    if (pos < T.length) throw new Error('Syntax Error');
    return v;
  }

  /* ---------- buttons ---------- */
  // act: function performing insertion/action
  const insFn = (f) => () => { push({ k: 'fn', v: f }); push({ k: 'lp' }); };
  const insOp = (o) => () => push({ k: 'op', v: o });
  const insPost = (p) => () => { if (!isValEnd(T[T.length - 1])) return; T.push({ k: 'post', v: p }); };
  const insConst = (c) => () => push({ k: 'const', v: c });

  const insVar = (n) => () => { if (stoMode) { vars[n] = ans; stoMode = false; flash(); } else push({ k: 'const', v: n }); };
  const two = (f) => () => { push({ k: 'fn', v: f }); push({ k: 'lp' }); };
  const ROWS = () => ({
    sci: [
      [
        { b: 'SHIFT', cls: 'calc-shift' + (shift ? ' on' : ''), act: () => { shift = !shift; } },
        { b: hyp ? 'HYP' : 'hyp', cls: 'calc-fn calc-tog' + (hyp ? ' on' : ''), act: () => { hyp = !hyp; } },
        { b: mode, cls: 'calc-fn calc-tog', act: () => { mode = mode === 'DEG' ? 'RAD' : mode === 'GRAD' ? 'DEG' : 'GRAD'; } },
        { b: 'M+', cls: 'calc-fn', act: () => { mem += ans; flash(); } },
        { b: 'M−', cls: 'calc-fn', act: () => { mem -= ans; flash(); } },
        { b: 'MR', cls: 'calc-fn', act: () => insConst('mem')() },
      ],
      [
        { b: 'x²', s: 'x³', cls: 'calc-fn', act: () => insPost('2')(), sact: () => insPost('3')() },
        { b: 'xʸ', s: 'x√y', cls: 'calc-fn', act: () => insOp('^')(), sact: () => insOp('R')() },
        { b: '√', s: '∛', cls: 'calc-fn', act: insFn('sqrt'), sact: insFn('cbrt') },
        { b: '1/x', cls: 'calc-fn', act: () => insPost('inv')() },
        { b: 'logₐ', cls: 'calc-fn', act: () => { push({ k: 'fn', v: 'logab' }); push({ k: 'lp' }); } },
        { b: 'ln', s: 'eˣ', cls: 'calc-fn', act: insFn('ln'), sact: insFn('exp') },
      ],
      [
        { b: hyp ? 'sinh' : 'sin', s: hyp ? 'sinh⁻¹' : 'sin⁻¹', cls: 'calc-fn', act: insFn(hyp ? 'sinh' : 'sin'), sact: insFn(hyp ? 'asinh' : 'asin') },
        { b: hyp ? 'cosh' : 'cos', s: hyp ? 'cosh⁻¹' : 'cos⁻¹', cls: 'calc-fn', act: insFn(hyp ? 'cosh' : 'cos'), sact: insFn(hyp ? 'acosh' : 'acos') },
        { b: hyp ? 'tanh' : 'tan', s: hyp ? 'tanh⁻¹' : 'tan⁻¹', cls: 'calc-fn', act: insFn(hyp ? 'tanh' : 'tan'), sact: insFn(hyp ? 'atanh' : 'atan') },
        { b: 'log', s: '10ˣ', cls: 'calc-fn', act: insFn('log'), sact: insFn('pow10') },
        { b: 'nCr', s: 'nPr', cls: 'calc-fn', act: () => insOp('C')(), sact: () => insOp('P')() },
        { b: 'x!', cls: 'calc-fn', act: () => insPost('!')() },
      ],
      [
        { b: 'π', s: 'e', cls: 'calc-fn', act: insConst('pi'), sact: insConst('e') },
        { b: 'EXP', cls: 'calc-fn', act: () => { insOp('*')(); push({ k: 'n', v: '10' }); insOp('^')(); } },
        { b: '%', cls: 'calc-fn', act: () => insPost('%')() },
        { b: '(', cls: 'calc-fn', act: () => push({ k: 'lp' }) },
        { b: ')', cls: 'calc-fn', act: () => { if (T.some(t => t.k === 'lp')) push({ k: 'rp' }); } },
        { b: 'Abs', cls: 'calc-fn', act: insFn('abs') },
      ],
      [
        { b: 'STO', cls: 'calc-fn calc-tog' + (stoMode ? ' on' : ''), act: () => { stoMode = !stoMode; } },
        { b: 'S⇔D', cls: 'calc-fn calc-tog' + (fracMode ? ' on' : ''), act: () => { fracMode = !fracMode; showAns(); } },
        { b: '⌊x⌋', s: '⌈x⌉', cls: 'calc-fn', act: insFn('floor'), sact: insFn('ceil') },
        { b: 'mod', cls: 'calc-fn', act: () => insOp('M')() },
        { b: 'gcd', s: 'lcm', cls: 'calc-fn', act: two('gcd'), sact: two('lcm') },
        { b: 'Ran#', cls: 'calc-fn', act: () => { push({ k: 'n', v: String(Math.floor(Math.random() * 1000) / 1000) }); } },
      ],
      ['A', 'B', 'C', 'D', 'E', 'F'].map(n => ({ b: n, cls: 'calc-fn calc-var', act: insVar(n) })),
    ],
    main: [
      [
        { b: '7', act: () => insNum('7') }, { b: '8', act: () => insNum('8') }, { b: '9', act: () => insNum('9') },
        { b: 'DEL', cls: 'calc-danger', act: del }, { b: 'AC', cls: 'calc-danger', act: clearAll },
      ],
      [
        { b: '4', act: () => insNum('4') }, { b: '5', act: () => insNum('5') }, { b: '6', act: () => insNum('6') },
        { b: '×', cls: 'calc-op', act: () => insOp('*')() }, { b: '÷', cls: 'calc-op', act: () => insOp('/')() },
      ],
      [
        { b: '1', act: () => insNum('1') }, { b: '2', act: () => insNum('2') }, { b: '3', act: () => insNum('3') },
        { b: '+', cls: 'calc-op', act: () => insOp('+')() }, { b: '−', cls: 'calc-op', act: () => insOp('-')() },
      ],
      [
        { b: '0', act: () => insNum('0') }, { b: '.', act: () => insNum('.') }, { b: ',', cls: 'calc-aux', act: () => push({ k: 'comma' }) },
        { b: '±', cls: 'calc-aux', act: negate }, { b: 'Ans', cls: 'calc-aux', act: insConst('ans') },
      ],
      [{ b: '=', cls: 'calc-eq', colspan: 5, act: equals }],
    ],
  });

  function toFrac(v) {
    if (!isFinite(v) || Number.isInteger(v)) return null;
    const sg = v < 0 ? '-' : '', x = Math.abs(v);
    let h1 = 1, h0 = 0, k1 = 0, k0 = 1, b = x;
    for (let i = 0; i < 25; i++) {
      const a = Math.floor(b);
      [h1, h0] = [a * h1 + h0, h1]; [k1, k0] = [a * k1 + k0, k1];
      if (Math.abs(x - h1 / k1) < 1e-11 * Math.max(1, x) || k1 > 1e6) break;
      b = 1 / (b - a);
    }
    if (k1 > 1e6 || Math.abs(x - h1 / k1) > 1e-9 * Math.max(1, x)) return null;
    return sg + h1 + '/' + k1;
  }
  function showAns() {
    const a = $('#calcAns'); if (!a || lastV == null) return;
    a.classList.remove('calc-err');
    a.textContent = (fracMode && toFrac(lastV)) || fmt(lastV); fit(a);
  }

  function equals() {
    const exprTxt = disp();
    if (!exprTxt) return;
    try {
      const v = evaluate();
      ans = v; lastV = v;
      const out = (fracMode && toFrac(v)) || fmt(v);
      history.unshift({ e: exprTxt, r: out, v });
      if (history.length > 20) history.pop();
      paintAns(out, false);
      paintHist();
    } catch (err) {
      paintAns(err.message === 'Math Error' ? 'Math Error' : 'Syntax Error', true);
    }
  }
  function flash() { /* M+ / M- acknowledgment */ paintTop(); }

  /* ---------- UI ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  let mounted = false, keyHandler = null;

  function paintTop() {
    const m = $('#calcModeTag'); if (m) m.textContent = mode;
    const sh = $('#calcShiftTag'); if (sh) sh.textContent = shift ? 'SHIFT' : '';
    const hy = $('#calcHypTag'); if (hy) hy.textContent = hyp ? 'HYP' : '';
    const mm = $('#calcMemTag'); if (mm) mm.textContent = mem !== 0 ? 'M' : '';
  }
  function fit(a) { a.style.fontSize = ''; const w = a.clientWidth; let fs = parseFloat(getComputedStyle(a).fontSize); while (a.scrollWidth > w && fs > 12) { fs -= 2; a.style.fontSize = fs + 'px'; } }
  function paintExpr() { const e = $('#calcExpr'); if (e) { e.textContent = disp(); e.scrollLeft = e.scrollWidth; } }
  function paintAns(t, isErr) {
    const a = $('#calcAns'); if (!a) return;
    a.textContent = t; a.classList.toggle('calc-err', !!isErr); fit(a);
    if (!isErr) T = [];
  }
  function paintHist() {
    const h = $('#calcHist'); if (!h) return;
    h.innerHTML = history.map((x, i) => `<button class="calc-hrow" data-h="${i}"><span class="calc-he">${x.e}</span><span class="calc-hr">${x.r}</span></button>`).join('');
    h.querySelectorAll('[data-h]').forEach(b => b.addEventListener('click', () => {
      const r = history[Number(b.dataset.h)];
      if (r) { ans = r.v; push({ k: 'const', v: 'ans' }); paintExpr(); }
    }));
  }
  function paintPad() {
    const pad = $('#calcPad'); if (!pad) return;
    pad.innerHTML = '<div class="calc-sci"></div><div class="calc-main"></div>';
    const R = ROWS();
    const build = (rows, host) => rows.forEach(row => row.forEach(def => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'calc-key ' + (def.cls || '');
      if (def.colspan) b.style.gridColumn = 'span ' + def.colspan;
      const useShift = shift && def.s;
      b.innerHTML = escH(useShift ? def.s : def.b) + (def.s ? `<small class="calc-alt">${escH(useShift ? def.b : def.s)}</small>` : '');
      b.addEventListener('click', () => {
        (useShift ? def.sact || def.act : def.act)();
        if (def.b === 'SHIFT') { /* keep toggling */ } else if (shift && useShift) shift = false;
        paintTop(); paintExpr(); paintPad();
      });
      host.appendChild(b);
    }));
    build(R.sci, pad.firstChild); build(R.main, pad.lastChild);
  }
  const escH = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function onKey(e) {
    if (!document.getElementById('calcPad')) return;
    if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    const k = e.key;
    let used = true;
    if (/^[0-9]$/.test(k)) insNum(k);
    else if (k === '.') insNum('.');
    else if (k === '+') insOp('+')();
    else if (k === '-') insOp('-')();
    else if (k === '*') insOp('*')();
    else if (k === '/') { e.preventDefault(); insOp('/')(); }
    else if (k === '^') insOp('^')();
    else if (k === '(') push({ k: 'lp' });
    else if (k === ')') { if (T.some(t => t.k === 'lp')) push({ k: 'rp' }); }
    else if (k === '!') insPost('!')();
    else if (k === '%') insPost('%')();
    else if (k === 'Enter' || k === '=') equals();
    else if (k === 'Backspace') del();
    else if (k === 'Escape' || k === 'Delete') clearAll();
    else if (k === 'p') insConst('pi')();
    else if (k === 'e') insConst('e')();
    else if (k === 's') insFn(shift ? (hyp ? 'asinh' : 'asin') : (hyp ? 'sinh' : 'sin'))();
    else if (k === 'c') insFn(shift ? (hyp ? 'acosh' : 'acos') : (hyp ? 'cosh' : 'cos'))();
    else if (k === 't') insFn(shift ? (hyp ? 'atanh' : 'atan') : (hyp ? 'tanh' : 'tan'))();
    else if (k === 'l') insFn('log')();
    else if (k === 'n') insFn('ln')();
    else if (k === 'q') insFn('sqrt')();
    else if (k === 'a') insConst('ans')();
    else used = false;
    if (used) { paintTop(); paintExpr(); paintPad(); }
  }

  window.HS3Calc = {
    mount() {
      if (mounted) { paintTop(); paintExpr(); paintPad(); paintHist(); return; }
      mounted = true;
      keyHandler = onKey;
      document.addEventListener('keydown', keyHandler);
      paintTop(); paintExpr(); paintPad(); paintHist();
    },
    unmount() {
      if (keyHandler) document.removeEventListener('keydown', keyHandler);
      keyHandler = null; mounted = false;
    },
    _debug: { tokens: () => T, evaluate, fmt, setTokens: (t) => { T = t; } }
  };
})();
