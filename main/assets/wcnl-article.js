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
    "@media (max-width:640px){.wcnl-about-body{padding-top:14px}.wcnl-about-body .ww-prose>h2:first-child{margin-top:0}}",
    ".wcnl-about-hero{position:relative;overflow:hidden}.wcnl-about-hero h1,.wcnl-about-hero p{position:relative}",
    ".wab-orbs i{position:absolute;border-radius:50%;filter:blur(2px);opacity:.35;animation:wabFloat 9s ease-in-out infinite}.wab-orbs i:nth-child(1){width:220px;height:220px;left:-60px;top:-60px;background:radial-gradient(circle,#c9a227,transparent 70%)}.wab-orbs i:nth-child(2){width:160px;height:160px;right:8%;bottom:-50px;background:radial-gradient(circle,#3b82f6,transparent 70%);animation-delay:-3s}.wab-orbs i:nth-child(3){width:90px;height:90px;right:30%;top:20px;background:radial-gradient(circle,#e9c84a,transparent 70%);animation-delay:-6s}",
    "@keyframes wabFloat{0%,100%{transform:translate(0,0)}50%{transform:translate(18px,-14px)}}",
    ".wab-toc{position:sticky;top:76px;z-index:20;display:flex;gap:6px;overflow-x:auto;padding:10px 16px;background:hsl(var(--background,0 0% 100%) / .92);backdrop-filter:blur(6px);border-bottom:1px solid hsl(var(--border,214 32% 91%));justify-content:center;scrollbar-width:none}",
    ".wab-toc a{white-space:nowrap;padding:6px 12px;border-radius:999px;font-size:13px;font-weight:600;color:inherit;border:1px solid transparent}.wab-toc a:hover{border-color:#c9a227}.wab-toc a.on{background:#0a1f44;color:#fff}",
    ".wab-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:1.4em 0}.wab-stat{display:flex;flex-direction:column;align-items:center;gap:2px;padding:18px 10px;border-radius:16px;background:linear-gradient(160deg,#0a1f44,#16306b);color:#fff;border-bottom:3px solid #c9a227;text-align:center}",
    ".wab-si{font-size:22px;color:#e9c84a;display:flex;justify-content:center}.wab-stat b{font-size:2.1rem;line-height:1.1;color:#e9c84a;font-variant-numeric:tabular-nums}.wab-sl{font-size:13px;opacity:.85}",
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
    ".ww-prose .ww-cards.ww-cols{grid-template-columns:repeat(var(--ww-cols,3),minmax(0,1fr))}@media(max-width:700px){.ww-prose .ww-cards.ww-cols{grid-template-columns:minmax(0,1fr)}}.ww-prose [data-accent] .ww-card,.ww-prose .ww-card{border-top-color:var(--ww-acc,#c9a227)}",
    ".ww-prose a.ww-btn{display:inline-block;padding:9px 18px;border-radius:999px;background:var(--ww-acc,#c9a227);color:#fff;font-weight:700;text-decoration:none}.ww-prose .ww-cta a.ww-btn{background:#c9a227;color:#0a1f44}.ww-prose .ww-cta[data-accent]{background:var(--ww-acc)}",
    ".ww-prose .ww-tabs{margin:1.2em 0;border:1px solid hsl(var(--border,214 32% 91%));border-radius:16px;overflow:hidden}.wwt-bar{display:flex;gap:4px;padding:6px;overflow-x:auto;background:rgba(10,31,68,.04);border-bottom:1px solid hsl(var(--border,214 32% 91%))}",
    ".wwt-b{flex:none;padding:8px 16px;border-radius:999px;border:0;background:none;color:inherit;font:inherit;font-weight:600;cursor:pointer}.wwt-b[aria-selected=true]{background:var(--ww-acc,#0a1f44);color:#fff}.ww-prose .ww-tab{padding:14px 18px}.ww-prose .ww-tab p{margin:0 0 .5em}",
    ".ww-prose .ww-steps{list-style:none;counter-reset:wws;padding:0;margin:1.2em 0;display:grid;gap:12px}.ww-prose .ww-steps>li{counter-increment:wws;position:relative;padding:14px 16px 14px 70px;border-radius:14px;border:1px solid hsl(var(--border,214 32% 91%));background:hsl(var(--card,0 0% 100%));margin:0}",
    ".ww-prose .ww-steps>li:before{content:counter(wws);position:absolute;left:16px;top:14px;width:38px;height:38px;border-radius:50%;background:var(--ww-acc,#0a1f44);color:#fff;font-weight:800;font-size:18px;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 3px #c9a227}.ww-prose .ww-steps h4{margin:2px 0 4px}.ww-prose .ww-steps p{margin:0}",
    ".ww-prose .ww-counters{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:1.2em 0}.ww-prose .ww-counter{text-align:center;padding:18px 10px;border-radius:16px;background:var(--ww-acc,#0a1f44);color:#fff}.ww-prose .ww-counters[data-accent] .ww-counter{background:var(--ww-acc)}",
    ".ww-prose .ww-counter strong{display:block;font-size:2.2em;line-height:1.1;color:#e9c84a;font-variant-numeric:tabular-nums}.ww-prose .ww-counter span{font-size:.9em;opacity:.9}",
    ".wlb{margin:1.2em 0;border:1px solid hsl(var(--border,214 32% 91%));border-radius:16px;overflow:hidden;background:hsl(var(--card,0 0% 100%))}.wlb-head{padding:12px 16px;background:#0a1f44;color:#fff;font-weight:800;border-bottom:3px solid var(--ww-acc,#c9a227)}.wlb-head span{font-weight:500;color:#e9c84a;margin-left:6px;font-size:.9em}",
    ".wlb-load{padding:16px;opacity:.7;font-size:.95em}.wlb-m{padding:10px 14px;border-bottom:1px solid hsl(var(--border,214 32% 91%))}.wlb-m:last-child{border:0}.wlb-md{font-size:12px;opacity:.65;margin-bottom:4px;text-align:center}",
    ".wlb-ml{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:10px}.wlb-club{min-width:0;display:flex}.wlb-aw{justify-content:flex-end}.wlb-aw .wab-club{flex-direction:row-reverse}.wlb-club .wab-club{display:flex;align-items:center;gap:8px;min-width:0;font-size:14px;font-weight:600;padding:0;border:0;background:none}",
    ".wlb-club .wab-cn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wlb-sc{padding:3px 10px;border-radius:999px;background:rgba(10,31,68,.08);font-weight:800;font-size:13px;white-space:nowrap;font-variant-numeric:tabular-nums}",
    ".wlb-tw{overflow-x:auto}.wlb-tbl{width:100%;border-collapse:collapse;margin:0!important;font-size:14px}.ww-prose .wlb-tbl th,.ww-prose .wlb-tbl td{padding:8px 10px;border:0;border-bottom:1px solid hsl(var(--border,214 32% 91%));text-align:center;background:none;color:inherit}.ww-prose .wlb-tbl th{font-size:12px;opacity:.7}.ww-prose .wlb-tbl td:nth-child(2),.ww-prose .wlb-tbl th:nth-child(2){text-align:left}.wlb-pts{font-weight:800}",
    ".wlb-sr{display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid hsl(var(--border,214 32% 91%))}.wlb-sr:last-child{border:0}.wlb-rk{width:26px;height:26px;border-radius:50%;background:#0a1f44;color:#e9c84a;font-weight:800;font-size:13px;display:flex;align-items:center;justify-content:center;flex:none}",
    ".wlb-pi{flex:1;min-width:0;display:flex;flex-direction:column}.wlb-pi small{opacity:.65}.ww-prose a.wlb-pn{color:inherit;font-weight:700}.wlb-pn{font-weight:700}.wlb-g{white-space:nowrap}.wlb-g small{font-weight:400;opacity:.65}",
    "html.dark .wlb{background:#0f172a;border-color:#334155}html.dark .wlb-sc{background:rgba(255,255,255,.1)}html.dark .wwt-bar{background:rgba(255,255,255,.04)}html.dark .ww-prose .ww-steps>li{background:#0f172a;border-color:#334155}html.dark .ww-prose .wlb-tbl th{background:none}",
    "@media(max-width:640px){.wlb-club .wab-club{font-size:13px;gap:6px}.ww-prose .ww-steps>li{padding-left:62px}.ww-prose .ww-counter strong{font-size:1.8em}}",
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
      '<h2>What we stand for</h2><div class="ww-cards"><div class="ww-card"><h4>Fair play</h4><p>Respect for opponents, officials and fans in every match.</p></div><div class="ww-card"><h4>Grassroots</h4><p>A path for every player, from the local pitch to the top flight.</p></div><div class="ww-card"><h4>Community</h4><p>Clubs at the heart of their towns, bringing people together.</p></div></div>' +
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
  function svg(d) { return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"; }
  var ICON = { shield: svg('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>'), user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>'),
    pitch: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14"/><circle cx="12" cy="12" r="2.5"/>'), ball: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 4.5h-5L8 10z"/>') };
  var aboutData = null;
  function loadAbout() { if (!aboutData) aboutData = getJSON("/about_data.php").then(function (j) { return j.data; }).catch(function (e) { aboutData = null; throw e; }); return aboutData; }
  function blockStats(b) {
    b.innerHTML = ""; b.className = "wab-stats";
    var defs = [["clubs", "Clubs", ICON.shield], ["players", "Players", ICON.user], ["matches", "Matches played", ICON.pitch], ["goals", "Goals scored", ICON.ball]], nums = {};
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
  // ---- interactive blocks from the admin writer: work on every page that shows writer content (news, pages, About)
  var ACC = { gold: "#c9a227", green: "#16a34a", blue: "#2563eb", red: "#dc2626", purple: "#7c3aed", navy: "#0a1f44" };
  var fxCache = {};
  function fx(type) { return fxCache[type] || (fxCache[type] = getJSON("/fixtures.php?action=list&type=" + type + (type === "results" ? "&limit=300" : "&limit=200")).then(function (j) { return Array.isArray(j.data) ? j.data : []; }).catch(function (e) { delete fxCache[type]; throw e; })); }
  function tName(t, alt) { return (t && typeof t === "object" ? t.name : t) || alt || ""; }
  function nf(x) {
    var num = function (v) { return v == null || v === "" ? null : +v; };
    var dt = String(x.date || x.fixture_date || ""), m = dt.match(/^(\d{4}-\d{2}-\d{2})[T ]?(\d{2}:\d{2})?/);
    return { home: tName(x.homeTeam, x.home_team_name), away: tName(x.awayTeam, x.away_team_name), hl: (x.homeTeam && x.homeTeam.logo) || x.home_team_logo || "", al: (x.awayTeam && x.awayTeam.logo) || x.away_team_logo || "",
      hs: num(x.home_score != null ? x.home_score : x.homeScore), as: num(x.away_score != null ? x.away_score : x.awayScore), date: m ? m[1] : dt, time: String(x.time || x.fixture_time || (m && m[2]) || "").slice(0, 5),
      div: x.division_name || x.division || x.competition_name || "" };
  }
  function divOk(f, d) { if (!d) return true; d = d.toLowerCase(); return (f.div || "").toLowerCase() === d || (f.div || "").toLowerCase().indexOf(d) === 0; }
  function fmtDate(d) { var t = new Date(d + "T12:00:00"); return isNaN(t) ? d : t.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }); }
  function clubCell(name, logo) { var c = h("span", "wlb-club"); c.appendChild(teamLink({ name: name, logo: logo }, 26)); return c; }
  function liveMatches(b, type) {
    var n = Math.max(1, Math.min(20, +b.getAttribute("data-n") || 5)), d = b.getAttribute("data-division") || "";
    b.innerHTML = ""; b.appendChild(h("div", "wlb-head", (type === "upcoming" ? "Upcoming matches" : "Latest results") + (d ? " <span>" + esc(d) + "</span>" : "")));
    var list = h("div", "wlb-list", '<div class="wlb-load">Loading…</div>'); b.appendChild(list);
    fx(type).then(function (all) {
      var rows = all.map(nf).filter(function (f) { return f.home && f.away && divOk(f, d) && (type === "results" ? f.hs != null : f.hs == null || true); });
      if (type === "upcoming") rows.sort(function (x, y) { return (x.date + x.time) < (y.date + y.time) ? -1 : 1; }); else rows.sort(function (x, y) { return x.date < y.date ? 1 : -1; });
      rows = rows.slice(0, n); list.innerHTML = "";
      if (!rows.length) { list.appendChild(h("div", "wlb-load", type === "upcoming" ? "No upcoming matches right now." : "No results yet.")); return; }
      rows.forEach(function (f) {
        var r = h("div", "wlb-m"); r.appendChild(h("div", "wlb-md", esc(fmtDate(f.date)) + (f.div && !d ? " · " + esc(f.div) : "")));
        var line = h("div", "wlb-ml"); line.appendChild(clubCell(f.home, f.hl));
        line.appendChild(h("span", "wlb-sc", type === "results" ? esc(f.hs) + " - " + esc(f.as) : esc(f.time || "TBC")));
        var aw = clubCell(f.away, f.al); aw.classList.add("wlb-aw"); line.appendChild(aw); r.appendChild(line); list.appendChild(r);
      });
    }).catch(function () { list.innerHTML = '<div class="wlb-load">Matches could not be loaded.</div>'; });
  }
  function liveTable(b) {
    var n = Math.max(3, Math.min(30, +b.getAttribute("data-n") || 8)), d = b.getAttribute("data-division") || "";
    b.innerHTML = ""; var list = h("div", "wlb-list", '<div class="wlb-load">Loading…</div>');
    fx("results").then(function (all) {
      var rows = all.map(nf).filter(function (f) { return f.hs != null && f.as != null; });
      if (!d) { var cnt = {}; rows.forEach(function (f) { if (f.div) cnt[f.div] = (cnt[f.div] || 0) + 1; }); d = Object.keys(cnt).sort(function (x, y) { return cnt[y] - cnt[x]; })[0] || ""; }
      rows = rows.filter(function (f) { return divOk(f, d); });
      var t = {}; rows.forEach(function (f) { [[f.home, f.hl, f.hs, f.as], [f.away, f.al, f.as, f.hs]].forEach(function (x) {
        var r = t[x[0]] || (t[x[0]] = { name: x[0], logo: x[1], p: 0, w: 0, dr: 0, l: 0, gd: 0, pts: 0 }); r.p++; r.gd += x[2] - x[3];
        if (x[2] > x[3]) { r.w++; r.pts += 3; } else if (x[2] === x[3]) { r.dr++; r.pts++; } else r.l++; }); });
      var tb = Object.keys(t).map(function (k) { return t[k]; }).sort(function (x, y) { return y.pts - x.pts || y.gd - x.gd || x.name.localeCompare(y.name); }).slice(0, n);
      b.insertBefore(h("div", "wlb-head", "League table" + (d ? " <span>" + esc(d) + "</span>" : "")), list);
      if (!tb.length) { list.innerHTML = '<div class="wlb-load">No results yet.</div>'; return; }
      var tab = h("table", "wlb-tbl"); tab.innerHTML = "<thead><tr><th>#</th><th>Team</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr></thead>";
      var body = h("tbody"); tb.forEach(function (r, i) { var tr = h("tr"); tr.appendChild(h("td", "", String(i + 1))); var tc = h("td"); tc.appendChild(clubCell(r.name, r.logo)); tr.appendChild(tc);
        [r.p, r.w, r.dr, r.l, (r.gd > 0 ? "+" : "") + r.gd].forEach(function (v) { tr.appendChild(h("td", "", esc(v))); }); tr.appendChild(h("td", "wlb-pts", esc(r.pts))); body.appendChild(tr); });
      tab.appendChild(body); list.innerHTML = ""; var wrap = h("div", "wlb-tw"); wrap.appendChild(tab); list.appendChild(wrap);
    }).catch(function () { list.innerHTML = '<div class="wlb-load">The table could not be loaded.</div>'; });
    b.appendChild(list);
  }
  function liveScorers(b) {
    var n = Math.max(1, Math.min(20, +b.getAttribute("data-n") || 5));
    b.innerHTML = ""; b.appendChild(h("div", "wlb-head", "Top scorers")); var list = h("div", "wlb-list", '<div class="wlb-load">Loading…</div>'); b.appendChild(list);
    getJSON("/players.php?action=list&type=top_scorers&limit=" + n).then(function (j) {
      var ps = (j.data || []).slice(0, n); list.innerHTML = ""; if (!ps.length) { list.innerHTML = '<div class="wlb-load">No goals yet.</div>'; return; }
      ps.forEach(function (p, i) { var r = h("div", "wlb-sr"); r.appendChild(h("span", "wlb-rk", String(i + 1)));
        var nm = h(W.playerUrl ? "a" : "span", "wlb-pn", esc(p.name || p.player_name || "")); if (W.playerUrl && p.id) nm.href = W.playerUrl(p.id, p.name);
        var info = h("span", "wlb-pi"); info.appendChild(nm); info.appendChild(h("small", "", esc(p.teamName || p.team_name || p.team || ""))); r.appendChild(info);
        r.appendChild(h("b", "wlb-g", esc(p.goals || 0) + " <small>goals</small>")); list.appendChild(r); });
    }).catch(function () { list.innerHTML = '<div class="wlb-load">Top scorers could not be loaded.</div>'; });
  }
  function enhanceProse(prose) {
    if (!prose.classList.contains("ww-prose")) prose.classList.add("ww-prose");
    [].forEach.call(prose.querySelectorAll(".ww-auto"), function (b) {
      if (b.__wwx) return; b.__wwx = 1; b.removeAttribute("contenteditable");
      var c = b.classList, ac = ACC[b.getAttribute("data-accent")]; if (ac) b.style.setProperty("--ww-acc", ac);
      if (c.contains("ww-auto-stats")) blockStats(b); else if (c.contains("ww-auto-divisions")) blockDivisions(b);
      else if (c.contains("ww-auto-teams")) blockTeams(b); else if (c.contains("ww-auto-leaders")) blockLeaders(b);
      else if (c.contains("ww-auto-fixtures")) { b.classList.add("wlb"); liveMatches(b, "upcoming"); } else if (c.contains("ww-auto-results")) { b.classList.add("wlb"); liveMatches(b, "results"); }
      else if (c.contains("ww-auto-table")) { b.classList.add("wlb"); liveTable(b); } else if (c.contains("ww-auto-scorers")) { b.classList.add("wlb"); liveScorers(b); }
      else b.remove();
    });
    [].forEach.call(prose.querySelectorAll("[data-accent]"), function (x) { var ac = ACC[x.getAttribute("data-accent")]; if (ac) x.style.setProperty("--ww-acc", ac); });
    [].forEach.call(prose.querySelectorAll(".ww-cards[data-cols]"), function (x) { var n = Math.max(1, Math.min(4, +x.getAttribute("data-cols") || 3)); x.style.setProperty("--ww-cols", n); x.classList.add("ww-cols"); });
    // FAQ accordion
    [].forEach.call(prose.querySelectorAll(".ww-faq-item"), function (it, i) {
      if (it.__wwx) return; it.__wwx = 1;
      var q = it.querySelector("h4,h3,strong"); if (!q) return;
      var btn = h("button", "wab-fq"); btn.type = "button"; btn.innerHTML = "<span>" + q.innerHTML + '</span><i aria-hidden="true">+</i>';
      var ans = h("div", "wab-fa"); var inner = h("div", "wab-fai"); ans.appendChild(inner);
      while (q.nextSibling) inner.appendChild(q.nextSibling);
      q.replaceWith(btn); it.appendChild(ans);
      var id = "wab-fa-" + (++uid); ans.id = id; btn.setAttribute("aria-controls", id); btn.setAttribute("aria-expanded", "false");
      btn.addEventListener("click", function () { var open = !it.classList.contains("open"); it.classList.toggle("open", open); btn.setAttribute("aria-expanded", String(open)); });
    });
    // tabs
    [].forEach.call(prose.querySelectorAll(".ww-tabs"), function (tb) {
      if (tb.__wwx) return; tb.__wwx = 1;
      var panes = [].filter.call(tb.children, function (x) { return x.classList.contains("ww-tab"); }); if (!panes.length) return;
      var bar = h("div", "wwt-bar"); bar.setAttribute("role", "tablist"); var g = "wwt" + (++uid);
      function show(i) { panes.forEach(function (p, k) { p.hidden = k !== i; bar.children[k].setAttribute("aria-selected", String(k === i)); bar.children[k].tabIndex = k === i ? 0 : -1; }); }
      panes.forEach(function (p, i) {
        var hd = p.querySelector("h4,h3"); var bt = h("button", "wwt-b", hd ? hd.innerHTML : "Tab " + (i + 1)); bt.type = "button"; bt.setAttribute("role", "tab"); bt.id = g + "b" + i;
        p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", bt.id); if (hd) hd.remove();
        bt.addEventListener("click", function () { show(i); });
        bt.addEventListener("keydown", function (e) { var k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!k) return; e.preventDefault(); var j = (i + k + panes.length) % panes.length; show(j); bar.children[j].focus(); });
        bar.appendChild(bt);
      });
      tb.insertBefore(bar, tb.firstChild); show(0);
    });
    // counters count up
    [].forEach.call(prose.querySelectorAll(".ww-counter strong"), function (st) {
      if (st.__wwx) return; st.__wwx = 1; var raw = st.textContent.trim(), m = raw.match(/^([^\d]*)([\d,]+)(.*)$/); if (!m) return;
      var to = +m[2].replace(/,/g, ""); if (!isFinite(to)) return;
      var num = h("span", "", "0"); st.textContent = m[1]; st.appendChild(num); st.appendChild(document.createTextNode(m[3]));
      onVisible(st, function () { countUp(num, to); });
    });
    // timeline, cards, steps reveal on scroll
    [].forEach.call(prose.querySelectorAll(".ww-tl-item,.ww-card,.ww-steps>li,.ww-counter"), function (x, i) { if (x.__wwr) return; x.__wwr = 1; x.classList.add("wab-rev"); x.style.transitionDelay = (i % 4) * 80 + "ms"; onVisible(x, function () { x.classList.add("in"); }); });
  }
  var uid = 0;
  function scan() {
    [].forEach.call(document.querySelectorAll(".prose,.ww-prose"), function (p) {
      if (p.closest("[contenteditable=true]") || p.isContentEditable) return;
      if (p.querySelector(".ww-auto,.ww-faq-item,.ww-tabs,.ww-counter,.ww-tl-item,.ww-card,.ww-steps,.ww-cta,[data-ww-block]")) enhanceProse(p);
    });
  }
  var scanT = 0; function scanSoon() { if (scanT) return; scanT = setTimeout(function () { scanT = 0; try { scan(); } catch (e) { if (window.console) console.warn("blocks", e); } }, 120); }
  W.enhanceProse = enhanceProse;
  function enhanceAbout(node) {
    var prose = node.querySelector(".ww-prose"); if (!prose) return;
    enhanceProse(prose);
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
  if ("MutationObserver" in window) { var mo = function () { new MutationObserver(scanSoon).observe(document.body, { childList: true, subtree: true }); scanSoon(); }; if (document.body) mo(); else document.addEventListener("DOMContentLoaded", mo); }
  ["pushState", "replaceState"].forEach(function (k) { var o = history[k]; history[k] = function () { var r = o.apply(this, arguments); setTimeout(onRoute, 50); return r; }; });
  window.addEventListener("popstate", function () { setTimeout(onRoute, 50); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", onRoute); else onRoute();
})();
