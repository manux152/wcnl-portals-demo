/*
 * WCNL team portal: automatic Season Stats (added 2026-12-13).
 * Shows the team's record across all competitions, then one tab per competition with its
 * position ("3rd of 10"), table, form, top scorers, discipline and next/last match.
 * Data: /api/team_season_stats.php?team_id=ID. Colours follow the team's theme variables.
 */
(function () {
  "use strict";
  var W = window.WCNL = window.WCNL || {};
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c); });
    return n;
  }
  function ord(n) { var s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  function fmtDate(d) { var x = new Date(d + "T12:00:00"); return isNaN(x) ? d : x.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }); }
  function form(arr) { return el("span", { class: "ts-form" }, (arr && arr.length ? arr : []).map(function (r) { return el("i", { class: "ts-" + r, title: { W: "Win", D: "Draw", L: "Loss" }[r], text: r }); }).concat(arr && arr.length ? [] : [el("span", { class: "ts-muted", text: "No games yet" })])); }
  function tile(label, value, sub) { return el("div", { class: "ts-tile" }, [el("div", { class: "ts-val", text: String(value) }), el("div", { class: "ts-lbl", text: label }), sub ? el("div", { class: "ts-sub", text: sub }) : null]); }
  function playerLink(p) {
    if (!p.id || !W.playerUrl) return el("span", { text: p.name });
    return el("a", { href: W.playerUrl(p.id, p.name), class: "ts-link", text: p.name });
  }
  function matchLine(label, m) {
    if (!m) return null;
    return el("div", { class: "ts-match" }, [el("span", { class: "ts-mlabel", text: label }),
      el("span", { class: "ts-opp" }, [(m.home ? "vs " : "at "), W.teamAvatarEl ? W.teamAvatarEl(m.opponent, m.opponentLogo || "", 20) : null, W.teamAvatarEl ? " " + m.opponent : m.opponent, m.score ? el("b", { class: "ts-res ts-" + m.result, text: " " + m.score }) : null]),
      el("span", { class: "ts-muted", text: fmtDate(m.date) + (m.time && !m.score ? " · " + m.time : "") })]);
  }

  function overview(d, show) {
    var o = d.overall || {}, comps = d.competitions || [], prim = comps.filter(function (c) { return c.primary; })[0];
    var box = el("div", { class: "ts-pane" });
    box.appendChild(el("div", { class: "ts-tiles" }, [
      tile("Played", o.played || 0), tile("Won", o.wins || 0), tile("Drawn", o.draws || 0), tile("Lost", o.losses || 0),
      tile("Goals", (o.gf || 0) + ":" + (o.ga || 0), "for : against"),
      tile("Position", prim && prim.position && prim.record && prim.record.played ? ord(prim.position) : "–", prim ? prim.name : "")
    ]));
    box.appendChild(el("div", { class: "ts-row" }, [el("span", { class: "ts-h", text: "Form (all competitions)" }), form(o.form)]));
    if (comps.length) {
      box.appendChild(el("div", { class: "ts-h ts-gap", text: comps.length > 1 ? "Competitions" : "Competition" }));
      box.appendChild(el("div", { class: "ts-cards" }, comps.map(function (c, i) {
        var r = c.record || {};
        return el("button", { type: "button", class: "ts-comp", onclick: function () { show(i + 1); } }, [
          el("div", { class: "ts-comp-top" }, [el("span", { class: "ts-badge", text: c.type === "league" ? "League" : "Cup" }), c.primary && comps.length > 1 ? el("span", { class: "ts-badge ts-main", text: "Main" }) : null]),
          el("strong", { class: "ts-comp-name", text: c.name }),
          el("div", { class: "ts-pos", text: c.positionLabel || "" }),
          el("div", { class: "ts-muted", text: (r.played || 0) + " played · " + (r.wins || 0) + "W " + (r.draws || 0) + "D " + (r.losses || 0) + "L" + (c.type === "league" ? " · " + (r.points || 0) + " pts" : "") }),
          form(c.form)
        ]);
      })));
    }
    box.appendChild(leaders(d, "all"));
    return box;
  }
  function scorers(list, title) {
    return el("div", { class: "ts-block" }, [el("div", { class: "ts-h", text: title }), el("ol", { class: "ts-scorers ts-rank" }, list.map(function (p) { return el("li", null, [W.avatarEl ? W.avatarEl(p.name, p.id, p.photo, 28) : null, playerLink(p), el("b", { text: p.goals + (p.goals === 1 ? " goal" : " goals") })]); }))]);
  }
  function compPane(c) {
    var r = c.record || {}, box = el("div", { class: "ts-pane" });
    var tiles = [tile("Played", r.played || 0), tile("Won", r.wins || 0), tile("Drawn", r.draws || 0), tile("Lost", r.losses || 0), tile("Goals", (r.gf || 0) + ":" + (r.ga || 0), "for : against")];
    tiles.push(c.type === "league" ? tile("Points", r.points || 0, c.positionLabel) : tile("Status", r.played ? (c.last && c.last.result === "W" ? "✓" : "•") : "–", c.positionLabel));
    box.appendChild(el("div", { class: "ts-hero" }, [
      el("div", null, [el("div", { class: "ts-muted", text: c.type === "league" ? "League position" : "Cup run" }), el("div", { class: "ts-big", text: c.type === "league" ? (r.played ? ord(c.position) : "–") : c.positionLabel }),
        c.type === "league" ? el("div", { class: "ts-muted", text: r.played ? "of " + c.teams + " teams" : "Season not started · listed A–Z" }) : null]),
      el("div", { class: "ts-hero-side" }, [el("span", { class: "ts-h", text: "Form" }), form(c.form)])
    ]));
    box.appendChild(el("div", { class: "ts-tiles" }, tiles));
    var grid = el("div", { class: "ts-grid" });
    if (c.type === "league" && (c.table || []).length) {
      var t = c.table, me = t.filter(function (x) { return x.isTeam; })[0], rows = t;
      if (t.length > 12 && me) { var i = t.indexOf(me); rows = t.slice(Math.max(0, Math.min(i - 3, t.length - 7)), Math.max(0, Math.min(i - 3, t.length - 7)) + 7); }
      grid.appendChild(el("div", { class: "ts-block" }, [el("div", { class: "ts-h", text: t.length > rows.length ? "Table (around us)" : "Table" }),
        el("table", { class: "ts-table" }, [el("thead", null, [el("tr", null, ["#", "Team", "P", "W", "D", "L", "GD", "Pts"].map(function (h) { return el("th", { text: h }); }))]),
          el("tbody", null, rows.map(function (x) {
            var zn = W.zoneOf ? W.zoneOf({ position: x.pos, division: c.division || c.name }, t.length) : null;
            return el("tr", { class: x.isTeam ? "ts-me" : "" }, [el("td", { text: x.pos, style: zn ? "box-shadow:inset 4px 0 0 " + zn.color : null, title: zn ? zn.label : null }), el("td", { class: "ts-tname", text: x.name }), el("td", { text: x.played }), el("td", { text: x.wins }), el("td", { text: x.draws }), el("td", { text: x.losses }),
              el("td", { text: (x.gd > 0 ? "+" : "") + x.gd }), el("td", null, [el("b", { text: x.points })])]);
          }))])]));
    }
    var facts = el("div", { class: "ts-block" }, [el("div", { class: "ts-h", text: "Highlights" }),
      el("ul", { class: "ts-facts" }, [
        el("li", null, ["Clean sheets", el("b", { text: c.cleanSheets || 0 })]),
        el("li", null, ["Biggest win", el("b", { text: c.biggestWin ? c.biggestWin.score + (c.biggestWin.home ? " vs " : " at ") + c.biggestWin.opponent : "–" })]),
        el("li", null, ["Yellow cards", el("b", { class: "ts-yc", text: (c.cards || {}).yellow || 0 })]),
        el("li", null, ["Red cards", el("b", { class: "ts-rc", text: (c.cards || {}).red || 0 })])
      ]),
      matchLine("Next", c.next), matchLine("Last", c.last)]);
    grid.appendChild(facts);
    box.appendChild(grid);
    box.appendChild(leaders(D, c.key));
    return box;
  }

  /** Top scorers, top assists and the managers' MVP side by side, with a competition filter. */
  var D = null;
  function leaders(d, startKey) {
    var comps = d.competitions || [], opts = [{ key: "all", name: "All competitions", data: d.overall || {} }].concat(comps.map(function (c) { return { key: c.key, name: c.name, data: c }; }));
    var cur = opts.filter(function (o) { return o.key === startKey; })[0] || opts[0];
    var grid = el("div", { class: "ts-lgrid" }), chips = el("div", { class: "ts-chips", role: "group", "aria-label": "Competition" });
    var wrap = el("div", { class: "ts-leaders" }, [el("div", { class: "ts-lhead" }, [el("span", { class: "ts-h", text: "Team leaders" }), opts.length > 1 ? chips : el("span", { class: "ts-muted", text: cur.name })]), grid]);
    function list(items, unit, field) {
      return el("ol", { class: "ts-scorers ts-rank" }, items.map(function (p, i) {
        var n = p[field] || 0;
        return el("li", { class: i === 0 ? "ts-first" : "" }, [el("span", { class: "ts-rk", text: String(i + 1) }), W.avatarEl ? W.avatarEl(p.name, p.id, p.photo, 30) : null, playerLink(p), el("b", { text: n + " " + unit + (n === 1 ? "" : "s") })]);
      }));
    }
    function draw() {
      grid.innerHTML = "";
      Array.prototype.forEach.call(chips.children, function (b) { var on = b.getAttribute("data-key") === String(cur.key); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
      var x = cur.data || {}, sc = x.topScorers || [], as = x.topAssists || { source: "none", list: [] }, alist = Array.isArray(as) ? as : (as.list || []), m = x.mvp;
      grid.appendChild(el("div", { class: "ts-block ts-lcard" }, [el("div", { class: "ts-lt" }, [el("span", { class: "ts-ic", text: "⚽" }), el("span", { class: "ts-h", text: "Top scorers" })]),
        sc.length ? list(sc, "goal", "goals") : el("p", { class: "ts-muted", text: "No goals recorded yet." })]));
      grid.appendChild(el("div", { class: "ts-block ts-lcard" }, [el("div", { class: "ts-lt" }, [el("span", { class: "ts-ic", text: "🎯" }), el("span", { class: "ts-h", text: "Top assists" })]),
        alist.length ? list(alist, "assist", "assists") : el("p", { class: "ts-muted", text: "No assists recorded yet." }),
        as.source === "season" && alist.length ? el("p", { class: "ts-note", text: "Season totals: assists aren't recorded per match yet, so this list is the same for every competition." }) : null]));
      var mv = el("div", { class: "ts-block ts-lcard ts-mvp" + (m ? "" : " ts-empty") }, [el("div", { class: "ts-lt" }, [el("span", { class: "ts-ic", text: "★" }), el("span", { class: "ts-h", text: "MVP" }), el("span", { class: "ts-mvp-c", text: cur.name })])]);
      if (m) {
        var init = String(m.name || "?").split(/\s+/).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase();
        var ph = W.avatarEl ? W.avatarEl(m.name, m.id, m.photo, 56) : el("div", { class: "ts-mvp-ph" });
        if (!W.avatarEl && m.photo) { var im = el("img", { src: m.photo, alt: "" }); im.onerror = function () { ph.textContent = init; }; ph.appendChild(im); } else if (!W.avatarEl) ph.textContent = init;
        mv.appendChild(el("div", { class: "ts-mvp-row" }, [ph, el("div", null, [el("div", { class: "ts-mvp-name" }, [playerLink(m)]),
          el("div", { class: "ts-muted", text: [m.position, m.number ? "#" + m.number : null, (m.goals || 0) + " goal" + (m.goals === 1 ? "" : "s")].filter(Boolean).join(" · ") })])]));
        if (m.note) mv.appendChild(el("p", { class: "ts-mvp-note", text: "“" + m.note + "”" }));
        mv.appendChild(el("p", { class: "ts-note", text: "Chosen by the team's managers" }));
      } else mv.appendChild(el("p", { class: "ts-muted", text: "The team's managers haven't named an MVP for " + (cur.key === "all" ? "the season" : cur.name) + " yet." }));
      grid.appendChild(mv);
    }
    opts.forEach(function (o) { chips.appendChild(el("button", { type: "button", class: "ts-chip", "data-key": o.key, text: o.name, onclick: function () { cur = o; draw(); } })); });
    draw();
    return wrap;
  }

  function render(root, teamId) {
    root.innerHTML = "";
    var body = el("div", { class: "ts-body" }, [el("p", { class: "ts-muted ts-center", text: "Loading season stats…" })]);
    root.appendChild(el("div", { class: "ts-head" }, [el("h2", { class: "font-display ts-title", text: "SEASON STATS" }), el("p", { class: "ts-muted ts-center ts-subtitle", text: "Updated automatically from match results" })]));
    root.appendChild(body);
    if (!teamId) { body.innerHTML = ""; body.appendChild(el("p", { class: "ts-muted ts-center", text: "Season stats will appear here once the team is set up." })); return; }
    fetch("/api/team_season_stats.php?team_id=" + encodeURIComponent(teamId)).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.success) throw new Error((j && j.message) || "No data");
      var d = j.data, comps = d.competitions || []; D = d;
      root.querySelector(".ts-subtitle").textContent = comps.length > 1 ? comps.length + " competitions this season · updated automatically" : (comps[0] ? comps[0].name : "This season") + " · updated automatically";
      body.innerHTML = "";
      var tabs = comps.length > 1 ? ["All competitions"].concat(comps.map(function (c) { return c.name; })) : null;
      var pane = el("div");
      var bar = tabs ? el("div", { class: "ts-tabs", role: "tablist" }) : null;
      function show(i) {
        pane.innerHTML = "";
        pane.appendChild(tabs ? (i === 0 ? overview(d, show) : compPane(comps[i - 1])) : (comps[0] ? compPane(comps[0]) : overview(d, show)));
        if (bar) Array.prototype.forEach.call(bar.children, function (b, k) { b.classList.toggle("on", k === i); b.setAttribute("aria-selected", k === i ? "true" : "false"); });
      }
      if (bar) { tabs.forEach(function (t, i) { bar.appendChild(el("button", { type: "button", role: "tab", class: "ts-tab", text: t, onclick: function () { show(i); } })); }); body.appendChild(bar); }
      body.appendChild(pane);
      if (!comps.length) { pane.appendChild(overview(d, show)); return; }
      show(0);
    }).catch(function () {
      body.innerHTML = ""; body.appendChild(el("p", { class: "ts-muted ts-center", text: "Season stats aren't available right now." }));
    });
  }

  var css = [
    ".ts-wrap{padding:3rem 0;background:hsl(var(--card))}@media(min-width:768px){.ts-wrap{padding:4rem 0}}",
    ".ts-head{text-align:center;margin-bottom:1.5rem}.ts-title{font-size:2.25rem;letter-spacing:.025em;color:hsl(var(--foreground));margin:0 0 .25rem}",
    ".ts-muted{color:hsl(var(--muted-foreground));font-size:.85rem}.ts-center{text-align:center}",
    ".ts-tabs{display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;margin:0 0 1.5rem}",
    ".ts-tab{border:1px solid hsl(var(--border));background:hsl(var(--background));color:hsl(var(--foreground));border-radius:999px;padding:.45rem 1rem;font-weight:600;font-size:.9rem;cursor:pointer}",
    ".ts-tab.on{background:hsl(var(--team-primary,var(--primary)));color:hsl(var(--primary-foreground));border-color:transparent;box-shadow:0 0 0 2px hsl(var(--team-accent,var(--accent)))}",
    ".ts-pane{display:grid;gap:1.25rem}",
    ".ts-tiles{display:grid;grid-template-columns:repeat(2,1fr);gap:1rem}@media(min-width:768px){.ts-tiles{grid-template-columns:repeat(3,1fr)}}@media(min-width:1024px){.ts-tiles{grid-template-columns:repeat(6,1fr)}}",
    ".ts-tile{background:hsl(var(--background));border-radius:.75rem;padding:1.25rem .75rem;text-align:center;box-shadow:var(--shadow-card)}",
    ".ts-val{font-family:'Bebas Neue',sans-serif;font-size:2.75rem;line-height:1;color:hsl(var(--team-accent,var(--accent)));text-shadow:0 2px 10px hsl(var(--team-accent,var(--accent)) / .3)}",
    ".ts-lbl{font-size:.8rem;text-transform:uppercase;letter-spacing:.06em;color:hsl(var(--muted-foreground));margin-top:.25rem}.ts-sub{font-size:.75rem;color:hsl(var(--muted-foreground));margin-top:.15rem}",
    ".ts-row{display:flex;align-items:center;justify-content:center;gap:.75rem;flex-wrap:wrap}",
    ".ts-h{font-size:.8rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:hsl(var(--muted-foreground))}.ts-gap{margin-top:.25rem}",
    ".ts-form{display:inline-flex;gap:4px;align-items:center}.ts-form i{font-style:normal;width:24px;height:24px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;font-size:.75rem;font-weight:700;color:#fff}",
    ".ts-W{background:#16a34a}.ts-D{background:#9ca3af}.ts-L{background:#dc2626}",
    ".ts-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:1rem}",
    ".ts-comp{text-align:left;display:grid;gap:.4rem;background:hsl(var(--background));border:1px solid hsl(var(--border));border-left:4px solid hsl(var(--team-accent,var(--accent)));border-radius:.75rem;padding:1rem;cursor:pointer;color:hsl(var(--foreground));box-shadow:var(--shadow-card);transition:transform .15s}",
    ".ts-comp:hover{transform:translateY(-2px)}.ts-comp-top{display:flex;gap:.4rem}.ts-comp-name{font-size:1rem}",
    ".ts-badge{font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;padding:.1rem .5rem;border-radius:999px;background:hsl(var(--primary) / .1);color:hsl(var(--primary))}.ts-main{background:hsl(var(--team-accent,var(--accent)));color:hsl(var(--accent-foreground))}",
    ".ts-pos{font-family:'Bebas Neue',sans-serif;font-size:1.9rem;line-height:1;color:hsl(var(--team-primary,var(--primary)))}",
    ".ts-hero{display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap;background:hsl(var(--team-primary,var(--primary)));color:hsl(var(--primary-foreground));border-radius:.75rem;padding:1.25rem 1.5rem}",
    ".ts-hero .ts-muted,.ts-hero .ts-h{color:hsl(var(--primary-foreground) / .8)}.ts-hero-side{display:grid;gap:.4rem;justify-items:end}",
    ".ts-big{font-family:'Bebas Neue',sans-serif;font-size:3.5rem;line-height:1;color:hsl(var(--team-accent,var(--accent)))}",
    ".ts-grid{display:grid;gap:1rem}@media(min-width:900px){.ts-grid{grid-template-columns:1.4fr 1fr 1fr}}",
    ".ts-block{background:hsl(var(--background));border-radius:.75rem;padding:1rem 1.1rem;box-shadow:var(--shadow-card);display:grid;gap:.6rem;align-content:start}",
    ".ts-table{width:100%;border-collapse:collapse;font-size:.85rem}.ts-table th{text-align:right;font-size:.72rem;color:hsl(var(--muted-foreground));padding:.3rem .35rem;font-weight:700}",
    ".ts-table th:nth-child(2),.ts-table td:nth-child(2),.ts-table th:first-child,.ts-table td:first-child{text-align:left}.ts-table td{text-align:right;padding:.4rem .35rem;border-top:1px solid hsl(var(--border));font-variant-numeric:tabular-nums}",
    ".ts-table tr.ts-me td{background:hsl(var(--team-accent,var(--accent)) / .18);font-weight:700}.ts-tname{max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".ts-facts{list-style:none;margin:0;padding:0;display:grid;gap:.4rem}.ts-facts li{display:flex;justify-content:space-between;gap:.5rem;font-size:.9rem}",
    ".ts-yc{color:#ca8a04}.ts-rc{color:#dc2626}",
    ".ts-match{display:grid;grid-template-columns:auto 1fr;gap:.1rem .6rem;font-size:.9rem;border-top:1px solid hsl(var(--border));padding-top:.5rem}.ts-match .ts-muted{grid-column:2}",
    ".ts-mlabel{font-weight:700;text-transform:uppercase;font-size:.72rem;letter-spacing:.06em;color:hsl(var(--muted-foreground));padding-top:.15rem}",
    ".ts-res.ts-W{background:none;color:#16a34a}.ts-res.ts-D{background:none;color:#6b7280}.ts-res.ts-L{background:none;color:#dc2626}",
    ".ts-opp .wcnl-ta{margin:0 2px;vertical-align:-5px}" + "\n" + ".ts-scorers{margin:0;padding-left:1.2rem;display:grid;gap:.35rem;font-size:.9rem}.ts-scorers li{padding-left:.2rem}.ts-scorers b{float:right;font-weight:700}",
    ".ts-link{color:inherit;text-decoration:none;text-underline-offset:2px}",
    ".ts-leaders{display:grid;gap:.75rem}.ts-lhead{display:flex;justify-content:space-between;align-items:center;gap:.75rem;flex-wrap:wrap}",
    ".ts-chips{display:flex;gap:.4rem;flex-wrap:wrap}.ts-chip{border:1px solid hsl(var(--border));background:hsl(var(--background));color:hsl(var(--foreground));border-radius:999px;padding:.3rem .8rem;font-size:.8rem;font-weight:600;cursor:pointer}",
    ".ts-chip.on{background:hsl(var(--team-primary,var(--primary)));color:hsl(var(--primary-foreground));border-color:transparent}",
    ".ts-lgrid{display:grid;gap:1rem}@media(min-width:900px){.ts-lgrid{grid-template-columns:repeat(3,1fr)}}",
    ".ts-lcard{border-top:3px solid hsl(var(--team-accent,var(--accent)))}.ts-lt{display:flex;align-items:center;gap:.45rem}.ts-ic{font-size:1rem;line-height:1}",
    ".ts-rank{list-style:none;padding:0}.ts-rank li{display:flex;align-items:center;gap:.6rem;padding:.2rem 0}.ts-rank li b{margin-left:auto;float:none}",
    ".ts-rk{width:1.5rem;height:1.5rem;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-size:.75rem;font-weight:700;background:hsl(var(--muted,210 40% 96%));color:hsl(var(--muted-foreground))}",
    ".ts-first .ts-rk{background:hsl(var(--team-accent,var(--accent)));color:hsl(var(--accent-foreground))}.ts-first{font-weight:700}",
    ".ts-note{font-size:.75rem;color:hsl(var(--muted-foreground));margin:0}",
    ".ts-mvp{background:linear-gradient(160deg,hsl(var(--team-primary,var(--primary))),hsl(var(--team-primary,var(--primary)) / .85));color:hsl(var(--primary-foreground))}",
    ".ts-mvp .ts-h,.ts-mvp .ts-muted,.ts-mvp .ts-note{color:hsl(var(--primary-foreground) / .8)}.ts-mvp .ts-ic{color:hsl(var(--team-accent,var(--accent)));font-size:1.2rem}",
    ".ts-mvp-c{margin-left:auto;font-size:.72rem;opacity:.8;text-align:right}.ts-mvp-row{display:flex;gap:.8rem;align-items:center}",
    ".ts-mvp-ph{width:56px;height:56px;border-radius:999px;flex:none;display:flex;align-items:center;justify-content:center;overflow:hidden;font-family:'Bebas Neue',sans-serif;font-size:1.6rem;background:hsl(var(--team-accent,var(--accent)));color:hsl(var(--accent-foreground));box-shadow:0 0 0 3px hsl(var(--primary-foreground) / .25)}",
    ".ts-mvp-ph img{width:100%;height:100%;object-fit:cover}.ts-mvp-name{font-family:'Bebas Neue',sans-serif;font-size:1.7rem;line-height:1.05;letter-spacing:.02em}",
    ".ts-mvp-note{margin:0;font-style:italic;font-size:.9rem;line-height:1.45}"

  ].join("");
  var styled = false, Comp = null;
  window.__wcnlTeamSeason = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlTeamSeason(props) {
      var ref = React.useRef(null);
      React.useEffect(function () {
        if (!styled) { var s = document.createElement("style"); s.setAttribute("data-wcnl", "team-season"); s.textContent = css; document.head.appendChild(s); styled = true; }
        render(ref.current, props.teamId);
      }, [props.teamId]);
      return J.jsx("section", { className: "ts-wrap", children: J.jsx("div", { ref: ref, className: "container" }) });
    };
    return Comp;
  };
})();
