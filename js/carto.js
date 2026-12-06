/* The population-adjusted cartogram.

   Every African country is a circle. Area is rural population, so the circle
   is how many farmers live there. Fill is how many of the 31 sampled
   organisations work there. The question the figure asks is whether the two
   agree, and the answer is most of the big circles are pale.

   Four things here are deliberate.

   1. COUNTRIES WITH NO ORGANISATION ARE DRAWN. They are the evidence. A map
      of only the 30 countries that have someone working in them would answer
      a different and much easier question.

   2. NO INFORMATION IS BEHIND A SMALL CIRCLE ONLY. Rwanda's circle is a few
      pixels across and nobody taps it on a shop-floor laptop, let alone a
      phone. Every country is also a row in the list beside the figure, and
      the list and the figure drive the same readout, so the smallest circle
      is never the only way to reach what it says.

   3. THE LOCATOR IS NOT DECORATION. A Dorling loses adjacency, and readers
      are known to misread cartogram topology even with a true map beside
      them. So the inset is not just present, it is linked: whatever is
      focused in the figure lights up in the inset at the same moment.

   4. IT REFUSES TO DRAW ON THE WRONG DATA. The figure is quantitative and it
      is going in front of people who will act on it, so the fill and the
      radius are either the published indicator or the figure does not render
      and says why.                                                          */
