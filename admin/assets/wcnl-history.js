/*!
 * WCNL History (added 2026-12-15, Update 68): finished competitions saved by the Season Archive.
 * WCNL.mountHistory(el, {api}) renders the public History page (list + one competition, ?id= in the URL).
 * WCNL.renderHistory(el, snapshot) renders one saved competition (also used by the admin Season Archive page).
 * Data: api/history.php (public) or api/season_archive.php?action=get (admin). Prefix whs-.
 */
(function () {
  var W = window.WCNL = window.WCNL || {};
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function initials(n) { return String(n || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join("").toUpperCase(); }
  function crest(t, size) {
    size = size || 28;
    var box = el("span", { class: "whs-crest", style: "width:" + size + "px;height:" + size + "px;font-size:" + Math.round(size * 0.38) + "px" });
    if (t && t.logo) { var i = el("img", { src: t.logo, alt: "", loading: "lazy" }); i.onerror = function () { box.innerHTML = ""; box.textContent = initials(t.name); }; box.appendChild(i); }
    else box.textContent = initials(t && t.name);
    return box;
  }
  function team(t, size) { return el("span", { class: "whs-team" }, [crest(t, size), el("span", { class: "whs-tn", text: (t && t.name) || "" })]); }
  function fday(d) { if (!d) return ""; var x = new Date(d + "T12:00:00"); return isNaN(x) ? d : x.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); }
  var ICON = {
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>',
    ball: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m12 7 4 3-1.5 4.5h-5L8 10l4-3Z"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>'
  };
  function ic(n) { return el("span", { class: "whs-ic", html: ICON[n] }); }

  // ---------------------------------------------------------------- one competition
  W.renderHistory = function (root, S, opts) {
    opts = opts || {};
    root.innerHTML = ""; addCss();
    var C = S.competition || {};
    var head = el("div", { class: "whs-hero" }, [
      el("div", { class: "whs-hero-t" }, [el("span", { class: "whs-kick", text: (S.season ? "Season " + S.season + " · " : "") + (C.type || "Competition") }),
        el("h2", { text: C.name || "" }), el("p", { text: (C.start ? fday(C.start) + " to " : "") + fday(C.end || S.completed_on) })]),
      S.champion ? el("div", { class: "whs-champ" }, [ic("trophy"), el("div", null, [el("small", { text: "Champions" }), team(S.champion, 34)]),
        S.runner_up ? el("div", { class: "whs-ru" }, [el("small", { text: "Runners-up" }), team(S.runner_up, 24)]) : null]) : null]);
    root.appendChild(head);
    var st = S.stats || {};
    root.appendChild(el("div", { class: "whs-stats" }, [stat(st.teams, "teams"), stat(st.matches, "matches played"), stat(st.goals, "goals"), stat(st.avg, "goals a match"),
      st.biggest ? stat(st.biggest.hs + "–" + st.biggest.as, "biggest win: " + st.biggest.home + " v " + st.biggest.away) : null]));
    var tabs = [["tables", "Tables"], ["results", "Results"], ["players", "Top players"], ["discipline", "Fair play"]];
    var cur = opts.tab || "tables";
    var bar = el("div", { class: "whs-tabs", role: "tablist" });
    var pane = el("div", { class: "whs-pane" });
    tabs.forEach(function (t) { bar.appendChild(el("button", { type: "button", role: "tab", class: "whs-tab", "aria-selected": t[0] === cur ? "true" : "false", text: t[1], onclick: function () { cur = t[0]; Array.prototype.forEach.call(bar.children, function (b, i) { b.setAttribute("aria-selected", tabs[i][0] === cur ? "true" : "false"); }); show(); } })); });
    root.appendChild(bar); root.appendChild(pane);
    show();
    function show() {
      pane.innerHTML = "";
      if (cur === "tables") (S.tables || []).forEach(function (t) { pane.appendChild(table(t)); });
      if (cur === "results") pane.appendChild(results(S.results || []));
      if (cur === "players") pane.appendChild(el("div", { class: "whs-2" }, [leaders("Top scorers", S.scorers || [], "goals"), leaders("Top assists", S.assists || [], "assists")]));
      if (cur === "discipline") pane.appendChild(cards(S.cards || []));
    }
  };
  function stat(v, l) { return v == null ? null : el("div", null, [el("b", { text: String(v) }), el("span", { text: l })]); }
  function table(t) {
    var wrap = el("div", { class: "whs-tbl" }, [el("h3", { text: t.label })]);
    var scroll = el("div", { class: "whs-scroll" });
    var tb = el("table", null, [el("thead", null, [el("tr", null, ["#", "Team", "P", "W", "D", "L", "GF", "GA", "GD", "Pts"].map(function (h, i) { return el("th", { class: i === 1 ? "tl" : "", text: h }); }))])]);
    var body = el("tbody");
    (t.rows || []).forEach(function (r, i) {
      body.appendChild(el("tr", { class: i === 0 && r.p ? "top" : "" }, [el("td", { text: String(r.pos) }), el("td", { class: "tl" }, [team({ name: r.team, logo: r.logo }, 22)]),
        el("td", { text: String(r.p) }), el("td", { text: String(r.w) }), el("td", { text: String(r.d) }), el("td", { text: String(r.l) }), el("td", { text: String(r.gf) }), el("td", { text: String(r.ga) }),
        el("td", { text: (r.gd > 0 ? "+" : "") + r.gd }), el("td", { class: "pts", text: String(r.pts) })]));
    });
    tb.appendChild(body); scroll.appendChild(tb); wrap.appendChild(scroll);
    return wrap;
  }
  function results(list) {
    if (!list.length) return el("p", { class: "whs-empty", text: "No matches were saved." });
    var box = el("div", { class: "whs-res" }), last = null, shown = 0, PAGE = 20;
    var more = el("button", { type: "button", class: "whs-more", text: "Show more", onclick: function () { add(); } });
    function add() {
      list.slice(shown, shown + PAGE).forEach(function (m) {
        if (m.date !== last) { box.appendChild(el("div", { class: "whs-day" }, [ic("cal"), fday(m.date)])); last = m.date; }
        var played = m.hs != null && m.as != null;
        box.appendChild(el("div", { class: "whs-m" }, [el("span", { class: "h" }, [el("span", { class: "whs-tn", text: m.home }), crest({ name: m.home }, 22)]),
          el("span", { class: "whs-score" + (played ? "" : " np"), text: played ? m.hs + " – " + m.as : (m.status || "Not played") }),
          el("span", { class: "a" }, [crest({ name: m.away }, 22), el("span", { class: "whs-tn", text: m.away })])]));
      });
      shown += PAGE; if (shown >= list.length) more.remove();
    }
    var wrap = el("div", null, [box]); add(); if (shown < list.length) wrap.appendChild(more);
    return wrap;
  }
  function leaders(title, list, unit) {
    return el("div", { class: "whs-lead" }, [el("h3", null, [ic("ball"), title]), list.length ? el("ol", null, list.slice(0, 10).map(function (p) {
      return el("li", null, [el("span", { class: "nm" }, [el("strong", { text: p.name }), el("small", { text: p.team || "" })]), el("b", { text: p.n + " " + (p.n === 1 ? unit.replace(/s$/, "") : unit) })]);
    })) : el("p", { class: "whs-empty", text: "Not recorded for this competition." })]);
  }
  function cards(list) {
    if (!list.length) return el("p", { class: "whs-empty", text: "No cards were recorded." });
    return el("div", { class: "whs-lead" }, [el("h3", { text: "Fair play (fewest cards first)" }), el("ol", null, list.map(function (c) {
      return el("li", null, [team({ name: c.team }, 22), el("span", { class: "whs-cards" }, [el("i", { class: "y", "aria-label": "Yellow cards" }), String(c.yellow), el("i", { class: "r", "aria-label": "Red cards" }), String(c.red)])]);
    }))]);
  }

  // ---------------------------------------------------------------- public page
  W.mountHistory = function (root, opts) {
    opts = opts || {}; addCss();
    var api = opts.api || ((W.apiBase && W.apiBase()) || "/api") + "/history.php";
    root.innerHTML = "";
    var site = (W.brand && W.brand() && W.brand().site_name) || "Western Conference";
    document.title = "History | " + site;
    var h1 = el("h1", { class: "text-4xl font-bold", text: "History" });
    var box = el("div", { class: "whs-wrap" }, [el("p", { class: "whs-empty", text: "Loading history…" })]);
    root.appendChild(el("div", { class: "whs-page container mx-auto px-4 pt-24 pb-16" }, [el("div", {}, [h1, el("p", { text: "Every finished competition: champions, final tables, results and top players." })]), box]));
    setTimeout(function () { h1.setAttribute("data-kicker", "Past seasons"); }, 60);
    function q() { try { return new URLSearchParams(location.search); } catch (e) { return { get: function () { return null; } }; } }
    function go(id) { var u = new URL(location.href); if (id) u.searchParams.set("id", id); else u.searchParams.delete("id"); history.pushState(null, "", u.pathname + u.search); route(); window.scrollTo(0, 0); }
    window.addEventListener("popstate", route);
    route();
    function route() {
      var id = q().get("id");
      box.innerHTML = ""; box.appendChild(el("p", { class: "whs-empty", text: "Loading…" }));
      fetch(api + (id ? "?action=get&id=" + encodeURIComponent(id) : "?action=list")).then(function (r) { return r.json(); }).then(function (j) {
        box.innerHTML = "";
        if (!j || j.success === false) { box.appendChild(el("p", { class: "whs-empty", text: (j && j.message) || "Not found." })); if (id) box.appendChild(back()); return; }
        if (id) { box.appendChild(back()); var d = el("div"); box.appendChild(d); W.renderHistory(d, j.data); }
        else list(j.data || [], j.off);
      }).catch(function () { box.innerHTML = ""; box.appendChild(el("p", { class: "whs-empty", text: "History is not available right now." })); });
    }
    function back() { return el("button", { type: "button", class: "whs-back", text: "← All competitions", onclick: function () { go(null); } }); }
    function list(items, off) {
      if (!items.length) { box.appendChild(el("div", { class: "whs-none" }, [ic("trophy"), el("strong", { text: off ? "History is not shown right now." : "No finished competitions yet." }), el("p", { text: "When a competition ends, its final table, results and top players are kept here." })])); return; }
      var seasons = []; items.forEach(function (i) { if (seasons.indexOf(i.season) < 0) seasons.push(i.season); });
      var cur = "all", term = "";
      var sIn = el("input", { type: "search", class: "whs-in", placeholder: "Search competitions or champions", "aria-label": "Search history", oninput: function () { term = sIn.value.toLowerCase(); draw(); } });
      var seg = el("div", { class: "whs-tabs", role: "tablist" });
      ["all"].concat(seasons).forEach(function (s) { seg.appendChild(el("button", { type: "button", role: "tab", class: "whs-tab", "aria-selected": s === cur ? "true" : "false", text: s === "all" ? "All seasons" : s, onclick: function () { cur = s; Array.prototype.forEach.call(seg.children, function (b) { b.setAttribute("aria-selected", b.textContent === (s === "all" ? "All seasons" : s) ? "true" : "false"); }); draw(); } })); });
      var grid = el("div", { class: "whs-grid" });
      box.appendChild(el("div", { class: "whs-tools" }, [sIn, seasons.length > 1 ? seg : null]));
      box.appendChild(grid);
      draw();
      function draw() {
        grid.innerHTML = "";
        var shown = items.filter(function (i) { return (cur === "all" || i.season === cur) && (!term || (i.name + " " + ((i.champion || {}).name || "")).toLowerCase().indexOf(term) >= 0); });
        if (!shown.length) grid.appendChild(el("p", { class: "whs-empty", text: "Nothing matches your search." }));
        shown.forEach(function (i) {
          var st = i.stats || {};
          grid.appendChild(el("a", { class: "whs-card", href: "?id=" + i.id, onclick: function (e) { e.preventDefault(); go(i.id); } }, [
            el("span", { class: "whs-kick", text: "Season " + i.season + " · " + (i.type || "Competition") }),
            el("strong", { class: "whs-cn", text: i.name }),
            i.champion ? el("span", { class: "whs-cw" }, [ic("trophy"), team(i.champion, 26)]) : el("span", { class: "whs-sub", text: "No champion recorded" }),
            el("span", { class: "whs-sub", text: [st.matches != null ? st.matches + " matches" : "", st.goals != null ? st.goals + " goals" : "", i.top_scorer ? "Top scorer " + i.top_scorer.name + " (" + i.top_scorer.n + ")" : ""].filter(Boolean).join(" · ") }),
            el("span", { class: "whs-sub", text: "Finished " + fday(i.end || i.completed_on) })]));
        });
      }
    }
  };

  var css = [
    ".whs-page{display:grid;gap:20px}.whs-wrap{display:grid;gap:16px;min-width:0}",
    ".whs-crest{display:inline-grid;place-items:center;flex:none;border-radius:50%;overflow:hidden;background:#0a1f44;color:#c9a227;font-weight:800;border:1px solid rgba(201,162,39,.5)}.whs-crest img{width:100%;height:100%;object-fit:contain;background:#fff}",
    ".whs-team{display:inline-flex;align-items:center;gap:8px;min-width:0;max-width:100%}.whs-tn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}",
    ".whs-ic{display:inline-flex;width:18px;height:18px;flex:none}.whs-ic svg{width:100%;height:100%}",
    ".whs-hero{display:flex;flex-wrap:wrap;gap:16px;justify-content:space-between;align-items:center;background:linear-gradient(135deg,#0a1f44,#13306b);color:#fff;border-radius:16px;border-bottom:4px solid #c9a227;padding:20px 22px}",
    ".whs-hero h2{font-size:clamp(22px,4vw,32px);font-weight:800;margin:2px 0;color:#fff}.whs-hero p{margin:0;opacity:.85;font-size:14px}.whs-kick{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#c9a227}",
    ".whs-champ{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px;align-items:center;background:rgba(255,255,255,.08);border:1px solid rgba(201,162,39,.5);border-radius:12px;padding:12px 16px;min-width:0;max-width:100%}",
    ".whs-champ>.whs-ic{width:34px;height:34px;color:#c9a227;grid-row:span 2}.whs-champ small{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.06em;opacity:.8}.whs-champ .whs-team{font-size:18px;font-weight:800}.whs-ru{grid-column:2}.whs-ru .whs-team{font-size:14px;font-weight:600}",
    ".whs-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr));gap:10px}.whs-stats div{border:1px solid hsl(var(--border,214 32% 91%));border-radius:12px;padding:10px 14px;display:grid;background:hsl(var(--card,0 0% 100%))}",
    ".whs-stats b{font-size:22px;color:#0a1f44}html.dark .whs-stats b{color:#e8c95a}.whs-stats span{font-size:12px;color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".whs-tabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:thin;padding-bottom:2px}.whs-tab{flex:none;border:1px solid hsl(var(--border,214 32% 91%));border-radius:99px;padding:6px 14px;font-size:14px;font-weight:600;background:transparent;color:inherit;cursor:pointer}",
    ".whs-tab[aria-selected=true]{background:#0a1f44;color:#fff;border-color:#0a1f44}html.dark .whs-tab[aria-selected=true]{background:#c9a227;color:#0a1f44;border-color:#c9a227}",
    ".whs-pane{display:grid;gap:16px;min-width:0}.whs-tbl{border:1px solid hsl(var(--border,214 32% 91%));border-radius:12px;overflow:hidden;background:hsl(var(--card,0 0% 100%))}.whs-tbl h3{margin:0;padding:10px 14px;font-size:15px;font-weight:700;border-bottom:2px solid #c9a227}",
    ".whs-scroll{overflow-x:auto}.whs-tbl table{width:100%;border-collapse:collapse;font-size:14px}.whs-tbl th,.whs-tbl td{padding:8px 10px;text-align:center;border-bottom:1px solid hsl(var(--border,214 32% 91%));white-space:nowrap}",
    ".whs-tbl th{font-size:12px;text-transform:uppercase;color:hsl(var(--muted-foreground,215 16% 47%))}.whs-tbl .tl{text-align:left;max-width:240px}.whs-tbl td.tl{position:sticky;left:0;background:hsl(var(--card,0 0% 100%))}.whs-tbl .pts{font-weight:800}.whs-tbl tr.top td{background:rgba(201,162,39,.1)}",
    ".whs-res{display:grid;gap:6px}.whs-day{display:flex;gap:6px;align-items:center;font-size:13px;font-weight:700;color:#0a1f44;margin-top:8px}html.dark .whs-day{color:#e8c95a}",
    ".whs-m{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:10px;align-items:center;border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px;padding:8px 12px;background:hsl(var(--card,0 0% 100%));font-size:14px;font-weight:600}",
    ".whs-m .h,.whs-m .a{display:flex;align-items:center;gap:8px;min-width:0}.whs-m .h{justify-content:flex-end}.whs-score{background:#eef2f7;color:#0a1f44;border-radius:8px;padding:3px 10px;font-variant-numeric:tabular-nums;font-weight:800}.whs-score.np{font-weight:500;font-size:12px}",
    "html.dark .whs-score{background:#1e293b;color:#f8fafc}.whs-more,.whs-back{justify-self:start;border:1px solid hsl(var(--border,214 32% 91%));border-radius:8px;padding:7px 14px;background:transparent;color:inherit;font-weight:600;cursor:pointer;margin-top:8px}",
    ".whs-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:16px}.whs-lead{border:1px solid hsl(var(--border,214 32% 91%));border-radius:12px;padding:12px 14px;background:hsl(var(--card,0 0% 100%));min-width:0}",
    ".whs-lead h3{display:flex;gap:8px;align-items:center;margin:0 0 8px;font-size:15px;font-weight:700}.whs-lead ol{margin:0;padding:0;list-style:none;counter-reset:w;display:grid;gap:6px}",
    ".whs-lead li{counter-increment:w;display:flex;gap:10px;align-items:center;justify-content:space-between;border-bottom:1px dashed hsl(var(--border,214 32% 91%));padding:4px 0;min-width:0}.whs-lead li::before{content:counter(w);font-weight:800;color:#c9a227;width:18px;flex:none}",
    ".whs-lead .nm{display:grid;min-width:0;flex:1}.whs-lead .nm strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.whs-lead small{font-size:12px;color:hsl(var(--muted-foreground,215 16% 47%))}.whs-lead li>.whs-team{flex:1}",
    ".whs-cards{display:inline-flex;gap:6px;align-items:center;font-weight:700}.whs-cards i{display:inline-block;width:10px;height:14px;border-radius:2px}.whs-cards i.y{background:#facc15}.whs-cards i.r{background:#dc2626;margin-left:6px}",
    ".whs-tools{display:grid;gap:10px}.whs-in{width:100%;max-width:420px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px;padding:9px 12px;font:inherit;background:hsl(var(--background,0 0% 100%));color:inherit}",
    ".whs-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:14px}.whs-card{display:grid;gap:6px;border:1px solid hsl(var(--border,214 32% 91%));border-top:4px solid #c9a227;border-radius:14px;padding:16px;background:hsl(var(--card,0 0% 100%));color:inherit;min-width:0}",
    ".whs-card:hover,.whs-card:focus-visible{box-shadow:0 8px 22px rgba(10,31,68,.14);transform:translateY(-1px)}.whs-cn{font-size:18px;font-weight:800;overflow-wrap:anywhere}.whs-cw{display:flex;gap:8px;align-items:center;font-weight:700;color:#0a1f44;min-width:0}html.dark .whs-cw{color:#e8c95a}.whs-cw>.whs-ic{color:#c9a227}",
    ".whs-sub{font-size:13px;color:hsl(var(--muted-foreground,215 16% 47%))}.whs-empty{color:hsl(var(--muted-foreground,215 16% 47%));font-size:14px}",
    ".whs-none{display:grid;justify-items:center;gap:6px;text-align:center;border:1px dashed hsl(var(--border,214 32% 91%));border-radius:14px;padding:32px 16px}.whs-none .whs-ic{width:36px;height:36px;color:#c9a227}.whs-none p{margin:0;color:hsl(var(--muted-foreground,215 16% 47%))}",
    "@media (max-width:640px){.whs-hero{padding:16px}.whs-champ{width:100%}.whs-m{font-size:13px;gap:6px;padding:8px}.whs-m .whs-crest{display:none}.whs-stats b{font-size:18px}}"
  ].join("");
  function addCss() { if (!document.querySelector("style[data-wcnl=history]")) { var s = document.createElement("style"); s.setAttribute("data-wcnl", "history"); s.textContent = css; document.head.appendChild(s); } }
})();
