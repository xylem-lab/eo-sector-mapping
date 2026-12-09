/* EO Sector Mapping — the flow map.

   One arc per organisation-to-country pair. Arcs that start in Africa are
   drawn in the accent; there is exactly one.

   Two things here are not obvious:

   1. Coordinates are country centroids, so ten American organisations share
      one point. A single dot in DOM order made nine of them unreachable.
      Head offices are therefore grouped by point: one dot per point, and a
      ring when it holds more than one. Pressing a ringed dot narrows the
      panel to that point's organisations and selects the first, so any of the
      ten is two presses away. Stepping through them one press at a time would
      have been ten.

   2. The arcs draw in once, from the office outward, because the direction is
      the finding. It is scoped to #map so the presentation stage, which
      reuses the same markup, is untouched.                                    */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var STILL = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var W = window.WORLD, D = null, sel = null;
  var byId = {}, stacks = [], stackFilter = null, sorted = [];

  var SECTOR_ICON = { Commercial: 'commercial', NGO: 'ngo', Government: 'government' };
  var PIN_LABEL = 'The only organisation in the sample headquartered in Africa';

  function esc(s) { return C.esc(s); }

  /* A logo exists for 23 of the 31. The rest get their initials rather than
     an empty box, so a row with no published mark reads as "none published"
     and never as a broken image. */
  function markFor(o) {
    var has = window.LOGOS && window.LOGOS[String(o.id)];
    if (has) return { logo: 'img/logos/' + o.id + '.png' };
    var w = String(o.name).split(/[^A-Za-z0-9]+/).filter(Boolean);
    return { mono: (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || '?').slice(0, 2)) };
  }

  function isOrigin(o) { return o.cont === 'Africa'; }

  function px(lon, lat) {
    var b = W.bbox;
    return [ (lon - b[0]) / (b[2] - b[0]) * W.w, (b[3] - lat) / (b[3] - b[1]) * W.h ];
  }

  /* a quadratic arc, bowed perpendicular to the chord so long hops read as
     journeys rather than straight rule lines */
  function arc(a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1];
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    var k = Math.min(len * 0.22, 46);
    return 'M' + a[0].toFixed(1) + ',' + a[1].toFixed(1) +
           'Q' + (mx - dy / len * k).toFixed(1) + ',' + (my + dx / len * k).toFixed(1) +
           ' ' + b[0].toFixed(1) + ',' + b[1].toFixed(1);
  }

  /* ---- head offices, grouped by the point they land on ------------------ */

  function group(orgs) {
    var at = {};
    orgs.forEach(function (o) {
      var key = o.hqlon.toFixed(3) + ',' + o.hqlat.toFixed(3);
      (at[key] = at[key] || []).push(o);
    });
    return Object.keys(at).map(function (k) {
      var members = at[k];
      return {
        key: k,
        ids: members.map(function (o) { return o.id; }),
        names: members.map(function (o) { return o.name; }),
        hq: members[0].hq,
        africa: members.some(function (o) { return o.cont === 'Africa'; }),
        reach: Math.max.apply(null, members.map(function (o) { return o.af.length; })),
        at: px(members[0].hqlon, members[0].hqlat)
      };
    });
  }

  /* ---- render ----------------------------------------------------------- */

  function render() {
    var orgs = D.orgs;
    orgs.forEach(function (o) { byId[o.id] = o; });
    stacks = group(orgs);

    var svg = $('#map');
    svg.setAttribute('viewBox', '0 0 ' + W.w + ' ' + W.h);

    var flows = [], chords = [], hqs = [], sites = {}, n = 0;
    orgs.forEach(function (o) {
      var a = px(o.hqlon, o.hqlat), af = o.cont === 'Africa';
      o.af.forEach(function (t) {
        var b = px(t[1], t[2]);
        sites[t[0]] = b;
        /* The shadow the arc casts on the ground. An arc bows up out of the
           map, so lit from straight overhead what it throws down is the
           straight chord between its two ends: welded to the same two
           points the line is, widest from the line at the apex, which is
           where the line is highest. That is why the planes can move apart
           without anything coming unstuck. */
        chords.push({ org: o.id, d: 'M' + a[0].toFixed(1) + ',' + a[1].toFixed(1) +
                                    'L' + b[0].toFixed(1) + ',' + b[1].toFixed(1) });
        flows.push('<path class="flow" data-org="' + o.id + '" data-origin="' +
                   (af ? 'africa' : 'out') + '" style="transition-delay:' +
                   Math.min(n++ * 5, 480) + 'ms" d="' + arc(a, b) + '"></path>');
      });
    });

    stacks.forEach(function (g, i) {
      var r = 2.2 + Math.min(g.reach, 15) * 0.26;
      var title = g.names.length > 1
        ? g.hq + ' · ' + g.names.length + ' organisations: ' + g.names.join(', ')
        : g.names[0] + ' · ' + g.hq + ' · ' + g.reach +
          ' African ' + (g.reach === 1 ? 'country' : 'countries');
      if (g.names.length > 1) {
        hqs.push('<circle class="stackRing" cx="' + g.at[0].toFixed(1) + '" cy="' +
                 g.at[1].toFixed(1) + '" r="' + (r + 2.4).toFixed(2) +
                 '" stroke-width="0.7"></circle>');
      }
      /* The hit target is its own invisible circle, seven units across where
         the dot is three, and it is what carries the press. It is the SVG
         form of the 44px glove boundary, and like the graph connection port
         it trades part of that boundary away: at this scale a true 44px
         target over Belgium would cover France, Germany and the Netherlands,
         so neighbouring offices would steal each other's presses. It sits
         BEFORE the dot so hover can reach the dot as its next sibling. */
      hqs.push('<circle class="hqHit" data-stack="' + i +
               '" cx="' + g.at[0].toFixed(1) + '" cy="' + g.at[1].toFixed(1) +
               '" r="7"><title>' + esc(title) + '</title></circle>');
      hqs.push('<circle class="hq' + (g.names.length > 1 ? ' hqStack' : '') +
               '" data-stack="' + i + '" data-orgs="' + g.ids.join(',') +
               '" data-origin="' + (g.africa ? 'africa' : 'out') +
               '" cx="' + g.at[0].toFixed(1) + '" cy="' + g.at[1].toFixed(1) +
               '" r="' + r.toFixed(2) + '"></circle>');
    });

    var dots = Object.keys(sites).map(function (k) {
      return '<circle class="site" cx="' + sites[k][0].toFixed(1) + '" cy="' +
             sites[k][1].toFixed(1) + '" r="1.6"><title>' + esc(k) + '</title></circle>';
    }).join('');

    var shades = chords.map(function (c) {
      return '<path class="flowShade" data-org="' + c.org + '" d="' + c.d + '"></path>';
    }).join('');

    /* Two planes, so the network reads as sitting ABOVE the ground instead
       of being printed on it. report.css moves them at different rates as
       the stage crosses the screen.

       What is in which group is not a layout choice, it is the map's own
       constraint. A dot for Kenya has to be over Kenya and an arc has to end
       on the office it starts from, so anything welded to a coordinate rides
       the same plane as everything else welded to a coordinate. That is why
       land and the Africa fill are one group (the fill has to sit on the
       landmass) and why the site dots, the arcs and the offices are one
       group rather than three: separating the arcs from their endpoints
       would float the lines off the dots they run between, which is the one
       thing on this map that must never happen.

       The shadows go in the GROUND group, over the land and under the
       network, because a shadow is cast ON the ground and stays there when
       the thing above it moves. That separation is the height. */
    var mapHtml =
      '<g class="mLayer mGround">' +
        '<path class="land" d="' + W.land + '"></path>' +
        '<path class="afr" d="' + W.africa + '"></path>' +
        shades +
      '</g>' +
      '<g class="mLayer mNet">' + dots + flows.join('') + hqs.join('') + '</g>';
    svg.innerHTML = mapHtml;
    if (window.STAGE) window.STAGE.build(D, W, mapHtml);

    drawIn(svg);

    /* list, most connections first */
    sorted = orgs.slice().sort(function (a, b) {
      if (b.af.length !== a.af.length) return b.af.length - a.af.length;
      return a.name.localeCompare(b.name);
    });
    renderList();
    bindDots();
    if (window.REPORT) window.REPORT.mount(D);
    if (window.FIGURES) window.FIGURES.mount(D);
  }

  /* The panel is the list, and when a stacked point is pressed it is that
     point's list. The head says which, so narrowing never looks like data
     going missing. */
  function renderList() {
    var g = stackFilter === null ? null : stacks[stackFilter];
    var rows = g ? sorted.filter(function (o) { return g.ids.indexOf(o.id) !== -1; }) : sorted;

    $('#list').innerHTML = rows.map(function (o) {
      var m = markFor(o);
      return '<span class="rowwrap" data-org="' + o.id + '" data-origin="' +
             (isOrigin(o) ? 'africa' : 'out') + '">' +
             C.navItem({
               key: o.id, name: o.name, meta: o.hq, current: o.id === sel,
               flag: window.FLAG ? window.FLAG(o.hq) : '',
               logo: m.logo, mono: m.mono,
               highlight: isOrigin(o) ? PIN_LABEL : null
             }) +
             '<span class="n">' + o.af.length + '</span></span>';
    }).join('');

    panelHead();
    bindRows();
  }

  /* The panel's head row, and the only home of the Clear control.

     It used to be two separate things in two places. The head earned its line
     only while the list was NARROWED by a stacked point: at rest it captioned
     a list that captions itself, since the rows are the organisations and the
     count is on the page twice already. Pressed on a stack it is load-bearing,
     because without it the list quietly gets shorter and reads as data going
     missing rather than as a filter. Clear, meanwhile, sat in the global
     masthead, disabled, on all six chapters, for a control that can only do
     anything inside this one. It carried the longest label in the bar to say
     nothing most of the time.

     So the row now appears whenever there is something to clear OR something
     narrowed, and holds both: what is being shown on the left, the way out of
     it hard right. When only an organisation is selected the left side stays
     empty on purpose. The detail block directly below already names it, and
     captioning it again is the same repetition the head was taken out of.    */
  function panelHead() {
    var head = $('#panelhead');
    if (!head) return;
    var g = stackFilter === null ? null : stacks[stackFilter];
    var on = !!g || sel !== null;

    head.hidden = !on;
    if (!on) { head.innerHTML = ''; return; }

    head.innerHTML =
      '<span class="panelHeadText">' + (g
        ? '<b>' + esc(g.hq) + '</b><span>' + g.ids.length + ' of ' + sorted.length +
          ', one head office point</span>'
        : '') + '</span>' +
      C.button({
        icon: 'close', label: 'Clear', size: 'sm', className: 'js-clear',
        title: 'Show every organisation again'
      });

    /* Two ways out, because there are two things the row can be reporting.
       Selecting an organisation is the usual one and select() toggles it off.
       A stack narrowing with nothing selected only exists for the instant
       between bindDots setting it and select() running, so it is never
       painted, but a button that can be drawn and cannot act is a bug waiting
       for the next change to that handler. */
    var b = head.querySelector('.js-clear');
    if (b) b.addEventListener('click', function () {
      if (sel !== null) select(sel);
      else if (stackFilter !== null) { stackFilter = null; renderList(); }
    });
  }

  /* the arcs arrive once; a reader who asked for no animation gets them
     already there rather than a map of invisible lines */
  function drawIn(svg) {
    /* This used to measure all 88 paths with getTotalLength to feed --dash,
       which the draw-on reveal needed. The reveal runs on stroke-opacity now,
       so the measurement is gone and so are 88 forced layouts on load.
       .drawn stays for the no-script and no-animation paths, where the scrub
       rule is not in play and the arcs have to be simply there. */
    svg.classList.add('drawn');
  }

  /* ---- selection -------------------------------------------------------- */

  function detail(o) {
    var host = $('#detail');
    if (!o) { host.setAttribute('data-open', 'false'); host.innerHTML = ''; return; }

    var ic = window.ICON ? window.ICON(SECTOR_ICON[o.sector] || 'commercial') : '';
    var names = o.af.map(function (t) { return t[0]; }).sort();
    var m = markFor(o);
    var missing = o.afMissing || [];

    var named = window.FLAG && window.FLAG.named
      ? function (n) { return window.FLAG.named(n); }
      : function (n) { return '<span class="place"><span>' + esc(n) + '</span></span>'; };
    var countries = names.length
      ? '<b>' + names.length + (names.length === 1 ? ' country' : ' countries') + '</b>' +
        '<span class="places">' + names.map(named).join('') + '</span>'
      : 'No African country recorded in the source file.';
    var note = missing.length
      ? ' <em>' + esc(missing.join(', ')) +
        (missing.length === 1 ? ' is named' : ' are named') +
        ' without a coordinate, so it is not drawn.</em>'
      : '';

    host.innerHTML =
      '<p class="detailName">' + C.media(m) + '<span>' + esc(o.name) + '</span></p>' +
      '<p class="detailMeta">' + ic + esc(o.sector) + ' · ' + esc(o.funding) +
        ' funding · ' + (window.FLAG ? window.FLAG(o.hq) : '') + esc(o.hq) + '</p>' +
      '<p class="detailCountries">' + countries + note + '</p>';
    host.setAttribute('data-open', 'true');
  }

  function select(id) {
    sel = (sel === id) ? null : id;
    var svg = $('#map');
    if (sel === null) svg.removeAttribute('data-sel');
    else svg.setAttribute('data-sel', sel);

    all('.flow, .flowShade').forEach(function (e) {
      e.setAttribute('data-on', String(Number(e.dataset.org) === sel));
    });
    all('.hq').forEach(function (e) {
      var g = stacks[Number(e.dataset.stack)];
      e.setAttribute('data-on', String(!!g && g.ids.indexOf(sel) !== -1));
    });
    if (stackFilter !== null && (sel === null || stacks[stackFilter].ids.indexOf(sel) === -1)) {
      stackFilter = null;
      renderList();
    }
    all('.dsNavItem').forEach(function (r) {
      r.setAttribute('aria-current', String(Number(r.dataset.key) === sel));
    });

    detail(sel === null ? null : byId[sel]);

    panelHead();

    if (sel !== null) {
      var row = document.querySelector('.dsNavItem[data-key="' + sel + '"]');
      if (row && row.scrollIntoView) {
        row.scrollIntoView({ block: 'nearest', behavior: STILL ? 'auto' : 'smooth' });
      }
    }
  }

  /* The rows are redrawn whenever the panel narrows, so their listeners are
     bound with them. The dots are drawn once; binding them from the same
     place would stack a listener on every redraw and fire a press ten times
     over. */
  function bindRows() {
    all('.dsNavItem').forEach(function (e) {
      /* a row inside a narrowed panel keeps the narrowing: pressing the dot
         and then the name is the two-step path, and widening the list under
         the reader's hand on the second press would undo the first */
      e.addEventListener('click', function () { select(Number(e.dataset.key)); });
    });
  }

  function bindDots() {
    all('#map .hqHit').forEach(function (e) {
      e.addEventListener('click', function () {
        var i = Number(e.dataset.stack), g = stacks[i];
        if (!g) return;
        if (g.ids.length === 1) {
          stackFilter = null;
          renderList();
          select(g.ids[0]);
          return;
        }
        stackFilter = i;
        sel = null;
        renderList();
        select(g.ids[0]);
      });
    });
  }

  /* ---- chrome ----------------------------------------------------------- */

  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('eosm-theme', t); } catch (e) {}
    var b = $('.js-theme');
    if (b) b.setAttribute('aria-label', t === 'dark' ? 'Switch to light' : 'Switch to dark');
  }

  function renderChrome() {
    $('#chrome').innerHTML =
      C.button({ label: 'Present', size: 'md', variant: 'primary', className: 'js-present' }) +
      C.button({ icon: 'moon', size: 'md', ariaLabel: 'Switch theme', className: 'js-theme' });
    $('.js-present').addEventListener('click', function () {
      if (window.STAGE) window.STAGE.enter();
    });
    $('.js-theme').addEventListener('click', function () {
      setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
  }

  function init() {
    var saved = null;
    try { saved = localStorage.getItem('eosm-theme'); } catch (e) {}
    setTheme(saved || 'light');
    renderChrome();
    if (window.REPORT) window.REPORT.init();

    /* the logo manifest is small and optional: if it fails, every row falls
       back to initials and nothing else changes */
    /* The cartogram is its own file because it carries 49 country outlines and
       the flow map needs none of them. It is also optional in the same way the
       logo manifest is: if it fails, that one figure says so and the rest of
       the page is untouched. */
    Promise.all([
      fetch('data/edges.json').then(function (r) { return r.json(); }),
      fetch('img/logos/logos.json').then(function (r) { return r.json(); })
        .catch(function () { return {}; }),
      fetch('data/cartogram.json?v=31').then(function (r) { return r.json(); })
        .catch(function () { return null; }),
      /* The submissions are optional in the same way: chapter 6 says so and
         nothing above it depends on this file. */
      fetch('data/submissions.json?v=32').then(function (r) { return r.json(); })
        .catch(function () { return null; })
    ]).then(function (res) {
      D = res[0];
      window.LOGOS = res[1];
      render();
      if (window.CARTO) window.CARTO.mount(res[2]);
      if (window.REPORT) window.REPORT.subs(res[3]);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
