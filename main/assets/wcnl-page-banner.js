/*!
 * WCNL page banners (added 2026-12-14).
 * Turns the plain page titles (Community, Fixtures, Standings, Teams, Highlights, Gallery, Contact,
 * Statistics, Squad, Staff, Venue and the legal pages) into the navy and gold banner used by
 * Road to the Final: gold icon, small gold kicker, big white title, soft subtitle, gold border.
 * Full size on large screens, compact on phones. Only classes and data attributes are added to the
 * page's own elements, so the pages keep working as before.
 */
(function () {
  if (window.__wcnlPageBanner) return; window.__wcnlPageBanner = 1;
  var styled = false;
  function base() { return (window.__WCNL_BASENAME || "").replace(/\/+$/, ""); }
  function path() { var p = location.pathname; var b = base(); if (b && p.indexOf(b) === 0) p = p.slice(b.length); return ("/" + p.split("/").filter(Boolean)[0]).toLowerCase(); }
  var I = {
    community: "M12 20.5s-7.5-4.6-9.5-9.2C1 7.5 3.3 4 6.8 4c2.1 0 3.6 1.2 5.2 3 1.6-1.8 3.1-3 5.2-3 3.5 0 5.8 3.5 4.3 7.3C19.5 15.9 12 20.5 12 20.5zM8 11h8M12 7.8v6.4",
    calendar: "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 10h18M8 3v4M16 3v4M7 14h3v3H7z",
    table: "M4 4h16v16H4zM4 9h16M4 14h16M9 4v16",
    shield: "M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5z",
    play: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM10 8l6 4-6 4z",
    image: "M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3 16l5-5 4 4 3-3 6 6M15.5 9.5a1.5 1.5 0 1 0 0-.01",
    mail: "M3 6h18v12H3zM3 7l9 6 9-6",
    chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
    people: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 1 0 0-6M22 21c0-3-1.6-5-5-5.6",
    clipboard: "M9 4h6v3H9zM7 5H5v16h14V5h-2M8 12h8M8 16h5",
    pin: "M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
    doc: "M6 2h9l5 5v15H6zM14 2v6h6M9 13h7M9 17h7",
    cookie: "M21 12.5A9 9 0 1 1 11.5 3a3 3 0 0 0 4 3.5 3 3 0 0 0 5.5 6zM8.5 9.5h.01M15 15h.01M9 15.5h.01M12 12h.01",
    access: "M12 6.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM4 8.5l8 1.5 8-1.5M12 10v4.5M8.5 21l3.5-6.5 3.5 6.5",
    info: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 11v6M12 7.5h.01",
    star: "M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.5 5.8 21l1.4-7L2 9.3l7-.8z"
  };
  var PAGES = {
    "/community": ["In the community", "community"], "/fixtures": ["Match centre", "calendar"], "/standings": ["League tables", "table"],
    "/teams": ["Clubs", "shield"], "/highlights": ["Watch again", "play"], "/gallery": ["Photos", "image"], "/contact": ["Get in touch", "mail"],
    "/statistics": ["Numbers", "chart"], "/stats": ["Numbers", "chart"], "/squad": ["The squad", "people"], "/staff": ["Behind the team", "clipboard"],
    "/venue": ["Home ground", "pin"], "/privacy": ["Legal", "shield"], "/terms": ["Legal", "doc"], "/cookies": ["Legal", "cookie"], "/accessibility": ["For everyone", "access"], "/about": ["Our league", "info"], "/join-the-league": ["Clubs", "shield"], "/player-registration": ["Join the league", "clipboard"]
  };
  function iconUrl(d) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>';
    return 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '")';
  }
  function apply() {
    var p = path(), conf = PAGES[p];
    var hs = document.querySelectorAll("h1");
    for (var i = 0; i < hs.length; i++) {
      var h = hs[i], wrap = h.parentElement;
      if (!wrap || h.closest("header, nav, footer, [role=dialog]") || wrap.classList.contains("wpb")) continue;
      if (!/\btext-(4xl|5xl)\b/.test(h.className)) continue;
      var kids = wrap.children; if (kids[0] !== h || kids.length > 2 || (kids[1] && kids[1].tagName !== "P")) continue;
      var c = conf || [(window.WCNL && WCNL.brand && WCNL.brand().site_name) || "Western Conference", "star"];
      wrap.classList.add("wpb"); h.setAttribute("data-kicker", c[0]);
      wrap.style.setProperty("--wpb-icon", iconUrl(I[c[1]] || I.star));
      css();
    }
  }
  // runs in the same frame as the page render (no timer), so the plain title is never painted first
  new MutationObserver(apply).observe(document.documentElement, { childList: true, subtree: true });
  css();
  if (document.readyState !== "loading") apply(); else document.addEventListener("DOMContentLoaded", apply);

  function css() {
    if (styled) return; styled = true;
    var s = document.createElement("style"); s.setAttribute("data-wcnl", "page-banner");
    s.textContent = [
      ".wpb{--wpb-n:#0a1f44;--wpb-g:#c9a227;position:relative;overflow:hidden;display:grid!important;grid-template-columns:auto minmax(0,1fr);column-gap:clamp(14px,2.4vw,30px);row-gap:4px;align-items:center;text-align:left!important;",
      "  background:radial-gradient(120% 140% at 0% 0%,#163a78 0,var(--wpb-n) 55%,#06142e 100%);color:#fff;border:2px solid var(--wpb-g);border-radius:18px;padding:clamp(14px,2.2vw,26px) clamp(16px,2.6vw,34px);margin-bottom:clamp(18px,3vw,32px)!important;box-shadow:0 14px 34px rgba(10,31,68,.18)}",
      ".wpb::before{content:'';grid-row:1/span 2;grid-column:1;align-self:center;width:clamp(38px,5.2vw,66px);height:clamp(38px,5.2vw,66px);background:linear-gradient(160deg,#f4e3a1 0%,#d9b23c 45%,#a8841c 100%);-webkit-mask:var(--wpb-icon) center/contain no-repeat;mask:var(--wpb-icon) center/contain no-repeat;filter:drop-shadow(0 2px 6px rgba(0,0,0,.35))}",
      ".wpb::after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 30%,rgba(244,227,161,.16) 45%,transparent 60%);transform:translateX(-100%);animation:wpbShine 5s 1s infinite}",
      "@keyframes wpbShine{0%{transform:translateX(-100%)}40%,100%{transform:translateX(100%)}}",
      ".wpb>h1{grid-column:2;margin:0!important;color:#fff!important;font-size:clamp(24px,3.4vw,44px)!important;line-height:1.08!important;display:block!important;letter-spacing:.005em}",
      ".wpb>h1>svg{display:none}",
      ".wpb>h1::before{content:attr(data-kicker);display:block;font-family:Inter,system-ui,sans-serif;font-size:clamp(10px,.95vw,13px);font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:#e6c65a;margin-bottom:clamp(4px,.8vw,10px);line-height:1.2}",
      ".wpb>p{grid-column:2;margin:0!important;max-width:60ch!important;color:#cbd5e1!important;font-size:clamp(13px,1.25vw,17px)!important;line-height:1.45!important;text-align:left!important}",
      ".pt-24:has(>.wpb),.pt-20:has(>.wpb),.pt-24:has(>div>.wpb:first-child){padding-top:clamp(16px,2.6vw,40px)!important}",
      "@media (max-width:640px){.wpb{border-radius:14px;row-gap:2px}.wpb>p{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}}",
      "@media (prefers-reduced-motion:reduce){.wpb::after{animation:none;display:none}}",
      "html.dark .wpb{box-shadow:0 14px 34px rgba(0,0,0,.45)}"
    ].join("\n");
    document.head.appendChild(s);
  }
})();
