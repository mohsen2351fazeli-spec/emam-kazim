/* ابزارهای مشترک */
(function () {
  'use strict';

  KZ.byId = {};
  KZ.people.forEach(function (p) { KZ.byId[p.id] = p; });
  KZ.byId.imam = KZ.imam;

  KZ.catById = {};
  KZ.cats.forEach(function (c) { KZ.catById[c.id] = c; });
  KZ.catById.imam = { id: 'imam', name: 'ستاره‌ی منظومه', color: '#b0832f', note: '' };

  KZ.reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  KZ.esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };

  /* تیره‌کردن یک رنگ هگز */
  KZ.shade = function (hex, f) {
    var h = hex.replace('#', '');
    var r = parseInt(h.substr(0, 2), 16), g = parseInt(h.substr(2, 2), 16), b = parseInt(h.substr(4, 2), 16);
    function m(v) { return Math.max(0, Math.min(255, Math.round(v * f))); }
    return 'rgb(' + m(r) + ',' + m(g) + ',' + m(b) + ')';
  };
  KZ.rgba = function (hex, a) {
    var h = hex.replace('#', '');
    return 'rgba(' + parseInt(h.substr(0, 2), 16) + ',' + parseInt(h.substr(2, 2), 16) + ',' + parseInt(h.substr(4, 2), 16) + ',' + a + ')';
  };

  /* **درشت** و [[id|پیوند]] */
  KZ.rich = function (s) {
    var out = KZ.esc(s);
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/\[\[([a-z-]+)\|([^\]]+)\]\]/g, function (m, id, t) {
      var p = KZ.byId[id];
      if (!p) return t;
      var c = KZ.catById[p.cat].color;
      return '<a class="xref" href="#/p/' + id + '" data-go="' + id + '" style="--c:' + c + '">' + t + '</a>';
    });
    return out;
  };

  KZ.ease = {
    out: function (t) { return 1 - Math.pow(1 - t, 3); },
    inOut: function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    soft: function (t) { /* مثل cubic-bezier(.2,.7,.2,1) به‌صورت تقریبی */ return 1 - Math.pow(1 - t, 4); }
  };
  KZ.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  /* شماره‌ی نمایشی در مقاله */
  KZ.noLabel = function (p) { return p.noLabel || KZ.fa(p.no); };

  /* ترتیب فهرست‌ها: به ترتیب مدار، سپس شماره‌ی مقاله */
  KZ.ordered = KZ.cats.map(function (c) {
    return KZ.people.filter(function (p) { return p.cat === c.id; });
  });
  KZ.flat = [].concat.apply([], KZ.ordered);

  KZ.isNarrow = function () { return window.innerWidth < 900; };
})();
