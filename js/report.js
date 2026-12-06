/* The report: everything that is not the map.

   Three jobs. It moves the chapter rail as you scroll, it brings each section
   in once, and it renders the organisation index with its filters.

   Motion is here rather than in app.js because it is one decision: 140 to
   240ms, one curve, and nothing at all when the reader has asked for no
   animation. Every effect below checks that first and then does nothing.      */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var STILL = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var D = null;
  var filter = 'all';

  var FILTERS = [
    { key: 'all',        label: 'All',              test: function () { return true; } },
    { key: 'africa',     label: 'Works in Africa', test: function (o) { return o.af.length > 0; } },
    { key: 'commercial', label: 'Commercial',       test: function (o) { return o.sector === 'Commercial'; } },
    { key: 'public',     label: 'NGO and government',      test: function (o) { return o.sector !== 'Commercial'; } }
  ];

  var SECTOR_ICON = { Commercial: 'commercial', NGO: 'ngo', Government: 'government' };
  var PIN_LABEL = 'The only organisation in the sample headquartered in Africa';

  /* ---- reveals ---------------------------------------------------------- */

  function reveals() {
    var items = all('.reveal');
    if (STILL || !window.IntersectionObserver) {
      items.forEach(function (e) { e.classList.add('seen'); });
      return;
    }
    var io = new IntersectionObserver(function (rows) {
      rows.forEach(function (r) {
        if (!r.isIntersecting) return;
        r.target.classList.add('seen');
        io.unobserve(r.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.1 });
    items.forEach(function (e) { io.observe(e); });
  }

  /* ---- the count-up ----------------------------------------------------- */
  /* Once, when the stat row first arrives, and only on figures that are worth
     watching climb. A number that counts up every time you scroll past turns
     the page into a slot machine. */

  function countUp(el) {
    var to = Number(el.getAttribute('data-to'));
    if (!to || STILL) { el.textContent = String(to || el.textContent); return; }
    var t0 = null, dur = 700;
    function frame(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(to * e));
      if (p < 1) requestAnimationFrame(frame);
    }
    el.textContent = '0';
    requestAnimationFrame(frame);
  }

  function counters() {
    var items = all('[data-to]');
    if (STILL || !window.IntersectionObserver) return;
    var io = new IntersectionObserver(function (rows) {
      rows.forEach(function (r) {
        if (!r.isIntersecting) return;
        countUp(r.target);
        io.unobserve(r.target);
      });
    }, { threshold: 0.6 });
    items.forEach(function (e) { io.observe(e); });
  }

  /* ---- the chapter rail ------------------------------------------------- */

  function rail() {
    var links = all('.rail a');
    var secs = links.map(function (a) {
      return document.getElementById(a.getAttribute('data-ch'));
    });
    function mark() {
      var mid = window.innerHeight * 0.4, best = 0, bestD = Infinity;
      secs.forEach(function (s, i) {
        if (!s) return;
        var r = s.getBoundingClientRect();
        var d = Math.abs(r.top - mid);
        if (r.top <= mid + 1 && d < bestD) { bestD = d; best = i; }
      });
      links.forEach(function (a, i) {
        a.setAttribute('aria-current', String(i === best));
      });
    }
    var queued = false;
    window.addEventListener('scroll', function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; mark(); });
    }, { passive: true });
    mark();
  }

  /* ---- the organisation index ------------------------------------------- */

  function tabs() {
    $('#tabs').innerHTML = FILTERS.map(function (f) {
      var n = D.orgs.filter(f.test).length;
      return C.button({
        label: f.label,
        count: n,
        size: 'md',
        variant: filter === f.key ? 'primary' : 'secondary',
        pressed: filter === f.key,
        className: 'js-filter',
        data: { filter: f.key }
      });
    }).join('');
    all('.js-filter').forEach(function (b) {
      b.addEventListener('click', function () {
        filter = b.getAttribute('data-filter');
        tabs(); body();
      });
    });
  }

  function body() {
    var f = FILTERS.filter(function (x) { return x.key === filter; })[0];
    var rows = D.orgs.filter(f.test).slice().sort(function (a, b) {
      if (b.af.length !== a.af.length) return b.af.length - a.af.length;
      return a.name.localeCompare(b.name);
    });
    $('#orgBody').innerHTML = rows.map(function (o) {
      var ic = window.ICON ? window.ICON(SECTOR_ICON[o.sector] || 'commercial') : '';
      var africa = o.cont === 'Africa';
      var has = window.LOGOS && window.LOGOS[String(o.id)];
      var w = String(o.name).split(/[^A-Za-z0-9]+/).filter(Boolean);
      var mark = C.media(has
        ? { logo: 'img/logos/' + o.id + '.png' }
        : { mono: (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || '?').slice(0, 2)) });
      return '<tr data-origin="' + (africa ? 'africa' : 'out') +
             (africa ? '" class="dsRowHighlight' : '') + '">' +
             '<td class="nm"><span class="who">' + mark + '<span>' + C.esc(o.name) + '</span>' +
               (africa ? C.pin(PIN_LABEL) : '') + '</span></td>' +
             '<td><span class="place">' +
               (window.FLAG ? window.FLAG(o.hq) : '') +
               '<span>' + C.esc(o.hq) + '</span></span></td>' +
             '<td><span class="sector">' + ic + C.esc(o.sector) + '</span></td>' +
             '<td class="num">' + (o.af.length || '-') + '</td>' +
             '</tr>';
    }).join('');
  }

  /* ---- the cover's one control ------------------------------------------ */

  function scrollBtn() {
    var host = $('#scroll');
    if (!host) return;
    host.innerHTML = C.button({
      label: 'Scroll to read', icon: 'arrow', size: 'md',
      variant: 'secondary', className: 'js-scroll'
    });
    var b = $('.js-scroll');
    if (b) b.addEventListener('click', function () {
      var t = document.getElementById('ch2');
      if (!t) return;
      /* Lenis owns the scroll position when it is running; calling
         scrollIntoView as well leaves the two arguing over it. */
      if (window.LENIS) window.LENIS.scrollTo(t, { duration: 1.2 });
      else t.scrollIntoView({ behavior: STILL ? 'auto' : 'smooth', block: 'start' });
    });
    var ext = $('#extIcon');
    if (ext && window.ICON) ext.innerHTML = window.ICON('external');
  }

  window.REPORT = {
    init: function () { scrollBtn(); reveals(); counters(); rail(); },
    mount: function (d) { D = d; tabs(); body(); }
  };
})();
