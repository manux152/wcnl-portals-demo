/* WCNL DEMO ONLY: fakes the PHP API with sample data so the static GitHub Pages preview can be browsed.
   Not part of the production build. Every name, score and date below is made up. */
(function () {
  var TEAMS = ["Rapudo Saints", "Riverside United FC", "Kisumu Stars", "Lakeside Rangers", "Westend Warriors", "Highland Eagles"];
  var DIV = "Premier Division";
  function iso(n) { var d = new Date(Date.now() + n * 864e5); return d.toISOString().slice(0, 10); }
  var teams = TEAMS.map(function (n, i) {
    return { id: i + 1, name: n, shortName: n.slice(0, 3), logo: "", logo_url: "", primaryColor: "#4169E1", division: DIV, division_name: DIV,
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
  var standings = teams.map(function (t, i) {
    var p = t.wins + t.draws + t.losses;
    return { id: t.id, team_id: t.id, name: t.name, team_name: t.name, logo: "", division: DIV, group: null, played: p, matches_played: p, games_played: p,
      wins: t.wins, draws: t.draws, losses: t.losses, goalsFor: 20 - i * 2, goalsAgainst: 6 + i * 2, goals_for: 20 - i * 2, goals_against: 6 + i * 2,
      goalDifference: 14 - i * 4, goal_difference: 14 - i * 4, points: t.points, position: i + 1, form: "WWDLW" };
  });
  var players = [];
  teams.forEach(function (t) {
    ["J. Mwangi", "P. Odhiambo", "K. Wanjala", "D. Kiptoo"].forEach(function (n, j) {
      players.push({ id: t.id * 10 + j, name: n, first_name: n.split(" ")[0], last_name: n.split(" ")[1], team: t.name, team_name: t.name, team_id: t.id, teamName: t.name,
        position: ["Goalkeeper", "Defender", "Midfielder", "Forward"][j], jersey_number: j + 1, number: j + 1, age: 20 + j, goals: 8 - j * 2, assists: j, status: "active", photo: "" });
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
      case "players.php": return { success: true, data: q.get("team_id") ? players.filter(function (p) { return p.team_id === +q.get("team_id"); }) : players };
      case "news.php": return { success: true, data: id ? news[0] : news };
      case "competitions.php": return { success: true, data: [{ id: 1, name: "WCNL Premier League 2026", type: "league", status: "active", season: "2026", teams_count: 6 }] };
      case "divisions.php": return { success: true, data: [{ id: 1, name: DIV }] };
      case "stats.php":
        return { success: true, data: { topScorers: players.slice(0, 5).map(function (p) { return { id: p.id, name: p.name, teamName: p.team, goals: p.goals, value: p.goals }; }), topAssists: [], players: players } };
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
