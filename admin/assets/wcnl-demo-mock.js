/* WCNL DEMO ONLY: fakes the PHP API with sample data so the static GitHub Pages preview can be browsed.
   Not part of the production build. Every name, score and date below is made up. */
(function () {
  var TEAMS = ["Rapudo Saints", "Riverside United FC", "Kisumu Stars", "Lakeside Rangers", "Westend Warriors", "Highland Eagles"];
  var DIV = "Premier Division";
  function iso(n) { var d = new Date(Date.now() + n * 864e5); return d.toISOString().slice(0, 10); }
  function svgLogo(c1, c2, t) { return "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 2 58 12v20c0 16-11 26-26 30C17 58 6 48 6 32V12z" fill="' + c1 + '"/><text x="32" y="40" font-family="Arial" font-weight="700" font-size="20" text-anchor="middle" fill="' + c2 + '">' + t + '</text></svg>'); }
  var LOGOS = [svgLogo("#c8102e", "#fff", "RS"), svgLogo("#0b3d91", "#FFDF00", "RU"), "", svgLogo("#006b3f", "#fff", "LR"), "", svgLogo("#5b2c83", "#fff", "HE")];
  var teams = TEAMS.map(function (n, i) {
    return { id: i + 1, name: n, shortName: n.slice(0, 3), logo: LOGOS[i], logo_url: LOGOS[i], primaryColor: "#4169E1", division: DIV, division_name: DIV,
      homeVenue: "Moi Stadium", home_venue_name: "Moi Stadium", founded: 1990 + i * 3, founded_year: 1990 + i * 3, manager: "Coach " + (i + 1), manager_name: "Coach " + (i + 1),
      playerCount: 18, player_count: 18, wins: 6 - i, draws: i % 3, losses: i, points: (6 - i) * 3 + (i % 3), status: "active", is_active: 1,
      description: n + " is a proud member of the WCNL.", slug: n.toLowerCase().replace(/\s+/g, "-").replace(/[^\w-]/g, "") };
  });
  function fx(id, h, a, day, st, hs, as) {
    var H = teams[h], A = teams[a];
    return { id: id, homeTeam: { id: H.id, name: H.name, logo: "" }, awayTeam: { id: A.id, name: A.name, logo: "" },
      home_team_id: H.id, away_team_id: A.id, home_team_name: H.name, away_team_name: A.name, home_team_logo: "", away_team_logo: "",
      date: iso(day), fixture_date: iso(day), time: "15:00", fixture_time: "15:00:00", venue: "Moi Stadium", venue_name: "Moi Stadium",
      division: DIV, division_name: DIV, referee: "J. Otieno", status: st, homeScore: hs, awayScore: as, home_score: hs, away_score: as };
  }
  var fixtures = [
    fx(101, 0, 1, 3, "scheduled", null, null), fx(102, 2, 3, 3, "scheduled", null, null), fx(103, 4, 5, 4, "scheduled", null, null),
    fx(104, 1, 2, 10, "scheduled", null, null), fx(105, 3, 0, 10, "scheduled", null, null), fx(106, 5, 4, 11, "scheduled", null, null),
    fx(91, 1, 0, -4, "completed", 1, 2), fx(92, 3, 2, -4, "completed", 2, 2), fx(93, 5, 4, -5, "completed", 0, 1),
    fx(81, 0, 2, -11, "completed", 3, 0), fx(82, 4, 1, -11, "completed", 1, 3), fx(83, 3, 5, -12, "completed", 2, 1)
  ];
  // today's games so the countdown, live clock and half-time break can be seen (times in the league time zone)
  var OFF = 3; try { var _sv = JSON.parse(localStorage.getItem("wcnl:demoExtras") || "null"); if (_sv && _sv.match && isFinite(+_sv.match.utc_offset)) OFF = +_sv.match.utc_offset; } catch (e) {}
  function today(id, h, a, minsFromNow) {
    var d = new Date(Math.floor((Date.now() + minsFromNow * 60000) / 60000) * 60000 + OFF * 3600000), f = fx(id, h, a, 0, "scheduled", null, null);
    var ds = d.toISOString().slice(0, 10), ts = d.toISOString().slice(11, 16);
    f.date = f.fixture_date = ds; f.time = ts; f.fixture_time = ts + ":00"; return f;
  }
  fixtures.unshift(today(111, 5, 0, 20), today(112, 1, 3, -31), today(113, 2, 4, -52));
  var D2 = ["Zawadi Youth", "Amani FC", "Bondo Lions"].map(function (n, i) { return { id: 20 + i, name: n, logo: "", division: "Division 1", group: null, played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, goalDifference: 0, points: 0, position: i + 1 }; });
  var standings = teams.map(function (t, i) {
    var p = t.wins + t.draws + t.losses;
    return { id: t.id, team_id: t.id, name: t.name, team_name: t.name, logo: "", division: DIV, group: null, played: p, matches_played: p, games_played: p,
      wins: t.wins, draws: t.draws, losses: t.losses, goalsFor: 20 - i * 2, goalsAgainst: 6 + i * 2, goals_for: 20 - i * 2, goals_against: 6 + i * 2,
      goalDifference: 14 - i * 4, goal_difference: 14 - i * 4, points: t.points, position: i + 1, form: "WWDLW", logo: t.logo };
  });
  standings = standings.reverse().concat(D2); // deliberately out of order: the site ranks them
  var players = [];
  teams.forEach(function (t) {
    var NAMES = [["Brian Otieno", "Kevin Mwangi", "Dennis Kiptoo", "Collins Wanjala"], ["Victor Ochieng", "Samuel Njoroge", "Eric Mutua", "Felix Owino"], ["George Kamau", "Allan Wekesa", "Moses Kibet", "Tony Onyango"],
      ["Patrick Odhiambo", "Ian Maina", "Joseph Rotich", "Mark Achieng"], ["Daniel Mbugua", "Stephen Okoth", "Paul Chege", "Henry Barasa"], ["Peter Kiprono", "John Omondi", "Martin Gitau", "Duncan Were"]][t.id - 1];
    NAMES.forEach(function (n, j) {
      players.push({ id: t.id * 10 + j, name: n, first_name: n.split(" ")[0], last_name: n.split(" ")[1], team: t.name, team_name: t.name, team_id: t.id, teamName: t.name,
        position: ["Goalkeeper", "Defender", "Midfielder", "Forward"][j], jersey_number: [1, 4, 8, 9][j], number: [1, 4, 8, 9][j], age: 19 + j + (t.id % 4), goals: j ? (j * 3 + t.id * 2) % 11 : 0, assists: j, status: "active", photo: "" });
    });
  });
  var news = [{ id: 1, title: "Matchday preview: title race heats up", slug: "matchday-preview", excerpt: "Sample news article for the demo.", content: "<p>Sample news article for the demo.</p>",
    image: "", featured_image: "", category: "News", published_at: iso(-1), date: iso(-1), created_at: iso(-1), author: "WCNL Media", status: "published" }];

  function byTeam(list, q) {
    var tid = +(q.get("team_id") || 0);
    return tid ? list.filter(function (f) { return f.home_team_id === tid || f.away_team_id === tid; }) : list;
  }
  function route(url, init) {
    var u = new URL(url, location.href), file = u.pathname.split("/").pop(), q = u.searchParams, act = q.get("action") || "list";
    var slug = q.get("slug"), id = +(q.get("id") || 0);
    switch (file) {
      case "auth.php":
        var user = { id: 1, username: "demo", email: "demo@example.com", full_name: "Demo Admin", role: "admin", access_role_key: "admin", allowed_sections: [], team_id: null, team_name: null };
        return act === "login" ? { success: true, user: user, token: "ZGVtbw==" } : { success: true, data: user, user: user, valid: true };
      case "teams.php":
        if (slug) return { success: true, data: teams.filter(function (t) { return t.slug === slug; })[0] || teams[0] };
        if (id) return { success: true, data: teams.filter(function (t) { return t.id === id; })[0] || teams[0] };
        return { success: true, data: teams };
      case "fixtures.php":
        if (id) return { success: true, data: fixtures.filter(function (f) { return f.id === id; })[0] };
        var type = q.get("type") || "all", list = byTeam(fixtures, q);
        if (type === "upcoming") list = list.filter(function (f) { return f.status !== "completed"; });
        if (type === "results") list = list.filter(function (f) { return f.status === "completed"; });
        var lim = +(q.get("limit") || 0);
        list = lim ? list.slice(0, lim) : list;
        if (/\/admin(\/|$)/.test(location.pathname)) list = list.map(function (f) { var c = {}; for (var k in f) c[k] = f[k]; c.homeTeam = f.homeTeam.name; c.awayTeam = f.awayTeam.name; return c; });
        return { success: true, data: list };
      case "standings.php": case "league_standings.php": case "league_table.php":
        return { success: true, data: standings, type: "league" };
      case "players.php":
        if (q.get("type") === "top_scorers") return { success: true, data: players.slice().sort(function (a, b) { return b.goals - a.goals; }).slice(0, +(q.get("limit") || 10)).map(function (p) { return { id: p.id, name: p.name, teamName: p.team, teamLogo: "", position: p.position, goals: p.goals, assists: p.assists, appearances: 8 }; }) };
        return { success: true, data: q.get("team_id") ? players.filter(function (p) { return p.team_id === +q.get("team_id"); }) : players };
      case "news.php": return { success: true, data: id ? news[0] : news };
      case "competitions.php": return { success: true, data: [{ id: 1, name: "WCNL Premier League 2026", type: "league", status: "active", season: "2026", teams_count: 6 }] };
      case "divisions.php": return { success: true, data: [{ id: 1, name: DIV }] };
      case "stats.php":
        return { success: true, data: { topScorers: players.slice(0, 5).map(function (p) { return { id: p.id, name: p.name, teamName: p.team, goals: p.goals, value: p.goals }; }), topAssists: [], players: players } };
      case "player_profile.php":
        if (q.get("action") === "list") return { success: true, data: players.map(function (p) { return { id: p.id, name: p.name, position: p.position, teamId: p.team_id, teamName: p.team }; }) };
        var pl = players.filter(function (p) { return p.id === id; })[0];
        if (!pl) return { success: false, message: "Player not found" };
        var tm = teams[pl.team_id - 1];
        return { success: true, data: { id: pl.id, name: pl.name, firstName: pl.first_name, lastName: pl.last_name, position: pl.position, number: pl.number, age: pl.age, nationality: "Kenya",
          photo: null, teamId: tm.id, teamName: tm.name, teamLogo: tm.logo, division: DIV, bio: null,
          stats: { appearances: 8, goals: pl.goals, assists: pl.assists, yellowCards: 1, redCards: 0, cleanSheets: pl.position === "Goalkeeper" ? 3 : 0 },
          recentGoals: pl.goals ? [{ minute: 34, date: iso(-4), homeTeam: teams[1].name, awayTeam: teams[0].name, homeScore: 1, awayScore: 2 }] : [],
          teamForm: fixtures.filter(function (f) { return f.status === "completed" && (f.home_team_id === tm.id || f.away_team_id === tm.id); }).map(function (f) { return { date: f.date, homeTeam: f.homeTeam.name, awayTeam: f.awayTeam.name, homeScore: f.homeScore, awayScore: f.awayScore }; }) } };
      case "match_details.php":
        var mf = fixtures.filter(function (f) { return f.id === id; })[0];
        if (!mf) return { success: false, message: "Fixture not found" };
        function squad(tid) { return players.filter(function (p) { return p.team_id === tid; }); }
        function tstats(tid) {
          var st = { played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, cleanSheets: 0, form: [], points: 0 };
          fixtures.filter(function (f) { return f.status === "completed" && (f.home_team_id === tid || f.away_team_id === tid); }).forEach(function (f) {
            var h = f.home_team_id === tid, us = h ? f.homeScore : f.awayScore, th = h ? f.awayScore : f.homeScore;
            st.played++; st.goalsFor += us; st.goalsAgainst += th; if (!th) st.cleanSheets++;
            var r = us > th ? "W" : us === th ? "D" : "L"; st[r === "W" ? "wins" : r === "D" ? "draws" : "losses"]++; st.form.push(r);
          });
          st.points = st.wins * 3 + st.draws; st.form = st.form.slice(0, 5); return st;
        }
        var goals = [], cards = [];
        if (mf.status === "completed") {
          [["home", mf.home_team_id, mf.homeScore], ["away", mf.away_team_id, mf.awayScore]].forEach(function (x, si) {
            var sq = squad(x[1]).filter(function (p) { return p.position !== "Goalkeeper"; });
            for (var g = 0; g < x[2]; g++) { var p = sq[(g + mf.id) % sq.length]; goals.push({ playerId: p.id, player: p.name, side: x[0], minute: 9 + ((g * 23 + mf.id * 7 + si * 11) % 80), type: g === 1 && si === 0 ? "penalty" : "regular" }); }
            var cp = sq[(mf.id + si) % sq.length]; cards.push({ playerId: cp.id, player: cp.name, side: x[0], card: "yellow", minute: 30 + ((mf.id * 13 + si * 17) % 55) });
          });
          if (mf.id % 2) { var rp = squad(mf.away_team_id)[1]; cards.push({ playerId: rp.id, player: rp.name, side: "away", card: "red", minute: 78 }); }
          goals.sort(function (a, b) { return a.minute - b.minute; }); cards.sort(function (a, b) { return a.minute - b.minute; });
        }
        var pair = [mf.home_team_id, mf.away_team_id];
        return { success: true, data: { id: mf.id, status: mf.status, homeTeam: mf.homeTeam.name, awayTeam: mf.awayTeam.name, homeScore: mf.homeScore, awayScore: mf.awayScore,
          goals: goals, cards: cards, report: mf.status === "completed" ? { attendance: 800 + mf.id * 13, pitch: "Good" } : null,
          homeStats: tstats(mf.home_team_id), awayStats: tstats(mf.away_team_id),
          headToHead: fixtures.filter(function (f) { return f.id !== mf.id && f.status === "completed" && pair.indexOf(f.home_team_id) >= 0 && pair.indexOf(f.away_team_id) >= 0; })
            .map(function (f) { return { date: f.date, homeTeam: f.homeTeam.name, awayTeam: f.awayTeam.name, homeScore: f.homeScore, awayScore: f.awayScore }; }) } };
      case "settings.php":
        var sv = null; try { sv = JSON.parse(localStorage.getItem("wcnl:demoExtras") || "null"); } catch (e) {}
        return { success: true, data: { league_name: (sv && sv.branding && sv.branding.site_name) || "Western Conference", league_tagline: "Where champions rise", season: "2026", logo_url: "", primary_color: "#4169E1", secondary_color: "#FFDF00", colors: [], social_links: [], contact_info: [] } };
      case "site_extras.php":
        var saved = null; try { saved = JSON.parse(localStorage.getItem("wcnl:demoExtras") || "null"); } catch (e) {}
        var ex = saved || { branding: { site_name: "Western Conference", short_name: "WCNL" }, assistant: { enabled: true, name: "Conference Assistant",
          greeting: "Hi! Ask me about fixtures, results, standings, teams, players or news.", suggestions: ["Who is top of the table?", "When does Rapudo Saints play next?", "Who is the top scorer?", "How do I register a team?"],
          contact_text: "For anything else, please use the Contact page.",
          faqs: [{ question: "How do I register a team?", answer: "Team managers can register through the league office. Registration for next season opens in January.", keywords: "register, registration, join, sign up" },
                 { question: "How much are tickets?", answer: "Entry to league matches is free unless the home club announces otherwise.", keywords: "ticket, tickets, entry, price, cost" }] } };
        if (!ex.match) ex.match = { half_minutes: 45, halves: 2, break_minutes: 15, countdown_minutes: 30, show_predictions: true, utc_offset: 3 };
        if (init && (init.method === "PUT" || init.method === "POST")) { try { var b = JSON.parse(init.body); if (b.branding) ex.branding = b.branding; if (b.assistant) ex.assistant = b.assistant; if (b.match) ex.match = b.match; localStorage.setItem("wcnl:demoExtras", JSON.stringify(ex)); } catch (e) {} return { success: true, data: ex, message: "Saved" }; }
        return { success: true, data: q.has("public") ? { branding: ex.branding } : ex };
      default: return { success: true, data: [] };
    }
  }
  var realFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || "";
    if (/\.php(\?|$)/.test(url)) {
      var body = route(url, init);
      return Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } }));
    }
    return realFetch(input, init);
  };
  // demo banner
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.createElement("div");
    b.textContent = "DEMO PREVIEW: sample data only";
    b.style.cssText = "position:fixed;top:0;right:0;z-index:9999;background:#FFDF00;color:#111;font:600 11px/1 system-ui,sans-serif;padding:5px 10px;border-bottom-left-radius:6px;pointer-events:none";
    document.body.appendChild(b);
  });
})();
