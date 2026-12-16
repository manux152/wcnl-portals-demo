/*! WCNL: follow the device's light / dark setting on every portal (added 2026-12-13; readability pass 2026-12-16).
 * Adds or removes the "dark" class on <html> (the portals' Tailwind dark theme) from prefers-color-scheme,
 * and switches live when the phone or computer changes mode. An in-page theme toggle still works until the
 * device setting next changes. Loaded first in <head> so pages don't flash the wrong colours. */
(function () {
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  var root = document.documentElement;
  function apply(dark) {
    root.classList.toggle("dark", !!dark); root.classList.toggle("light", !dark);
    root.style.colorScheme = dark ? "dark" : "light";
    var m = document.querySelector('meta[name="theme-color"]');
    if (!m && document.head) { m = document.createElement("meta"); m.name = "theme-color"; document.head.appendChild(m); }
    if (m) m.content = dark ? "#0a1222" : "#0a1f44";
    try { window.dispatchEvent(new CustomEvent("wcnl:theme", { detail: { dark: !!dark } })); } catch (e) {}
  }

  // dark-mode colours for the extra features (fixtures extras, Road to the Final, player pages, assistant, Fan Zone)
  var D = "html.dark ";
  var css = [
    D + ".wf-countdown{background:rgba(245,158,11,.14);color:#fcd34d;border-color:rgba(252,211,77,.45)}",
    D + ".wf-live{background:rgba(220,38,38,.18);color:#fca5a5;border-color:rgba(252,165,165,.45)}",
    D + ".wf-break{background:rgba(99,102,241,.18);color:#c7d2fe;border-color:rgba(199,210,254,.4)}",
    D + ".wf-ft{background:rgba(255,255,255,.06);color:#e5e7eb;border-color:rgba(255,255,255,.14)}",
    D + ".wf-bar{background:#374151}" + D + ".wf-tw{color:#4ade80}",
    // Road to the Final
    D + ".wrd{color:#e5e7eb}" + D + ".wrd-group," + D + ".wrd-m," + D + ".wrd-rr{background:#0f1b33;border-color:rgba(201,162,39,.45);box-shadow:none}",
    D + ".wrd-gt td{border-top-color:rgba(255,255,255,.07)}" + D + ".wrd-gt td.pts," + D + ".wrd-t b," + D + ".wrd-bar b," + D + ".wrd-h3," + D + ".wrd-ch{color:#f4e3a1}",
    D + ".wrd-row:hover{background:rgba(201,162,39,.12)}" + D + ".wrd-gf," + D + ".wrd-mf{background:rgba(255,255,255,.04);border-color:rgba(255,255,255,.07);color:#94a3b8}",
    D + ".wrd-route{background:rgba(201,162,39,.12);color:#f4e3a1}" + D + ".wrd-stage{color:#94a3b8}",
    D + ".wrd-bwrap{background:linear-gradient(180deg,#0b1427,#081020);border-color:rgba(201,162,39,.45)}",
    D + ".wrd-m.proj{background:#0c162b}" + D + ".wrd-t.proj .wrd-name{color:#cbd5e1}" + D + ".wrd-t+.wrd-t{border-top-color:rgba(255,255,255,.07)}",
    D + ".wrd-line{stroke:#475569}" + D + ".wrd-mini," + D + ".wrd-bar i{background:#1f2a44}" + D + ".wrd-key," + D + ".wrd-gt th," + D + ".wrd-gt small," + D + ".wrd-tn small{color:#94a3b8}",
    D + ".wrd-logo{background:#1f2a44;color:#f4e3a1;border-color:#0f1b33}",
    D + ".wrd-mc{background:#0f1b33;color:#e5e7eb}" + D + ".wrd-mc-vs," + D + ".wrd-mc-road strong{color:#f4e3a1}" + D + ".wrd-mc-road li{border-bottom-color:rgba(255,255,255,.07)}",
    D + ".wrd-mc-note{background:rgba(245,158,11,.14);color:#fcd34d}",
    // player pages + assistant
    D + ".wx-stat{background:#111827;border-color:#1f2937}" + D + ".wx-list li{border-bottom-color:#1f2937}",
    D + ".wx-panel{background:#0f172a;color:#e5e7eb;border-color:#1f2937}" + D + ".wx-bot{background:#1f2937;color:#e5e7eb}",
    D + ".wx-chip{background:rgba(99,102,241,.16);border-color:rgba(129,140,248,.45);color:#c7d2fe}",
    D + ".wx-form{border-top-color:#1f2937}" + D + ".wx-input{background:#111827;color:#f3f4f6;border-color:#374151}",
    // Fan Zone
    D + ".wfz-root{color:#e5e7eb}" + D + ".wfz-panel{background:#0f172a;color:#e5e7eb;border-color:#1f2937}",
    D + ".wfz-input," + D + ".wfz-btn," + D + ".wfz-card," + D + ".wfz-num{border-color:#374151}" + D + ".wfz-badge{background:#1f2937}" + D + ".wfz-points{border-top-color:#374151}"
  ].join("\n");
  function addCss() { if (document.getElementById("wcnl-dark-css")) return; var st = document.createElement("style"); st.id = "wcnl-dark-css"; st.textContent = css; (document.head || document.documentElement).appendChild(st); }
  addCss();
  try { localStorage.setItem("theme", "system"); } catch (e) {}          // the main site's theme library: follow the system
  apply(mq && mq.matches);
  if (mq) { var on = function (e) { apply(e.matches); }; mq.addEventListener ? mq.addEventListener("change", on) : mq.addListener(on); }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && mq && root.classList.contains("dark") !== mq.matches && !root.hasAttribute("data-wcnl-manual")) apply(mq.matches); });
  (window.WCNL = window.WCNL || {}).isDark = function () { return root.classList.contains("dark"); };
})();

