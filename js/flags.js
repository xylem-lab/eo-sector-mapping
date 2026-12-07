/* Country flags.

   Vendored SVGs from flagcdn.com, which puts them in the public domain. They
   are local files, so the page makes no third-party request while Catherine
   is presenting it and works with the wifi off.

   Not emoji. A flag emoji renders as two grey letters on Windows, and this
   page will be opened on a lot of Windows machines after the webinar.

   The spellings on the left are the ones in EOaforgs_geo.csv, not the ones
   ISO uses, so this map is also the record of how the data names a country.  */
(function () {
  'use strict';

  var CODE = {
    'Argentina': 'ar', 'Australia': 'au', 'Austria': 'at', 'Belgium': 'be',
    'Canada': 'ca', 'Denmark': 'dk', 'France': 'fr', 'Ghana': 'gh',
    'India': 'in', 'Italy': 'it', 'Netherlands': 'nl', 'New Zealand': 'nz',
    'Philippines': 'ph', 'Serbia': 'rs', 'Spain': 'es', 'Switzerland': 'ch',
    'United Kingdom': 'gb', 'United States': 'us',

    'Algeria': 'dz', 'Angola': 'ao', 'Burkina Faso': 'bf', 'Burundi': 'bi',
    'Cameroon': 'cm', 'Congo': 'cg', 'Congo DRC': 'cd', "Cote d'Ivoire": 'ci',
    'Egypt': 'eg', 'Ethiopia': 'et', 'Kenya': 'ke', 'Madagascar': 'mg',
    'Malawi': 'mw', 'Mali': 'ml', 'Morocco': 'ma', 'Mozambique': 'mz',
    'Niger': 'ne', 'Nigeria': 'ng', 'Rwanda': 'rw', 'Senegal': 'sn',
    'Somalia': 'so', 'South Africa': 'za', 'South Sudan': 'ss', 'Sudan': 'sd',
    'Tanzania': 'tz', 'Tunisia': 'tn', 'Uganda': 'ug', 'Zambia': 'zm',
    'Zimbabwe': 'zw',

    /* Added 2026-12-06 for the self-reported submissions in chapter 6, which
       name eleven countries the 31 never did. Same source, same licence. */
    'Benin': 'bj', 'Botswana': 'bw', 'Czech Republic': 'cz', 'Djibouti': 'dj',
    'Gambia': 'gm', 'Germany': 'de', 'Guinea': 'gn', 'Japan': 'jp',
    'Mexico': 'mx', 'Sri Lanka': 'lk', 'United Arab Emirates': 'ae'
  };

  /* The flag is decorative: the country is written next to it every time it
     appears, so it carries no information of its own and is hidden from a
     screen reader rather than read out twice. */
  function flag(country) {
    var c = CODE[country];
    if (!c) return '';
    return '<img class="flag" src="img/flags/' + c + '.svg" alt="" loading="lazy" ' +
           'width="20" height="15">';
  }

  function withFlag(country) {
    return '<span class="place">' + flag(country) +
           '<span>' + window.C.esc(country) + '</span></span>';
  }

  window.FLAG = flag;
  window.FLAG.named = withFlag;
  window.FLAG.code = function (country) { return CODE[country] || null; };
})();
