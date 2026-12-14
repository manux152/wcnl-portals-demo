/*!
 * WCNL public article styles + About page + SEO (added 2026-12-13).
 * - Styles everything written with the admin Writer (headings, tables, quotes, callouts, images with captions,
 *   video embeds, checklists, buttons) on news articles and custom pages, in light and dark mode.
 * - Renders the About page from the admin "Pages & About" page with address "about" (falls back to a default).
 * - Uses the SEO title/description set in News Studio for the browser title and share previews, and shows tags.
 */
(function () {
  "use strict";
  var W = (window.WCNL = window.WCNL || {});
  function cfg() { return window.WNCL_CONFIG || {}; }
  function bases() { var b = ["/api", "/public-portal/api"], m = cfg().MAIN_SITE_BASE; if (m) b.push(String(m).replace(/\/+$/, "") + "/api"); return b; }
  function getJSON(path) {
    var list = bases();
    return (function next(i) {
      if (i >= list.length) return Promise.reject(new Error("not found"));
      return fetch(list[i] + path, { headers: { Accept: "application/json" } }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) { if (!j || j.success === false) throw 0; return j; }).catch(function () { return next(i + 1); });
    })(0);
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function siteName() { try { return (W.brand && (W.brand() || {}).site_name) || "Western Conference"; } catch (e) { return "Western Conference"; } }

  var P = ".prose,.ww-prose";
  function sel(x) { return P.split(",").map(function (p) { return x.split(",").map(function (y) { return p + " " + y.trim(); }).join(","); }).join(","); }
  var CSS = [
    P.split(",").join(",") + "{font-size:1.06rem;line-height:1.75;color:inherit;max-width:100%}",
    sel("h1") + "{font-size:2em;line-height:1.2;margin:.8em 0 .4em;font-weight:700}",
    sel("h2") + "{font-size:1.55em;line-height:1.25;margin:1.3em 0 .5em;font-weight:700;color:#0a1f44}",
    sel("h3") + "{font-size:1.25em;margin:1.2em 0 .4em;font-weight:600}",
    sel("h4") + "{font-size:1.02em;margin:1.1em 0 .35em;font-weight:700;text-transform:uppercase;letter-spacing:.04em}",
    sel("p") + "{margin:0 0 1em}",
    sel("a") + "{color:#1d4ed8;text-decoration:none}",
    sel("ul,ol") + "{padding-left:1.6em;margin:0 0 1em}" + sel("ul") + "{list-style:disc}" + sel("ol") + "{list-style:decimal}" + sel("li") + "{margin:.25em 0}",
    sel("blockquote") + "{margin:1.4em 0;padding:.5em 1.2em;border-left:4px solid #c9a227;background:rgba(201,162,39,.08);border-radius:0 8px 8px 0;font-style:italic}",
    sel("pre") + "{background:#0b1220;color:#e2e8f0;padding:12px 14px;border-radius:8px;overflow:auto;font-size:.88em}",
    sel("hr") + "{border:0;height:2px;background:linear-gradient(90deg,transparent,#c9a227,transparent);margin:2em 0}",
    sel("table") + "{border-collapse:collapse;width:100%;margin:1.2em 0;font-size:.95em;display:block;overflow-x:auto}",
    sel("th,td") + "{border:1px solid #cbd5e1;padding:8px 11px;text-align:left;vertical-align:top}",
    sel("th") + "{background:#0a1f44;color:#fff;font-weight:600}" + sel("tbody tr:nth-child(even) td") + "{background:rgba(148,163,184,.1)}",
    sel("figure") + "{margin:1.4em auto;display:table;max-width:100%}" + sel("figure img") + "{max-width:100%;height:auto;border-radius:10px;display:block}",
    sel("img") + "{max-width:100%;height:auto}" + sel("figcaption") + "{display:table-caption;caption-side:bottom;font-size:.86em;color:#64748b;text-align:center;padding-top:6px}",
    sel("figure.ww-w-s") + "{width:30%}" + sel("figure.ww-w-m") + "{width:55%}" + sel("figure.ww-w-l") + "{width:80%}" + sel("figure.ww-w-f") + "{width:100%}",
    sel("figure.ww-left") + "{float:left;margin:.3em 1.4em .8em 0}" + sel("figure.ww-right") + "{float:right;margin:.3em 0 .8em 1.4em}",
    "@media(max-width:640px){" + sel("figure.ww-left,figure.ww-right") + "{float:none;width:100%!important;margin:1em 0}" + sel("figure.ww-w-s,figure.ww-w-m") + "{width:100%}}",
    sel(".ww-video") + "{position:relative;padding-top:56.25%;margin:1.4em 0;border-radius:12px;overflow:hidden;background:#000;clear:both}" + sel(".ww-video iframe,.ww-video video") + "{position:absolute;inset:0;width:100%;height:100%;border:0}",
    sel(".ww-callout") + "{border-radius:10px;padding:.9em 1.2em;margin:1.3em 0;border:1px solid;border-left-width:5px}" + sel(".ww-callout p:last-child") + "{margin-bottom:0}",
    sel(".ww-info") + "{background:#eff6ff;border-color:#bfdbfe;border-left-color:#2563eb;color:#1e3a8a}" + sel(".ww-success") + "{background:#f0fdf4;border-color:#bbf7d0;border-left-color:#16a34a;color:#14532d}",
    sel(".ww-warning") + "{background:#fffbeb;border-color:#fde68a;border-left-color:#d97706;color:#78350f}" + sel(".ww-gold") + "{background:#0a1f44;border-color:#0a1f44;border-left-color:#c9a227;color:#fff}",
    sel("a.ww-btn") + "{display:inline-block;background:#c9a227;color:#0a1f44!important;font-weight:700;padding:.6em 1.4em;border-radius:999px;border:0!important}",
    sel("ul.ww-check") + "{list-style:none;padding-left:.2em}" + sel("ul.ww-check li") + "{position:relative;padding-left:1.8em}",
    sel("ul.ww-check li:before") + "{content:'';position:absolute;left:0;top:.35em;width:1.05em;height:1.05em;border:2px solid #94a3b8;border-radius:4px;box-sizing:border-box}",
    sel("ul.ww-check li[data-checked=true]:before") + "{background:#16a34a;border-color:#16a34a;box-shadow:inset 0 0 0 2px #fff}",
    sel("mark") + "{background:#fef08a;padding:0 .1em;border-radius:2px}",
    ".wcnl-tagrow{display:flex;flex-wrap:wrap;gap:6px;margin:24px 0 0}.wcnl-tagrow span{background:rgba(10,31,68,.07);border-radius:999px;padding:3px 11px;font-size:13px}",
    ".wcnl-about-hero{background:linear-gradient(135deg,#0a1f44,#13306a);color:#fff;padding:72px 20px 56px;text-align:center;border-bottom:4px solid #c9a227}",
    ".wcnl-about-hero h1{font-size:clamp(2rem,5vw,3.2rem);font-weight:700;margin:0 0 10px}.wcnl-about-hero p{font-size:1.15rem;opacity:.85;max-width:720px;margin:0 auto}",
    ".wab-hero-wrap{max-width:1400px;margin:0 auto;padding:clamp(12px,2.3vw,32px) clamp(12px,4.4vw,60px) 0}.wab-hero-wrap .wab-hero{margin-bottom:8px!important}.wab-hero>p{margin:0}",
    ".wcnl-about-body{max-width:920px;margin:0 auto;padding:36px 20px 70px}",
    ".wcnl-about-hero{position:relative;overflow:hidden}.wcnl-about-hero h1,.wcnl-about-hero p{position:relative}",
    ".wab-orbs i{position:absolute;border-radius:50%;filter:blur(2px);opacity:.35;animation:wabFloat 9s ease-in-out infinite}.wab-orbs i:nth-child(1){width:220px;height:220px;left:-60px;top:-60px;background:radial-gradient(circle,#c9a227,transparent 70%)}.wab-orbs i:nth-child(2){width:160px;height:160px;right:8%;bottom:-50px;background:radial-gradient(circle,#3b82f6,transparent 70%);animation-delay:-3s}.wab-orbs i:nth-child(3){width:90px;height:90px;right:30%;top:20px;background:radial-gradient(circle,#e9c84a,transparent 70%);animation-delay:-6s}",
    "@keyframes wabFloat{0%,100%{transform:translate(0,0)}50%{transform:translate(18px,-14px)}}",
    ".wab-toc{position:sticky;top:76px;z-index:20;display:flex;gap:6px;overflow-x:auto;padding:10px 16px;background:hsl(var(--background,0 0% 100%) / .92);backdrop-filter:blur(6px);border-bottom:1px solid hsl(var(--border,214 32% 91%));justify-content:center;scrollbar-width:none}",
    ".wab-toc a{white-space:nowrap;padding:6px 12px;border-radius:999px;font-size:13px;font-weight:600;color:inherit;border:1px solid transparent}.wab-toc a:hover{border-color:#c9a227}.wab-toc a.on{background:#0a1f44;color:#fff}",
    ".wab-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:1.4em 0}.wab-stat{display:flex;flex-direction:column;align-items:center;gap:2px;padding:18px 10px;border-radius:16px;background:linear-gradient(160deg,#0a1f44,#16306b);color:#fff;border-bottom:3px solid #c9a227;text-align:center}",
    ".wab-si{font-size:22px}.wab-stat b{font-size:2.1rem;line-height:1.1;color:#e9c84a;font-variant-numeric:tabular-nums}.wab-sl{font-size:13px;opacity:.85}",
    ".wab-divs{margin:1.2em 0;border:1px solid hsl(var(--border,214 32% 91%));border-radius:16px;overflow:hidden}.wab-tabs{display:flex;flex-direction:column;align-items:center;gap:6px;padding:16px;background:rgba(10,31,68,.04)}",
    ".wab-tab{width:var(--w);min-width:200px;display:flex;align-items:center;justify-content:center;gap:10px;padding:9px 12px;border-radius:10px;border:1px solid #d6dbe4;background:#fff;color:#0a1f44;font-weight:700;cursor:pointer;transition:transform .15s,background .15s}.wab-tab:hover{transform:scale(1.02);border-color:#c9a227}",
    ".wab-tab[aria-selected=true]{background:#0a1f44;color:#fff;border-color:#0a1f44}.wab-lv{width:22px;height:22px;border-radius:50%;background:#c9a227;color:#0a1f44;font-size:12px;display:inline-flex;align-items:center;justify-content:center}",
    ".wab-panel{padding:16px}.wab-ph{display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:12px}.wab-ph span{font-size:13px;color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".wab-dgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px}.wab-club{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;border:1px solid hsl(var(--border,214 32% 91%));color:inherit;font-weight:600;font-size:14px;animation:wabIn .4s both;transition:transform .15s,border-color .15s}.wab-club:hover{transform:translateY(-2px);border-color:#c9a227}",
    "@keyframes wabIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}",
    ".wab-wall{margin:1.2em 0}.wab-wh{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;font-size:14px;color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".wab-q{padding:8px 12px;border-radius:999px;border:1px solid #d6dbe4;min-width:200px;background:transparent;color:inherit;font:inherit;font-size:14px}",
    ".wab-wgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:10px}.wab-wgrid .wab-club{flex-direction:column;text-align:center;font-size:12px;padding:12px 6px;gap:6px}.wab-wgrid .wab-club:hover{transform:translateY(-4px) rotate(-1deg)}",
    ".wab-leaders{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin:1.2em 0}.wab-lead{display:flex;flex-direction:column;align-items:center;gap:4px;padding:18px 12px;border-radius:16px;border:1px solid hsl(var(--border,214 32% 91%));border-top:4px solid #c9a227;text-align:center}",
    ".wab-lk{font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#a8861b}.wab-ln{font-weight:800;color:inherit}.wab-lt{font-size:13px;color:hsl(var(--muted-foreground,215 16% 47%))}.wab-lv2 b{font-size:1.4rem;color:#0a1f44}",
    ".wab-vote{grid-column:1/-1;justify-self:center;padding:10px 18px;border-radius:12px;background:#c9a227;color:#0a1f44!important;font-weight:800}",
    ".ww-prose .ww-timeline{position:relative;margin:1.4em 0;padding:0}.ww-prose .ww-timeline:before{content:'';position:absolute;left:50%;top:0;bottom:0;width:3px;background:linear-gradient(#c9a227,#0a1f44);transform:translateX(-50%);border-radius:3px}",
    ".ww-prose .ww-tl-item{position:relative;width:calc(50% - 28px);padding:14px 16px;border-radius:14px;background:hsl(var(--card,0 0% 100%));border:1px solid hsl(var(--border,214 32% 91%));box-shadow:0 4px 14px rgba(10,31,68,.08);margin-bottom:16px}",
    ".ww-prose .ww-tl-item:nth-child(odd){margin-right:auto}.ww-prose .ww-tl-item:nth-child(even){margin-left:auto}",
    ".ww-prose .ww-tl-item:after{content:'';position:absolute;top:18px;width:16px;height:16px;border-radius:50%;background:#c9a227;border:3px solid #0a1f44}.ww-prose .ww-tl-item:nth-child(odd):after{right:-37px}.ww-prose .ww-tl-item:nth-child(even):after{left:-37px}",
    ".ww-prose .ww-tl-item h4{margin:0 0 4px;font-size:1.3em;color:#a8861b}.ww-prose .ww-tl-item p{margin:0}",
    ".wab-rev{opacity:0;transform:translateY(18px);transition:opacity .6s,transform .6s}.wab-rev.in{opacity:1;transform:none}",
    ".ww-prose .ww-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin:1.2em 0}.ww-prose .ww-card{padding:18px;border-radius:16px;background:hsl(var(--card,0 0% 100%));border:1px solid hsl(var(--border,214 32% 91%));border-top:4px solid #c9a227;transition:transform .2s,box-shadow .2s}",
    ".ww-prose .ww-card.in:hover{transform:translateY(-4px);box-shadow:0 12px 26px rgba(10,31,68,.14)}.ww-prose .ww-card h4{margin:0 0 6px;font-size:1.1em}.ww-prose .ww-card p{margin:0;font-size:.95em}",
    ".ww-prose .ww-faq{margin:1.2em 0;border-radius:16px;border:1px solid hsl(var(--border,214 32% 91%));overflow:hidden}.ww-prose .ww-faq-item{border-bottom:1px solid hsl(var(--border,214 32% 91%))}.ww-prose .ww-faq-item:last-child{border:0}",
    ".wab-fq{width:100%;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:16px 18px;background:none;border:0;color:inherit;font:inherit;font-weight:700;text-align:left;cursor:pointer}.wab-fq:hover{background:rgba(201,162,39,.08)}",
    ".wab-fq i{font-style:normal;width:28px;height:28px;flex:none;border-radius:50%;background:#0a1f44;color:#e9c84a;display:flex;align-items:center;justify-content:center;font-size:18px;transition:transform .25s}.ww-faq-item.open .wab-fq i{transform:rotate(45deg)}",
    ".wab-fa{display:grid;grid-template-rows:0fr;transition:grid-template-rows .3s}.ww-faq-item.open .wab-fa{grid-template-rows:1fr}.wab-fai{overflow:hidden;padding:0 18px}.ww-faq-item.open .wab-fai{padding-bottom:14px}.wab-fai p{margin:0 0 .5em}",
    ".ww-prose .ww-cta{margin:1.6em 0;padding:28px;border-radius:18px;text-align:center;background:radial-gradient(ellipse at 100% 0%,rgba(201,162,39,.35),transparent 55%),#0a1f44;color:#fff;border:2px solid #c9a227}.ww-prose .ww-cta h3{margin:0 0 6px;color:#e9c84a;font-size:1.5em}.ww-prose .ww-cta p{margin:0 0 10px}",
    ".ww-prose a.wab-club,.ww-prose a.wab-ln,html.dark .ww-prose a.wab-club,html.dark .ww-prose a.wab-ln{color:inherit}.ww-prose a.wab-club:hover .wab-cn{color:#a8861b}html.dark .ww-prose a.wab-club:hover .wab-cn{color:#e9c84a}",
    "@media(max-width:700px){.wab-dgrid{grid-template-columns:repeat(2,minmax(0,1fr))}.wab-dgrid .wab-club{font-size:12.5px;padding:6px 8px;gap:6px}.wab-wgrid{grid-template-columns:repeat(3,minmax(0,1fr))}.wab-stats{grid-template-columns:repeat(2,1fr)}.ww-prose .ww-timeline:before{left:10px}.ww-prose .ww-tl-item{width:auto;margin-left:30px!important}.ww-prose .ww-tl-item:after{left:-29px!important;right:auto!important}.wab-tabs{padding:12px 10px;gap:5px}.wab-tab{min-width:0;width:calc(40% + var(--w) * .6);padding:8px 8px;gap:7px;font-size:14px;border-radius:9px}.wab-tab .wab-lv{width:20px;height:20px;font-size:11px;flex:none}.wab-toc{justify-content:flex-start;top:64px}}",
    "html.dark .wab-tab{background:#111827;border-color:#334155;color:#e5e7eb}html.dark .wab-tab{background:transparent;border-color:#334155;color:#e5e7eb}html.dark .wab-tab[aria-selected=true]{background:#1e3a6e;color:#fff;border-color:#1e3a6e}html.dark .wab-tabs{background:rgba(255,255,255,.03)}html.dark .wab-lv2 b{color:#e9c84a}html.dark .wab-toc a.on{background:#c9a227;color:#0a1f44}html.dark .wab-q{border-color:#334155}",
    "html.dark " + sel("h2").split(",").join(",html.dark ") + "{color:#f1d77a}",
    "html.dark " + sel("a").split(",").join(",html.dark ") + "{color:#93c5fd}",
    "html.dark " + sel("th,td").split(",").join(",html.dark ") + "{border-color:#334155}html.dark " + sel("th").split(",").join(",html.dark ") + "{background:#1e3a8a}",
    "html.dark " + sel(".ww-info").split(",").join(",html.dark ") + "{background:#0c1a33;border-color:#1e3a8a;color:#bfdbfe}",
    "html.dark " + sel(".ww-success").split(",").join(",html.dark ") + "{background:#052e16;border-color:#14532d;color:#bbf7d0}",
    "html.dark " + sel(".ww-warning").split(",").join(",html.dark ") + "{background:#2a1a05;border-color:#78350f;color:#fde68a}",
    "html.dark " + sel("mark").split(",").join(",html.dark ") + "{background:#854d0e;color:#fef9c3}html.dark .wcnl-tagrow span{background:rgba(255,255,255,.08)}"
  ].join("\n");
  function addCss() { if (document.querySelector("style[data-wcnl=article]")) return; var s = document.createElement("style"); s.setAttribute("data-wcnl", "article"); s.textContent = CSS; document.head.appendChild(s); }

  function AB(kind) { return '<div class="ww-auto ww-auto-' + kind + '"></div>'; }
  var DEFAULT_ABOUT = function (n) {
    return "<h2>Who we are</h2><p>The " + esc(n) + " brings together clubs from across the region in a league pyramid, from the Premier Division down through the lower divisions, with promotion and relegation every season.</p>" + AB("stats") +
      '<div class="ww-callout ww-gold"><p><strong>Our mission:</strong> grow football in the west, from grassroots to the top flight, with fair play at the heart of every match.</p></div>' +
      '<h2>What we stand for</h2><div class="ww-cards"><div class="ww-card"><h4>⚽ Fair play</h4><p>Respect for opponents, officials and fans in every match.</p></div><div class="ww-card"><h4>🌱 Grassroots</h4><p>A path for every player, from the local pitch to the top flight.</p></div><div class="ww-card"><h4>🤝 Community</h4><p>Clubs at the heart of their towns, bringing people together.</p></div></div>' +
      "<h2>The league pyramid</h2><p>Pick a division to see its clubs.</p>" + AB("divisions") + "<h2>Season stars</h2>" + AB("leaders") + "<h2>Our clubs</h2>" + AB("teams") +
      '<div class="ww-cta"><h3>Get in touch</h3><p>For registrations, sponsorship or media requests, our team is happy to help.</p><p><a class="ww-btn" href="/contact">Contact the league</a></p></div>';
  };
  var DEFAULT_ABOUT_OLD = function (n) {
    return "<h2>Who we are</h2><p>The " + esc(n) + " brings together clubs from across the region in a league pyramid, from the Premier Division down through the lower divisions, with promotion and relegation every season.</p>" +
      '<div class="ww-callout ww-gold"><p><strong>Our mission:</strong> grow football in the west, from grassroots to the top flight, with fair play at the heart of every match.</p></div>' +
      "<h2>How the league works</h2><ul><li>Premier Division: the top four finish in the blue zone, the bottom three are relegated.</li><li>Lower divisions: promotion, play-off and relegation places.</li><li>Cup competitions run alongside the league season.</li></ul>" +
      '<h2>Get in touch</h2><p>For registrations, sponsorship or media requests, use the <a href="/contact">contact page</a>.</p>';
  };
  W.__aboutRender = null;
  window.__wcnlAboutPage = function (node) {
    addCss();
    var n = siteName();
    function render(title, lead, html) {
      node.innerHTML = '<div class="wab-hero-wrap"><section class="wab-hero"><h1 class="text-4xl font-bold">' + esc(title) + "</h1>" + (lead ? "<p>" + esc(lead) + "</p>" : "") + '</section></div><nav class="wab-toc" aria-label="On this page"></nav><div class="wcnl-about-body"><div class="ww-prose">' + html + "</div></div>";
      try { enhanceAbout(node); } catch (e) { if (window.console) console.warn("about enhance", e); }
    }
    render("About the " + n, "", '<p style="opacity:.6">Loading…</p>');
    getJSON("/pages.php?action=get&slug=about").then(function (j) {
      var p = j.data || {}; render(p.title || "About the " + n, p.excerpt || "", p.content || DEFAULT_ABOUT(n));
      setMeta(p.title || "About", p.excerpt || "");
    }).catch(function () { render("About the " + n, "Who we are, what we stand for and how the league works.", DEFAULT_ABOUT(n)); });
  };

  /* ---------------- interactive About blocks (added 2026-12-13) ---------------- */
  function h(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function onVisible(n, fn) {
    if (!("IntersectionObserver" in window)) { fn(); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(); } }); }, { threshold: 0.25 }); io.observe(n);
  }
  function countUp(n, to) {
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !to) { n.textContent = Number(to || 0).toLocaleString(); return; }
    var t0 = null, dur = 1400; (function step(ts) { if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 3); n.textContent = Math.round(to * e).toLocaleString(); if (p < 1) requestAnimationFrame(step); })(performance.now());
  }
  function teamLink(t, size, withName) {
    var href = W.teamPortalUrl ? W.teamPortalUrl(t.name) : null;
    var a = h(href ? "a" : "div", "wab-club");
    if (href) { a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; a.title = "Open " + t.name + " team portal"; }
    a.appendChild(W.teamAvatarEl ? W.teamAvatarEl(t.name, t.logo, size) : h("span", "wab-ini", esc((t.name || "?").slice(0, 2))));
    if (withName !== false) a.appendChild(h("span", "wab-cn", esc(t.name)));
    return a;
  }
  var aboutData = null;
  function loadAbout() { if (!aboutData) aboutData = getJSON("/about_data.php").then(function (j) { return j.data; }).catch(function (e) { aboutData = null; throw e; }); return aboutData; }
  function blockStats(b) {
    b.innerHTML = ""; b.className = "wab-stats";
    var defs = [["clubs", "Clubs", "🛡️"], ["players", "Players", "👟"], ["matches", "Matches played", "🏟️"], ["goals", "Goals scored", "⚽"]], nums = {};
    defs.forEach(function (d) { var c = h("div", "wab-stat"); c.appendChild(h("span", "wab-si", d[2])); nums[d[0]] = h("b", "", "0"); c.appendChild(nums[d[0]]); c.appendChild(h("span", "wab-sl", d[1])); b.appendChild(c); });
    loadAbout().then(function (d) { onVisible(b, function () { defs.forEach(function (x) { countUp(nums[x[0]], d[x[0]]); }); }); }).catch(function () { b.remove(); });
  }
  function blockDivisions(b) {
    b.innerHTML = ""; b.className = "wab-divs";
    loadAbout().then(function (d) {
      var divs = (d.divisions || []).filter(function (x) { return x.teams && x.teams.length; }); if (!divs.length) { b.remove(); return; }
      var tabs = h("div", "wab-tabs"), panel = h("div", "wab-panel"); tabs.setAttribute("role", "tablist");
      function show(i) {
        [].forEach.call(tabs.children, function (x, k) { x.setAttribute("aria-selected", String(k === i)); });
        panel.innerHTML = ""; var dv = divs[i];
        var head = h("div", "wab-ph", "<b>" + esc(dv.name) + "</b><span>" + dv.teams.length + " clubs · level " + (i + 1) + " of " + divs.length + "</span>"); panel.appendChild(head);
        var grid = h("div", "wab-dgrid"); dv.teams.forEach(function (t, k) { var c = teamLink(t, 40); c.style.animationDelay = Math.min(k, 20) * 30 + "ms"; grid.appendChild(c); }); panel.appendChild(grid);
      }
      divs.forEach(function (dv, i) {
        var bt = h("button", "wab-tab"); bt.type = "button"; bt.setAttribute("role", "tab");
        bt.innerHTML = '<span class="wab-lv">' + (i + 1) + "</span>" + esc(dv.name); bt.style.setProperty("--w", (100 - i * Math.min(18, 60 / Math.max(1, divs.length - 1))) + "%");
        bt.addEventListener("click", function () { show(i); }); tabs.appendChild(bt);
      });
      b.appendChild(tabs); b.appendChild(panel); show(0);
    }).catch(function () { b.remove(); });
  }
  function blockTeams(b) {
    b.innerHTML = ""; b.className = "wab-wall";
    loadAbout().then(function (d) {
      var all = []; (d.divisions || []).forEach(function (x) { all = all.concat(x.teams || []); });
      if (!all.length) { b.remove(); return; }
      all.sort(function (x, y) { return x.name.localeCompare(y.name); });
      var q = h("input", "wab-q"); q.type = "search"; q.placeholder = "Find a club…"; q.setAttribute("aria-label", "Find a club");
      var grid = h("div", "wab-wgrid"); all.forEach(function (t) { var c = teamLink(t, 56); c.setAttribute("data-n", t.name.toLowerCase()); grid.appendChild(c); });
      q.addEventListener("input", function () { var v = q.value.trim().toLowerCase(); [].forEach.call(grid.children, function (c) { c.style.display = !v || c.getAttribute("data-n").indexOf(v) >= 0 ? "" : "none"; }); });
      b.appendChild(h("div", "wab-wh", "<span>" + all.length + " clubs. Tap a badge to visit its team portal.</span>")); b.firstChild.appendChild(q); b.appendChild(grid);
    }).catch(function () { b.remove(); });
  }
  function blockLeaders(b) {
    b.innerHTML = ""; b.className = "wab-leaders";
    getJSON("/season_leaders.php").then(function (j) {
      var d = j.data || {}, items = [["Top scorer", d.topScorer, "goals"], ["Top assists", d.topAssist, "assists"], [d.mvpTitle || "MVP", d.mvp, null]].filter(function (x) { return x[1]; });
      if (!items.length) { b.remove(); return; }
      items.forEach(function (x) {
        var p = x[1], c = h("div", "wab-lead");
        c.appendChild(h("span", "wab-lk", esc(x[0])));
        c.appendChild(W.avatarEl ? W.avatarEl(p.name, p.id, p.photo, 72) : h("span", "wab-ini", esc(p.name.slice(0, 2))));
        var nm = h(p.id && W.playerUrl ? "a" : "span", "wab-ln", esc(p.name)); if (p.id && W.playerUrl) nm.href = W.playerUrl(p.id, p.name); c.appendChild(nm);
        c.appendChild(h("span", "wab-lt", esc(p.team || "")));
        c.appendChild(h("span", "wab-lv2", x[2] ? "<b>" + (p[x[2]] || 0) + "</b> " + x[2] : "<b>" + ((p.goals || 0) + (p.assists || 0)) + "</b> goals + assists"));
        b.appendChild(c);
      });
      var base = (window.__WCNL_BASENAME || ""), v = h("a", "wab-vote", "⭐ Vote for your Fan MVP →"); v.href = base + "/fan-vote";
      v.addEventListener("click", function (e) { if (W.navigate && !(window.WNCL_CONFIG || {}).MAIN_SITE_BASE) { e.preventDefault(); W.navigate("/fan-vote"); } });
      b.appendChild(v);
    }).catch(function () { b.remove(); });
  }
  function enhanceAbout(node) {
    var prose = node.querySelector(".ww-prose"); if (!prose) return;
    [].forEach.call(prose.querySelectorAll(".ww-auto"), function (b) {
      b.removeAttribute("contenteditable");
      if (b.classList.contains("ww-auto-stats")) blockStats(b); else if (b.classList.contains("ww-auto-divisions")) blockDivisions(b);
      else if (b.classList.contains("ww-auto-teams")) blockTeams(b); else if (b.classList.contains("ww-auto-leaders")) blockLeaders(b); else b.remove();
    });
    // FAQ accordion
    [].forEach.call(prose.querySelectorAll(".ww-faq-item"), function (it, i) {
      var q = it.querySelector("h4,h3,strong"); if (!q) return;
      var btn = h("button", "wab-fq"); btn.type = "button"; btn.innerHTML = "<span>" + q.innerHTML + '</span><i aria-hidden="true">+</i>';
      var ans = h("div", "wab-fa"); var inner = h("div", "wab-fai"); ans.appendChild(inner);
      while (q.nextSibling) inner.appendChild(q.nextSibling);
      q.replaceWith(btn); it.appendChild(ans);
      var id = "wab-fa-" + i; ans.id = id; btn.setAttribute("aria-controls", id); btn.setAttribute("aria-expanded", "false");
      btn.addEventListener("click", function () { var open = !it.classList.contains("open"); it.classList.toggle("open", open); btn.setAttribute("aria-expanded", String(open)); });
    });
    // timeline + cards reveal on scroll
    [].forEach.call(prose.querySelectorAll(".ww-tl-item,.ww-card"), function (x, i) { x.classList.add("wab-rev"); x.style.transitionDelay = (i % 4) * 80 + "ms"; onVisible(x, function () { x.classList.add("in"); }); });
    // "On this page" chips from the headings
    var toc = node.querySelector(".wab-toc"), hs = prose.querySelectorAll("h2");
    if (toc && hs.length >= 3) {
      [].forEach.call(hs, function (hd, i) {
        hd.id = hd.id || "about-" + (hd.textContent || "s" + i).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        var a = h("a", "", esc(hd.textContent)); a.href = "#" + hd.id;
        a.addEventListener("click", function (e) { e.preventDefault(); hd.scrollIntoView({ behavior: "smooth", block: "start" }); });
        toc.appendChild(a);
      });
      if ("IntersectionObserver" in window) {
        var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) [].forEach.call(toc.children, function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id); }); }); }, { rootMargin: "-30% 0px -60% 0px" });
        [].forEach.call(hs, function (hd) { io.observe(hd); });
      }
    } else if (toc) toc.remove();
  }

  function setMeta(title, desc, image) {
    var full = title + " | " + siteName();
    function apply() {
      if (title) document.title = full;
      [["name", "description", desc], ["property", "og:title", title], ["property", "og:description", desc], ["property", "og:image", image], ["name", "twitter:title", title], ["name", "twitter:description", desc]].forEach(function (m) {
        if (!m[2]) return; var t = document.head.querySelector("meta[" + m[0] + '="' + m[1] + '"]'); if (!t) { t = document.createElement("meta"); t.setAttribute(m[0], m[1]); document.head.appendChild(t); } t.setAttribute("content", m[2]);
      });
    }
    apply(); setTimeout(apply, 700); setTimeout(apply, 2000);
  }

  // news article: SEO title/description + tags
  var lastPath = "";
  function onRoute() {
    var path = location.pathname.replace(/\/+$/, ""); if (path === lastPath) return; lastPath = path;
    var m = path.match(/\/news\/(\d+)$/), pg = path.match(/\/page\/([\w-]+)$/);
    if (m) {
      getJSON("/news.php?action=get&id=" + m[1]).then(function (j) {
        var a = j.data || {}, seo = a.seo || {};
        setMeta(seo.title || a.title, seo.description || a.excerpt || "", a.image || "");
        if (a.tags && a.tags.length) {
          var tries = 0; (function place() {
            var pr = document.querySelector(".prose"); if (!pr) { if (tries++ < 20) setTimeout(place, 250); return; }
            if (pr.parentNode.querySelector(".wcnl-tagrow")) return;
            var row = document.createElement("div"); row.className = "wcnl-tagrow"; row.innerHTML = a.tags.map(function (t) { return "<span>#" + esc(t) + "</span>"; }).join(""); pr.after(row);
          })();
        }
      }).catch(function () {});
    } else if (pg) {
      getJSON("/pages.php?action=get&slug=" + encodeURIComponent(pg[1])).then(function (j) { var p = j.data || {}, seo = p.seo || {}; setMeta(seo.title || p.title, seo.description || p.excerpt || ""); }).catch(function () {});
    }
  }
  addCss();
  ["pushState", "replaceState"].forEach(function (k) { var o = history[k]; history[k] = function () { var r = o.apply(this, arguments); setTimeout(onRoute, 50); return r; }; });
  window.addEventListener("popstate", function () { setTimeout(onRoute, 50); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", onRoute); else onRoute();
})();
