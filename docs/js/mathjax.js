// MathJax settings for pymdownx.arithmatex (generic mode), per the Material for MkDocs docs.
// Only elements arithmatex marks with the "arithmatex" class are typeset.
window.MathJax = {
  tex: {
    inline: [["\\(", "\\)"]],
    display: [["\\[", "\\]"]],
    processEscapes: true,
    processEnvironments: true
  },
  options: {
    ignoreHtmlClass: ".*|",
    processHtmlClass: "arithmatex"
  }
};

// Re-typeset after Material's instant navigation swaps in a new page.
if (typeof document$ !== "undefined") {
  document$.subscribe(function () {
    if (!window.MathJax || !MathJax.typesetPromise) return;
    MathJax.startup.output.clearCache();
    MathJax.typesetClear();
    MathJax.texReset();
    MathJax.typesetPromise();
  });
}
