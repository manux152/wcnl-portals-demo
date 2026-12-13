/*!
 * WCNL fixture extras (added 2026-12-13), shown under every card on the Fixtures page:
 *  - Win / draw / loss prediction in % (home win green, draw grey, away win red), from season
 *    goals, recent form and home advantage (Poisson model). No external service.
 *  - Countdown from N minutes before kick-off (default 30), then a live match clock using the
 *    half length / number of halves / break set in Admin -> Site & Assistant -> Match clock.
 *  - "See more": season stats for both teams, goals and scorers, bookings, head-to-head,
 *    attendance and pitch, from api/match_details.php.
 */
(function () {
  var W = (window.WCNL = window.WCNL || {});
  var DEF = { half_minutes: 45, halves: 2, break_minutes: 15, countdown_minutes: 30, show_predictions: true, utc_offset: 3 };
  function conf() { var m = (W.extras && W.extras.match) || {}; var o = {}; for (var k in DEF) o[k] = m[k] != null ? m[k] : DEF[k]; return o; }

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "style") n.setAttribute("style", v);
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c); });
    return n;
  }
  function norm(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
  function tn(x) { return x && typeof x === "object" ? x.name : x; }
  function api(path) {
    var bases = ["/api", "/public-portal/api"], i = 0;
    function next() {
      if (i >= bases.length) return Promise.reject(new Error("API unavailable"));
      return fetch(bases[i++] + path, { headers: { Accept: "application/json" } }).then(function (r) {
        if (r.status === 404 && i < bases.length) return next();
        return r.json().then(function (j) { if (!r.ok || j.success === false) throw new Error(j.message || "HTTP " + r.status); return j.data; });
      });
    }
    return next();
  }
  var cache = {};
  function once(k, fn) { return cache[k] || (cache[k] = fn().catch(function (e) { delete cache[k]; throw e; })); }
  function tableFromResults(res) {
    var t = {};
    (res || []).forEach(function (f) {
      if (f.homeScore == null || f.awayScore == null) return;
      [[f.homeTeam, f.homeScore, f.awayScore], [f.awayTeam, f.awayScore, f.homeScore]].forEach(function (x) {
        var n = tn(x[0]); if (!n) return;
        var r = t[n] || (t[n] = { id: x[0] && x[0].id, name: n, played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, points: 0 });
        r.played++; r.goalsFor += +x[1]; r.goalsAgainst += +x[2];
        if (x[1] > x[2]) { r.wins++; r.points += 3; } else if (x[1] == x[2]) { r.draws++; r.points++; } else r.losses++;
      });
    });
    return Object.keys(t).map(function (k) { var r = t[k]; r.goalDifference = r.goalsFor - r.goalsAgainst; return r; });
  }
  function standings() {
    return once("st", function () {
      if (W.load) return W.load.standings();
      if ((window.WNCL_CONFIG || {}).FIXTURES_TABLE_FROM_RESULTS) return results().then(tableFromResults);
      return api("/standings.php").then(function (d) { return Array.isArray(d) && d.length ? d : results().then(tableFromResults); }, function () { return results().then(tableFromResults); });
    });
  }
  function results() { return once("rs", function () { return W.load ? W.load.results() : api("/fixtures.php?action=list&type=results&limit=200").then(function (d) { return (Array.isArray(d) ? d : []).map(normFixture); }); }); }

  // ---------------------------------------------------------------- prediction
  function poisson(l, k) { var p = Math.exp(-l); for (var i = 1; i <= k; i++) p *= l / i; return p; }
  function predict(f, table, res) {
    var rows = table.filter(function (r) { return (r.played || 0) > 0; });
    var gp = rows.reduce(function (s, r) { return s + (r.played || 0); }, 0);
    var gfAll = rows.reduce(function (s, r) { return s + (r.goalsFor != null ? r.goalsFor : r.goals_for || 0); }, 0);
    var G = gp ? Math.max(0.6, gfAll / gp) : 1.35;
    function row(t) { var n = norm(tn(t)); return table.filter(function (r) { return (t && t.id != null && r.id === t.id) || norm(r.name) === n; })[0]; }
    function form(t) {
      var n = norm(tn(t)), pts = 0, c = 0;
      res.filter(function (x) { return norm(tn(x.homeTeam)) === n || norm(tn(x.awayTeam)) === n; })
        .sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 5)
        .forEach(function (x) { var h = norm(tn(x.homeTeam)) === n, us = h ? x.homeScore : x.awayScore, th = h ? x.awayScore : x.homeScore; pts += us > th ? 3 : us === th ? 1 : 0; c++; });
      return c ? pts / c : null;
    }
    function strength(t) {
      var r = row(t), p = r ? r.played || 0 : 0, K = 3;
      var gf = r ? (r.goalsFor != null ? r.goalsFor : r.goals_for || 0) : 0, ga = r ? (r.goalsAgainst != null ? r.goalsAgainst : r.goals_against || 0) : 0;
      var att = p ? ((gf / p) / G * p + K) / (p + K) : 1, def = p ? ((ga / p) / G * p + K) / (p + K) : 1;
      var ppg = r && p ? (r.points || 0) / p : null, fm = form(t);
      var mood = 1; if (fm != null) mood *= 1 + 0.08 * (fm - 1.4) / 1.6; if (ppg != null) mood *= 1 + 0.06 * (ppg - 1.4) / 1.6;
      return { att: att * mood, def: def / mood, known: p > 0 };
    }
    var h = strength(f.homeTeam), a = strength(f.awayTeam);
    var lh = Math.max(0.15, G * h.att * a.def * 1.12), la = Math.max(0.15, G * a.att * h.def * 0.9);
    var pH = 0, pD = 0, pA = 0;
    for (var i = 0; i <= 10; i++) for (var j = 0; j <= 10; j++) { var p = poisson(lh, i) * poisson(la, j); if (i > j) pH += p; else if (i === j) pD += p; else pA += p; }
    var s = pH + pD + pA; pH /= s; pD /= s; pA /= s;
    var H = Math.round(pH * 100), D = Math.round(pD * 100), A = 100 - H - D;
    return { home: H, draw: D, away: A, xgH: lh, xgA: la, informed: h.known || a.known };
  }

  // ---------------------------------------------------------------- clock
  function kickoff(f, c) {
    if (!f.date) return null;
    var t = (f.time && /^\d{1,2}:\d{2}/.test(f.time)) ? f.time.slice(0, 5) : null;
    if (!t) return null;
    var p = f.date.split("-").map(Number), hm = t.split(":").map(Number);
    var off = Number(c.utc_offset); if (!isFinite(off)) off = 3;
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2], hm[0], hm[1]) - off * 3600000);
    return isNaN(d.getTime()) ? null : d;
  }
  function mmss(ms) { ms = Math.max(0, Math.floor(ms / 1000)); var h = Math.floor(ms / 3600), m = Math.floor((ms % 3600) / 60), s = ms % 60; return (h ? h + ":" + ("0" + m).slice(-2) : m) + ":" + ("0" + s).slice(-2); }
  var PERIOD = ["1st half", "2nd half", "3rd period", "4th period"];
  function clockState(f, c, now) {
    var done = f.homeScore != null && f.awayScore != null && /^(completed|finished|played|ft|full_time)$/i.test(f.status || "");
    if (done) return { kind: "ft", text: "Full time", sub: "Final score " + f.homeScore + " – " + f.awayScore };
    var ko = kickoff(f, c); if (!ko) return null;
    var half = c.half_minutes * 60000, brk = c.break_minutes * 60000, n = c.halves, t = now - ko;
    if (t < 0) return -t <= c.countdown_minutes * 60000 ? { kind: "countdown", text: "Kick-off in " + mmss(-t) } : null;
    for (var i = 0; i < n; i++) {
      var st = i * (half + brk);
      if (t < st + half) {
        var el_ = t - st, minute = Math.floor((i * half + el_) / 60000) + 1;
        return { kind: "live", text: (n === 2 ? PERIOD[i] : "Period " + (i + 1)), minute: minute + "'", sub: mmss(el_) + " / " + c.half_minutes + ":00" };
      }
      if (i < n - 1 && t < st + half + brk) return { kind: "break", text: (n === 2 ? "Half-time" : "Break"), sub: PERIOD[i + 1] && n === 2 ? "2nd half in " + mmss(st + half + brk - t) : "Next period in " + mmss(st + half + brk - t) };
    }
    var end = n * half + (n - 1) * brk;
    if (t < end + 6 * 3600000) return { kind: "ft", text: "Full time", sub: "Result to be confirmed" };
    return null;
  }

  // ---------------------------------------------------------------- see more
  function pl(name, id) {
    if (!id || !W.playerUrl) return el("span", { text: name });
    return el("a", { href: W.playerUrl(id, name), class: "wf-link", text: name, onclick: function (e) { if (W.navigate && !e.metaKey && !e.ctrlKey && !(window.WNCL_CONFIG || {}).MAIN_SITE_BASE) { e.preventDefault(); W.navigate("/player/" + id); } } });
  }
  function formChips(arr) { return el("span", { class: "wf-form" }, (arr || []).map(function (r) { return el("i", { class: "wf-" + r, text: r }); })); }
  function details(box, f) {
    box.innerHTML = ""; box.appendChild(el("p", { class: "wf-muted", text: "Loading match details…" }));
    api("/match_details.php?id=" + encodeURIComponent(f.id)).then(function (d) {
      box.innerHTML = "";
      var H = tn(f.homeTeam), A = tn(f.awayTeam);
      // goals
      var goals = d.goals || [], cards = d.cards || [];
      var gSec = el("section", { class: "wf-sec" }, [el("h4", { text: "Goals" })]);
      if (goals.length) {
        gSec.appendChild(el("div", { class: "wf-two" }, ["home", "away"].map(function (side) {
          var list = goals.filter(function (g) { return g.side === side; });
          return el("div", { class: "wf-col wf-" + side }, [el("strong", { text: side === "home" ? H : A })].concat(
            list.length ? list.map(function (g) { return el("div", { class: "wf-ev" }, [el("span", { class: "wf-min", text: g.minute + "'" }), "⚽ ", pl(g.player, g.playerId), g.type && /pen/i.test(g.type) ? " (pen)" : g.type && /own/i.test(g.type) ? " (og)" : "",
              g.assist ? el("span", { class: "wf-ast" }, [" · assist ", pl(g.assist, g.assistId)]) : null]); })
              : [el("div", { class: "wf-muted", text: "—" })]));
        })));
      } else gSec.appendChild(el("p", { class: "wf-muted", text: f.homeScore != null ? "No goal details were recorded for this match." : "Goals and scorers appear here once the match report is in." }));
      box.appendChild(gSec);
      // bookings
      if (cards.length) {
        box.appendChild(el("section", { class: "wf-sec" }, [el("h4", { text: "Bookings" }), el("div", { class: "wf-two" }, ["home", "away"].map(function (side) {
          var list = cards.filter(function (c) { return c.side === side; });
          return el("div", { class: "wf-col" }, [el("strong", { text: side === "home" ? H : A })].concat(list.length ? list.map(function (c) {
            return el("div", { class: "wf-ev" }, [el("span", { class: "wf-min", text: c.minute + "'" }), el("i", { class: "wf-card wf-card-" + c.card, title: c.card + " card" }), " ", pl(c.player, c.playerId)]);
          }) : [el("div", { class: "wf-muted", text: "None" })]));
        }))]));
      }
      // stats
      var hs = d.homeStats || {}, as = d.awayStats || {};
      function avg(g, p) { return p ? (g / p).toFixed(1) : "0.0"; }
      var rows = [["Played", hs.played, as.played], ["Won / Drawn / Lost", (hs.wins || 0) + " / " + (hs.draws || 0) + " / " + (hs.losses || 0), (as.wins || 0) + " / " + (as.draws || 0) + " / " + (as.losses || 0)],
        ["Points", hs.points, as.points], ["Goals scored", hs.goalsFor, as.goalsFor], ["Goals conceded", hs.goalsAgainst, as.goalsAgainst],
        ["Goals per game", avg(hs.goalsFor || 0, hs.played), avg(as.goalsFor || 0, as.played)], ["Clean sheets", hs.cleanSheets, as.cleanSheets]];
      box.appendChild(el("section", { class: "wf-sec" }, [el("h4", { text: "Season stats" }), el("table", { class: "wf-tbl" }, [
        el("thead", null, [el("tr", null, [el("th", { text: H }), el("th", { text: "" }), el("th", { text: A })])]),
        el("tbody", null, rows.map(function (r) { return el("tr", null, [el("td", { text: String(r[1] != null ? r[1] : 0) }), el("td", { class: "wf-lbl", text: r[0] }), el("td", { text: String(r[2] != null ? r[2] : 0) })]); }).concat([
          el("tr", null, [el("td", null, [formChips(hs.form)]), el("td", { class: "wf-lbl", text: "Last 5 (latest first)" }), el("td", null, [formChips(as.form)])])
        ]))
      ])]));
      // h2h
      if ((d.headToHead || []).length) {
        box.appendChild(el("section", { class: "wf-sec" }, [el("h4", { text: "Previous meetings" }), el("ul", { class: "wf-ul" }, d.headToHead.map(function (m) {
          return el("li", null, [m.homeTeam + " " + m.homeScore + "–" + m.awayScore + " " + m.awayTeam, el("small", { class: "wf-muted", text: "  " + m.date })]);
        }))]));
      }
      if (d.report && (d.report.attendance || d.report.pitch)) {
        box.appendChild(el("p", { class: "wf-muted wf-rep", text: [d.report.attendance ? "Attendance: " + d.report.attendance.toLocaleString() : "", d.report.pitch ? "Pitch: " + d.report.pitch : ""].filter(Boolean).join(" · ") }));
      }
    }).catch(function () { box.innerHTML = ""; box.appendChild(el("p", { class: "wf-muted", text: "Match details aren't available right now." })); });
  }

  // ---------------------------------------------------------------- render
  function render(root, f, variant) {
    root.innerHTML = "";
    var c = conf();
    var predGate = null;   // hides the prediction when Admin → Page Visibility turns it off for this match status
    var clock = el("div", { class: "wf-clock", hidden: "" });
    root.appendChild(clock);
    function tick() {
      if (predGate) predGate();
      var s = clockState(f, c, new Date());
      if (!s) { clock.hidden = true; return; }
      clock.hidden = false; clock.className = "wf-clock wf-" + s.kind; clock.innerHTML = "";
      if (s.kind === "live") clock.appendChild(el("span", { class: "wf-dot" }));
      clock.appendChild(el("strong", { text: s.kind === "live" ? "LIVE · " + s.text + " " + s.minute : s.text }));
      if (s.sub) clock.appendChild(el("span", { class: "wf-sub", text: s.sub }));
    }
    tick();
    var timer = setInterval(tick, 1000);

    var done = f.homeScore != null && f.awayScore != null;
    if (c.show_predictions !== false) {
      var pred = el("div", { class: "wf-pred" }, [el("p", { class: "wf-muted", text: "Calculating prediction…" })]);
      root.appendChild(pred);
      predGate = function () { var pv = (W.extras && W.extras.visibility && W.extras.visibility.predictions) || {}; pred.hidden = pv[W.matchStatus(f)] === false; };
      predGate();
      Promise.all([done ? Promise.resolve([]) : standings().catch(function () { return []; }), results().catch(function () { return []; })]).then(function (r) {
        var p, res = r[1] || [];
        if (done) {
          // pre-match prediction: only results played before this match
          var prior = res.filter(function (x) { return x.id !== f.id && x.date && f.date && x.date < f.date; });
          p = predict(f, tableFromResults(prior), prior);
        } else p = predict(f, (W.rankStandings ? W.rankStandings(r[0]) : r[0]) || [], res);
        var H = tn(f.homeTeam), A = tn(f.awayTeam);
        pred.innerHTML = "";
        var sub = p.informed ? "Based on season goals, form and home advantage" : "Early-season estimate (home advantage only)";
        if (done) {
          var fav = p.home >= p.draw && p.home >= p.away ? "h" : p.away >= p.draw ? "a" : "d";
          var act = f.homeScore > f.awayScore ? "h" : f.homeScore < f.awayScore ? "a" : "d";
          sub = "Before kick-off · " + (fav === act ? "the favourite outcome happened" : "an upset against the prediction");
        }
        pred.appendChild(el("div", { class: "wf-pred-head" }, [el("span", { text: done ? "Pre-match prediction" : "Prediction" }), el("small", { class: "wf-muted", text: sub })]));
        // On a team portal the bar is from that team's point of view: its win in green, its loss in red.
        var flip = false;
        if ((window.WNCL_CONFIG || {}).PORTAL === "team") {
          var slugOf = function (n) { return String(n || "").toLowerCase().trim().replace(/\s+/g, "-").replace(/[^\w-]+/g, "").replace(/-+/g, "-"); };
          var seg = location.pathname.slice(((window.__WCNL_BASENAME || "").replace(/\/$/, "")).length).split("/").filter(Boolean)[0] || "";
          flip = !!seg && slugOf(A) === seg && slugOf(H) !== seg;
        }
        var g = flip ? { pct: p.away, name: A } : { pct: p.home, name: H }, r = flip ? { pct: p.home, name: H } : { pct: p.away, name: A };
        pred.appendChild(el("div", { class: "wf-bar", role: "img", "aria-label": g.name + " win " + g.pct + "%, draw " + p.draw + "%, " + r.name + " win " + r.pct + "%" }, [
          el("span", { class: "wf-w", style: "width:" + g.pct + "%" }), el("span", { class: "wf-d", style: "width:" + p.draw + "%" }), el("span", { class: "wf-l", style: "width:" + r.pct + "%" })]));
        pred.appendChild(el("div", { class: "wf-legend" }, [
          el("span", { class: "wf-tw" }, [el("b", { text: g.pct + "%" }), " " + g.name + " win"]),
          el("span", { class: "wf-td" }, [el("b", { text: p.draw + "%" }), " Draw"]),
          el("span", { class: "wf-tl" }, [el("b", { text: r.pct + "%" }), " " + r.name + " win"])]));
      });
    }

    var more = el("div", { class: "wf-more", hidden: "" });
    var btn = el("button", { type: "button", class: "wf-btn", "aria-expanded": "false", text: "See more", onclick: function () {
      var open = more.hidden; more.hidden = !open; btn.setAttribute("aria-expanded", String(open)); btn.textContent = open ? "See less" : "See more";
      if (open && !more.dataset.loaded) { more.dataset.loaded = "1"; details(more, f); }
    } });
    root.appendChild(el("div", { class: "wf-actions" }, [btn, W.fanVoteButton ? W.fanVoteButton(f) : null]));
    root.appendChild(more);
    return function () { clearInterval(timer); };
  }

  var css = [
    ".wf-root{border-top:1px solid hsl(var(--border,214 32% 91%));padding:14px 20px;display:grid;gap:12px;font-size:14px;text-align:left}",
    ".wf-muted{color:#6b7280;margin:0;font-size:12px}",
    ".wf-clock{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;padding:8px 12px;border-radius:10px;font-variant-numeric:tabular-nums}",
    ".wf-countdown{background:#fff7e6;color:#92400e;border:1px solid #fcd34d}.wf-live{background:#fee2e2;color:#991b1b;border:1px solid #fca5a5}",
    ".wf-break{background:#eef2ff;color:#3730a3;border:1px solid #c7d2fe}.wf-ft{background:#f3f4f6;color:#374151;border:1px solid #e5e7eb}",
    ".wf-clock[hidden]{display:none}.wf-sub{font-size:13px;opacity:.85}.wf-dot{width:9px;height:9px;border-radius:50%;background:#dc2626;animation:wfp 1.2s infinite}@keyframes wfp{0%{box-shadow:0 0 0 0 rgba(220,38,38,.6)}70%{box-shadow:0 0 0 8px rgba(220,38,38,0)}100%{box-shadow:0 0 0 0 rgba(220,38,38,0)}}",
    ".wf-pred{display:grid;gap:6px}.wf-pred-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap}.wf-pred-head span{font-weight:600;font-size:13px;text-transform:uppercase;letter-spacing:.06em}",
    ".wf-bar{display:flex;height:12px;border-radius:999px;overflow:hidden;background:#e5e7eb}.wf-bar span{display:block;height:100%}",
    ".wf-w{background:#16a34a}.wf-d{background:#9ca3af}.wf-l{background:#dc2626}",
    ".wf-legend{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:13px}.wf-legend b{font-size:15px}",
    ".wf-ast{color:#6b7280;font-size:.92em}.wf-tw{color:#15803d}.wf-td{color:#6b7280}.wf-tl{color:#b91c1c}",
    ".wf-actions{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px}",
    ".wf-btn{padding:7px 18px;border-radius:999px;border:1px solid hsl(var(--border,214 32% 91%));background:transparent;color:inherit;font-weight:600;cursor:pointer}.wf-btn:hover{background:rgba(65,105,225,.08)}",
    ".wf-more{display:grid;gap:14px;padding-top:4px}.wf-more[hidden]{display:none}.wf-pred[hidden]{display:none!important}",
    ".wf-root{min-width:0;max-width:100%}.wf-more,.wf-pred{grid-template-columns:minmax(0,1fr);min-width:0}.wf-more>*,.wf-pred>*{min-width:0}.wf-ev{flex-wrap:wrap;overflow-wrap:break-word}.wf-tbl{table-layout:fixed}.wf-tbl th{overflow-wrap:break-word}.wf-tbl td.wf-lbl{width:38%}",
    "@media(max-width:480px){.wf-tbl th,.wf-tbl td{padding:4px 3px;font-size:12px}.wf-legend{font-size:12px}.wf-legend b{font-size:14px}}",
    ".wf-sec h4{margin:0 0 8px;font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#6b7280}",
    ".wf-two{display:grid;grid-template-columns:1fr 1fr;gap:12px}.wf-col{display:grid;gap:4px;align-content:start}.wf-col strong{font-size:13px}",
    ".wf-ev{display:flex;align-items:center;gap:4px}.wf-min{display:inline-block;min-width:34px;font-weight:700;color:#4169E1;font-variant-numeric:tabular-nums}",
    ".wf-card{display:inline-block;width:10px;height:14px;border-radius:2px}.wf-card-yellow{background:#facc15}.wf-card-red{background:#dc2626}",
    ".wf-link{color:inherit;text-decoration:none;text-underline-offset:2px}",
    ".wf-tbl{width:100%;border-collapse:collapse}.wf-tbl th{font-size:13px;padding:4px 6px}.wf-tbl th:first-child,.wf-tbl td:first-child{text-align:left}.wf-tbl th:last-child,.wf-tbl td:last-child{text-align:right}",
    ".wf-tbl td{padding:5px 6px;border-top:1px solid rgba(0,0,0,.06);font-variant-numeric:tabular-nums;font-weight:600}.wf-tbl td.wf-lbl{text-align:center;color:#6b7280;font-weight:400;font-size:12px}",
    ".wf-form{display:inline-flex;flex-wrap:wrap;gap:3px;max-width:100%}.wf-form i{font-style:normal;width:18px;height:18px;border-radius:4px;display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#fff}",
    ".wf-W{background:#16a34a}.wf-D{background:#9ca3af}.wf-L{background:#dc2626}",
    ".wf-ul{margin:0;padding-left:18px}.wf-rep{text-align:center}",
    "@media (max-width:520px){.wf-two{grid-template-columns:1fr}}"
  ].join("");
  var styled = false, Comp = null;

  /** Accept both camelCase fixtures (main site) and snake_case rows (team portal). */
  function normFixture(x) {
    if (x.fixture_date == null && x.home_team_name == null) return x;
    var num = function (v) { return v == null || v === "" ? null : +v; };
    var dt = String((x.date && /^\d{4}-/.test(x.date) ? x.date : x.fixture_date) || ""), m = dt.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/);
    return { id: x.id, date: m ? m[1] : dt, time: (x.fixture_time || x.time || (m ? m[2] : "")).slice(0, 5),
      homeTeam: x.homeTeam || { id: x.home_team_id, name: x.home_team_name }, awayTeam: x.awayTeam || { id: x.away_team_id, name: x.away_team_name },
      homeScore: num(x.home_score != null ? x.home_score : x.homeScore), awayScore: num(x.away_score != null ? x.away_score : x.awayScore),
      status: x.status, venue: x.venue || x.venue_name || "", division: x.division || "" };
  }

  /** Called from the patched Fixtures page: returns a React component rendered under each card. */
  window.__wcnlFixtureExtras = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlFixtureExtras(props) {
      var ref = React.useRef(null);
      var f = normFixture(props.fixture || {});
      var key = [f.id, f.date, f.time, f.status, f.homeScore, f.awayScore].join("|");
      React.useEffect(function () {
        if (!styled) { var s = document.createElement("style"); s.setAttribute("data-wcnl", "fixtures"); s.textContent = css; document.head.appendChild(s); styled = true; }
        var stop = null, alive = true;
        var go = function () { if (alive && ref.current) stop = render(ref.current, f, props.variant); };
        (W.extrasReady || Promise.resolve()).then(go, go);
        return function () { alive = false; if (stop) stop(); };
      }, [key, props.variant]);
      return J.jsx("div", { ref: ref, className: "wf-root" });
    };
    return Comp;
  };
  /** Plain-DOM use (e.g. the Road to the Final match centre): returns a stop() function. */
  W.renderMatchExtras = function (root, fixture, variant) {
    if (!styled) { var s = document.createElement("style"); s.setAttribute("data-wcnl", "fixtures"); s.textContent = css; document.head.appendChild(s); styled = true; }
    root.classList.add("wf-root");
    return render(root, normFixture(fixture || {}), variant);
  };
  W.predictFixture = predict;
  W.clockState = clockState;
  /** "completed" | "live" | "upcoming" for the Fixtures & Results filters (live includes half-time). */
  W.matchStatus = function (f, now) {
    f = normFixture(f || {});
    var st = String(f.status || "").toLowerCase();
    if (/^(completed|finished|played|ft|full_time|result)$/.test(st)) return "completed";
    if (/^(live|in_progress|ongoing|half_time|halftime)$/.test(st)) return "live";
    if (/^(postponed|cancelled|canceled|abandoned)$/.test(st)) return "upcoming";
    var c = clockState(f, conf(), now || Date.now());
    if (c && (c.kind === "live" || c.kind === "break")) return "live";
    if (c && c.kind === "ft") return "completed";
    return "upcoming";
  };
  // Fixtures & Results filter bar + pagination styles (used by the patched Fixtures page)
  W.fixturesPageCss = function () {
    if (document.querySelector("style[data-wcnl=fixtures-page]")) return;
    var s = document.createElement("style"); s.setAttribute("data-wcnl", "fixtures-page");
    s.textContent = [
      ".wfp-bar{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 22px}",
      ".wfp-btn{display:inline-flex;align-items:center;gap:8px;padding:9px 16px;border-radius:999px;border:1px solid #d6dbe4;background:#fff;color:#0f172a;font-weight:600;font-size:14px;box-shadow:0 1px 2px rgba(10,31,68,.06);cursor:pointer;transition:background .15s,border-color .15s,color .15s}",
      ".wfp-btn:hover{border-color:#c9a227}",
      ".wfp-btn[aria-pressed=true]{background:#0a1f44;border-color:#0a1f44;color:#fff}",
      ".wfp-btn .wfp-n{min-width:22px;padding:1px 7px;border-radius:999px;background:#eef1f6;color:#475569;font-size:12px;text-align:center}",
      ".wfp-btn[aria-pressed=true] .wfp-n{background:#c9a227;color:#0a1f44}",
      ".wfp-dot{width:8px;height:8px;border-radius:50%;background:#dc2626;box-shadow:0 0 0 0 rgba(220,38,38,.6);animation:wfpPulse 1.6s infinite}",
      "@keyframes wfpPulse{0%{box-shadow:0 0 0 0 rgba(220,38,38,.55)}70%{box-shadow:0 0 0 8px rgba(220,38,38,0)}100%{box-shadow:0 0 0 0 rgba(220,38,38,0)}}",
      ".wfp-pager{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px;margin-top:26px}",
      ".wfp-pg{min-width:38px;height:38px;padding:0 12px;border-radius:10px;border:1px solid #d6dbe4;background:#fff;color:#0f172a;font-weight:600;cursor:pointer}",
      ".wfp-pg[aria-current=page]{background:#0a1f44;border-color:#0a1f44;color:#fff}.wfp-pg:disabled{opacity:.45;cursor:default}",
      ".wfp-gap{padding:0 4px;color:hsl(var(--muted-foreground))}",
      ".wfp-info{text-align:center;margin-top:10px;font-size:13px;color:hsl(var(--muted-foreground))}",
      ".wfp-empty{padding:48px 16px;text-align:center;color:hsl(var(--muted-foreground));border:1px dashed hsl(var(--border));border-radius:16px}",
      "html.dark .wfp-btn,html.dark .wfp-pg{background:#111827;border-color:#334155;color:#e5e7eb}html.dark .wfp-btn .wfp-n{background:#1f2937;color:#cbd5e1}",
      "html.dark .wfp-btn[aria-pressed=true],html.dark .wfp-pg[aria-current=page]{background:#c9a227;border-color:#c9a227;color:#0a1f44}",
      "html.dark .wfp-btn[aria-pressed=true] .wfp-n{background:#0a1f44;color:#c9a227}"
    ].join("\n");
    document.head.appendChild(s);
  };
})();
