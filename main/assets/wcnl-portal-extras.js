/*
 * WCNL public portal extras (added 2026-12-13): main site and team portals.
 *  - Media display: whole images and videos (no forced crop or zoom), set in admin
 *  - Footer feature: an image with a title, motto and vision above the site footer
 *  - Team portals: team footer and team colours (colours only when the league admin allows it).
 *    Both are edited in the admin panel (Team Portals), by admins or users whose custom role
 *    includes "Team Portal (own team)".
 * Set window.WNCL_CONFIG.PORTAL = "main" or "team".
 */
(function () {
  "use strict";
  var W = window.WCNL = window.WCNL || {};
  var C = window.WNCL_CONFIG || {};
  var PORTAL = C.PORTAL || "main";
  var API = C.PORTAL_API || "/api";
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "value") n.value = v; else if (k === "checked") n.checked = !!v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function addStyle(id, text) { var s = document.getElementById(id); if (!s) { s = el("style", { id: id }); document.head.appendChild(s); } s.textContent = text; }
  function base() { return (window.__WCNL_BASENAME || "").replace(/\/$/, ""); }
  function teamSlug() { var p = location.pathname.slice(base().length).split("/").filter(Boolean); return p[0] || ""; }
  function mediaUrl(u) { if (!u) return ""; if (/^(https?:|data:|blob:)/.test(u)) return u; return u.charAt(0) === "/" ? u : "/" + u; }

  // ------------------------------------------------------------ media display
  function applyMedia(m) {
    m = m || {}; var fit = m.fit !== "cover", banners = m.banners === "contain", zoom = !!m.hover_zoom;
    var css = "";
    if (fit) css += "img.object-cover:not(.rounded-full):not(.absolute),video.object-cover:not(.absolute){object-fit:contain!important;background-color:rgba(15,23,42,.06)}" +
      ".wcnl-lightbox img,.wcnl-lightbox video{object-fit:contain!important}";
    if (fit && banners) css += "img.object-cover.absolute:not(.rounded-full),video.object-cover.absolute{object-fit:contain!important;background-color:rgba(15,23,42,.6)}";
    if (!zoom) css += "img,video{--tw-scale-x:1!important;--tw-scale-y:1!important}";
    addStyle("wcnl-media-fit", css);
  }

  // ------------------------------------------------------------ footer feature
  var FCSS = ".wcnl-ff{padding:2.5rem 1.5rem;border-bottom:1px solid rgba(255,255,255,.12)}.wcnl-ff-in{max-width:80rem;margin:0 auto;display:grid;gap:1.75rem;align-items:center;grid-template-columns:minmax(0,320px) 1fr}" +
    ".wcnl-ff.right .wcnl-ff-in{grid-template-columns:1fr minmax(0,320px)}.wcnl-ff.right .wcnl-ff-img{order:2}.wcnl-ff.center .wcnl-ff-in{grid-template-columns:1fr;text-align:center;justify-items:center}" +
    ".wcnl-ff.noimg .wcnl-ff-in{grid-template-columns:1fr}@media(max-width:760px){.wcnl-ff-in,.wcnl-ff.right .wcnl-ff-in{grid-template-columns:1fr}.wcnl-ff.right .wcnl-ff-img{order:0}}" +
    ".wcnl-ff-img img{display:block;width:100%;height:auto;max-height:260px;object-fit:contain;border-radius:12px}" +
    ".wcnl-ff h3{margin:0 0 .35rem;font-size:1.5rem;font-weight:700;letter-spacing:.02em}.wcnl-ff-motto{font-size:1.15rem;font-style:italic;margin:0 0 .6rem;opacity:.95}" +
    ".wcnl-ff-motto::before{content:'“'}.wcnl-ff-motto::after{content:'”'}.wcnl-ff-vision{margin:0;line-height:1.65;opacity:.85;white-space:pre-line;max-width:60rem}" +
    ".wcnl-ff-accent{display:inline-block;width:48px;height:3px;border-radius:2px;margin-bottom:.75rem}";
  function footerNode(f, accent) {
    var has = f && f.enabled && (f.image || f.title || f.motto || f.vision);
    if (!has) return null;
    var n = el("section", { class: "wcnl-ff " + ((f && f.layout) || "left") + (f && f.image ? "" : " noimg"), "data-wcnl-ff": "1" });
    var text = el("div", null, has ? [el("span", { class: "wcnl-ff-accent", style: "background:" + (accent || "#FFD700") }),
      f.title ? el("h3", { text: f.title }) : null, f.motto ? el("p", { class: "wcnl-ff-motto", text: f.motto }) : null,
      f.vision ? el("p", { class: "wcnl-ff-vision", text: f.vision }) : null] : []);
    n.appendChild(el("div", { class: "wcnl-ff-in" }, [has && f.image ? el("div", { class: "wcnl-ff-img" }, [el("img", { src: mediaUrl(f.image), alt: f.title || "", loading: "lazy" })]) : null, text]));
    if (!has) n.style.padding = ".5rem 1.5rem";
    return n;
  }
  function mountFooter(makeNode) {
    addStyle("wcnl-ff-css", FCSS);
    var current = null, key = "";
    function place() {
      var ft = document.querySelector("footer");
      if (!ft) return;
      if (current && current.parentNode === ft && ft.firstChild === current) return;
      var n = makeNode(); if (!n) return;
      current = n; ft.insertBefore(n, ft.firstChild);
    }
    new MutationObserver(function () { place(); }).observe(document.body, { childList: true, subtree: true });
    place();
    return function refresh() { if (current) current.remove(); current = null; place(); };
  }

  // ------------------------------------------------------------ team colours
  function hexToHsl(h) {
    h = (h || "").replace("#", ""); if (h.length !== 6) return null;
    var r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, s = 0, hh = 0;
    if (mx !== mn) { var d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
      hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh /= 6; }
    return { h: Math.round(hh * 360), s: Math.round(s * 100), l: Math.round(l * 100), lum: 0.2126 * r + 0.7152 * g + 0.0722 * b };
  }
  function hsl(o, dl) { return o.h + " " + o.s + "% " + Math.max(0, Math.min(100, o.l + (dl || 0))) + "%"; }
  function applyTheme(t) {
    t = t || {}; var css = "";
    var p = hexToHsl(t.primary), a = hexToHsl(t.accent);
    if (p) css += "--primary:" + hsl(p) + ";--team-primary:" + hsl(p) + ";--ring:" + hsl(p) + ";--primary-foreground:" + (p.lum > .6 ? "222 47% 11%" : "0 0% 100%") + ";" +
      "--gradient-hero:linear-gradient(135deg,hsl(" + hsl(p) + ") 0%,hsl(" + hsl(p, 10) + ") 100%);--shadow-card:0 4px 20px -4px hsl(" + hsl(p) + " / .15);";
    if (a) css += "--accent:" + hsl(a) + ";--team-accent:" + hsl(a) + ";--team-accent-dark:" + hsl(a, -8) + ";--accent-foreground:" + (a.lum > .55 ? "222 100% 15%" : "0 0% 100%") + ";" +
      "--gradient-accent:linear-gradient(135deg,hsl(" + hsl(a) + ") 0%,hsl(" + hsl(a, -8) + ") 100%);";
    addStyle("wcnl-team-theme", css ? ":root{" + css + "}" : "");
  }

  // ------------------------------------------------------------ main site
  function initMain() {
    var ready = W.extrasReady || Promise.resolve();
    ready.then(function () {
      var ex = W.extras || {};
      applyMedia(ex.media);
      if (ex.footer && ex.footer.enabled) mountFooter(function () { return footerNode(ex.footer, "#FFD700"); });
    });
  }

  // ------------------------------------------------------------ team portal
  var teamData = null;
  function initTeam() {
    applyMedia({ fit: "contain" });
    var slug = teamSlug();
    if (!slug) return;
    fetch(API + "/team_portal.php?slug=" + encodeURIComponent(slug)).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.success) return;
      teamData = j.data;
      applyMedia(j.data.media); applyTheme(j.data.theme);
      mountFooter(function () { return footerNode(teamData.footer, (teamData.theme && teamData.theme.footerAccent) || "hsl(var(--accent))"); });
    }).catch(function () {});
  }

  W.applyTeamTheme = applyTheme;
  function start() { if (PORTAL === "team") initTeam(); else initMain(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
