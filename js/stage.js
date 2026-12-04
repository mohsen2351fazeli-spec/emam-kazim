/* ==========================================================================
   منظومه‌ی سه‌بعدی، به شیوه‌ی نسخه‌ی خطی
   موتور کوچک و مستقل: دوربین با چرخش/زوم، پرسپکتیو، مدارهای شیب‌دار در فضا، مرتب‌سازی عمقی.
   مدارها با «قلم» روی کاغذ کشیده می‌شوند؛ سمتِ دور از ستاره‌ی هر سیاره هاشور می‌خورد.
   ========================================================================== */
(function () {
  'use strict';

  var cats = KZ.cats, TAU = Math.PI * 2;
  var hero = document.getElementById('sky');
  var canvas = document.getElementById('sky-canvas');
  var ctx = canvas.getContext('2d');
  var stage = document.getElementById('stage');
  var sunEl = document.getElementById('sun');
  var sunHit = document.getElementById('sun-hit');
  var tip = document.getElementById('tip');
  var tipB = tip.querySelector('b'), tipS = tip.querySelector('span');
  var uiEl = document.getElementById('hero-ui');
  var textEl = hero.querySelector('.hero-text');
  var headerEl = document.getElementById('top');

  /* ---------- پارامترهای فضا ---------- */
  var RAD = [0.30, 0.43, 0.55, 0.66, 0.77, 0.88, 1.0];      // شعاع مدارها (بیرونی‌ترین = ۱)
  var INC = [0.02, 0.09, -0.12, 0.15, -0.08, 0.19, -0.16];  // شیب هر مدار نسبت به صفحه‌ی افق
  var NODE = [0.0, 0.9, 2.2, 3.4, 4.5, 5.6, 1.6];           // جهت محور شیب
  var PERIOD = [95, 135, 185, 235, 290, 330, 420];          // ثانیه برای یک دور
  var OFFS = [0.3, 1.1, 2.0, 0.6, 1.7, 2.6, 0.9];
  var D = 4.4;                                              // فاصله‌ی دوربین، برای پرسپکتیو
  var SEG = 180, NTICK = 72, NBIN = 6;

  var RC = RAD.map(function (_, i) {
    return { cn: Math.cos(NODE[i]), sn: Math.sin(NODE[i]), ci: Math.cos(INC[i]), si: Math.sin(INC[i]) };
  });

  /* ---------- حالت دوربین ---------- */
  var cam = { yaw: 0.35, elev: 0.46, zoom: 1, vyaw: 0, goal: null, idle: 0 };
  var camDef = { yaw: 0.35, elev: 0.46, zoom: 1 };
  var cy_ = 0, sy_ = 0, cp_ = 1, sp_ = 0;   // cos/sin
  var W = 0, H = 0, DPR = 1, cx = 0, cyc = 0, baseK = 400, K = 400;

  function setTrig() {
    cy_ = Math.cos(cam.yaw); sy_ = Math.sin(cam.yaw);
    cp_ = Math.cos(cam.elev); sp_ = Math.sin(cam.elev);
  }
  /* جهان → فضای دوربین؛ out: x,y,z (z مثبت = نزدیک‌تر) */
  function view(x, y, z, o) {
    var x1 = x * cy_ + z * sy_, z1 = -x * sy_ + z * cy_;
    o.x = x1; o.y = y * cp_ - z1 * sp_; o.z = y * sp_ + z1 * cp_;
  }
  function proj(x, y, z, o) {
    view(x, y, z, o);
    var s = D / (D - o.z);
    o.s = s; o.n = o.z;
    o.sx = cx + o.x * s * K; o.sy = cyc - o.y * s * K;
  }
  /* نقطه‌ای روی مدار i با شعاع r و زاویه a، در مختصات جهان */
  function ringPt(i, r, a, o) {
    var c = RC[i], x = r * Math.cos(a), y = 0, z = r * Math.sin(a), t;
    t = x * c.cn - z * c.sn; z = x * c.sn + z * c.cn; x = t;          // Ry(-Ω)
    t = y * c.ci - z * c.si; z = y * c.si + z * c.ci; y = t;          // Rx(inc)
    t = x * c.cn + z * c.sn; z = -x * c.sn + z * c.cn; x = t;         // Ry(Ω)
    o.x = x; o.y = y; o.z = z;
  }

  /* ---------- ساخت سیاره‌ها ---------- */
  var planets = [], byId = {};
  var counts = cats.map(function (c) { return KZ.ordered[cats.indexOf(c)].length; });

  KZ.ordered.forEach(function (list, ring) {
    var cat = cats[ring];
    list.forEach(function (p, j) {
      var el = document.createElement('button');
      el.type = 'button';
      el.className = 'pl pl-' + cat.id;
      el.setAttribute('data-id', p.id);
      el.style.setProperty('--c', cat.color);
      el.style.setProperty('--cd', KZ.shade(cat.color, 0.42));
      el.setAttribute('aria-label', p.name + '، ' + cat.name + '. ' + p.tag);
      el.innerHTML =
        '<span class="pl-body"><i class="pl-shade"></i><i class="pl-night"></i></span>' +
        (cat.ring ? '<span class="pl-ring"></span>' : '') +
        '<span class="pl-name">' + KZ.esc(p.short) + '</span>';
      stage.appendChild(el);
      var obj = {
        p: p, ring: ring, cat: cat, el: el,
        th0: OFFS[ring] + (j / list.length) * TAU,
        w: (TAU / PERIOD[ring]) * (cat.retro ? -1 : 1),
        ph: j * 1.7 + ring,
        t0: 1.15 + ring * 0.2 + j * 0.035,
        sc: catScale(cat),
        vis: 1, visT: 1, rf: 0, shadeA: 0, lastZ: -1,
        sx: 0, sy: 0, n: 0, s: 1, hot: false,
        v: { x: 0, y: 0, z: 0, s: 1, n: 0, sx: 0, sy: 0 }
      };
      planets.push(obj); byId[p.id] = obj;
    });
  });
  function catScale(c) { return c.id === 'ejma' ? 1.12 : c.id === 'foe' ? 1.0 : c.id === 'house' ? 0.95 : 1; }

  /* رنگ قلم هر مدار: ترکیب مرکب و رنگدانه‌ی همان گروه */
  var INK = [42, 32, 23];
  function pen(hex, k) {
    var h = hex.replace('#', ''), c = [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); });
    return c.map(function (v, i) { return Math.round(INK[i] * (1 - k) + v * k); }).join(',');
  }
  var PEN = cats.map(function (c) { return pen(c.color, 0.42); });
  var PEN_ON = cats.map(function (c) { return pen(c.color, 0.9); });

  /* ---------- اندازه و برازش ---------- */
  function fit() {
    W = hero.clientWidth; H = hero.clientHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';

    var narrow = W < 760;
    camDef.elev = narrow ? 1.0 : (W < 1100 ? (H > W * 1.05 ? 0.95 : 0.56) : 0.47);
    if (!cam.touched) { cam.elev = camDef.elev; cam.yaw = camDef.yaw; }

    var hh = headerEl ? headerEl.offsetHeight : 64;
    var safeT = Math.max(hh + 16, textEl.offsetTop + textEl.offsetHeight + 10);
    var safeB = H - uiEl.offsetHeight - 62;
    if (safeB - safeT < 220) safeB = safeT + 220;

    /* پوشش دایره‌ی بیرونی در حالت پیش‌فرض، با k=۱ */
    var save = { yaw: cam.yaw, elev: cam.elev }, o = {};
    cam.yaw = camDef.yaw; cam.elev = camDef.elev; setTrig();
    var K1 = K; K = 1; cx = 0; cyc = 0;
    var mx = 0, ymin = 1e9, ymax = -1e9, q = { x: 0, y: 0, z: 0 };
    for (var a = 0; a < TAU; a += 0.05) {
      ringPt(6, 1.06, a, q); proj(q.x, q.y, q.z, o);
      mx = Math.max(mx, Math.abs(o.sx)); ymin = Math.min(ymin, o.sy); ymax = Math.max(ymax, o.sy);
    }
    K = K1; cam.yaw = save.yaw; cam.elev = save.elev; setTrig();
    baseK = Math.min((W / 2 - (narrow ? 22 : 46)) / mx, (safeB - safeT) / (ymax - ymin));
    cx = W / 2;
    cyc = (safeT + safeB) / 2 - ((ymin + ymax) / 2) * baseK;
    sizeUnit = KZ.clamp(0.62 + 0.38 * (baseK / 520), 0.62, 1.2);
  }
  var sizeUnit = 1;

  /* ---------- وضعیت ---------- */
  var simT = 0, tScale = 1, tScaleT = 1, introT = KZ.reduced ? 99 : 0, last = 0;
  var hoverPl = null, focusPl = null, activeCat = null, activeConst = null, namesOn = false;
  var visible = true, paused = false, running = false;
  var dragging = false, justDragged = false;
  var tmp = { x: 0, y: 0, z: 0 }, tmp2 = { x: 0, y: 0, z: 0, s: 1, n: 0, sx: 0, sy: 0 };
  var sunP = { sx: 0, sy: 0, s: 1 };
  var sunPl = { p: { id: 'imam', name: KZ.imam.name, tag: KZ.imam.tag + '، ستاره‌ی منظومه' }, cat: { color: '#b0832f' }, el: sunEl, v: sunP, sc: 4, hot: false };

  function memberSet() {
    if (activeCat) return function (p) { return p.cat === activeCat; };
    if (activeConst) {
      var c = KZ.constellations.filter(function (x) { return x.id === activeConst; })[0];
      return function (p) { return c.members.indexOf(p.id) > -1; };
    }
    return null;
  }

  /* ---------- حلقه‌ی اصلی ---------- */
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    if (!visible || paused) { last = now; return; }
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;

    introT += dt;
    /* سرعت زمان: هنگام نشان دادن یک سیاره آرام می‌شود */
    tScaleT = KZ.reduced ? 0 : ((hoverPl || focusPl) ? 0.06 : 1);
    tScale += (tScaleT - tScale) * (1 - Math.exp(-4 * dt));
    simT += dt * tScale;

    /* دوربین */
    if (cam.goal) {
      var f = 1 - Math.exp(-5 * dt);
      cam.yaw += (cam.goal.yaw - cam.yaw) * f;
      cam.elev += (cam.goal.elev - cam.elev) * f;
      cam.zoom += (cam.goal.zoom - cam.zoom) * f;
      if (Math.abs(cam.goal.yaw - cam.yaw) + Math.abs(cam.goal.elev - cam.elev) + Math.abs(cam.goal.zoom - cam.zoom) < 0.002) cam.goal = null;
    }
    if (!dragging) {
      cam.yaw += cam.vyaw * dt; cam.vyaw *= Math.exp(-2.6 * dt);
      cam.idle += dt;
      if (cam.idle > 2.5 && !KZ.reduced) cam.yaw += 0.045 * dt * (hoverPl || focusPl ? 0.15 : 1);
    }
    cam.elev = KZ.clamp(cam.elev, 0.10, 1.38);
    cam.zoom = KZ.clamp(cam.zoom, 0.7, 2.4);
    K = baseK * cam.zoom;
    setTrig();

    /* ستاره */
    proj(0, 0, 0, tmp2); sunP.sx = tmp2.sx; sunP.sy = tmp2.sy;

    /* سیاره‌ها: مکان سه‌بعدی */
    var inSet = memberSet();
    for (var i = 0; i < planets.length; i++) {
      var pl = planets[i];
      var rt = KZ.clamp((introT - pl.t0) / 1.7, 0, 1);
      pl.rf = KZ.ease.out(rt);
      var th = pl.th0 + pl.w * simT;
      var r = RAD[pl.ring] * pl.rf, yj = 0;
      if (pl.cat.wobble) { r *= 1 + 0.09 * Math.sin(2 * th + pl.ph); th += 0.1 * Math.sin(0.5 * simT + pl.ph); yj = 0.03 * Math.sin(3 * th + pl.ph); }
      ringPt(pl.ring, r, th, tmp);
      tmp.y += yj;
      proj(tmp.x, tmp.y, tmp.z, pl.v);
      pl.wx = tmp.x; pl.wy = tmp.y; pl.wz = tmp.z; pl.rr = r;
      pl.visT = inSet ? (inSet(pl.p) ? 1 : 0.14) : 1;
      pl.vis += (pl.visT - pl.vis) * (1 - Math.exp(-7 * dt));
    }

    drawCanvas(now / 1000, inSet);
    updateDom(dt);
    updateTip();
  }

  /* ---------- بوم: مدارها (قلم‌نی روی کاغذ) و صورت فلکی ---------- */
  function drawCanvas(t, inSet) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    var o = tmp2, q2 = { x: 0, y: 0, z: 0 };
    for (var ring = 0; ring < RAD.length; ring++) {
      var cat = cats[ring];
      var rp = KZ.ease.inOut(KZ.clamp((introT - (0.75 + ring * 0.16)) / 1.3, 0, 1));
      if (rp <= 0) continue;
      var lim = rp * TAU;
      var isOn = activeCat === cat.id;
      var on = inSet ? (isOn ? 1 : activeConst ? 0.55 : 0.28) : 1;
      var radii = ring === 6 ? [RAD[6], RAD[6] + 0.045] : [RAD[ring]];
      var rgb = isOn ? PEN_ON[ring] : PEN[ring];

      for (var ri = 0; ri < radii.length; ri++) {
        var paths = [];
        for (var b = 0; b < NBIN; b++) paths.push(new Path2D());
        var px = 0, py = 0, pn = 0, has = false;
        for (var sI = 0; sI <= SEG; sI++) {
          var ang = sI / SEG * TAU;
          if (ang > lim) break;
          ringPt(ring, radii[ri], ang, q2); proj(q2.x, q2.y, q2.z, o);
          if (has) {
            var bi = binOf((o.n + pn) / 2);
            paths[bi].moveTo(px, py); paths[bi].lineTo(o.sx, o.sy);
          }
          px = o.sx; py = o.sy; pn = o.n; has = true;
        }
        for (var bb = 0; bb < NBIN; bb++) {
          var dz = (bb + 0.5) / NBIN;                 /* ۰ = دور، ۱ = نزدیک */
          ctx.setLineDash(cat.wobble ? [4, 6] : []);
          ctx.strokeStyle = 'rgba(' + rgb + ',' + ((0.26 + 0.7 * dz) * on * (ri ? 0.8 : 1)).toFixed(3) + ')';
          ctx.lineWidth = (0.65 + 0.75 * dz) * (isOn ? 1.5 : 1) * (ri ? 0.75 : 1);
          ctx.stroke(paths[bb]);
        }
      }
      ctx.setLineDash([]);

      /* لبه‌ی بیرونی مثل اسطرلاب: نوار درجه‌بندی میان دو خط */
      if (ring === 6) {
        var tp = [];
        for (var bt0 = 0; bt0 < NBIN; bt0++) tp.push(new Path2D());
        for (var tI = 0; tI < NTICK; tI++) {
          var ta = tI / NTICK * TAU;
          if (ta > lim) break;
          var big = tI % 6 === 0, r1 = RAD[6], r2 = RAD[6] + (big ? 0.045 : 0.02);
          ringPt(6, r1, ta, q2); proj(q2.x, q2.y, q2.z, o);
          var x1 = o.sx, y1 = o.sy, n1 = o.n;
          ringPt(6, r2, ta, q2); proj(q2.x, q2.y, q2.z, o);
          var bt = binOf((n1 + o.n) / 2);
          tp[bt].moveTo(x1, y1); tp[bt].lineTo(o.sx, o.sy);
        }
        ctx.lineWidth = 0.8;
        for (var bk = 0; bk < NBIN; bk++) {
          ctx.strokeStyle = 'rgba(' + rgb + ',' + ((0.22 + 0.6 * (bk + 0.5) / NBIN) * on).toFixed(3) + ')';
          ctx.stroke(tp[bk]);
        }
      }
    }
    ctx.setLineDash([]);

    /* صورت فلکی: ریسمان زر با نقطه‌چین مرکب روی آن */
    if (activeConst) {
      var c = KZ.constellations.filter(function (x) { return x.id === activeConst; })[0];
      var pts = c.members.map(function (id) { return byId[id]; });
      ctx.beginPath();
      pts.forEach(function (pl, k) { if (k) ctx.lineTo(pl.v.sx, pl.v.sy); else ctx.moveTo(pl.v.sx, pl.v.sy); });
      ctx.strokeStyle = 'rgba(201,154,46,0.6)'; ctx.lineWidth = 6; ctx.stroke();
      ctx.setLineDash([1.5, 6]); ctx.lineDashOffset = -t * 9;
      ctx.strokeStyle = 'rgba(42,32,23,0.95)'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.setLineDash([]); ctx.lineDashOffset = 0;
    }
  }
  function binOf(n) { return Math.min(NBIN - 1, Math.max(0, Math.floor((n + 1) / 2 * NBIN))); }

  /* ---------- DOM: ستاره و سیاره‌ها ---------- */
  function updateDom() {
    var ss = K * 0.0015 * KZ.clamp(introT - 0.1, 0, 1.0) * (0.55 + 0.45 * KZ.ease.out(KZ.clamp(introT / 1.4, 0, 1)));
    sunEl.style.transform = 'translate3d(' + (sunP.sx - 100) + 'px,' + (sunP.sy - 100) + 'px,0) scale(' + ss.toFixed(4) + ')';

    for (var i = 0; i < planets.length; i++) {
      var pl = planets[i], v = pl.v;
      var sc = sizeUnit * v.s * pl.sc * (0.25 + 0.75 * pl.rf) * (pl.hot ? 1.3 : 1);
      pl.el.style.transform = 'translate3d(' + (v.sx - 22).toFixed(1) + 'px,' + (v.sy - 22).toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
      var z = 5000 + Math.round(v.n * 1000) + (pl.hot ? 400 : 0);
      if (z !== pl.lastZ) { pl.el.style.zIndex = z; pl.lastZ = z; }
      var depthF = 0.62 + 0.38 * KZ.clamp((v.n + 1) / 1.7, 0, 1);
      var shown = pl.vis * KZ.clamp(pl.rf * 2, 0, 1);
      pl.el.style.opacity = (depthF * shown).toFixed(3);
      /* نام: فقط سیاره‌های نیمه‌ی جلویی (پایین‌تر از ستاره)؛ با دکمه‌ی «نام‌ها» همه */
      var fr = (v.sy - sunP.sy) / (K * 0.45), edge = (v.sx < 56 || v.sx > W - 56) ? 0 : 1;
      pl.el.style.setProperty('--na', (KZ.clamp((fr - 0.3) / 0.2, 0, 1) * shown * edge).toFixed(2));

      /* نور: جهت ستاره در فضای دوربین */
      var L = tmp; view(-pl.wx, -pl.wy, -pl.wz, L);
      var len = Math.sqrt(L.x * L.x + L.y * L.y + L.z * L.z) || 1;
      var lx = L.x / len, ly = L.y / len, lz = L.z / len;
      var ang = Math.atan2(-ly, lx) * 180 / Math.PI + 90;
      var lit = KZ.clamp(0.5 + 0.5 * lz, 0, 1);
      var parts = pl.el.firstChild.children;
      parts[0].style.transform = 'rotate(' + ang.toFixed(1) + 'deg)';
      parts[0].style.opacity = (0.3 + 0.7 * lit).toFixed(2);
      parts[1].style.opacity = ((1 - lit) * 0.88).toFixed(2);
    }
  }

  var tipW = 0, tipH = 0;
  function updateTip() {
    var pl = hoverPl || focusPl;
    if (!pl) { if (tip.classList.contains('on')) tip.classList.remove('on'); return; }
    if (tip.getAttribute('data-id') !== pl.p.id) {
      tip.setAttribute('data-id', pl.p.id);
      tipB.textContent = pl.p.name; tipS.textContent = pl.p.tag;
      tip.style.setProperty('--c', pl.cat.color);
      tipW = tip.offsetWidth; tipH = tip.offsetHeight;
    }
    tip.classList.add('on');
    var tw = tipW, th = tipH;
    var rad = 15 * sizeUnit * pl.v.s * pl.sc * 1.3;
    var x = KZ.clamp(pl.v.sx - tw / 2, 8, W - tw - 8);
    var y = pl.v.sy - rad - th - 10;
    if (y < 72) y = pl.v.sy + rad + 12;
    tip.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
  }

  /* ---------- رویدادها: سیاره‌ها ---------- */
  planets.forEach(function (pl) {
    var el = pl.el;
    el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !dragging) { hoverPl = pl; setHot(pl, true); } });
    el.addEventListener('pointerleave', function () { if (hoverPl === pl) hoverPl = null; if (focusPl !== pl) setHot(pl, false); });
    el.addEventListener('focus', function () { focusPl = pl; setHot(pl, true); });
    el.addEventListener('blur', function () { if (focusPl === pl) focusPl = null; if (hoverPl !== pl) setHot(pl, false); });
    el.addEventListener('click', function () {
      KZ.openDossier(pl.p.id, { x: hero.getBoundingClientRect().left + pl.v.sx, y: hero.getBoundingClientRect().top + pl.v.sy, el: el });
    });
  });
  function setHot(pl, on) { pl.hot = on; pl.el.classList.toggle('hot', on); }

  sunHit.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !dragging) { hoverPl = sunPl; setHot(sunPl, true); } });
  sunHit.addEventListener('pointerleave', function () { if (hoverPl === sunPl) hoverPl = null; if (focusPl !== sunPl) setHot(sunPl, false); });
  sunHit.addEventListener('focus', function () { focusPl = sunPl; setHot(sunPl, true); });
  sunHit.addEventListener('blur', function () { if (focusPl === sunPl) focusPl = null; if (hoverPl !== sunPl) setHot(sunPl, false); });
  sunHit.addEventListener('click', function () {
    var r = hero.getBoundingClientRect();
    KZ.openDossier('imam', { x: r.left + sunP.sx, y: r.top + sunP.sy, el: sunHit });
  });

  /* ---------- رویدادها: چرخاندن دوربین ---------- */
  var pointers = {}, pinch0 = 0, zoom0 = 1, downX = 0, downY = 0, lastX = 0, lastY = 0, lastT = 0, isTouch = false;
  stage.addEventListener('pointerdown', function (e) {
    if (e.button && e.button !== 0) return;
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    downX = lastX = e.clientX; downY = lastY = e.clientY; lastT = performance.now();
    isTouch = e.pointerType === 'touch';
    cam.goal = null; cam.vyaw = 0; cam.idle = 0;
    var ids = Object.keys(pointers);
    if (ids.length === 2) { pinch0 = pdist(); zoom0 = cam.zoom; }
  });
  stage.addEventListener('pointermove', function (e) {
    if (!pointers[e.pointerId]) return;
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(pointers);
    if (ids.length === 2) {
      if (pinch0) { cam.zoom = KZ.clamp(zoom0 * pdist() / pinch0, 0.7, 2.4); cam.touched = true; }
      return;
    }
    var dx = e.clientX - lastX, dy = e.clientY - lastY;
    if (!dragging) {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) < 6) return;
      dragging = true; hero.classList.add('dragging');
      try { stage.setPointerCapture(e.pointerId); } catch (_) { }
      if (hoverPl) { setHot(hoverPl, false); hoverPl = null; }
      dx = e.clientX - downX; dy = e.clientY - downY;
    }
    var now = performance.now(), dtm = Math.max(8, now - lastT);
    cam.yaw += dx * 0.0062;
    if (!isTouch) cam.elev += dy * 0.0046;
    cam.vyaw = KZ.clamp(dx * 0.0062 / (dtm / 1000), -4, 4) * 0.8;
    cam.touched = true; cam.idle = 0;
    lastX = e.clientX; lastY = e.clientY; lastT = now;
  });
  function endPtr(e) {
    delete pointers[e.pointerId];
    if (Object.keys(pointers).length < 2) pinch0 = 0;
    if (!Object.keys(pointers).length && dragging) {
      dragging = false; justDragged = true; hero.classList.remove('dragging');
      setTimeout(function () { justDragged = false; }, 60);
    }
  }
  stage.addEventListener('pointerup', endPtr);
  stage.addEventListener('pointercancel', endPtr);
  stage.addEventListener('click', function (e) { if (justDragged) { e.stopPropagation(); e.preventDefault(); } }, true);
  function pdist() { var k = Object.keys(pointers); var a = pointers[k[0]], b = pointers[k[1]]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; }

  stage.addEventListener('wheel', function (e) {
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); cam.goal = null; cam.zoom = KZ.clamp(cam.zoom * Math.exp(-e.deltaY * 0.01), 0.7, 2.4); cam.touched = true; cam.idle = 0; }
  }, { passive: false });
  stage.addEventListener('dblclick', function (e) { if (e.target === stage) reset(); });

  hero.addEventListener('keydown', function (e) {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    var k = e.key, used = true;
    if (k === 'ArrowLeft') cam.yaw -= 0.12;
    else if (k === 'ArrowRight') cam.yaw += 0.12;
    else if (k === 'ArrowUp') cam.elev -= 0.08;
    else if (k === 'ArrowDown') cam.elev += 0.08;
    else if (k === '+' || k === '=') cam.zoom *= 1.12;
    else if (k === '-' || k === '_') cam.zoom /= 1.12;
    else if (k === '0') reset();
    else used = false;
    if (used) { cam.touched = true; cam.idle = 0; cam.goal = null; if (k.indexOf('Arrow') === 0) e.preventDefault(); }
  });

  function reset() { cam.goal = { yaw: camDef.yaw, elev: camDef.elev, zoom: 1 }; cam.touched = false; cam.vyaw = 0; }
  document.getElementById('btn-reset').addEventListener('click', reset);
  document.getElementById('btn-zoom-in').addEventListener('click', function () { cam.goal = null; cam.zoom *= 1.2; cam.touched = true; });
  document.getElementById('btn-zoom-out').addEventListener('click', function () { cam.goal = null; cam.zoom /= 1.2; cam.touched = true; });
  var btnNames = document.getElementById('btn-names');
  btnNames.addEventListener('click', function () {
    namesOn = !namesOn; hero.classList.toggle('names-on', namesOn); btnNames.setAttribute('aria-pressed', namesOn);
  });

  /* ---------- راهنمای مدارها و صورت‌های فلکی ---------- */
  var catBox = document.getElementById('cat-chips'), constBox = document.getElementById('const-chips'), caption = document.getElementById('const-caption');
  cats.forEach(function (c, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'key-i'; b.style.setProperty('--c', c.color); b.setAttribute('data-cat', c.id);
    b.setAttribute('aria-pressed', 'false'); b.title = c.note;
    b.innerHTML = '<i class="kd kd-' + c.id + '"></i><span>' + KZ.esc(c.name) + '</span><em>' + KZ.fa(counts[i]) + '</em>';
    b.addEventListener('click', function () { setCat(activeCat === c.id ? null : c.id); });
    catBox.appendChild(b);
  });
  KZ.constellations.forEach(function (c) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'star-i'; b.setAttribute('data-const', c.id); b.setAttribute('aria-pressed', 'false');
    b.innerHTML = '<span>' + KZ.esc(c.name) + '</span>';
    b.addEventListener('click', function () { setConst(activeConst === c.id ? null : c.id); });
    constBox.appendChild(b);
  });
  function syncChips() {
    [].forEach.call(catBox.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-cat') === activeCat); });
    [].forEach.call(constBox.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-const') === activeConst); });
    planets.forEach(function (pl) { pl.el.classList.toggle('member', !!(activeConst && memberSet()(pl.p))); });
    if (activeConst) {
      var c = KZ.constellations.filter(function (x) { return x.id === activeConst; })[0];
      caption.innerHTML = '<strong>' + KZ.esc(c.name) + '</strong> ' + KZ.esc(c.blurb) + ' <span class="cc-n">' + KZ.fa(c.members.length) + ' نفر</span>';
      caption.classList.add('on');
    } else if (activeCat) {
      var k = KZ.catById[activeCat];
      caption.innerHTML = '<strong>' + KZ.esc(k.name) + '</strong> ' + KZ.esc(k.note) + '.';
      caption.classList.add('on');
    } else { caption.classList.remove('on'); caption.textContent = ''; }
    hero.classList.toggle('filtered', !!(activeCat || activeConst));
  }
  function setCat(id) { activeCat = id; activeConst = null; syncChips(); }
  function setConst(id) { activeConst = id; activeCat = null; syncChips(); }

  /* ---------- راه‌اندازی ---------- */
  function start() {
    if (running) return; running = true; last = performance.now(); requestAnimationFrame(frame);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }, { threshold: 0 }).observe(hero);
  }
  if ('ResizeObserver' in window) {
    var rt; new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(fit, 60); }).observe(hero);
  } else window.addEventListener('resize', fit);
  document.fonts && document.fonts.ready.then(fit);

  fit(); setTrig(); start();

  KZ.stage = {
    setCat: setCat, setConst: setConst, reset: reset,
    pause: function (v) { paused = v; if (!v) last = performance.now(); },
    pos: function (id) {
      var pl = byId[id]; if (!pl) return null;
      var r = hero.getBoundingClientRect(); return { x: r.left + pl.v.sx, y: r.top + pl.v.sy, el: pl.el };
    },
    el: function (id) { return byId[id] ? byId[id].el : null; },
    constellationsOf: function (id) {
      return KZ.constellations.filter(function (c) { return c.members.indexOf(id) > -1; });
    }
  };
})();
