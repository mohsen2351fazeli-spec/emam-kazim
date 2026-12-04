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

  /* ---------- پنج پرتو ---------- */
  (function rays() {
    var sec = KZ.imam.sections.filter(function (s) { return s.t === 'اقدام‌های راهبردی'; })[0];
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
      var lx = 50 + Math.cos(a) * 47, ly = 50 + Math.sin(a) * 45;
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
