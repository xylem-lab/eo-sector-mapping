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

  function track(el, write, lag) {
    items.push({ el: el, write: write, lag: lag || 0 });
  }

  /* Siblings that would otherwise resolve in unison resolve in order instead,
     so focus crosses a row rather than landing on it. A lag of 0.2 is about a
     fifth of the element's travel: enough to read as a sweep, short enough
     that the last one is sharp well before it leaves. */
  function lagChildren(sel, step) {
    all(sel).forEach(function (group) {
      Array.prototype.forEach.call(group.children, function (c, i) {
        c.setAttribute('data-lag', (i * step).toFixed(3));
      });
    });
  }
  lagChildren('.statRow', 0.22);
  lagChildren('.statementBody', 0.30);

  /* the general case: everything that was a .reveal */
  all('.reveal').forEach(function (el) {
    if (!el.hasAttribute('data-fx')) el.setAttribute('data-fx', 'focus');
    track(el, null, Number(el.getAttribute('data-lag')) || 0);
  });

  /* Two showpieces get the sweep as well as the focus pull, and both of them
     have to be things the loop already tracks: the sweep reads --t, and an
     element nobody writes --t to would sit at the default, which is masked,
     which is invisible. .coverTitle and .kicker are not .reveal elements, so
     they stay on the focus pull. */
  all('.figureWrap, .ringBlock').forEach(function (el) {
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

  /* These do NOT ride --p. --p is shared with the ring, the map and the big
     number, and it is built to finish as a thing CENTRES, which for a row of
     four figures is far too late: the row reached the middle of the screen
     still reading 297 of 299, so you watched it tick while you were reading
     it. A figure is not a progress bar. It should be counted out on the way
     in and then be a fact.

     So the counters get their own ramp, saturating at t 0.55, which is low on
     the screen, barely past the point the row clears the bottom edge. The
     number is final for the whole of its time in the middle. Fading is not
     this ramp's job and never was: --a carries the row in and out, and it has
     its own, later schedule. */
  function countRamp(t) { return smooth(clamp((1 - t) / 0.45, 0, 1)); }

  all('[data-to]').forEach(function (el) {
    var to = Number(el.getAttribute('data-to')) || 0;
    var shown = -1;
    track(el, function (m) {
      var n = Math.round(to * countRamp(m.t));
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
    var arc = null, arcLen = 0, pctEl = null, pctTo = 0, pctShown = -1;
    track(ringHost, function (m) {
      if (!arc) {
        arc = ringHost.querySelector('.ringArc');
        if (!arc) return;
        arcLen = Number(getComputedStyle(arc).getPropertyValue('--arc')) || 0;
        /* the figure in the middle was a fixed 3%, printed beside an arc that
           was winding: the one number on the page that disagreed with the
           drawing it was sitting inside */
        pctEl = ringHost.querySelector('.ringText');
        pctTo = pctEl ? (parseInt(pctEl.textContent, 10) || 0) : 0;
      }
      arc.style.strokeDashoffset = (arcLen * (1 - m.p)).toFixed(2);
      if (pctEl) {
        var n = Math.round(pctTo * m.p);
        if (n !== pctShown) { pctShown = n; pctEl.textContent = n + '%'; }
      }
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
        /* The shadows are indexed by the same arithmetic, out of the same
           line, so each one carries exactly its own arc's number and the
           two arrive together. Written twice they would drift apart, and a
           shadow that lands before its line is worse than no shadow. */
        [flows, all('#map .flowShade')].forEach(function (set) {
          set.forEach(function (f, i) {
            f.style.setProperty('--n', (i / Math.max(1, set.length - 1)).toFixed(4));
          });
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
      var m2 = Math.abs(t);
      /* Two ramps, not one. --a is presence: it clears early, so the words
         are opaque and in place for most of their time on screen. --f is
         focus, and it clears late and travels nearly the whole way, so the
         lens is still pulling long after the text has arrived. Sharing one
         ramp, as this did at first, means the only way to slow the focus down
         is to leave the text half transparent while it is soft, which is why
         the whole thing read as fast. --f is not smoothed either: a
         smoothstep spends its middle in a hurry, and the middle is the part
         anybody actually watches. */
      var lag = items[i].lag;
      reads.push({
        t: t,
        a: (a = smooth(clamp((m2 - 0.30) / 0.46, 0, 1))),
        f: clamp((m2 - 0.14 + lag * 0.14) / 0.68, 0, 1),
        s: t < 0 ? -a : a,
        /* p is the other way of asking: zero as the element appears at the
           bottom, one by the time it has settled in the middle. It is --t
           mirrored, so it scales to the element's own height rather than
           being measured off r.top against a fixed fraction of the viewport,
           which landed late for a short element and early for a tall one.
           It saturates at 0.86, just before centre, because smoothstep has
           no slope left at the end and the last step of anything riding it
           would otherwise arrive after you were already looking at it.
           The ring, the map and the big number read this. The stat counters
           do not: they have their own, much earlier ramp above. */
        p: smooth(clamp((1 - t) / 0.86, 0, 1))
      });
    }

    for (i = 0; i < items.length; i++) {
      m = reads[i];
      if (!m) continue;
      /* --t is the one the sweep reads, and leaving it out is how the ring
         and the big number vanished: the mask fell back to the default, which
         puts the band below the element, which is a blank space where a
         figure used to be. A default that hides something is a bad default,
         so the rule below also stops applying if --t is missing. */
      items[i].el.style.setProperty('--t', m.t.toFixed(3));
      items[i].el.style.setProperty('--a', m.a.toFixed(3));
      items[i].el.style.setProperty('--s', m.s.toFixed(3));
      items[i].el.style.setProperty('--f', m.f.toFixed(3));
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
