// Keep #section links on target.
// The browser jumps to a link's heading as soon as the page arrives, before web fonts and
// embedded MicroSims finish loading. When the font swaps in, long chapters re-wrap and the
// heading slides down, so a link to a sim near the middle of a chapter lands short of it.
// After fonts and the page finish loading, scroll back to the heading, unless the reader
// has already started scrolling on their own.
(function () {
  var hash = decodeURIComponent(location.hash.slice(1));
  if (!hash) return;

  var userMoved = false;
  function stop() { userMoved = true; }
  ['wheel', 'touchmove', 'keydown', 'mousedown'].forEach(function (e) {
    window.addEventListener(e, stop, { passive: true, once: true });
  });

  function realign() {
    if (userMoved) return;
    var target = document.getElementById(hash);
    if (target) target.scrollIntoView();   // Material's scroll-margin keeps it below the header
  }

  var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  fontsReady.then(realign);
  window.addEventListener('load', function () {
    realign();
    setTimeout(realign, 300);   // one more pass for late layout (iframes sizing themselves)
    // MathJax typesets formulas after load, which changes their height.
    if (window.MathJax && MathJax.startup && MathJax.startup.promise) MathJax.startup.promise.then(realign);
  });
})();
