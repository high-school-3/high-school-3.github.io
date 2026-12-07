/* Runs the inline on* attributes the app renders, without eval, so the page can
   ship a Content-Security-Policy with no 'unsafe-inline' for scripts.
   Only a fixed set of app functions and a few DOM calls can be reached. */
(function () {
  'use strict';
  var EV = ['click', 'dblclick', 'input', 'change', 'submit', 'keydown', 'keyup', 'keypress', 'focus', 'blur', 'error', 'load', 'ended', 'play', 'pause', 'timeupdate', 'loadedmetadata', 'contextmenu', 'paste', 'drop', 'dragover', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'touchmove', 'touchcancel', 'mousedown', 'mouseup', 'mouseover', 'mouseout', 'mouseenter', 'mouseleave', 'scroll', 'toggle', 'wheel', 'dragstart', 'dragenter', 'dragleave', 'select', 'invalid', 'reset'];
  var BAD = { constructor: 1, __proto__: 1, prototype: 1, __defineGetter__: 1, __defineSetter__: 1, __lookupGetter__: 1, __lookupSetter__: 1 };
  var CALLS = [/^(App|A|HS3[A-Za-z0-9]*)\.[A-Za-z0-9_$]+$/, /^window\.(App|A|HS3[A-Za-z0-9]*)\.[A-Za-z0-9_$]+$/, /^window\.(__ensureContent|__hs3NoSw)$/, /^document\.getElementById$/, /^this\.closest$/,
    /^this\.closest\(\)\.remove$/, /^document\.getElementById\(\)\.click$/, /^navigator\.clipboard\.writeText$/, /^location\.(reload|replace)$/,
    /^event\.(stopPropagation|preventDefault)$/, /^this\.(click|select|blur|focus)$/, /^setTimeout$/];
  var GLOBALS = { window: 1, document: 1, location: 1, navigator: 1, setTimeout: 1 };

  function tok(s) {
    var out = [], i = 0, n = s.length, c, m;
    while (i < n) {
      c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === '"' || c === "'") {
        var q = c, v = ''; i++;
        while (i < n && s[i] !== q) {
          if (s[i] === '\\') {
            i++; var e = s[i];
            if (e === 'n') v += '\n'; else if (e === 't') v += '\t'; else if (e === 'r') v += '\r';
            else if (e === 'u') { v += String.fromCharCode(parseInt(s.substr(i + 1, 4), 16)); i += 4; }
            else if (e === 'x') { v += String.fromCharCode(parseInt(s.substr(i + 1, 2), 16)); i += 2; }
            else v += e;
            i++;
          } else v += s[i++];
        }
        if (i >= n) throw new Error('unterminated string');
        i++; out.push({ t: 's', v: v }); continue;
      }
      m = /^\d+\.?\d*/.exec(s.slice(i));
      if (m) { out.push({ t: 'n', v: parseFloat(m[0]) }); i += m[0].length; continue; }
      m = /^[A-Za-z_$][A-Za-z0-9_$]*/.exec(s.slice(i));
      if (m) { out.push({ t: 'i', v: m[0] }); i += m[0].length; continue; }
      m = /^(===|!==|==|!=|&&|\|\||=>|<=|>=|[()\[\].,;?:!=<>+\-*\/])/.exec(s.slice(i));
      if (m) { out.push({ t: 'p', v: m[0] }); i += m[0].length; continue; }
      throw new Error('bad char ' + c);
    }
    return out;
  }

  function parse(src) {
    var T = tok(src), p = 0;
    function pk() { return T[p]; }
    function isP(v) { return T[p] && T[p].t === 'p' && T[p].v === v; }
    function eat(v) { if (!isP(v)) throw new Error('expected ' + v); p++; }
    function stmts() {
      var list = [];
      while (p < T.length) {
        if (isP(';')) { p++; continue; }
        list.push(stmt());
      }
      return function (env) {
        var r;
        for (var i = 0; i < list.length; i++) { r = list[i](env); if (env.ret) return r; }
        return r;
      };
    }
    function stmt() {
      var t = pk();
      if (t && t.t === 'i' && t.v === 'if') {
        p++; eat('('); var c = expr(); eat(')'); var b = stmt(); var el = null;
        if (pk() && pk().t === 'i' && pk().v === 'else') { p++; el = stmt(); }
        return function (env) { if (c(env)) return b(env); else if (el) return el(env); };
      }
      if (t && t.t === 'i' && t.v === 'return') {
        p++; var e = (isP(';') || p >= T.length) ? function () { return undefined; } : expr();
        return function (env) { var v = e(env); env.ret = true; env.retv = v; return v; };
      }
      return expr();
    }
    function expr() { return assign(); }
    function assign() {
      var s0 = p, l = cond();
      if (isP('=')) {
        var node = lastMember; p++; var r = assign();
        if (!node || !node.prop || (node.prop !== 'textContent' && node.prop !== 'innerHTML' && node.prop !== 'value')) throw new Error('assign not allowed');
        return function (env) { var o = node.obj(env); var v = r(env); if (typeof v !== 'string') throw new Error('assign needs string'); o[node.prop] = v; return v; };
      }
      return l;
    }
    function cond() {
      var c = or();
      if (isP('?')) { p++; var a = assign(); eat(':'); var b = assign(); return function (env) { return c(env) ? a(env) : b(env); }; }
      return c;
    }
    function or() { var l = and(); while (isP('||')) { p++; var r = and(), a = l; l = (function (a, r) { return function (env) { return a(env) || r(env); }; })(a, r); } return l; }
    function and() { var l = eq(); while (isP('&&')) { p++; var r = eq(), a = l; l = (function (a, r) { return function (env) { return a(env) && r(env); }; })(a, r); } return l; }
    function eq() {
      var l = unary();
      while (pk() && pk().t === 'p' && /^(===|!==|==|!=|<|>|<=|>=)$/.test(pk().v)) {
        var op = pk().v; p++; var r = unary(), a = l;
        l = (function (a, r, op) { return function (env) { var x = a(env), y = r(env); switch (op) { case '===': return x === y; case '!==': return x !== y; case '==': return x == y; case '!=': return x != y; case '<': return x < y; case '>': return x > y; case '<=': return x <= y; default: return x >= y; } }; })(a, r, op);
      }
      return l;
    }
    function unary() {
      if (isP('!')) { p++; var u = unary(); return function (env) { return !u(env); }; }
      if (isP('-')) { p++; var m = unary(); return function (env) { return -m(env); }; }
      return post();
    }
    var lastMember = null;
    function post() {
      var t = pk(); if (!t) throw new Error('eof');
      var node, path = null, objFn = null;
      if (t.t === 's' || t.t === 'n') { p++; var lit = t.v; node = function () { return lit; }; }
      else if (t.t === 'p' && t.v === '(') {
        // arrow function with no params: () => expr
        if (T[p + 1] && T[p + 1].t === 'p' && T[p + 1].v === ')' && T[p + 2] && T[p + 2].v === '=>') {
          p += 3; var body = assign();
          return function (env) { return function () { return body(env); }; };
        }
        p++; node = expr(); eat(')');
      }
      else if (t.t === 'i') {
        p++; var id = t.v;
        if (id === 'true') node = function () { return true; };
        else if (id === 'false') node = function () { return false; };
        else if (id === 'null') node = function () { return null; };
        else if (id === 'undefined') node = function () { return undefined; };
        else if (id === 'this') { path = 'this'; node = function (env) { return env.el; }; }
        else if (id === 'event') { path = 'event'; node = function (env) { return env.ev; }; }
        else if (GLOBALS[id] || /^(App|A|HS3[A-Za-z0-9]*)$/.test(id)) {
          path = id; node = function () { return window[id]; };
        } else throw new Error('identifier not allowed: ' + id);
      } else throw new Error('unexpected token');
      lastMember = null;
      while (true) {
        if (isP('.')) {
          p++; var nm = pk(); if (!nm || nm.t !== 'i' || BAD[nm.v]) throw new Error('bad member');
          p++; var prev = node, pname = nm.v;
          path = path === null ? null : path + '.' + pname;
          node = (function (prev, pname) { var f = function (env) { var o = prev(env); if (o == null) throw new Error('null'); f.thisv = o; return o[pname]; }; f.parent = prev; f.pname = pname; return f; })(prev, pname);
          lastMember = { obj: prev, prop: pname };
        } else if (isP('(')) {
          p++; var args = [];
          if (!isP(')')) { args.push(assign()); while (isP(',')) { p++; args.push(assign()); } }
          eat(')');
          var okp = path;
          if (okp === null || !CALLS.some(function (re) { return re.test(okp); })) throw new Error('call not allowed: ' + okp);
          var callee = node;
          node = (function (callee, args) {
            return function (env) {
              var self = callee.parent ? callee.parent(env) : window;
              var fn = callee.parent ? self[callee.pname] : callee(env);
              if (typeof fn !== 'function') throw new Error('not a function');
              var av = args.map(function (a) { return a(env); });
              return fn.apply(self, av);
            };
          })(callee, args);
          path = path + '()';
          lastMember = null;
        } else if (isP('[')) { throw new Error('computed member not allowed'); }
        else break;
      }
      return node;
    }
    var prog = stmts();
    return prog;
  }

  var cache = {};
  function compile(src) {
    if (Object.prototype.hasOwnProperty.call(cache, src)) return cache[src];
    var f = null;
    try { f = parse(src); } catch (e) { f = null; try { console.warn('hs3 handler blocked:', e.message); } catch (x) {} }
    cache[src] = f; return f;
  }

  var wired = new WeakMap();
  function wire(el, type) {
    var m = wired.get(el); if (!m) { m = {}; wired.set(el, m); }
    if (m[type]) return; m[type] = 1;
    el.addEventListener(type, function (ev) {
      var src = el.getAttribute('on' + type); if (!src) return;
      var f = compile(src); if (!f) return;
      var env = { el: el, ev: ev, ret: false };
      try { f(env); } catch (e) { try { console.error(e); } catch (x) {} }
      if (env.ret && env.retv === false) ev.preventDefault();
    });
  }
  function scan(root) {
    if (!root || root.nodeType !== 1) return;
    var list = [root]; var all = root.querySelectorAll ? root.querySelectorAll('*') : [];
    for (var i = 0; i < all.length; i++) list.push(all[i]);
    for (var j = 0; j < list.length; j++) {
      var el = list[j], at = el.attributes;
      if (!at) continue;
      for (var k = 0; k < at.length; k++) {
        var n = at[k].name;
        if (n.length > 2 && n.charCodeAt(0) === 111 && n.charCodeAt(1) === 110) {
          var t = n.slice(2); if (EV.indexOf(t) >= 0) wire(el, t);
        }
      }
    }
  }
  var mo = new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.type === 'attributes') { var t = r.attributeName.slice(2); if (EV.indexOf(t) >= 0 && r.target.getAttribute(r.attributeName)) wire(r.target, t); }
      else for (var j = 0; j < r.addedNodes.length; j++) scan(r.addedNodes[j]);
    }
  });
  mo.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: EV.map(function (e) { return 'on' + e; }) });
  scan(document.documentElement);
  window.__hs3NoSw = function () { location.replace(location.pathname + '?nosw=1&r=' + Date.now()); };
  window.__hs3Handlers = { compile: compile, scan: scan };
})();
