/*!
 * WCNL Stats hub (added 2026-12-14). Mounted by the Stats page chunk: WCNL.mountStats(el).
 * Layout: season summary tiles, season leaders, then a sticky switcher
 *   Players  -> Goals, Assists, Goals + assists, Defenders, Midfielders, Goalkeepers
 *   Teams    -> Points, Most goals, Best defence, Goal difference, Wins, Form (last 5)
 *   Records  -> Biggest wins, Highest-scoring matches, Unbeaten runs, Winning streaks
 * Each list shows the top 5 with "Show more" / "Show all", a division filter and a name search.
 * The chosen tab is kept in the address (?tab=players&cat=goals) so links can be shared.
 * Data (public, read-only): /api/stats.php, /api/season_leaders.php, /api/standings.php,
 *   /api/fixtures.php?action=list&type=results.
 */
(function () {
  var W = (window.WCNL = window.WCNL || {});
  var API = ["/api", "/public-portal/api"];
  function api(path) {
    var i = 0;
    function next() {
      if (i >= API.length) return Promise.resolve(null);
      return fetch(API[i++] + path, { headers: { Accept: "application/json" } }).then(function (r) { return r.ok ? r.json() : next(); }, next).catch(function () { return null; });
    }
    return next();
  }
  function dat(j) { return (j && j.data !== undefined) ? j.data : null; }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k === "style" && typeof v === "object") { for (var s in v) n.style.setProperty(s, v[s]); }
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function fmtDate(d) { if (!d) return ""; var t = new Date(String(d).slice(0, 10) + "T12:00:00"); return isNaN(t) ? "" : t.toLocaleDateString(undefined, { day: "numeric", month: "short" }); }
  function base() { return (window.__WCNL_BASENAME || "").replace(/\/+$/, ""); }
  function pAvatar(p, size) {
    if (W.avatarEl) return W.avatarEl(p.name, p.id, p.photo || p.image || "", size);
    return el("span", { class: "wst-ini", style: { width: size + "px", height: size + "px" }, text: String(p.name || "?").split(" ").map(function (w) { return w[0]; }).join("").slice(0, 2) });
  }
  function tAvatar(name, logo, size) { return W.teamAvatarEl ? W.teamAvatarEl(name, logo || "", size) : el("span"); }
  function playerLink(p) {
    var a = el("a", { class: "wst-name", href: W.playerUrl ? W.playerUrl(p.id, p.name) : "#", text: p.name });
    a.addEventListener("click", function (e) { var h = a.getAttribute("href") || ""; if (e.metaKey || e.ctrlKey || !W.navigate) return; var b = base(); if (h.indexOf(location.origin) === 0) h = h.slice(location.origin.length); if (b && h.indexOf(b + "/") === 0) { e.preventDefault(); W.navigate(h.slice(b.length)); } else if (h.charAt(0) === "/" && !b) { e.preventDefault(); W.navigate(h); } });
    return a;
  }
  function teamLink(name, cls) {
    var href = W.teamPortalUrl ? W.teamPortalUrl(name) : null;
    return href ? el("a", { class: cls || "wst-name", href: href, text: name }) : el("span", { class: cls || "wst-name", text: name });
  }
  var ICON = {
    ball: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 4.5h-5L8 10z"/></svg>',
    boot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h6l2 5 7 2a2 2 0 0 1 2 2v1H4z"/><path d="M4 17v2h17"/></svg>',
    assist: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17l6-6 4 4 6-8"/><path d="M15 7h5v5"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/></svg>',
    glove: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.4 8.3-8 9-4.6-.7-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>',
    match: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14M3 10h3v4H3M21 10h-3v4h3"/></svg>',
    card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="6" y="3" width="12" height="18" rx="2"/></svg>',
    avg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>'
  };

  var CATS = {
    players: [
      ["goals", "Goals", "goals"], ["assists", "Assists", "assists"], ["ga", "Goals + assists", "G+A"],
      ["def", "Defenders", "G+A"], ["mid", "Midfielders", "G+A"], ["gk", "Goalkeepers", "clean sheets"], ["cards", "Cards", "cards"]
    ],
    teams: [
      ["points", "Points", "pts"], ["gf", "Most goals", "goals"], ["ga", "Best defence", "conceded"],
      ["gd", "Goal difference", "GD"], ["wins", "Wins", "wins"], ["form", "Form", "last 5"], ["fair", "Fair play", "points"]
    ],
    records: [
      ["bigwin", "Biggest wins", ""], ["high", "Highest scoring", ""], ["unbeaten", "Unbeaten runs", "games"], ["streak", "Winning streaks", "wins"]
    ]
  };
  var TABS = [["players", "Players"], ["teams", "Teams"], ["records", "Records"]];

  W.mountStats = function (root) {
    if (!root || root.__wst) return; root.__wst = 1;
    css();
    var qs = new URLSearchParams(location.search);
    var S = { tab: CATS[qs.get("tab")] ? qs.get("tab") : "players", cat: qs.get("cat") || "", div: "", q: "", shown: 5 };
    if (!CATS[S.tab].some(function (c) { return c[0] === S.cat; })) S.cat = CATS[S.tab][0][0];
    root.innerHTML = '<div class="wst-load"><span class="sp"></span>Loading the numbers…</div>';

    Promise.all([api("/stats.php"), api("/season_leaders.php"), api("/standings.php"), api("/fixtures.php?action=list&type=results&limit=1000"),
      api("/players.php?action=list&type=top_scorers&limit=500"), api("/players.php?action=list&type=top_assists&limit=500"), api("/player_profile.php?action=list"), api("/cards.php")]).then(function (r) {
      var stats = dat(r[0]) || {}, lead = dat(r[1]) || {}, table = dat(r[2]) || [], res = dat(r[3]) || [];
      if (!Array.isArray(stats.players) || !stats.players.length) stats.players = mergePlayers(dat(r[4]), dat(r[5]), dat(r[6]));
      if (!Array.isArray(table)) table = []; if (!Array.isArray(res)) res = [];
      var D = prepare(stats, table, res);
      var cd = dat(r[7]) || {}; D.cards = cd; D.teamCards = {};
      (cd.teams || []).forEach(function (t) { D.teamCards[t.name] = t; });
      (cd.players || []).forEach(function (c) {
        var p = D.players.filter(function (x) { return c.id != null && x.id == c.id; })[0] || D.players.filter(function (x) { return norm(x.name) === norm(c.name); })[0];
        if (!p) { p = { id: c.id, name: c.name, team: c.team, pos: c.position || "", photo: "", goals: 0, assists: 0, apps: 0, div: D.divOf[c.team] || "" }; D.players.push(p); }
        p.yellow = num(c.yellow); p.red = num(c.red);
      });
      if (cd.totals && !num(stats.yellowCards) && !num(stats.redCards)) { stats.yellowCards = num(cd.totals.yellow); stats.redCards = num(cd.totals.red); }
      root.innerHTML = "";
      root.appendChild(summary(stats, D));
      var ld = leaders(lead); if (ld) root.appendChild(ld);
      var bar = el("div", { class: "wst-bar" }), tabs = el("div", { class: "wst-tabs", role: "tablist" }), chips = el("div", { class: "wst-chips" });
      var divSel = el("select", { class: "wst-sel", "aria-label": "Division" }, [el("option", { value: "", text: "All divisions" })].concat(D.divisions.map(function (d) { return el("option", { value: d, text: d }); })));
      var search = el("input", { type: "search", class: "wst-q", placeholder: "Search a player or team…", "aria-label": "Search statistics" });
      var tools = el("div", { class: "wst-tools" }, [divSel, search]);
      bar.appendChild(tabs); bar.appendChild(chips); bar.appendChild(tools);
      var panel = el("div", { class: "wst-panel", role: "tabpanel" });
      root.appendChild(bar); root.appendChild(panel);
      // sticky bar: match the page background and sit just under the site header
      function fitBar() {
        var bgEl = root.closest(".bg-background") || document.body, c = getComputedStyle(bgEl).backgroundColor;
        if (!c || c === "rgba(0, 0, 0, 0)" || c === "transparent") c = getComputedStyle(document.body).backgroundColor;
        root.style.setProperty("--wst-bg", c && c !== "rgba(0, 0, 0, 0)" ? c : "#fff");
        var hd = document.querySelector("header"), cs = hd && getComputedStyle(hd);
        var top = hd && (cs.position === "fixed" || cs.position === "sticky") ? Math.round(hd.getBoundingClientRect().height) : 0;
        root.style.setProperty("--wst-top", top + "px"); root.style.setProperty("--wst-top-sm", top + "px");
      }
      fitBar(); setTimeout(fitBar, 600); window.addEventListener("resize", fitBar);
      if (window.matchMedia) { var mq = matchMedia("(prefers-color-scheme: dark)"); (mq.addEventListener ? mq.addEventListener("change", function () { setTimeout(fitBar, 50); }) : mq.addListener(function () { setTimeout(fitBar, 50); })); }
      divSel.addEventListener("change", function () { S.div = divSel.value; S.shown = 5; draw(); });
      search.addEventListener("input", function () { S.q = norm(search.value.trim()); S.shown = 5; draw(true); });

      function sync() {
        var u = new URL(location.href); u.searchParams.set("tab", S.tab); u.searchParams.set("cat", S.cat);
        history.replaceState(history.state, "", u.pathname + u.search + u.hash);
      }
      function drawTabs() {
        tabs.textContent = "";
        TABS.forEach(function (t) {
          tabs.appendChild(el("button", { type: "button", role: "tab", class: "wst-tab" + (S.tab === t[0] ? " on" : ""), "aria-selected": S.tab === t[0] ? "true" : "false",
            onclick: function () { S.tab = t[0]; S.cat = CATS[t[0]][0][0]; S.shown = 5; draw(); } }, [t[1]]));
        });
        chips.textContent = "";
        CATS[S.tab].forEach(function (c) {
          chips.appendChild(el("button", { type: "button", class: "wst-chip" + (S.cat === c[0] ? " on" : ""), "aria-pressed": S.cat === c[0] ? "true" : "false",
            onclick: function () { S.cat = c[0]; S.shown = 5; draw(); var b = chips.querySelector(".on"); if (b) b.scrollIntoView({ inline: "center", block: "nearest" }); } }, [c[1]]));
        });
      }
      function draw(keepFocus) {
        drawTabs(); sync();
        var cat = CATS[S.tab].filter(function (c) { return c[0] === S.cat; })[0];
        var rows = build(D, S.tab, S.cat, S.div), total = rows.length;
        if (S.q) rows = rows.filter(function (x) { return norm(x.search).indexOf(S.q) >= 0; });
        panel.textContent = "";
        var head = el("div", { class: "wst-ph" }, [el("h2", { text: cat[1] }), el("span", { text: (S.div || "All divisions") + " · " + rows.length + (S.q ? " of " + total : "") + " " + (S.tab === "teams" ? "teams" : S.tab === "records" ? "entries" : "players") })]);
        panel.appendChild(head);
        if (!rows.length) { panel.appendChild(el("div", { class: "wst-empty", text: S.q ? "Nothing matches “" + search.value.trim() + "”." : "No data for this list yet." })); return; }
        var list = el("ol", { class: "wst-list" + (S.tab === "records" ? " rec" : "") });
        rows.slice(0, S.shown).forEach(function (x, i) { list.appendChild(row(x, i, cat)); });
        panel.appendChild(list);
        if (rows.length > S.shown) {
          panel.appendChild(el("div", { class: "wst-more" }, [
            el("button", { type: "button", class: "wst-btn", text: "Show 10 more", onclick: function () { S.shown += 10; draw(); } }),
            el("button", { type: "button", class: "wst-btn ghost", text: "Show all " + rows.length, onclick: function () { S.shown = rows.length; draw(); } })]));
        } else if (S.shown > 5) {
          panel.appendChild(el("div", { class: "wst-more" }, [el("button", { type: "button", class: "wst-btn ghost", text: "Show top 5 only", onclick: function () { S.shown = 5; draw(); bar.scrollIntoView({ block: "start", behavior: "smooth" }); } })]));
        }
      }
      draw();
    });
  };

  // Production stats.php has no player list: build one from the top scorers, top assists and the player directory.
  function mergePlayers(sc, as, dir) {
    var by = {}, out = [];
    function key(p) { return p.id != null ? "i" + p.id : "n" + norm(p.name); }
    function add(p) { if (!p || !(p.name || p.first_name)) return; if (!p.name) p.name = ((p.first_name || "") + " " + (p.last_name || "")).trim(); var k = key(p), o = by[k];
      if (!o) { o = by[k] = { id: p.id, name: p.name, goals: 0, assists: 0 }; out.push(o); }
      ["teamName", "team_name", "team", "position", "photo", "image", "appearances"].forEach(function (f) { if (p[f] && !o[f]) o[f] = p[f]; });
      if (p.goals != null) o.goals = Math.max(o.goals, num(p.goals)); if (p.assists != null) o.assists = Math.max(o.assists, num(p.assists)); }
    (Array.isArray(sc) ? sc : []).forEach(add); (Array.isArray(as) ? as : []).forEach(add);
    (Array.isArray(dir) ? dir : []).forEach(function (p) { var o = by[key(p)]; if (o) { if (!o.position) o.position = p.position; if (!o.photo) o.photo = p.photo; if (!o.teamName) o.teamName = p.teamName; } });
    return out;
  }
  function prepare(stats, table, res) {
    var divOf = {}, divs = [], teamLogo = {};
    table.forEach(function (t) { var n = t.name || t.team_name, d = t.division || t.division_name; if (!n) return; teamLogo[n] = t.logo || ""; if (d) { divOf[n] = d; if (divs.indexOf(d) < 0) divs.push(d); } });
    var players = (stats.players || []).map(function (p) {
      var team = p.teamName || p.team_name || p.team || "";
      return { id: p.id, name: p.name || ((p.first_name || "") + " " + (p.last_name || "")).trim(), team: team, pos: p.position || "", photo: p.photo || p.image || "",
        goals: num(p.goals), assists: num(p.assists), apps: num(p.appearances || p.matches_played), div: divOf[team] || "" };
    }).filter(function (p) { return p.name; });
    // results: chronological per team
    var games = res.filter(function (f) { return f && (f.homeScore != null || f.home_score != null); }).map(function (f) {
      var h = (f.homeTeam && f.homeTeam.name) || f.home_team_name, a = (f.awayTeam && f.awayTeam.name) || f.away_team_name;
      return { id: f.id, h: h, a: a, hs: num(f.homeScore != null ? f.homeScore : f.home_score), as: num(f.awayScore != null ? f.awayScore : f.away_score),
        hl: (f.homeTeam && f.homeTeam.logo) || f.home_team_logo || teamLogo[h] || "", al: (f.awayTeam && f.awayTeam.logo) || f.away_team_logo || teamLogo[a] || "",
        date: f.date || f.fixture_date || "", comp: f.division || f.division_name || f.competition_name || "" };
    }).filter(function (g) { return g.h && g.a; }).sort(function (x, y) { return String(x.date).localeCompare(String(y.date)); });
    var runs = {}, cs = {};
    games.forEach(function (g) {
      [[g.h, g.hs, g.as], [g.a, g.as, g.hs]].forEach(function (s) {
        var t = s[0], r = runs[t] || (runs[t] = { unb: 0, win: 0 });
        if (s[1] > s[2]) { r.unb++; r.win++; } else if (s[1] === s[2]) { r.unb++; r.win = 0; } else { r.unb = 0; r.win = 0; }
        if (s[2] === 0) cs[t] = (cs[t] || 0) + 1;
      });
    });
    var gkTeam = {};
    players.forEach(function (p) { if (/keep|gk/i.test(p.pos) && !gkTeam[p.team]) gkTeam[p.team] = p; });
    return { players: players, table: table, games: games, runs: runs, cs: cs, divOf: divOf, divisions: divs, teamLogo: teamLogo, gkTeam: gkTeam };
  }

  function build(D, tab, cat, div) {
    var out = [];
    if (tab === "players") {
      var ps = D.players.filter(function (p) { return !div || p.div === div; });
      if (cat === "goals") out = ps.filter(function (p) { return p.goals > 0; }).sort(function (a, b) { return b.goals - a.goals || b.assists - a.assists; }).map(function (p) { return P(p, p.goals, p.assists ? p.assists + " assists" : ""); });
      else if (cat === "assists") out = ps.filter(function (p) { return p.assists > 0; }).sort(function (a, b) { return b.assists - a.assists || b.goals - a.goals; }).map(function (p) { return P(p, p.assists, p.goals ? p.goals + " goals" : ""); });
      else if (cat === "ga" || cat === "def" || cat === "mid") {
        var re = cat === "def" ? /def|back/i : cat === "mid" ? /mid/i : null;
        out = ps.filter(function (p) { return (!re || re.test(p.pos)) && p.goals + p.assists > 0; }).sort(function (a, b) { return (b.goals + b.assists) - (a.goals + a.assists) || b.goals - a.goals; })
          .map(function (p) { return P(p, p.goals + p.assists, p.goals + " G · " + p.assists + " A"); });
      } else if (cat === "cards") {
        out = ps.filter(function (p) { return (p.yellow || 0) + (p.red || 0) > 0; }).sort(function (a, b) { return (b.red * 3 + b.yellow) - (a.red * 3 + a.yellow) || b.red - a.red; })
          .map(function (p) { return P(p, (p.yellow || 0) + (p.red || 0), (p.yellow || 0) + " yellow · " + (p.red || 0) + " red"); });
      } else if (cat === "gk") {
        out = Object.keys(D.gkTeam).filter(function (t) { return !div || D.divOf[t] === div; }).map(function (t) { var p = D.gkTeam[t]; return P(p, D.cs[t] || 0, "Team clean sheets"); })
          .filter(function (x) { return x.value > 0; }).sort(function (a, b) { return b.value - a.value; });
      }
      return rank(out);
    }
    if (tab === "teams") {
      var ts = D.table.filter(function (t) { return !div || (t.division || t.division_name) === div; }).map(function (t) {
        var n = t.name || t.team_name, f = String(t.form || "").toUpperCase().slice(-5);
        return { name: n, logo: t.logo || "", div: t.division || t.division_name || "", p: num(t.played || t.games_played), w: num(t.wins), d: num(t.draws), l: num(t.losses),
          gf: num(t.goalsFor != null ? t.goalsFor : t.goals_for), ga: num(t.goalsAgainst != null ? t.goalsAgainst : t.goals_against), pts: num(t.points), form: f,
          fp: f.split("").reduce(function (s, c) { return s + (c === "W" ? 3 : c === "D" ? 1 : 0); }, 0) };
      });
      ts.forEach(function (t) { t.gd = t.gf - t.ga; var c = (D.teamCards || {})[t.name] || {}; t.yc = num(c.yellow); t.rc = num(c.red); t.fair = t.yc + 3 * t.rc; });
      var key = { points: function (t) { return [t.pts, t.gd, t.gf]; }, gf: function (t) { return [t.gf, t.gd]; }, ga: function (t) { return [-t.ga, t.gd]; }, gd: function (t) { return [t.gd, t.gf]; }, wins: function (t) { return [t.w, t.pts]; }, form: function (t) { return [t.fp, t.gd]; }, fair: function (t) { return [-t.fair, -t.rc, t.pts]; } }[cat];
      ts.sort(function (a, b) { var x = key(a), y = key(b); for (var i = 0; i < x.length; i++) if (x[i] !== y[i]) return y[i] - x[i]; return 0; });
      out = ts.map(function (t) {
        var v = cat === "points" ? t.pts : cat === "gf" ? t.gf : cat === "ga" ? t.ga : cat === "gd" ? (t.gd > 0 ? "+" + t.gd : t.gd) : cat === "wins" ? t.w : cat === "fair" ? t.fair : t.fp;
        var sub = cat === "form" ? null : cat === "fair" ? t.yc + " yellow · " + t.rc + " red · " + t.p + " played" : t.p + " played · " + t.w + "W " + t.d + "D " + t.l + "L";
        return { kind: "team", name: t.name, logo: t.logo, div: t.div, value: v, sub: sub, form: cat === "form" ? t.form : "", search: t.name + " " + t.div };
      });
      return rank(out, function (x) { return String(x.value); });
    }
    // records
    var gs = D.games.filter(function (g) { return !div || D.divOf[g.h] === div || D.divOf[g.a] === div; });
    if (cat === "bigwin") out = gs.filter(function (g) { return g.hs !== g.as; }).sort(function (a, b) { return Math.abs(b.hs - b.as) - Math.abs(a.hs - a.as) || (b.hs + b.as) - (a.hs + a.as); }).map(G);
    else if (cat === "high") out = gs.filter(function (g) { return g.hs + g.as > 0; }).sort(function (a, b) { return (b.hs + b.as) - (a.hs + a.as); }).map(function (g) { var x = G(g); x.tag = (g.hs + g.as) + " goals"; return x; });
    else {
      var k = cat === "unbeaten" ? "unb" : "win";
      out = Object.keys(D.runs).filter(function (t) { return (!div || D.divOf[t] === div) && D.runs[t][k] > 0; }).sort(function (a, b) { return D.runs[b][k] - D.runs[a][k]; })
        .map(function (t) { return { kind: "team", name: t, logo: D.teamLogo[t] || "", div: D.divOf[t] || "", value: D.runs[t][k], sub: (cat === "unbeaten" ? "Games without defeat" : "Wins in a row") + (D.divOf[t] ? " · " + D.divOf[t] : ""), search: t }; });
      return rank(out, function (x) { return String(x.value); });
    }
    return out.map(function (x, i) { x.pos = i + 1; return x; });
  }
  function P(p, value, extra) { return { kind: "player", p: p, name: p.name, value: value, sub: [p.pos, extra].filter(Boolean).join(" · "), team: p.team, search: p.name + " " + p.team + " " + p.pos }; }
  function G(g) { return { kind: "game", g: g, search: g.h + " " + g.a + " " + g.comp, tag: "+" + Math.abs(g.hs - g.as) }; }
  // shared positions for ties (1, 2, 2, 4)
  function rank(list, keyFn) {
    keyFn = keyFn || function (x) { return String(x.value); };
    var prev = null, pos = 0;
    list.forEach(function (x, i) { var k = keyFn(x); if (k !== prev) { pos = i + 1; prev = k; } x.pos = pos; x.tie = false; });
    list.forEach(function (x, i) { if ((list[i - 1] && list[i - 1].pos === x.pos) || (list[i + 1] && list[i + 1].pos === x.pos)) x.tie = true; });
    return list;
  }

  function row(x, i, cat) {
    var medal = x.pos <= 3 ? " m" + x.pos : "";
    var posEl = el("span", { class: "wst-pos" + medal, text: (x.tie ? "=" : "") + x.pos });
    if (x.kind === "game") {
      var g = x.g;
      return el("li", { class: "wst-row game" + medal }, [posEl,
        el("div", { class: "wst-game" }, [
          el("span", { class: "side h" }, [teamLink(g.h, "wst-tn"), tAvatar(g.h, g.hl, 24)]),
          el("span", { class: "wst-score", text: g.hs + " – " + g.as }),
          el("span", { class: "side a" }, [tAvatar(g.a, g.al, 24), teamLink(g.a, "wst-tn")]),
          el("small", { text: [fmtDate(g.date), g.comp].filter(Boolean).join(" · ") })]),
        el("span", { class: "wst-tag", text: x.tag })]);
    }
    var av = x.kind === "player" ? pAvatar(x.p, 40) : tAvatar(x.name, x.logo, 40);
    var who = el("div", { class: "wst-who" }, [
      x.kind === "player" ? playerLink(x.p) : teamLink(x.name),
      x.kind === "player" ? el("small", {}, [x.team ? tAvatar(x.team, "", 16) : null, el("span", { text: [x.team, x.sub].filter(Boolean).join(" · ") })]) : (x.sub ? el("small", { text: x.sub }) : null),
      x.form ? el("span", { class: "wst-form" }, x.form.split("").map(function (c) { return el("i", { class: c === "W" ? "w" : c === "D" ? "d" : "l", text: c }); })) : null
    ]);
    return el("li", { class: "wst-row" + medal }, [posEl, av, who, el("span", { class: "wst-val" }, [el("b", { text: String(x.value) }), cat[2] ? el("small", { text: cat[2] }) : null])]);
  }

  function summary(st, D) {
    var mp = num(st.matchesPlayed) || D.games.length, goals = num(st.totalGoals) || D.games.reduce(function (s, g) { return s + g.hs + g.as; }, 0);
    var tiles = [
      ["ball", goals, "Goals"], ["match", mp, "Matches played"], ["avg", mp ? (goals / mp).toFixed(2) : "0", "Goals per match"],
      ["glove", num(st.cleanSheets) || Object.keys(D.cs).reduce(function (s, t) { return s + D.cs[t]; }, 0), "Clean sheets"]
    ];
    if (num(st.yellowCards) || num(st.redCards)) tiles.push(["card y", num(st.yellowCards), "Yellow cards"], ["card r", num(st.redCards), "Red cards"]);
    else tiles.push(["boot", D.players.filter(function (p) { return p.goals > 0; }).length, "Different scorers"], ["star", D.games.filter(function (g) { return g.hs + g.as >= 4; }).length, "Games with 4+ goals"]);
    return el("section", { class: "wst-sum", "aria-label": "Season summary" }, tiles.map(function (t) {
      var k = t[0].split(" ");
      return el("div", { class: "wst-tile " + (k[1] || "") }, [el("span", { class: "ic", html: ICON[k[0]] }), el("b", { text: Number(t[1]).toLocaleString() === "NaN" ? String(t[1]) : (typeof t[1] === "string" ? t[1] : Number(t[1]).toLocaleString()) }), el("small", { text: t[2] })]);
    }));
  }
  function leaders(L) {
    var cards = [];
    function pc(label, icon, p, line) {
      if (!p || !p.name) return;
      cards.push(el("div", { class: "wst-lead" }, [el("span", { class: "k" }, [el("span", { class: "ic", html: ICON[icon] }), label]),
        el("div", { class: "b" }, [pAvatar(p, 48), el("div", {}, [playerLink(p), el("small", {}, [tAvatar(p.team, p.teamLogo, 16), el("span", { text: p.team || "" })])])]),
        el("span", { class: "v", text: line })]));
    }
    pc("Golden Boot", "boot", L.topScorer, L.topScorer && L.topScorer.goals + " goals");
    pc("Top playmaker", "assist", L.topAssist, L.topAssist && L.topAssist.assists + " assists");
    pc(L.mvpTitle || "MVP", "star", L.mvp, L.mvp && (L.mvp.goals + " goals · " + L.mvp.assists + " assists"));
    var c = L.cleanSheets;
    if (c && c.team) cards.push(el("div", { class: "wst-lead" }, [el("span", { class: "k" }, [el("span", { class: "ic", html: ICON.glove }), "Golden Glove"]),
      el("div", { class: "b" }, [tAvatar(c.team, c.logo, 48), el("div", {}, [teamLink(c.team), el("small", { text: "Best defence" })])]), el("span", { class: "v", text: c.count + " clean sheets" })]));
    if (!cards.length) return null;
    return el("section", { class: "wst-leads", "aria-label": "Season leaders" }, cards);
  }

  var styled = false;
  function css() {
    if (styled) return; styled = true;
    var s = document.createElement("style"); s.setAttribute("data-wcnl", "stats");
    s.textContent = [
      ".wst-root{--n:#0a1f44;--g:#c9a227;display:grid;gap:18px;min-width:0}",
      ".wst-load{display:flex;gap:10px;align-items:center;justify-content:center;padding:40px;color:#64748b}.wst-load .sp{width:18px;height:18px;border:2px solid #e2e8f0;border-top-color:var(--g,#c9a227);border-radius:50%;animation:wstSpin .8s linear infinite}@keyframes wstSpin{to{transform:rotate(360deg)}}",
      ".wst-sum{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px}",
      ".wst-tile{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:12px 14px;display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto;column-gap:10px;align-items:center;min-width:0}",
      ".wst-tile .ic{grid-row:1/span 2;width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:rgba(10,31,68,.08);color:var(--n)}.wst-tile .ic svg{width:18px;height:18px}",
      ".wst-tile b{font-size:22px;line-height:1.1;font-weight:800;color:#0f172a;font-variant-numeric:tabular-nums}.wst-tile small{font-size:12px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".wst-tile.y .ic{background:#fef3c7;color:#b45309}.wst-tile.r .ic{background:#fee2e2;color:#b91c1c}",
      ".wst-leads{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}",
      ".wst-lead{position:relative;overflow:hidden;background:radial-gradient(120% 140% at 0% 0%,#163a78 0,#0a1f44 55%,#06142e 100%);color:#fff;border:1px solid rgba(201,162,39,.55);border-radius:16px;padding:14px;display:grid;gap:10px;min-width:0}",
      ".wst-lead .k{display:flex;gap:6px;align-items:center;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#e6c65a}.wst-lead .k .ic svg{width:14px;height:14px;display:block}",
      ".wst-lead .b{display:flex;gap:10px;align-items:center;min-width:0}.wst-lead .b>div{min-width:0;display:grid}",
      ".wst-lead .wst-name{color:#fff;font-weight:700;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wst-lead small{display:flex;gap:6px;align-items:center;color:#cbd5e1;font-size:12px;min-width:0}.wst-lead small span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".wst-lead .v{font-size:13px;font-weight:700;color:#0a1f44;background:#c9a227;border-radius:999px;padding:3px 10px;justify-self:start}",
      ".wst-bar{position:sticky;top:var(--wst-top,80px);z-index:20;background:var(--wst-bg,#fff);padding:10px 0 8px;display:grid;gap:8px;border-bottom:1px solid #e2e8f0}",
      ".wst-tabs{display:inline-grid;grid-auto-flow:column;grid-auto-columns:1fr;background:#f1f5f9;border-radius:12px;padding:4px;justify-self:start;min-width:min(420px,100%)}",
      ".wst-tab{border:0;background:transparent;border-radius:9px;padding:8px 16px;font-weight:700;font-size:14px;color:#475569;cursor:pointer}.wst-tab.on{background:#0a1f44;color:#fff;box-shadow:0 4px 12px rgba(10,31,68,.25)}",
      ".wst-chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}.wst-chips::-webkit-scrollbar{display:none}",
      ".wst-chip{flex:none;border:1px solid #e2e8f0;background:#fff;color:#334155;border-radius:999px;padding:6px 13px;font-size:13px;font-weight:600;cursor:pointer}.wst-chip.on{background:rgba(201,162,39,.16);border-color:#c9a227;color:#0a1f44}",
      ".wst-tools{display:flex;gap:8px;flex-wrap:wrap}",
      ".wst-sel,.wst-q{border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;font:inherit;font-size:14px;background:#fff;color:#0f172a;min-width:0}.wst-sel{flex:0 1 200px}.wst-q{flex:1 1 220px}",
      ".wst-panel{background:#fff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden}",
      ".wst-ph{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap;padding:14px 16px;border-bottom:1px solid #f1f5f9;background:linear-gradient(90deg,rgba(201,162,39,.10),transparent 60%)}",
      ".wst-ph h2{margin:0;font-size:20px;font-weight:800;color:#0a1f44}.wst-ph span{font-size:12px;color:#64748b}",
      ".wst-list{list-style:none;margin:0;padding:0}",
      ".wst-row{display:grid;grid-template-columns:34px 40px minmax(0,1fr) auto;gap:12px;align-items:center;padding:10px 16px;border-bottom:1px solid #f1f5f9}.wst-row:last-child{border-bottom:0}",
      ".wst-row:hover{background:#f8fafc}",
      ".wst-row.m1{background:linear-gradient(90deg,rgba(201,162,39,.14),transparent 70%)}",
      ".wst-pos{font-weight:800;font-size:15px;color:#94a3b8;text-align:center;font-variant-numeric:tabular-nums}",
      ".wst-pos.m1,.wst-pos.m2,.wst-pos.m3{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-size:13px;color:#fff;justify-self:center}",
      ".wst-pos.m1{background:linear-gradient(135deg,#f4e3a1,#c9a227);color:#0a1f44}.wst-pos.m2{background:linear-gradient(135deg,#e5e7eb,#9ca3af)}.wst-pos.m3{background:linear-gradient(135deg,#f3c9a0,#b87333)}",
      ".wst-who{min-width:0;display:grid;gap:2px}",
      ".wst-name{font-weight:700;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}a.wst-name:hover,a.wst-tn:hover{color:#9a7b12}",
      ".wst-who small{display:flex;gap:6px;align-items:center;font-size:12px;color:#64748b;min-width:0}.wst-who small span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".wst-val{text-align:right;display:grid;line-height:1.1}.wst-val b{font-size:22px;font-weight:800;color:#0a1f44;font-variant-numeric:tabular-nums}.wst-val small{font-size:11px;color:#64748b}",
      ".wst-row.m1 .wst-val b{color:#9a7b12}",
      ".wst-form{display:flex;gap:3px;margin-top:3px}.wst-form i{font-style:normal;width:18px;height:18px;border-radius:5px;display:grid;place-items:center;font-size:10px;font-weight:800;color:#fff}.wst-form .w{background:#16a34a}.wst-form .d{background:#94a3b8}.wst-form .l{background:#dc2626}",
      ".wst-row.game{grid-template-columns:34px minmax(0,1fr) auto}",
      ".wst-game{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:4px 10px;align-items:center;min-width:0}",
      ".wst-game .side{display:flex;gap:6px;align-items:center;min-width:0}.wst-game .side.h{justify-content:flex-end;text-align:right}",
      ".wst-tn{font-weight:700;font-size:14px;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".wst-score{font-weight:800;font-size:14px;background:#0a1f44;color:#fff;border-radius:999px;padding:3px 10px;white-space:nowrap;font-variant-numeric:tabular-nums}",
      ".wst-game small{grid-column:1/-1;text-align:center;font-size:11px;color:#64748b}",
      ".wst-tag{font-size:12px;font-weight:800;color:#9a7b12;background:rgba(201,162,39,.14);border-radius:999px;padding:3px 9px;white-space:nowrap}",
      ".wst-more{display:flex;gap:8px;justify-content:center;padding:14px;border-top:1px solid #f1f5f9}",
      ".wst-btn{border:0;background:#0a1f44;color:#fff;border-radius:999px;padding:8px 16px;font-weight:700;font-size:13px;cursor:pointer}.wst-btn.ghost{background:transparent;color:#0a1f44;border:1px solid #cbd5e1}",
      ".wst-empty{padding:30px;text-align:center;color:#64748b}",
      "@media (max-width:1024px){.wst-sum{grid-template-columns:repeat(3,minmax(0,1fr))}.wst-leads{grid-template-columns:repeat(2,minmax(0,1fr))}}",
      "@media (max-width:640px){.wst-root{gap:12px}.wst-sum{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.wst-tile{padding:8px;grid-template-columns:minmax(0,1fr);text-align:center;justify-items:center;row-gap:2px}.wst-tile .ic{grid-row:auto;width:26px;height:26px}.wst-tile .ic svg{width:14px;height:14px}.wst-tile b{font-size:17px}.wst-tile small{font-size:10px;white-space:normal;line-height:1.2}",
      "  .wst-leads{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.wst-lead{padding:9px;gap:6px;border-radius:12px}.wst-lead .k{font-size:9px;letter-spacing:.1em}.wst-lead .k .ic svg{width:11px;height:11px}.wst-lead .b{gap:7px}.wst-lead .b>span:first-child,.wst-lead .b>a:first-child{width:32px!important;height:32px!important;font-size:11px!important}.wst-lead .wst-name{font-size:13px}.wst-lead small{font-size:10px}.wst-lead small>a,.wst-lead small>span:first-child:not(:last-child){display:none}.wst-lead .v{font-size:11px;padding:2px 8px}",
      "  .wst-bar{top:var(--wst-top-sm,64px)}.wst-tabs{min-width:100%}.wst-tab{padding:7px 8px;font-size:13px}.wst-chip{padding:5px 11px;font-size:12px}.wst-sel{flex:1 1 40%}.wst-q{flex:1 1 55%}",
      "  .wst-panel{border-radius:12px;margin:0 -4px}.wst-ph{padding:10px 12px}.wst-ph h2{font-size:17px}",
      "  .wst-row{grid-template-columns:26px 32px minmax(0,1fr) auto;gap:8px;padding:8px 10px}.wst-row .wcnl-pa,.wst-row>span:nth-child(2),.wst-row>a:nth-child(2){width:32px!important;height:32px!important}.wst-pos{font-size:13px}.wst-pos.m1,.wst-pos.m2,.wst-pos.m3{width:24px;height:24px;font-size:12px}",
      "  .wst-name{font-size:14px}.wst-val b{font-size:18px}.wst-val small{font-size:10px}.wst-row.game{grid-template-columns:26px minmax(0,1fr) auto}.wst-tn{font-size:12px}.wst-score{font-size:12px;padding:2px 8px}.wst-tag{font-size:11px;padding:2px 7px}.wst-game .side .wcnl-ta,.wst-game .side>a:not(.wst-tn){display:none}}",
      "html.dark .wst-tile,html.dark .wst-panel,html.dark .wst-chip,html.dark .wst-sel,html.dark .wst-q{background:#0f172a;border-color:#1e293b;color:#e2e8f0}",
      "html.dark .wst-tile b,html.dark .wst-name,html.dark .wst-tn{color:#f1f5f9}html.dark .wst-tile .ic{background:rgba(201,162,39,.14);color:#e6c65a}",
      "html.dark .wst-bar{border-color:#1e293b}html.dark .wst-tabs{background:#1e293b}html.dark .wst-tab{color:#cbd5e1}html.dark .wst-tab.on{background:#c9a227;color:#0a1f44}",
      "html.dark .wst-chip.on{background:rgba(201,162,39,.2);color:#f4e3a1;border-color:#c9a227}html.dark .wst-ph{border-color:#1e293b}html.dark .wst-ph h2{color:#f4e3a1}",
      "html.dark .wst-row{border-color:#1e293b}html.dark .wst-row:hover{background:#111c33}html.dark .wst-val b{color:#f1f5f9}html.dark .wst-row.m1 .wst-val b{color:#e6c65a}",
      "html.dark .wst-more{border-color:#1e293b}html.dark .wst-btn.ghost{color:#e2e8f0;border-color:#334155}html.dark .wst-score{background:#c9a227;color:#0a1f44}"
    ].join("\n");
    document.head.appendChild(s);
  }
})();
