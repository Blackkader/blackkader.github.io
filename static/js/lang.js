/*
 * English and French on the same page. Every piece of text that has a French version is in the page twice (a span for
 * each language, see the bi() helper in app.py); the stylesheet shows the one that matches <html data-lang>. This script
 * only changes that attribute, remembers the choice in this browser (localStorage, never sent anywhere), fades the text out and back in around the change, and gives the
 * rest of the interface its words (the toggles in the tab bar). The switch is a small split-flap board: the two letters
 * flip over like the cards of an old station display, and the lit one is the language you are reading.
 * Writeups have no French version, so they stay English and the French page leaves them out.
 */
(function langSwitch() {
  "use strict";

  var root = document.documentElement;
  var KEY = "lang", OUT_MS = 190, IN_MS = 260;

  var WORDS = {
    en: {
      colon: ": ", theme: "theme", cursor: "cursor", motion: "motion", on: "on", off: "off",
      themeAria: "Switch colour theme", themeMenu: "Colour theme",
      cursorAria: "Turn the animated cursor on or off", motionAria: "Turn animations on or off",
      switchTo: "Switch the site to French", cvLabel: "CV",
    },
    fr: {
      colon: " : ", theme: "thème", cursor: "curseur", motion: "animations", on: "oui", off: "non",
      themeAria: "Changer le thème de couleurs", themeMenu: "Thème de couleurs",
      cursorAria: "Activer ou désactiver le curseur animé", motionAria: "Activer ou désactiver les animations",
      switchTo: "Passer le site en anglais", cvLabel: "CV (en français)",
    },
  };

  function current() { return root.getAttribute("data-lang") === "fr" ? "fr" : "en"; }
  function t(key) { return (WORDS[current()] || WORDS.en)[key] || WORDS.en[key] || key; }
  window.__lang = { get: current, t: t };

  // Everything that depends on the language but is not text in the page: the page language, picture descriptions, button labels, the CV link.
  function chrome() {
    var fr = current() === "fr";
    root.lang = fr && !/^\/posts/.test(location.pathname) ? "fr" : "en";   // writeups stay English
    document.querySelectorAll("img[data-alt-fr]").forEach(function (img) { img.alt = img.getAttribute("data-alt-" + (fr ? "fr" : "en")) || img.alt; });
    document.querySelectorAll("[data-lang-toggle]").forEach(function (b) { b.setAttribute("aria-label", t("switchTo")); });
    document.querySelectorAll("a.social-cv[data-href-fr]").forEach(function (a) {      // the CV link opens the CV in the language of the site
      a.setAttribute("href", a.getAttribute("data-href-" + (fr ? "fr" : "en")));
      a.setAttribute("aria-label", t("cvLabel"));
    });
  }

  function apply(next) {
    root.setAttribute("data-lang", next);
    try { localStorage.setItem(KEY, next); } catch (err) {}
    chrome();
    window.dispatchEvent(new Event("langchange"));
  }

  // Which block is at the top of the reading area, and how far from the top of the screen it is: the page is put back so
  // that block stays where it was, even though the text above it changed length.
  function anchor() {
    var mid = window.innerHeight * 0.4, blocks = document.querySelectorAll("main .block");
    for (var i = 0; i < blocks.length; i++) {
      var r = blocks[i].getBoundingClientRect();
      if (r.height && r.top <= mid && r.bottom > mid) return { el: blocks[i], top: r.top };
    }
    return null;
  }
  function restore(a) {
    if (!a || !document.contains(a.el)) return;
    var r = a.el.getBoundingClientRect();
    if (Math.abs(r.top - a.top) > 1) window.scrollTo({ top: window.scrollY + r.top - a.top, behavior: "instant" });
  }

  function toggle(btn) {
    var next = current() === "fr" ? "en" : "fr";
    var calm = root.classList.contains("no-motion") || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm) { var a0 = anchor(); apply(next); restore(a0); return; }
    // The cards of the switch turn over while the text fades out; the language changes while the text is invisible, and it fades back in.
    btn.classList.add("flip");
    root.classList.add("lang-swap", "lang-out");
    setTimeout(function () {
      var a = anchor();
      apply(next);
      restore(a);
      void root.offsetWidth;                          // the new text is laid out while still invisible
      root.classList.remove("lang-out");
    }, OUT_MS);
    setTimeout(function () { btn.classList.remove("flip"); root.classList.remove("lang-swap"); }, OUT_MS + IN_MS + 40);
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("[data-lang-toggle]");
    if (btn && !btn.classList.contains("flip")) toggle(btn);
  });
  window.addEventListener("pagechange", chrome);   // a page swapped in by nav.js brings its own picture and a page language
  chrome();
})();
