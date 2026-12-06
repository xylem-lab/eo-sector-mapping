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

  window.FIGURES = {
    mount: function (D) {
      var r = $('#ring');
      if (r) r.innerHTML = ring(1, D.orgs.length);
      var f = $('#facing');
      if (f) f.innerHTML = facing(D.orgs);
      var g = $('#cluster');
      if (g) g.innerHTML = cluster(D.orgs);
    }
  };
})();
