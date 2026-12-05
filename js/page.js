/* ==========================================================================
   صفحه: عنوان، پنج پرتو، نوار زمان، چهار زندان، فهرست، مسیریابی
   ========================================================================== */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var NS = 'http://www.w3.org/2000/svg';

  /* ---------- عنوان: کلمه‌به‌کلمه، هرگز حرف‌به‌حرف (حروف فارسی به هم می‌چسبند) ---------- */
  var h1 = $('#h1');
  h1.innerHTML = h1.textContent.trim().split(/\s+/).map(function (w, i) {
    return '<span class="w" style="--i:' + i + '">' + KZ.esc(w) + '</span>';
  }).join(' ');

  /* ---------- هدر ---------- */
  var top = $('#top');
  function onScroll() { top.classList.toggle('solid', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  $('.brand').addEventListener('click', function () {
    if (KZ.dossierIsOpen()) return;
    window.scrollTo({ top: 0, behavior: KZ.reduced ? 'auto' : 'smooth' });
  });
  var navLinks = [].slice.call(document.querySelectorAll('.top-nav a'));
  if ('IntersectionObserver' in window) {
    var secs = navLinks.map(function (a) { return $(a.getAttribute('href')); });
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (e.isIntersecting) {
          navLinks.forEach(function (a) { a.removeAttribute('aria-current'); });
          var a = navLinks[secs.indexOf(e.target)]; if (a) a.setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(function (s) { if (s) io.observe(s); });
  }

  /* ---------- صورت‌های فلکی در موبایل: ورقی که باز و بسته می‌شود ---------- */
  (function starsSheet() {
    var btn = $('#stars-btn'), ui = $('.hero-ui'), list = $('#const-chips');
    if (!btn || !ui || !list) return;
    function set(on) { ui.classList.toggle('stars-open', on); btn.setAttribute('aria-expanded', on ? 'true' : 'false'); }
    btn.addEventListener('click', function (e) { e.stopPropagation(); set(!ui.classList.contains('stars-open')); });
    list.addEventListener('click', function (e) { if (e.target.closest('.star-i')) set(false); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.stars')) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
  })();

  /* ---------- پنج پرتو ---------- */
  (function rays() {
    var sec = KZ.imam.rays;
    var items = sec.items.map(function (it) {
      var m = it.match(/^\*\*(.+?):\*\*\s*(.*)$/);
      return { t: m[1], d: m[2] };
    });
    var svg = $('#rays-svg'), fig = svg.parentNode, card = $('#ray-card');
    var N = items.length, R0 = 58, R1 = 168, nodes = [];
    var core = document.createElementNS(NS, 'use'); core.setAttribute('href', '#sh-medal');
    core.setAttribute('transform', 'scale(1.12)'); core.setAttribute('class', 'rays-medal');
    var ringC = document.createElementNS(NS, 'circle'); ringC.setAttribute('r', 190); ringC.setAttribute('class', 'rays-ring');
    var ringD = document.createElementNS(NS, 'circle'); ringD.setAttribute('r', 120); ringD.setAttribute('class', 'rays-ring rays-ring2');
    svg.appendChild(ringC); svg.appendChild(ringD);
    items.forEach(function (it, i) {
      var a = -Math.PI / 2 + i * TAU(N);
      var w = 0.11;
      var p = function (r, da) { return (Math.cos(a + da) * r).toFixed(1) + ',' + (Math.sin(a + da) * r).toFixed(1); };
      var path = document.createElementNS(NS, 'path');
      path.setAttribute('d', 'M' + p(R0, -w) + ' L' + p(R1, 0) + ' L' + p(R0, w) + ' Z');
      path.setAttribute('class', 'ray'); path.setAttribute('data-i', i);
      svg.appendChild(path);
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'ray-lab'; b.textContent = it.t; b.setAttribute('data-i', i);
      var lx = 50 + Math.cos(a) * 42, ly = 50 + Math.sin(a) * 45;
      b.style.left = lx + '%'; b.style.top = ly + '%';
      b.setAttribute('aria-pressed', 'false');
      fig.appendChild(b);
      nodes.push({ path: path, btn: b, it: it });
    });
    svg.appendChild(core);
    function TAU(n) { return Math.PI * 2 / n; }
    function pick(i) {
      nodes.forEach(function (n, k) {
        n.path.classList.toggle('on', k === i); n.btn.classList.toggle('on', k === i); n.btn.setAttribute('aria-pressed', k === i);
      });
      var it = items[i];
      card.innerHTML = '<h3>' + KZ.esc(it.t) + '</h3><p>' + KZ.rich(it.d) + '</p>';
      card.classList.remove('in'); void card.offsetWidth; card.classList.add('in');
      $('#ray-hint').hidden = true;
    }
    nodes.forEach(function (n, i) {
      n.btn.addEventListener('click', function () { pick(i); });
      n.btn.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') pick(i); });
      n.path.addEventListener('click', function () { pick(i); });
    });
    card.addEventListener('click', function (e) {
      var a = e.target.closest('a.xref'); if (a) { e.preventDefault(); KZ.openDossier(a.getAttribute('data-go'), { x: e.clientX, y: e.clientY, el: a }); }
    });
    pick(0);
    $('#ray-hint').hidden = false;
    $('#open-imam').addEventListener('click', function (e) {
      var r = e.currentTarget.getBoundingClientRect();
      KZ.openDossier('imam', { x: r.left + r.width / 2, y: r.top + r.height / 2, el: e.currentTarget });
    });
  })();

  /* ---------- نوار زمان ---------- */
  (function timeline() {
    var Y0 = 128, Y1 = 193, span = Y1 - Y0;
    var tl = $('#tl'), card = $('#caliph-card');
    var pos = function (y) { return ((y - Y0) / span * 100).toFixed(3) + '%'; };
    var h = '';
    /* درجه‌بندی مثل اسطرلاب */
    h += '<div class="tl-axis">';
    for (var y = Y0; y <= Y1; y++) {
      var big = y % 10 === 0, mid = y % 5 === 0;
      if (!(big || mid || y === Y0 || y === Y1)) continue;
      h += '<i class="tk ' + (big ? 'tk-b' : 'tk-m') + '" style="right:' + pos(y) + '">' + (big ? '<b>' + KZ.fa(y) + '</b>' : '') + '</i>';
    }
    h += '</div>';
    /* رویدادها */
    var evs = KZ.events.concat([{ y: 186, t: 'سقوط برمکیان', d: 'خشم ناگهانی هارون' }]);
    var lv = { 128: 1, 148: 2, 169: 1, 179: 3, 183: 2, 186: 1 };
    var lft = { 128: 1, 179: 1, 183: 1, 186: 1 };   /* نوشته از ساقه به سمت چپ ادامه می‌یابد تا ساقه‌ی کناری را قطع نکند */
    evs.forEach(function (e) {
      h += '<div class="ev ev-l' + lv[e.y] + (lft[e.y] ? ' ev-lft' : '') + (e.y === 183 ? ' ev-end' : '') + '" style="right:' + pos(e.y) + '"><span class="ev-stem"></span><span class="ev-dot"></span><span class="ev-txt"><b>' + KZ.esc(e.t) + '</b><em>' + KZ.fa(e.y) + ' قمری، ' + KZ.esc(e.d) + '</em></span></div>';
    });
    /* عمر امام و امامت */
    h += '<div class="bar bar-life" style="right:' + pos(128) + ';width:' + (55 / span * 100).toFixed(3) + '%"><span>۵۵ سال زندگی</span></div>';
    h += '<div class="bar bar-imamate" style="right:' + pos(148) + ';width:' + (35 / span * 100).toFixed(3) + '%"><span>۳۵ سال امامت</span></div>';
    /* خلفا */
    KZ.caliphs.forEach(function (c, i) {
      h += '<button type="button" class="band band-' + c.id + '" data-i="' + i + '" style="right:' + pos(c.from) + ';width:' + ((c.to - c.from) / span * 100).toFixed(3) + '%" aria-label="' + KZ.esc(c.name) + '، ' + KZ.fa(c.from) + ' تا ' + KZ.fa(c.to) + '"><span>' + (c.to - c.from > 5 ? KZ.esc(c.name) : '') + '</span></button>';
    });
    tl.innerHTML = h;
    /* انتخاب خلیفه */
    var chips = document.createElement('div'); chips.className = 'tabs'; chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'خلفا');
    KZ.caliphs.forEach(function (c, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tab'; b.setAttribute('data-i', i); b.setAttribute('aria-pressed', 'false');
      b.innerHTML = '<span>' + KZ.esc(c.name) + '</span><em>' + KZ.fa(c.from) + ' تا ' + KZ.fa(c.to) + '</em>';
      chips.appendChild(b);
    });
    card.parentNode.insertBefore(chips, card);
    function pick(i) {
      var c = KZ.caliphs[i];
      var ov = Math.max(0, Math.min(c.to, 183) - Math.max(c.from, 148));
      [].forEach.call(chips.children, function (b, k) { b.setAttribute('aria-pressed', k === i); });
      [].forEach.call(tl.querySelectorAll('.band'), function (b, k) { b.classList.toggle('on', k === i); });
      card.innerHTML = '<h3>' + KZ.esc(c.name) + '</h3><p class="cc-years">' + KZ.fa(c.from) + ' تا ' + KZ.fa(c.to) + ' قمری' +
        (ov ? '، هم‌زمان با ' + KZ.fa(ov) + ' سال از امامت امام' : '') + '</p><p>' + KZ.esc(c.text) + '</p>';
      card.classList.remove('in'); void card.offsetWidth; card.classList.add('in');
    }
    chips.addEventListener('click', function (e) { var b = e.target.closest('.tab'); if (b) pick(+b.getAttribute('data-i')); });
    tl.addEventListener('click', function (e) { var b = e.target.closest('.band'); if (b) pick(+b.getAttribute('data-i')); });
    pick(3);
    if ('IntersectionObserver' in window && !KZ.reduced) {
      var o = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { tl.classList.add('in'); o.disconnect(); } }, { threshold: 0.25 });
      o.observe(tl);
    } else tl.classList.add('in');
  })();

  /* ---------- زمانه‌ی عمودی (تلفن و تبلت) ----------
     سه ستون حاشیه، رویدادها با خطِ درجه، و مهری که سالِ نقطه‌ی خوانش را می‌نویسد.
     سال، میان نشانه‌های چیده‌شده درون‌یابی می‌شود تا مهر هنگام پایین رفتن مثل کیلومترشمار بچرخد. */
  (function vtimeline() {
    var root = $('#vtl'); if (!root) return;
    var Y_BIRTH = 128, Y_IMAM = 148, Y_END = 183;
    var cal = KZ.caliphs;
    var evs = KZ.events.concat([{ y: 186, t: 'سقوط برمکیان', d: 'خشم ناگهانی هارون' }]).sort(function (a, b) { return a.y - b.y; });
    function yrs(n) { return n === 1 ? 'یک سال' : KZ.fa(n) + ' سال'; }
    function evHtml(e) {
      var cls = 'vev' + (e.y === Y_IMAM ? ' vev-gold' : '') + (e.y === Y_END ? ' vev-end' : '');
      return '<div class="' + cls + '" data-y="' + e.y + '"><span class="vev-y">' + KZ.fa(e.y) + '</span><div class="vev-t"><b>' + KZ.esc(e.t) + '</b><span>' + KZ.esc(e.d) + '</span></div></div>';
    }
    var h = '<p class="vtl-key" aria-hidden="true"><span><i class="k-life"></i>عمر امام</span><span><i class="k-imam"></i>امامت</span><span><i class="k-cal"></i>خلافت</span></p>';
    h += '<div class="vtl-seal" aria-hidden="true"><div class="vs-y"><b id="vs-y">' + KZ.fa(Y_BIRTH) + '</b><small>قمری</small></div><i class="vs-sep"></i><div class="vs-m"><p class="vs-c" id="vs-c"></p><p class="vs-a" id="vs-a"></p></div></div>';
    h += '<div class="vtl-main"><div class="vtl-spine" aria-hidden="true"><i class="sp sp-life"></i><i class="sp sp-imam"></i>';
    cal.forEach(function (c, i) { h += '<i class="sp sp-c sp-c' + i + '"></i>'; });
    h += '</div><div class="vtl-rail" aria-hidden="true"><i class="vtl-nib"></i></div><div class="vtl-body">';
    evs.filter(function (e) { return e.y < cal[0].from; }).forEach(function (e) { h += evHtml(e); });
    cal.forEach(function (c, i) {
      var d = c.to - c.from, ov = Math.max(0, Math.min(c.to, Y_END) - Math.max(c.from, Y_IMAM));
      var len = yrs(d) + ' خلافت' + (ov ? (ov === d ? '؛ همه‌اش هم‌زمان با امامت امام' : '؛ ' + yrs(ov) + ' از آن هم‌زمان با امامت امام') : '');
      h += '<section class="vch vch-' + i + '" aria-label="' + KZ.esc(c.name) + '"><header class="vch-h"><p class="vch-yrs">' + KZ.fa(c.from) + ' تا ' + KZ.fa(c.to) + ' قمری</p><h3>' + KZ.esc(c.name) + '</h3><p class="vch-len">' + len + '</p><p class="vch-t">' + KZ.esc(c.text) + '</p></header>';
      evs.filter(function (e) { return e.y >= c.from && (e.y < c.to || (i === cal.length - 1 && e.y <= c.to)); }).forEach(function (e) { h += evHtml(e); });
      h += '</section>';
    });
    h += '</div></div>';
    root.innerHTML = h;

    var elY = $('#vs-y'), elC = $('#vs-c'), elA = $('#vs-a');
    var main = $('.vtl-main', root), body = $('.vtl-body', root), chs = [].slice.call(root.querySelectorAll('.vch'));
    var spLife = $('.sp-life', root), spImam = $('.sp-imam', root), spC = [].slice.call(root.querySelectorAll('.sp-c'));
    var anchors = [], chTop = [], bodyEnd = 0, evEl = {};

    function topOf(el) { var t = 0; while (el && el !== main) { t += el.offsetTop; el = el.offsetParent; } return t; }
    function dotY(el) { var n = el.querySelector('.vev-y'); return topOf(n) + n.offsetHeight * 0.52; }
    function box(el, a, b) { el.style.top = a.toFixed(1) + 'px'; el.style.height = Math.max(0, b - a).toFixed(1) + 'px'; }

    function measure() {
      anchors = []; chTop = [];
      [].forEach.call(root.querySelectorAll('.vev'), function (el) {
        var y = +el.getAttribute('data-y'); evEl[y] = el; anchors.push({ t: dotY(el), y: y });
      });
      chs.forEach(function (el, i) { var t = topOf(el.querySelector('.vch-h')); chTop.push(t); anchors.push({ t: t, y: cal[i].from }); });
      bodyEnd = topOf(body) + body.offsetHeight;
      anchors.push({ t: bodyEnd, y: cal[cal.length - 1].to });
      anchors.sort(function (a, b) { return a.t - b.t || a.y - b.y; });
      var tEnd = dotY(evEl[Y_END]);
      box(spLife, dotY(evEl[Y_BIRTH]), tEnd);
      box(spImam, dotY(evEl[Y_IMAM]), tEnd);
      chs.forEach(function (el, i) {
        box(spC[i], chTop[i] + 2, (i < chs.length - 1 ? chTop[i + 1] : bodyEnd) - 3);
      });
    }
    function yearAt(pos) {
      var a = anchors, n = a.length;
      if (!n) return Y_BIRTH;
      if (pos <= a[0].t) return a[0].y;
      if (pos >= a[n - 1].t) return a[n - 1].y;
      for (var i = 0; i < n - 1; i++) {
        if (pos < a[i + 1].t) {
          var span = a[i + 1].t - a[i].t;
          return a[i].y + (span > 0 ? (a[i + 1].y - a[i].y) * (pos - a[i].t) / span : 0);
        }
      }
      return a[n - 1].y;
    }
    function caliphAt(pos) {
      if (pos < chTop[0]) return -1;
      for (var i = chTop.length - 1; i >= 0; i--) if (pos >= chTop[i]) return i;
      return -1;
    }
    function ageText(y) {
      if (y > Y_END) return 'پس از شهادت امام';
      if (y === Y_BIRTH) return 'سال ولادت امام';
      return KZ.fa(y - Y_BIRTH) + ' ساله' + (y >= Y_IMAM ? '، در مقام امامت' : '');
    }

    var raf = 0, lastY = -1, lastC = -2;
    function update() {
      raf = 0;
      var r = root.getBoundingClientRect(), H = window.innerHeight;
      if (r.bottom < -60 || r.top > H + 60 || !anchors.length) return;
      var rm = main.getBoundingClientRect();
      var pos = H * 0.5 - rm.top;
      var p = Math.max(0, Math.min(1, pos / rm.height));
      main.style.setProperty('--p', (p * 100).toFixed(2) + '%');
      var y = Math.floor(yearAt(pos) + 0.001), ci = caliphAt(pos);
      if (y !== lastY) {
        lastY = y; elY.textContent = KZ.fa(y); elA.textContent = ageText(y);
        elY.classList.remove('t'); void elY.offsetWidth; elY.classList.add('t');
      }
      if (ci !== lastC) { lastC = ci; elC.textContent = ci < 0 ? 'سال‌های نخست' : cal[ci].name; }
    }
    function queue() { if (!raf) raf = requestAnimationFrame(update); }
    function remeasure() { measure(); lastY = -1; lastC = -2; queue(); }

    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', remeasure);
    if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(body);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
    remeasure();

    /* ورود به صفحه */
    if ('IntersectionObserver' in window && !KZ.reduced) {
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
      [].forEach.call(root.querySelectorAll('.vev, .vch-h'), function (el) { io.observe(el); });
      root.classList.add('live');
    }
  })();

  /* ---------- چهار زندان ---------- */
  (function prisons() {
    var ol = $('#steps'), sec = $('#prisons');
    ol.innerHTML = KZ.prisons.map(function (p) {
      var who = p.who.map(function (id) {
        var q = KZ.byId[id];
        return '<a class="who" href="#/p/' + id + '" data-go="' + id + '" style="--c:' + KZ.catById[q.cat].color + '"><i class="dot"></i><span>' + KZ.esc(q.short) + '</span></a>';
      }).join('');
      return '<li class="step"><span class="st-no">' + KZ.fa(p.n) + '</span><div class="st-card"><h3>' + KZ.esc(p.name) + '</h3><p>' + KZ.esc(p.text) + '</p>' + (who ? '<div class="st-who">' + who + '</div>' : '') + '</div></li>';
    }).join('');
    ol.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-go]'); if (!a) return; e.preventDefault();
      var r = a.getBoundingClientRect(); KZ.openDossier(a.getAttribute('data-go'), { x: r.left + r.width / 2, y: r.top + r.height / 2, el: a });
    });
    var steps = [].slice.call(ol.children);
    if ('IntersectionObserver' in window && !KZ.reduced) {
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (e) { if (e.isIntersecting) e.target.classList.add('lit'); });
      }, { rootMargin: '0px 0px -30% 0px', threshold: 0.2 });
      steps.forEach(function (s) { io.observe(s); });
    } else steps.forEach(function (s) { s.classList.add('lit'); });

    /* تاریکی تدریجی با پیشروی در بخش */
    var tick = false;
    function upd() {
      tick = false;
      var r = sec.getBoundingClientRect(), vh = window.innerHeight;
      var p = KZ.clamp((vh * 0.55 - r.top) / (r.height - vh * 0.1), 0, 1);
      sec.style.setProperty('--p', p.toFixed(3));
    }
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
    window.addEventListener('resize', upd); upd();
  })();

  /* ---------- فهرست و جست‌وجو ---------- */
  (function index() {
    var box = $('#groups'), q = $('#q'), cnt = $('#finder-count');
    var html = '';
    KZ.ordered.forEach(function (list, i) {
      var c = KZ.cats[i];
      html += '<section class="grp" data-cat="' + c.id + '" style="--c:' + c.color + '"><header class="grp-h"><span class="grp-orb' + (c.ring ? ' ring' : '') + '"></span><h3>' + KZ.esc(c.name) + '</h3><p>' + KZ.esc(c.note) + '</p></header><ul class="rows">';
      list.forEach(function (p) {
        html += '<li data-q="' + KZ.esc(norm(p.name + ' ' + p.short + ' ' + p.tag + ' ' + p.life)) + '"><a class="row" href="#/p/' + p.id + '" data-go="' + p.id + '"><span class="r-no">' + KZ.noLabel(p) + '</span><span class="r-main"><b>' + KZ.esc(p.name) + '</b><small>' + KZ.esc(p.tag) + '</small></span></a></li>';
      });
      html += '</ul></section>';
    });
    box.innerHTML = html;
    box.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-go]'); if (!a) return; e.preventDefault();
      var r = a.getBoundingClientRect();
      KZ.openDossier(a.getAttribute('data-go'), { x: Math.min(Math.max(e.clientX, 0), innerWidth), y: r.top + r.height / 2, el: a });
    });
    function norm(s) {
      return s.replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[ً-ٰٟ‌‏‎]/g, '')
        .replace(/ۀ/g, 'ه').replace(/[ةۃ]/g, 'ه').replace(/[أإآ]/g, 'ا').replace(/\s+/g, ' ').toLowerCase().trim();
    }
    var rows = [].slice.call(box.querySelectorAll('li')), grps = [].slice.call(box.querySelectorAll('.grp'));
    function filter() {
      var s = norm(q.value), n = 0;
      rows.forEach(function (li) { var ok = !s || li.getAttribute('data-q').indexOf(s) > -1; li.hidden = !ok; if (ok) n++; });
      grps.forEach(function (g) { g.hidden = !g.querySelector('li:not([hidden])'); });
      cnt.textContent = s ? (n ? KZ.fa(n) + ' نتیجه' : 'نتیجه‌ای پیدا نشد. بخشی از نام را بنویسید، مثلاً «هشام».') : '';
    }
    q.addEventListener('input', filter);
  })();

  /* ---------- پیوندهای درون‌متنی در همه‌جا ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a.xref'); if (!a || a.closest('#dossier')) return;
    e.preventDefault(); KZ.openDossier(a.getAttribute('data-go'), { x: e.clientX, y: e.clientY, el: a });
  });

  /* ---------- مسیریابی با hash ---------- */
  function route() {
    var h = location.hash, m = h.match(/^#\/p\/([a-z-]+)/);
    if (m && KZ.byId[m[1]]) KZ.openDossier(m[1], null);
    else if (/^#\/imam/.test(h)) KZ.openDossier('imam', null);
    else if (KZ.dossierIsOpen()) KZ.closeDossier();
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('popstate', route);
  window.addEventListener('kz-route', route);
  route();
})();
