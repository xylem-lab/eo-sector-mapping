/* The report: everything that is not the map.

   Two jobs. It moves the chapter rail as you scroll, and it renders the
   organisation index with its filters. Scroll reveals and the count-up used
   to live here and now belong to motion.js, which owns every moving thing on
   the page. The count in particular cannot be shared: it used to run on a
   700ms timer and motion.js writes the same digits off the scroll position,
   so between them the figure would have flickered.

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

  /* ---- the submissions, chapter 6 -----------------------------------------

     A separate renderer from body() above, deliberately, even though both
     draw an .orgTable. They are two different kinds of data and the page's
     whole argument depends on not confusing them, so there is no shared
     function that could be made to serve both and then quietly drift.

     Two differences carry that in the markup. There are no filter tabs: a
     self-selected list filtered down to "commercial" invites exactly the
     comparison the chapter says cannot be made. And the African head offices
     are a GROUP with a heading rather than a highlighted row, because 41 of
     80 rows struck through would read as a styling accident, not a finding;
     the single highlight in chapter 5 works precisely because there is one.  */

  function subs(S) {
    var host = $('#subBody');
    if (!host) return;
    if (!S || !S.rows) {
      host.innerHTML = '<tr><td colspan="3">The submissions file did not load, ' +
                       'so this list is not showing.</td></tr>';
      return;
    }
    var af = S.rows.filter(function (o) { return o.africa; });
    var out = S.rows.filter(function (o) { return !o.africa; });
    host.innerHTML =
      group('Head office in Africa', af) + rows(af) +
      group('Head office elsewhere', out) + rows(out);
  }

  function group(label, list) {
    return '<tr class="subGroup"><th colspan="3" scope="colgroup">' +
           C.esc(label) + '<span class="subCount">' + list.length + '</span></th></tr>';
  }

  function rows(list) {
    return list.map(function (o) {
      return '<tr>' +
             '<td class="nm"><span class="who"><span>' + C.esc(o.name) + '</span>' +
               (o.subs > 1 ? '<span class="subTwice">entered ' +
                 (o.subs === 2 ? 'twice' : o.subs + ' times') + '</span>' : '') +
               (o.known ? '<span class="subKnown">on the 2021 map</span>' : '') +
             '</span></td>' +
             '<td><span class="place">' +
               (window.FLAG ? window.FLAG(o.hq) : '') +
               '<span>' + C.esc(o.hq) + '</span></span></td>' +
             '<td><span class="subCat">' + C.esc(o.cat) + '</span></td>' +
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
    init: function () { scrollBtn(); rail(); },
    mount: function (d) { D = d; tabs(); body(); },
    subs: subs
  };
})();