/*! WCNL dark-mode readability pass (Update 80, 2026-12-16).
 * Text, badges and buttons that were too faint on the dark background get lighter colours, and a few panels that
 * stayed white in dark mode (chat) now follow the dark theme. Only applies while <html> has the "dark" class. */
(function () {
  var root = document.documentElement, D = "html.dark ";
  // --- 1. colours that depend on each site's (or team's) theme: primary, accent, red ---------------------------
  // Lighter text versions (--wdk-*) are worked out in the browser so team colours (any colour an admin picks) stay
  // readable as text. Buttons and backgrounds keep the original colours.
  function rgbOf(css, probe) { probe.style.color = ""; probe.style.color = css; var m = getComputedStyle(probe).color.match(/[\d.]+/g); return m ? [+m[0], +m[1], +m[2]] : null; }
  function lum(c) { return c.map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce(function (s, v, i) { return s + v * [.2126, .7152, .0722][i]; }, 0); }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  function lighten(c, bg, need) { var out = c, t = 0; while (ratio(out, bg) < need && t < 0.95) { t += 0.05; out = c.map(function (v) { return Math.round(v + (255 - v) * t); }); } return out; }
  function varCss(name) { var v = getComputedStyle(root).getPropertyValue(name).trim(); if (!v) return ""; return /^[\d.]+(deg)?\s+[\d.]+%\s+[\d.]+%/.test(v) ? "hsl(" + v.split("/")[0].trim() + ")" : v; }
  var busy = false, last = "";
  function update() {
    if (!document.body || busy) return; busy = true;
    var st = document.getElementById("wcnl-dark-vars"); if (st) st.disabled = true;   // read the site's own colours, not ours
    var probe = document.createElement("span"); probe.style.display = "none"; document.body.appendChild(probe);
    var bg = [0, 0, 0];                                              // the lightest of page, card and muted panels: worst case for light text
    ["--background", "--card", "--muted"].forEach(function (n) { var c = rgbOf(varCss(n) || "#141414", probe); if (c && lum(c) > lum(bg) && lum(c) < .2) bg = c; });
    var out = [];
    [["--primary", "--wdk-primary", "#60a5fa"], ["--accent", "--wdk-accent", "#93c5fd"], ["--destructive", "--wdk-destructive", "#f87171"]].forEach(function (v) {
      var c = rgbOf(varCss(v[0]) || v[2], probe) || rgbOf(v[2], probe); var t = lighten(c, bg, 4.6);
      out.push(v[1] + ":rgb(" + t.join(",") + ")");
    });
    probe.remove();
    var css = "html.dark{" + out.join(";") + "}";
    if (!st) { st = document.createElement("style"); st.id = "wcnl-dark-vars"; document.head.appendChild(st); }
    if (css !== last) { st.textContent = css; last = css; }
    st.disabled = false; busy = false;
  }
  var queued = false; function later() { if (queued) return; queued = true; setTimeout(function () { queued = false; update(); }, 60); }
  function start() {
    update();
    // team colours and the site theme arrive after load: watch <head> style changes and <html> class/style changes
    try { new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) { var n = ms[i].target; if (n.id === "wcnl-dark-vars" || (n.parentNode && n.parentNode.id === "wcnl-dark-vars")) continue; for (var j = 0; ms[i].addedNodes && j < ms[i].addedNodes.length; j++) if (ms[i].addedNodes[j].id === "wcnl-dark-vars") return; later(); return; } }).observe(document.head, { childList: true, subtree: true, characterData: true });
      new MutationObserver(later).observe(root, { attributes: true, attributeFilter: ["class", "style"] }); } catch (e) {}
    window.addEventListener("load", later);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

  // --- 2. fixed readability rules ------------------------------------------------------------------------------
  var MUTED = "#a3acb9", RED = "#f87171", GREEN = "#4ade80", BLUE = "#7cb0ff", GOLD = "#e8c95a";
  function S(list) { return list.split(",").map(function (s) { return D + s.trim(); }).join(","); }
  var css = [
    // theme text colours (primary = league blue on the main site, the team's colour on team portals)
    S('.text-primary:not(.bg-white):not(.bg-primary-foreground):not(.bg-accent),[class~="text-primary/90"],[class~="text-primary/80"],[class~="text-primary/70"],[class~="hover:text-primary"]:hover,.ts-pos,.ts-badge:not(.ts-main)') + "{color:var(--wdk-primary)}",
    S('.text-accent:not(.bg-white):not(.bg-primary),[class~="text-accent/80"],.text-accent-foreground[class~="bg-accent/10"],.text-accent-foreground[class~="bg-accent/20"]') + "{color:var(--wdk-accent)}",
    S('.text-gold-foreground[class~="bg-gold/10"],.text-gold-foreground[class~="bg-gold/20"]') + "{color:" + GOLD + "}",
    S('.text-destructive,[class~="text-destructive/90"],[class~="text-destructive/80"],.text-red-600,.text-red-700,.text-red-800') + "{color:" + RED + "}",
    S('.text-success,[class~="text-success/80"],.text-green-600,.text-green-700,.text-emerald-600,.text-emerald-700') + "{color:" + GREEN + "}",
    S('.text-blue-600,.text-blue-700,.text-blue-800,.text-sky-700') + "{color:" + BLUE + "}",
    S('.text-indigo-600,.text-indigo-700,.text-violet-700,.text-purple-700') + "{color:#a5b4fc}",
    S('.text-amber-700,.text-amber-800,.text-yellow-700,.text-orange-700') + "{color:#fcd34d}",
    S('.text-gray-500,.text-slate-500') + "{color:" + MUTED + "}",
    // faint white text on dark footers / team-coloured header + footer
    S('[class~="text-white/40"],[class~="text-white/50"]') + "{color:rgba(255,255,255,.68)}",
    S('footer [style*="primary-foreground) / 0.5"],footer [style*="primary-foreground) / 0.6"],footer [style*="primary-foreground) / 0.7"],header [style*="primary-foreground) / 0.7"],footer [class~="text-primary-foreground/60"],footer [class~="text-primary-foreground/70"]') + "{color:hsl(var(--primary-foreground) / .9)!important}",
    // added widgets: grey helper text was #64748b / #6b7280 (about 3.5:1)
    S('.wf-muted,.wf-td,.wa-muted,.wtm-count,.wtm-sh span,.wst-tile small,.wrd-gt td.n,.wpa-h3,.wau-tag,.wau-note,.wau-log .t,.wai-tag,.wai-used,.wai-legend,.wtd-win span,.wtd-stat small,.wx-muted,.wfz-muted,.wtm-meta span:not(.wtm-div),.wtm-venue span,.wrd-bar span,.wtd-who small,.wtd-flags span:not(.on),.wa-field small,.wau-last small,.wau-built span,.wai-stats span,.wai-bar small') + "{color:" + MUTED + "}",
    S('.wf-tl,.wpy-due') + "{color:" + RED + "}" + S('.wf-tw') + "{color:" + GREEN + "}",
    S('.wa-danger,.wrg-rej,.ws-btn.d,.ec-danger') + "{color:" + RED + "!important;border-color:rgba(248,113,113,.6)!important}",
    // pale tinted chips/panels (green-50, red-50 ...) stayed light in dark mode
    S('.bg-green-50,.bg-green-100,.bg-emerald-50,.bg-emerald-100') + "{background-color:rgba(34,197,94,.16)}" + S('.bg-red-50,.bg-red-100') + "{background-color:rgba(239,68,68,.16)}",
    S('.bg-blue-50,.bg-blue-100,.bg-sky-50,.bg-indigo-50') + "{background-color:rgba(59,130,246,.16)}" + S('.bg-amber-50,.bg-amber-100,.bg-yellow-50,.bg-yellow-100') + "{background-color:rgba(245,158,11,.16)}",
    S('header .nav-link[style*="primary-foreground) / 0.8"]') + "{color:hsl(var(--primary-foreground) / .95)!important}",
    S('.wtm-div') + "{color:" + GOLD + "}",
    S('.wnw-cat,.wtd-type,.wtd-path i,.wtd-flags .on') + "{filter:brightness(1.75) saturate(.85)}",
    // W / D form boxes: white letters on mid green / grey were hard to read
    S('.wtm-form i.w,.ts-form i.ts-W') + "{background:#15803d}" + S('.wtm-form i.d,.ts-form i.ts-D') + "{background:#64748b}",
    // admin bits
    S('.wa-page a:not([class])') + "{color:" + BLUE + "}",
    S('.wp-logo.wp-ph') + "{background:#1f2937;color:#cbd5e1}" + S('.wa-zchip') + "{background:rgba(255,255,255,.08)}",
    // chat (admin Communications + coach Comms) was a white panel in dark mode
    (function () {
      var C = '[class*="bg-[hsl(220_14%_96%)]"].rounded-2xl', W = D + C;
      return [W + "{background:hsl(var(--card))!important}",
        W + " .bg-white," + W + " section.bg-white," + W + " header.bg-white{background:hsl(var(--background))!important}",
        W + ' [class*="bg-[hsl(220_14%_96%)]"]{background:hsl(var(--card))!important}',
        W + " .space-y-2 .bg-white," + W + " .bg-slate-50," + W + " .bg-slate-100," + W + " .bg-slate-200{background:hsl(var(--muted))!important}",
        W + " .bg-blue-50{background:rgba(59,130,246,.18)!important}",
        W + " .text-slate-900," + W + " .text-slate-800," + W + " .text-slate-700{color:hsl(var(--foreground))!important}",
        W + " .text-slate-600," + W + " .text-slate-500{color:" + MUTED + "!important}" + W + " .text-slate-400{color:#94a3b8!important}",
        W + " .border-slate-100," + W + " .border-slate-200," + W + " .border-blue-200{border-color:hsl(var(--border))!important}",
        W + " textarea," + W + " input{background:hsl(var(--background));color:hsl(var(--foreground))}",
        W + ' [class*="placeholder:text-slate-300"]::placeholder{color:#7b8595}'].join("\n");
    })(),
    // Email Center (admin): white cards in dark mode -> dark cards with the same gold frame (the email preview stays as sent)
    S('.ec-page') + "{color:hsl(var(--foreground))}" + S('.ec-card') + "{background:hsl(var(--card))}" + S('.ec-warn') + "{background:rgba(201,162,39,.14);color:#f4e3a1}",
    S('.ec-tab:not(.on),.ec-btn:not(.ec-gold)') + "{color:#e5e7eb}" + S('.ec-btn:not(.ec-gold)') + "{background:transparent;border-color:rgba(201,162,39,.7)}" + S('.ec-sub,.ec-plabel') + "{color:" + GOLD + "}" + S('.ec-psubj') + "{color:" + MUTED + "}",
    S('.ec-seg') + "{border-color:rgba(201,162,39,.7)}" + S('.ec-seg button:not(.on)') + "{background:transparent;color:#e5e7eb}" + S('.ec-editor') + "{border-color:#374151}",
    S('.ec-card h2,.ec-field label,.ec-link,.ec-warn a,.ec-warn b') + "{color:" + GOLD + "}" + S('.ec-card h2') + "{color:hsl(var(--foreground))}" + S('.ec-field small,.ec-titem span,.ec-switch small,.ec-muted') + "{color:" + MUTED + "}",
    // charts (coach Analytics etc.): lines/bars drawn in the theme's navy or dark red
    S('[stroke="hsl(var(--accent))"]') + "{stroke:var(--wdk-accent)}" + S('[fill="hsl(var(--accent))"]') + "{fill:var(--wdk-accent)}" + S('[stroke="hsl(var(--destructive))"]') + "{stroke:var(--wdk-destructive)}" + S('[fill="hsl(var(--destructive))"]') + "{fill:var(--wdk-destructive)}" + S('.recharts-legend-item-text') + "{color:hsl(var(--foreground))!important}",
    S('.ec-card select,.ec-card input:not([type=checkbox]):not([type=radio]),.ec-card textarea,.ec-multi') + "{background:hsl(var(--background));color:hsl(var(--foreground));border-color:#374151}"
  ].join("\n");
  var st = document.createElement("style"); st.id = "wcnl-dark-read"; st.textContent = css; (document.head || root).appendChild(st);
})();
