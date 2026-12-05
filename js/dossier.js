/* ==========================================================================
   پرونده‌ی هر شخص: درخت شاخه‌ها
   دسکتاپ: ریشه سمت راست، شاخه‌ها به چپ، متن شاخه‌ی انتخاب‌شده در ستون چپ
   موبایل: تاک عمودی با آکاردئون
   ========================================================================== */
(function () {
  'use strict';

  var root = document.getElementById('dossier');
  var body = document.getElementById('ds-body');
  var btnClose = document.getElementById('ds-close');
  var btnPrev = document.getElementById('ds-prev');
  var btnNext = document.getElementById('ds-next');
  var countEl = document.getElementById('ds-count');
  var behind = ['main', 'top'].map(function (id) { return document.getElementById(id); })
    .concat([document.querySelector('.foot'), document.querySelector('.skip')]).filter(Boolean);

  var list = [KZ.imam].concat(KZ.people);
  var NS = 'http://www.w3.org/2000/svg';
  var cur = null, isOpen = false, returnFocus = null, openAnim = null, busy = false;
  var seen = {}, sel = -1, mode = '';
  var mq = window.matchMedia('(max-width: 899px)');
  var growTimer = 0, autoTimer = 0;
  var want = null;   /* شاخه و واژه‌ای که جست‌وجو می‌خواهد: {i, hl} */

  /* ---------- باز و بسته ---------- */
  function open(id, origin) {
    var p = KZ.byId[id]; if (!p) return;
    if (isOpen) { if (!cur || cur.id !== id) switchTo(id); return; }
    isOpen = true; cur = p;
    returnFocus = (origin && origin.el) || document.activeElement;
    root.hidden = false;
    document.documentElement.classList.add('ds-open');
    behind.forEach(function (n) { n.inert = true; });
    render(true);
    setHash(id);

    var x = origin && origin.x != null ? origin.x : innerWidth / 2;
    var y = origin && origin.y != null ? origin.y : innerHeight / 2;
    root.setAttribute('data-ox', x); root.setAttribute('data-oy', y);
    var rmax = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 24;
    if (KZ.reduced || !root.animate) {
      afterOpen();
    } else {
      busy = true;
      openAnim = root.animate(
        { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + rmax + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 900, easing: 'cubic-bezier(.2,.7,.2,1)' }
      );
      openAnim.onfinish = function () { busy = false; openAnim = null; afterOpen(); };
    }
    /* رشد شاخه‌ها وسط باز شدن شروع می‌شود */
    grow(KZ.reduced ? 0 : 420);
  }
  function afterOpen() {
    if (KZ.stage) KZ.stage.pause(true);
    btnClose.focus({ preventScroll: true });
  }

  function close() {
    if (!isOpen || busy) return;
    isOpen = false; want = null;
    clearTimeout(growTimer); clearTimeout(autoTimer);
    if (KZ.stage) KZ.stage.pause(false);
    if (/^#\/(p\/|imam)/.test(location.hash)) setHashRaw('#/');
    var done = function () {
      busy = false; root.hidden = true; cur = null;
      document.documentElement.classList.remove('ds-open');
      behind.forEach(function (n) { n.inert = false; });
      body.innerHTML = '';
      if (returnFocus && returnFocus.focus) try { returnFocus.focus({ preventScroll: true }); } catch (e) { }
    };
    if (KZ.reduced || !root.animate) { done(); return; }
    /* به سمت جای فعلی سیاره جمع می‌شود */
    var pos = cur && KZ.stage ? KZ.stage.pos(cur.id) : null;
    var x = pos ? pos.x : parseFloat(root.getAttribute('data-ox')) || innerWidth / 2;
    var y = pos ? pos.y : parseFloat(root.getAttribute('data-oy')) || innerHeight / 2;
    if (cur && cur.id === 'imam') {
      var r = document.getElementById('sun-hit').getBoundingClientRect();
      if (r.width && r.top < innerHeight && r.bottom > 0) { x = r.left + r.width / 2; y = r.top + r.height / 2; }
    }
    var rmax = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 24;
    busy = true;
    var a = root.animate(
      { clipPath: ['circle(' + rmax + 'px at ' + x + 'px ' + y + 'px)', 'circle(0px at ' + x + 'px ' + y + 'px)'] },
      { duration: 650, easing: 'cubic-bezier(.55,0,.3,1)', fill: 'forwards' }
    );
    a.onfinish = function () { a.cancel(); done(); };
  }

  function switchTo(id) {
    var p = KZ.byId[id]; if (!p || busy) return;
    cur = p; setHash(id);
    clearTimeout(growTimer); clearTimeout(autoTimer);
    body.classList.add('swap');
    setTimeout(function () {
      render(false);
      body.classList.remove('swap');
      grow(KZ.reduced ? 0 : 120);
    }, KZ.reduced ? 0 : 200);
  }

  function setHash(id) { setHashRaw(id === 'imam' ? '#/imam' : '#/p/' + id); }
  function setHashRaw(h) { if (location.hash !== h) { try { history.pushState(null, '', h); window.dispatchEvent(new Event('kz-route')); } catch (e) { location.hash = h; } } }

  /* ---------- رندر ---------- */
  function render() {
    var p = cur, cat = KZ.catById[p.cat], c = cat.color;
    mode = mq.matches ? 'vine' : 'tree';
    root.style.setProperty('--c', c);
    root.style.setProperty('--cs', KZ.rgba(c, 0.14));
    root.style.setProperty('--cd', KZ.shade(c, 0.42));
    root.setAttribute('data-mode', mode);
    var idx = list.indexOf(p);
    countEl.textContent = p.id === 'imam' ? 'ستاره‌ی منظومه' : KZ.fa(idx) + ' از ' + KZ.fa(KZ.people.length);
    if (!seen[p.id]) seen[p.id] = {};

    var stars = KZ.stage ? KZ.stage.constellationsOf(p.id) : [];
    var starsHTML = stars.length
      ? '<div class="root-stars"><span>در صورت فلکی</span>' + stars.map(function (s) {
        return '<button type="button" class="mini-chip" data-const="' + s.id + '">' + KZ.esc(s.name) + '</button>';
      }).join('') + '</div>' : '';

    var head =
      '<header class="root-head">' +
      '<h2 class="root-name" id="ds-name">' + KZ.esc(p.name) + '</h2>' +
      '<p class="root-tag">' + KZ.esc(p.tag) + '</p>' +
      '<p class="root-life">' + KZ.esc(p.life) + '</p>' +
      '<p class="root-cat"><i class="dot"></i>' + KZ.esc(cat.name) + '</p>' +
      starsHTML +
      '</header>';
    var orb = '<div class="orb' + (p.id === 'imam' ? ' orb-sun' : '') + ' orb-' + p.cat + '" aria-hidden="true"><i class="orb-shade"></i><i class="orb-night"></i><span class="orb-no">' + (p.id === 'imam' ? '' : KZ.noLabel(p)) + '</span>' + (p.id === 'imam' ? '<svg viewBox="-100 -100 200 200"><use href="#shamseh"/></svg>' : '') + '</div>';

    if (mode === 'tree') {
      body.innerHTML =
        '<div class="ds-grid">' +
        '<section class="ds-tree" aria-label="شاخه‌های شرح حال">' + head +
        '<div class="tree-zone" id="tree-zone">' +
        '<svg class="tree-svg" id="tree-svg" aria-hidden="true"></svg>' + orb +
        '<ul class="tree-nodes" id="tree-nodes">' + p.sections.map(function (s, i) {
          return '<li><button type="button" class="node' + (seen[p.id][i] ? ' seen' : '') + '" data-i="' + i + '" style="--i:' + i + '" aria-controls="ds-pane">' + KZ.esc(s.t) + '</button></li>';
        }).join('') + '</ul></div></section>' +
        '<section class="ds-pane" id="ds-pane" aria-live="polite" tabindex="-1"></section>' +
        '</div>';
      layoutTree();
    } else {
      body.innerHTML =
        '<div class="vine-wrap">' +
        '<div class="vine-top">' + orb + head + '</div>' +
        '<ol class="vine" id="vine">' + p.sections.map(function (s, i) {
          return '<li class="vn" style="--i:' + i + '"><button type="button" class="vn-btn" data-i="' + i + '" aria-expanded="false">' + KZ.esc(s.t) + '</button>' +
            '<div class="vn-body"><div class="vn-in">' + secInner(s) + '</div></div></li>';
        }).join('') + '</ol></div>';
    }
    sel = -1;
    body.scrollTop = 0;
  }

  var FN = /\[\[fn:(\d+:\d+)\]\]/g;
  function dly(d) { return '--d:' + Math.min(d, 9); }
  function secInner(s) {
    var d = 0, h = '';
    if (s.p) h += '<p class="sec-p" style="--d:' + (d++) + '">' + KZ.rich(s.p) + '</p>';
    if (s.items) h += '<ul class="sec-list">' + s.items.map(function (it) {
      return '<li style="--d:' + (d++) + '"><i class="twig"></i><span>' + KZ.rich(it) + '</span></li>';
    }).join('') + '</ul>';
    if (s.ps) {
      /* پاورقی‌ها به ترتیبِ دیده‌شدن در متنِ همین بخش شماره می‌خورند */
      var fn = s.fn || {}, fo = s.fo || {}, seq = {}, order = [];
      s.ps.forEach(function (t) {
        t.replace(FN, function (m, k) { if (fn[k] && !seq[k]) seq[k] = order.push(k); return m; });
      });
      s.ps.forEach(function (t) {
        var li = /^([۰-۹]+)\.\s+([\s\S]*)$/.exec(t);
        var html = KZ.rich(li ? li[2] : t).replace(FN, function (m, k) {
          if (!seq[k]) return '';
          var n = KZ.fa(seq[k]);
          return '<button type="button" class="fnr" data-k="' + k + '" title="' + KZ.esc(fn[k].slice(0, 220)) + '" aria-label="پاورقی ' + n + '">' + n + '</button>';
        });
        h += li
          ? '<p class="sec-li" style="' + dly(d++) + '"><b class="no">' + li[1] + '</b><span>' + html + '</span></p>'
          : '<p class="sec-p" style="' + dly(d++) + '">' + html + '</p>';
      });
      var keys = order.concat(Object.keys(fo));
      if (keys.length) {
        h += '<details class="notes" style="' + dly(d++) + '"><summary><span>پاورقی‌ها و منابع</span><em>' + KZ.fa(keys.length) + '</em></summary><ol>' +
          keys.map(function (k, i) {
            return '<li data-k="' + k + '"><span class="nn">' + KZ.fa(i + 1) + '</span><span class="nt">' + KZ.esc(fn[k] || fo[k]) + '</span></li>';
          }).join('') + '</ol></details>';
      }
    }
    return h;
  }

  /* ---------- چیدمان درخت (دسکتاپ) ---------- */
  var geo = null;
  function layoutTree() {
    var zone = document.getElementById('tree-zone'); if (!zone) return;
    var svg = document.getElementById('tree-svg');
    var orbEl = zone.querySelector('.orb');
    var nodes = [].slice.call(zone.querySelectorAll('.node'));
    var Wt = zone.clientWidth, Ht = zone.clientHeight, N = nodes.length;
    svg.setAttribute('viewBox', '0 0 ' + Wt + ' ' + Ht); svg.setAttribute('width', Wt); svg.setAttribute('height', Ht);
    svg.innerHTML = '';
    var R = 46, ox = Wt - R - 14, oy = Ht / 2;
    orbEl.style.left = (ox - R) + 'px'; orbEl.style.top = (oy - R) + 'px';
    var gap = N > 1 ? Math.min(68, (Ht - 80) / (N - 1)) : 0;
    var span = gap * (N - 1);
    var bulge = Math.min(40, Wt * 0.07);
    var anchor = ox - R - Math.max(64, Math.min(130, Wt * 0.2));
    var sx = ox - R + 2;
    var c = KZ.catById[cur.cat].color;
    geo = [];
    nodes.forEach(function (nd, i) {
      var rel = N > 1 ? (i / (N - 1)) * 2 - 1 : 0;
      var y = oy + rel * span / 2;
      var ex = anchor - bulge * (1 - rel * rel);
      nd.style.maxWidth = Math.max(110, ex - 10) + 'px';
      var w = nd.offsetWidth, h = nd.offsetHeight;
      nd.style.left = (ex - w) + 'px'; nd.style.top = (y - h / 2) + 'px';
      var dx = sx - ex, c1x = sx - dx * 0.55, c2x = ex + dx * 0.45;
      var d = 'M' + sx + ',' + oy + ' C' + c1x + ',' + oy + ' ' + c2x + ',' + y + ' ' + ex + ',' + y;
      var g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'br-g'); g.style.setProperty('--i', i);
      var path = mk('path', { d: d, class: 'br', pathLength: 1 });
      var flow = mk('path', { d: d, class: 'flow', pathLength: 1 });
      g.appendChild(path); g.appendChild(flow);
      /* برگ‌ها روی شاخه */
      [0.34, 0.66].forEach(function (t, k) {
        var pt = bez(sx, oy, c1x, oy, c2x, y, ex, y, t), tg = bezTan(sx, oy, c1x, oy, c2x, y, ex, y, t);
        var ang = Math.atan2(tg.y, tg.x) * 180 / Math.PI + (k ? 48 : -48) + (i % 2 ? 12 : -12);
        var lg = mk('g', { transform: 'translate(' + pt.x.toFixed(1) + ',' + pt.y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')' });
        var lf = mk('path', { d: 'M0,0 C5,-6 14,-6 19,0 C14,6 5,6 0,0 Z', class: 'lf' });
        lf.style.setProperty('--k', k);
        lg.appendChild(lf); g.appendChild(lg);
      });
      g.appendChild(mk('circle', { cx: ex, cy: y, r: 3.6, class: 'bud' }));
      svg.appendChild(g);
      geo.push({ g: g, nd: nd });
    });
    zone.style.setProperty('--c', c);
  }
  function mk(tag, attrs) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  function bez(x0, y0, x1, y1, x2, y2, x3, y3, t) {
    var u = 1 - t;
    return { x: u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, y: u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3 };
  }
  function bezTan(x0, y0, x1, y1, x2, y2, x3, y3, t) {
    var u = 1 - t;
    return { x: 3 * u * u * (x1 - x0) + 6 * u * t * (x2 - x1) + 3 * t * t * (x3 - x2), y: 3 * u * u * (y1 - y0) + 6 * u * t * (y2 - y1) + 3 * t * t * (y3 - y2) };
  }

  /* ---------- رشد و انتخاب ---------- */
  function grow(delay) {
    clearTimeout(growTimer); clearTimeout(autoTimer);
    var host = body.firstElementChild; if (!host) return;
    host.classList.remove('grown');
    void host.offsetWidth;
    growTimer = setTimeout(function () {
      host.classList.add('grown');
      autoTimer = setTimeout(function () {
        if (sel < 0 && isOpen) select(want && want.i < cur.sections.length ? want.i : 0, true);
      }, KZ.reduced ? 0 : want ? 450 : 900 + cur.sections.length * 70);
    }, delay);
  }

  function select(i, auto) {
    if (!cur || i < 0 || i >= cur.sections.length) return;
    if (i === sel) { if (mode === 'vine') toggleVine(i); return; }
    sel = i; seen[cur.id][i] = true;
    clearTimeout(autoTimer);
    if (mode === 'tree') {
      geo.forEach(function (o, k) {
        var on = k === i;
        o.g.classList.toggle('on', on); o.nd.classList.toggle('on', on);
        o.nd.setAttribute('aria-current', on ? 'true' : 'false');
        if (seen[cur.id][k]) o.nd.classList.add('seen');
      });
      showPane(i);
    } else {
      var items = body.querySelectorAll('.vn');
      [].forEach.call(items, function (li, k) {
        var on = k === i;
        li.classList.toggle('open', on);
        li.firstChild.setAttribute('aria-expanded', on);
        if (seen[cur.id][k]) li.classList.add('seen');
      });
      if (!auto) { var li = items[i]; setTimeout(function () { li.scrollIntoView({ block: 'nearest', behavior: KZ.reduced ? 'auto' : 'smooth' }); }, 120); }
      if (want && want.i === i) { var w = want; want = null; setTimeout(function () { applyHL(w); }, KZ.reduced ? 0 : 480); }
    }
  }
  /* ---------- رفتن به یک شاخه و نشان‌کردن واژه‌ی جست‌وجوشده ---------- */
  function applyHL(w) {
    if (!w || !w.hl || !KZ.searchMark || !isOpen) return;
    var host = mode === 'tree' ? document.getElementById('ds-pane') : body.querySelectorAll('.vn')[w.i];
    if (!host) return;
    var t = KZ.searchMark(host, w.hl);
    if (t) t.scrollIntoView({ block: 'center', behavior: KZ.reduced ? 'auto' : 'smooth' });
  }
  function gotoSection(id, i, hl, origin) {
    var p = KZ.byId[id]; if (!p) return;
    i = Math.max(0, Math.min(p.sections.length - 1, i | 0));
    if (busy) { setTimeout(function () { gotoSection(id, i, hl, origin); }, 260); return; }
    want = { i: i, hl: hl || null };
    if (!isOpen) { open(id, origin); return; }
    if (!cur || cur.id !== id) { switchTo(id); return; }
    if (sel === i) {
      var w = want; want = null;
      if (mode === 'vine') { var li = body.querySelectorAll('.vn')[i]; if (li && !li.classList.contains('open')) toggleVine(i); }
      setTimeout(function () { applyHL(w); }, mode === 'vine' ? 480 : 60);
    } else if (sel > -1) select(i, true);
    /* اگر هنوز شاخه‌ای انتخاب نشده، همان خودکارِ پس از رشد درخت سراغ want می‌رود */
  }

  function toggleVine(i) {
    var li = body.querySelectorAll('.vn')[i]; var o = li.classList.toggle('open');
    li.firstChild.setAttribute('aria-expanded', o);
  }

  function showPane(i) {
    var pane = document.getElementById('ds-pane'); if (!pane) return;
    var s = cur.sections[i], n = cur.sections.length;
    var next = cur.sections[(i + 1) % n];
    var html =
      '<article class="sec"><h3 class="sec-title" style="--d:0">' + KZ.esc(s.t) + '</h3>' + secInner(s).replace(/--d:(\d+)/g, function (m, d) { return '--d:' + (+d + 1); }) + '</article>' +
      (n > 1 ? '<button type="button" class="sec-next" data-i="' + ((i + 1) % n) + '"><span>شاخه‌ی بعدی</span><b>' + KZ.esc(next.t) + '</b></button>' : '');
    var put = function () {
      pane.innerHTML = html; pane.scrollTop = 0; pane.classList.remove('out'); pane.classList.remove('in'); void pane.offsetWidth; pane.classList.add('in');
      if (want && want.i === i) { var w = want; want = null; setTimeout(function () { applyHL(w); }, 160); }
    };
    if (pane.firstChild && !KZ.reduced) { pane.classList.add('out'); setTimeout(put, 140); } else put();
  }

  /* ---------- رویدادها ---------- */
  body.addEventListener('click', function (e) {
    var t = e.target.closest('button, a'); if (!t) return;
    if (t.classList.contains('node') || t.classList.contains('vn-btn')) { select(+t.getAttribute('data-i')); }
    else if (t.classList.contains('sec-next')) { select(+t.getAttribute('data-i')); }
    else if (t.classList.contains('fnr')) {
      var host = t.closest('.sec, .vn-in'), det = host && host.querySelector('.notes');
      if (!det) return;
      det.open = true;
      var nl = det.querySelector('li[data-k="' + t.getAttribute('data-k') + '"]');
      if (nl) { nl.classList.remove('hit'); void nl.offsetWidth; nl.classList.add('hit'); nl.scrollIntoView({ block: 'center', behavior: KZ.reduced ? 'auto' : 'smooth' }); }
    }
    else if (t.classList.contains('xref')) { e.preventDefault(); switchTo(t.getAttribute('data-go')); }
    else if (t.classList.contains('mini-chip')) {
      var id = t.getAttribute('data-const');
      close();
      setTimeout(function () {
        if (KZ.stage) KZ.stage.setConst(id);
        var hero = document.getElementById('sky'); if (hero) hero.scrollIntoView({ behavior: KZ.reduced ? 'auto' : 'smooth' });
      }, KZ.reduced ? 0 : 700);
    }
  });
  btnClose.addEventListener('click', close);
  function step(d) {
    var i = list.indexOf(cur); if (i < 0) return;
    switchTo(list[(i + d + list.length) % list.length].id);
  }
  btnPrev.addEventListener('click', function () { step(-1); });
  btnNext.addEventListener('click', function () { step(1); });

  document.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowLeft') { step(1); }
    else if (e.key === 'ArrowRight') { step(-1); }
    else if (e.key === 'Tab') {
      var f = [].filter.call(root.querySelectorAll('button, a[href], [tabindex="0"]'), function (n) { return n.offsetParent !== null && !n.disabled; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!root.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    }
  });

  var rz;
  window.addEventListener('resize', function () {
    if (!isOpen) return; clearTimeout(rz);
    rz = setTimeout(function () {
      var want = mq.matches ? 'vine' : 'tree';
      var keep = sel;
      if (want !== mode) { render(); var h = body.firstElementChild; h.classList.add('grown'); if (keep > -1) select(keep, true); }
      else if (mode === 'tree') { layoutTree(); var hh = body.firstElementChild; hh.classList.add('grown'); if (sel > -1) { var k = sel; sel = -1; select(k, true); } }
    }, 120);
  });

  KZ.openDossier = open;
  KZ.dossierGoto = gotoSection;
  KZ.closeDossier = close;
  KZ.dossierIsOpen = function () { return isOpen; };
  KZ.dossierShowing = function () { return cur ? cur.id : null; };
})();