(function () {
  'use strict';

  var INDICATOR = 'SP.RUR.TOTL';
  var $ = function (s, root) { return (root || document).querySelector(s); };

  function esc(s) {
    return window.C && window.C.esc ? window.C.esc(s) : String(s);
  }

  /* "12.4 million", not "12,400,000". The figure is read at presentation
     distance and a reader comparing nine countries is comparing magnitudes,
     not counting digits. */
  function millions(n) {
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + ' million';
    if (n >= 1e3) return Math.round(n / 1e3) + ' thousand';
    return String(n);
  }

  function plural(n, one, many) { return n === 1 ? one : many; }

  /* window.FLAG is keyed on the spellings in EOaforgs_geo.csv, which differ
     from the basemap's for three countries. Same three, inverted. */
  var FLAG_NAME = { COD: 'Congo DRC', CIV: "Cote d'Ivoire", SDS: 'South Sudan' };
  function nameFor(r) { return FLAG_NAME[r.iso] || r.label; }

  var D = null, focused = null;

  function circles(rows) {
    return rows.map(function (r) {
      return '<circle class="ctCircle" data-iso="' + r.iso + '"' +
             ' data-cls="' + r.cls + '"' +
             ' cx="' + r.cx + '" cy="' + r.cy + '" r="' + r.rr + '"' +
             ' tabindex="0" role="img" aria-label="' +
             esc(r.label) + ', ' + millions(r.rural) + ' rural, ' +
             (r.orgs || 'no') + ' ' + plural(r.orgs, 'organisation', 'organisations') +
             '"></circle>';
    }).join('');
  }

  /* Labels go INSIDE the circle and only where they fit, measured against the
     circle's own diameter rather than a guessed cutoff. A leader line out to a
     label in the gutter is the usual fix and it is worse here: thirty leaders
     across a packed field read as another data layer. Everything unlabelled is
     one hover or one list row away. */
  function labels(rows) {
    return rows.map(function (r) {
      var chars = r.label.length;
      if (r.rr < 26 || chars * 5.2 > r.rr * 1.85) return '';
      return '<text class="ctName" data-cls="' + r.cls + '" x="' + r.cx +
             '" y="' + r.cy + '" text-anchor="middle" dominant-baseline="central"' +
             ' aria-hidden="true">' + esc(r.label) + '</text>';
    }).join('');
  }

  function locator(rows) {
    return rows.map(function (r) {
      return '<path class="ctShape" data-iso="' + r.iso + '" d="' + r.d + '"></path>';
    }).join('');
  }

  function swatches(classes) {
    return '<span class="ctKeyRow"><i class="ctSw" data-cls="0"></i>' +
           '<span>none in the sample</span></span>' +
           classes.map(function (c) {
             return '<span class="ctKeyRow"><i class="ctSw" data-cls="' + c.i +
                    '"></i><span>' + esc(c.label) + '</span></span>';
           }).join('');
  }

  /* The size key is three nested circles sharing a baseline, which is how a
     reader checks a radius against a value without trusting the legend's
     word for it. */
  function sizeKey(legend) {
    var big = legend[legend.length - 1].rr;
    var pad = 4, w = big * 2 + pad * 2, h = big * 2 + pad * 2;
    var rings = legend.slice().reverse().map(function (g) {
      return '<circle class="ctKeyCircle" cx="' + (w / 2).toFixed(1) +
             '" cy="' + (h - pad - g.rr).toFixed(1) + '" r="' + g.rr + '"></circle>' +
             '<text class="ctKeyTick" x="' + (w / 2 + big + 6).toFixed(1) +
             '" y="' + (h - pad - g.rr * 2).toFixed(1) +
             '" dominant-baseline="central">' + millions(g.value) + '</text>';
    }).join('');
    return '<svg class="ctKeySvg" viewBox="0 0 ' + (w + 86).toFixed(1) + ' ' +
           h.toFixed(1) + '" role="img" aria-label="Circle size key, rural population">' +
           rings + '</svg>';
  }

  /* The shared nav item, wrapped the way app.js wraps it, rather than a row of
     my own. Two things fell out of reusing it: the rows get the same country
     flags the organisation list already uses, so the two lists on this page
     read as one family; and the colour swatch I had drawn here turned out to be
     redundant, because the organisation count sitting next to it IS the class
     the swatch was reporting. */
  function rowList(rows) {
    return rows.slice()
      .sort(function (a, b) { return b.rural - a.rural; })
      .map(function (r) {
        var meta = millions(r.rural) + ' rural, ' +
                   (r.orgs || 'no') + ' ' +
                   plural(r.orgs, 'organisation', 'organisations');
        return '<span class="ctRowWrap" data-iso="' + r.iso + '">' +
               window.C.navItem({
                 key: r.iso,
                 name: r.label,
                 meta: meta,
                 flag: window.FLAG ? window.FLAG(nameFor(r)) : ''
               }) + '</span>';
      }).join('');
  }

  function readout(r) {
    if (!r) {
      return '<p class="ctReadHint">Hover a circle, or pick a country, to see ' +
             'who works there.</p>';
    }
    var per = r.orgs / (r.rural / 1e6);
    var body = r.orgs
      ? '<p class="ctReadLine">' + esc(r.orgnames.join(', ')) + '</p>' +
        '<p class="ctReadRate">' + per.toFixed(2) +
        ' per million rural people</p>'
      : '<p class="ctReadLine ctReadNone">No organisation in the sample of 31 ' +
        'records work here.</p>';
    return '<p class="ctReadName">' + esc(r.label) + '</p>' +
           '<p class="ctReadStat"><b>' + millions(r.rural) + '</b> rural, ' +
           '<b>' + (r.orgs || 'none') + '</b> ' +
           plural(r.orgs, 'organisation', 'organisations') + '</p>' + body;
  }

  function focus(iso) {
    focused = iso;
    var host = $('#cartogram');
    if (!host) return;
    host.setAttribute('data-focused', iso || '');
    Array.prototype.forEach.call(
      host.querySelectorAll('[data-iso]'),
      function (el) {
        el.classList.toggle('is-on', !!iso && el.getAttribute('data-iso') === iso);
      }
    );
    var r = iso ? D.rows.filter(function (x) { return x.iso === iso; })[0] : null;
    $('#ctRead').innerHTML = readout(r);
  }

  function mount(data) {
    var host = $('#cartogram');
    if (!host) return;

    /* No data file at all means this figure has not shipped yet, so the whole
       section goes rather than announcing its own absence. An error card is
       the right answer for something a reader expects to find; nobody expects
       a figure they have never seen. A file that IS present but carries the
       wrong numbers is a different case and says so below. */
    if (!data || !data.rows || !data.rows.length) {
      var section = host.closest ? host.closest('.cartoWrap') : null;
      (section || host).hidden = true;
      return;
    }
    if (data.pop_indicator !== INDICATOR) {
      host.innerHTML = '<p class="ctFail">This figure is not drawn, because ' +
        'its population figures are not the published indicator.</p>';
      return;
    }

    D = data;
    var year = (data.pop_years || []).length
      ? (data.pop_years.length > 1
          ? data.pop_years[0] + ' to ' + data.pop_years[data.pop_years.length - 1]
          : data.pop_years[0])
      : 'latest available';

    host.innerHTML =
      '<div class="ctStage">' +
        '<svg class="ctSvg" viewBox="0 0 ' + data.w + ' ' + data.h + '" ' +
             'role="group" aria-label="African countries sized by rural ' +
             'population and shaded by how many of the 31 organisations work there">' +
          '<g class="ctCircles">' + circles(data.rows) + '</g>' +
          '<g class="ctNames">' + labels(data.rows) + '</g>' +
        '</svg>' +
        '<figure class="ctLoc">' +
          '<svg viewBox="0 0 ' + data.w + ' ' + data.h + '" role="img" ' +
               'aria-label="Locator map of Africa, true shape">' +
            locator(data.rows) +
          '</svg>' +
          '<figcaption>True shape and position</figcaption>' +
        '</figure>' +
      '</div>' +
      '<div class="ctSide">' +
        '<div class="ctRead" id="ctRead">' + readout(null) + '</div>' +
        '<div class="ctKey">' +
          '<p class="ctKeyHead">Organisations working there</p>' +
          '<div class="ctKeyList">' + swatches(data.classes) + '</div>' +
          '<p class="ctKeyHead">Rural population</p>' +
          sizeKey(data.legend) +
        '</div>' +
        '<div class="ctRows" data-lenis-prevent>' + rowList(data.rows) + '</div>' +
      '</div>' +
      '<p class="ctNote">' +
        'Circles are sized so that <b>area</b> is rural population, not radius. ' +
        'Positions start at each country’s true centre on an Albers equal-area ' +
        'projection and are pushed apart only as far as the circles need, so the ' +
        'arrangement stays close to the real geography. Rural population: World ' +
        'Bank ' + esc(INDICATOR) + ', ' + esc(year) + '. ' +
        'Somalia appears here although the flow map cannot show it, because the ' +
        'source file records the work without a coordinate and a cartogram needs ' +
        'only the country. The basemap merges Western Sahara into Morocco; no ' +
        'organisation in the sample records work there.' +
      '</p>';

    /* One listener on the host rather than 49 on the circles and 49 more on the
       rows. It also means the figure and the list need no knowledge of each
       other: both carry data-iso and the handler does not care which was hit. */
    function pick(e) {
      var el = e.target.closest ? e.target.closest('[data-iso]') : null;
      if (el) focus(el.getAttribute('data-iso'));
    }
    host.addEventListener('mouseover', pick);
    host.addEventListener('focusin', pick);
    host.addEventListener('click', pick);
    host.addEventListener('mouseleave', function () { focus(null); });
  }

  window.CARTO = { mount: mount };
})();
