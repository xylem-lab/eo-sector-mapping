/* Icons. 16px, 1.5px stroke, round caps and joins, currentColor.
   One set, one weight, no second size. Decorative ones are aria-hidden;
   an icon-only control carries its label on the button. */
(function () {
  'use strict';

  var P = {
    present:   '<path d="M2.5 3.5h11v8h-11z"/><path d="M8 11.5v2M5.5 13.5h5"/>',
    expand:    '<path d="M6 2.5H2.5V6M10 2.5h3.5V6M6 13.5H2.5V10M10 13.5h3.5V10"/>',
    collapse:  '<path d="M2.5 6H6V2.5M13.5 6H10V2.5M2.5 10H6v3.5M13.5 10H10v3.5"/>',
    close:     '<path d="m4 4 8 8M12 4l-8 8"/>',
    moon:      '<path d="M13.5 9.6A6 6 0 0 1 6.4 2.5a6 6 0 1 0 7.1 7.1Z"/>',
    sun:       '<circle cx="8" cy="8" r="3.2"/><path d="M8 .9v2M8 13.1v2M.9 8h2M13.1 8h2M3 3l1.4 1.4M11.6 11.6 13 13M13 3l-1.4 1.4M4.4 11.6 3 13"/>',
    arrowDown: '<path d="M8 2.5v11M4 9.5 8 13.5l4-4"/>',
    arrowRight:'<path d="M2.5 8h11M9.5 4l4 4-4 4"/>',
    filter:    '<path d="M2.5 4h11M4.5 8h7M6.5 12h3"/>',
    external:  '<path d="M9 2.5h4.5V7M13.5 2.5 7.5 8.5"/><path d="M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3"/>',
    /* sector marks: a building for commercial, a hand for an NGO, a flag for
       government. Different silhouettes, not different colours, so they stay
       legible for anyone who cannot separate the hues. */
    commercial:'<path d="M3 13.5V3.5h6v10M9 7.5h4v6M5 6h2M5 9h2M11 10h1"/>',
    ngo:       '<path d="M8 13.5S2.5 10.3 2.5 6.6A3.1 3.1 0 0 1 8 4.8a3.1 3.1 0 0 1 5.5 1.8c0 3.7-5.5 6.9-5.5 6.9Z"/>',
    government:'<path d="M3.5 13.5V2.5l7 2.2-7 2.2"/><path d="M3.5 13.5h4"/>'
  };

  function icon(name, cls) {
    var d = P[name];
    if (!d) return '';
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" width="16" height="16" ' +
           'viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" ' +
           'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  }

  window.ICON = icon;
  window.ICON.has = function (n) { return !!P[n]; };
})();
