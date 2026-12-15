/*!
 * WCNL assistant "brain" (added 2026-12-13). Runs in the browser, no AI service, no cost.
 * Understands typos, synonyms (incl. common Swahili words), follow-up questions ("when do they play next?"),
 * team/player nicknames, dates ("this weekend", "Saturday"), comparisons and head-to-head, superlatives
 * (best attack, most wins, biggest win...), player and team facts, plus the admin-managed FAQs.
 * Requires wcnl-public-extras.js (W.ui, W.load).
 */
(function () {
  var W = (window.WCNL = window.WCNL || {});

  // ---------------------------------------------------------------- text utils
  function norm(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[’']/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  }
  function lev(a, b, max) {
    if (a === b) return 0; if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i]; var best = i;
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  function close(word, target) { // typo-tolerant word equality
    if (word === target) return true;
    if (target.length < 4 || word.length < 3) return false;
    return lev(word, target, target.length >= 8 ? 2 : 1) <= (target.length >= 8 ? 2 : 1);
  }

  // canonical vocabulary (synonyms + Swahili + common misspellings handled by `close`)
  var SYN = {
    match: ["match", "matches", "game", "games", "fixture", "fixtures", "mechi", "fixure", "fixturs", "play", "playing", "plays", "played", "face", "facing", "meet", "meeting", "kickoff", "kick"],
    next: ["next", "upcoming", "coming", "soon", "ijayo", "future", "following"],
    last: ["last", "previous", "recent", "latest", "lastest", "most recent", "yesterday"],
    result: ["result", "results", "score", "scores", "scoreline", "matokeo", "outcome", "won", "win", "beat", "lost", "lose", "drew", "draw", "ended", "finish", "finished", "ft", "fulltime"],
    table: ["table", "standings", "standing", "log", "ladder", "league table", "position", "positions", "place", "rank", "ranking", "ranked", "msimamo", "top", "leading", "leader", "leaders", "lead", "first", "bottom", "relegation", "points", "pts"],
    scorer: ["scorer", "scorers", "goalscorer", "goalscorers", "golden boot", "mfungaji", "wafungaji", "top scorer", "striker"],
    goals: ["goal", "goals", "magoli", "bao", "scored", "score"],
    player: ["player", "players", "mchezaji", "wachezaji", "squad", "roster", "lineup", "kikosi"],
    team: ["team", "teams", "club", "clubs", "side", "timu"],
    venue: ["where", "venue", "stadium", "ground", "pitch", "uwanja", "location", "wapi", "address"],
    when: ["when", "lini", "time", "date", "day", "saa"],
    who: ["who", "nani", "which"],
    news: ["news", "habari", "announcement", "announcements", "update", "updates", "headline", "headlines", "article", "articles", "story"],
    manager: ["manager", "coach", "kocha", "boss", "gaffer", "head coach"],
    founded: ["founded", "established", "formed", "since", "history", "old"],
    form: ["form", "doing", "performance", "streak", "record", "unbeaten", "run", "season"],
    compare: ["vs", "versus", "against", "v", "compare", "comparison", "better", "head to head", "h2h", "between"],
    count: ["how many", "number of", "count", "total", "ngapi"],
    attack: ["attack", "most goals", "highest scoring", "scored the most", "goals scored", "best attack"],
    defence: ["defence", "defense", "conceded", "fewest goals", "least goals", "best defence", "best defense", "clean sheet", "clean sheets"],
    wins: ["wins", "won the most", "most wins", "victories"],
    help: ["help", "what can you do", "what do you know", "commands", "options", "msaada"],
    contact: ["contact", "email", "phone", "call", "reach", "complain", "complaint", "whatsapp", "office"],
    register: ["register", "registration", "join", "sign up", "signup", "enroll", "apply"],
    age: ["age", "old", "years", "umri", "born"],
    position: ["position", "role", "plays as", "defender", "midfielder", "striker", "forward", "goalkeeper", "keeper", "gk"],
    cards: ["card", "cards", "yellow", "red", "booking", "bookings", "discipline", "suspended", "suspension", "banned", "ban"]
  };
  function hasAny(q, words) { return words.some(function (k) { return k.indexOf(" ") > 0 ? (" " + q + " ").indexOf(" " + k + " ") >= 0 : q.split(" ").some(function (w) { return STOPSET[w] || STOPSET[k] ? w === k : close(w, k); }); }); }
  function is(q, key) { return hasAny(q, SYN[key]); }
  var STOP = "the a an is are was were where there here then than what of to in on for and or who what whats when where how me i do does did can could you your my about tell please show with at it its this that there which will be been has have had any some give find get know want see from by as us our we they them their he him his she her vs v versus against".split(" ");
  var STOPSET = {}; STOP.forEach(function (w) { STOPSET[w] = 1; });
  function content(q) { return q.split(" ").filter(function (w) { return w && !STOPSET[w]; }); }

  // ---------------------------------------------------------------- data
  var D = null, Dp = null;
  function data() {
    if (D) return Promise.resolve(D);
    if (Dp) return Dp;
    var L = W.load, safe = function (p) { return p.catch(function () { return []; }); };
    Dp = Promise.all([safe(L.teams()), safe(L.standings()), safe(L.upcoming()), safe(L.results()), safe(L.players()), safe(L.scorers()), safe(L.news())])
      .then(function (r) {
        D = { teams: r[0], standings: r[1], upcoming: r[2], results: r[3].filter(function (f) { return f.homeScore != null && f.awayScore != null; }), players: r[4], scorers: r[5], news: r[6] };
        D.table = W.rankStandings ? W.rankStandings(D.standings) : D.standings;
        if (!D.table.length && D.results.length) D.table = computeTable(D.results);
        buildAliases();
        setTimeout(function () { D = null; Dp = null; }, 5 * 60 * 1000); // refresh every 5 minutes
        return D;
      });
    return Dp;
  }
  function tn(x) { return x && typeof x === "object" ? x.name : x; }
  function tid(x) { return x && typeof x === "object" ? x.id : null; }
  function computeTable(results) {
    var t = {};
    function row(x, div) { var k = (div || "") + "|" + tn(x); return t[k] || (t[k] = { id: tid(x), name: tn(x), division: div || "League", played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, points: 0 }); }
    results.forEach(function (f) {
      var h = row(f.homeTeam, f.division), a = row(f.awayTeam, f.division);
      h.played++; a.played++; h.goalsFor += f.homeScore; h.goalsAgainst += f.awayScore; a.goalsFor += f.awayScore; a.goalsAgainst += f.homeScore;
      if (f.homeScore > f.awayScore) { h.wins++; a.losses++; h.points += 3; } else if (f.homeScore < f.awayScore) { a.wins++; h.losses++; a.points += 3; } else { h.draws++; a.draws++; h.points++; a.points++; }
    });
    var rows = Object.keys(t).map(function (k) { var r = t[k]; r.goalDifference = r.goalsFor - r.goalsAgainst; return r; });
    return W.rankStandings ? W.rankStandings(rows) : rows;
  }

  // ---------------------------------------------------------------- entity matching
  var GENERIC = /^(fc|f c|sc|united|utd|city|stars|star|rangers|club|town|athletic|athletics|sports|sport|academy|youth|football|soccer|the|of|and|ac|cf|afc|warriors|lions|eagles|fc\.)$/;
  var teamAliases = [], playerAliases = [];
  function buildAliases() {
    teamAliases = [];
    D.teams.concat(D.table.filter(function (r) { return !D.teams.some(function (t) { return norm(t.name) === norm(r.name); }); }))
      .forEach(function (t) {
        var n = norm(t.name); if (!n) return;
        var words = n.split(" "), core = words.filter(function (w) { return !GENERIC.test(w); });
        var al = [n];
        if (core.length && core.join(" ") !== n) al.push(core.join(" "));
        if (words.length > 1) al.push(words.map(function (w) { return w[0]; }).join("")); // initials e.g. "rs"
        if (t.shortName && t.shortName.length > 2 && norm(t.shortName) !== n.slice(0, 3)) al.push(norm(t.shortName));
        core.forEach(function (w) { if (w.length >= 4) al.push(w); });
        teamAliases.push({ t: t, al: al.filter(function (a, i) { return a && al.indexOf(a) === i; }) });
      });
    playerAliases = D.players.map(function (p) {
      var n = norm(p.name), parts = n.split(" ").filter(function (w) { return w.length >= 2; });
      return { p: p, full: n, parts: parts };
    });
  }
  // find all teams mentioned, in order of appearance
  function findTeams(q) {
    var words = q.split(" "), hits = [];
    teamAliases.forEach(function (ta) {
      var best = null;
      ta.al.forEach(function (a, ai) {
        var aw = a.split(" "), L = aw.length;
        for (var i = 0; i + L <= words.length; i++) {
          var ok = true, typos = 0;
          for (var j = 0; j < L; j++) {
            var w = words[i + j], t = aw[j];
            if (w === t) continue;
            if (ai > 0 && L === 1 && t.length <= 3) { ok = false; break; } // initials must be exact
            if (!STOPSET[w] && close(w, t)) { typos++; continue; }
            ok = false; break;
          }
          if (ok) {
            var score = a.length * 2 - typos * 3 + (ai === 0 ? 5 : 0);
            if (L === 1 && aw[0].length <= 3 && words.length > 6) score -= 4; // initials less reliable in long questions
            if (!best || score > best.score) best = { t: ta.t, at: i, len: L, score: score };
          }
        }
      });
      if (best && best.score > 4) hits.push(best);
    });
    // remove overlapping weaker hits
    hits.sort(function (a, b) { return b.score - a.score; });
    var used = {}, out = [];
    hits.forEach(function (h) {
      for (var i = h.at; i < h.at + h.len; i++) if (used[i]) return;
      if (out.some(function (o) { return o.t === h.t; })) return;
      for (var k = h.at; k < h.at + h.len; k++) used[k] = 1;
      out.push(h);
    });
    out.sort(function (a, b) { return a.at - b.at; });
    return { teams: out.map(function (h) { return h.t; }), used: used };
  }
  function findPlayer(q, usedIdx) {
    var words = q.split(" "), best = null;
    playerAliases.forEach(function (pa) {
      if (!pa.parts.length) return;
      var full = pa.full;
      if ((" " + q + " ").indexOf(" " + full + " ") >= 0) { var s0 = 100 + full.length; if (!best || s0 > best.s) best = { p: pa.p, s: s0 }; return; }
      // all name parts present (typos allowed), or a distinctive surname
      var matched = 0, typos = 0;
      pa.parts.forEach(function (part) {
        var hit = words.some(function (w, i) { if (usedIdx && usedIdx[i]) return false; if (STOPSET[w]) return false; if (w === part) return true; if (part.length >= 5 && close(w, part)) { typos++; return true; } return false; });
        if (hit) matched++;
      });
      var s = 0;
      if (matched === pa.parts.length) s = 60 + full.length - typos * 5;
      else if (matched >= 1 && pa.parts.length >= 2) {
        var last = pa.parts[pa.parts.length - 1];
        if (last.length >= 4 && !STOPSET[last] && words.some(function (w, i) { return !(usedIdx && usedIdx[i]) && !STOPSET[w] && (w === last || (last.length >= 5 && close(w, last))); })) {
          var same = playerAliases.filter(function (o) { return o.parts[o.parts.length - 1] === last; }).length;
          s = same === 1 ? 40 - typos * 5 : 0;
        }
      }
      if (s > 0 && (!best || s > best.s)) best = { p: pa.p, s: s };
    });
    return best && best.s >= 35 ? best.p : null;
  }
  function suggestNames(q) {
    var ws = content(q).filter(function (w) { return w.length >= 4; }), out = [];
    teamAliases.forEach(function (ta) { if (ws.some(function (w) { return ta.al.some(function (a) { return a.split(" ").some(function (x) { return x.length >= 4 && lev(w, x, 3) <= 3 && lev(w, x, 3) > 0; }); }); })) out.push(ta.t.name); });
    playerAliases.forEach(function (pa) { if (ws.some(function (w) { return pa.parts.some(function (x) { return x.length >= 4 && lev(w, x, 2) <= 2 && lev(w, x, 2) > 0; }); })) out.push(pa.p.name); });
    return out.slice(0, 4);
  }

  // ---------------------------------------------------------------- dates
  var DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  var MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function dateRange(q) {
    var now = new Date(); now.setHours(12, 0, 0, 0);
    if (/\b(today|tonight|leo)\b/.test(q)) return { from: iso(now), to: iso(now), label: "today" };
    if (/\b(tomorrow|kesho)\b/.test(q)) { var t = addDays(now, 1); return { from: iso(t), to: iso(t), label: "tomorrow" }; }
    if (/\byesterday|jana\b/.test(q)) { var y = addDays(now, -1); return { from: iso(y), to: iso(y), label: "yesterday" }; }
    if (/\b(this|next|coming)? ?weekend\b/.test(q)) {
      var d = now.getDay(), sat = addDays(now, (6 - d + 7) % 7 || (d === 6 ? 0 : 7)); if (d === 0) sat = addDays(now, -1);
      if (/\bnext weekend\b/.test(q)) sat = addDays(sat, 7);
      if (/\blast weekend\b/.test(q)) sat = addDays(sat, -7);
      return { from: iso(sat), to: iso(addDays(sat, 1)), label: /last/.test(q) ? "last weekend" : "the weekend of " + sat.toLocaleDateString(undefined, { day: "numeric", month: "short" }) };
    }
    if (/\bthis week\b/.test(q)) { return { from: iso(now), to: iso(addDays(now, 7 - now.getDay())), label: "this week" }; }
    if (/\bnext week\b/.test(q)) { var s = addDays(now, 8 - (now.getDay() || 7)); return { from: iso(s), to: iso(addDays(s, 6)), label: "next week" }; }
    if (/\blast week\b/.test(q)) { var e = addDays(now, -(now.getDay() || 7)); return { from: iso(addDays(e, -6)), to: iso(e), label: "last week" }; }
    for (var i = 0; i < 7; i++) if (new RegExp("\\b(on )?" + DAYS[i] + "\\b").test(q)) {
      var diff = (i - now.getDay() + 7) % 7; if (/\blast\b/.test(q)) diff -= 7; else if (diff === 0 && /\bnext\b/.test(q)) diff = 7;
      var dd = addDays(now, diff); return { from: iso(dd), to: iso(dd), label: DAYS[i].charAt(0).toUpperCase() + DAYS[i].slice(1) + " " + dd.toLocaleDateString(undefined, { day: "numeric", month: "short" }) };
    }
    var m = q.match(/\b(\d{1,2})(?:st|nd|rd|th)? (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/) || q.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* (\d{1,2})(?:st|nd|rd|th)?\b/);
    if (m) {
      var day = +(/\d/.test(m[1]) ? m[1] : m[2]), mon = MONTHS.indexOf(/\d/.test(m[1]) ? m[2] : m[1]);
      var dt = new Date(now.getFullYear(), mon, day, 12); if (dt - now > 200 * 864e5) dt.setFullYear(dt.getFullYear() - 1);
      return { from: iso(dt), to: iso(dt), label: dt.toLocaleDateString(undefined, { day: "numeric", month: "long" }) };
    }
    return null;
  }

  // ---------------------------------------------------------------- helpers for answers
  var U = function () { return W.ui; };
  function same(a, b) { return a && b && ((tid(a) != null && tid(b) != null && tid(a) === tid(b)) || norm(tn(a)) === norm(tn(b))); }
  function involves(f, t) { return same(f.homeTeam, t) || same(f.awayTeam, t); }
  function rowOf(t) { return D.table.filter(function (r) { return same(r, t); })[0]; }
  function ordinal(n) { var s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  function ourScore(f, t) { var h = same(f.homeTeam, t); return { us: h ? f.homeScore : f.awayScore, them: h ? f.awayScore : f.homeScore, opp: h ? tn(f.awayTeam) : tn(f.homeTeam), home: h }; }
  function wdl(f, t) { var s = ourScore(f, t); return s.us > s.them ? "W" : s.us < s.them ? "L" : "D"; }
  function span() { var a = Array.prototype.slice.call(arguments); return U().el("span", null, a); }
  function list(items) { return U().el("ul", { class: "wx-ul" }, items.map(function (n) { return U().el("li", null, Array.isArray(n) ? n : [n]); })); }
  function T(name) { return U().teamLink(name); }
  function P(p) { return U().playerLink(p); }
  function link(path, text) { return U().internalLink(path, text); }
  function plural(n, w) { return n + " " + (n === 1 ? w : /(ch|sh|s|x)$/.test(w) ? w + "es" : w + "s"); }
  function poss(n) { return /s$/i.test(n) ? n + "'" : n + "'s"; }
  function divisionsOf(rows) { var o = {}; rows.forEach(function (r) { var d = r.division || "League"; (o[d] = o[d] || []).push(r); }); return o; }
  function resultsOf(t) { return D.results.filter(function (f) { return involves(f, t); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }); }
  function upcomingOf(t) { return D.upcoming.filter(function (f) { return involves(f, t); }); }
  function teamObj(t) { return D.teams.filter(function (x) { return same(x, t); })[0] || t; }
  function miniTable(rows) {
    var el = U().el;
    return el("table", { class: "wx-tbl" }, [el("thead", null, [el("tr", null, ["#", "Team", "P", "GD", "Pts"].map(function (h) { return el("th", { text: h }); }))]),
      el("tbody", null, rows.map(function (r) { return el("tr", null, [el("td", { text: String(r.position) }), el("td", null, [T(r.name)]), el("td", { text: String(r.played || 0) }), el("td", { text: (r.goalDifference > 0 ? "+" : "") + (r.goalDifference || 0) }), el("td", { text: String(r.points || 0) })]); }))]);
  }
  function teamSummary(t) {
    var tt = teamObj(t), r = rowOf(t), res = resultsOf(t), nx = upcomingOf(t)[0], out = [];
    var bits = [];
    if (tt.division) bits.push("play in " + tt.division);
    if (r && r.played) bits.push("are " + ordinal(r.position) + " with " + plural(r.points, "point") + " from " + plural(r.played, "game"));
    out.push(span(T(tt.name), bits.length ? " " + bits.join(" and ") + "." : "."));
    var facts = [];
    if (tt.manager) facts.push("Manager: " + tt.manager);
    if (tt.homeVenue) facts.push("Home ground: " + tt.homeVenue);
    if (tt.founded) facts.push("Founded: " + tt.founded);
    if (tt.playerCount) facts.push("Squad: " + tt.playerCount + " players");
    if (facts.length) out.push(facts.join(" · "));
    if (res.length) out.push("Form (latest first): " + res.slice(0, 5).map(function (f) { return wdl(f, t); }).join(" "));
    if (nx) out.push(span("Next: ", U().fixLine(nx)));
    return out;
  }
  function followTeam(t) { var n = t.name; return ["When do " + n + " play next?", n + " last result", "Where are " + n + " in the table?", n + " top scorer"]; }
  function followPlayer(p) { return ["How many goals has " + p.name + " scored?", "Which team does " + p.name + " play for?"]; }

  // ---------------------------------------------------------------- FAQ
  function stem(w) { return w.replace(/(ings|ing|ers|er|ies|es|s|ed)$/, ""); }
  function faqMatch(q, faqs) {
    var qw = content(q).map(stem), best = null, bestScore = 0;
    (faqs || []).forEach(function (f) {
      var fq = norm(f.question), kws = String(f.keywords || "").split(",").map(norm).filter(Boolean);
      if (fq === q) { best = f; bestScore = 99; return; }
      var s = 0;
      kws.forEach(function (k) { if (k.indexOf(" ") > 0 ? q.indexOf(k) >= 0 : qw.some(function (w) { return w === stem(k) || close(w, stem(k)); })) s += 3; });
      var fw = content(fq).map(stem), hit = fw.filter(function (w) { return qw.some(function (x) { return x === w || close(x, w); }); }).length;
      s += hit * 1.5;
      var cover = fw.length ? hit / fw.length : 0;
      if (cover >= 0.75) s += 2;
      if (s > bestScore) { best = f; bestScore = s; }
    });
    return bestScore >= 3 ? { f: best, score: bestScore } : null;
  }

  // ---------------------------------------------------------------- intents
  // ---------------------------------------------------------------- AI backup (Update 59)
  // Only when Admin > AI Settings has "Website assistant" on: questions the data can't answer go to api/assistant_ai.php.
  var aiState = null, hist = [];
  function aiBase() { var c = window.WNCL_CONFIG || window.WCNL_CONFIG || {}; return c.PORTAL === "team" ? String(c.MAIN_SITE_BASE || "https://westcnl.com").replace(/\/+$/, "") + "/api" : "/api"; }
  function textOf(nodes) { return (nodes || []).map(function (n) { return typeof n === "string" ? n : (n && n.textContent) || ""; }).join(" ").replace(/\s+/g, " ").trim().slice(0, 600); }
  function askAI(q) {
    if (aiState === false) return Promise.resolve(null);
    return fetch(aiBase() + "/assistant_ai.php?action=ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: q, history: hist.slice(-6) }) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.off) aiState = false; if (j && j.limited) return j.message; return j && j.success && j.answer ? j.answer : null; })
      .catch(function () { return null; });
  }
  function answer(raw, cfgA, ctx) {
    ctx = ctx || {};
    return data().then(function () { return route(raw, cfgA || {}, ctx); })
      .then(function (res) {
        if (!res || !res.fallback) { hist.push({ role: "user", content: String(raw) }, { role: "assistant", content: textOf(res && res.nodes) }); return res; }
        return askAI(String(raw)).then(function (ai) {
          if (!ai) return res;
          hist.push({ role: "user", content: String(raw) }, { role: "assistant", content: ai }); hist = hist.slice(-12);
          var note = document.createElement("small"); note.className = "wx-muted wx-ai-note"; note.textContent = "AI answer: please double-check important details.";
          return { nodes: [ai, note], followups: res.followups };
        });
      })
      .catch(function (e) { if (window.console) console.warn("[assistant]", e); return { nodes: ["I couldn't reach the league data just now. Please try again in a moment."] }; });
  }

  function route(raw, cfgA, ctx) {
    var q = norm(raw);
    var R = function (nodes, follow) { return { nodes: Array.isArray(nodes) ? nodes : [nodes], followups: follow || [] }; };
    if (!q) return R("Ask me anything about the league: fixtures, results, the table, teams, players or news.");

    // small talk
    if (/^(hi|hello|hey|hallo|habari|jambo|mambo|sasa|niaje|good (morning|afternoon|evening))( there| assistant| bot)?$/.test(q)) return R(cfgA.greeting || "Hi! How can I help?", ["Who is top of the table?", "Matches this weekend", "Who is the top scorer?"]);
    if (/\b(thanks|thank you|thx|asante|cheers)\b/.test(q) && q.split(" ").length <= 5) return R("You're welcome! ⚽ Anything else?");
    if (/^(bye|goodbye|see you|kwaheri)\b/.test(q)) return R("See you at the next match! 👋");
    if (/\b(who are you|what are you|your name)\b/.test(q)) return R("I'm " + (cfgA.name || "the site assistant") + ". I answer questions using the " + U().brandName() + " website's live data.");
    if (is(q, "help") && q.split(" ").length <= 6) return R(["I can answer things like:", list(["Who is top of the table? / Who is 3rd?", "When do Rapudo Saints play next? Where?", "Results from last weekend / today's matches", "Rapudo Saints vs Kisumu Stars (head to head)", "Who is the top scorer? Best defence? Biggest win?", "How many goals has a player scored? Which team do they play for?", "Who manages a team? Their home ground?", "Latest news"].map(function (s) { return s; })), "You can also ask follow-ups like “and their next match?”"]);

    // ---------- entities (with follow-up context)
    var ft = findTeams(q), teams = ft.teams;
    var player = findPlayer(q, ft.used);
    if (player && teams.length && norm(player.teamName) === norm(teams[0].name) && q.indexOf(norm(player.name)) < 0 && teams.length === 1) {
      // e.g. "Rapudo Saints top scorer": a team word, not a player
      if (!content(q).some(function (w) { return norm(player.name).split(" ").indexOf(w) >= 0 && norm(teams[0].name).split(" ").indexOf(w) < 0; })) player = null;
    }
    var pronounTeam = /\b(they|them|their|theirs|its|that team|this team|the team|those guys)\b/.test(q);
    var pronounPlayer = /\b(he|him|his|she|her|hers|that player|this player)\b/.test(q);
    var followUp = /^(and|what about|how about|ok and|also|and what about|na|then)\b/.test(q);
    var faqEarly = faqMatch(q, cfgA.faqs);
    if (!teams.length && !player && !(faqEarly && faqEarly.score >= 4)) {
      if (pronounPlayer && ctx.player) player = ctx.player;
      else if (pronounTeam && ctx.team) teams = [ctx.team];
      else if (followUp && ctx.intent === "player" && ctx.player && !ctx.team) player = ctx.player;
      else if (followUp && ctx.team) teams = [ctx.team];
    }
    var range = dateRange(q);

    // intent flags
    var f = {
      next: is(q, "next") || (is(q, "when") && !is(q, "last")) || /\b(play next|playing next|next game|next match)\b/.test(q),
      last: is(q, "last") || /\b(last time|did .* (win|lose|draw))\b/.test(q),
      result: is(q, "result"),
      match: is(q, "match"),
      table: is(q, "table"),
      scorer: is(q, "scorer") || /\b(most goals|top goal|leading scorer|who scored)\b/.test(q),
      goals: is(q, "goals"),
      venue: is(q, "venue"),
      news: is(q, "news"),
      manager: is(q, "manager"),
      founded: is(q, "founded") && /\b(founded|established|formed|since|history)\b/.test(q),
      form: is(q, "form"),
      compare: teams.length >= 2 || /\b(head to head|h2h)\b/.test(q),
      count: is(q, "count"),
      attack: /\b(best attack|most goals scored|scored the most|highest scoring team|most goals)\b/.test(q),
      defence: is(q, "defence") && !player,
      wins: /\b(most wins|won the most|most victories)\b/.test(q),
      draws: /\b(most draws)\b/.test(q),
      losses: /\b(most (losses|defeats)|lost the most|worst team|winless|without a win)\b/.test(q),
      unbeaten: /\b(unbeaten|undefeated|not lost|havent lost|no defeats?)\b/.test(q),
      biggest: /\b(biggest|largest|heaviest|highest scoring) (win|defeat|victory|match|game|scoreline|thrashing)\b|\bbiggest\b/.test(q),
      players: is(q, "player") && /\b(squad|roster|players|lineup|kikosi|wachezaji|goalkeepers?|keepers?|defenders?|midfielders?|strikers?|forwards?)\b/.test(q),
      age: /\b(how old|age|umri)\b/.test(q),
      positionQ: /\b(what position|which position|position does|role)\b/.test(q),
      whichTeam: /\b(which|what) (team|club)\b|\bplays? for\b|\bwhere does .* play\b/.test(q),
      cards: is(q, "cards"),
      contact: is(q, "contact"),
      register: is(q, "register")
    };
    var ordM = null;
    var ord = q.match(/\b(1st|2nd|3rd|[4-9]th|1[0-9]th|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|last|bottom)\b/);

    if (ord && !team0() && /\b(who|which|whos|team|is|in)\b/.test(q)) f.table = true;
    function team0() { return teams.length ? teams[0] : null; }
    if (/\b(squad|roster|players|lineup|kikosi|wachezaji|goalkeepers?|keepers?|defenders?|midfielders?|strikers?|forwards?)\b/.test(q)) f.players = true;
    if (/\b(home ground|home venue|home stadium|home pitch|where do they play home|where are they based|based)\b/.test(q)) f.homeGround = true;
    // ---------- FAQ first when it is clearly a policy/how-to question
    var faq = faqEarly;
    var dataIntent = f.next || f.result || f.table || f.scorer || f.compare || f.attack || f.defence || f.wins || f.biggest || f.unbeaten || f.players || range;
    if (faq && (faq.score >= 6 || !dataIntent) && !(teams.length || player)) return R(faq.f.answer);

    // remember context
    function remember(t, p, intent) { if (t) { ctx.team = t; ctx.teams = teams; } if (p) ctx.player = p; ctx.intent = intent; }

    // ---------- player questions
    if (player && !f.compare) {
      remember(null, player, "player");
      return U().api("/player_profile.php?id=" + player.id).then(function (j) {
        var p = j.data, s = p.stats || {}, out = [];
        if (f.goals || f.scorer) out.push(span(P(p), " has scored " + plural(s.goals || 0, "goal") + (s.appearances ? " in " + plural(s.appearances, "appearance") : "") + " this season" + (s.assists ? " (plus " + plural(s.assists, "assist") + ")" : "") + "."));
        else if (f.age && p.age) out.push(span(P(p), " is " + p.age + " years old."));
        else if (f.positionQ && p.position) out.push(span(P(p), " plays as a " + p.position.toLowerCase() + (p.number ? ", wearing #" + p.number : "") + "."));
        else if (f.whichTeam && p.teamName) out.push(span(P(p), " plays for ", T(p.teamName), p.division ? " (" + p.division + ")." : "."));
        else if (f.cards) out.push(span(P(p), " has " + plural(s.yellowCards || 0, "yellow card") + " and " + plural(s.redCards || 0, "red card") + " this season."));
        else {
          out.push(span(P(p), (p.position ? " is a " + p.position.toLowerCase() : " plays") + (p.teamName ? " for " : ""), p.teamName ? T(p.teamName) : "", "."));
          var facts = []; if (p.number) facts.push("#" + p.number); if (p.age) facts.push(p.age + " years old"); if (p.nationality) facts.push(p.nationality);
          if (facts.length) out.push(facts.join(" · "));
          out.push("Season: " + plural(s.appearances || 0, "appearance") + ", " + plural(s.goals || 0, "goal") + ", " + plural(s.assists || 0, "assist") + ((s.yellowCards || s.redCards) ? ", " + (s.yellowCards || 0) + " yellow / " + (s.redCards || 0) + " red" : "") + ".");
        }
        out.push(span("Full profile: ", P(p)));
        if (p.teamName) { var tt = D.teams.filter(function (t) { return norm(t.name) === norm(p.teamName); })[0]; if (tt) ctx.team = tt; }
        return R(out, followPlayer(p).concat(p.teamName ? ["When do " + p.teamName + " play next?"] : []));
      }).catch(function () { return R(span("Here's the profile for ", P(player), ".")); });
    }

    // ---------- head to head / compare
    if (teams.length >= 2) {
      var A = teams[0], B = teams[1];
      remember(A, null, "compare");
      var h2h = D.results.filter(function (x) { return involves(x, A) && involves(x, B); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
      var nextMeet = D.upcoming.filter(function (x) { return involves(x, A) && involves(x, B); })[0];
      var ra = rowOf(A), rb = rowOf(B), out = [];
      if (f.next && nextMeet) return R(span("They meet next on ", U().fixLine(nextMeet)));
      if (h2h.length) {
        var aw = h2h.filter(function (x) { return wdl(x, A) === "W"; }).length, bw = h2h.filter(function (x) { return wdl(x, B) === "W"; }).length;
        out.push(span(T(A.name), " vs ", T(B.name), ": " + plural(h2h.length, "meeting") + " on record – " + A.name + " " + aw + " win" + (aw === 1 ? "" : "s") + ", " + B.name + " " + bw + ", " + plural(h2h.length - aw - bw, "draw") + "."));
        out.push(list(h2h.slice(0, 4).map(function (x) { return [U().scoreLine(x), U().el("small", { class: "wx-muted", text: " " + U().fmtDate(x.date) })]; })));
      } else out.push(span(T(A.name), " and ", T(B.name), " haven't played each other yet this season."));
      if (ra && rb && ra.played && rb.played) out.push(span("In the table: " + A.name + " " + ordinal(ra.position) + " (" + ra.points + " pts), " + B.name + " " + ordinal(rb.position) + " (" + rb.points + " pts)" + (ra.division === rb.division ? ", a gap of " + plural(Math.abs(ra.points - rb.points), "point") + "." : ".")));
      if (nextMeet) out.push(span("Next meeting: ", U().fixLine(nextMeet)));
      return R(out);
    }

    var team = teams[0] || null;

    // ---------- date-based fixtures/results
    if (range && !(f.table && !f.match)) {
      var pool = D.upcoming.concat(D.results).filter(function (x) { return x.date >= range.from && x.date <= range.to && (!team || involves(x, team)); });
      pool.sort(function (a, b) { return (a.date + (a.time || "")) > (b.date + (b.time || "")) ? 1 : -1; });
      remember(team, null, "date");
      if (!pool.length) {
        var past = range.to < iso(new Date());
        var lbl = /^(today|tomorrow|yesterday|this week|next week|last week|last weekend)$/.test(range.label) ? range.label : "on " + range.label;
        var msg0 = (team ? team.name + " have" : "There are") + " no matches " + lbl + ".";
        var alt = past ? (team ? resultsOf(team)[0] : D.results.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; })[0]) : (team ? upcomingOf(team)[0] : D.upcoming[0]);
        return R(alt ? [msg0, span(past ? "Most recent: " : "Next one: ", past ? U().scoreLine(alt) : U().fixLine(alt), past ? " (" + U().fmtDate(alt.date) + ")" : "")] : [msg0], team ? followTeam(team) : ["Upcoming fixtures", "Latest results"]);
      }
      return R(["Matches " + (/^(today|tomorrow|yesterday)$/.test(range.label) ? range.label : "on " + range.label) + ":",
        list(pool.slice(0, 10).map(function (x) { return x.homeScore != null && x.awayScore != null ? [U().scoreLine(x), " (FT)"] : [U().fixLine(x)]; })), link("/fixtures", "All fixtures")]);
    }

    // ---------- superlatives
    var rows = D.table.filter(function (r) { return r.played; });
    if ((f.attack || f.defence || f.wins || f.draws || f.losses || f.unbeaten) && !team) {
      if (!rows.length) return R("No games have been played yet, so there are no stats to compare.");
      var gf = function (r) { return r.goalsFor != null ? r.goalsFor : r.goals_for || 0; }, ga = function (r) { return r.goalsAgainst != null ? r.goalsAgainst : r.goals_against || 0; };
      var pick = function (key, desc) { var s = rows.slice().sort(function (a, b) { return desc ? key(b) - key(a) : key(a) - key(b); }); var top = s.filter(function (r) { return key(r) === key(s[0]); }); return { top: top, v: key(s[0]) }; };
      var names = function (arr) { return arr.slice(0, 3).reduce(function (acc, r, i) { if (i) acc.push(i === arr.length - 1 || i === 2 ? " and " : ", "); acc.push(T(r.name)); return acc; }, []); };
      if (f.unbeaten) { var ub = rows.filter(function (r) { return !r.losses; }); return R(ub.length ? span.apply(null, [plural(ub.length, "team") + " still unbeaten: "].concat(names(ub))) : "Every team has lost at least once this season."); }
      if (f.losses && /winless|without a win/.test(q)) { var wl = rows.filter(function (r) { return !r.wins; }); return R(wl.length ? span.apply(null, ["Still looking for a first win: "].concat(names(wl))) : "Every team has won at least once."); }
      var k = f.attack ? pick(gf, true) : f.defence ? pick(ga, false) : f.wins ? pick(function (r) { return r.wins || 0; }, true) : f.draws ? pick(function (r) { return r.draws || 0; }, true) : pick(function (r) { return r.losses || 0; }, true);
      var what = f.attack ? plural(k.v, "goal") + " scored" : f.defence ? "only " + plural(k.v, "goal") + " conceded" : f.wins ? plural(k.v, "win") : f.draws ? plural(k.v, "draw") : plural(k.v, "defeat");
      return R(span.apply(null, (f.attack ? ["Best attack: "] : f.defence ? ["Best defence: "] : f.wins ? ["Most wins: "] : f.draws ? ["Most draws: "] : ["Most defeats: "]).concat(names(k.top), [" (" + what + ")."])));
    }
    if (f.biggest) {
      var pool2 = team ? resultsOf(team) : D.results;
      if (!pool2.length) return R("No results yet.");
      var big = pool2.slice().sort(function (a, b) { return Math.abs(b.homeScore - b.awayScore) - Math.abs(a.homeScore - a.awayScore) || (b.homeScore + b.awayScore) - (a.homeScore + a.awayScore); })[0];
      var hi = pool2.slice().sort(function (a, b) { return (b.homeScore + b.awayScore) - (a.homeScore + a.awayScore); })[0];
      return R([span("Biggest win" + (team ? " involving " + team.name : "") + ": ", U().scoreLine(big), " (" + U().fmtDate(big.date) + ")."), span("Highest-scoring game: ", U().scoreLine(hi), " (" + (hi.homeScore + hi.awayScore) + " goals).")]);
    }

    // ---------- top scorers
    if (f.scorer || (f.goals && /\b(most|top|leading|who)\b/.test(q))) {
      var sc = D.scorers.slice();
      if (team) sc = sc.filter(function (p) { return norm(p.teamName) === norm(team.name); });
      remember(team, null, "scorer");
      if (!sc.length) {
        if (team) return R(span("No goalscorer stats published for ", T(team.name), " yet."), followTeam(team));
        return R("No scorer stats have been published yet.");
      }
      var top = sc[0], joint = sc.filter(function (p) { return p.goals === top.goals; });
      var lead = joint.length > 1 ? span.apply(null, ["Joint top scorers" + (team ? " for " + team.name : "") + " on " + plural(top.goals, "goal") + ": "].concat(joint.slice(0, 4).reduce(function (a, p, i) { if (i) a.push(", "); a.push(P(p)); return a; }, [])))
        : span(P(top), (team ? " is " + poss(team.name) + " top scorer" : " leads the scoring") + " with " + plural(top.goals, "goal") + (team ? "." : " for "), team ? "" : T(top.teamName), team ? "" : ".");
      ctx.player = top;
      return R([lead, U().el("ol", { class: "wx-ol" }, sc.slice(0, 5).map(function (p) { return U().el("li", null, [P(p), team ? "" : " (", team ? "" : T(p.teamName), team ? "" : ")", " – " + p.goals]); })), link("/stats", "All stats")], followPlayer(top));
    }

    // ---------- squad / players list
    if (f.players && team) {
      remember(team, null, "squad");
      var posW = (q.match(/\b(goalkeepers?|keepers?|gk|defenders?|midfielders?|strikers?|forwards?)\b/) || [])[0];
      var sq = D.players.filter(function (p) { return norm(p.teamName) === norm(team.name) || p.teamId === team.id; });
      if (posW) { var pw = posW.replace(/s$/, "").replace(/^(keeper|gk)$/, "goalkeeper").replace(/^forward$/, "striker"); sq = sq.filter(function (p) { var pp = norm(p.position); return pp.indexOf(pw) >= 0 || (pw === "striker" && /forward/.test(pp)) || (pw === "goalkeeper" && /keeper/.test(pp)); }); }
      if (!sq.length) return R(span("I don't have a published squad list for ", T(team.name), posW ? " (" + posW + ")" : "", " yet."));
      return R([span(T(team.name), " – " + plural(sq.length, posW ? posW.replace(/s$/, "") : "player") + ":"), list(sq.slice(0, 25).map(function (p) { return [P(p), p.position ? " · " + p.position : ""]; }))]);
    }

    // ---------- table / positions
    if (f.table && !f.next && !(f.result && team)) {
      if (!D.table.length) return R("The league table hasn't been published yet.");
      if (team) {
        remember(team, null, "table");
        var r = rowOf(team);
        if (!r) return R(span(T(team.name), " isn't in the current table."));
        if (!r.played) return R(span(T(team.name), " haven't played a league game yet (listed A–Z with the other teams on 0 games)."));
        var divRows = D.table.filter(function (x) { return (x.division || "") === (r.division || ""); });
        var above = divRows.filter(function (x) { return x.position === r.position - 1; })[0], below = divRows.filter(function (x) { return x.position === r.position + 1; })[0];
        var out2 = [span(T(team.name), " are " + ordinal(r.position) + " of " + divRows.length + (r.division ? " in " + r.division : "") + " with " + plural(r.points, "point") + " from " + plural(r.played, "game") + " (W" + r.wins + " D" + r.draws + " L" + r.losses + ", GD " + (r.goalDifference > 0 ? "+" : "") + r.goalDifference + ").")];
        if (above) out2.push(plural(above.points - r.points, "point") + " behind " + above.name + (below ? ", " + plural(r.points - below.points, "point") + " ahead of " + below.name : "") + ".");
        else if (below) out2.push("Top of the table, " + plural(r.points - below.points, "point") + " clear of " + below.name + ".");
        out2.push(miniTable(divRows.slice(Math.max(0, r.position - 3), r.position + 2)));
        out2.push(link("/standings", "Full table"));
        return R(out2, followTeam(team));
      }
      var divs = divisionsOf(D.table), keys = Object.keys(divs);
      var divHit = keys.filter(function (d) { return q.indexOf(norm(d)) >= 0 || norm(d).split(" ").some(function (w) { return w.length > 3 && !/division|league/.test(w) && q.indexOf(w) >= 0; }); })[0];
      if (divHit) keys = [divHit];
      if (ord) {
        var map = { first: 1, "1st": 1, second: 2, "2nd": 2, third: 3, "3rd": 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10 };
        var out3 = [];
        keys.slice(0, 3).forEach(function (d) {
          var rws = divs[d], n = /last|bottom/.test(ord[0]) ? rws.length : (map[ord[0]] || parseInt(ord[0], 10));
          var x = rws[n - 1]; if (x) out3.push(span((keys.length > 1 ? d + ": " : "") + ordinal(n) + (n === rws.length ? " (bottom)" : "") + " is ", T(x.name), x.played ? " with " + plural(x.points, "point") + "." : " (no games played yet)."));
        });
        if (/\bgap|difference|behind|ahead\b/.test(q)) keys.slice(0, 1).forEach(function (d) { var rr = divs[d]; if (rr[1]) out3.push("Gap between 1st and 2nd: " + plural(rr[0].points - rr[1].points, "point") + "."); });
        if (out3.length) { remember(null, null, "table"); return R(out3.concat([link("/standings", "Full table")])); }
      }
      if (/\bgap|difference between\b/.test(q)) { var d0 = divs[keys[0]]; if (d0 && d0[1]) return R(span(T(d0[0].name), " lead ", T(d0[1].name), " by " + plural(d0[0].points - d0[1].points, "point") + "."), ["Who is 3rd?", "Full table"]); }
      var out4 = [];
      keys.slice(0, 3).forEach(function (d) {
        var rws = divs[d], lead = rws[0];
        out4.push(span(U().el("strong", { text: d + ": " }), T(lead.name), lead.played ? " lead with " + plural(lead.points, "point") + (rws[1] && rws[1].played ? ", " + plural(lead.points - rws[1].points, "point") + " clear" : "") + "." : " (no games played yet, teams listed A–Z)."));
        out4.push(miniTable(rws.slice(0, 5)));
      });
      out4.push(link("/standings", "Full table"));
      remember(null, null, "table");
      return R(out4, ["Who is bottom?", "Best attack", "Most wins"]);
    }

    // ---------- results
    if ((f.result || (f.last && f.match)) && !f.next) {
      remember(team, null, "result");
      var rs = team ? resultsOf(team) : D.results.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
      if (!rs.length) return R(team ? span("No results yet for ", T(team.name), ".") : "No results have been published yet.");
      if (team) {
        var l = rs[0], s1 = ourScore(l, team), w = s1.us > s1.them ? "won" : s1.us < s1.them ? "lost" : "drew";
        var wins = rs.filter(function (x) { return wdl(x, team) === "W"; }).length, dr = rs.filter(function (x) { return wdl(x, team) === "D"; }).length;
        return R([span(T(team.name), " " + w + " their last game " + s1.us + "–" + s1.them + (s1.home ? " at home to " : " away at "), T(s1.opp), " (" + U().fmtDate(l.date) + ")."),
          "Form: " + rs.slice(0, 5).map(function (x) { return wdl(x, team); }).join(" ") + " · Season: " + plural(wins, "win") + ", " + plural(dr, "draw") + ", " + plural(rs.length - wins - dr, "defeat") + ".",
          rs.length > 1 ? list(rs.slice(1, 4).map(function (x) { return [U().scoreLine(x), U().el("small", { class: "wx-muted", text: " " + U().fmtDate(x.date) })]; })) : null].filter(Boolean), followTeam(team).slice(0, 3));
      }
      return R(["Latest results:", list(rs.slice(0, 6).map(function (x) { return [U().scoreLine(x), U().el("small", { class: "wx-muted", text: " " + U().fmtDate(x.date) })]; })), link("/fixtures", "All fixtures & results")], ["Matches this weekend", "Who is top of the table?"]);
    }

    if (team && f.homeGround) {
      var th = teamObj(team); remember(team, null, "team");
      return R(th.homeVenue ? span(T(th.name), " play home games at " + th.homeVenue + ".") : span("No home ground listed for ", T(th.name), "."), followTeam(team));
    }
    if (team && f.manager && !f.next) { var tm = teamObj(team); remember(team, null, "team"); return R(tm.manager ? span(T(tm.name), (/s$/i.test(tm.name) ? "'" : "'s") + " manager is " + tm.manager + ".") : span("I don't have a manager listed for ", T(tm.name), "."), followTeam(team)); }
    // ---------- next match / venue
    if (f.next || f.venue || (f.match && !f.last)) {
      remember(team, null, "next");
      var up = team ? upcomingOf(team) : D.upcoming;
      if (!up.length) return R(team ? span("No upcoming fixture published for ", T(team.name), " yet.") : "No upcoming fixtures have been published yet.", team ? [team.name + " last result"] : []);
      var nx = up[0];
      if (team) {
        var home = same(nx.homeTeam, team), opp = home ? tn(nx.awayTeam) : tn(nx.homeTeam);
        var when = U().fmtDate(nx.date, nx.time);
        var out5 = [span(T(team.name), " play " + (home ? "at home against " : "away at "), T(opp), " on " + when + (nx.venue ? " at " + nx.venue : "") + ".")];
        var ro = rowOf({ name: opp }); if (ro && ro.played) out5.push(opp + " are " + ordinal(ro.position) + " with " + plural(ro.points, "point") + ".");
        var prev = D.results.filter(function (x) { return involves(x, team) && involves(x, { name: opp }); })[0];
        if (prev) out5.push(span("Last meeting: ", U().scoreLine(prev), "."));
        if (up.length > 1) out5.push(span("After that: ", U().fixLine(up[1])));
        return R(out5, followTeam(team).slice(1));
      }
      if (f.venue && !team) return R(span("The next match is at " + (nx.venue || "a venue to be confirmed") + ": ", U().fixLine(nx)));
      return R([span("Next up: ", U().fixLine(nx)), up.length > 1 ? list(up.slice(1, 6).map(function (x) { return [U().fixLine(x)]; })) : null, link("/fixtures", "All fixtures")].filter(Boolean), ["Matches this weekend", "Latest results"]);
    }

    // ---------- team facts
    if (team) {
      remember(team, null, "team");
      var tt = teamObj(team);
      if (f.manager) return R(tt.manager ? span(T(tt.name), (/s$/i.test(tt.name) ? "'" : "'s") + " manager is " + tt.manager + ".") : span("I don't have a manager listed for ", T(tt.name), "."), followTeam(team));
      if (f.founded) return R(tt.founded ? span(T(tt.name), " were founded in " + tt.founded + ".") : span("I don't have a founding year for ", T(tt.name), "."), followTeam(team));
      if (f.venue || /\b(home ground|home venue|where do they play)\b/.test(q)) return R(tt.homeVenue ? span(T(tt.name), " play home games at " + tt.homeVenue + ".") : span("No home ground listed for ", T(tt.name), "."), followTeam(team));
      if (f.count && f.players) return R(span(T(tt.name), " have " + plural(tt.playerCount || D.players.filter(function (p) { return norm(p.teamName) === norm(tt.name); }).length, "registered player") + "."));
      if (/\b(division|league|group)\b/.test(q) && tt.division) return R(span(T(tt.name), " play in " + tt.division + "."));
      return R(teamSummary(team), followTeam(team));
    }

    // ---------- counts
    if (f.count) {
      if (/\bteams?\b/.test(q)) { var dv = divisionsOf(D.teams); return R([plural(D.teams.length, "team") + " are registered" + (Object.keys(dv).length > 1 ? " across " + plural(Object.keys(dv).length, "division") : "") + ".", list(Object.keys(dv).map(function (d) { return [U().el("strong", { text: d + ": " })].concat(dv[d].reduce(function (a, t, i) { if (i) a.push(", "); a.push(T(t.name)); return a; }, [])); }))]); }
      if (/\bplayers?\b/.test(q)) return R(plural(D.players.length, "player") + " are registered across " + plural(D.teams.length, "team") + ".");
      if (/\bgoals?\b/.test(q)) { var g = D.results.reduce(function (s, x) { return s + x.homeScore + x.awayScore; }, 0); return R(plural(g, "goal") + " in " + plural(D.results.length, "match") + (D.results.length ? " (" + (g / D.results.length).toFixed(2) + " per game)." : ".")); }
      if (/\b(matches|games|fixtures)\b/.test(q)) return R(plural(D.results.length, "match") + " played and " + plural(D.upcoming.length, "fixture") + " still to come.");
    }

    // ---------- news
    if (f.news) {
      var ns = D.news;
      if (!ns.length) return R("No news has been posted yet.");
      return R(["Latest news:", list(ns.slice(0, 5).map(function (n) { return [link("/news/" + n.id, n.title)]; })), link("/news", "All news")]);
    }

    if (faq) return R(faq.f.answer);
    if (f.contact || f.register) return R([cfgA.contact_text || "You can reach the league office through the Contact page.", link("/contact", "Contact page")]);

    // ---------- fallback with suggestions
    var sug = suggestNames(q);
    var out6 = ["Sorry, I couldn't find an answer to that in the site's data."];
    if (sug.length) out6.push("Did you mean: " + sug.join(", ") + "?");
    if (cfgA.contact_text) out6.push(cfgA.contact_text);
    out6.push(link("/contact", "Contact us"));
    var fb = R(out6, sug.length ? sug.map(function (s) { return "Tell me about " + s; }) : ["What can you do?", "Who is top of the table?", "Upcoming fixtures"]);
    fb.fallback = true; return fb;
  }

  W.brain = { answer: answer, _norm: norm, _dateRange: dateRange };
})();
