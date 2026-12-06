/* How the report moves.

   The first version of this file was wrong, and wrong in a way worth writing
   down. It watched for an element to arrive, added a class, and let a 560ms
   tween play. That is a trigger, and a trigger has two problems. It only
   happens once, so scrolling back up shows you a finished thing rather than
   the thing coming apart again. And while it plays, the tween is in charge:
   you can stop scrolling and it carries on without you, which is why that
   kind of motion always feels like a page performing at you.

   Nothing here plays. Every element carries one number, its position relative
   to the middle of the screen, rewritten every frame:

       --t   +1 below the fold, 0 dead centre, -1 gone past the top
       --a   0 at rest in the middle, 1 at either extreme
       --s   --a again, but keeping the sign of --t, for anything directional

   There is no state, no timer and nothing to finish. Scroll half a figure in
   and it sits half in. Scroll back and it runs backwards, exactly, because
   backwards is just the same arithmetic with a smaller number. That is the
   whole idea, and everything below is a different way of spending it.

   What each thing does with its number:

     focus    the page behaves like an instrument acquiring focus. Things
              arrive out of focus and resolve as they reach the middle, and
              go soft again on the way out. This is a page about satellites
              looking at the ground, so a focus pull is the one camera move
              that is actually about the subject.
     sweep    a band of visibility travels up through the element, so it is
              uncovered from its bottom edge and, later, uncovered out of
              existence from the same edge. One direction, one pass, no
              rewinding in the middle.
     the figures scrub. The big number counts as you scroll and counts back
              down when you scroll up. The ring winds and unwinds. The facing
              bars grow out of the centre line. The 87 map arcs draw across
              the chapter and retract when you leave it.

   Blur costs real time to composite, so only the elements that carry --blur
   get any, and never more than 6px. Everything else is transform and opacity,
   which the compositor does for free.

   A reader who asked for no animation gets the page at rest, in focus.       */
