/* Eased scroll.

   Sunstone uses GSAP ScrollSmoother: it locks the page in a fixed wrapper and
   GPU-translates the content by the scroll offset. That gives the carry-and-
   settle you feel, and it costs a DOM restructure, ~70KB of GSAP, and a fight
   with anything position: sticky, which this page's masthead is.

   Lenis gets the same sensation a different way. It leaves the real scroll
   container alone, catches the wheel, and animates the window's own scroll
   position. 13KB, MIT, and because the window really scrolls, every scroll
   listener and IntersectionObserver on this page keeps working untouched.

   Three things have to be true or it becomes a nuisance rather than a nicety:
     - a reader who asked for no animation gets none of it;
     - the presentation stage takes the scroll back, because it is a fixed
       overlay with its own keys and Catherine drives it live;
     - touch stays native, since phone scrolling is already momentum and
       smoothing it a second time feels like lag.                            */
(function () {
  'use strict';

  var STILL = window.matchMedia &&
              window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (STILL || typeof window.Lenis !== 'function') {
    // Nothing to set up, so anchors fall back to the browser's own smooth
    // jump, which report.js already asks for.
    return;
  }

  var lenis = new window.Lenis({
    duration: 1.05,
    /* expo-out: moves with you, then settles rather than stopping dead */
    easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
    smoothWheel: true,
    syncTouch: false,
    touchMultiplier: 1.6
  });

  function frame(time) {
    lenis.raf(time);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.LENIS = lenis;

  /* ---- the chapter rail ------------------------------------------------- */
  /* A plain #hash jump would be handled by the browser while Lenis is mid
     animation, and the two end up arguing over the same scroll position. */
  Array.prototype.forEach.call(
    document.querySelectorAll('.rail a[href^="#"]'),
    function (a) {
      a.addEventListener('click', function (e) {
        var t = document.getElementById(a.getAttribute('href').slice(1));
        if (!t) return;
        e.preventDefault();
        lenis.scrollTo(t, { offset: 0, duration: 1.2 });
      });
    }
  );

  /* ---- the presentation stage ------------------------------------------- */
  /* stage.css hides the page behind body[data-mode="stage"]; while that is on,
     the reader is not scrolling a document any more. */
  var body = document.body;
  new MutationObserver(function () {
    if (body.getAttribute('data-mode') === 'stage') lenis.stop();
    else lenis.start();
  }).observe(body, { attributes: true, attributeFilter: ['data-mode'] });

  if (body.getAttribute('data-mode') === 'stage') lenis.stop();
})();
