/* ==========================================================================
   جست‌وجو در متن کامل کتاب
   - هر واژه، نام یا بخشی از یک آیه و حدیث؛ اعراب، «ی/ي»، «ک/ك»، همزه و نیم‌فاصله اثری ندارند
   - نتیجه‌ها به تفکیک شخص و شاخه می‌آیند؛ با انتخاب هر کدام همان شاخه باز می‌شود و واژه نشان می‌خورد
   فایل مستقل است: دکمه‌ها و ورق جست‌وجو را خودش می‌سازد و فقط به KZ.dossierGoto تکیه دارد.
   ========================================================================== */
(function () {
  'use strict';
  if (!window.KZ || !KZ.people || !KZ.dossierGoto) return;

  var NS = 'http://www.w3.org/2000/svg';

  /* ---------- هم‌شکل‌سازی ---------- */
  var FOLD = {
    'ي': 'ی', 'ى': 'ی', 'ئ': 'ی', 'ې': 'ی', 'ے': 'ی',
    'ك': 'ک', 'ڪ': 'ک',
    'ة': 'ه', 'ۀ': 'ه', 'ھ': 'ه', 'ہ': 'ه', 'ۂ': 'ه',
    'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا',
    'ؤ': 'و', 'ۇ': 'و'
  };
  /* اعراب، کشیده، علامت‌های قرآنی و نشانه‌های جهت */
  function skippable(c) {
    return (c >= 0x64B && c <= 0x65F) || c === 0x670 || c === 0x640 || (c >= 0x6D6 && c <= 0x6ED) ||
      (c >= 0x8D3 && c <= 0x8FF) || (c >= 0x200D && c <= 0x200F) || (c >= 0x202A && c <= 0x202E) ||
      (c >= 0x2066 && c <= 0x2069) || c === 0xFEFF;
  }
  /* join=false: نیم‌فاصله فاصله می‌شود («می‌گوید» ← «می گوید»)؛ join=true: حذف می‌شود («میگوید») */
  function norm(text, join) {
    var s = '', m = [], sp = true;
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i), c = text.charCodeAt(i), o = null;
      if (skippable(c)) continue;
      if (c === 0x200C) { if (join) continue; o = ' '; }
      else if (FOLD[ch]) o = FOLD[ch];
      else if ((c >= 0x621 && c <= 0x64A) || (c >= 0x66E && c <= 0x6D3) || (c >= 0x6FA && c <= 0x6FF) || (c >= 0x750 && c <= 0x77F)) o = ch;
      else if (c >= 0x660 && c <= 0x669) o = String.fromCharCode(48 + c - 0x660);
      else if (c >= 0x6F0 && c <= 0x6F9) o = String.fromCharCode(48 + c - 0x6F0);
      else if ((c >= 48 && c <= 57) || (c >= 97 && c <= 122)) o = ch;
      else if (c >= 65 && c <= 90) o = ch.toLowerCase();
      else o = ' ';
      if (o === ' ') { if (sp) continue; sp = true; } else sp = false;
      s += o; m.push(i);
    }
    return { s: s, m: m };
  }
  function quick(text, join) { return norm(text, join).s; }

  function tokensOf(q) {
    var seen = {}, out = [];
    quick(q, false).split(' ').forEach(function (t) { if (t && !seen[t]) { seen[t] = 1; out.push(t); } });
    var long = out.filter(function (t) { return t.length > 1; });
    return long.length ? long : out;
  }

  /* جای واژه‌ها در متنِ اصلی (به صورت بازه) */
  function findRanges(text, toks) {
    var out = [];
    [false, true].forEach(function (join) {
      var N = norm(text, join);
      toks.forEach(function (t) {
        var i = N.s.indexOf(t);
        while (i > -1) {
          if (t.length > 2 || i === 0 || N.s.charAt(i - 1) === ' ') {
            var a = N.m[i], b = N.m[i + t.length - 1] + 1;
            while (b < text.length && skippable(text.charCodeAt(b))) b++;
            out.push([a, b]);
          }
          i = N.s.indexOf(t, i + t.length);
        }
      });
    });
    out.sort(function (x, y) { return x[0] - y[0] || y[1] - x[1]; });
    var res = [];
    out.forEach(function (r) {
      var l = res[res.length - 1];
      if (l && r[0] <= l[1]) { if (r[1] > l[1]) l[1] = r[1]; } else res.push([r[0], r[1]]);
    });
    return res;
  }

  /* ---------- نمایه ---------- */
  var IDX = null;
  function clean(t) {
    return String(t).replace(/\[\[fn:\d+:\d+\]\]/g, '').replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
  }
  function unit(kind, text, pi, fk) {
    var t = clean(text);
    return { kind: kind, text: t, a: quick(t, false), b: quick(t, true), pi: pi, fk: fk };
  }
  function build() {
    var docs = [];
    [KZ.imam].concat(KZ.people).forEach(function (p) {
      var d = { p: p, secs: [], names: null };
      var nm = [p.name, p.short].filter(Boolean).join(' ');
      d.names = { a: quick(nm, false), b: quick(nm, true) };
      (p.sections || []).forEach(function (s, si) {
        var us = [unit('t', s.t, -1, null)], k = 0;
        if (s.p) us.push(unit('p', s.p, k++, null));
        (s.items || []).forEach(function (it) { us.push(unit('p', it, k++, null)); });
        (s.ps || []).forEach(function (t) { us.push(unit('p', t, k++, null)); });
        [s.fn, s.fo].forEach(function (o) {
          if (o) Object.keys(o).forEach(function (key) { us.push(unit('fn', o[key], -1, key)); });
        });
        d.secs.push({ i: si, t: s.t, units: us });
      });
      docs.push(d);
    });
    IDX = docs;
  }

  /* واژه‌ی بلند در هر جای واژه‌ها پیدا می‌شود؛ واژه‌ی دو حرفی («ان»، «در») فقط سرِ واژه */
  function has(u, t) {
    if (t.length > 2) return u.a.indexOf(t) > -1 || u.b.indexOf(t) > -1;
    return (' ' + u.a).indexOf(' ' + t) > -1 || (' ' + u.b).indexOf(' ' + t) > -1;
  }

  function run(q) {
    var toks = tokensOf(q);
    if (!toks.length || (toks.length === 1 && toks[0].length < 2)) return null;
    var n = toks.length, phrase = toks.join(' ');
    var rows = [], near = [], names = [];
    IDX.forEach(function (d) {
      if (toks.every(function (t) { return has(d.names, t); })) names.push(d.p);
      d.secs.forEach(function (sc) {
        var best = null, union = {}, hitUnits = 0;
        sc.units.forEach(function (u) {
          var cnt = 0, ws = 0;
          toks.forEach(function (t) {
            if (has(u, t)) { cnt++; union[t] = 1; if ((' ' + u.a).indexOf(' ' + t) > -1) ws++; }
          });
          if (!cnt) return;
          var ph = n === 1 ? true : (' ' + u.a).indexOf(' ' + phrase) > -1;
          if (cnt === n) hitUnits++;
          var score = cnt * 10 + (ph ? 60 : 0) + ws * 2 + (u.kind === 't' ? 24 : 0) + (u.kind === 'fn' ? -10 : 0);
          if (!best || score > best.score) best = { u: u, cnt: cnt, ph: ph, score: score };
        });
        if (!best) return;
        var tier = best.ph ? 1 : best.cnt === n ? 2 : Object.keys(union).length === n ? 3 : (n >= 3 && best.cnt >= Math.ceil(n * 0.6)) ? 4 : 0;
        if (!tier) return;
        var r = { p: d.p, sc: sc, u: best.u, tier: tier, score: best.score + Math.min(hitUnits, 6) * 3 - (tier - 1) * 40, more: Math.max(0, hitUnits - 1) };
        (tier === 4 ? near : rows).push(r);
      });
    });
    var useNear = !rows.length && near.length;
    var list = useNear ? near : rows;
    var groups = {}, order = [];
    list.forEach(function (r) {
      var g = groups[r.p.id];
      if (!g) { g = groups[r.p.id] = { p: r.p, rows: [], top: 0 }; order.push(g); }
      g.rows.push(r); if (r.score > g.top) g.top = r.score;
    });
    order.forEach(function (g) { g.rows.sort(function (a, b) { return b.score - a.score || a.sc.i - b.sc.i; }); });
    order.sort(function (a, b) { return b.top - a.top; });
    return { toks: toks, groups: order, names: names.slice(0, 4), total: list.length, near: !!useNear };
  }

  /* ---------- ورق جست‌وجو ---------- */
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M15.2 15.2L20 20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  var sr = el('div', 'sr'); sr.id = 'sr'; sr.hidden = true;
  sr.setAttribute('role', 'dialog'); sr.setAttribute('aria-modal', 'true'); sr.setAttribute('aria-label', 'جست‌وجو در متن کتاب');
  sr.innerHTML =
    '<div class="sr-veil"></div>' +
    '<div class="sr-sheet">' +
    '<div class="sr-head"><label class="sr-cap" for="sr-q">جست‌وجو در متن کتاب</label><button type="button" class="sr-close" aria-label="بستن جست‌وجو"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>' +
    '<div class="sr-line">' + ICON +
    '<input id="sr-q" type="search" dir="auto" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="واژه، نام یا بخشی از یک آیه" role="combobox" aria-expanded="true" aria-controls="sr-list" aria-autocomplete="list">' +
    '<button type="button" class="sr-clear" hidden>پاک کردن</button></div>' +
    '<p class="sr-meta" id="sr-meta" aria-live="polite"></p>' +
    '<div class="sr-list" id="sr-list" role="listbox" aria-label="نتیجه‌ها"></div>' +
    '<p class="sr-keys" aria-hidden="true"><span><kbd>↑</kbd> <kbd>↓</kbd> گشتن</span><span><kbd>Enter</kbd> رفتن</span><span><kbd>Esc</kbd> بستن</span></p>' +
    '</div>';
  document.body.appendChild(sr);

  var input = sr.querySelector('#sr-q'), list = sr.querySelector('#sr-list'), meta = sr.querySelector('#sr-meta');
  var btnClear = sr.querySelector('.sr-clear'), btnClose = sr.querySelector('.sr-close');
  var isOpen = false, last = null, active = -1, shown = 0, back = null, timer = 0;
  var PAGE = 30;

  var SAMPLES = [['هارون', 'هارون'], ['یک آیه', 'هذا عطاؤنا فامنن'], ['یک نام', 'ابن ابی عمیر']];
  function hint() {
    last = null; active = -1;
    meta.textContent = '';
    list.innerHTML =
      '<div class="sr-hint"><p>نام شخص، یک واژه یا بخشی از آیه و حدیث را بنویسید. اعراب، «ی» و «ي»، «ک» و «ك» و همزه اثری در نتیجه ندارند.</p>' +
      '<p class="sr-try">مثلاً: <button type="button" data-q="هارون">هارون</button>، <button type="button" data-q="هذا عطاؤنا فامنن او امسک">هذا عطاؤنا فامنن</button> یا <button type="button" data-q="وکیل">وکیل</button></p></div>';
  }

  function mark(text, ranges) {
    var h = '', p = 0;
    ranges.forEach(function (r) { h += KZ.esc(text.slice(p, r[0])) + '<mark>' + KZ.esc(text.slice(r[0], r[1])) + '</mark>'; p = r[1]; });
    return h + KZ.esc(text.slice(p));
  }
  function snippet(u, toks) {
    var T = u.text, rs = findRanges(T, toks);
    if (!rs.length) return KZ.esc(T.slice(0, 170));
    var s0 = rs[0][0], a = Math.max(0, s0 - 55), b;
    if (a > 0) { var k = T.indexOf(' ', a); if (k > -1 && k < s0) a = k + 1; }
    b = Math.min(T.length, a + 190);
    if (b < T.length) { var k2 = T.lastIndexOf(' ', b); if (k2 > s0 + 8) b = k2; }
    var inner = rs.filter(function (r) { return r[1] > a && r[0] < b; }).map(function (r) { return [Math.max(r[0], a), Math.min(r[1], b)]; });
    var seg = T.slice(a, b);
    return (a > 0 ? '… ' : '') + mark(seg, inner.map(function (r) { return [r[0] - a, r[1] - a]; })) + (b < T.length ? ' …' : '');
  }
  function seal(p) {
    var c = KZ.catById[p.cat] ? KZ.catById[p.cat].color : '#9a7226';
    if (p.id === 'imam') return '<i class="sr-seal sr-seal-sun" aria-hidden="true"><svg viewBox="-100 -100 200 200"><use href="#shamseh"/></svg></i>';
    return '<i class="sr-seal" style="--c:' + c + '" aria-hidden="true">' + KZ.esc(KZ.noLabel ? KZ.noLabel(p) : '') + '</i>';
  }

  var optId = 0;
  function row(r, toks, g) {
    var u = r.u, id = 'sr-o-' + (optId++);
    var body = u.kind === 't' ? '' : '<span class="sr-sn">' + (u.kind === 'fn' ? '<em>پاورقی</em> ' : '') + snippet(u, toks) + '</span>';
    var more = r.more ? '<span class="sr-more">و ' + KZ.fa(r.more) + ' جای دیگر در همین شاخه</span>' : '';
    var b = el('button', 'sr-row', '<span class="sr-t">' + mark(r.sc.t, findRanges(r.sc.t, toks)) + '</span>' + body + more);
    b.type = 'button'; b.id = id; b.setAttribute('role', 'option'); b.setAttribute('aria-selected', 'false');
    b._go = { id: r.p.id, i: r.sc.i, hl: { tokens: toks, pi: u.kind === 'p' ? u.pi : -1, fk: u.kind === 'fn' ? u.fk : null } };
    return b;
  }

  function paint(more) {
    var res = last; if (!res) return;
    var frag = document.createDocumentFragment(), count = 0, limit = shown;
    if (!more) {
      list.innerHTML = '';
      if (res.names.length) {
        var gn = el('section', 'sr-g sr-g-names');
        gn.appendChild(el('h3', 'sr-gh', '<span>پرونده‌ها</span>'));
        res.names.forEach(function (p) {
          var b = el('button', 'sr-row sr-row-name', '<span class="sr-nm">' + seal(p) + '<b>' + mark(p.name, findRanges(p.name, res.toks)) + '</b></span><span class="sr-sn">' + KZ.esc(p.tag || '') + '</span>');
          b.type = 'button'; b.id = 'sr-o-' + (optId++); b.setAttribute('role', 'option'); b.setAttribute('aria-selected', 'false');
          b._go = { id: p.id, i: 0, hl: null };
          gn.appendChild(b);
        });
        frag.appendChild(gn);
      }
      shown = 0; limit = PAGE;
    } else limit = shown + PAGE;
    var seenRows = 0;
    res.groups.forEach(function (g) {
      var sec = null;
      g.rows.forEach(function (r) {
        seenRows++;
        if (seenRows <= shown || seenRows > limit) return;
        if (!sec) {
          var prev = list.querySelector('.sr-g[data-p="' + g.p.id + '"]');
          sec = prev || el('section', 'sr-g');
          if (!prev) {
            sec.setAttribute('data-p', g.p.id);
            sec.appendChild(el('h3', 'sr-gh', seal(g.p) + '<span>' + KZ.esc(g.p.name) + '</span><em>' + KZ.fa(g.rows.length) + ' شاخه</em>'));
            frag.appendChild(sec);
          }
        }
        sec.appendChild(row(r, res.toks, g)); count++;
      });
    });
    shown = Math.min(limit, res.total);
    var oldMore = list.querySelector('.sr-showmore'); if (oldMore) oldMore.remove();
    list.appendChild(frag);
    if (shown < res.total) {
      var m = el('button', 'sr-showmore', 'نمایش ' + KZ.fa(Math.min(PAGE, res.total - shown)) + ' نتیجه‌ی بعدی (از ' + KZ.fa(res.total - shown) + ' نتیجه‌ی باقی‌مانده)');
      m.type = 'button'; list.appendChild(m);
    }
  }

  function search() {
    var q = input.value;
    btnClear.hidden = !q;
    var res = IDX ? run(q) : null;
    if (!q.trim()) { hint(); return; }
    if (!res) { last = null; list.innerHTML = ''; meta.textContent = 'دست‌کم دو حرف بنویسید.'; return; }
    last = res; active = -1;
    if (!res.total && !res.names.length) {
      meta.textContent = '';
      list.innerHTML = '<div class="sr-hint"><p>در هیچ‌یک از شاخه‌ها چیزی پیدا نشد.</p><p>املای دیگری را امتحان کنید یا واژه‌ها را کمتر کنید؛ برای آیه و حدیث چند واژهٔ پشت‌سرهم کافی است.</p></div>';
      return;
    }
    var gcount = res.groups.length;
    meta.textContent = res.total
      ? (res.near ? 'نزدیک‌ترین‌ها: ' : '') + KZ.fa(res.total) + ' شاخه در ' + KZ.fa(gcount) + ' پرونده'
      : '';
    paint(false);
  }

  function opts() { return [].slice.call(list.querySelectorAll('.sr-row')); }
  function setActive(i, scroll) {
    var o = opts(); if (!o.length) return;
    i = (i + o.length) % o.length;
    o.forEach(function (n, k) { var on = k === i; n.classList.toggle('on', on); n.setAttribute('aria-selected', on ? 'true' : 'false'); });
    active = i; input.setAttribute('aria-activedescendant', o[i].id);
    if (scroll !== false) o[i].scrollIntoView({ block: 'nearest' });
  }

  function go(b, ev) {
    if (!b || !b._go) return;
    var g = b._go, r = b.getBoundingClientRect();
    var origin = ev && ev.clientX ? { x: ev.clientX, y: ev.clientY } : { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    close(true);
    KZ.dossierGoto(g.id, g.i, g.hl, origin);
  }

  /* ---------- باز و بسته ---------- */
  function open(q) {
    if (isOpen) { input.focus(); if (typeof q === 'string') { input.value = q; search(); } return; }
    if (!IDX) build();
    isOpen = true; back = document.activeElement;
    sr.hidden = false; void sr.offsetWidth; sr.classList.add('in');
    document.documentElement.classList.add('sr-open');
    if (typeof q === 'string') input.value = q;
    search();
    input.focus({ preventScroll: true }); input.select();
  }
  function close(go2) {
    if (!isOpen) return;
    isOpen = false; sr.classList.remove('in'); sr.hidden = true;
    document.documentElement.classList.remove('sr-open');
    if (sr.contains(document.activeElement)) document.activeElement.blur();   /* ورقِ پنهان نباید فوکوس را نگه دارد */
    if (!go2 && back && back.focus) try { back.focus({ preventScroll: true }); } catch (e) { }
    back = null;
  }

  input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(search, 70); });
  btnClear.addEventListener('click', function () { input.value = ''; search(); input.focus(); });
  btnClose.addEventListener('click', function () { close(); });
  sr.querySelector('.sr-veil').addEventListener('click', function () { close(); });
  list.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.classList.contains('sr-showmore')) { paint(true); return; }
    if (t.hasAttribute('data-q')) { input.value = t.getAttribute('data-q'); search(); input.focus(); return; }
    if (t.classList.contains('sr-row')) go(t, e);
  });

  /* فشار کلید: تا وقتی ورق باز است، هیچ کلیدی به پرونده‌ی پشتش نمی‌رسد (مثلاً Esc یا پیکان‌ها) */
  document.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    e.stopPropagation();
    var k = e.key;
    if (k === 'Escape') { e.preventDefault(); close(); }
    else if (k === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (k === 'ArrowUp') { e.preventDefault(); setActive(active < 0 ? -1 : active - 1); }
    else if (k === 'Enter') {
      var o = opts();
      if (e.target.closest && e.target.closest('.sr-list') && e.target.classList.contains('sr-row')) return;
      if (o.length && e.target === input) { e.preventDefault(); go(o[active > -1 ? active : 0]); }
    }
    else if (k === 'Tab') {
      var f = [].filter.call(sr.querySelectorAll('input, button'), function (n) { return !n.hidden && !n.disabled && n.offsetParent !== null; });
      if (!f.length) return;
      var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  }, true);

  document.addEventListener('keydown', function (e) {
    if (isOpen) return;
    var t = e.target, typing = t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName));
    if ((e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) || ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K'))) {
      e.preventDefault(); open();
    }
  });

  /* ---------- دکمه‌ها ---------- */
  function trigger(cls, withText) {
    var b = el('button', 'sr-btn ' + cls, ICON + (withText ? '<span>جست‌وجو</span><kbd aria-hidden="true">/</kbd>' : ''));
    b.type = 'button'; b.setAttribute('aria-label', 'جست‌وجو در متن کتاب'); b.setAttribute('aria-haspopup', 'dialog');
    b.addEventListener('click', function () { open(); });
    return b;
  }
  var top = document.getElementById('top'); if (top) top.appendChild(trigger('sr-btn-top', true));
  var dn = document.querySelector('.ds-nav'); if (dn) dn.appendChild(trigger('sr-btn-ds', false));

  /* ---------- نشان‌کردن واژه در متن پرونده (dossier.js صدا می‌زند) ---------- */
  function unmark(host) {
    [].forEach.call(host.querySelectorAll('mark.hl'), function (m) {
      var p = m.parentNode; while (m.firstChild) p.insertBefore(m.firstChild, m); p.removeChild(m); p.normalize();
    });
  }
  function wrapIn(elm, toks) {
    var tw = document.createTreeWalker(elm, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { return n.parentNode.closest && n.parentNode.closest('.fnr') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
    });
    var segs = [], T = '', n;
    while ((n = tw.nextNode())) { segs.push({ n: n, a: T.length, b: T.length + n.nodeValue.length }); T += n.nodeValue; }
    var rs = findRanges(T, toks);
    if (!rs.length) return 0;
    segs.forEach(function (s) {
      var loc = [];
      rs.forEach(function (r) { var a = Math.max(r[0], s.a), b = Math.min(r[1], s.b); if (a < b) loc.push([a - s.a, b - s.a]); });
      for (var k = loc.length - 1; k >= 0; k--) {
        var mid = s.n.splitText(loc[k][0]); mid.splitText(loc[k][1] - loc[k][0]);
        var m = document.createElement('mark'); m.className = 'hl';
        mid.parentNode.insertBefore(m, mid); m.appendChild(mid);
      }
    });
    return rs.length;
  }
  KZ.searchMark = function (host, hl) {
    if (!host || !hl || !hl.tokens) return null;
    unmark(host);
    var els = host.querySelectorAll('.sec-title, .sec-p, .sec-li > span:not(.no), .sec-list li > span, .notes .nt');
    [].forEach.call(els, function (e) { wrapIn(e, hl.tokens); });
    var target = null;
    if (hl.fk) {
      var det = host.querySelector('.notes'); if (det) det.open = true;
      var li = host.querySelector('.notes li[data-k="' + hl.fk + '"]');
      target = li && (li.querySelector('mark.hl') || li);
    } else if (hl.pi > -1) {
      var ps = host.querySelectorAll('.sec-p, .sec-li, .sec-list li');
      var pe = ps[hl.pi]; target = pe && (pe.querySelector('mark.hl') || pe);
    }
    return target || host.querySelector('mark.hl');
  };
  KZ.search = { open: open, close: close };
})();