/*!
 * WCNL public extras (added 2026-12-13): player pages + site assistant.
 * Needs wcnl-site.js (and wcnl-team-links.js for team portal URLs) loaded first.
 * The assistant answers only from the site's own data (teams, standings, fixtures,
 * results, players, news) and the FAQs managed in the admin panel. No AI service is used.
 */
(function () {
  var W = (window.WCNL = window.WCNL || {});
  var CFG0 = window.WNCL_CONFIG || {};
  // On a team portal the assistant reads league-wide data from the main site's api and links to the main site.
  var ON_TEAM = CFG0.PORTAL === "team", MAIN = String(CFG0.MAIN_SITE_BASE || "https://westcnl.com").replace(/\/+$/, "");
  var API = ON_TEAM ? [MAIN + "/api", "/api"] : ["/api", "/public-portal/api"];

  // ---------- shared helpers ----------
  function api(path) {
    var i = 0;
    function next() {
      if (i >= API.length) return Promise.reject(new Error("API unavailable"));
      return fetch(API[i++] + path, { headers: { Accept: "application/json" } }).then(function (r) {
        if (r.status === 404 && i < API.length) return next();
        return r.json().then(function (j) { if (!r.ok || (j && j.success === false)) throw new Error((j && j.message) || "HTTP " + r.status); return j; });
      }, function (e) { if (i < API.length) return next(); throw e; });   // network / CORS failure: try the next api
    }
    return next();
  }
  var cache = {};
  function once(key, fn) { if (!cache[key]) cache[key] = fn().catch(function (e) { delete cache[key]; throw e; }); return cache[key]; }
  function data(j) { return (j && j.data) || []; }
  var load = {
    teams: function () { return once("teams", function () { return api("/teams.php?action=list").then(data); }); },
    standings: function () { return once("standings", function () { return api("/standings.php").then(function (j) { return Array.isArray(j.data) ? j.data : []; }); }); },
    upcoming: function () { return once("upcoming", function () { return api("/fixtures.php?action=list&type=upcoming").then(data); }); },
    results: function () { return once("results", function () { return api("/fixtures.php?action=list&type=results&limit=60").then(data); }); },
    players: function () { return once("players", function () { return api("/player_profile.php?action=list").then(data); }); },
    scorers: function () { return once("scorers", function () { return api("/players.php?action=list&type=top_scorers&limit=10").then(data); }); },
    news: function () { return once("news", function () { return api("/news.php?action=list&limit=5").then(data); }); }
  };
  W.load = load;

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c); });
    return n;
  }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim(); }
  function fmtDate(d, t) {
    if (!d) return "";
    var dt = new Date(d + (t ? "T" + String(t).slice(0, 5) : "T12:00"));
    if (isNaN(dt)) return d;
    var s = dt.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: dt.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined });
    return t ? s + ", " + String(t).slice(0, 5) : s;
  }
  function teamLink(name) {
    var url = W.teamPortalUrl ? W.teamPortalUrl(name) : null;
    if (!url) return el("strong", { text: name });
    return el("a", { href: url, target: "_blank", rel: "noopener noreferrer", class: "wx-link", text: name });
  }
  function internalLink(path, text) {
    if (ON_TEAM) return el("a", { href: MAIN + path, class: "wx-link", text: text });
    return el("a", { href: (window.__WCNL_BASENAME || "") + path, class: "wx-link", text: text, onclick: function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); W.navigate(path);
    } });
  }
  function playerLink(p) { return internalLink("/player/" + (p.id ? p.id : "find/" + encodeURIComponent(p.name)), p.name); }
  function scoreLine(f) {
    var h = f.homeTeam && f.homeTeam.name || f.homeTeam, a = f.awayTeam && f.awayTeam.name || f.awayTeam;
    return el("span", null, [teamLink(h), " " + f.homeScore + "–" + f.awayScore + " ", teamLink(a)]);
  }
  function fixLine(f) {
    var h = f.homeTeam && f.homeTeam.name || f.homeTeam, a = f.awayTeam && f.awayTeam.name || f.awayTeam;
    return el("span", null, [teamLink(h), " vs ", teamLink(a), " · " + fmtDate(f.date, f.time) + (f.venue ? " · " + f.venue : "")]);
  }
  function brandName() { return (W.brand && W.brand().site_name) || "Western Conference"; }

  // =====================================================================
  // Player page
  // =====================================================================
  // ---------- player page: recent goals / results in a box, 3 then "Show more" (5 at a time), "See results" panel ----------
  function crestEl(name, logo, size) {
    if (W.teamAvatarEl) return W.teamAvatarEl(name, logo, size);
    return el("span", { class: "wxr-crest", text: String(name || "?").slice(0, 2).toUpperCase() });
  }
  function pagedBox(title, sub, items, rowFn, form) {
    var list = el("div", { class: "wxr-list" }), shown = 0;
    var more = el("button", { type: "button", class: "wxr-more" });
    function add(n) {
      items.slice(shown, shown + n).forEach(function (it) { list.appendChild(rowFn(it)); });
      shown = Math.min(items.length, shown + n);
      var left = items.length - shown;
      if (left > 0) { more.hidden = false; more.textContent = "Show more (" + Math.min(5, left) + " of " + left + " left)"; } else more.hidden = true;
    }
    more.addEventListener("click", function () { add(5); });
    add(3);
    return el("section", { class: "wxr-box" }, [
      el("div", { class: "wxr-head" }, [el("h2", { text: title }),
        el("div", { class: "wxr-headr" }, [form && form.length ? el("span", { class: "wxr-form", title: "Last " + form.length + ", newest first" }, form.map(function (r) { return el("i", { class: "wxr-" + r, text: r }); })) : null,
          el("span", { class: "wxr-sub", text: sub })])]),
      list, el("div", { class: "wxr-foot" }, [more])]);
  }
  function chips(pp) {
    pp = pp || {}; var out = [];
    (pp.goals || []).forEach(function (m) { out.push(el("span", { class: "wxr-chip wxr-g", title: "Goal" }, ["⚽ ", m + "'"])); });
    (pp.assists || []).forEach(function (m) { out.push(el("span", { class: "wxr-chip wxr-a", title: "Assist" }, ["🅰 ", m + "'"])); });
    (pp.cards || []).forEach(function (c) { out.push(el("span", { class: "wxr-chip wxr-" + (c.type === "red" ? "r" : "y"), title: c.type === "red" ? "Red card" : "Yellow card" }, [el("i", { class: "wxr-card" }), c.minute != null ? c.minute + "'" : ""])); });
    return out;
  }
  function rating(f, pp) {
    pp = pp || {};
    var r = 6.2 + (pp.goals || []).length * 1.1 + (pp.assists || []).length * 0.7 + (f.result === "W" ? 0.5 : f.result === "L" ? -0.4 : 0);
    (pp.cards || []).forEach(function (c) { r -= c.type === "red" ? 1.5 : 0.3; });
    return Math.max(3, Math.min(10, r)).toFixed(1);
  }
  function resultRow(f, p, o) {
    var panel = el("div", { class: "wxr-panel", hidden: "" }), open = false, stop = null;
    var btn = el("button", { type: "button", class: "wxr-see", "aria-expanded": "false", text: "See results" });
    btn.addEventListener("click", function () {
      open = !open; btn.setAttribute("aria-expanded", open ? "true" : "false"); btn.textContent = open ? "Hide" : "See results";
      if (open) { panel.hidden = false; if (!panel.firstChild) stop = matchPanel(panel, f, p, o); }
      else { panel.hidden = true; }
    });
    var hs = f.homeScore, as = f.awayScore;
    return el("article", { class: "wxr-row" + (f.result ? " wxr-row-" + f.result : "") }, [
      el("div", { class: "wxr-main" }, [
        el("div", { class: "wxr-meta" }, [o.minute != null ? el("span", { class: "wxr-min", text: o.minute + "'" }) : (f.result ? el("span", { class: "wxr-res wxr-" + f.result, text: f.result }) : null),
          el("span", { text: fmtDate(f.date) }), f.competition ? el("span", { class: "wxr-comp", text: f.competition }) : null]),
        el("div", { class: "wxr-line" }, [
          el("span", { class: "wxr-team wxr-home" }, [teamLink(f.homeTeam), crestEl(f.homeTeam, f.homeLogo, 26)]),
          el("span", { class: "wxr-score", text: (hs != null ? hs : "–") + " – " + (as != null ? as : "–") }),
          el("span", { class: "wxr-team" }, [crestEl(f.awayTeam, f.awayLogo, 26), teamLink(f.awayTeam)])]),
        el("div", { class: "wxr-actions" }, [el("span", { class: "wxr-chips" }, chips(f.player)), btn])]),
      panel]);
  }
  function matchPanel(box, f, p, o) {
    var pp = f.player || null, home = f.isHome;
    var head = el("div", { class: "wxr-board" }, [
      el("div", { class: "wxr-side" }, [crestEl(f.homeTeam, f.homeLogo, 56), teamLink(f.homeTeam)]),
      el("div", { class: "wxr-mid" }, [el("b", { text: (f.homeScore != null ? f.homeScore : "–") + " – " + (f.awayScore != null ? f.awayScore : "–") }), el("span", { text: "Full time" }),
        el("small", { text: [fmtDate(f.date, f.time), f.venue, f.competition].filter(Boolean).join(" · ") })]),
      el("div", { class: "wxr-side" }, [crestEl(f.awayTeam, f.awayLogo, 56), teamLink(f.awayTeam)])]);
    box.appendChild(head);
    if (f.result) {
      var msg = { W: p.teamName + " won", D: "A draw for " + p.teamName, L: p.teamName + " lost" }[f.result];
      box.appendChild(el("p", { class: "wxr-verdict wxr-v" + f.result, text: msg + (home != null ? (home ? " at home" : " away") : "") }));
    }
    if (pp) {
      var ch = chips(pp), g = (pp.goals || []).length, a = (pp.assists || []).length;
      var line = g || a ? [g ? g + (g === 1 ? " goal" : " goals") : null, a ? a + (a === 1 ? " assist" : " assists") : null].filter(Boolean).join(" and ") : "No goal or assist recorded";
      box.appendChild(el("div", { class: "wxr-me" }, [
        W.avatarEl ? W.avatarEl(p.name, p.id, p.photo, 48) : null,
        el("div", { class: "wxr-me-t" }, [el("strong", { text: p.name + "'s match" }), el("span", { text: line }), ch.length ? el("span", { class: "wxr-chips" }, ch) : null]),
        el("div", { class: "wxr-rate", title: "Estimate from goals, assists, cards and the result" }, [el("b", { text: rating(f, pp) }), el("span", { text: "match rating" })])]));
    }
    var ex = el("div", { class: "wxr-extras" });
    box.appendChild(ex);
    var fx = { id: f.id || o.fixtureId, homeTeam: { name: f.homeTeam }, awayTeam: { name: f.awayTeam }, homeScore: f.homeScore, awayScore: f.awayScore, status: "completed", date: f.date, time: f.time || null };
    if (W.renderMatchExtras && fx.id) {
      var stop = W.renderMatchExtras(ex, fx, "result");
      setTimeout(function () { var b = ex.querySelector(".wf-btn"); if (b && /see more/i.test(b.textContent)) b.click(); }, 60);
      return stop;
    }
    return null;
  }

  function statTile(label, value) { return el("div", { class: "wx-stat" }, [el("strong", { text: String(value) }), el("span", { text: label })]); }

  W.renderPlayerPage = function (root, pathname) {
    if (!root) return;
    root.innerHTML = "";
    root.classList.add("wx-player-page");
    var rest = String(pathname || "").replace(/^.*\/player\/?/, "");
    var m = rest.match(/^(\d+)/), byName = rest.match(/^find\/(.+)$/);
    root.appendChild(el("p", { class: "wx-muted", text: "Loading player…" }));

    var idPromise = m ? Promise.resolve(+m[1]) : byName ? load.players().then(function (list) {
      var q = norm(decodeURIComponent(byName[1]));
      var hit = list.filter(function (p) { return norm(p.name) === q; })[0] || list.filter(function (p) { return norm(p.name).indexOf(q) >= 0; })[0];
      return hit ? hit.id : null;
    }) : Promise.resolve(null);

    idPromise.then(function (id) {
      if (!id) throw new Error("not found");
      return api("/player_profile.php?id=" + id);
    }).then(function (j) {
      var p = j.data; root.innerHTML = "";
      document.title = p.name + " | " + brandName();
      var photo = p.photo ? el("img", { src: p.photo, alt: p.name, class: "wx-photo" }) :
        el("div", { class: "wx-photo wx-initials", "aria-hidden": "true", text: p.name.split(/\s+/).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase() });
      var facts = [];
      if (p.position) facts.push(["Position", p.position]);
      if (p.number) facts.push(["Shirt number", "#" + p.number]);
      if (p.age) facts.push(["Age", p.age]);
      if (p.nationality) facts.push(["Nationality", p.nationality]);
      if (p.height) facts.push(["Height", p.height]);
      if (p.preferredFoot) facts.push(["Preferred foot", p.preferredFoot]);
      if (p.division) facts.push(["Division", p.division]);

      root.appendChild(el("nav", { class: "wx-crumbs" }, [internalLink("/", "Home"), " / ", internalLink("/squad", "Players"), " / ", el("span", { text: p.name })]));
      root.appendChild(el("section", { class: "wx-hero" }, [
        photo,
        el("div", null, [
          el("h1", { text: p.name }),
          p.teamName ? el("p", { class: "wx-team" }, [
            window.__wcnlLogo ? el("span", { class: "wx-mini-logo" }, [p.teamLogo ? el("img", { src: p.teamLogo, alt: "" }) : null]) : null,
            teamLink(p.teamName)
          ]) : null,
          el("dl", { class: "wx-facts" }, facts.reduce(function (a, f) { a.push(el("dt", { text: f[0] }), el("dd", { text: String(f[1]) })); return a; }, []))
        ])
      ]));
      var s = p.stats || {};
      var tiles = [statTile("Appearances", s.appearances || 0), statTile("Goals", s.goals || 0), statTile("Assists", s.assists || 0),
        statTile("Yellow cards", s.yellowCards || 0), statTile("Red cards", s.redCards || 0)];
      if (/keeper/i.test(p.position || "") || s.cleanSheets) tiles.push(statTile("Clean sheets", s.cleanSheets || 0));
      if (s.appearances) tiles.push(statTile("Goals per game", (s.goals / s.appearances).toFixed(2)));
      root.appendChild(el("section", null, [el("h2", { text: "Season stats" }), el("div", { class: "wx-stats" }, tiles)]));
      if (p.bio) root.appendChild(el("section", null, [el("h2", { text: "About" }), el("p", { text: p.bio })]));
      var formById = {}; (p.teamForm || []).forEach(function (g) { if (g.id) formById[g.id] = g; });
      if (p.recentGoals && p.recentGoals.length) {
        var rgs = p.recentGoals.slice().sort(function (x, y) { return String(y.date).localeCompare(String(x.date)) || (x.minute - y.minute); });
        root.appendChild(pagedBox("Recent goals", rgs.length + (rgs.length === 1 ? " goal" : " goals"), rgs, function (g) {
          var f = formById[g.fixtureId] || g;
          return resultRow(f, p, { minute: g.minute, fixtureId: g.fixtureId });
        }));
      }
      if (p.teamForm && p.teamForm.length) {
        var tfs = p.teamForm.slice().sort(function (x, y) { return String(y.date).localeCompare(String(x.date)) || ((y.id || 0) - (x.id || 0)); });
        var rec = { W: 0, D: 0, L: 0 }; tfs.forEach(function (g) { if (g.result) rec[g.result]++; });
        root.appendChild(pagedBox(p.teamName + " recent results", rec.W + "W " + rec.D + "D " + rec.L + "L", tfs, function (g) { return resultRow(g, p, {}); },
          tfs.slice(0, 5).map(function (g) { return g.result; }).filter(Boolean)));
      }
      var share = location.href;
      root.appendChild(el("p", { class: "wx-share" }, ["Share: ",
        el("a", { class: "wx-link", target: "_blank", rel: "noopener noreferrer", href: "https://wa.me/?text=" + encodeURIComponent(p.name + " (" + (p.teamName || brandName()) + ") " + share), text: "WhatsApp" }), " · ",
        el("a", { class: "wx-link", target: "_blank", rel: "noopener noreferrer", href: "https://twitter.com/intent/tweet?text=" + encodeURIComponent(p.name + " #" + (W.brand ? W.brand().short_name : "WCNL")) + "&url=" + encodeURIComponent(share), text: "X" })
      ]));
    }).catch(function () {
      root.innerHTML = "";
      root.appendChild(el("h1", { text: "Player not found" }));
      root.appendChild(el("p", null, ["We couldn't find that player. Browse the ", internalLink("/squad", "players list"), " instead."]));
    });
  };

  // =====================================================================
  // Assistant
  // =====================================================================
  var STOP = { the: 1, a: 1, an: 1, is: 1, are: 1, of: 1, to: 1, in: 1, on: 1, for: 1, and: 1, who: 1, what: 1, when: 1, where: 1, how: 1, me: 1, i: 1, do: 1, does: 1, did: 1, can: 1, you: 1, my: 1, about: 1, tell: 1, please: 1, show: 1, with: 1, at: 1, it: 1, this: 1, that: 1, there: 1, team: 1, fc: 1, club: 1, which: 1, will: 1, be: 1 };
  function tokens(s) { return norm(s).split(" ").filter(function (w) { return w && !STOP[w]; }); }
  function has(q, words) { return words.some(function (w) { return (" " + q + " ").indexOf(" " + w + " ") >= 0 || (w.indexOf(" ") > 0 && q.indexOf(w) >= 0); }); }

  function findTeam(q, teams) {
    var best = null, bestLen = 0;
    teams.forEach(function (t) {
      var n = norm(t.name);
      if (!n) return;
      if (q.indexOf(n) >= 0 && n.length > bestLen) { best = t; bestLen = n.length + 100; return; }
      // distinctive words (skip generic club words)
      n.split(" ").forEach(function (w) {
        if (w.length < 4 || /^(united|city|stars|rangers|fc|sc|club|town|athletic|sports|academy|youth|football)$/.test(w)) return;
        if ((" " + q + " ").indexOf(" " + w + " ") >= 0 && w.length > bestLen) { best = t; bestLen = w.length; }
      });
    });
    return best;
  }
  function findPlayer(q, players) {
    var best = null, score = 0;
    players.forEach(function (p) {
      var n = norm(p.name); if (!n) return;
      if (q.indexOf(n) >= 0 && n.length + 100 > score) { best = p; score = n.length + 100; return; }
      var parts = n.split(" ").filter(function (w) { return w.length >= 4; });
      var hit = parts.filter(function (w) { return (" " + q + " ").indexOf(" " + w + " ") >= 0; });
      if (hit.length && parts.length && hit.length === parts.length && hit.join("").length > score) { best = p; score = hit.join("").length; }
    });
    return best;
  }
  function matchFaq(q, faqs) {
    var qt = tokens(q), best = null, bestScore = 0;
    (faqs || []).forEach(function (f) {
      var kw = String(f.keywords || "").split(",").map(norm).filter(Boolean);
      var ft = tokens(f.question);
      var s = 0;
      kw.forEach(function (k) { if ((" " + q + " ").indexOf(" " + k + " ") >= 0 || q.indexOf(k) >= 0 && k.length > 4) s += 3; });
      ft.forEach(function (w) { if (qt.indexOf(w) >= 0) s += 1; });
      var ratio = ft.length ? s / ft.length : 0;
      if (norm(f.question) === q) s += 10;
      if ((s >= 3 || ratio >= 0.6) && s > bestScore) { best = f; bestScore = s; }
    });
    return best;
  }
  function sameTeam(f, t) {
    var h = f.homeTeam && f.homeTeam.id != null ? f.homeTeam.id : f.home_team_id, a = f.awayTeam && f.awayTeam.id != null ? f.awayTeam.id : f.away_team_id;
    if (t.id != null && (h === t.id || a === t.id)) return true;
    var n = norm(t.name);
    return norm(f.homeTeam && f.homeTeam.name || f.homeTeam) === n || norm(f.awayTeam && f.awayTeam.name || f.awayTeam) === n;
  }
  function tableRow(st, t) { var r = (W.rankStandings ? W.rankStandings(st) : st); return r.filter(function (x) { return x.id === t.id || norm(x.name) === norm(t.name); })[0]; }
  function ordinal(n) { var s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }

  function answer(raw, cfgA) {
    var q = norm(raw);
    var reply = function (nodes) { return Promise.resolve(Array.isArray(nodes) ? nodes : [nodes]); };
    if (!q) return reply("Ask me something about the league.");
    if (/^(hi|hello|hey|habari|jambo|good (morning|afternoon|evening))\b/.test(q) && q.split(" ").length <= 3) return reply(cfgA.greeting || "Hi! How can I help?");
    if (/\b(thanks|thank you|asante)\b/.test(q)) return reply("You're welcome! ⚽");

    var faq = matchFaq(q, cfgA.faqs);
    var wantsTable = has(q, ["table", "standings", "standing", "position", "top of", "leading", "leader", "leaders", "first place", "rank", "ranked", "points", "bottom", "last place", "relegation"]);
    var wantsNext = has(q, ["next", "upcoming", "fixture", "fixtures", "when", "schedule", "kick off", "kickoff", "play next", "playing"]);
    var wantsResult = has(q, ["result", "results", "score", "scores", "last match", "last game", "won", "win", "lost", "lose", "beat", "draw", "drew", "final score"]);
    var wantsScorer = has(q, ["top scorer", "top scorers", "most goals", "golden boot", "scorer", "scorers", "goals"]);
    var wantsNews = has(q, ["news", "latest news", "announcement", "announcements", "update", "updates", "headline"]);
    var wantsTeams = has(q, ["how many teams", "list of teams", "all teams", "which teams", "teams in"]);
    var wantsVenue = has(q, ["where", "venue", "stadium", "ground", "pitch", "location"]);
    var wantsContact = has(q, ["contact", "email", "phone", "call", "reach you", "complain", "complaint"]);

    if (faq && !(wantsTable || wantsNext || wantsResult || wantsScorer)) return reply(faq.answer);

    return Promise.all([load.teams().catch(function () { return []; }), load.players().catch(function () { return []; })]).then(function (base) {
      var teams = base[0], players = base[1];
      var team = findTeam(q, teams);
      var player = !team || /\bplayer\b/.test(q) ? findPlayer(q, players) : findPlayer(q, players);
      if (player && team && norm(player.teamName) !== norm(team.name) && norm(team.name).indexOf(norm(player.name)) < 0) {
        // the question mentions both; prefer the player if their full name is present
        if (q.indexOf(norm(player.name)) < 0) player = null;
      }

      // ----- player questions -----
      if (player && !wantsTable && !wantsNext) {
        return api("/player_profile.php?id=" + player.id).then(function (j) {
          var p = j.data, s = p.stats || {};
          return [el("span", null, [playerLink(p), " plays " + (p.position ? "as a " + p.position.toLowerCase() + " " : "") + "for ", teamLink(p.teamName || "their team"), "."]),
            "Season: " + (s.appearances || 0) + " appearances, " + (s.goals || 0) + " goals, " + (s.assists || 0) + " assists" + ((s.yellowCards || s.redCards) ? ", " + (s.yellowCards || 0) + " yellow / " + (s.redCards || 0) + " red cards." : "."),
            el("span", null, ["Full profile: ", playerLink(p)])];
        }).catch(function () { return [el("span", null, ["Here's ", playerLink(player), " (" + (player.teamName || "") + ")."])]; });
      }

      // ----- top scorers -----
      if (wantsScorer && !team) {
        return load.scorers().then(function (list) {
          if (!list.length) return ["No scorer stats have been published yet."];
          var top = list.slice(0, 5);
          return [el("span", null, [playerLink(top[0]), " leads the scoring with " + top[0].goals + " goal" + (top[0].goals === 1 ? "" : "s") + " for ", teamLink(top[0].teamName), "."]),
            el("ol", { class: "wx-ol" }, top.map(function (p) { return el("li", null, [playerLink(p), " (", teamLink(p.teamName), ") " + p.goals]); })),
            internalLink("/stats", "See all stats")];
        });
      }

      // ----- standings -----
      if (wantsTable) {
        return load.standings().then(function (st) {
          if (!st.length) return ["The league table hasn't been published yet."];
          var ranked = W.rankStandings ? W.rankStandings(st) : st;
          if (team) {
            var r = tableRow(st, team);
            if (!r) return [el("span", null, [teamLink(team.name), " isn't in the current table."])];
            return [el("span", null, [teamLink(team.name), " " + (r.played ? "are " + ordinal(r.position) + (r.division ? " in " + r.division : "") + " with " + r.points + " points from " + r.played + " games (W" + r.wins + " D" + r.draws + " L" + r.losses + ", GD " + (r.goalDifference > 0 ? "+" : "") + r.goalDifference + ")." : "haven't played a league game yet.")]),
              internalLink("/standings", "Full table")];
          }
          var divs = {}; ranked.forEach(function (r) { var d = r.division || "League"; (divs[d] = divs[d] || []).push(r); });
          var out = [];
          Object.keys(divs).slice(0, 3).forEach(function (d) {
            var rows = divs[d], lead = rows[0];
            if (has(q, ["bottom", "last place", "relegation"])) lead = rows[rows.length - 1];
            out.push(el("span", null, [el("strong", { text: d + ": " }), teamLink(lead.name), lead.played ? " (" + lead.points + " pts from " + lead.played + ")" : " (no games played yet)"]));
            out.push(el("ol", { class: "wx-ol" }, rows.slice(0, 5).map(function (r) { return el("li", null, [teamLink(r.name), " – " + r.points + " pts"]); })));
          });
          out.push(internalLink("/standings", "Full table"));
          return out;
        });
      }

      // ----- results -----
      if (wantsResult) {
        return load.results().then(function (rs) {
          rs = rs.filter(function (f) { return f.homeScore != null && f.awayScore != null; });
          if (team) rs = rs.filter(function (f) { return sameTeam(f, team); });
          if (!rs.length) return [team ? el("span", null, ["No results yet for ", teamLink(team.name), "."]) : "No results have been published yet."];
          var head = team ? (function () {
            var f = rs[0], hn = f.homeTeam && f.homeTeam.name || f.homeTeam;
            var home = (f.homeTeam && f.homeTeam.id != null && f.homeTeam.id === team.id) || norm(hn) === norm(team.name);
            var us = home ? f.homeScore : f.awayScore, them = home ? f.awayScore : f.homeScore;
            var word = us > them ? "won" : us < them ? "lost" : "drew";
            return el("span", null, [teamLink(team.name), " " + word + " their last game (" + fmtDate(f.date) + "): ", scoreLine(f)]);
          })() : "Latest results:";
          return [head, el("ul", { class: "wx-ul" }, rs.slice(team ? 1 : 0, team ? 5 : 6).map(function (f) { return el("li", null, [scoreLine(f), el("small", { class: "wx-muted", text: " " + fmtDate(f.date) })]); })),
            internalLink("/fixtures", "All fixtures & results")];
        });
      }

      // ----- fixtures / venue -----
      if (wantsNext || wantsVenue || (team && !faq)) {
        return Promise.all([load.upcoming(), load.standings().catch(function () { return []; })]).then(function (res) {
          var up = res[0];
          if (team) up = up.filter(function (f) { return sameTeam(f, team); });
          if (team && !wantsNext && !wantsVenue) {
            var r = tableRow(res[1], team), nf = up[0];
            return [el("span", null, [teamLink(team.name), (team.division ? " play in " + team.division : "") + (r && r.played ? ", currently " + ordinal(r.position) + " with " + r.points + " points." : ".")]),
              nf ? el("span", null, ["Next match: ", fixLine(nf)]) : "No upcoming fixture published.",
              el("span", null, ["Team portal: ", teamLink(team.name)])];
          }
          if (!up.length) return [team ? el("span", null, ["No upcoming fixtures for ", teamLink(team.name), " yet."]) : "No upcoming fixtures have been published yet."];
          var first = up[0];
          var lead = wantsVenue && first.venue ? el("span", null, ["The next " + (team ? team.name + " " : "") + "match is at " + first.venue + ": ", fixLine(first)]) : el("span", null, ["Next up: ", fixLine(first)]);
          return [lead, up.length > 1 ? el("ul", { class: "wx-ul" }, up.slice(1, 5).map(function (f) { return el("li", null, [fixLine(f)]); })) : null, internalLink("/fixtures", "All fixtures")].filter(Boolean);
        });
      }

      // ----- news -----
      if (wantsNews) {
        return load.news().then(function (ns) {
          if (!ns.length) return ["No news has been posted yet."];
          return ["Latest news:", el("ul", { class: "wx-ul" }, ns.slice(0, 5).map(function (n) { return el("li", null, [internalLink("/news/" + n.id, n.title)]); }))];
        });
      }
      if (wantsTeams) {
        var byDiv = {}; teams.forEach(function (t) { var d = t.division || "Unassigned"; (byDiv[d] = byDiv[d] || []).push(t); });
        return [teams.length + " teams are registered" + (Object.keys(byDiv).length > 1 ? " across " + Object.keys(byDiv).length + " divisions" : "") + ".",
          el("ul", { class: "wx-ul" }, Object.keys(byDiv).map(function (d) { return el("li", null, [el("strong", { text: d + ": " })].concat(byDiv[d].reduce(function (a, t, i) { if (i) a.push(", "); a.push(teamLink(t.name)); return a; }, []))); })),
          internalLink("/teams", "All teams")];
      }
      if (faq) return [faq.answer];
      if (wantsContact) return [cfgA.contact_text || "You can reach us through the Contact page.", internalLink("/contact", "Contact page")];
      return ["Sorry, I couldn't find an answer to that in the site's data.", cfgA.contact_text ? cfgA.contact_text : "", internalLink("/contact", "Contact us")].filter(Boolean);
    }).catch(function () { return ["I couldn't reach the league data just now. Please try again in a moment."]; });
  }
  W.assistantAnswer = answer;
  W.ui = { el: el, norm: norm, fmtDate: fmtDate, teamLink: teamLink, internalLink: internalLink, playerLink: playerLink, scoreLine: scoreLine, fixLine: fixLine, api: api, brandName: brandName };
  var convo = { team: null, teams: [], player: null, intent: null };

  function startAssistant(cfgA) {
    if (!cfgA || cfgA.enabled === false || document.querySelector(".wx-chat-root")) return;
    var root = el("div", { class: "wx-chat-root" });
    var log = el("div", { class: "wx-log", role: "log", "aria-live": "polite" });
    var input = el("input", { class: "wx-input", type: "text", placeholder: "Ask about fixtures, teams, players…", "aria-label": "Ask a question", maxlength: "300" });
    var panel = el("section", { class: "wx-panel", role: "dialog", "aria-label": cfgA.name || "Assistant", hidden: "" }, [
      el("header", { class: "wx-head" }, [el("strong", { text: cfgA.name || "Assistant" }), el("button", { type: "button", class: "wx-x", "aria-label": "Close", text: "×", onclick: toggle })]),
      log,
      el("form", { class: "wx-form", onsubmit: function (e) { e.preventDefault(); ask(input.value); } }, [input, el("button", { type: "submit", class: "wx-send", text: "Send" })])
    ]);
    var fab = el("button", { type: "button", class: "wx-fab", "aria-label": "Open " + (cfgA.name || "assistant"), "aria-expanded": "false", onclick: toggle }, [
      el("span", { "aria-hidden": "true", text: "💬" }), el("span", { class: "wx-fab-label", text: "Ask us" })]);
    root.appendChild(panel); root.appendChild(fab); document.body.appendChild(root);
    var started = false;
    function msg(who, nodes) {
      var b = el("div", { class: "wx-msg wx-" + who });
      (Array.isArray(nodes) ? nodes : [nodes]).forEach(function (n) { if (n == null || n === "") return; b.appendChild(typeof n === "string" ? el("p", { text: n }) : el("div", null, [n])); });
      log.appendChild(b); log.scrollTop = log.scrollHeight; return b;
    }
    function chips() {
      var s = (cfgA.suggestions && cfgA.suggestions.length ? cfgA.suggestions : ["Who is top of the table?", "When is the next match?", "Who is the top scorer?", "Latest results"]);
      var row = el("div", { class: "wx-chips" }, s.map(function (t) { return el("button", { type: "button", class: "wx-chip", text: t, onclick: function () { ask(t); } }); }));
      log.appendChild(row);
    }
    function ask(text) {
      text = String(text || "").trim(); if (!text) return;
      input.value = ""; msg("user", text);
      var pending = msg("bot", "…");
      var run = W.brain ? W.brain.answer(text, cfgA, convo) : answer(text, cfgA);
      Promise.resolve(run).then(function (res) {
        pending.remove();
        var nodes = res && res.nodes ? res.nodes : res;
        msg("bot", nodes);
        if (res && res.followups && res.followups.length) {
          log.appendChild(el("div", { class: "wx-chips" }, res.followups.slice(0, 4).map(function (t) { return el("button", { type: "button", class: "wx-chip", text: t, onclick: function () { ask(t); } }); })));
          log.scrollTop = log.scrollHeight;
        }
      }).catch(function () { pending.remove(); msg("bot", "Sorry, something went wrong. Please try again."); });
    }
    function toggle() {
      var open = panel.hidden; panel.hidden = !open; fab.setAttribute("aria-expanded", String(open));
      if (open) {
        if (!started) { started = true; msg("bot", cfgA.greeting || "Hi! How can I help?"); chips(); load.teams().catch(function () {}); load.players().catch(function () {}); }
        setTimeout(function () { input.focus(); }, 30);
      }
    }
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) toggle(); });
  }

  var css = [
    ".wx-link{color:#4169E1;text-decoration:none;text-underline-offset:2px}.wx-muted{color:#6b7280}",
    ".wx-player-page{max-width:960px;margin:0 auto;padding:96px 16px 48px;display:grid;gap:28px;color:inherit}",
    ".wx-crumbs{font-size:14px;color:#6b7280}",
    ".wx-hero{display:grid;grid-template-columns:auto 1fr;gap:24px;align-items:center}",
    ".wx-photo{width:144px;height:144px;border-radius:20px;object-fit:cover;background:#4169E1}",
    ".wx-initials{display:flex;align-items:center;justify-content:center;color:#FFDF00;font-size:48px;font-weight:800}",
    ".wx-hero h1{font-size:clamp(28px,5vw,44px);margin:0 0 6px;line-height:1.1;font-weight:800}",
    ".wx-team{display:flex;align-items:center;gap:8px;font-size:18px;margin:0 0 12px}",
    ".wx-mini-logo img{width:24px;height:24px;object-fit:contain;border-radius:50%}",
    ".wx-facts{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px 16px;margin:0}",
    ".wx-facts dt{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#6b7280}.wx-facts dd{margin:0;font-weight:600}",
    ".wx-player-page h2{font-size:20px;font-weight:700;margin:0 0 12px}",
    ".wx-stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:12px}",
    ".wx-stat{border:1px solid #e5e7eb;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:2px;background:#fff}",
    ".wx-stat strong{font-size:28px;color:#4169E1;line-height:1}.wx-stat span{font-size:13px;color:#6b7280}",
    ".wx-list{list-style:none;padding:0;margin:0;display:grid;gap:8px}.wx-list li{border-bottom:1px solid #e5e7eb;padding-bottom:8px}",
    ".wxr-box{border:1px solid #e5e7eb;border-top:3px solid #c9a227;border-radius:14px;background:#fff;padding:18px;box-shadow:0 1px 3px rgba(10,31,68,.06)}",
    ".wxr-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}.wxr-head h2{margin:0!important}",
    ".wxr-headr{display:flex;align-items:center;gap:10px}.wxr-sub{font-size:13px;color:#6b7280;font-weight:600}",
    ".wxr-form{display:inline-flex;gap:3px}.wxr-form i,.wxr-res{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:6px;font-style:normal;font-size:12px;font-weight:700;color:#fff}",
    ".wxr-W{background:#16a34a}.wxr-D{background:#9ca3af}.wxr-L{background:#dc2626}",
    ".wxr-list{display:grid;gap:10px}",
    ".wxr-row{border:1px solid #eef0f4;border-left:4px solid #cbd5e1;border-radius:10px;background:#fafbfc;overflow:hidden}.wxr-row-W{border-left-color:#16a34a}.wxr-row-D{border-left-color:#9ca3af}.wxr-row-L{border-left-color:#dc2626}",
    ".wxr-main{display:grid;gap:8px;padding:12px 14px}",
    ".wxr-meta{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:12px;color:#6b7280}.wxr-comp{padding:2px 8px;border-radius:999px;background:#eef2ff;color:#0a1f44;font-weight:600}",
    ".wxr-min{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:22px;padding:0 6px;border-radius:6px;background:#0a1f44;color:#e9c84a;font-weight:700}",
    ".wxr-line{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;font-size:15px;font-weight:600}",
    ".wxr-team{display:flex;align-items:center;gap:8px;min-width:0}.wxr-team .wx-link{color:inherit;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wxr-home{justify-content:flex-end;text-align:right}",
    ".wxr-score{padding:4px 12px;border-radius:8px;background:#0a1f44;color:#fff;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".wxr-actions{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}",
    ".wxr-chips{display:inline-flex;flex-wrap:wrap;gap:6px}.wxr-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:600;background:#f1f5f9;color:#0f172a}",
    ".wxr-g{background:#dcfce7;color:#166534}.wxr-a{background:#e0e7ff;color:#3730a3}.wxr-y{background:#fef9c3;color:#854d0e}.wxr-r{background:#fee2e2;color:#991b1b}",
    ".wxr-card{display:inline-block;width:8px;height:11px;border-radius:2px;background:#facc15}.wxr-r .wxr-card{background:#dc2626}",
    ".wxr-see,.wxr-more{border:1px solid #0a1f44;background:#0a1f44;color:#fff;border-radius:999px;padding:6px 14px;font-weight:600;font-size:13px;cursor:pointer}",
    ".wxr-see[aria-expanded=true]{background:#fff;color:#0a1f44}.wxr-see:hover,.wxr-more:hover{border-color:#c9a227}",
    ".wxr-foot{display:flex;justify-content:center;margin-top:12px}.wxr-more{background:#fff;color:#0a1f44;padding:8px 18px}.wxr-more[hidden]{display:none}",
    ".wxr-panel{border-top:1px dashed #d6dbe4;padding:16px;background:#fff;display:grid;gap:14px;animation:wxrIn .2s ease}@keyframes wxrIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1}}",
    ".wxr-board{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;padding:16px;border-radius:12px;background:linear-gradient(135deg,#0a1f44,#163a74);color:#fff}",
    ".wxr-board .wx-link{color:#fff;font-weight:700;text-align:center}.wxr-side{display:flex;flex-direction:column;align-items:center;gap:8px;min-width:0}",
    ".wxr-mid{display:flex;flex-direction:column;align-items:center;gap:2px;text-align:center}.wxr-mid b{font-size:34px;line-height:1;color:#e9c84a}.wxr-mid span{font-size:12px;letter-spacing:.12em;text-transform:uppercase}.wxr-mid small{font-size:12px;opacity:.8}",
    ".wxr-verdict{margin:0;text-align:center;font-weight:700;padding:6px;border-radius:8px}.wxr-vW{background:#dcfce7;color:#166534}.wxr-vD{background:#f1f5f9;color:#334155}.wxr-vL{background:#fee2e2;color:#991b1b}",
    ".wxr-me{display:flex;align-items:center;gap:12px;padding:12px;border-radius:12px;border:1px solid #f1e3b0;background:#fffbeb}",
    ".wxr-me-t{display:grid;gap:4px;flex:1;min-width:0}.wxr-me-t span{font-size:13px;color:#6b7280}",
    ".wxr-rate{display:flex;flex-direction:column;align-items:center;padding:6px 12px;border-radius:10px;background:#0a1f44;color:#e9c84a}.wxr-rate b{font-size:22px;line-height:1}.wxr-rate span{font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:#fff;opacity:.8}",
    ".wxr-panel{grid-template-columns:minmax(0,1fr)}.wxr-panel>*{min-width:0}.wxr-board{grid-template-columns:minmax(0,1fr) minmax(0,auto) minmax(0,1fr)}.wxr-board .wx-link{overflow-wrap:break-word;hyphens:auto}.wxr-mid small{max-width:220px}",
    "@media(max-width:600px){.wxr-line{grid-template-columns:1fr;gap:6px;justify-items:center;text-align:center}.wxr-team,.wxr-home{justify-content:center;text-align:center;max-width:100%}.wxr-home{flex-direction:row-reverse}.wxr-score{justify-self:center}.wxr-meta{justify-content:center}.wxr-actions{justify-content:center}.wxr-mid b{font-size:26px}.wxr-panel{padding:12px 10px;gap:10px}.wxr-board{gap:6px;padding:12px 8px}.wxr-board .wx-link{font-size:13px;line-height:1.25}.wxr-side img,.wxr-side .wcnl-crest,.wxr-side>:first-child{width:40px!important;height:40px!important;min-width:40px!important;font-size:12px!important}.wxr-side>:first-child img{width:100%!important;height:100%!important}.wxr-mid small{max-width:96px;font-size:11px}.wxr-mid span{font-size:10px;letter-spacing:.08em}.wxr-me{flex-wrap:wrap;gap:10px}.wxr-me-t{flex:1 1 150px}.wxr-me-t strong{overflow-wrap:break-word}.wxr-rate{flex-direction:row;gap:8px;margin-left:auto}}",
    "html.dark .wxr-box,html.dark .wxr-panel{background:#111827;border-color:#1f2937}html.dark .wxr-row{background:#0f172a;border-color:#1f2937}html.dark .wxr-comp{background:#1e293b;color:#e5e7eb}",
    "html.dark .wxr-chip{background:#1f2937;color:#e5e7eb}html.dark .wxr-me{background:#1c1917;border-color:#78350f}html.dark .wxr-more,html.dark .wxr-see[aria-expanded=true]{background:#111827;color:#e9c84a;border-color:#c9a227}",
    ".wx-min{display:inline-block;min-width:38px;font-weight:700;color:#4169E1}",
    "@media (max-width:600px){.wx-hero{grid-template-columns:1fr}.wx-photo{width:112px;height:112px}}",
    ".wx-chat-root{position:fixed;right:16px;bottom:16px;z-index:61;font-family:inherit}",
    ".wx-fab{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:999px;border:2px solid #FFDF00;background:#002366;color:#fff;font-weight:600;font-size:14px;box-shadow:0 8px 24px rgba(0,0,0,.25);cursor:pointer}",
    ".wx-fab:focus-visible{outline:3px solid #FFDF00;outline-offset:2px}",
    ".wx-panel{position:absolute;right:0;bottom:56px;width:min(380px,calc(100vw - 32px));height:min(560px,calc(calc(var(--wvh,1vh)*100) - 100px));display:flex;flex-direction:column;background:#fff;color:#111827;border:1px solid #e5e7eb;border-radius:16px;box-shadow:0 20px 50px rgba(0,0,0,.3);overflow:hidden;text-align:left}",
    ".wx-panel[hidden]{display:none}",
    ".wx-head{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;background:#002366;color:#FFDF00}",
    ".wx-x{background:none;border:0;color:#fff;font-size:24px;line-height:1;cursor:pointer}",
    ".wx-log{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:8px;font-size:14px;line-height:1.45}",
    ".wx-msg{max-width:88%;padding:8px 12px;border-radius:14px}.wx-msg p{margin:0 0 4px}.wx-msg p:last-child{margin:0}.wx-msg>div{margin:2px 0}",
    ".wx-bot{background:#f3f4f6;align-self:flex-start;border-bottom-left-radius:4px}",
    ".wx-user{background:#4169E1;color:#fff;align-self:flex-end;border-bottom-right-radius:4px}",
    ".wx-ol,.wx-ul{margin:4px 0;padding-left:20px}",
    ".wx-chips{display:flex;flex-wrap:wrap;gap:6px}",
    ".wx-typing{display:inline-flex;gap:4px;padding:4px 0}.wx-typing i{width:6px;height:6px;border-radius:50%;background:#9ca3af;animation:wxb 1s infinite ease-in-out}.wx-typing i:nth-child(2){animation-delay:.15s}.wx-typing i:nth-child(3){animation-delay:.3s}@keyframes wxb{0%,80%,100%{opacity:.3;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}",
    ".wx-tbl{border-collapse:collapse;font-size:13px;margin:4px 0}.wx-tbl td,.wx-tbl th{padding:2px 6px;text-align:left}.wx-tbl th{color:#6b7280;font-weight:600;font-size:11px;text-transform:uppercase}",
    ".wx-chip{border:1px solid #c7d2fe;background:#eef2ff;color:#1e3a8a;border-radius:999px;padding:5px 10px;font-size:12px;cursor:pointer}",
    ".wx-form{display:flex;gap:6px;padding:10px;border-top:1px solid #e5e7eb}",
    ".wx-input{flex:1;padding:9px 12px;border:1px solid #d1d5db;border-radius:10px;font-size:14px;color:#111827;background:#fff}",
    ".wx-send{padding:8px 14px;border:0;border-radius:10px;background:#4169E1;color:#fff;font-weight:600;cursor:pointer}",
    "@media (max-width:480px){.wx-fab-label{display:none}.wx-chat-root{right:12px;bottom:12px}}",
    "@media print{.wx-chat-root{display:none}}"
  ].join("");

  function boot() {
    var s = document.createElement("style"); s.setAttribute("data-wcnl", "public-extras"); s.textContent = css; document.head.appendChild(s);
    var ready = W.extrasReady || Promise.resolve(null);
    ready.then(function (d) {
      var a = (d && d.assistant) || { enabled: true, name: "Conference Assistant", greeting: "Hi! Ask me about fixtures, results, standings, teams, players or news.", faqs: [] };
      startAssistant(a);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();

/* Floating buttons ("Follow your team" star and the assistant chat) tuck away while scrolling down
   and pop back in when the visitor scrolls up or stops scrolling (added 2026-12-13). */
(function () {
  if (window.__wcnlFabScroll) return; window.__wcnlFabScroll = 1;
  var css = ".wfz-root,.wx-chat-root{transition:transform .32s cubic-bezier(.2,.8,.2,1),opacity .25s ease;will-change:transform}" +
    "html.wcnl-fab-away .wfz-root:not(:has([aria-expanded=true])){transform:translateY(calc(100% + 28px)) scale(.85);opacity:0;pointer-events:none}" +
    "html.wcnl-fab-away .wx-chat-root:not(:has([aria-expanded=true])){transform:translateY(calc(100% + 28px)) scale(.85);opacity:0;pointer-events:none}" +
    "@keyframes wcnlFabPop{0%{transform:translateY(16px) scale(.85);opacity:0}70%{transform:translateY(-4px) scale(1.04);opacity:1}100%{transform:none;opacity:1}}" +
    "html.wcnl-fab-pop .wfz-root,html.wcnl-fab-pop .wx-chat-root{animation:wcnlFabPop .38s ease-out}" +
    "@media (prefers-reduced-motion:reduce){.wfz-root,.wx-chat-root{transition:none}html.wcnl-fab-pop .wfz-root,html.wcnl-fab-pop .wx-chat-root{animation:none}}";
  var st = document.createElement("style"); st.id = "wcnl-fab-scroll"; st.textContent = css; (document.head || document.documentElement).appendChild(st);
  var root = document.documentElement, lastY = window.scrollY || 0, idle = null, away = false;
  function show() {
    if (!away) return; away = false; root.classList.remove("wcnl-fab-away");
    root.classList.add("wcnl-fab-pop"); setTimeout(function () { root.classList.remove("wcnl-fab-pop"); }, 420);
  }
  window.addEventListener("scroll", function () {
    var y = window.scrollY || 0, dy = y - lastY; lastY = y;
    if (dy > 6 && y > 120 && !away) { away = true; root.classList.add("wcnl-fab-away"); }
    else if (dy < -6) show();
    clearTimeout(idle); idle = setTimeout(show, 900);   // pop back once scrolling stops
  }, { passive: true });
})();
