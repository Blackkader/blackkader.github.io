/*
 * The email link, with a fallback. A click still opens the visitor's mail program the normal way. Browsers give no
 * answer when nothing is set up to handle mailto: links: the click simply does nothing. So if the page is still
 * focused and visible about a second later (a mail program or a webmail tab would have taken the focus), the address is
 * copied to the clipboard instead and a short notice says so. Nothing leaves the browser.
 */
(function mailtoFallback() {
  "use strict";

  var WAIT = 1000;            // how long to give a mail program to open before assuming there is none
  var SHOWN = 3200;           // how long the notice stays
  var toast = null, hideTimer = 0;

  function addressOf(a) {
    var raw = (a.getAttribute("href") || "").replace(/^mailto:/i, "").split("?")[0];
    try { return decodeURIComponent(raw).trim(); } catch (err) { return raw.trim(); }
  }

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacy(text); });
    }
    return Promise.resolve(legacy(text));
  }
  function legacy(text) {                           // older browsers, and pages not served over https
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (err) {}
    ta.remove();
    return ok;
  }

  function say(text) {
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "copy-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = text;
    void toast.offsetWidth;
    toast.classList.add("on");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () { toast.classList.remove("on"); }, SHOWN);
  }

  document.addEventListener("click", function (e) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href^="mailto:" i]');
    if (!a) return;
    var address = addressOf(a), left = false;
    if (!address) return;
    function gone() { left = true; }
    window.addEventListener("blur", gone, { once: true });
    document.addEventListener("visibilitychange", gone, { once: true });
    setTimeout(function () {
      window.removeEventListener("blur", gone);
      document.removeEventListener("visibilitychange", gone);
      if (left || document.hidden || !document.hasFocus()) return;      // something opened: the mail link worked
      var settled = false;
      copy(address).then(function (ok) {
        settled = true;
        say(ok ? "No mail app opened. Address copied: " + address : "No mail app opened. My address: " + address);
      });
      // A browser can leave a clipboard write waiting (a permission prompt): the notice must not depend on it.
      setTimeout(function () { if (!settled) say("No mail app opened. My address: " + address); }, 600);
    }, WAIT);
  });
})();
