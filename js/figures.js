/* Three figures that are not the map.

   1. The ring. One number, almost no arc, one sentence beside it. The figure
      is 3%, and the point of drawing it as a ring rather than printing it is
      that an almost-empty circle is read before it is read.

   2. Facing bars. Head offices on the left of the continent name, the African
      country links those offices account for on the right. Two quantities,
      one row, no legend. Africa's row is one office and one link, which is a
      sliver on both sides, and that is the whole argument in one line.

   3. The cluster. Three marks and a +28 on the cover, with one line of
      fact under them. Small on purpose: it sits above the headline.

   No library. Three functions, each one writes markup into an element that
   already exists.                                                            */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };

  var ORDER = ['North America', 'Europe', 'Oceania', 'Asia', 'South America', 'Africa'];

  /* ---- 1. the ring ------------------------------------------------------ */

  function ring(part, whole) {
    var pct = part / whole;
    var r = 86, c = 2 * Math.PI * r;
    /* the track and the arc are the same circle drawn twice; the arc starts
       at twelve o'clock, which is why it is rotated a quarter turn */
    return '<svg class="ringSvg" viewBox="0 0 200 200" role="img" aria-label="' +
           Math.round(pct * 100) + ' percent">' +
           '<circle class="ringTrack" cx="100" cy="100" r="' + r + '" fill="none" stroke-width="12"></circle>' +
           '<circle class="ringArc" cx="100" cy="100" r="' + r + '" fill="none" stroke-width="12"' +
           ' stroke-linecap="round" transform="rotate(-90 100 100)"' +
           ' stroke-dasharray="' + (c * pct).toFixed(1) + ' ' + (c * (1 - pct)).toFixed(1) + '"' +
           /* report.css draws the arc from this offset down to zero when the
              block arrives; it has to be the arc's own length, not the
              circumference, or the line starts somewhere off the circle */
           ' style="--arc:' + (c * pct).toFixed(1) + '"></circle>' +
           '<text class="ringText" x="100" y="100" text-anchor="middle" dominant-baseline="central">' +
           Math.round(pct * 100) + '%</text></svg>';
  }

  /* ---- 2. the facing bars ----------------------------------------------- */

  function facing(orgs) {
    var by = {};
    orgs.forEach(function (o) {
      var k = o.cont;
      by[k] = by[k] || { offices: 0, links: 0 };
      by[k].offices++;
      by[k].links += o.af.length;
    });
    var rows = ORDER.filter(function (k) { return by[k]; });
    var maxO = Math.max.apply(null, rows.map(function (k) { return by[k].offices; }));
    var maxL = Math.max.apply(null, rows.map(function (k) { return by[k].links; }));

    return rows.map(function (k) {
      var d = by[k], africa = (k === 'Africa');
      return '<div class="facingRow"' + (africa ? ' data-origin="africa"' : '') + '>' +
        '<div class="facingSide" data-side="left">' +
          '<span class="facingVal">' + d.offices + '</span>' +
          '<span class="facingBar" style="width:' + (d.offices / maxO * 100).toFixed(1) + '%"></span>' +
        '</div>' +
        '<div class="facingName">' + window.C.esc(k) + '</div>' +
        '<div class="facingSide" data-side="right">' +
          '<span class="facingBar" style="width:' + (d.links / maxL * 100).toFixed(1) + '%"></span>' +
          '<span class="facingVal">' + d.links + '</span>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  /* ---- 3. the cluster, on the cover ---------------------------------- */
  /* Three marks overlapping, then a circle carrying everyone else, then one
     line of fact. The wall of 31 logos that was here read as a sponsor strip
     and pushed the headline off the first screen; this says the same thing in
     a tenth of the height. Framer and Unfair both do it this way. */

  var SHOWN = 3;

  function cluster(orgs) {
    var withMark = orgs.slice()
      .sort(function (a, b) { return b.af.length - a.af.length; })
      .filter(function (o) { return window.LOGOS && window.LOGOS[String(o.id)]; });

    var lead = withMark.slice(0, SHOWN);
    var rest = orgs.length - lead.length;

    var dots = lead.map(function (o) {
      return '<span class="clusterDot" title="' + window.C.esc(o.name) + '">' +
             '<img src="img/logos/' + o.id + '.png" alt="" loading="lazy">' +
             '</span>';
    }).join('') +
    '<span class="clusterDot" data-more="true">+' + rest + '</span>';

    var countries = new Set();
    orgs.forEach(function (o) { o.af.forEach(function (t) { countries.add(t[0]); }); });

    return '<span class="clusterStack" aria-hidden="true">' + dots + '</span>' +
           '<p class="clusterSay">' + orgs.length +
           ' organisations watching farms across ' + countries.size +
           ' African countries</p>';
  }


  /* ---- 4. the source marks ---------------------------------------------- */
  /* The four sources had typeset plates: the paper's title set in the serif,
     the file's name, and so on. Two problems. The plate repeated the title
     printed six pixels to its right, and "EOaforgs_geo.csv" is wider than 92
     pixels, so it was clipped mid-word.

     The obvious fix is the publisher's logo in each box. It is also the wrong
     one: four brand marks in a column is a sponsor strip, which is what the
     wall of 31 logos on the cover turned out to be. A source mark here draws
     what the source IS instead, all four in the same ink and the same weight,
     so they read as a set of figures rather than a row of badges.

       the paper    ruled lines, the thesis line in the accent
       the dataset  31 rows, the one African office marked
       the map      299 dots, the 31 we drew inked
       the database orbits, and what is on them

     The 299 is 23 across and 13 down, which is exactly 299, so the field is
     the population rather than a picture of one. The 31 are placed by a fixed
     seed: they were drawn at random, and a tidy stride would say they were
     not.                                                                     */

  function markPaper() {
    var lines = '';
    for (var i = 0; i < 9; i++) {
      var w = (i === 0) ? 44 : (i === 8 ? 34 : 68 - (i % 3) * 7);
      lines += '<rect x="2" y="' + (4 + i * 7) + '" width="' + w + '" height="2" rx="1"' +
               (i === 0 ? ' class="mkInk"' : '') + '></rect>';
    }
    return '<svg class="srcMark" viewBox="0 0 72 68" role="img" aria-label="A page of text">' +
           lines + '</svg>';
  }

  function markRows(total, hit) {
    var r = '';
    for (var i = 0; i < total; i++) {
      /* a gentle rag, three lengths: a table has rows of roughly one
         length, and a wide zigzag reads as a chart of something */
      r += '<rect x="2" y="' + (2 + i * 2.1).toFixed(1) + '" width="' +
           (i === hit ? 68 : 56 + ((i * 7) % 3) * 6) + '" height="' +
           (i === hit ? '1.8' : '1.2') + '" rx="0.6"' +
           (i === hit ? ' class="mkInk"' : '') + '></rect>';
    }
    return '<svg class="srcMark" viewBox="0 0 72 68" role="img" aria-label="' + total +
           ' rows, one of them marked">' + r + '</svg>';
  }

  function markField(cols, rows, drawn) {
    /* a fixed seed, so the scatter is the same every load and is still a
       scatter: a stride would read as a pattern, and the 31 were not one */
    var n = cols * rows, pick = {}, got = 0, seed = 20210, guard = 0;
    /* Math.imul keeps this in 32 bits. Written as a plain multiply it leaves
       float64's exact range on the first step, the low bits go, and the
       sequence can settle on one value: a loop that never reaches `drawn` and
       hangs the page. The guard is there because a seeded loop that cannot
       finish should stop, not freeze. */
    while (got < drawn && guard++ < 10000) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      var at = seed % n;
      if (!pick[at]) { pick[at] = true; got++; }
    }
    var d = '';
    for (var i = 0; i < n; i++) {
      d += '<circle cx="' + (2.4 + (i % cols) * 3.0).toFixed(1) +
           '" cy="' + (4 + Math.floor(i / cols) * 4.6).toFixed(1) +
           '" r="' + (pick[i] ? '1.5' : '1') + '"' +
           (pick[i] ? ' class="mkInk"' : ' class="mkFaint"') + '></circle>';
    }
    return '<svg class="srcMark" viewBox="0 0 72 68" role="img" aria-label="' + n +
           ' points, ' + drawn + ' of them marked">' + d + '</svg>';
  }

  function markOrbits() {
    return '<svg class="srcMark" viewBox="0 0 72 68" role="img" aria-label="Satellites on orbits">' +
           '<circle cx="36" cy="34" r="9" class="mkBody"></circle>' +
           '<ellipse cx="36" cy="34" rx="20" ry="20" fill="none" stroke-width="1"></ellipse>' +
           '<ellipse cx="36" cy="34" rx="30" ry="16" fill="none" stroke-width="1"' +
           ' transform="rotate(-24 36 34)"></ellipse>' +
           '<circle cx="56" cy="34" r="2.2" class="mkInk"></circle>' +
           '<circle cx="24" cy="15" r="1.8"></circle>' +
           '<circle cx="12" cy="44" r="1.8"></circle>' +
           '<circle cx="48" cy="55" r="1.8"></circle></svg>';
  }

  /* The form's plate: 80 rows, the 41 African head offices inked.

     markRows above can only mark ONE row, because the dataset it draws has
     one African organisation in it. Here the point is a share, so the ink is
     scattered through the list with a fixed seed rather than taken off the
     top: the African entries are spread through the submissions, and a solid
     block of 41 at the head would read as a sorted file instead of a count. */
  function markForm(total, inked) {
    var pick = {}, got = 0, seed = 20250331, guard = 0;
    while (got < inked && guard++ < 10000) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      var i = seed % total;
      if (!pick[i]) { pick[i] = 1; got++; }
    }
    var r = '';
    for (var k = 0; k < total; k++) {
      var on = !!pick[k];
      r += '<rect x="2" y="' + (2 + k * 0.8).toFixed(1) + '" width="' +
           (on ? 64 : 42 + ((k * 7) % 3) * 7) + '" height="' + (on ? '0.6' : '0.5') +
           '" rx="0.3"' + (on ? ' class="mkInk"' : '') + '></rect>';
    }
    return '<svg class="srcMark" viewBox="0 0 72 68" role="img" aria-label="' + total +
           ' rows, ' + inked + ' of them marked">' + r + '</svg>';
  }

  var MARKS = {
    paper:    markPaper,
    dataset:  function () { return markRows(31, 18); },
    marketmap: function () { return markField(23, 13, 31); },
    database: markOrbits,
    form:     function () { return markForm(80, 41); }
  };

  window.FIGURES = {
    mount: function (D) {
      var r = $('#ring');
      if (r) r.innerHTML = ring(1, D.orgs.length);
      var f = $('#facing');
      if (f) f.innerHTML = facing(D.orgs);
      var g = $('#cluster');
      if (g) g.innerHTML = cluster(D.orgs);

      Array.prototype.forEach.call(
        document.querySelectorAll('[data-mark]'),
        function (host) {
          var fn = MARKS[host.getAttribute('data-mark')];
          if (fn) host.innerHTML = fn();
        }
      );
    }
  };
})();
