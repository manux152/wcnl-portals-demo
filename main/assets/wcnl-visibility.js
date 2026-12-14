/*!
 * WCNL main site: page visibility (added 2026-12-13)
 * Pages hidden in Admin → Page Visibility (site_extras "visibility": { hidden: ["/fixtures", "/team/*", ...], title, message })
 * disappear from the header menu and footer, links to them elsewhere become plain text,
 * home-page teasers for them are removed, and opening their address shows a friendly "not available" screen.
 * Loads right after wcnl-site.js. The last list is cached so hidden pages never flash on the next visit.
 */
(function () {
  var W = window.WCNL = window.WCNL || {};
  var KEY = "wcnl:visibility";
  var cfg = { hidden: [], title: "This page isn't available", message: "This page is not open to the public right now. Please check back later." };
  try { var c = JSON.parse(localStorage.getItem(KEY) || "null"); if (c && Array.isArray(c.hidden)) cfg = c; } catch (e) {}

  // Parts of other pages that only exist to promote a page.
  var EXTRAS = { "/fan-vote": ".wfv-home,.wfv-mbtn", "/road-to-final": "[data-wrd-auto],.wrd-teasers" };

  function base() { return (window.__WCNL_BASENAME || "/").replace(/\/+$/, ""); }
  function rel(p) {
    var b = base(); p = p || "/";
    if (b && (p === b || p.indexOf(b + "/") === 0)) p = p.slice(b.length) || "/";
    p = p.replace(/\/index\.html$/, "/").replace(/\/+$/, "");
    return (p || "/").toLowerCase();
  }
  function isHidden(p) {
    p = rel(p); if (p === "/") return false;
    for (var i = 0; i < cfg.hidden.length; i++) {
      var h = String(cfg.hidden[i] || "").toLowerCase(); if (!h || h === "/") continue;
      if (h.slice(-2) === "/*") { if (p.indexOf(h.slice(0, -1)) === 0) return true; }
      else if (p === h || p.indexOf(h + "/") === 0) return true;
    }
    return false;
  }
  W.isPageHidden = isHidden;
  setTimeout(function () { writeRules(); }, 0);

  var css = [
    "[data-wpv=hide]{display:none!important}",
    "a[data-wpv=off]{pointer-events:none!important;cursor:default!important;color:inherit!important}",
    ".wpv-block{position:fixed;left:0;right:0;bottom:0;z-index:40;display:flex;align-items:center;justify-content:center;padding:24px;background:#f5f7fb;overflow:auto}",
    "html.dark .wpv-block{background:#0b1220}",
    ".wpv-card{max-width:520px;width:100%;text-align:center;padding:40px 28px;border-radius:20px;border:1px solid rgba(201,162,39,.45);border-top:5px solid #c9a227;background:linear-gradient(160deg,#0a1f44,#13306b);color:#fff;box-shadow:0 20px 50px rgba(10,31,68,.25)}",
    ".wpv-ico{width:64px;height:64px;margin:0 auto 16px;border-radius:50%;background:rgba(201,162,39,.18);display:flex;align-items:center;justify-content:center;color:#e9c84a}",
    ".wpv-card h1{margin:0 0 10px;font-size:26px;font-weight:800;line-height:1.2}.wpv-card p{margin:0 0 22px;color:#cbd5e1;line-height:1.6;white-space:pre-line}",
    ".wpv-card a{display:inline-block;padding:11px 22px;border-radius:999px;background:#c9a227;color:#0a1f44;font-weight:800;text-decoration:none}.wpv-card a:hover{background:#e9c84a}",
    "html.wpv-on body{overflow:hidden}"
  ].join("\n");
  function ensureCss() {
    if (document.getElementById("wcnl-visibility-css")) return;
    var s = document.createElement("style"); s.id = "wcnl-visibility-css"; s.textContent = css; (document.head || document.documentElement).appendChild(s);
  }

  // Same hiding as CSS rules, so menu links are already hidden on the very first paint (no flicker on page changes).
  function writeRules() {
    var st = document.getElementById("wcnl-visibility-rules");
    if (!st) { st = document.createElement("style"); st.id = "wcnl-visibility-rules"; (document.head || document.documentElement).appendChild(st); }
    var srch = cfg.search || {}, sx = "";
    window.__wcnlNoHeaderSearch = srch.header === false;
    if (srch.header === false) sx += "header button:has(svg.lucide-search),header a:has(svg.lucide-search){display:none!important}";
    if (srch.news === false) sx += ".wnw-srch{display:none!important}";
    var b = base(), sel = [], off = [];
    cfg.hidden.forEach(function (h) {
      h = String(h || "").toLowerCase(); if (!/^\/[a-z0-9_\-\/*]+$/.test(h) || h === "/") return;
      [b + h].concat(b ? [h] : []).forEach(function (p) {
        var m = h.slice(-2) === "/*" ? '^="' + p.slice(0, -1) + '"' : '="' + p + '"';
        ["header", "footer", "nav", "[role=dialog]"].forEach(function (c) { sel.push(c + " a[href" + m + "]"); });
        off.push("a[href" + m + "]");
        if (h.slice(-2) !== "/*") off.push('a[href^="' + p + '/"]'), sel.push('header a[href^="' + p + '/"]', 'footer a[href^="' + p + '/"]');
      });
    });
    st.textContent = (off.length ? off.join(",") + "{pointer-events:none!important;cursor:default!important;color:inherit!important}\n" : "") +
      (sel.length ? sel.join(",") + "{display:none!important}" : "") + sx;
  }
  var ICON = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>';
  var block = null;
  function guard() {
    var hide = isHidden(location.pathname);
    if (!hide) { if (block) { block.remove(); block = null; document.documentElement.classList.remove("wpv-on"); } return; }
    if (!document.body) return;
    ensureCss();
    if (!block) {
      block = document.createElement("div"); block.className = "wpv-block"; block.setAttribute("role", "alert");
      var card = document.createElement("div"); card.className = "wpv-card";
      var ico = document.createElement("div"); ico.className = "wpv-ico"; ico.innerHTML = ICON;
      var h = document.createElement("h1"), p = document.createElement("p"), a = document.createElement("a");
      a.href = (base() || "") + "/"; a.textContent = "Go to the home page";
      a.addEventListener("click", function (e) { if (W.navigate) { e.preventDefault(); W.navigate("/"); } });
      card.appendChild(ico); card.appendChild(h); card.appendChild(p); card.appendChild(a); block.appendChild(card);
      document.body.appendChild(block); document.documentElement.classList.add("wpv-on");
    }
    block.querySelector("h1").textContent = cfg.title || "This page isn't available";
    block.querySelector("p").textContent = cfg.message || "";
    var hd = document.querySelector("header"), top = 0;
    if (hd) { var r = hd.getBoundingClientRect(); if (r.height && r.bottom > 0) top = Math.round(r.bottom); }
    block.style.top = top + "px";
  }

  function linkPath(a) {
    var href = a.getAttribute("href"); if (!href || href.charAt(0) === "#" || /^(mailto|tel|javascript):/i.test(href)) return null;
    try { var u = new URL(href, location.href); return u.host === location.host ? u.pathname : null; } catch (e) { return null; }
  }
  function scanLinks() {
    if (!document.body) return;
    var any = cfg.hidden.length > 0;
    document.querySelectorAll(any ? "a[href]" : "a[data-wpv]").forEach(function (a) {
      var p = any ? linkPath(a) : null, hid = !!(p && isHidden(p)), was = a.getAttribute("data-wpv");
      if (!hid) {
        if (was) { a.removeAttribute("data-wpv"); a.removeAttribute("tabindex"); a.removeAttribute("aria-disabled"); var li0 = a.parentElement; if (li0 && li0.getAttribute("data-wpv") === "hide") li0.removeAttribute("data-wpv"); }
        return;
      }
      if (a.closest("header,footer,nav,[role=navigation],[role=dialog]")) {
        if (was !== "hide") a.setAttribute("data-wpv", "hide");
        var li = a.parentElement; if (li && li.tagName === "LI" && li.children.length === 1) li.setAttribute("data-wpv", "hide");
      } else if (was !== "off") { a.setAttribute("data-wpv", "off"); a.setAttribute("tabindex", "-1"); a.setAttribute("aria-disabled", "true"); }
    });
    document.querySelectorAll("[data-wpv-extra]").forEach(function (n) { n.removeAttribute("data-wpv-extra"); if (n.getAttribute("data-wpv") === "hide") n.removeAttribute("data-wpv"); });
    Object.keys(EXTRAS).forEach(function (p) {
      if (!isHidden(p)) return;
      document.querySelectorAll(EXTRAS[p]).forEach(function (n) { n.setAttribute("data-wpv", "hide"); n.setAttribute("data-wpv-extra", "1"); });
    });
  }
  // A click on a still-active hidden link (e.g. one rendered by a button handler) is stopped too.
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null; if (!a) return;
    var p = linkPath(a); if (p && isHidden(p)) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  var queued = false;
  function apply() {
    if (queued) return; queued = true;
    (window.requestAnimationFrame || setTimeout)(function () { queued = false; ensureCss(); scanLinks(); guard(); });
  }
  ["pushState", "replaceState"].forEach(function (m) {
    var orig = history[m]; if (!orig) return;
    history[m] = function () { var r = orig.apply(this, arguments); apply(); return r; };
  });
  window.addEventListener("popstate", apply);
  window.addEventListener("resize", function () { if (block) guard(); });
  function start() {
    writeRules(); apply();
    new MutationObserver(apply).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);

  W.applyVisibility = function (v) {
    if (!v || !Array.isArray(v.hidden)) return;
    cfg = { hidden: v.hidden.slice(), title: v.title || cfg.title, message: v.message != null ? v.message : cfg.message, search: { header: !(v.search && v.search.header === false), news: !(v.search && v.search.news === false) } };
    try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {}
    writeRules(); apply();
  };
  if (W.extrasReady && W.extrasReady.then) W.extrasReady.then(function (d) { if (d) W.applyVisibility(d.visibility || { hidden: [] }); });
})();
