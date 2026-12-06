/* THE STAGE — presentation mode.

   Three steps, one click between any two:
     1  the claim           one number, the map quiet behind it
     2  the evidence        every line, and the one that starts in Africa
     3  who, specifically   one organisation at a time

   The map geometry is shared with the page below, so nothing is drawn twice. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var D = null, W = null, step = 1, pick = 0;

  /* Organisations worth naming out loud, in the order the argument wants them.
     NASA Harvest first, because the lab counting itself is the credible move. */
  var CALLOUTS = [132, 10, 73];

  function build(data, world, mapHtml) {
    D = data; W = world;
    var svg = $('#stageMap');
    svg.setAttribute('viewBox', '0 0 ' + W.w + ' ' + W.h);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    svg.innerHTML = mapHtml;

    $('#steps').innerHTML = [1, 2, 3].map(function (n) {
      return C.button({
        label: String(n), size: 'sm', className: 'step',
        pressed: n === 1, ariaLabel: 'Step ' + n
      });
    }).join('');

    $('#stageBar').innerHTML =
      C.button({ label: 'Exit', size: 'md', className: 'js-exit' });

    Array.prototype.forEach.call(document.querySelectorAll('.step'), function (b, i) {
      b.addEventListener('click', function () { go(i + 1); });
    });
    document.querySelector('.js-exit').addEventListener('click', exit);

    document.addEventListener('keydown', function (e) {
      if (document.body.dataset.mode !== 'stage') return;
      if (e.key === 'Escape') { exit(); }
      else if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft') { go(Math.max(1, step - 1)); }
    });
  }

  function org(id) {
    for (var i = 0; i < D.orgs.length; i++) if (D.orgs[i].id === id) return D.orgs[i];
    return null;
  }

  function paint() {
    var inAfrica = D.orgs.filter(function (o) { return o.cont === 'Africa'; }).length;
    var pairs = D.orgs.reduce(function (n, o) { return n + o.af.length; }, 0);
    var f = $('#figure');

    if (step === 1) {
      f.innerHTML =
        '<p class="figEyebrow">Of 31 organisations, chosen at random</p>' +
        '<p class="figNumber accent">' + inAfrica + '</p>' +
        '<p class="figCaption">is headquartered in Africa.</p>';
    } else if (step === 2) {
      f.innerHTML = '<span class="figPlate">' +
        '<p class="figEyebrow">Lines from a head office to a country it works in</p>' +
        '<p class="figNumber">' + pairs + '</p>' +
        '<p class="figCaption">connections. One of them starts inside Africa.</p>' +
        '<p class="figNote">Syecomp, Ghana, working in Ghana.</p></span>';
    } else {
      var o = org(CALLOUTS[pick]);
      f.innerHTML = '<span class="figPlate">' +
        '<p class="figEyebrow">' + C.esc(o.hq) + ' · ' + C.esc(o.sector) + '</p>' +
        '<p class="figNumber">' + o.af.length + '</p>' +
        '<p class="figCaption">African countries reached by ' + C.esc(o.name) + '.</p>' +
        (o.id === 132
          ? '<p class="figNote">This is us. The lab is in its own dataset.</p>'
          : o.cont === 'Africa'
            ? '<p class="figNote">The only organisation here headquartered on the continent.</p>'
            : '<p class="figNote">Joint largest reach in the sample.</p>') +
        '</span>';
    }

    var on = (step === 3) ? CALLOUTS[pick] : null;
    /* An arc belongs to one organisation; a dot belongs to every organisation
       that shares its country centroid, so it carries a list. */
    Array.prototype.forEach.call(document.querySelectorAll('#stageMap .flow'),
      function (e) { e.setAttribute('data-on', String(Number(e.dataset.org) === on)); });
    Array.prototype.forEach.call(document.querySelectorAll('#stageMap .hq'),
      function (e) {
        var ids = (e.dataset.orgs || '').split(',');
        e.setAttribute('data-on', String(on !== null && ids.indexOf(String(on)) !== -1));
      });

    document.body.dataset.step = String(step);
    Array.prototype.forEach.call(document.querySelectorAll('.step'), function (b, i) {
      b.setAttribute('aria-pressed', String(i + 1 === step));
    });
    $('#stageHint').textContent = step === 3
      ? 'Space for the next organisation. Escape to leave.'
      : 'Space to advance. Escape to leave.';
  }

  function go(n) { step = n; if (n !== 3) pick = 0; paint(); }
  function next() {
    if (step < 3) { go(step + 1); return; }
    pick = (pick + 1) % CALLOUTS.length;
    paint();
  }
  function enter() { document.body.dataset.mode = 'stage'; go(1); }
  function exit() { document.body.removeAttribute('data-mode'); document.body.removeAttribute('data-step'); }

  window.STAGE = { build: build, enter: enter, exit: exit };
})();
