/* How the report moves.

   One idea, applied four times. Xylem is the tissue that draws water upward
   through a plant, root to canopy, in a column that does not break. On a page
   you scroll down, the content travels up past you, which is the same
   direction. So everything here moves one way: it rises into place, and it
   keeps rising on the way out. Nothing drops in, nothing scales up at the
   reader, nothing bounces. A page where every element arrives from a different
   direction reads as effects; a page where they all travel the same way reads
   as one movement, and you stop noticing it, which is the point.

   One curve throughout, --ease, which is ease-out-expo: it leaves quickly and
   settles slowly, so a thing looks like it is coming to rest rather than
   stopping. It is the same curve the eased scroll uses, so the page and the
   wheel agree.

   Four transitions:

     1. The cover leaves at three speeds. Photographs fastest, headline next,
        credit line slowest. You watch it go instead of it being gone.
     2. The count arrives a beat at a time, and the four figures 70ms apart,
        so the row fills rather than appearing. Each beat releases upward once
        it is read.
     3. The map settles and draws itself when you reach it, not at load, where
        nobody was looking. The panel follows once the lines have landed.
     4. The statement wipes open from its first line down and then stays. It
        recedes rather than leaving: it is the argument, and an argument that
        dissolves while you are reading it is a gimmick.

   Nothing at all for a reader who asked for no animation. Everything is
   written as a data-seen attribute and a CSS variable; the CSS owns the
   movement, this file only says where the reader is.                          */
(function () {
  'use strict';

  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var STILL = window.matchMedia &&
              window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var items = all('.reveal');
  var stage = document.getElementById('mapStage');

  /* The resting state of a .reveal is hidden, so if this file cannot run,
     everything below the fold has to be put back by hand. */
  function showEverything() {
    items.forEach(function (e) { e.setAttribute('data-seen', 'in'); });
    if (stage) stage.setAttribute('data-live', 'true');
  }

  if (STILL || !window.IntersectionObserver) { showEverything(); return; }

  /* ---- 1. the stagger --------------------------------------------------- */
  /* Siblings that arrive together arrive in order instead. 70ms is enough to
     read as a sequence and short enough that the last one is not late. */

  all('.figureWrap, .statRow, .statementBody').forEach(function (group) {
    var kids = Array.prototype.filter.call(group.children, function (c) {
      return c.classList.contains('reveal');
    });
    kids.forEach(function (k, i) { k.style.setProperty('--d', (i * 70) + 'ms'); });
  });

  /* ---- 2. in, and out the top ------------------------------------------- */
  /* Three states rather than the usual two. "below" is not reached yet,
     "above" has left through the top, and they are different: a thing that
     has been read should leave the way it came, going up, not fade back down
     into the state it was in before you read it. */

  var io = new IntersectionObserver(function (rows) {
    rows.forEach(function (r) {
      if (r.isIntersecting) { r.target.setAttribute('data-seen', 'in'); return; }
      r.target.setAttribute('data-seen',
        r.boundingClientRect.top < 0 ? 'above' : 'below');
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });

  items.forEach(function (e) { io.observe(e); });

  /* ---- 3. the map ------------------------------------------------------- */
  /* The arcs used to draw at load, two screens above where anyone could see
     them, so the one real piece of motion on the page was spent on an empty
     room. app.js now waits for this attribute. */

  if (stage) {
    var mio = new IntersectionObserver(function (rows) {
      if (!rows[0].isIntersecting) return;
      stage.setAttribute('data-live', 'true');
      mio.disconnect();
    }, { threshold: 0.15 });
    mio.observe(stage);
  }

  /* ---- 4. the cover, and the rail --------------------------------------- */
  /* Both are one number: how far down the reader is. The cover gets its own
     progress because it only cares about its own height; the rail gets the
     whole document, because it is the whole document. */

  var cover = document.getElementById('ch1');
  var rail  = document.getElementById('rail');

  function tick() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;

    if (cover) {
      var h = cover.offsetHeight || 1;
      cover.style.setProperty('--p', Math.max(0, Math.min(1, y / h)).toFixed(4));
    }

    if (rail) {
      var span = (document.documentElement.scrollHeight - window.innerHeight) || 1;
      rail.style.setProperty('--read', Math.max(0, Math.min(1, y / span)).toFixed(4));
    }
  }

  var queued = false;
  window.addEventListener('scroll', function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; tick(); });
  }, { passive: true });
  window.addEventListener('resize', tick, { passive: true });
  tick();
})();