(function () {
  'use strict';

  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var STILL = window.matchMedia &&
              window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var doc = document.documentElement;

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function smooth(v) { return v * v * (3 - 2 * v); }

  /* ---- what is tracked -------------------------------------------------- */

  var items = [];

  function track(el, write) { items.push({ el: el, write: write, live: true }); }

  /* the general case: everything that was a .reveal */
  all('.reveal').forEach(function (el) {
    if (!el.hasAttribute('data-fx')) el.setAttribute('data-fx', 'focus');
    track(el, null);
  });

  /* Two showpieces get the sweep as well as the focus pull, and both of them
     have to be things the loop already tracks: the sweep reads --t, and an
     element nobody writes --t to would sit at the default, which is masked,
     which is invisible. .coverTitle and .kicker are not .reveal elements, so
     they stay on the focus pull. */
  all('.bigNumber, .ringBlock').forEach(function (el) {
    if (el.hasAttribute('data-fx')) el.setAttribute('data-fx', 'sweep');
  });

  if (STILL) {
    all('[data-fx]').forEach(function (el) { el.setAttribute('data-fx', 'off'); });
    doc.setAttribute('data-motion', 'off');
    return;
  }

  /* ---- 1. the number that counts with the scroll ------------------------ */
  /* It used to count up once, on a 700ms timer, the first time it was seen.
     Now the scroll is the timer: it reads 0 of 31 as the figure arrives and
     1 of 31 by the time it is centred, and it goes back to 0 if you do. */

  all('[data-to]').forEach(function (el) {
    var to = Number(el.getAttribute('data-to')) || 0;
    var shown = -1;
    track(el, function (m) {
      var n = Math.round(to * m.p);
      if (n !== shown) { shown = n; el.textContent = String(n); }
    });
  });

  var big = document.getElementById('bigNumber');
  if (big) {
    var of = big.querySelector('.of');
    var tail = of ? of.outerHTML : '';
    var last = -1;
    track(big, function (m) {
      var n = m.p < 0.55 ? 0 : 1;
      if (n !== last) { last = n; big.innerHTML = String(n) + tail; }
    });
  }

  /* ---- 2. the ring winds and unwinds ------------------------------------ */

  var ringHost = document.getElementById('ring');
  if (ringHost) {
    /* Looked up once and kept. getComputedStyle inside the loop would be a
       forced style recalculation every frame, in the half of the frame that
       is supposed to be writes only, which is the exact thing the two-pass
       loop below exists to avoid. The figure is rendered by figures.js after
       the data arrives, so this stays null until it is there. */
    var arc = null, arcLen = 0;
    track(ringHost, function (m) {
      if (!arc) {
        arc = ringHost.querySelector('.ringArc');
        if (!arc) return;
        arcLen = Number(getComputedStyle(arc).getPropertyValue('--arc')) || 0;
      }
      arc.style.strokeDashoffset = (arcLen * (1 - m.p)).toFixed(2);
    });
  }

  /* ---- 3. the facing bars grow out of the centre line ------------------- */
  /* Each row carries its own share of the progress, so the continents arrive
     in the order they are printed rather than all at once. */

  var facing = document.getElementById('facing');
  if (facing) {
    track(facing, function (m) {
      var rows = facing.children;
      for (var i = 0; i < rows.length; i++) {
        var q = clamp((m.p - i * 0.07) / 0.62, 0, 1);
        rows[i].style.setProperty('--grow', smooth(q).toFixed(3));
      }
    });
  }

  /* ---- 4. the map draws itself across the chapter ----------------------- */
  /* 87 arcs, each with its own place in the run, all of them computed by the
     browser from one number. Writing 87 inline styles a frame would cost more
     than the whole rest of this file put together; writing one custom
     property and letting report.css do the arithmetic costs nothing. */

  var map = document.getElementById('map');
  var stage = document.getElementById('mapStage');
  if (map && stage) {
    map.classList.add('scrub');
    var flows = null;
    track(stage, function (m) {
      /* An empty answer is not an answer. The arcs are drawn by app.js once
         the data has loaded, and the first frame can easily come first; a
         cached empty list would leave all 87 of them without a place in the
         run, and the whole map would draw at once. */
      if (!flows || !flows.length) {
        flows = all('#map .flow');
        flows.forEach(function (f, i) {
          f.style.setProperty('--n', (i / Math.max(1, flows.length - 1)).toFixed(4));
        });
      }
      map.style.setProperty('--p', m.p.toFixed(4));
    });
  }

  /* ---- 5. the statement arrives a word at a time ------------------------ */

  var lead = document.getElementById('statementLead') ||
             document.querySelector('.statementLead');
  if (lead && !lead.querySelector('span')) {
    var words = lead.textContent.trim().split(/\s+/);
    lead.textContent = '';
    words.forEach(function (w, i) {
      var sp = document.createElement('span');
      sp.className = 'word';
      sp.textContent = w;
      sp.style.setProperty('--n', (i / Math.max(1, words.length - 1)).toFixed(4));
      lead.appendChild(sp);
      if (i !== words.length - 1) lead.appendChild(document.createTextNode(' '));
    });
    track(lead, function (m) { lead.style.setProperty('--p', m.p.toFixed(4)); });
  }

  /* ---- 6. the cover, and the rail --------------------------------------- */

  var cover = document.getElementById('ch1');
  var rail  = document.getElementById('rail');

  /* ---- the loop --------------------------------------------------------- */
  /* Read everything, then write everything. Interleaving the two makes the
     browser recompute layout once per element instead of once per frame,
     which is the difference between this being free and this being the
     reason the page stutters. */

  var vh = window.innerHeight;
  var frame = 0;
  var lit = false;

  function run() {
    var reads = [];
    var i, m, r, c, t, a;

    for (i = 0; i < items.length; i++) {
      r = items[i].el.getBoundingClientRect();
      /* skip anything a screen and a half away: its numbers are pinned at the
         extremes already and nothing it could write would change */
      if (r.bottom < -vh * 0.5 || r.top > vh * 1.5) { reads.push(null); continue; }
      c = r.top + r.height / 2;
      t = clamp((c - vh / 2) / ((vh + r.height) / 2), -1, 1);
      a = smooth(clamp((Math.abs(t) - 0.26) / 0.56, 0, 1));
      reads.push({
        t: t,
        a: a,
        s: t < 0 ? -a : a,
        /* p is the other way of asking: zero as the element appears at the
           bottom, one by the time it has settled in the middle */
        p: smooth(clamp((vh * 0.92 - r.top) / (vh * 0.56), 0, 1))
      });
    }

    for (i = 0; i < items.length; i++) {
      m = reads[i];
      if (!m) continue;
      items[i].el.style.setProperty('--a', m.a.toFixed(3));
      items[i].el.style.setProperty('--s', m.s.toFixed(3));
      if (items[i].write) items[i].write(m);
    }

    if (cover) {
      r = cover.getBoundingClientRect();
      cover.style.setProperty('--p',
        clamp(-r.top / (cover.offsetHeight || 1), 0, 1).toFixed(4));
    }
    if (rail) {
      var span = (doc.scrollHeight - vh) || 1;
      rail.style.setProperty('--read',
        clamp((window.pageYOffset || doc.scrollTop || 0) / span, 0, 1).toFixed(4));
    }

    /* Declared live only once there are real numbers on the page. Setting it
       before the first frame leaves one frame where the rules are on and
       every element is at its default, which is to say gone. */
    if (!lit) { lit = true; doc.setAttribute('data-motion', 'live'); }

    frame = requestAnimationFrame(run);
  }

  window.addEventListener('resize', function () { vh = window.innerHeight; }, { passive: true });

  /* The presentation stage is a fixed overlay with its own keys; nothing
     behind it is scrolling, so there is nothing to compute. */
  var body = document.body;
  function gate() {
    var presenting = body.getAttribute('data-mode') === 'stage';
    if (presenting && frame) { cancelAnimationFrame(frame); frame = 0; }
    else if (!presenting && !frame) { frame = requestAnimationFrame(run); }
  }
  new MutationObserver(gate).observe(body, { attributes: true, attributeFilter: ['data-mode'] });

  gate();
})();
