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
  function siteName() { try { return (W.siteName && W.siteName()) || document.title.split("|").pop().trim() || "Western Conference"; } catch (e) { return "Western Conference"; } }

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
    ".wcnl-about-body{max-width:860px;margin:0 auto;padding:44px 20px 70px}",
    "html.dark " + sel("h2").split(",").join(",html.dark ") + "{color:#f1d77a}",
    "html.dark " + sel("a").split(",").join(",html.dark ") + "{color:#93c5fd}",
    "html.dark " + sel("th,td").split(",").join(",html.dark ") + "{border-color:#334155}html.dark " + sel("th").split(",").join(",html.dark ") + "{background:#1e3a8a}",
    "html.dark " + sel(".ww-info").split(",").join(",html.dark ") + "{background:#0c1a33;border-color:#1e3a8a;color:#bfdbfe}",
    "html.dark " + sel(".ww-success").split(",").join(",html.dark ") + "{background:#052e16;border-color:#14532d;color:#bbf7d0}",
    "html.dark " + sel(".ww-warning").split(",").join(",html.dark ") + "{background:#2a1a05;border-color:#78350f;color:#fde68a}",
    "html.dark " + sel("mark").split(",").join(",html.dark ") + "{background:#854d0e;color:#fef9c3}html.dark .wcnl-tagrow span{background:rgba(255,255,255,.08)}"
  ].join("\n");
  function addCss() { if (document.querySelector("style[data-wcnl=article]")) return; var s = document.createElement("style"); s.setAttribute("data-wcnl", "article"); s.textContent = CSS; document.head.appendChild(s); }

  var DEFAULT_ABOUT = function (n) {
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
      node.innerHTML = '<section class="wcnl-about-hero"><h1>' + esc(title) + "</h1>" + (lead ? "<p>" + esc(lead) + "</p>" : "") + '</section><div class="wcnl-about-body"><div class="ww-prose">' + html + "</div></div>";
    }
    render("About the " + n, "", '<p style="opacity:.6">Loading…</p>');
    getJSON("/pages.php?action=get&slug=about").then(function (j) {
      var p = j.data || {}; render(p.title || "About the " + n, p.excerpt || "", p.content || DEFAULT_ABOUT(n));
      setMeta(p.title || "About", p.excerpt || "");
    }).catch(function () { render("About the " + n, "Who we are, what we stand for and how the league works.", DEFAULT_ABOUT(n)); });
  };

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
