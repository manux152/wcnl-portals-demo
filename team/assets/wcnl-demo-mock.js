/* WCNL DEMO ONLY: fakes the PHP API with sample data so the static GitHub Pages preview can be browsed.
   Not part of the production build. Every name, score and date below is made up. */
(function () {
  // A promotion / relegation pyramid: a 20-team top league and three 14-team divisions; no team plays in two divisions.
  var DIVS = [{ id: 1, name: "Premier Division", level: 1, size: 20 }, { id: 2, name: "Division One", level: 2, size: 14 },
              { id: 3, name: "Division Two", level: 3, size: 14 }, { id: 4, name: "Division Three", level: 4, size: 14 }];
  var DIV = DIVS[0].name;
  var PLACES = ["Kakamega", "Busia", "Bungoma", "Vihiga", "Siaya", "Homa Bay", "Migori", "Kisii", "Nyamira", "Kericho", "Bomet", "Nandi Hills", "Eldoret", "Kitale",
    "Webuye", "Mumias", "Butere", "Malaba", "Luanda", "Ahero", "Maseno", "Ugunja", "Yala", "Sega", "Usenge", "Mbita", "Oyugis", "Rongo", "Awendo", "Kendu Bay",
    "Keroka", "Ogembo", "Litein", "Sotik", "Kapsabet", "Iten", "Turbo", "Chwele", "Kimilili", "Lugari", "Malava", "Shinyalu", "Khwisero", "Matungu", "Butula",
    "Funyula", "Port Victoria", "Bondo", "Rarieda", "Muhoroni", "Kombewa", "Nyakach", "Kadibo", "Seme", "Ndhiwa", "Sori"];
  var SUFFIX = ["United", "FC", "Stars", "City", "Athletic", "Sharks", "Leopards", "Wanderers", "Tigers", "Rovers", "Heroes", "Bullets", "Sporting", "Eagles"];
  var TEAMS = ["Rapudo Saints", "Riverside United FC", "Kisumu Stars", "Lakeside Rangers", "Westend Warriors", "Highland Eagles"]
    .concat(PLACES.map(function (pl, i) { return pl + " " + SUFFIX[i % SUFFIX.length]; }));
  function iso(n) { var d = new Date(Date.now() + n * 864e5); return d.toISOString().slice(0, 10); }
  function svgLogo(c1, c2, t) { return "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 2 58 12v20c0 16-11 26-26 30C17 58 6 48 6 32V12z" fill="' + c1 + '"/><text x="32" y="40" font-family="Arial" font-weight="700" font-size="20" text-anchor="middle" fill="' + c2 + '">' + t + '</text></svg>'); }
  var LOGOS = [svgLogo("#c8102e", "#fff", "RS"), svgLogo("#0b3d91", "#FFDF00", "RU"), "", svgLogo("#006b3f", "#fff", "LR"), "", svgLogo("#5b2c83", "#fff", "HE")];
  (function () { // demo logos for most pyramid teams (every 5th has none, to show the initials fallback)
    var C = [["#0b6e4f", "#fff"], ["#b45309", "#fff"], ["#1e3a8a", "#fde047"], ["#7f1d1d", "#fff"], ["#0f766e", "#fff"], ["#6d28d9", "#fff"], ["#be123c", "#fff"], ["#334155", "#facc15"], ["#15803d", "#fff"], ["#9a3412", "#fff"], ["#0369a1", "#fff"]];
    for (var i = 6; i < TEAMS.length; i++) {
      if (i % 5 === 2) { LOGOS[i] = ""; continue; }
      var w = TEAMS[i].replace(/\b(FC)\b/g, "").split(/\s+/).filter(Boolean), ini = (w[0].charAt(0) + (w[1] ? w[1].charAt(0) : w[0].charAt(1))).toUpperCase(), c = C[i % C.length];
      LOGOS[i] = svgLogo(c[0], c[1], ini);
    }
  })();
  function divOf(i) { var acc = 0; for (var k = 0; k < DIVS.length; k++) { acc += DIVS[k].size; if (i < acc) return DIVS[k]; } return DIVS[DIVS.length - 1]; }
  var teams = TEAMS.map(function (n, i) {
    var dv = divOf(i);
    return { id: i + 1, name: n, shortName: n.slice(0, 3), logo: LOGOS[i] || "", logo_url: LOGOS[i] || "", primaryColor: "#4169E1", division: dv.name, division_name: dv.name, division_id: dv.id,
      homeVenue: n.split(" ")[0] + " Stadium", home_venue_name: n.split(" ")[0] + " Stadium", founded: 1960 + (i * 7) % 60, founded_year: 1960 + (i * 7) % 60, manager: "Coach " + (i + 1), manager_name: "Coach " + (i + 1),
      playerCount: 18, player_count: 18, wins: 0, draws: 0, losses: 0, points: 0, status: "active", is_active: 1,
      description: n + " is a proud member of the Western Conference.", slug: n.toLowerCase().replace(/\s+/g, "-").replace(/[^\w-]/g, "") };
  });
  function fx(id, h, a, day, st, hs, as) {
    var H = teams[h], A = teams[a];
    return { id: id, homeTeam: { id: H.id, name: H.name, logo: H.logo }, awayTeam: { id: A.id, name: A.name, logo: A.logo },
      home_team_id: H.id, away_team_id: A.id, home_team_name: H.name, away_team_name: A.name, home_team_logo: H.logo, away_team_logo: A.logo,
      date: iso(day), fixture_date: iso(day), time: "15:00", fixture_time: "15:00:00", venue: "Moi Stadium", venue_name: "Moi Stadium",
      division: DIV, division_name: DIV, referee: "J. Otieno", status: st, homeScore: hs, awayScore: as, home_score: hs, away_score: as };
  }
  // seeded random numbers so the demo looks the same on every visit
  var seed = 20261213; function rnd() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  function goals(l) { var L = Math.exp(-l), k = 0, p = 1; do { k++; p *= rnd(); } while (p > L); return k - 1; }
  var fixtures = [], fid = 1000, start = 0;
  DIVS.forEach(function (dv) {
    var ids = []; for (var i = 0; i < dv.size; i++) ids.push(start + i);
    var played = dv.level === 1 ? 10 : 9, rounds = [];
    var arr = ids.slice(), n = arr.length;
    for (var r = 0; r < n - 1; r++) { var pairs = []; for (var k = 0; k < n / 2; k++) { var h = arr[k], a2 = arr[n - 1 - k]; pairs.push(r % 2 ? [a2, h] : [h, a2]); } rounds.push(pairs); arr.splice(1, 0, arr.pop()); }
    rounds.slice(0, played + 2).forEach(function (pairs, r) {
      pairs.forEach(function (pr, k) {
        var day = r < played ? -7 * (played - r) + 3 : 3 + 7 * (r - played) + (k % 2), f;
        if (r < played) {
          var sh = 1 - (pr[0] - start) / dv.size, sa = 1 - (pr[1] - start) / dv.size; // earlier-listed teams are stronger
          f = fx(fid++, pr[0], pr[1], day, "completed", goals(0.7 + 1.3 * sh + 0.25), goals(0.6 + 1.3 * sa));
        } else f = fx(fid++, pr[0], pr[1], day, "scheduled", null, null);
        f.division = f.division_name = dv.name; f.division_id = dv.id; f.competition_id = 10 + dv.id; f.venue = f.venue_name = teams[pr[0]].homeVenue;
        fixtures.push(f);
      });
    });
    start += dv.size;
  });
  var CUP = "Western Cup 2026";
  [fx(201, 0, 3, -7, "completed", 2, 1), fx(202, 1, 4, -7, "completed", 0, 1), fx(203, 2, 5, -8, "completed", 1, 1), fx(204, 0, 4, 6, "scheduled", null, null)]
    .forEach(function (f) { f.division = f.division_name = CUP; f.competition_id = 2; fixtures.push(f); });
  // Road to the Final demos: a group-stage cup in progress (bracket projected) and last season's finished one
  var RR = [{ id: 3, name: "Western Champions Cup 2026", type: "Friendly" }, { id: 4, name: "Super Eight 2025", type: "Friendly" }];
  function rrfx(comp, id, h, a, day, hs, as) {
    var f = fx(id, h, a, day, hs == null ? "scheduled" : "completed", hs, as);
    f.division = f.division_name = comp.name; f.competition_id = comp.id; f.venue = f.venue_name = teams[h].homeVenue; fixtures.push(f); return f;
  }
  (function () {
    var G = [[1, 35, 20, 48], [0, 21, 40, 55], [2, 6, 34, 50], [3, 22, 7, 44]], fidc = 3001;   // team indices (Kendu Bay FC is 35)
    G.forEach(function (g, gi) {
      [[0, 1, 2, 3], [0, 2, 1, 3], [3, 0, 2, 1]].forEach(function (rd, r) {
        [[rd[0], rd[1]], [rd[2], rd[3]]].forEach(function (pr, k) {
          var h = g[pr[0]], a = g[pr[1]];
          if (r < 2) { var sh = 1.6 - pr[0] * 0.25, sa = 1.3 - pr[1] * 0.25; rrfx(RR[0], fidc++, h, a, -16 + r * 7 + gi % 2, goals(Math.max(0.3, sh)), goals(Math.max(0.3, sa))); }
          else rrfx(RR[0], fidc++, h, a, 5 + (gi % 2) + k, null, null);
        });
      });
    });
    // Super Eight 2025: finished, Rapudo Saints won it
    var A = [0, 1, 2, 3], B = [4, 5, 20, 21], fid2 = 3201, d0 = -230;
    [[A, [[0, 1, 2, 1], [2, 3, 1, 1], [0, 2, 3, 0], [1, 3, 2, 0], [0, 3, 1, 1], [1, 2, 0, 1]]], [B, [[0, 1, 0, 2], [2, 3, 1, 0], [0, 2, 2, 2], [1, 3, 3, 1], [0, 3, 1, 0], [1, 2, 1, 1]]]].forEach(function (gg, gi) {
      gg[1].forEach(function (m, i) { rrfx(RR[1], fid2++, gg[0][m[0]], gg[0][m[1]], d0 + Math.floor(i / 2) * 7 + gi, m[2], m[3]); });
    });
    rrfx(RR[1], fid2++, 0, 20, d0 + 28, 2, 1); rrfx(RR[1], fid2++, 5, 2, d0 + 29, 1, 2); rrfx(RR[1], fid2++, 0, 2, d0 + 36, 3, 2);
  })();
  // today's games so the countdown, live clock and half-time break can be seen (times in the league time zone)
  var OFF = 3; try { var _sv = JSON.parse(localStorage.getItem("wcnl:demoExtras") || "null"); if (_sv && _sv.match && isFinite(+_sv.match.utc_offset)) OFF = +_sv.match.utc_offset; } catch (e) {}
  function today(id, h, a, minsFromNow) {
    var d = new Date(Math.floor((Date.now() + minsFromNow * 60000) / 60000) * 60000 + OFF * 3600000), f = fx(id, h, a, 0, "scheduled", null, null);
    var ds = d.toISOString().slice(0, 10), ts = d.toISOString().slice(11, 16);
    f.date = f.fixture_date = ds; f.time = ts; f.fixture_time = ts + ":00"; return f;
  }
  [today(111, 8, 13, 20), today(112, 3, 17, -31), today(113, 24, 29, -52), today(114, 41, 45, 75), today(115, 52, 60, -60), today(116, 11, 6, 150)].forEach(function (f) {
    var dv = teams[f.home_team_id - 1].division, did = teams[f.home_team_id - 1].division_id;
    f.division = f.division_name = dv; f.competition_id = 10 + did; f.competition_name = dv + " 2026"; f.venue = f.venue_name = teams[f.home_team_id - 1].homeVenue;
    fixtures.unshift(f);
  });
  var tbl = {}; teams.forEach(function (t) { tbl[t.id] = { id: t.id, team_id: t.id, name: t.name, team_name: t.name, logo: t.logo, division: t.division, division_name: t.division, group: null,
    played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, points: 0, res: [] }; });
  fixtures.filter(function (f) { return f.status === "completed" && f.competition_id > 10; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (f) {
    [[f.home_team_id, f.homeScore, f.awayScore], [f.away_team_id, f.awayScore, f.homeScore]].forEach(function (x) {
      var r = tbl[x[0]]; r.played++; r.goalsFor += x[1]; r.goalsAgainst += x[2];
      if (x[1] > x[2]) { r.wins++; r.points += 3; r.res.push("W"); } else if (x[1] === x[2]) { r.draws++; r.points++; r.res.push("D"); } else { r.losses++; r.res.push("L"); }
    });
  });
  var standings = Object.keys(tbl).map(function (k) { var r = tbl[k], t = teams[r.id - 1];
    t.wins = r.wins; t.draws = r.draws; t.losses = r.losses; t.points = r.points; t.played = r.played; t.goalsFor = r.goalsFor; t.goalsAgainst = r.goalsAgainst; t.goalDifference = r.goalsFor - r.goalsAgainst;
    r.matches_played = r.games_played = r.played; r.goals_for = r.goalsFor; r.goals_against = r.goalsAgainst; r.goalDifference = r.goal_difference = r.goalsFor - r.goalsAgainst;
    r.form = r.res.slice(-5).reverse().join(""); delete r.res; r.position = 0; return r; });
  standings.reverse(); // deliberately out of order: the site ranks them
  var players = [];
  teams.forEach(function (t) {
    var FN = ["Brian", "Kevin", "Victor", "Samuel", "George", "Allan", "Patrick", "Ian", "Daniel", "Stephen", "Peter", "John", "Moses", "Felix", "Tony", "Henry", "Joseph", "Mark", "Paul", "Martin", "Eric", "Duncan", "Collins", "Dennis"],
        LN = ["Otieno", "Mwangi", "Kiptoo", "Wanjala", "Ochieng", "Njoroge", "Mutua", "Owino", "Kamau", "Wekesa", "Kibet", "Onyango", "Odhiambo", "Maina", "Rotich", "Achieng", "Mbugua", "Okoth", "Chege", "Barasa", "Kiprono", "Omondi", "Gitau", "Were", "Wafula", "Simiyu", "Juma", "Ouma"];
    var NAMES = t.id > 6 ? [0, 1, 2, 3].map(function (j) { return FN[(t.id * 5 + j * 7) % FN.length] + " " + LN[(t.id * 3 + j * 11) % LN.length]; }) : [["Brian Otieno", "Kevin Mwangi", "Dennis Kiptoo", "Collins Wanjala"], ["Victor Ochieng", "Samuel Njoroge", "Eric Mutua", "Felix Owino"], ["George Kamau", "Allan Wekesa", "Moses Kibet", "Tony Onyango"],
      ["Patrick Odhiambo", "Ian Maina", "Joseph Rotich", "Mark Achieng"], ["Daniel Mbugua", "Stephen Okoth", "Paul Chege", "Henry Barasa"], ["Peter Kiprono", "John Omondi", "Martin Gitau", "Duncan Were"]][t.id - 1];
    NAMES.forEach(function (n, j) {
      players.push({ id: t.id * 10 + j, name: n, first_name: n.split(" ")[0], last_name: n.split(" ")[1], team: t.name, team_name: t.name, team_id: t.id, teamName: t.name,
        position: ["Goalkeeper", "Defender", "Midfielder", "Forward"][j], jersey_number: [1, 4, 8, 9][j], number: [1, 4, 8, 9][j], age: 19 + j + (t.id % 4), goals: j ? (j * 3 + t.id * 2) % 11 : 0, assists: j ? (j * 2 + t.id * 3) % 9 : 0, status: "active", photo: "" });
    });
    // rest of the 18-player squad (no goals or assists, so the leaderboards are unchanged)
    var POS = ["Goalkeeper", "Defender", "Defender", "Defender", "Defender", "Defender", "Midfielder", "Midfielder", "Midfielder", "Midfielder", "Forward", "Forward", "Goalkeeper", "Midfielder"],
        NUM = [12, 2, 3, 5, 6, 15, 7, 10, 14, 16, 11, 19, 21, 18], used = {};
    NAMES.forEach(function (n) { used[n] = 1; });
    POS.forEach(function (pos, k) {
      var n, tries = 0;
      do { n = FN[(t.id * 7 + k * 5 + tries * 3) % FN.length] + " " + LN[(t.id * 11 + k * 13 + tries) % LN.length]; tries++; } while (used[n] && tries < 30);
      used[n] = 1;
      players.push({ id: 5000 + t.id * 20 + k, name: n, first_name: n.split(" ")[0], last_name: n.split(" ")[1], team: t.name, team_name: t.name, team_id: t.id, teamName: t.name,
        position: pos, jersey_number: NUM[k], number: NUM[k], age: 17 + ((t.id + k * 3) % 13), goals: 0, assists: 0, status: "active", photo: "" });
    });
  });
  // demo player photos: simple drawn portraits for about two thirds of players (the rest show initials);
  // photos uploaded in the demo admin (Player Photos) are kept in this browser and override these.
  function demoFace(p) {
    var skins = ["#5a3825", "#6b4430", "#4a2e1f", "#7a5038", "#3f2618"], hairs = ["#111", "#1d1410", "#2a1a12"], kits = ["#0a1f44", "#b91c1c", "#15803d", "#7c3aed", "#c2410c", "#0e7490", "#be185d", "#1d4ed8"];
    var sk = skins[p.id % skins.length], hr = hairs[p.id % hairs.length], kt = kits[p.team_id % kits.length], bg = ["#dbeafe", "#fef3c7", "#dcfce7", "#ede9fe", "#ffe4e6"][p.id % 5];
    var hairShape = p.id % 3 === 0 ? '<path d="M34 42c0-14 9-22 26-22s26 8 26 22c-4-6-12-9-26-9s-22 3-26 9z" fill="' + hr + '"/>' : '<ellipse cx="60" cy="34" rx="25" ry="12" fill="' + hr + '"/>';
    var beard = p.id % 4 === 1 ? '<path d="M41 58c3 14 10 20 19 20s16-6 19-20c-4 6-11 9-19 9s-15-3-19-9z" fill="' + hr + '" opacity=".85"/>' : "";
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="' + bg + '"/>'
      + '<path d="M14 120c4-24 22-34 46-34s42 10 46 34z" fill="' + kt + '"/><path d="M50 86l10 12 10-12" fill="none" stroke="#fff" stroke-width="3"/>'
      + '<rect x="51" y="70" width="18" height="18" rx="6" fill="' + sk + '"/><ellipse cx="60" cy="52" rx="23" ry="27" fill="' + sk + '"/>'
      + hairShape + beard + '<circle cx="51" cy="52" r="2.6" fill="#111"/><circle cx="69" cy="52" r="2.6" fill="#111"/>'
      + '<path d="M53 66c4 3 10 3 14 0" fill="none" stroke="#2a1309" stroke-width="2.2" stroke-linecap="round"/>'
      + '<text x="60" y="114" font-family="Arial,sans-serif" font-size="13" font-weight="700" fill="#fff" text-anchor="middle">' + (p.jersey_number || "") + '</text></svg>';
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  var PHOTO_OV = {}; try { PHOTO_OV = JSON.parse(localStorage.getItem("wcnl:demoPhotos") || "{}") || {}; } catch (e) {}
  players.forEach(function (p) {
    p.photo = (p.id * 7) % 3 === 0 ? "" : demoFace(p);
    if (Object.prototype.hasOwnProperty.call(PHOTO_OV, p.id)) p.photo = PHOTO_OV[p.id] || "";
    p.image = p.photo;
  });
  function seasonLeaders() {
    function P(p) { var t = teams[p.team_id - 1]; return { id: p.id, name: p.name, team: p.team, teamLogo: t ? t.logo : "", photo: p.photo || "", position: p.position, goals: p.goals, assists: p.assists }; }
    function best(f) { var b = null; players.forEach(function (p) { if (f(p) > 0 && (!b || f(p) > f(b) || (f(p) === f(b) && p.name < b.name))) b = p; }); return b ? P(b) : null; }
    var ex = demoExtras().mvp || {}, m = null;
    var pick = players.filter(function (p) { return p.id === +(ex.player_id || 0); })[0];
    if (pick) { m = P(pick); m.auto = false; m.note = ex.note || ""; } else { m = best(function (p) { return p.goals + p.assists; }); if (m) { m.auto = true; m.note = ""; } }
    var cs = {}; fixtures.forEach(function (f) { if (f.status !== "completed" || f.homeScore == null) return; if (f.awayScore === 0) cs[f.home_team_id] = (cs[f.home_team_id] || 0) + 1; if (f.homeScore === 0) cs[f.away_team_id] = (cs[f.away_team_id] || 0) + 1; });
    var tid = Object.keys(cs).sort(function (a, b) { return cs[b] - cs[a] || a - b; })[0], ct = tid ? teams[tid - 1] : null;
    return { success: true, data: { topScorer: best(function (p) { return p.goals; }), topAssist: best(function (p) { return p.assists; }), mvp: m, mvpTitle: ex.title || "MVP",
      cleanSheets: ct ? { teamId: ct.id, team: ct.name, logo: ct.logo, count: cs[tid] } : null } };
  }
  function playerPhotos(act, init, q) {
    if (act === "teams") return { success: true, data: teams.map(function (t) { return { id: t.id, name: t.name }; }).sort(function (a, b) { return a.name.localeCompare(b.name); }), ownTeam: null };
    if (act === "list") {
      var tid = +(q.get("team_id") || 0), qq = String(q.get("q") || "").toLowerCase();
      return { success: true, data: players.filter(function (p) { return p.team_id === tid && (!qq || p.name.toLowerCase().indexOf(qq) >= 0); }).map(function (p) { return { id: p.id, name: p.name, position: p.position, photo: p.photo || "" }; }) };
    }
    var b = bodyOf(init), pl = players.filter(function (p) { return p.id === +b.player_id; })[0];
    if (!pl) return { success: false, message: "Player not found" };
    if (act === "save") { if (!/^data:image\/(jpeg|png|webp|gif);base64,/.test(b.image || "")) return { success: false, message: "Only JPG, PNG, WebP or GIF images can be uploaded" }; pl.photo = pl.image = b.image; }
    else if (act === "remove") pl.photo = pl.image = "";
    else return { success: false, message: "Unknown action" };
    PHOTO_OV[pl.id] = pl.photo; try { localStorage.setItem("wcnl:demoPhotos", JSON.stringify(PHOTO_OV)); } catch (e) { return { success: false, message: "This browser's storage is full; try a smaller image." }; }
    return { success: true, data: { player_id: pl.id, photo: pl.photo } };
  }

  // ---- Photo Albums (demo: albums are kept in this browser)
  var AL_KEY = "wcnl:demoAlbums", ALB = null;
  function albStore() {
    if (ALB) return ALB;
    try { ALB = JSON.parse(localStorage.getItem(AL_KEY) || "null"); } catch (e) { ALB = null; }
    if (!ALB) {
      var t = teams.filter(function (x) { return x.name === "Kisumu Stars"; })[0] || teams[0];
      ALB = { next: 2, list: [{ id: 1, title: "Official Squad Album", team_id: t.id, competition_id: 11, competition_type: "League", season: "2026",
        theme: { primary: "#0a1f44", accent: "#c9a227", style: "classic", subtitle: "Pride of the Lakeside", showIds: true }, photos: {},
        pages: [{ type: "cover", title: "" }, { type: "squad", title: "The Squad", per: 6, players: [] }, { type: "photos", title: "Match Day", layout: "three", items: [] }, { type: "back", title: "", text: "" }],
        status: "draft", updated_at: new Date().toISOString(), updated_by: "demo" }] };
    }
    return ALB;
  }
  function albSave() { try { localStorage.setItem(AL_KEY, JSON.stringify(ALB)); return true; } catch (e) { return false; } }
  function albUid(pid) { var h = 2166136261 ^ pid; for (var i = 0; i < 5; i++) { h = Math.imul(h ^ (h >>> 13), 2654435761) >>> 0; } return String(10000000 + (h % 89999999)); }
  function photoAlbums(act, init, q) {
    var st = albStore(), b = bodyOf(init);
    if (act === "meta") return { success: true, data: { org: { name: "Western Conference", short: "WC", logo: DEMO_LOGO },
      teams: teams.map(function (t) { return { id: t.id, name: t.name, logo: t.logo_url || "" }; }).sort(function (a, c) { return a.name.localeCompare(c.name); }),
      competitions: admComps().map(function (c) { return { id: c.id, name: c.name, type: c.type, season: c.season || "" }; }), ownTeam: null } };
    if (act === "players") { var tid = +(q.get("team_id") || 0), seen = {};
      return { success: true, data: players.filter(function (p) { return p.team_id === tid; }).map(function (p) { var u = albUid(p.id); while (seen[u]) u = String(+u + 7); seen[u] = 1;
        return { id: p.id, name: p.name, position: p.position, photo: p.photo || "", shirt: String(p.jersey_number || ""), uid: u }; }) }; }
    if (act === "list") { var t2 = +(q.get("team_id") || 0);
      return { success: true, data: st.list.filter(function (a) { return !t2 || a.team_id === t2; }).map(function (a) { var tm = teams.filter(function (x) { return x.id === a.team_id; })[0] || {};
        return { id: a.id, title: a.title, team_id: a.team_id, team_name: tm.name || "", competition_id: a.competition_id, competition_type: a.competition_type, season: a.season, theme: a.theme, status: a.status, updated_at: a.updated_at, page_count: a.pages.length }; }) }; }
    if (act === "get") { var g = st.list.filter(function (a) { return a.id === +q.get("id"); })[0]; return g ? { success: true, data: JSON.parse(JSON.stringify(g)) } : { success: false, message: "Album not found" }; }
    if (act === "upload") { if (!/^data:image\/(jpeg|png|webp|gif);base64,/.test(b.image || "")) return { success: false, message: "Only JPG, PNG, WebP or GIF images can be uploaded" }; return { success: true, data: { url: b.image } }; }
    if (act === "set_profile") { var pl = players.filter(function (p) { return p.id === +b.player_id; })[0]; if (!pl) return { success: false, message: "Player not found" };
      pl.photo = pl.image = b.url || b.image || ""; PHOTO_OV[pl.id] = pl.photo; try { localStorage.setItem("wcnl:demoPhotos", JSON.stringify(PHOTO_OV)); } catch (e) {} return { success: true, data: { player_id: pl.id, photo: pl.photo } }; }
    if (act === "save") { if (!String(b.title || "").trim()) return { success: false, message: "Give the album a title" };
      var a = { id: +b.id || st.next++, title: b.title, team_id: +b.team_id, competition_id: b.competition_id || null, competition_type: b.competition_type || "", season: b.season || "",
        theme: b.theme || {}, photos: b.photos || {}, pages: b.pages || [], status: b.status === "final" ? "final" : "draft", updated_at: new Date().toISOString(), updated_by: "demo" };
      var ix = st.list.findIndex(function (x) { return x.id === a.id; }); if (ix >= 0) st.list[ix] = a; else st.list.unshift(a);
      if (!albSave()) return { success: true, data: a, message: "Saved for this visit (this browser's storage is full, so big pictures won't survive a reload)" };
      return { success: true, data: a }; }
    if (act === "delete") { st.list = st.list.filter(function (x) { return x.id !== +b.id; }); albSave(); return { success: true, data: { id: +b.id } }; }
    return { success: false, message: "Unknown action" };
  }

  // demo artwork for news covers (simple drawn scenes, no photos of real people)
  function newsArt(c1, c2, kind) {
    var g = '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs><rect width="800" height="450" fill="url(#g)"/>';
    var m = "";
    if (kind === "pitch") m = '<g fill="none" stroke="rgba(255,255,255,.35)" stroke-width="4"><rect x="60" y="60" width="680" height="330" rx="6"/><line x1="400" y1="60" x2="400" y2="390"/><circle cx="400" cy="225" r="60"/><rect x="60" y="150" width="90" height="150"/><rect x="650" y="150" width="90" height="150"/></g><circle cx="470" cy="250" r="22" fill="#fff"/><path d="M470 228l8 12-8 10-8-10z" fill="#0a1f44"/>';
    else if (kind === "sunrise") m = '<circle cx="400" cy="330" r="120" fill="#f4c542" opacity=".9"/><g stroke="#f4c542" stroke-width="6" opacity=".6"><line x1="400" y1="160" x2="400" y2="120"/><line x1="270" y1="210" x2="240" y2="180"/><line x1="530" y1="210" x2="560" y2="180"/></g><rect y="330" width="800" height="120" fill="rgba(10,31,68,.85)"/><g fill="#fff" opacity=".9"><circle cx="300" cy="300" r="14"/><rect x="290" y="314" width="20" height="40" rx="8"/><circle cx="360" cy="292" r="14"/><rect x="350" y="306" width="20" height="48" rx="8"/><circle cx="440" cy="296" r="14"/><rect x="430" y="310" width="20" height="44" rx="8"/><circle cx="500" cy="302" r="14"/><rect x="490" y="316" width="20" height="38" rx="8"/></g>';
    else if (kind === "trophy") m = '<g transform="translate(400 235)"><path d="M-70-120h140v40c0 60-30 95-70 100-40-5-70-40-70-100z" fill="#f4c542"/><path d="M-70-100h-40c0 50 25 70 50 72M70-100h40c0 50-25 70-50 72" stroke="#f4c542" stroke-width="12" fill="none"/><rect x="-14" y="20" width="28" height="50" fill="#d4a62a"/><rect x="-60" y="70" width="120" height="26" rx="6" fill="#f4c542"/></g><g fill="#fff" opacity=".5"><circle cx="150" cy="90" r="4"/><circle cx="660" cy="120" r="5"/><circle cx="600" cy="60" r="3"/><circle cx="220" cy="360" r="4"/></g>';
    else if (kind === "mic") m = '<g transform="translate(400 225)"><rect x="-40" y="-130" width="80" height="150" rx="40" fill="#fff" opacity=".9"/><path d="M-80-10a80 80 0 0 0 160 0" stroke="#fff" stroke-width="12" fill="none"/><line x1="0" y1="70" x2="0" y2="120" stroke="#fff" stroke-width="12"/></g>';
    else if (kind === "arrows") m = '<g stroke="#fff" stroke-width="16" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".9"><path d="M170 170h420l-80-80"/><path d="M630 290H210l80 80"/></g>';
    else if (kind === "boots") m = '<g fill="#fff" opacity=".92"><path d="M220 300c0-60 20-120 70-120h40v80c40 10 120 20 160 40 30 15 20 50-10 50H250c-20 0-30-20-30-50z"/></g><g fill="#f4c542"><circle cx="280" cy="380" r="8"/><circle cx="330" cy="380" r="8"/><circle cx="380" cy="380" r="8"/><circle cx="430" cy="380" r="8"/></g><circle cx="600" cy="320" r="50" fill="#fff"/>';
    return "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">' + g + m + '</svg>');
  }
  function edExtraNews(s) {
    var t = teams, top = players.slice().sort(function (a, b) { return b.goals - a.goals; })[0];
    s.news[0].image_url = newsArt("#0a1f44", "#15803d", "pitch");
    s.news[1].image_url = newsArt("#0a1f44", "#7c3aed", "boots");
    [{ id: 21, title: "Community Football Day brings 600 families together", excerpt: "Clinics, a mothers' tournament and a peace walk: the league's biggest community day yet.", category: "community", author: "Community Desk", d: 0, h: 9, art: ["#0f766e", "#0a1f44", "sunrise"], featured: true,
       content: "<p>More than 600 families joined the league's Community Football Day, with coaching clinics for children, a mothers' tournament and a peace walk around the grounds.</p><blockquote>“Football gives our young people a team, a routine and a reason to hope.”</blockquote><p>Thanks to every volunteer, referee and coach who made the day possible.</p>" },
     { id: 22, title: "Transfer window opens: what clubs need to know", excerpt: "Registration rules, clearance timelines and how new arrivals can join a team this season.", category: "transfer", author: "League Office", d: 1, h: 11, art: ["#b45309", "#0a1f44", "arrows"],
       content: "<p>The registration window is now open. Clubs can register new players, agree loans and promote youth players through the admin panel.</p><h2>New arrivals</h2><p>Players who are new to the community can join any team once their registration is cleared. The league never publishes where a player comes from.</p>" },
     { id: 23, title: t[4].name + " 2–2 " + t[5].name + ": honours even in a classic", excerpt: "Four goals, two red cards and a stoppage-time equaliser at a packed ground.", category: "match-report", author: "WCNL Media", d: 2, h: 20, art: ["#15803d", "#0a1f44", "pitch"],
       content: "<p>" + t[4].name + " and " + t[5].name + " shared the points after a pulsating 2–2 draw.</p>" },
     { id: 24, title: "“This team is my family”: in conversation with " + top.name, excerpt: "The league's top scorer on hard work, settling in and the dream of the Golden Boot.", category: "interview", author: "Features Desk", d: 4, h: 15, art: ["#7c3aed", "#0a1f44", "mic"],
       content: "<p>We sat down with " + top.name + " after training.</p><blockquote>“When I arrived I knew nobody. Now this team is my family.”</blockquote>" },
     { id: 25, title: "Youth academy: five players step up to first-team squads", excerpt: "The academy's class of 2026 earn promotions across three divisions.", category: "news", author: "Youth Desk", d: 6, h: 10, art: ["#1d4ed8", "#0a1f44", "boots"],
       content: "<p>Five academy graduates have been promoted to first-team squads this month.</p>" },
     { id: 26, title: "Western Champions Cup: group stage draw made", excerpt: "Eight teams, two groups, one trophy. See the full draw and the road to the final.", category: "announcement", author: "League Office", d: 8, h: 12, art: ["#b91c1c", "#0a1f44", "trophy"],
       content: "<p>The draw for the Western Champions Cup group stage has been made.</p>" },
     { id: 27, title: "Referees' course certifies 24 new match officials", excerpt: "A new generation of referees, including eight women, completes the league's training course.", category: "community", author: "Community Desk", d: 11, h: 14, art: ["#0369a1", "#0a1f44", "pitch"],
       content: "<p>Twenty-four new referees have completed the league's officiating course.</p>" }
    ].forEach(function (n) { s.news.push({ id: n.id, title: n.title, excerpt: n.excerpt, image_url: newsArt(n.art[0], n.art[1], n.art[2]), category: n.category, author: n.author, status: "published", published_at: edAgo(n.d, n.h), created_at: edAgo(n.d, n.h - 1), updated_at: edAgo(n.d, n.h), tags: [], featured: !!n.featured, seo: {}, content: n.content }); });
    s.news.forEach(function (n) { if (n.id === 11) n.featured = false; });
  }
  // ---- Transfer Centre (demo: kept in this browser)
  var TR_KEY = "wcnl:demoTransfers", TR = null;
  function trStore() {
    if (TR) return TR;
    try { TR = JSON.parse(localStorage.getItem(TR_KEY) || "null"); } catch (e) { TR = null; }
    if (TR && TR.v === 1) return TR;
    var d = function (n) { return edAgo(n, 10).slice(0, 10); }, P = function (tid, j) { return players.filter(function (p) { return p.team_id === tid; })[j]; };
    var mk = function (id, type, pl, from, to, days, status, story, extra) {
      var r = { id: id, player_id: pl ? pl.id : null, player_name: pl ? pl.name : extra.name, position: pl ? pl.position : (extra && extra.position) || "", type: type,
        from_team_id: from ? from.id : null, from_label: (extra && extra.from) || "", to_team_id: to ? to.id : null, to_label: (extra && extra.to) || "", date: d(days),
        loan_until: (extra && extra.loan) || null, status: status, story: story || "", publish: !(extra && extra.private), show_photo: !(extra && extra.nophoto), short_name: !!(extra && extra.short), moved: status === "confirmed" && !!pl, updated_at: edAgo(days, 10), updated_by: "demo" };
      return r;
    };
    var T = function (n) { return teams.filter(function (t) { return t.name === n; })[0] || teams[0]; };
    TR = { v: 1, seq: 100, settings: { window_open: true, window_start: d(20), window_end: edAgo(-12, 10).slice(0, 10), title: "Transfer Centre", intro: "Every move, every new beginning. Follow the players joining, leaving and growing across the league." }, rows: [
      mk(1, "arrival", null, null, teams[2], 1, "confirmed", "I came with my boots and my little brother. Today I have a team.", { name: "Amani Kalisa", position: "Midfielder", from: "New to the league", short: true }),
      mk(2, "transfer", P(5, 3), teams[4], teams[0], 2, "confirmed", "A new challenge with a club that believes in young players.", {}),
      mk(3, "loan", P(7, 1), teams[6], teams[9], 3, "confirmed", "", { loan: edAgo(-150, 10).slice(0, 10) }),
      mk(4, "youth", null, null, teams[3], 4, "confirmed", "From the academy pitch to the first team. Dream big.", { name: "Deng Majok", position: "Forward", from: "Youth academy" }),
      mk(5, "farewell", P(10, 2), teams[9], null, 5, "confirmed", "Thank you for giving me a home here. I will carry this badge with me.", { to: "A new chapter abroad" }),
      mk(6, "free_agent", null, null, teams[11], 6, "confirmed", "", { name: "Joseph Lual", position: "Goalkeeper", from: "Free agent" }),
      mk(7, "transfer", P(13, 1), teams[12], teams[1], 8, "pending", "", {}),
      mk(8, "return", P(15, 3), null, teams[14], 9, "confirmed", "Home is where the team is. Ready to go again.", { from: "Time away" }),
      mk(9, "arrival", null, null, teams[20], 12, "confirmed", "Football helped me make my first friends here.", { name: "Grace Nyandeng", position: "Defender", from: "New to the league", nophoto: true }),
      mk(10, "loan", P(22, 0), teams[21], teams[24], 15, "confirmed", "", { loan: edAgo(-90, 10).slice(0, 10) }),
      mk(11, "youth", null, null, teams[8], 18, "confirmed", "", { name: "Peter Ochan", position: "Midfielder", from: "Youth academy" }),
      mk(12, "transfer", P(30, 2), teams[29], teams[16], 24, "confirmed", "", {}),
      mk(13, "farewell", P(33, 1), teams[32], null, 30, "confirmed", "Wherever I go, I will remember the Western Conference.", { to: "A new chapter abroad" }),
      mk(14, "transfer", P(40, 3), teams[39], teams[2], 33, "confirmed", "", {}),
      mk(15, "arrival", null, null, teams[5], 40, "pending", "", { name: "Esther Achol", position: "Forward", private: true })
    ] };
    try { localStorage.setItem(TR_KEY, JSON.stringify(TR)); } catch (e) {}
    return TR;
  }
  function trSave() { try { localStorage.setItem(TR_KEY, JSON.stringify(TR)); } catch (e) {} }
  function trShort(n) { var p = String(n).trim().split(/\s+/); return p.length < 2 ? n : p[0] + " " + p[p.length - 1].charAt(0) + "."; }
  function trRow(r, pub) {
    var ft = teams.filter(function (t) { return t.id === r.from_team_id; })[0], tt = teams.filter(function (t) { return t.id === r.to_team_id; })[0], pl = players.filter(function (p) { return p.id === r.player_id; })[0];
    var o = { id: r.id, player_id: pub && r.short_name ? null : r.player_id, player: pub && r.short_name ? trShort(r.player_name) : r.player_name, position: r.position, type: r.type, status: r.status, date: r.date, loan_until: r.loan_until,
      from: { id: ft ? ft.id : null, name: ft ? ft.name : r.from_label, logo: ft ? ft.logo_url : "" }, to: { id: tt ? tt.id : null, name: tt ? tt.name : r.to_label, logo: tt ? tt.logo_url : "" }, story: r.story, photo: r.show_photo && pl ? (pl.photo || "") : "" };
    if (!pub) { o.full_name = r.player_name; o.from_label = r.from_label; o.to_label = r.to_label; o.publish = r.publish; o.show_photo = r.show_photo; o.short_name = r.short_name; o.moved = r.moved; o.updated_at = r.updated_at; o.updated_by = r.updated_by; }
    return o;
  }
  function trStats(rows) { var st = { total: 0, transfer: 0, loan: 0, arrival: 0, youth: 0, free_agent: 0, "return": 0, farewell: 0 }, yr = String(new Date().getFullYear());
    rows.forEach(function (r) { if (r.status !== "confirmed" || String(r.date).slice(0, 4) !== yr) return; st.total++; st[r.type]++; }); return st; }
  function trList(pub, f) {
    var st = trStore();
    return st.rows.filter(function (r) { return (!pub || (r.publish && r.status !== "cancelled")) && (!f.team || r.from_team_id === f.team || r.to_team_id === f.team) && (!f.type || r.type === f.type) && (!f.player || r.player_id === f.player); })
      .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id; }).map(function (r) { return trRow(r, pub); });
  }
  function transfersPublic(q) {
    var st = trStore();
    if (q.get("action") === "player") return { success: true, data: trList(true, { player: +q.get("player_id") }) };
    var rows = trList(true, { team: +(q.get("team_id") || 0), type: q.get("type") || "" });
    return { success: true, data: { moves: rows, settings: st.settings, stats: trStats(trList(true, {})) } };
  }
  function trWinNow(s) {
    if (!s || s.window_open === false) return false;
    var d = new Date().toISOString().slice(0, 10);
    return !(s.window_start && d < s.window_start) && !(s.window_end && d > s.window_end);
  }
  // ---- Payments (admin /payments) ----
  var PY_KEY = "wcnl-demo-payments", PY = null;
  function pyStore() {
    if (PY) return PY;
    try { PY = JSON.parse(localStorage.getItem(PY_KEY) || "null"); } catch (e) { PY = null; }
    if (PY && PY.v === 1) return PY;
    PY = { v: 1, seq: 0, txSeq: 0, rows: [], tx: [], settings: { registration_fee: 15000, instructions: "Pay to Paybill 123456 (demo), account = your team name.", mpesa: { enabled: false, env: "sandbox", shortcode: "", type: "paybill", account: "WCNL", has_key: false, has_passkey: false } } };
    var due = function (n) { return new Date(Date.now() + n * 864e5).toISOString().slice(0, 10); };
    teams.slice(0, 20).forEach(function (t, i) {
      var r = { id: ++PY.seq, kind: "registration", team_id: t.id, player_id: null, title: "Registration 2027", amount: 15000, paid: 0, due_date: due(i % 3 === 0 ? -5 : 25), status: "unpaid", note: "", source: "", created_at: due(-20) };
      PY.rows.push(r);
      if (i % 3 === 1) { PY.tx.push({ id: ++PY.txSeq, payment_id: r.id, amount: 15000, method: "mpesa", reference: "QF" + (1000000 + i * 7919).toString(36).toUpperCase().slice(0, 8), paid_on: due(-3), note: "", state: "ok", who: "Demo Admin", at: due(-3) }); }
      if (i % 3 === 2) { PY.tx.push({ id: ++PY.txSeq, payment_id: r.id, amount: 5000, method: "cash", reference: "", paid_on: due(-8), note: "", state: "ok", who: "Demo Admin", at: due(-8) }); }
    });
    [[0, "Dissent", 2000], [3, "Late team sheet", 1000], [7, "Violent conduct", 5000]].forEach(function (x, i) {
      var p = players[x[0] * 9] || players[0];
      PY.rows.push({ id: ++PY.seq, kind: "fine", team_id: p.team_id, player_id: p.id, title: "Fine: " + x[1] + " (" + p.name + ")", amount: x[2], paid: 0, due_date: due(i === 2 ? -2 : 10), status: "unpaid", note: "Created from Disciplinary", source: "disc:" + (i + 1), created_at: due(-4) });
    });
    PY.rows.forEach(pyRefresh); return PY;
  }
  function pySave() { try { localStorage.setItem(PY_KEY, JSON.stringify(PY)); } catch (e) {} }
  function pyRefresh(r) { var paid = PY.tx.filter(function (x) { return x.payment_id === r.id && x.state === "ok"; }).reduce(function (s2, x) { return s2 + x.amount; }, 0);
    r.paid = paid; if (r.status !== "waived") r.status = paid <= 0 ? "unpaid" : paid >= r.amount ? "paid" : "part"; }
  function pyRow(r) { var t = teams.filter(function (x) { return x.id === r.team_id; })[0], p = players.filter(function (x) { return x.id === r.player_id; })[0], d = new Date().toISOString().slice(0, 10);
    return { id: r.id, kind: r.kind, team_id: r.team_id, team: t ? t.name : "", player_id: r.player_id, player: p ? p.name : "", title: r.title, amount: r.amount, paid: r.paid,
      balance: r.status === "waived" ? 0 : Math.max(0, r.amount - r.paid), due_date: r.due_date, status: r.status, overdue: r.status !== "paid" && r.status !== "waived" && !!r.due_date && r.due_date < d, note: r.note, source: r.source, created_at: r.created_at }; }
  function paymentsApi(act, init, q) {
    var st = pyStore(), b = bodyOf(init), get = function (id) { return st.rows.filter(function (r) { return r.id === +id; })[0]; };
    if (act === "meta") return { success: true, data: { teams: teams.map(function (t) { return { id: t.id, name: t.name }; }).sort(function (a, c) { return a.name.localeCompare(c.name); }), settings: st.settings, manage: true, ownTeam: null, curl: true, callback_https: true, online: slPublicGw().map(function (g) { return g.label || ({ mpesa: "M-Pesa", mtn: "MTN Mobile Money", airtel: "Airtel Money", stripe: "Card (Stripe)" })[g.id]; }) } };
    if (act === "list") {
      var s0 = q.get("status") || "", k = q.get("kind") || "", tid = +(q.get("team_id") || 0), qq = (q.get("q") || "").toLowerCase();
      var rows = st.rows.map(pyRow).filter(function (r) { return (s0 === "open" ? (r.status === "unpaid" || r.status === "part") : !s0 || r.status === s0) && (!k || r.kind === k) && (!tid || r.team_id === tid) && (!qq || (r.title + " " + r.team + " " + r.player).toLowerCase().indexOf(qq) >= 0); });
      var ord = { unpaid: 0, part: 1, paid: 2, waived: 3 }; rows.sort(function (a, c) { return ord[a.status] - ord[c.status] || String(a.due_date || "9").localeCompare(String(c.due_date || "9")) || c.id - a.id; });
      var all = st.rows.map(pyRow), open = all.filter(function (r) { return r.status === "unpaid" || r.status === "part"; });
      return { success: true, data: { rows: rows, totals: { outstanding: open.reduce(function (s2, r) { return s2 + r.balance; }, 0), collected: all.reduce(function (s2, r) { return s2 + r.paid; }, 0), open_items: open.length, overdue: open.filter(function (r) { return r.overdue; }).length } } };
    }
    if (act === "history") { var h = get(q.get("id")); if (!h) return { success: false, message: "Charge not found", _status: 404 };
      return { success: true, data: { charge: pyRow(h), tx: st.tx.filter(function (x) { return x.payment_id === h.id; }).sort(function (a, c) { return c.id - a.id; }) } }; }
    if (act === "settings") { var m = b.mpesa || {}, om = st.settings.mpesa;
      st.settings = { registration_fee: +b.registration_fee || 0, instructions: String(b.instructions || ""), mpesa: { enabled: !!m.enabled, env: m.env === "live" ? "live" : "sandbox", shortcode: String(m.shortcode || "").replace(/\D/g, ""), type: m.type === "till" ? "till" : "paybill", account: m.account || "WCNL",
        has_key: m.clear_keys ? false : om.has_key || !!(m.consumer_key && m.consumer_secret), has_passkey: m.clear_keys ? false : om.has_passkey || !!m.passkey } };
      if (m.clear_keys) st.settings.mpesa.enabled = false; pySave(); return { success: true, data: st.settings, message: "Saved" }; }
    if (act === "charge") {
      if (!+b.team_id && !+b.player_id) return { success: false, message: "Choose who the charge is for.", _status: 422 };
      if (!String(b.title || "").trim()) return { success: false, message: "Give the charge a name, e.g. \"Registration 2027\".", _status: 422 };
      if (!(+b.amount > 0)) return { success: false, message: "Enter an amount in KSh.", _status: 422 };
      var r = get(b.id); if (!r) { r = { id: ++st.seq, status: "unpaid", paid: 0, source: "", created_at: new Date().toISOString() }; st.rows.push(r); }
      r.kind = b.kind || "other"; r.team_id = +b.team_id || null; r.player_id = +b.player_id || null; r.title = String(b.title).trim().slice(0, 160); r.amount = Math.round(+b.amount); r.due_date = b.due_date || null; r.note = b.note || "";
      pyRefresh(r); pySave(); return { success: true, data: pyRow(r), message: "Saved" }; }
    if (act === "bill") { var made = 0, skip = 0;
      if (!String(b.title || "").trim() || !(+b.amount > 0)) return { success: false, message: "Enter a name and an amount.", _status: 422 };
      (b.team_ids || []).forEach(function (t) { if (st.rows.some(function (r) { return r.team_id === +t && r.kind === "registration" && r.title === b.title; })) { skip++; return; }
        st.rows.push({ id: ++st.seq, kind: "registration", team_id: +t, player_id: null, title: b.title, amount: Math.round(+b.amount), paid: 0, due_date: b.due_date || null, status: "unpaid", note: "", source: "", created_at: new Date().toISOString() }); made++; });
      pySave(); return { success: true, data: { created: made, skipped: skip }, message: "Billed " + made + " team" + (made === 1 ? "" : "s") + (skip ? " (" + skip + " already billed)" : "") }; }
    if (act === "pay") { var c = get(b.payment_id); if (!c) return { success: false, message: "Charge not found", _status: 404 };
      if (!(+b.amount > 0)) return { success: false, message: "Enter the amount received.", _status: 422 };
      if (b.method === "mpesa" && b.reference && !/^[A-Z0-9]{8,12}$/i.test(b.reference)) return { success: false, message: "An M-Pesa code looks like QFT4ABC123 (letters and numbers).", _status: 422 };
      if (b.reference && st.tx.some(function (x) { return x.reference === String(b.reference).toUpperCase() && x.state === "ok"; })) return { success: false, message: "Reference " + b.reference + " has already been recorded.", _status: 409 };
      st.tx.push({ id: ++st.txSeq, payment_id: c.id, amount: Math.round(+b.amount), method: b.method || "cash", reference: String(b.reference || "").toUpperCase(), paid_on: b.paid_on || new Date().toISOString().slice(0, 10), note: "", state: "ok", who: "Demo Admin", at: new Date().toISOString() });
      pyRefresh(c); pySave(); return { success: true, data: pyRow(c), message: "Payment recorded" }; }
    if (act === "undo") { var tx = st.tx.filter(function (x) { return x.id === +b.tx_id; })[0]; if (!tx) return { success: false, message: "Payment not found", _status: 404 };
      st.tx = st.tx.filter(function (x) { return x !== tx; }); var c2 = get(tx.payment_id); pyRefresh(c2); pySave(); return { success: true, data: pyRow(c2), message: "Payment removed" }; }
    if (act === "waive") { var c3 = get(b.id); if (!c3) return { success: false, message: "Charge not found", _status: 404 }; c3.status = b.waive ? "waived" : "unpaid"; if (!b.waive) pyRefresh(c3); pySave(); return { success: true, data: pyRow(c3), message: b.waive ? "Charge waived" : "Charge restored" }; }
    if (act === "delete") { st.rows = st.rows.filter(function (r) { return r.id !== +b.id; }); st.tx = st.tx.filter(function (x) { return x.payment_id !== +b.id; }); pySave(); return { success: true, data: { id: +b.id }, message: "Charge deleted" }; }
    if (act === "import_fines") return { success: true, data: { created: 0 }, message: "No new fines to add" };
    if (act === "stk") return { success: false, message: "Demo only: M-Pesa prompts are not sent from the demo.", _status: 422 };
    return { success: false, message: "Unknown action", _status: 400 };
  }
  function transfersAdmin(act, init, q) {
    var st = trStore(), b = bodyOf(init);
    if (act === "meta") return { success: true, data: { teams: teams.map(function (t) { return { id: t.id, name: t.name, logo: t.logo_url || "" }; }).sort(function (a, c) { return a.name.localeCompare(c.name); }), settings: st.settings, window_now: trWinNow(st.settings), ownTeam: null, types: ["transfer", "loan", "arrival", "youth", "free_agent", "return", "farewell"] } };
    if (act === "players") return { success: true, data: players.filter(function (p) { return p.team_id === +q.get("team_id"); }).map(function (p) { return { id: p.id, name: p.name, position: p.position }; }) };
    if (act === "list") { var rows = trList(false, { team: +(q.get("team_id") || 0), type: q.get("type") || "" }); return { success: true, data: { moves: rows, stats: trStats(rows) } }; }
    if (act === "settings") { st.settings = { window_open: !!b.window_open, window_start: b.window_start || "", window_end: b.window_end || "", enforce_window: b.enforce_window !== false, title: b.title || "Transfer Centre", intro: b.intro || "" }; trSave(); return { success: true, data: st.settings }; }
    if (act === "delete") { st.rows = st.rows.filter(function (r) { return r.id !== +b.id; }); trSave(); return { success: true, data: { id: +b.id } }; }
    if (act === "save") {
      var pl = players.filter(function (p) { return p.id === +b.player_id; })[0], name = String(b.player_name || (pl ? pl.name : "")).trim();
      if (!name) return { success: false, message: "Enter the player's name" };
      if (!+b.to_team_id && !b.to_label && b.type !== "farewell") return { success: false, message: "Choose the team the player is joining" };
      if (st.settings.enforce_window !== false && (b.type === "transfer" || b.type === "loan") && b.status !== "cancelled" && !trWinNow(st.settings)) {
        var prev0 = st.rows.filter(function (r) { return r.id === +b.id; })[0];
        if ((!prev0 || (prev0.type !== "transfer" && prev0.type !== "loan") || (b.status === "confirmed" && prev0.status !== "confirmed")) && !b.override_window)
          return { success: false, code: "window_closed", message: "The transfer window is closed. Tick \u201cAllow outside the window\u201d to record it anyway as a league decision.", _status: 409 };
      }
      var old = st.rows.filter(function (r) { return r.id === +b.id; })[0];
      var r = { id: old ? old.id : ++st.seq, player_id: pl ? pl.id : null, player_name: name, position: b.position || (pl ? pl.position : ""), type: b.type, from_team_id: +b.from_team_id || null, from_label: b.from_label || "",
        to_team_id: +b.to_team_id || null, to_label: b.to_label || (b.type === "farewell" ? "A new chapter abroad" : ""), date: b.date || edNow().slice(0, 10), loan_until: b.type === "loan" ? b.loan_until || null : null, status: b.status, story: b.story || "",
        publish: !!b.publish, show_photo: !!b.show_photo, short_name: !!b.short_name, moved: old ? old.moved : false, updated_at: edNow(), updated_by: "demo" };
      if (!r.from_team_id && !r.from_label) r.from_label = { arrival: "New to the league", youth: "Youth academy", free_agent: "Free agent", "return": "Time away" }[r.type] || "";
      var moved = false; if (b.move_player && pl && r.to_team_id && r.status === "confirmed" && !r.moved) { r.moved = moved = true; }
      if (old) st.rows[st.rows.indexOf(old)] = r; else st.rows.unshift(r); trSave();
      return { success: true, data: trRow(r, false), moved: moved };
    }
    return { success: false, message: "Unknown action" };
  }
  var news = [{ id: 1, title: "Matchday preview: title race heats up", slug: "matchday-preview", excerpt: "Sample news article for the demo.", content: "<p>Sample news article for the demo.</p>",
    image: "", featured_image: "", category: "News", published_at: iso(-1), date: iso(-1), created_at: iso(-1), author: "WCNL Media", status: "published" }];

  function byTeam(list, q) {
    var tid = +(q.get("team_id") || 0);
    return tid ? list.filter(function (f) { return f.home_team_id === tid || f.away_team_id === tid; }) : list;
  }
  var DEMO_LOGO = svgLogo("#0a1f44", "#c9a227", "WC");
  // ---- Email Center (demo: nothing is really sent; data is kept in this browser)
  var EC_KEY = "wcnl:demoEmail";
  var EC_TPL = [["account_created", "Welcome / new account", "automation", "Welcome to {{site_name}}, {{first_name}}", "<h2>Welcome, {{first_name}}!</h2>\n<p>An account has been created for you on the {{site_name}} admin portal.</p>\n<p><strong>Username:</strong> {{username}}</p>\n<p>Your verification code is:</p>\n{{code_box}}\n<p>You'll be asked for this code the first time you sign in. It expires in 7 days. Your password will be given to you by the league office.</p>\n{{button:Sign in|{{login_url}}}}"], ["login_code", "Sign-in verification code", "automation", "{{code}} is your {{site_name}} verification code", "<h2>Your verification code</h2>\n<p>Hi {{first_name}}, use this code to finish signing in:</p>\n{{code_box}}\n<p>It expires in 15 minutes. If you didn't try to sign in, change your password straight away.</p>\n<p class=\"muted\">Device: {{device}} · IP: {{ip}} · {{time}}</p>"], ["new_device", "New device sign-in alert", "automation", "New sign-in to your {{site_name}} account", "<h2>New sign-in detected</h2>\n<p>Hi {{first_name}}, your account was just used to sign in from a new device.</p>\n<table class=\"kv\"><tr><td>Device</td><td>{{device}}</td></tr><tr><td>IP address</td><td>{{ip}}</td></tr><tr><td>Time</td><td>{{time}}</td></tr></table>\n<p>If this was you, there's nothing to do. If not, change your password now and tell the league office.</p>\n{{button:Review my account|{{login_url}}}}"], ["password_reset", "Password reset code", "automation", "Reset your {{site_name}} password", "<h2>Password reset</h2>\n<p>Hi {{first_name}}, we received a request to reset your password. Use this code:</p>\n{{code_box}}\n<p>It expires in 15 minutes. If you didn't ask for this, you can ignore this email.</p>"], ["password_changed", "Password changed notice", "automation", "Your {{site_name}} password was changed", "<h2>Password changed</h2>\n<p>Hi {{first_name}}, the password for your account ({{username}}) was changed on {{time}}.</p>\n<p>If you didn't do this, contact the league office immediately.</p>"], ["fixture_reminder", "Fixture reminder", "automation", "Match reminder: {{fixture}} on {{date}}", "<h2>Match reminder</h2>\n<p>Hi {{first_name}}, {{team}} has a match coming up.</p>\n<table class=\"kv\"><tr><td>Match</td><td>{{fixture}}</td></tr><tr><td>Date</td><td>{{date}}</td></tr><tr><td>Kick-off</td><td>{{kickoff}}</td></tr><tr><td>Venue</td><td>{{venue}}</td></tr></table>\n<p>Please make sure your team sheet is submitted on time. Good luck!</p>\n{{button:View fixtures|{{site_url}}/fixtures}}"], ["result_published", "Result published", "automation", "Full time: {{score}}", "<h2>Full time</h2>\n<p class=\"score\">{{score}}</p>\n<p>Hi {{first_name}}, the result for {{team}}'s match on {{date}} has been published.</p>\n{{button:See the standings|{{site_url}}/standings}}"], ["player_registered", "Player registration received", "automation", "We received your registration, {{first_name}}", "<h2>Registration received</h2>\n<p>Hi {{first_name}}, thank you for registering with {{team}}.</p>\n<table class=\"kv\"><tr><td>Reference</td><td>{{reference}}</td></tr><tr><td>Team</td><td>{{team}}</td></tr><tr><td>Position</td><td>{{position}}</td></tr><tr><td>Shirt number</td><td>{{shirt_number}}</td></tr><tr><td>Registration fee</td><td>{{fee}}</td></tr></table>\n<p>The league office will check your details (and payment, if there is a fee). We'll email you as soon as you are accepted.</p>"], ["player_approved", "Player accepted", "automation", "Welcome to {{site_name}}, {{first_name}}: you are registered", "<h2>You're in!</h2>\n<p>Hi {{first_name}}, your registration has been approved. You are now a registered {{team}} player in the {{site_name}}.</p>\n<table class=\"kv\"><tr><td>Reference</td><td>{{reference}}</td></tr><tr><td>Team</td><td>{{team}}</td></tr><tr><td>Position</td><td>{{position}}</td></tr><tr><td>Shirt number</td><td>{{shirt_number}}</td></tr></table>\n<p>{{note}}</p>\n<p>Good luck this season!</p>\n{{button:Visit the website|{{site_url}}}}"], ["player_rejected", "Player not accepted", "automation", "Your {{site_name}} registration", "<h2>About your registration</h2>\n<p>Hi {{first_name}}, we're sorry, but your registration with {{team}} (reference {{reference}}) could not be accepted.</p>\n<p>{{note}}</p>\n<p>If you think this is a mistake, please contact the league office.</p>"], ["email_check", "Confirm email address", "automation", "Confirm your email for {{site_name}}", "<h2>Confirm your email</h2>\n<p>Hi {{first_name}}, please confirm that this is your email address so we can keep you updated about {{what}}.</p>\n{{button:Confirm my email|{{link_url}}}}\n<p class=\"muted\">This link works once and expires in {{hours}} hours. If you did not sign up, ignore this email.</p>"], ["payment_link", "Secure payment link", "automation", "Complete your payment: {{title}}", "<h2>Time to pay</h2>\n<p>Hi {{first_name}}, {{intro}}</p>\n<table class=\"kv\"><tr><td>For</td><td>{{title}}</td></tr><tr><td>Amount</td><td>{{amount}}</td></tr><tr><td>Reference</td><td>{{reference}}</td></tr></table>\n{{button:Pay securely|{{link_url}}}}\n<p class=\"muted\">This link is only for you. It works until the payment is made and stops working on {{expires}}. Do not forward it. If it has expired, contact the league office for a new one.</p>"], ["payment_received", "Payment received", "automation", "Payment received: {{title}}", "<h2>Thank you</h2>\n<p>Hi {{first_name}}, we have received your payment.</p>\n<table class=\"kv\"><tr><td>For</td><td>{{title}}</td></tr><tr><td>Amount</td><td>{{amount}}</td></tr><tr><td>Paid with</td><td>{{method}}</td></tr><tr><td>Receipt</td><td>{{receipt}}</td></tr><tr><td>Date</td><td>{{time}}</td></tr></table>\n<p>Keep this email as your receipt.</p>"], ["team_invite", "Team invitation", "automation", "You are invited to join {{site_name}}", "<h2>Join the {{site_name}}</h2>\n<p>Hello{{name_comma}}, {{site_name}} invites {{team}} to apply to join the league.</p>\n<p>{{message}}</p>\n{{button:Apply to join|{{link_url}}}}\n<p class=\"muted\">This invitation is only for you and expires on {{expires}}.</p>"], ["team_received", "Team application received", "automation", "We received the application for {{team}}", "<h2>Application received</h2>\n<p>Hi {{first_name}}, thank you for applying to join the {{site_name}} with {{team}}.</p>\n<table class=\"kv\"><tr><td>Reference</td><td>{{reference}}</td></tr><tr><td>Team</td><td>{{team}}</td></tr></table>\n<p>The league office will review it. We will email you with the next steps.</p>"], ["team_approved", "Team accepted", "automation", "Welcome to {{site_name}}, {{team}}", "<h2>Welcome to the league!</h2>\n<p>Hi {{first_name}}, {{team}} has been accepted into the {{site_name}}.</p>\n<p>{{note}}</p>\n{{button:Visit the website|{{site_url}}}}"], ["team_rejected", "Team not accepted", "automation", "Your application to {{site_name}}", "<h2>About your application</h2>\n<p>Hi {{first_name}}, we're sorry, but the application for {{team}} (reference {{reference}}) could not be accepted at this time.</p>\n<p>{{note}}</p>\n<p>Please contact the league office if you have questions.</p>"], ["fixture_changed", "Fixture changed", "automation", "Fixture update: {{fixture}}", "<h2>Fixture update</h2>\n<p>Hi {{first_name}}, a match for {{team}} has changed.</p>\n<table class=\"kv\"><tr><td>Match</td><td>{{fixture}}</td></tr><tr><td>Date</td><td>{{date}}</td></tr><tr><td>Kick-off</td><td>{{kickoff}}</td></tr><tr><td>Venue</td><td>{{venue}}</td></tr></table>\n<h3>What changed</h3>\n{{changes_list}}\n<p>Please tell your players and staff.</p>\n{{button:View fixtures|{{site_url}}/fixtures}}"], ["fixture_postponed", "Match postponed or cancelled", "automation", "{{fixture}} has been {{status_word}}", "<h2>Match {{status_word}}</h2>\n<p>Hi {{first_name}}, the match below has been {{status_word}}.</p>\n<table class=\"kv\"><tr><td>Match</td><td>{{fixture}}</td></tr><tr><td>Was due</td><td>{{date}} at {{kickoff}}</td></tr><tr><td>Venue</td><td>{{venue}}</td></tr></table>\n<p>We will email you when a new date is set. Contact the league office if you have questions.</p>\n{{button:View fixtures|{{site_url}}/fixtures}}"], ["weekly_fixtures", "Weekly fixtures for team staff", "automation", "{{team}}: your matches this week", "<h2>Your matches this week</h2>\n<p>Hi {{first_name}}, here are {{team}}'s matches for the next 7 days.</p>\n{{matches_list}}\n<p>Please make sure team sheets are submitted on time.</p>\n{{button:View fixtures|{{site_url}}/fixtures}}"], ["missing_results", "Missing results alert (admins)", "automation", "{{count}} match result(s) still missing", "<h2>Results still missing</h2>\n<p>Hi {{first_name}}, these matches have finished but no score has been entered yet:</p>\n{{matches_list}}\n<p>Enter them in Fixtures &amp; Results so tables, stats and reports update.</p>\n{{button:Open Fixtures|{{admin_url}}/fixtures}}"], ["suspension_notice", "Suspension notice", "automation", "Suspension: {{player}} ({{team}})", "<h2>Suspension notice</h2>\n<p>Hi {{first_name}}, a player from {{team}} has been suspended.</p>\n<table class=\"kv\"><tr><td>Player</td><td>{{player}}</td></tr><tr><td>Reason</td><td>{{offense}}</td></tr><tr><td>Details</td><td>{{details}}</td></tr><tr><td>Ban</td><td>{{matches}} match(es)</td></tr></table>\n<p>The player must not be named in the team sheet until the ban has been served. You can appeal through the league office.</p>"], ["suspension_served", "Suspension served", "automation", "{{player}} is available again", "<h2>Suspension served</h2>\n<p>Hi {{first_name}}, {{player}} has served their ban ({{offense}}) and can be selected for {{team}} again.</p>"], ["fine_issued", "Fine issued", "automation", "Fine for {{team}}: {{amount}}", "<h2>Fine issued</h2>\n<p>Hi {{first_name}}, the league has issued a fine to {{team}}.</p>\n<table class=\"kv\"><tr><td>For</td><td>{{title}}</td></tr><tr><td>Amount</td><td>{{amount}}</td></tr><tr><td>Due by</td><td>{{due}}</td></tr><tr><td>Reference</td><td>{{reference}}</td></tr></table>\n<p>Please pay by the due date and quote the reference. Contact the league office if you want to appeal.</p>"], ["payment_reminder", "Payment due soon", "automation", "Reminder: {{title}} is due on {{due}}", "<h2>Payment reminder</h2>\n<p>Hi {{first_name}}, this is a friendly reminder that a payment is due soon.</p>\n<table class=\"kv\"><tr><td>For</td><td>{{title}}</td></tr><tr><td>Still to pay</td><td>{{balance}}</td></tr><tr><td>Due by</td><td>{{due}}</td></tr><tr><td>Reference</td><td>{{reference}}</td></tr></table>\n<p>If you have already paid, thank you, and please ignore this email.</p>"], ["payment_overdue", "Payment overdue", "automation", "Overdue: {{title}}", "<h2>Payment overdue</h2>\n<p>Hi {{first_name}}, the payment below was due on {{due}} and is now {{days}} day(s) late.</p>\n<table class=\"kv\"><tr><td>For</td><td>{{title}}</td></tr><tr><td>Still to pay</td><td>{{balance}}</td></tr><tr><td>Reference</td><td>{{reference}}</td></tr></table>\n<p>Please pay as soon as possible or contact the league office to agree a plan. If you have already paid, please send us your receipt.</p>"], ["admin_payment", "Payment received alert (admins)", "automation", "Payment received: {{amount}} for {{title}}", "<h2>Payment received</h2>\n<p>Hi {{first_name}}, an online payment has just come in.</p>\n<table class=\"kv\"><tr><td>For</td><td>{{title}}</td></tr><tr><td>Amount</td><td>{{amount}}</td></tr><tr><td>Paid with</td><td>{{method}}</td></tr><tr><td>Receipt</td><td>{{receipt}}</td></tr></table>\n{{button:Open Payments|{{admin_url}}/payments}}"], ["admin_new_application", "New application alert (admins)", "automation", "New {{kind}}: {{name}}", "<h2>New {{kind}}</h2>\n<p>Hi {{first_name}}, a new {{kind}} is waiting for review.</p>\n<table class=\"kv\"><tr><td>Name</td><td>{{name}}</td></tr><tr><td>Team</td><td>{{team}}</td></tr><tr><td>Reference</td><td>{{reference}}</td></tr><tr><td>Email</td><td>{{applicant_email}}</td></tr></table>\n{{button:Review it|{{review_url}}}}"], ["admin_fixtures_ready", "Fixtures waiting for approval (admins)", "automation", "Fixtures ready to approve: {{competition}}", "<h2>New fixtures are ready</h2>\n<p>Hi {{first_name}}, the fixtures for <strong>{{competition}}</strong> have been made and are waiting for approval. Nothing is on the website yet.</p>\n<table class=\"kv\"><tr><td>Plan</td><td>{{plan}}</td></tr><tr><td>Matches</td><td>{{matches}}</td></tr><tr><td>First match</td><td>{{first}}</td></tr><tr><td>Last match</td><td>{{last}}</td></tr></table>\n<p>Check the dates, venues and kick-off times, then approve to publish them.</p>\n{{button:Review fixtures|{{admin_url}}/fixture-generator}}"], ["registration_closing", "Player registration closing soon", "automation", "Player registration closes on {{deadline}}", "<h2>Registration closes soon</h2>\n<p>Hi {{first_name}}, player registration for the {{site_name}} closes on <strong>{{deadline}}</strong> ({{days}} day(s) left).</p>\n<p>Make sure every {{team}} player has registered and that any fees are paid before then.</p>\n{{button:Player registration|{{site_url}}/player-registration}}"], ["transfer_confirmed", "Transfer confirmed", "automation", "Transfer confirmed: {{player}}", "<h2>Transfer confirmed</h2>\n<p>Hi {{first_name}}, the league office has confirmed this player move.</p>\n<table class=\"kv\"><tr><td>Player</td><td>{{player}}</td></tr><tr><td>Type</td><td>{{move}}</td></tr><tr><td>From</td><td>{{from}}</td></tr><tr><td>To</td><td>{{to}}</td></tr><tr><td>Date</td><td>{{date}}</td></tr><tr><td>Loan until</td><td>{{loan_until}}</td></tr></table>\n{{button:Transfer Centre|{{site_url}}/news?tab=transfers}}"], ["transfer_window_open", "Transfer window open", "automation", "The transfer window is now open", "<h2>The transfer window is open</h2>\n<p>Hi {{first_name}}, transfers and loans can be registered with the league office from today until <strong>{{window_end}}</strong>.</p>\n<p>Send the paperwork early so moves are confirmed before the window closes.</p>\n{{button:Transfer Centre|{{site_url}}/news?tab=transfers}}"], ["transfer_window_closed", "Transfer window closed", "automation", "The transfer window is now closed", "<h2>The transfer window has closed</h2>\n<p>Hi {{first_name}}, the transfer window closed on {{window_end}}. New transfers and loans can no longer be registered until it opens again{{next_open}}.</p>"], ["loan_ending", "Loan ending soon", "automation", "Loan ending: {{player}} on {{loan_until}}", "<h2>Loan ending soon</h2>\n<p>Hi {{first_name}}, {{player}}'s loan from {{from}} to {{to}} ends on <strong>{{loan_until}}</strong>.</p>\n<p>After that date the player goes back to {{from}} automatically. Contact the league office before then if you want to extend the loan or make it permanent.</p>"], ["announcement", "General announcement", "custom", "Announcement from {{site_name}}", "<h2>Announcement</h2>\n<p>Dear {{first_name}},</p>\n<p>Write your message here.</p>\n<p>Regards,<br>{{site_name}}</p>"], ["newsletter", "Newsletter", "custom", "{{site_name}} news", "<h2>This week in the {{site_name}}</h2>\n<p>Hi {{first_name}},</p>\n<h3>Headlines</h3>\n<p>Add your stories here.</p>\n<h3>Upcoming fixtures</h3>\n<p>List the key games.</p>\n{{button:Visit the website|{{site_url}}}}"], ["meeting_notice", "Meeting notice", "custom", "Meeting notice: {{site_name}}", "<h2>Meeting notice</h2>\n<p>Dear {{first_name}},</p>\n<p>You are invited to a meeting.</p>\n<table class=\"kv\"><tr><td>Date</td><td>…</td></tr><tr><td>Time</td><td>…</td></tr><tr><td>Venue</td><td>…</td></tr></table>\n<p>Agenda:</p>\n<ol><li>…</li></ol>"], ["season_launch", "Season launch", "custom", "The new {{site_name}} season starts soon", "<h2>A new season is coming</h2>\n<p>Dear {{first_name}},</p>\n<p>We are pleased to announce that the new season of the {{site_name}} kicks off on <strong>[date]</strong>.</p>\n<h3>Key dates</h3>\n<table class=\"kv\"><tr><td>Player registration closes</td><td>[date]</td></tr><tr><td>Fixtures published</td><td>[date]</td></tr><tr><td>Opening matchday</td><td>[date]</td></tr></table>\n<p>Thank you for being part of the league. See you on the pitch!</p>\n{{button:Visit the website|{{site_url}}}}"], ["matchday_preview", "Matchday preview", "custom", "This weekend in the {{site_name}}", "<h2>This weekend's matches</h2>\n<p>Hi {{first_name}},</p>\n<p>Here are the big games coming up this weekend:</p>\n<ul><li>[Home team] vs [Away team], [day and time], [venue]</li><li>[Home team] vs [Away team], [day and time], [venue]</li></ul>\n<p>Come and support your team!</p>\n{{button:All fixtures|{{site_url}}/fixtures}}"], ["agm_notice", "AGM / general meeting notice", "custom", "Notice of the {{site_name}} general meeting", "<h2>Notice of general meeting</h2>\n<p>Dear {{first_name}},</p>\n<p>Every member club is invited to send up to two delegates to the general meeting.</p>\n<table class=\"kv\"><tr><td>Date</td><td>[date]</td></tr><tr><td>Time</td><td>[time]</td></tr><tr><td>Venue</td><td>[venue]</td></tr><tr><td>RSVP by</td><td>[date]</td></tr></table>\n<h3>Agenda</h3>\n<ol><li>Opening and apologies</li><li>Minutes of the last meeting</li><li>Chair's and treasurer's reports</li><li>Rule changes</li><li>Elections</li><li>Any other business</li></ol>\n<p>Proposals for the agenda must reach the league office by [date].</p>"], ["fee_reminder", "Fees reminder (bulk)", "custom", "Reminder: league fees are due", "<h2>League fees reminder</h2>\n<p>Dear {{first_name}},</p>\n<p>This is a reminder that [affiliation / registration] fees for the season are due by <strong>[date]</strong>.</p>\n<p>Clubs with unpaid fees may not be able to register players or play league matches.</p>\n<p>If you have already paid, thank you. Please contact the league office if you need help.</p>"], ["document_deadline", "Documents deadline", "custom", "Documents needed by [date]", "<h2>Documents needed</h2>\n<p>Dear {{first_name}},</p>\n<p>Please send the following to the league office by <strong>[date]</strong>:</p>\n<ul><li>[Team sheet / squad list]</li><li>[Player ID copies]</li><li>[Medical or insurance forms]</li></ul>\n<p>Late documents may delay player registration.</p>"], ["referee_appointment", "Referee appointment", "custom", "Your match appointment", "<h2>Match appointment</h2>\n<p>Hi {{first_name}},</p>\n<p>You have been appointed to the following match:</p>\n<table class=\"kv\"><tr><td>Match</td><td>[Home] vs [Away]</td></tr><tr><td>Date</td><td>[date]</td></tr><tr><td>Kick-off</td><td>[time]</td></tr><tr><td>Venue</td><td>[venue]</td></tr><tr><td>Role</td><td>[Referee / Assistant]</td></tr></table>\n<p>Please confirm by replying to this email and submit your match report within 24 hours of the final whistle.</p>"], ["weather_update", "Weather / pitch update", "custom", "Matchday update: [date]", "<h2>Matchday update</h2>\n<p>Dear {{first_name}},</p>\n<p>Because of [heavy rain / pitch conditions], the following matches on <strong>[date]</strong> are affected:</p>\n<ul><li>[Match]: [postponed / moved to venue / new time]</li></ul>\n<p>New dates will be announced as soon as possible.</p>\n{{button:Latest fixtures|{{site_url}}/fixtures}}"], ["award_winner", "Award winner", "custom", "Congratulations, [winner]!", "<h2>Congratulations!</h2>\n<p>Dear {{first_name}},</p>\n<p>We are delighted to announce that <strong>[winner]</strong> of [team] has won <strong>[award, e.g. Player of the Month]</strong>.</p>\n<p>[A short line about why they won.]</p>\n<p>The award will be presented at [event / match].</p>"], ["sponsor_thanks", "Sponsor thank-you", "custom", "Thank you from the {{site_name}}", "<h2>Thank you</h2>\n<p>Dear {{first_name}},</p>\n<p>On behalf of every club and player in the {{site_name}}, thank you for your support this season.</p>\n<p>[What the sponsorship made possible: kits, balls, transport, prizes.]</p>\n<p>We look forward to working with you again.</p>\n<p>With thanks,<br>{{site_name}}</p>"], ["office_closure", "Office closure", "custom", "League office closed [dates]", "<h2>League office closure</h2>\n<p>Dear {{first_name}},</p>\n<p>The league office will be closed from <strong>[date]</strong> to <strong>[date]</strong>. We reopen on [date].</p>\n<p>For urgent matchday issues, contact [name] on [phone].</p>"], ["feedback_survey", "Feedback survey", "custom", "Help us improve the {{site_name}}", "<h2>Tell us what you think</h2>\n<p>Dear {{first_name}},</p>\n<p>We want to make the league better for everyone. Please take two minutes to answer a few questions.</p>\n{{button:Start the survey|https://}}\n<p>Replace the button link with your survey address before sending.</p>"]];
  var EC_AUTO = {"account_created": {"enabled": true, "template": "account_created"}, "email_verify": {"enabled": true, "template": "login_code"}, "new_device": {"enabled": true, "template": "new_device", "mode": "alert"}, "password_reset": {"enabled": true, "template": "password_reset"}, "password_changed": {"enabled": true, "template": "password_changed"}, "fixture_reminder": {"enabled": false, "template": "fixture_reminder", "hours_before": 24}, "result_published": {"enabled": false, "template": "result_published"}, "player_registered": {"enabled": true, "template": "player_registered"}, "player_approved": {"enabled": true, "template": "player_approved"}, "player_rejected": {"enabled": true, "template": "player_rejected"}, "email_check": {"enabled": true, "template": "email_check"}, "payment_link": {"enabled": true, "template": "payment_link"}, "payment_received": {"enabled": true, "template": "payment_received"}, "team_invite": {"enabled": true, "template": "team_invite"}, "team_received": {"enabled": true, "template": "team_received"}, "team_approved": {"enabled": true, "template": "team_approved"}, "team_rejected": {"enabled": true, "template": "team_rejected"}, "fixture_changed": {"enabled": true, "template": "fixture_changed"}, "fixture_postponed": {"enabled": true, "template": "fixture_postponed"}, "weekly_fixtures": {"enabled": false, "template": "weekly_fixtures", "weekday": 1}, "missing_results": {"enabled": true, "template": "missing_results"}, "suspension_notice": {"enabled": true, "template": "suspension_notice"}, "suspension_served": {"enabled": true, "template": "suspension_served"}, "fine_issued": {"enabled": true, "template": "fine_issued"}, "payment_reminder": {"enabled": false, "template": "payment_reminder", "days_before": 3}, "payment_overdue": {"enabled": false, "template": "payment_overdue"}, "admin_payment": {"enabled": true, "template": "admin_payment"}, "admin_new_application": {"enabled": true, "template": "admin_new_application"}, "admin_fixtures_ready": {"enabled": true, "template": "admin_fixtures_ready"}, "registration_closing": {"enabled": false, "template": "registration_closing", "days_before": 3}, "transfer_confirmed": {"enabled": true, "template": "transfer_confirmed"}, "transfer_window_open": {"enabled": false, "template": "transfer_window_open"}, "transfer_window_closed": {"enabled": false, "template": "transfer_window_closed"}, "loan_ending": {"enabled": false, "template": "loan_ending", "days_before": 7}};
  var EC_SAMPLE = {"name": "Jane Achieng", "first_name": "Jane", "email": "jane@example.com", "username": "jane.achieng", "team": "Sample FC", "code": "482913", "device": "Chrome on Windows", "ip": "197.248.0.10", "fixture": "Sample FC vs Example United", "date": "Wed 16 Dec 2026", "kickoff": "15:00", "venue": "Moi Stadium", "score": "Sample FC 2 – 1 Example United", "reference": "WC-4821", "position": "Midfielder", "shirt_number": "8", "fee": "KSh 1,000", "note": "A note from the league office appears here.", "what": "your registration", "link_url": "https://westcnl.com/secure-link/", "hours": "48", "title": "Player registration fee", "amount": "KSh 1,000", "balance": "KSh 1,000", "intro": "your registration has been approved. Please pay the fee below.", "expires": "Tue 22 Dec 2026", "method": "MTN Mobile Money", "receipt": "MP2412ABC", "message": "We would love to have you in the league.", "name_comma": " Jane", "status_word": "postponed", "player": "John Otieno", "offense": "Red Card", "details": "Sent off in Sample FC v Example United", "matches": "1", "due": "Tue 22 Dec 2026", "days": "3", "kind": "player registration", "applicant_email": "john@example.com", "review_url": "https://admin.westcnl.com/player-registrations", "deadline": "Tue 22 Dec 2026", "competition": "Premier League 2027", "plan": "Premier League 2027 fixtures", "first": "Tue 22 Dec 2026", "last": "Wed 14 Apr 2027", "move": "Loan", "from": "Example United", "to": "Sample FC", "loan_until": "Tue 22 Dec 2026", "window_end": "Tue 22 Dec 2026", "next_open": " on Tue 22 Dec 2026", "count": "2", "changes_list": "<ul><li>Kick-off: 13:00 → 15:00</li><li>Venue: Kisumu Grounds → Moi Stadium</li></ul>", "matches_list": "<ul><li>Sample FC vs Example United, Wed 16 Dec 2026, 15:00</li><li>Riverside FC vs Sample FC, Tue 22 Dec 2026, 13:00</li></ul>", "_trusted": {"changes_list": 1, "matches_list": 1}};
  var EC_USERS = [["Demo Admin", "demo@example.com", "admin", null], ["Grace Wanjiru", "grace@example.com", "admin", null]].concat(teams.map(function (t, i) { return [["Coach", "Manager"][i % 2] + " " + t.name.split(" ")[0], "staff" + t.id + "@example.com", "team_manager", t.id]; }))
    .concat([["Ref. Otieno", "ref1@example.com", "official", null], ["Ref. Kamau", "ref2@example.com", "official", null]]);
  function ecState() {
    var st = null; try { st = JSON.parse(localStorage.getItem(EC_KEY) || "null"); } catch (e) {}
    if (!st) st = { settings: { enabled: false, transport: "smtp", from_email: "", from_name: "Western Conference", reply_to: "", smtp_host: "", smtp_port: 587, smtp_secure: "tls", smtp_user: "", smtp_pass_set: false,
        site_url: "https://westcnl.com", admin_url: "https://admin.westcnl.com", batch_size: 20, footer_text: "Western Conference · Kisumu, Kenya · info@westcnl.com",
        automations: JSON.parse(JSON.stringify(EC_AUTO)), cron_url: "https://admin.westcnl.com/api/email_center.php?action=cron&key=(shown on the live site)" },
      templates: [], log: [], nextId: 100 };
    // add any ready templates / automations this browser hasn't seen yet (like the live site seeding new ones)
    var have = {}; st.templates.forEach(function (t) { have[t.slug] = 1; });
    EC_TPL.forEach(function (t, i) { if (!have[t[0]]) st.templates.push({ id: 1000 + i, slug: t[0], name: t[1], category: t[2], subject: t[3], body: t[4], is_system: t[2] === "automation" ? 1 : 0 }); });
    st.settings.automations = st.settings.automations || {};
    for (var ak in EC_AUTO) if (!st.settings.automations[ak]) st.settings.automations[ak] = JSON.parse(JSON.stringify(EC_AUTO[ak]));
    return st;
  }
  function ecSave(st) { try { localStorage.setItem(EC_KEY, JSON.stringify(st)); } catch (e) {} }
  function ecEsc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function ecRender(st, subject, body, vars, unsub) {
    var N = "#0a1f44", G = "#c9a227", site = "Western Conference";
    try { var b = JSON.parse(localStorage.getItem("wcnl:demoExtras") || "null"); if (b && b.branding && b.branding.site_name) site = b.branding.site_name; } catch (e) {}
    var V = { site_name: site, site_url: st.settings.site_url, login_url: st.settings.admin_url + "/login", year: "2026", time: new Date().toLocaleString() };
    for (var k in vars) V[k] = vars[k];
    function fill(t, html) { return t.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, function (m, k) { k = k.toLowerCase(); if (k === "code_box") return m; if (html && /_list$/.test(k) && V._trusted && V._trusted[k]) return String(V[k]); return V[k] != null && typeof V[k] !== "object" ? (html ? ecEsc(V[k]) : V[k]) : ""; }); }
    var subj = fill(subject || "", false);
    var b2 = fill((body || "").replace(/<script[\s\S]*?<\/script>/gi, ""), true)
      .replace("{{code_box}}", '<div style="margin:16px 0;text-align:center"><span style="display:inline-block;background:' + N + ';color:' + G + ';font-size:30px;font-weight:700;letter-spacing:8px;padding:14px 26px;border:2px solid ' + G + ';border-radius:8px;font-family:Courier New,monospace">' + ecEsc(V.code || "") + '</span></div>')
      .replace(/\{\{button:([^|}]+)\|([^}]*)\}\}/g, function (m, l, u) { return /^(https?:|mailto:)/i.test(u) ? '<div style="margin:20px 0;text-align:center"><a href="' + u + '" style="display:inline-block;background:' + N + ';color:' + G + ';text-decoration:none;font-weight:700;padding:12px 26px;border:2px solid ' + G + ';border-radius:6px">' + l + '</a></div>' : ""; });
    var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;background:#eef1f6}a{color:' + N + '}h2{color:' + N + ';font-size:22px;margin:0 0 12px}h3{color:' + N + ';font-size:16px;margin:18px 0 6px}p,li{font-size:15px;line-height:1.6;color:#1f2937}.muted{color:#6b7280;font-size:13px}.score{font-size:24px;font-weight:700;color:' + N + ';text-align:center}table.kv{border-collapse:collapse;width:100%;margin:8px 0}table.kv td{border:1px solid #e5d9a8;padding:8px 10px;font-size:14px}table.kv td:first-child{background:#fbf7e9;color:' + N + ';font-weight:600;width:35%}</style></head><body>' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef1f6;padding:24px 0"><tr><td align="center"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border:2px solid ' + G + ';border-radius:10px;overflow:hidden;font-family:Arial,Helvetica,sans-serif">' +
      '<tr><td style="background:' + N + ';padding:22px 24px;text-align:center;border-bottom:4px solid ' + G + '"><img src="' + DEMO_LOGO + '" alt="" height="56" style="height:56px;display:block;margin:0 auto 10px;background:#fff;padding:4px;border:2px solid ' + G + ';border-radius:8px"><div style="color:' + G + ';font-size:20px;font-weight:700">' + ecEsc(site) + '</div></td></tr>' +
      '<tr><td style="padding:28px 28px 20px">' + b2 + '</td></tr><tr><td style="background:' + N + ';color:#d6dbe6;font-size:12px;line-height:1.6;padding:16px 24px;text-align:center;border-top:3px solid ' + G + '">' + ecEsc(st.settings.footer_text || site) + (unsub ? '<br><a href="#" style="color:' + G + '">Unsubscribe from these emails</a>' : "") + '</td></tr></table></td></tr></table></body></html>';
    return { subject: subj, html: html };
  }
  function ecRecipients(b) {
    var out = {}, gs = b.groups || [];
    EC_USERS.forEach(function (u) {
      var hit = gs.indexOf("all_users") >= 0 || gs.indexOf("role:" + u[2]) >= 0 || (u[3] && (gs.indexOf("team_staff") >= 0 || gs.indexOf("team:" + u[3]) >= 0));
      if (hit) out[u[1]] = { email: u[1], name: u[0] };
    });
    String(b.emails || "").split(/[\s,;]+/).forEach(function (e) { if (/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(e)) out[e.toLowerCase()] = { email: e.toLowerCase(), name: "" }; });
    return Object.keys(out).map(function (k) { return out[k]; });
  }
  function emailCenter(act, init) {
    var st = ecState(), b = {}; try { b = JSON.parse((init && init.body) || "{}"); } catch (e) {}
    switch (act) {
      case "overview":
        var roles = {}; EC_USERS.forEach(function (x) { roles[x[2]] = (roles[x[2]] || 0) + 1; });
        var stats = { sent: st.log.filter(function (l) { return l.status === "sent"; }).length };
        return { success: true, data: { settings: st.settings, brand: { site_name: "Western Conference", short_name: "WCNL", logo_url: DEMO_LOGO }, stats: stats, roles: roles, teams: teams.map(function (t) { return { id: t.id, name: t.name }; }), player_emails: false, queued: 0, templates: st.templates } };
      case "save_settings":
        var keep = st.settings.smtp_pass_set; for (var k in b) if (k !== "smtp_pass" && k !== "smtp_pass_clear") st.settings[k] = b[k];
        st.settings.smtp_pass_set = b.smtp_pass_clear ? false : (keep || !!b.smtp_pass); ecSave(st); return { success: true, data: st.settings, message: "Saved" };
      case "save_template":
        if (!b.name || !b.subject || !b.body) return { success: false, message: "Name, subject and message are required" };
        var t = st.templates.filter(function (x) { return x.id === b.id; })[0];
        if (t) { t.name = b.name; t.subject = b.subject; t.body = b.body; } else { t = { id: st.nextId++, slug: b.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name: b.name, category: "custom", subject: b.subject, body: b.body, is_system: 0 }; st.templates.push(t); }
        ecSave(st); return { success: true, id: t.id, message: "Template saved" };
      case "delete_template": st.templates = st.templates.filter(function (x) { return x.id !== b.id || x.is_system; }); ecSave(st); return { success: true };
      case "reset_template":
        var o = EC_TPL.filter(function (x) { return x[0] === b.slug; })[0], tt = st.templates.filter(function (x) { return x.slug === b.slug; })[0];
        if (o && tt) { tt.name = o[1]; tt.subject = o[3]; tt.body = o[4]; ecSave(st); } return { success: true };
      case "preview":
        var r = ecRender(st, b.subject, b.body, EC_SAMPLE, b.bulk);
        return { success: true, subject: r.subject, html: r.html };
      case "recipients": var rl = ecRecipients(b); return { success: true, count: rl.length, sample: rl.slice(0, 50) };
      case "send":
        if (!st.settings.enabled) return { success: false, message: "Turn on email sending in Settings first." };
        var list = ecRecipients(b); if (!list.length) return { success: false, message: "No valid recipients" };
        var bid = "demo" + Date.now(), kind = list.length > 1 || (b.groups || []).length ? "bulk" : "single";
        list.forEach(function (x) { st.log.unshift({ id: st.nextId++, batch_id: bid, kind: kind, to_email: x.email, to_name: x.name, subject: ecRender(st, b.subject, "", { first_name: (x.name || "there").split(" ")[0] }).subject, status: "sent", error: null, created_at: new Date().toISOString().replace("T", " "), sent_at: new Date().toISOString().replace("T", " ") }); });
        st.log = st.log.slice(0, 500); ecSave(st);
        return kind === "single" ? { success: true, sent: 1, message: "Demo: email to " + list[0].email + " recorded (not really sent)." } : { success: true, batch_id: bid, queued: list.length, message: list.length + " emails queued" };
      case "process": return { success: true, data: { sent: ecRecipients(b).length || st.log.filter(function (l) { return l.batch_id === b.batch_id; }).length, failed: 0, remaining: 0 } };
      case "cancel": return { success: true, cancelled: 0 };
      case "test": return /@/.test(b.to || "") ? { success: true, message: "Demo: a test email to " + b.to + " would be sent now. (The demo doesn't send real emails.)" } : { success: false, message: "Enter a valid email address" };
      case "log": return { success: true, data: st.log.slice(0, 50), total: st.log.length, page: 1 };
      case "run_scheduled": return { success: true, data: { reminders: 0, results: 0, events: 0 } };
    }
    return { success: false, message: "Unknown action" };
  }
  var GOAL_OV = {}; try { GOAL_OV = JSON.parse(localStorage.getItem("wcnl:demoGoals") || "{}") || {}; } catch (e) {}
  function matchEvents(act, init, q) {
    var fl = fixtures.filter(function (f) { return f.status === "completed"; });
    if (act === "fixtures") {
      var qq = (q.get("q") || "").toLowerCase(), cid = +(q.get("competition_id") || 0);
      var list = fl.filter(function (f) { return (!qq || (f.homeTeam.name + " " + f.awayTeam.name).toLowerCase().indexOf(qq) >= 0) && (!cid || f.competition_id === cid); })
        .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id; }).slice(0, +(q.get("limit") || 60));
      return { success: true, data: list.map(function (f) { var ev = mockEvents(f).goals; return { id: f.id, date: f.date, home: f.homeTeam.name, away: f.awayTeam.name, homeScore: f.homeScore, awayScore: f.awayScore,
        competition: f.division, goals: ev.length, assists: ev.filter(function (g) { return g.assistId; }).length, yellows: mockCards(f).filter(function (c) { return c.type === "yellow"; }).length, reds: mockCards(f).filter(function (c) { return c.type === "red"; }).length }; }) };
    }
    var fid = act === "save" ? +(bodyOf(init).fixture_id || 0) : +(q.get("id") || 0), f = fl.filter(function (x) { return x.id === fid; })[0];
    if (!f) return { success: false, message: "Match not found", _status: 404 };
    function sq(tid) { return players.filter(function (p) { return p.team_id === tid; }).map(function (p) { return { id: p.id, name: p.name, position: p.position }; }); }
    var home = sq(f.home_team_id), away = sq(f.away_team_id);
    if (act === "save") {
      var b = bodyOf(init), ids = { home: home.map(function (p) { return p.id; }), away: away.map(function (p) { return p.id; }) }, rows = [];
      for (var i = 0; i < (b.goals || []).length; i++) { var g = b.goals[i], side = g.team === "away" ? "away" : "home", pid = +g.player_id || 0, aid = +g.assist_player_id || 0;
        if (pid && ids[side].indexOf(pid) < 0) return { success: false, message: "A scorer isn't in the " + (side === "home" ? f.homeTeam.name : f.awayTeam.name) + " squad.", _status: 422 };
        if (aid && ids[side].indexOf(aid) < 0) return { success: false, message: "An assist must come from the scoring team (" + (side === "home" ? f.homeTeam.name : f.awayTeam.name) + ").", _status: 422 };
        if (aid && aid === pid) return { success: false, message: "A player can't assist their own goal.", _status: 422 };
        rows.push({ id: +g.id || 0, team: side, player_id: pid || null, minute: Math.max(0, Math.min(130, +g.minute || 0)), assist_player_id: aid || null }); }
      if (b.goals) { GOAL_OV[fid] = rows; try { localStorage.setItem("wcnl:demoGoals", JSON.stringify(GOAL_OV)); } catch (e) {} }
      if (b.cards) {
        for (var ci = 0; ci < b.cards.length; ci++) { var cc = b.cards[ci], cs = cc.team === "away" ? "away" : "home";
          if (!+cc.player_id) return { success: false, message: "Choose the player for every card.", _status: 422 };
          if (ids[cs].indexOf(+cc.player_id) < 0) return { success: false, message: "A booked player isn't in the " + (cs === "home" ? f.homeTeam.name : f.awayTeam.name) + " squad.", _status: 422 }; }
        CARD_OV[fid] = b.cards.map(function (c, i) { return { id: +c.id || fid * 100 + 70 + i, team: c.team === "away" ? "away" : "home", minute: Math.max(0, Math.min(130, +c.minute || 0)), player_id: +c.player_id, type: c.type === "red" ? "red" : "yellow", reason: String(c.reason || "").slice(0, 200) }; });
        try { localStorage.setItem("wcnl:demoCards", JSON.stringify(CARD_OV)); } catch (e) {}
      }
    }
    return { success: true, message: act === "save" ? "Saved" : null, data: { fixture: { id: f.id, date: f.date, home: f.homeTeam.name, away: f.awayTeam.name, homeScore: f.homeScore, awayScore: f.awayScore },
      goals: mockEvents(f).goals.map(function (g) { return { id: g.id, team: g.side, minute: g.minute, player_id: g.playerId, assist_player_id: g.assistId || null }; }), cards: mockCards(f), squads: { home: home, away: away },
      bans: act === "save" && (bodyOf(init).cards || []).some(function (c) { return c.type === "red"; }) ? "Created 1 match ban from cards" : null } };
  }
  var CARD_OV = {}; try { CARD_OV = JSON.parse(localStorage.getItem("wcnl:demoCards") || "{}") || {}; } catch (e) {}
  function mockCards(f) {
    if (CARD_OV[f.id]) return CARD_OV[f.id];
    return mockEvents(f).cards.map(function (c, i) { return { id: f.id * 100 + 70 + i, team: c.side, minute: c.minute, player_id: c.playerId, type: c.card, reason: c.card === "red" ? "Serious foul play" : "" }; });
  }
  function cardsSummary() {
    var pl = {}, tm = {}, tot = { yellow: 0, red: 0 };
    fixtures.filter(function (f) { return f.status === "completed"; }).forEach(function (f) {
      mockCards(f).forEach(function (c) {
        var p = players.filter(function (x) { return x.id === c.player_id; })[0]; if (!p) return;
        var t = c.team === "away" ? f.awayTeam.name : f.homeTeam.name, k = c.type === "red" ? "red" : "yellow"; tot[k]++;
        if (!pl[p.id]) pl[p.id] = { id: p.id, name: p.name, team: t, position: p.position, yellow: 0, red: 0 }; pl[p.id][k]++;
        if (!tm[t]) tm[t] = { name: t, yellow: 0, red: 0, fair: 0 }; tm[t][k]++; tm[t].fair += k === "red" ? 3 : 1;
      });
    });
    return { success: true, data: { totals: tot, players: Object.keys(pl).map(function (k) { return pl[k]; }), teams: Object.keys(tm).map(function (k) { return tm[k]; }) } };
  }
  function mockEvents(mf) {
    function squad(tid) { return players.filter(function (p) { return p.team_id === tid; }); }
    var goals = [], cards = [];
    if (mf.status === "completed") {
      [["home", mf.home_team_id, mf.homeScore], ["away", mf.away_team_id, mf.awayScore]].forEach(function (x, si) {
        var sq = squad(x[1]).filter(function (p) { return p.position !== "Goalkeeper"; });
        for (var g = 0; g < x[2]; g++) { var p = sq[(g + mf.id) % sq.length]; goals.push({ playerId: p.id, player: p.name, teamId: x[1], side: x[0], minute: 9 + ((g * 23 + mf.id * 7 + si * 11) % 80), type: g === 1 && si === 0 ? "penalty" : "regular" }); }
        var cp = sq[(mf.id + si) % sq.length]; cards.push({ playerId: cp.id, player: cp.name, teamId: x[1], side: x[0], card: "yellow", minute: 30 + ((mf.id * 13 + si * 17) % 55) });
      });
      if (mf.id % 7 === 3) { var rsq = squad(mf.away_team_id), rp = rsq[(mf.id >> 1) % rsq.length]; cards.push({ playerId: rp.id, player: rp.name, teamId: mf.away_team_id, side: "away", card: "red", minute: 78 }); }
      goals.forEach(function (g, i) { g.id = mf.id * 100 + i; var ap = demoAssist(g, mf, g.teamId); if (ap) { g.assistId = ap.id; g.assist = ap.name; } });
      var ov = GOAL_OV[mf.id];
      if (ov) goals = ov.map(function (o, i) {
        var tid = o.team === "away" ? mf.away_team_id : mf.home_team_id, p = players.filter(function (x) { return x.id === +o.player_id; })[0], a = players.filter(function (x) { return x.id === +o.assist_player_id; })[0];
        return { id: o.id || mf.id * 100 + 50 + i, playerId: p ? p.id : null, player: p ? p.name : "Unknown", teamId: tid, side: o.team === "away" ? "away" : "home", minute: +o.minute || 0, type: "regular", assistId: a ? a.id : null, assist: a ? a.name : null };
      });
      goals.sort(function (a, b) { return a.minute - b.minute; }); cards.sort(function (a, b) { return a.minute - b.minute; });
    }
    return { goals: goals, cards: cards };
  }
  function ordinal(n) { var s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  // demo assists: a teammate (not the scorer, not the keeper) set up most goals
  function demoAssist(g, f, tid) {
    if ((g.minute + f.id) % 5 === 0) return null;
    var sq = players.filter(function (p) { return p.team_id === tid && p.id < 5000 && p.position !== "Goalkeeper" && p.id !== g.playerId; });
    return sq.length ? sq[(g.minute * 3 + f.id) % sq.length] : null;
  }
  function demoMvp(tid, key, goalsMap) {
    var pick = (ptGet(tid).mvp || {})[key]; if (!pick || !pick.player_id) return null;
    var p = players.filter(function (x) { return x.id === +pick.player_id && x.team_id === tid; })[0]; if (!p) return null;
    return { id: p.id, name: p.name, position: p.position, number: p.jersey_number, photo: p.photo || null, goals: (goalsMap[p.id] || {}).goals || 0, note: pick.note || "" };
  }
  function teamSeason(tid) {
    var team = teams.filter(function (t) { return t.id === tid; })[0]; if (!team) return { success: false, message: "Team not found" };
    var today = iso(0), done = function (f) { return f.status === "completed" && f.homeScore != null; };
    var groups = {}; fixtures.forEach(function (f) { (groups[f.division] = groups[f.division] || []).push(f); });
    function blank(t) { return { id: t.id, name: t.name, played: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, gd: 0, points: 0 }; }
    function brief(f) { if (!f) return null; var h = f.home_team_id === tid, o = { id: f.id, date: f.date, time: f.time, home: h, opponent: h ? f.awayTeam.name : f.homeTeam.name };
      if (f.homeScore != null) { var us = h ? f.homeScore : f.awayScore, th = h ? f.awayScore : f.homeScore; o.score = us + "–" + th; o.result = us > th ? "W" : us === th ? "D" : "L"; } return o; }
    var overall = blank(team), ofx = [], comps = [];
    Object.keys(groups).forEach(function (name) {
      var fx = groups[name], mine = fx.filter(function (f) { return f.home_team_id === tid || f.away_team_id === tid; });
      if (!mine.length) return;
      var league = DIVS.some(function (dv) { return dv.name === name; }), rows = {};
      if (league) teams.forEach(function (t) { if (t.division === name) rows[t.id] = blank(t); });
      fx.forEach(function (f) {
        [[f.homeTeam, f.homeScore, f.awayScore], [f.awayTeam, f.awayScore, f.homeScore]].forEach(function (x) {
          var r = rows[x[0].id] || (rows[x[0].id] = blank(x[0])); if (!done(f)) return;
          r.played++; r.gf += x[1]; r.ga += x[2]; r.gd = r.gf - r.ga; if (x[1] > x[2]) { r.wins++; r.points += 3; } else if (x[1] === x[2]) { r.draws++; r.points++; } else r.losses++;
        });
      });
      var tb = Object.keys(rows).map(function (k) { return rows[k]; }).sort(function (a, b) {
        if (!!a.played !== !!b.played) return a.played ? -1 : 1; if (!a.played) return a.name.localeCompare(b.name);
        return b.points - a.points || b.gd - a.gd || b.gf - a.gf || b.wins - a.wins || a.name.localeCompare(b.name); });
      tb.forEach(function (r, i) { r.pos = i + 1; });
      var me = tb.filter(function (r) { return r.id === tid; })[0];
      var played = mine.filter(done).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
      var up = mine.filter(function (f) { return !done(f) && f.date >= today; }).sort(function (a, b) { return a.date > b.date ? 1 : -1; });
      var sc = {}, as = {}, cards = { yellow: 0, red: 0 }, cs = 0, big = null;
      played.forEach(function (f) {
        var ev = mockEvents(f); ev.goals.forEach(function (g) { if (g.teamId === tid) { sc[g.playerId] = sc[g.playerId] || { id: g.playerId, name: g.player, goals: 0 }; sc[g.playerId].goals++;
          var ap = g.assistId ? { id: g.assistId, name: g.assist } : null; if (ap) { as[ap.id] = as[ap.id] || { id: ap.id, name: ap.name, assists: 0 }; as[ap.id].assists++; } } });
        ev.cards.forEach(function (c) { if (c.teamId === tid) cards[c.card]++; });
        var b = brief(f), p2 = b.score.split("–").map(Number); if (!p2[1]) cs++; if (p2[0] > p2[1] && (!big || p2[0] - p2[1] > big.margin)) { big = b; big.margin = p2[0] - p2[1]; }
        ofx.push(f);
      });
      var lb = brief(played[0]);
      comps.push({ key: name, name: league ? name + " 2026" : name, division: league ? name : null, type: league ? "league" : "cup", record: me, position: league ? me.pos : null, teams: tb.length,
        positionLabel: league ? (me.played ? ordinal(me.pos) + " of " + tb.length : "Not started") : (up.length ? "Still in the competition" : lb && lb.result === "L" ? "Knocked out" : "Waiting for the next round"),
        table: league ? tb.map(function (r) { return { pos: r.pos, id: r.id, name: r.name, played: r.played, wins: r.wins, draws: r.draws, losses: r.losses, gd: r.gd, points: r.points, isTeam: r.id === tid }; }) : [],
        form: played.slice(0, 5).map(function (f) { return brief(f).result; }), cleanSheets: cs, biggestWin: big,
        topScorers: Object.keys(sc).map(function (k) { return sc[k]; }).sort(function (a, b) { return b.goals - a.goals; }).slice(0, 5), cards: cards,
        topAssists: { source: "matches", list: Object.keys(as).map(function (k) { return as[k]; }).sort(function (a, b) { return b.assists - a.assists || a.name.localeCompare(b.name); }).slice(0, 5) },
        mvp: demoMvp(tid, name, sc),
        next: brief(up[0]), last: lb, matches: mine.length });
    });
    comps.sort(function (a, b) { return a.type !== b.type ? (a.type === "league" ? -1 : 1) : b.matches - a.matches; });
    comps.forEach(function (c, i) { c.primary = i === 0; });
    var all = {}, alla = {}; ofx.sort(function (a, b) { return a.date < b.date ? 1 : -1; }).forEach(function (f) {
      var b = brief(f), p2 = b.score.split("–").map(Number); overall.played++; overall.gf += p2[0]; overall.ga += p2[1];
      if (b.result === "W") { overall.wins++; overall.points += 3; } else if (b.result === "D") { overall.draws++; overall.points++; } else overall.losses++;
      mockEvents(f).goals.forEach(function (g) { if (g.teamId === tid) { all[g.playerId] = all[g.playerId] || { id: g.playerId, name: g.player, goals: 0 }; all[g.playerId].goals++;
        var ap = g.assistId ? { id: g.assistId, name: g.assist } : null; if (ap) { alla[ap.id] = alla[ap.id] || { id: ap.id, name: ap.name, assists: 0 }; alla[ap.id].assists++; } } });
    });
    overall.gd = overall.gf - overall.ga; overall.form = ofx.slice(0, 5).map(function (f) { return brief(f).result; });
    overall.topScorers = Object.keys(all).map(function (k) { return all[k]; }).sort(function (a, b) { return b.goals - a.goals; }).slice(0, 5);
    overall.topAssists = { source: "matches", list: Object.keys(alla).map(function (k) { return alla[k]; }).sort(function (a, b) { return b.assists - a.assists || a.name.localeCompare(b.name); }).slice(0, 5) };
    overall.mvp = demoMvp(tid, "all", all);
    return { success: true, data: { team: { id: tid, name: team.name }, overall: overall, competitions: comps } };
  }
  // ---- team portals (footer, colours, admin access) — demo state in localStorage
  var PT_KEY = "wcnl:demoPortal";
  function ptState() {
    var st = null; try { st = JSON.parse(localStorage.getItem(PT_KEY) || "null"); } catch (e) {}
    if (!st) { st = { teams: {} };
      st.teams[1] = { allow_theme: true, theme: { primary: "#c8102e", accent: "#ffffff", navBg: "#7a0a1c", navText: "#ffffff", footerBg: "#7a0a1c", footerText: "#ffffff", footerAccent: "#ffd166" },
        footer: { enabled: true, image: LOGOS[0], title: "Rapudo Saints", motto: "Faith, grit and goals", vision: "To grow the best youth football programme in the west and give every player a pathway.", layout: "left" },
        mvp: { all: { player_id: 12, note: "Ever-present in midfield and our top scorer. Voted by the coaching staff." }, "Premier Division": { player_id: 13, note: "Key goals in the league run." } } };
      st.teams[2] = { allow_theme: false, theme: {}, footer: { enabled: true, image: LOGOS[1], title: "Riverside United FC", motto: "United by the river", vision: "", layout: "center" } };
    }
    return st;
  }
  function ptGet(tid) { var t = ptState().teams[tid] || {}; return { team_id: tid, allow_theme: !!t.allow_theme, theme: t.theme || {}, footer: t.footer || { enabled: false, image: "", title: "", motto: "", vision: "", layout: "left" }, mvp: t.mvp || {}, staff: t.staff || demoStaff(tid) }; }
  function demoStaff(tid) {
    var t = teams.filter(function (x) { return x.id === tid; })[0]; if (!t) return [];
    var F = ["Peter", "Grace", "Samuel", "Mercy", "Joseph", "Faith", "David", "Ruth"], L = ["Otieno", "Wanjiru", "Mutua", "Akinyi", "Kiprop", "Njeri", "Ouma", "Chebet"], n = function (k) { return F[(tid + k) % F.length] + " " + L[(tid * 3 + k) % L.length]; };
    return [
      { id: "m" + tid, name: t.manager || n(0), role: "Manager", photo: "", since: String(2016 + tid % 8), qualifications: "CAF C coaching licence", bio: "Leads the first team and the club's football plan. Known for a high-pressing style and giving young players a chance.", email: "", phone: "" },
      { id: "a" + tid, name: n(1), role: "Assistant Coach", photo: "", since: String(2019 + tid % 6), qualifications: "FKF Level 1", bio: "Runs training sessions and set pieces, and looks after the reserve players.", email: "", phone: "" },
      { id: "g" + tid, name: n(2), role: "Goalkeeping Coach", photo: "", since: String(2020 + tid % 5), qualifications: "", bio: "Former goalkeeper who trains the club's three keepers every week.", email: "", phone: "" },
      { id: "p" + tid, name: n(3), role: "Physio", photo: "", since: String(2021 + tid % 4), qualifications: "Diploma in Physiotherapy, First aid", bio: "Keeps the squad fit and manages injury recovery.", email: "", phone: "" }];
  }
  function ptSave(tid, f) { var st = ptState(), t = st.teams[tid] || (st.teams[tid] = {}); ["allow_theme", "theme", "footer", "mvp", "staff"].forEach(function (k) { if (k in f) t[k] = f[k]; });
    if (t.mvp) Object.keys(t.mvp).forEach(function (k) { var pk = t.mvp[k]; if (!pk || !players.some(function (p) { return p.id === +pk.player_id && p.team_id === tid; })) delete t.mvp[k]; });
    try { localStorage.setItem(PT_KEY, JSON.stringify(st)); } catch (e) { return null; } return ptGet(tid); }

  /* ---- Fan MVP voting (demo: votes kept in this browser, seeded with sample fan votes) ---- */
  var FV_DEF = { enabled: true, title: "Fan MVP", intro: "Your vote, your hero. Pick the player who made the difference.", monthly: true, season: true, potm: true,
    potm_hours: 168, results: "after_vote", shortlist_size: 8, season_nominees: [], season_closes: "", season_label: "", ip_limit: 8 };
  function fvCfg() { var c = null; try { c = JSON.parse(localStorage.getItem("wcnl:demoFanvote") || "null"); } catch (e) {} return Object.assign({}, FV_DEF, c || {}); }
  function fvStore() { var s = null; try { s = JSON.parse(localStorage.getItem("wcnl:demoVotes") || "null"); } catch (e) {} return s && s.v === 1 ? s : { v: 1, votes: {}, mine: {}, reset: {} }; }
  function fvSave(s) { try { localStorage.setItem("wcnl:demoVotes", JSON.stringify(s)); } catch (e) {} }
  function fvP(p) { var tm = teams[p.team_id - 1]; return { id: p.id, name: p.name, teamId: p.team_id, team: p.team, teamLogo: tm ? tm.logo || "" : "", photo: p.photo || "", position: p.position, number: p.number, goals: p.goals, assists: p.assists }; }
  function fvSeed(key, id) { var h = 0, s = key + ":" + id; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function fvYm(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); }
  function fvRank(list, n) { return list.filter(function (p) { return p.score > 0; }).sort(function (a, b) { return b.score - a.score || b.goals - a.goals || (a.name < b.name ? -1 : 1); }).slice(0, n); }
  function fvMonth(cfg, ym, current) {
    var st = {}, from = ym + "-01";
    fixtures.forEach(function (f) { if (f.status !== "completed" || String(f.date).slice(0, 7) !== ym) return; mockEvents(f).goals.forEach(function (g) {
      if (g.playerId) (st[g.playerId] = st[g.playerId] || { g: 0, a: 0 }).g++; if (g.assistId) (st[g.assistId] = st[g.assistId] || { g: 0, a: 0 }).a++; }); });
    var list = players.map(function (p) { var x = st[p.id] || { g: 0, a: 0 }; return Object.assign(fvP(p), { periodGoals: x.g, periodAssists: x.a, score: x.g * 2 + x.a }); }), basis = "month";
    var noms = fvRank(list, cfg.shortlist_size);
    if (noms.length < 3) { noms = fvRank(players.map(function (p) { return Object.assign(fvP(p), { periodGoals: null, periodAssists: null, score: p.goals * 2 + p.assists }); }), cfg.shortlist_size); basis = "season"; }
    var y = +ym.slice(0, 4), m = +ym.slice(5, 7), close = new Date(y, m, 1, 0, 0, 0) - 1000;
    return { key: "month-" + ym, type: "month", title: "Player of the Month", subtitle: new Date(y, m - 1, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" }), basis: basis,
      closesAt: new Date(close).toISOString(), open: current && Date.now() <= close, nominees: noms.map(function (n) { delete n.score; return n; }) };
  }
  function fvSeason(cfg) {
    var ids = (cfg.season_nominees || []).map(Number).filter(function (id) { return players.some(function (p) { return p.id === id; }); }), noms, basis;
    if (ids.length) { noms = ids.map(function (id) { return fvP(players.filter(function (p) { return p.id === id; })[0]); }); basis = "chosen"; }
    else { noms = fvRank(players.map(function (p) { return Object.assign(fvP(p), { score: p.goals * 2 + p.assists }); }), cfg.shortlist_size).map(function (n) { delete n.score; return n; }); basis = "season"; }
    var close = cfg.season_closes ? new Date(String(cfg.season_closes).replace(" ", "T")).getTime() : null, yr = cfg.season_label || String(new Date().getFullYear());
    return { key: "season-" + String(yr).replace(/[^0-9A-Za-z-]/g, ""), type: "season", title: "Season Fan MVP", subtitle: yr + " season", basis: basis, closesAt: close ? new Date(close).toISOString() : null, open: !close || Date.now() <= close, nominees: noms };
  }
  function fvMatch(cfg, f) {
    var c = {}; mockEvents(f).goals.forEach(function (g) { if (g.playerId) (c[g.playerId] = c[g.playerId] || { g: 0, a: 0 }).g++; if (g.assistId) (c[g.assistId] = c[g.assistId] || { g: 0, a: 0 }).a++; });
    var noms = players.filter(function (p) { return p.team_id === f.home_team_id || p.team_id === f.away_team_id; }).map(function (p) { var x = c[p.id] || { g: 0, a: 0 };
      return Object.assign(fvP(p), { side: p.team_id === f.home_team_id ? "home" : "away", matchGoals: x.g, matchAssists: x.a }); })
      .sort(function (a, b) { return (b.matchGoals * 2 + b.matchAssists) - (a.matchGoals * 2 + a.matchAssists) || (a.side < b.side ? -1 : a.side > b.side ? 1 : a.name < b.name ? -1 : 1); });
    var kick = new Date(f.date + "T" + (f.time || "15:00")).getTime(), close = kick + 2 * 36e5 + cfg.potm_hours * 36e5;
    return { key: "match-" + f.id, type: "match", title: "Player of the Match", subtitle: f.homeTeam.name + " " + f.homeScore + "–" + f.awayScore + " " + f.awayTeam.name, fixtureId: f.id, date: f.date,
      home: f.homeTeam.name, away: f.awayTeam.name, homeLogo: f.homeTeam.logo || "", awayLogo: f.awayTeam.logo || "", homeScore: f.homeScore, awayScore: f.awayScore, competition: f.division || "",
      closesAt: new Date(close).toISOString(), open: Date.now() <= close, nominees: noms };
  }
  function fvCounts(s, r) {
    var o = {}; if (!s.reset[r.key]) r.nominees.forEach(function (n, i) { var base = r.type === "match" ? 40 : r.type === "season" ? 260 : 160, sd = fvSeed(r.key, n.id); o[n.id] = Math.max(0, Math.round(base / (i + 1.4) + sd % (base / 3))); });
    var v = s.votes[r.key] || {}; Object.keys(v).forEach(function (k) { o[k] = (o[k] || 0) + v[k]; }); return o;
  }
  function fvFinish(s, r, cfg, admin) {
    var counts = fvCounts(s, r), total = 0; Object.keys(counts).forEach(function (k) { total += counts[k]; });
    var mine = admin ? null : (s.mine[r.key] != null ? s.mine[r.key] : null), show = admin || cfg.results === "live" || (cfg.results === "after_vote" && mine != null) || !r.open;
    r.total = total; r.myVote = mine; r.showResults = show;
    if (show) { r.nominees.forEach(function (n) { n.votes = counts[n.id] || 0; n.pct = total ? Math.round(1000 * n.votes / total) / 10 : 0; });
      var lead = r.nominees.slice().sort(function (a, b) { return b.votes - a.votes; })[0]; r.leader = lead && lead.votes ? lead.id : null; }
    return r;
  }
  function fvRecent() { return fixtures.filter(function (f) { return f.status === "completed" && f.homeScore != null; }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id; }); }
  function fanVote(act, init, q) {
    var cfg = fvCfg(), s = fvStore(), pub = { enabled: cfg.enabled, title: cfg.title, intro: cfg.intro, results: cfg.results, potm: cfg.potm };
    if (act === "current" || act === "list") {
      var rounds = [];
      if (cfg.enabled && cfg.monthly) rounds.push(fvFinish(s, fvMonth(cfg, fvYm(new Date()), true), cfg));
      if (cfg.enabled && cfg.season) rounds.push(fvFinish(s, fvSeason(cfg), cfg));
      var matches = [];
      if (cfg.enabled && cfg.potm) fvRecent().slice(0, 40).forEach(function (f) { if (matches.length >= 9) return; var r = fvMatch(cfg, f); if (!r.open) return; r = fvFinish(s, r, cfg); r.nominees = r.nominees.slice(0, 3); matches.push(r); });
      var hall = [1, 2, 3, 4].map(function (k) { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - k); var ym = fvYm(d), r = fvMonth(cfg, ym, false);
        r = fvFinish(s, r, cfg, true); var w = r.nominees.slice().sort(function (a, b) { return b.votes - a.votes; })[0]; if (!w || !r.total) return null;
        return { key: r.key, title: "Player of the Month", subtitle: r.subtitle, winner: w, votes: w.votes, total: r.total, pct: Math.round(100 * w.votes / r.total) }; }).filter(Boolean);
      return { success: true, data: { settings: pub, rounds: rounds, matches: matches, hall: hall, now: new Date().toISOString() } };
    }
    if (act === "match") {
      var f = fixtures.filter(function (x) { return x.id === +(q.get("id") || 0); })[0];
      if (!f) return { success: false, message: "Match not found", _status: 404 };
      if (f.status !== "completed") return { success: false, message: "Voting opens at full time.", _status: 409 };
      return { success: true, data: { settings: pub, round: fvFinish(s, fvMatch(cfg, f), cfg) } };
    }
    if (act === "vote") {
      var b = bodyOf(init), key = String(b.round || ""), r;
      if (/^month-/.test(key)) r = fvMonth(cfg, key.slice(6), key.slice(6) === fvYm(new Date()));
      else if (/^season-/.test(key)) r = fvSeason(cfg);
      else if (/^match-/.test(key)) { var mf = fixtures.filter(function (x) { return x.id === +key.slice(6); })[0]; if (mf) r = fvMatch(cfg, mf); }
      if (!r || r.key !== key || !r.open) return { success: false, message: "This vote has closed.", _status: 409 };
      if (!r.nominees.some(function (n) { return n.id === +b.player_id; })) return { success: false, message: "That player is not on the shortlist.", _status: 400 };
      if (s.mine[key] != null) return { success: false, message: "You've already voted in this poll.", data: fvFinish(s, r, cfg), _status: 409 };
      s.mine[key] = +b.player_id; s.votes[key] = s.votes[key] || {}; s.votes[key][b.player_id] = (s.votes[key][b.player_id] || 0) + 1; fvSave(s);
      return { success: true, data: fvFinish(s, r, cfg) };
    }
    return { success: false, message: "Unknown action", _status: 400 };
  }
  function fanVoteAdmin(act, init, q) {
    var cfg = fvCfg(), s = fvStore();
    if (act === "overview" || act === "list") {
      var open = [fvFinish(s, fvMonth(cfg, fvYm(new Date()), true), cfg, true), fvFinish(s, fvSeason(cfg), cfg, true)];
      var polls = open.map(function (r) { return { key: r.key, label: r.title + " · " + r.subtitle, votes: r.total, lastVote: new Date().toISOString() }; });
      fvRecent().slice(0, 6).forEach(function (f) { var r = fvFinish(s, fvMatch(cfg, f), cfg, true); polls.push({ key: r.key, label: "Player of the Match · " + r.subtitle, votes: r.total, lastVote: f.date }); });
      return { success: true, data: { settings: cfg, open: open, polls: polls } };
    }
    if (act === "round") {
      var key = String(q.get("key") || ""), r;
      if (/^month-/.test(key)) r = fvMonth(cfg, key.slice(6), key.slice(6) === fvYm(new Date())); else if (/^season-/.test(key)) r = fvSeason(cfg);
      else { var mf = fixtures.filter(function (x) { return x.id === +key.slice(6); })[0]; if (mf) r = fvMatch(cfg, mf); }
      if (!r) return { success: false, message: "Unknown poll", _status: 400 };
      r = fvFinish(s, r, cfg, true); r.nominees.sort(function (a, b) { return b.votes - a.votes; }); return { success: true, data: r };
    }
    if (act === "players") return { success: true, data: players.map(function (p) { return { id: p.id, name: p.name, team: p.team, goals: p.goals, assists: p.assists }; }).sort(function (a, b) { return a.name.localeCompare(b.name); }) };
    var b = bodyOf(init);
    if (act === "settings") {
      var v = { enabled: !!b.enabled, title: String(b.title || "").trim().slice(0, 40) || "Fan MVP", intro: String(b.intro || "").trim().slice(0, 200), monthly: !!b.monthly, season: !!b.season, potm: !!b.potm,
        potm_hours: Math.max(6, Math.min(336, +b.potm_hours || 168)), results: ["live", "after_vote", "after_close"].indexOf(b.results) >= 0 ? b.results : "after_vote",
        shortlist_size: Math.max(3, Math.min(12, +b.shortlist_size || 8)), season_nominees: (b.season_nominees || []).map(Number).filter(Boolean).slice(0, 12),
        season_closes: b.season_closes || "", season_label: String(b.season_label || "").slice(0, 20), ip_limit: Math.max(1, Math.min(50, +b.ip_limit || 8)) };
      try { localStorage.setItem("wcnl:demoFanvote", JSON.stringify(v)); } catch (e) {}
      return { success: true, data: v, message: "Saved" };
    }
    if (act === "reset") { var k = String(b.round || ""); s.reset[k] = 1; delete s.votes[k]; delete s.mine[k]; fvSave(s); return { success: true, data: { deleted: 1 } }; }
    return { success: false, message: "Unknown action", _status: 400 };
  }
  function demoExtras() { var e = null; try { e = JSON.parse(localStorage.getItem("wcnl:demoExtras") || "null"); } catch (x) {} return e || {}; }
  function demoMedia() { return demoExtras().media || { fit: "contain", banners: "cover", hover_zoom: false }; }
  function demoFooter() { return demoExtras().footer || { enabled: true, image: DEMO_LOGO, title: "Western Conference", motto: "One league. One community.", vision: "Growing football across the west, from grassroots to the top flight, with fair play at the heart of every match.", layout: "left" }; }
  // ---- Automations (admin /automations) ----
  var AU_JOBS = [["league_tables","Rebuild league tables","Results","Recalculates every league table (played, won, drawn, lost, goals, points) from all completed results, so corrected or deleted scores are always reflected.",true],["player_totals","Player goals and assists","Results","Counts each player's goals and assists from the goal events entered for matches (Goals & Assists page) and updates their season totals.",true],["card_bans","Card suspensions","Discipline","Creates a match ban automatically for every red card, and for every set of yellow cards a player reaches this season (limits below). Cards are entered on the Goals, Assists & Cards page or by officials.",true],["suspensions","Suspensions served","Discipline","Counts the matches a suspended player's team has played since the ban and lowers \"matches remaining\". When it reaches 0 the ban is marked completed.",true],["fines_to_payments","Fines to Payments","Payments","Every fine given in Disciplinary becomes a charge on the Payments page (due in 14 days), so it can be tracked until it is paid.",true],["match_reports","Automatic match reports","News","When a result is entered, writes a short \"Full time\" news story with the score and scorers. Choose to publish straight away or keep as a draft to check first.",true],["missing_results","Missing result alerts","Results","Lists matches that finished more than 3 hours ago without a score on this page and emails admins once a day if Email Center is on.",true],["transfer_window","Transfer window open/close","Transfers","Opens the transfer window on its start date and closes it on its end date (dates set in Transfers Desk).",true],["loan_returns","Loan returns","Transfers","When a loan's end date passes, moves the player back to their parent club and records it.",true],["email_scheduled","Fixture reminders and result emails","Email","Sends the Email Center reminder before kick-off and the full-time result email to team managers and coaches (each also has its own switch in Email Center).",true],["housekeeping","Housekeeping","System","Removes expired sign-in codes, automation logs older than 30 days and email logs older than 180 days.",true]], AU_KEY = "wcnl-demo-automations", AU = null;
  var AU_SAMPLE = { league_tables: [6, "Updated 6 table rows"], player_totals: [4, "Updated 4 players' goals/assists"], suspensions: [1, "1 ban served and completed, 2 counting down"],
    match_reports: [2, "Published 2 match reports"], missing_results: [0, "Every finished match has a score"], transfer_window: [0, "Transfer window is already correct"],
    loan_returns: [0, "No loans have ended"], card_bans: [2, "Created 2 match bans from cards"], fines_to_payments: [1, "Added 1 fine to Payments"], email_scheduled: [0, "Email Center sending is off"], housekeeping: [12, "Cleared 12 old log rows and codes"] };
  function auStore() {
    if (AU) return AU;
    try { AU = JSON.parse(localStorage.getItem(AU_KEY) || "null"); } catch (e) { AU = null; }
    if (AU && AU.v === 2) return AU;
    var jobs = {}; AU_JOBS.forEach(function (j) { jobs[j[0]] = { enabled: j[4] }; });
    AU = { v: 2, settings: { enabled: true, traffic: true, interval: 10, report_mode: "publish", report_days: 3, card_yellow_limit: 5, card_yellow_ban: 1, card_red_ban: 1, jobs: jobs }, state: { last_run: Math.floor(Date.now() / 1000) - 420, last_source: "traffic", missing: 0 }, log: [] };
    var t = Date.now() - 420000;
    AU_JOBS.forEach(function (j, i) { var x = AU_SAMPLE[j[0]] || [0, "Done"]; AU.log.push({ job: j[0], source: "traffic", ok: 1, changed: x[0], message: x[1], ms: 20 + i * 7, created_at: new Date(t - i * 900).toISOString() }); });
    [["match_reports", 1, "Published 1 match report", 26], ["league_tables", 3, "Updated 3 table rows", 26], ["player_totals", 2, "Updated 2 players' goals/assists", 26], ["housekeeping", 30, "Cleared 30 old log rows and codes", 50]].forEach(function (x) {
      AU.log.push({ job: x[0], source: "cron", ok: 1, changed: x[1], message: x[2], ms: 31, created_at: new Date(Date.now() - x[3] * 3600000).toISOString() }); });
    return AU;
  }
  function auSave() { try { localStorage.setItem(AU_KEY, JSON.stringify(AU)); } catch (e) {} }
  function auRun(only) {
    var st = auStore(), out = {}, now = new Date().toISOString();
    AU_JOBS.forEach(function (j) {
      if (only ? only !== j[0] : !(st.settings.jobs[j[0]] || {}).enabled) return;
      var msg = { league_tables: "All tables already match the results", player_totals: "All player totals already match", suspensions: "No bans changed", match_reports: "No new results to report",
        missing_results: "Every finished match has a score", transfer_window: "Transfer window is already correct", loan_returns: "No loans have ended", card_bans: "No new card suspensions", fines_to_payments: "No new fines", email_scheduled: "Email Center sending is off", housekeeping: "Nothing to clear" }[j[0]] || "Done";
      out[j[0]] = { ok: true, changed: 0, message: msg };
      st.log.unshift({ job: j[0], source: "admin", ok: 1, changed: 0, message: msg, ms: 12, created_at: now });
    });
    st.log = st.log.slice(0, 200); if (!only) { st.state.last_run = Math.floor(Date.now() / 1000); st.state.last_source = "admin"; } auSave();
    return { success: true, ran: true, jobs: out };
  }
  function automationsApi(act, init) {
    var st = auStore(), b = bodyOf(init);
    if (act === "tick") return { success: true, ran: false, reason: "not due" };
    if (act === "save") {
      ["enabled", "traffic"].forEach(function (k) { if (k in b) st.settings[k] = !!b[k]; });
      if (b.interval) st.settings.interval = Math.max(5, Math.min(240, +b.interval || 10));
      if (b.report_mode === "publish" || b.report_mode === "draft") st.settings.report_mode = b.report_mode;
      ["card_yellow_limit", "card_yellow_ban", "card_red_ban"].forEach(function (k) { if (b[k]) st.settings[k] = +b[k]; });
      if (b.report_days) st.settings.report_days = Math.max(1, Math.min(14, +b.report_days || 3));
      if (b.jobs) Object.keys(b.jobs).forEach(function (k) { if (st.settings.jobs[k]) st.settings.jobs[k] = { enabled: !!b.jobs[k].enabled }; });
      auSave(); return { success: true, data: st.settings, message: "Saved" };
    }
    if (act === "run") return auRun(b.job || null);
    var last = {}, week = {}, wk = Date.now() - 7 * 864e5;
    st.log.forEach(function (l) { if (!last[l.job]) last[l.job] = l; if (Date.parse(l.created_at) > wk) week[l.job] = (week[l.job] || 0) + (+l.changed || 0); });
    var miss = fixtures.filter(function (f) { return f.status !== "completed" && f.status !== "cancelled" && f.status !== "postponed" && Date.parse(f.fixture_date + "T" + (f.time || "15:00") + ":00") < Date.now() - 3 * 3600000 && Date.parse(f.fixture_date) > Date.now() - 21 * 864e5; })
      .slice(0, 100).map(function (f) { return { id: f.id, fixture_date: f.fixture_date, fixture_time: f.time || "15:00:00", home: f.home_team_name || f.home_team, away: f.away_team_name || f.away_team }; });
    st.state.missing = miss.length;
    return { success: true, data: { settings: st.settings, state: st.state, mail_on: false, server_time: new Date().toISOString(),
      cron_url: "https://admin.westcnl.com/api/automations.php?action=cron&key=(your-private-key)",
      jobs: AU_JOBS.map(function (j) { var l = last[j[0]]; return { key: j[0], name: j[1], group: j[2], description: j[3], week: week[j[0]] || 0,
        last: l ? { at: l.created_at, ok: !!l.ok, changed: +l.changed, message: l.message, source: l.source } : null }; }),
      log: st.log.slice(0, 60), missing: miss } };
  }
  // ---- Player Registration (Update 56)
  var RG = null, RG_KEY = "wcnl:demoReg";
  function rgPhoto(seed) {
    var bg = ["#dbeafe", "#fde68a", "#dcfce7", "#fce7f3", "#e0e7ff"][seed % 5], sk = ["#8d5524", "#c68642", "#6b3e26", "#a0662b", "#4a2c17"][seed % 5];
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 200"><rect width="160" height="200" fill="' + bg + '"/><circle cx="80" cy="78" r="38" fill="' + sk + '"/><path d="M18 200c4-44 30-66 62-66s58 22 62 66z" fill="#0a1f44"/><path d="M66 134l14 22 14-22" fill="#c9a227"/></svg>';
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  function rgLocal(days) { var d = new Date(Date.now() + days * 864e5); d.setHours(18, 0, 0, 0); var z = function (n) { return ("0" + n).slice(-2); }; return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()) + "T18:00"; }
  function rgStore() {
    if (RG) return RG;
    try { RG = JSON.parse(localStorage.getItem(RG_KEY) || "null"); } catch (e) { RG = null; }
    if (RG && RG.v === 1) return RG;
    RG = { v: 1, seq: 0, settings: { enabled: true, opens_at: "", deadline: rgLocal(21), fee: 1000, min_age: 0, max_squad: 0, intro: "Registration for the 2027 season is open. Pay the KSh 1,000 fee by M-Pesa and bring your ID to your first match.", closed_message: "" }, rows: [] };
    var seed = [["Brian", "Ochieng", 0, "2004-03-11", "Forward", 23, "paid"], ["Kevin", "Wafula", 1, "2009-08-02", "Goalkeeper", 30, "unpaid"], ["Faith", "Akinyi", 2, "2001-12-19", "Midfielder", 14, "paid"],
      ["Samuel", "Kiptoo", 3, "1998-06-25", "Defender", 33, "part"], ["Peter", "Mwangi", 4, "2007-01-30", "Defender", 26, "unpaid"]];
    seed.forEach(function (x, i) {
      var t = teams[x[2] * 3 % teams.length];
      RG.rows.push({ id: ++RG.seq, ref: "R" + (4821 + i * 137) + "AB", player_id: 9000 + i, team_id: t.id, team: t.name, first_name: x[0], last_name: x[1], name: x[0] + " " + x[1], dob: x[3], position: x[4], number: x[5],
        email: x[0].toLowerCase() + "." + x[1].toLowerCase() + "@example.com", phone: "07" + (12000000 + i * 1234567), photo: rgPhoto(i), guardian_name: x[3] > "2008-12-31" ? "Grace " + x[1] : "", guardian_phone: x[3] > "2008-12-31" ? "0722 000 00" + i : "",
        status: "pending", note: "", email_status: "Received email: sent", created_at: new Date(Date.now() - (i + 1) * 5.3e6).toISOString(), reviewed_at: null, reviewed_by: "",
        payment: { id: 500 + i, amount: 1000, paid: x[6] === "paid" ? 1000 : x[6] === "part" ? 500 : 0, status: x[6] } });
    });
    return RG;
  }
  var RG_TD = {"nav_label":["Menu link","Register"],"kicker":["Small heading above the title","Join the league"],"title":["Page title","Player Registration"],"subtitle":["Subtitle","Join your team for the new season. It takes about three minutes."],"closes_label":["Deadline label","Closes"],"left_label":["Time left label","left"],"fee_label":["Fee label","Registration fee"],"step_team":["Step 1 heading","Your team"],"team_label":["Team question","Team you are registering with"],"team_placeholder":["Team picker placeholder","Choose your team"],"team_search":["Team search box","Search teams"],"step_about":["Step 2 heading","About you"],"first_name":["First name label","First name"],"last_name":["Last name label","Last name"],"dob":["Date of birth label","Date of birth"],"email":["Email label","Email address"],"email_hint":["Email hint","We'll email you when you are accepted."],"phone":["Phone label","Phone"],"guardian_note":["Under-18 note","Players under 18 need a parent or guardian to agree to this registration."],"guardian_name":["Guardian name label","Parent / guardian full name"],"guardian_phone":["Guardian phone label","Parent / guardian phone"],"guardian_consent":["Guardian consent text","I am the parent or guardian and I agree to this player being registered and their photo being shown on the website."],"step_position":["Step 3 heading","Position and shirt number"],"position_label":["Position label","Position"],"number_label":["Shirt number label","Shirt number"],"number_hint":["Shirt number hint (no team yet)","Choose your team to see which numbers are free."],"step_photo":["Step 4 heading","Your photo"],"photo_text":["Photo instructions","Take a clear photo of your face, looking at the camera, on a plain background. It will be shown with your name on the website and team pages."],"photo_take":["Take photo button","Take a photo"],"photo_choose":["Choose photo button","Choose from gallery"],"step_confirm":["Step 5 heading","Confirm"],"consent":["Consent text","My details are correct, and I agree to my name, team, position, number and photo being shown on the website."],"review_note":["Note under the consent","Your registration is checked by the league office before you appear on the website. Your email, phone and date of birth are never shown publicly."],"submit":["Submit button","Submit registration"],"done_title":["Success heading","Registration sent"],"done_text":["Success message","Thank you, {name}. Your registration with {team} has been received."],"done_ref":["Reference label","Your reference"],"done_pay":["Payment step","Pay the registration fee: {fee}."],"done_check":["Next step: checking","The league office checks your details and payment."],"done_accept":["Next step: accepted","When you are accepted, we email you and you appear on your team's page."],"closed_title":["Closed heading","Player registration is closed"],"closed_text":["Closed message","Registration is not open at the moment. Please check back later or contact your team manager."],"deadline_text":["Deadline passed message","The registration deadline has passed. Please contact your team manager or the league office."],"soon_title":["Not open yet heading","Registration opens soon"],"soon_text":["Not open yet message","Come back when registration opens."],"home_button":["Back button","Back to the home page"]};
  var CUR_LIST = [{"code":"KES","symbol":"KSh","name":"Kenyan shilling"},{"code":"UGX","symbol":"USh","name":"Ugandan shilling"},{"code":"TZS","symbol":"TSh","name":"Tanzanian shilling"},{"code":"RWF","symbol":"FRw","name":"Rwandan franc"},{"code":"BIF","symbol":"FBu","name":"Burundian franc"},{"code":"SSP","symbol":"SSP","name":"South Sudanese pound"},{"code":"ETB","symbol":"Br","name":"Ethiopian birr"},{"code":"SOS","symbol":"Sh.So.","name":"Somali shilling"},{"code":"CDF","symbol":"FC","name":"Congolese franc"},{"code":"SDG","symbol":"SDG","name":"Sudanese pound"},{"code":"ERN","symbol":"Nfk","name":"Eritrean nakfa"},{"code":"DJF","symbol":"Fdj","name":"Djiboutian franc"},{"code":"ZAR","symbol":"R","name":"South African rand"},{"code":"NGN","symbol":"₦","name":"Nigerian naira"},{"code":"GHS","symbol":"GH₵","name":"Ghanaian cedi"},{"code":"ZMW","symbol":"K","name":"Zambian kwacha"},{"code":"MWK","symbol":"MK","name":"Malawian kwacha"},{"code":"MZN","symbol":"MT","name":"Mozambican metical"},{"code":"EGP","symbol":"E£","name":"Egyptian pound"},{"code":"MAD","symbol":"DH","name":"Moroccan dirham"},{"code":"USD","symbol":"$","name":"US dollar"},{"code":"EUR","symbol":"€","name":"Euro"},{"code":"GBP","symbol":"£","name":"British pound"},{"code":"CAD","symbol":"CA$","name":"Canadian dollar"},{"code":"AUD","symbol":"A$","name":"Australian dollar"},{"code":"AED","symbol":"AED","name":"UAE dirham"},{"code":"SAR","symbol":"SAR","name":"Saudi riyal"},{"code":"INR","symbol":"₹","name":"Indian rupee"},{"code":"CNY","symbol":"¥","name":"Chinese yuan"},{"code":"SEK","symbol":"kr","name":"Swedish krona"},{"code":"NOK","symbol":"kr","name":"Norwegian krone"},{"code":"CHF","symbol":"CHF","name":"Swiss franc"}], CUR_KEY = "wcnl:demoCur";
  function curGet() { var c = null; try { c = JSON.parse(localStorage.getItem(CUR_KEY) || "null"); } catch (e) {}
    return c || { code: "KES", symbol: "KSh", name: "Kenyan shilling", decimals: 0, show_local: true, rates: { USD: 0.0077, EUR: 0.0071, GBP: 0.0061, UGX: 28.6, TZS: 20.1, RWF: 10.9, CAD: 0.0107, ZAR: 0.14 }, rates_updated: "demo sample rates", rates_source: "" }; }
  function currencyApi(act, init) {
    if (!init || init.method !== "POST") return { success: true, data: curGet(), currencies: CUR_LIST };
    var c = curGet(), b = bodyOf(init);
    if (act === "fetch_rates") return { success: false, message: "Demo: rates can't be downloaded here. On your live site this button fetches today's rates.", data: c, _status: 502 };
    var x = CUR_LIST.filter(function (y) { return y.code === b.code; })[0] || CUR_LIST[0], changed = x.code !== c.code;
    var dec = { UGX: 0, TZS: 0, RWF: 0, BIF: 0, SOS: 0, CDF: 0, DJF: 0, MWK: 0, KES: 0 };
    var n = { code: x.code, symbol: (b.symbol || x.symbol), name: x.name, decimals: dec[x.code] != null ? dec[x.code] : 2, show_local: !!b.show_local, rates: changed && !b.rates_for_new_code ? {} : (b.rates || {}), rates_updated: changed ? "" : c.rates_updated, rates_source: "" };
    try { localStorage.setItem(CUR_KEY, JSON.stringify(n)); } catch (e) {}
    return { success: true, data: n, message: "Saved" };
  }
  // ---- AI Settings (Update 59). Demo only: keys are never stored, only a masked marker; no provider is called.
  var AI_PROV = [
    { key: "gemini", name: "Google Gemini", tier: "both", default_model: "gemini-2.5-flash", models: ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.5-pro"], key_url: "https://aistudio.google.com/app/apikey" },
    { key: "groq", name: "Groq (Llama, GPT-OSS)", tier: "both", default_model: "llama-3.3-70b-versatile", models: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "openai/gpt-oss-120b", "openai/gpt-oss-20b"], key_url: "https://console.groq.com/keys" },
    { key: "openrouter", name: "OpenRouter (free models)", tier: "both", default_model: "meta-llama/llama-3.3-70b-instruct:free", models: ["meta-llama/llama-3.3-70b-instruct:free"], key_url: "https://openrouter.ai/settings/keys" },
    { key: "openai", name: "OpenAI (ChatGPT)", tier: "paid", default_model: "gpt-6-luna", models: ["gpt-6-luna", "gpt-6.1-terra", "gpt-6.2-sol"], key_url: "https://platform.openai.com/api-keys" },
    { key: "anthropic", name: "Anthropic (Claude)", tier: "paid", default_model: "claude-haiku-5-5", models: ["claude-haiku-5-5", "claude-sonnet-5-5", "claude-opus-5-5"], key_url: "https://console.anthropic.com/settings/keys" },
    { key: "custom", name: "Other (OpenAI-compatible)", tier: "both", default_model: "", models: [], key_url: "" }];
  var AI_FEAT = [
    { key: "writer", name: "Admin writing tools", description: "News article, headline and excerpt writer, statistics insights and season reports in the admin panel." },
    { key: "coach", name: "Coach portal", description: "Opponent analysis, formation and substitution ideas for coaches." },
    { key: "assistant", name: "Website assistant", description: "When the chat assistant on the public site cannot answer from the league data, it asks the AI (with the league data as context)." },
    { key: "fixtures", name: "Fixture generator", description: "Reads the plain-language rules on the Fixture Generator page and suggests round order, home/away swaps, dates to avoid and kick-off preferences. The built-in scheduler still checks every rule." }];
  function aiGet() {
    var d = { mode: "off", features: { writer: true, coach: true, assistant: false, fixtures: true }, limits: { free_daily: 200, paid_daily: 100, visitor_hourly: 10 },
      free: { provider: "gemini", model: "gemini-2.5-flash", base_url: "" }, paid: { provider: "openai", model: "gpt-6-luna", base_url: "" }, max_tokens: 1500, assistant_note: "", key_free: "", key_paid: "" };
    try { var x = JSON.parse(localStorage.getItem("wcnl:demoAi") || "null"); if (x) for (var k in x) d[k] = x[k]; } catch (e) {}
    d.has_key = { free: !!d.key_free, paid: !!d.key_paid }; d.env_openai = false; return d;
  }
  function aiUse() { try { return JSON.parse(localStorage.getItem("wcnl:demoAiUse") || "[]"); } catch (e) { return []; } }
  function aiLog(slot, feature, ok, err) { var u = aiUse(); u.push({ day: new Date().toISOString().slice(0, 10), slot: slot, feature: feature, ok: ok ? 1 : 0, error: err || "", created_at: new Date().toISOString().slice(0, 19).replace("T", " ") }); try { localStorage.setItem("wcnl:demoAiUse", JSON.stringify(u.slice(-300))); } catch (e) {} }
  function aiUsage() {
    var u = aiUse(), today = new Date().toISOString().slice(0, 10), t = { free: 0, paid: 0, failed: 0 }, wk = {};
    u.forEach(function (r) { if (r.day === today) { if (r.ok) t[r.slot]++; else t.failed++; } var k = r.day + r.slot; wk[k] = wk[k] || { day: r.day, slot: r.slot, ok: 0, failed: 0, tokens: 0 }; if (r.ok) wk[k].ok++; else wk[k].failed++; });
    return { today: t, week: Object.keys(wk).map(function (k) { return wk[k]; }), by_feature: {}, recent_errors: u.filter(function (r) { return !r.ok; }).slice(-5).reverse().map(function (r) { return { slot: r.slot, feature: r.feature, provider: "", error: r.error, created_at: r.created_at }; }) };
  }
  function aiMask(k) { return k.length <= 8 ? "••••••" : k.slice(0, 4) + "••••••" + k.slice(-4); }
  function aiSettingsApi(act, init) {
    var b = bodyOf(init), s = aiGet();
    if (act === "save") {
      ["mode", "features", "limits", "free", "paid", "max_tokens", "assistant_note"].forEach(function (k) { if (b[k] != null) s[k] = b[k]; });
      ["free", "paid"].forEach(function (sl) { if (b["key_" + sl] != null) s["key_" + sl] = b["key_" + sl] ? aiMask(String(b["key_" + sl])) : ""; });
      delete s.has_key; delete s.env_openai; try { localStorage.setItem("wcnl:demoAi", JSON.stringify(s)); } catch (e) {}
      return { success: true, data: aiGet(), message: "AI settings saved" };
    }
    var slot = b.slot === "paid" ? "paid" : "free", c = s[slot];
    if (act === "models") { if (!s["key_" + slot]) return { success: false, message: "No API key saved" }; var p = AI_PROV.filter(function (x) { return x.key === c.provider; })[0]; return { success: true, models: (p && p.models) || [] }; }
    if (act === "test") {
      if (!s["key_" + slot]) { aiLog(slot, "test", false, "No API key saved"); return { success: false, message: "No API key saved" }; }
      aiLog(slot, "test", true); return { success: true, reply: "Demo preview: in the live site this is the provider's real reply.", ms: 640, provider: c.provider, model: c.model };
    }
    if (act === "generate") {
      if (s.mode === "off") return { success: false, off: true, message: "AI is switched off. Turn it on in Admin > AI Settings." };
      if (!s.features.writer) return { success: false, off: true, message: "AI is switched off for this feature in Admin > AI Settings." };
      var order = { free: ["free"], paid: ["paid"], free_then_paid: ["free", "paid"], paid_then_free: ["paid", "free"] }[s.mode] || ["free"];
      var sl = order.filter(function (x) { return s["key_" + x]; })[0];
      if (!sl) { aiLog(order[0], "writer", false, "No API key saved"); return { success: false, message: order.map(function (x) { return (x === "free" ? "Free" : "Paid") + " AI: No API key saved"; }).join(" · ") }; }
      aiLog(sl, "writer", true);
      var t = String(b.prompt || "").slice(0, 160);
      var out = { title: "Match Report: " + t.replace(/\.$/, ""), excerpt: "Demo preview text. On the live site the AI writes a 2-3 sentence summary about: " + t, improve: t, article: "Demo preview text. On the live site the AI writes a full article here, based on: “" + t + "”" }[b.kind] || t;
      return { success: true, text: out, slot: sl };
    }
    return { success: true, data: { settings: s, providers: AI_PROV, features: AI_FEAT, usage: aiUsage() } };
  }
  // ---- Admin calendar (Update 60): matches + planned events (kept in this browser) + automatic dates
  var CAL_KEY = "wcnl:demoCal";
  function calEvents() {
    try { var x = JSON.parse(localStorage.getItem(CAL_KEY) || "null"); if (x) return x; } catch (e) {}
    var me = "Demo Admin";
    return [
      { id: 1, title: "Executive committee meeting", category: "meeting", start_date: iso(1), end_date: null, all_day: false, start_time: "17:30", end_time: "19:00", location: "League office", notes: "Agenda: fixtures backlog, referee payments, end-of-year awards.", team_id: null, repeat: "none", repeat_until: null, created_by: 1, created_by_name: me },
      { id: 2, title: "Referees fitness test", category: "officials", start_date: iso(4), end_date: null, all_day: false, start_time: "07:00", end_time: "09:00", location: "Moi Stadium", notes: "", team_id: null, repeat: "none", repeat_until: null, created_by: 1, created_by_name: me },
      { id: 3, title: "Youth coaching clinic", category: "training", start_date: iso(-12), end_date: null, all_day: false, start_time: "16:00", end_time: "18:00", location: "Kakuma Field 2", notes: "Open to all U-17 players.", team_id: null, repeat: "weekly", repeat_until: iso(60), created_by: 1, created_by_name: me },
      { id: 4, title: "Squad lists due", category: "deadline", start_date: iso(9), end_date: null, all_day: true, start_time: null, end_time: null, location: "", notes: "Every team must confirm its squad list.", team_id: null, repeat: "none", repeat_until: null, created_by: 1, created_by_name: me },
      { id: 5, title: "End-of-season awards night", category: "event", start_date: iso(20), end_date: null, all_day: false, start_time: "18:00", end_time: "22:00", location: "Community hall", notes: "", team_id: null, repeat: "none", repeat_until: null, created_by: 1, created_by_name: me },
      { id: 6, title: "Pitch re-marking", category: "venue", start_date: iso(2), end_date: iso(3), all_day: true, start_time: null, end_time: null, location: "Moi Stadium", notes: "No matches on the main pitch.", team_id: null, repeat: "none", repeat_until: null, created_by: 1, created_by_name: me }];
  }
  function calSaveAll(list) { try { localStorage.setItem(CAL_KEY, JSON.stringify(list)); } catch (e) {} }
  function calAddDays(s, n) { var d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function calRange(from, to) {
    var days = {}; function add(d, it) { if (d >= from && d <= to) (days[d] = days[d] || []).push(it); }
    fixtures.concat(ADM.fixtures).forEach(function (f) { if (f.status === "cancelled") return;
      add(f.date, { kind: "match", id: f.id, date: f.date, time: f.time, status: f.status, home: f.home_team_name, away: f.away_team_name, home_score: f.homeScore, away_score: f.awayScore, venue: f.venue, competition: f.division_name || f.division }); });
    var tn = {}; teams.forEach(function (t) { tn[t.id] = t.name; });
    calEvents().forEach(function (e) {
      var len = e.end_date && e.end_date > e.start_date ? Math.round((new Date(e.end_date + "T12:00:00") - new Date(e.start_date + "T12:00:00")) / 864e5) : 0, starts = [];
      if (e.repeat === "none" || !e.repeat) starts.push(e.start_date);
      else { var d = e.start_date, until = e.repeat_until && e.repeat_until < to ? e.repeat_until : to, i = 0, dom = +e.start_date.slice(8);
        while (d <= until && i++ < 400) { starts.push(d);
          if (e.repeat === "weekly") d = calAddDays(d, 7); else if (e.repeat === "daily") d = calAddDays(d, 1);
          else { var y = +d.slice(0, 4), m = +d.slice(5, 7) + 1; if (m > 12) { m = 1; y++; } var last = new Date(y, m, 0).getDate(); d = y + "-" + String(m).padStart(2, "0") + "-" + String(Math.min(dom, last)).padStart(2, "0"); } } }
      starts.forEach(function (s0) { for (var k = 0; k <= len; k++) { var dd = calAddDays(s0, k), o = {}; for (var q in e) o[q] = e[q]; o.kind = "event"; o.date = dd; o.team_name = e.team_id ? tn[e.team_id] || null : null; o.day_of = len ? [k + 1, len + 1] : null; add(dd, o); } });
    });
    try { var rs = rgStore().settings; if (rs.deadline) add(rs.deadline.slice(0, 10), { kind: "auto", category: "deadline", title: "Player registration deadline", date: rs.deadline.slice(0, 10), time: rs.deadline.slice(11, 16) || null, link: "/player-registrations" });
      if (rs.opens_at) add(rs.opens_at.slice(0, 10), { kind: "auto", category: "deadline", title: "Player registration opens", date: rs.opens_at.slice(0, 10), time: rs.opens_at.slice(11, 16) || null, link: "/player-registrations" }); } catch (e) {}
    Object.keys(days).forEach(function (k) { days[k].sort(function (a, b) {
      var ta = a.kind === "match" ? (a.time || "99") : (a.all_day !== false && !a.start_time ? "00" : (a.start_time || a.time || "99")), tb = b.kind === "match" ? (b.time || "99") : (b.all_day !== false && !b.start_time ? "00" : (b.start_time || b.time || "99"));
      return ta < tb ? -1 : ta > tb ? 1 : 0; }); });
    return days;
  }
  var CAL_CATS = { meeting: "Meeting", training: "Training", deadline: "Deadline", event: "League event", officials: "Referees & officials", venue: "Pitch & venue", media: "Media & sponsors", other: "Other" };
  function calendarApi(q, init) {
    var act = q.get("action") || "month", me = demoUser();
    if (act === "month") { var m = q.get("month") || iso(0).slice(0, 7), last = new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate();
      return { success: true, month: m, days: calRange(m + "-01", m + "-" + String(last).padStart(2, "0")), categories: CAL_CATS, can_plan: true, me: me.id || 1, is_admin: true }; }
    if (act === "upcoming") return { success: true, days: calRange(iso(0), iso(+(q.get("days") || 14))) };
    var b = bodyOf(init), list = calEvents();
    if (act === "delete") { calSaveAll(list.filter(function (e) { return e.id !== +b.id; })); return { success: true, message: "Event deleted" }; }
    if (act === "save") {
      if (!String(b.title || "").trim()) return { success: false, message: "Give the event a title.", _status: 422 };
      if (!b.date) return { success: false, message: "Choose a date.", _status: 422 };
      if (b.end_date && b.end_date < b.date) return { success: false, message: "The end date is before the start date.", _status: 422 };
      if (!b.all_day && !b.start_time) return { success: false, message: "Add a start time, or tick “All day”.", _status: 422 };
      var rep = b.repeat || "none", e = { id: +b.id || (list.reduce(function (m2, x) { return Math.max(m2, x.id); }, 0) + 1), title: String(b.title).trim().slice(0, 160), category: CAL_CATS[b.category] ? b.category : "other",
        start_date: b.date, end_date: b.end_date && b.end_date !== b.date ? b.end_date : null, all_day: !!b.all_day, start_time: b.all_day ? null : b.start_time, end_time: b.all_day ? null : (b.end_time || null),
        location: b.location || "", notes: b.notes || "", team_id: b.team_id || null, repeat: rep, repeat_until: rep === "none" ? null : (b.repeat_until || calAddDays(b.date, 182)), created_by: me.id || 1, created_by_name: me.full_name || "Demo Admin" };
      var ix = list.findIndex(function (x) { return x.id === e.id; }); if (ix >= 0) list[ix] = e; else list.push(e); calSaveAll(list);
      return { success: true, id: e.id, message: "Saved to the calendar" };
    }
    return { success: false, message: "Unknown action", _status: 400 };
  }
  function userPhotos(act, init) {
    var key = "wcnl:demoUserPhotos", m = {}; try { m = JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch (e) {}
    var me = demoUser(), meId = me.id || 1, b = bodyOf(init);
    if (!init || init.method !== "POST") {
      var list = admUsers().map(function (u) { return { id: u.id, name: u.full_name, email: u.email, photo: m[u.id] || "" }; });
      if (!list.some(function (u) { return u.id === meId; })) list.push({ id: meId, name: me.full_name || "Demo Admin", email: me.email || "", photo: m[meId] || "" });
      return { success: true, data: list, me: meId, can_edit_others: (me.role || "admin") === "admin" };
    }
    var uid = +b.user_id || meId;
    if (act === "save") { if (!/^data:image\//.test(b.image || "")) return { success: false, message: "Only JPG, PNG, WebP or GIF images can be uploaded", _status: 422 };
      m[uid] = b.image; try { localStorage.setItem(key, JSON.stringify(m)); } catch (e) { return { success: false, message: "Demo storage is full. Try a smaller picture.", _status: 422 }; } return { success: true, data: { user_id: uid, photo: b.image } }; }
    if (act === "remove") { delete m[uid]; try { localStorage.setItem(key, JSON.stringify(m)); } catch (e) {} return { success: true, data: { user_id: uid, photo: "" } }; }
    return { success: false, message: "Unknown action", _status: 400 };
  }
  function rgSave() { try { localStorage.setItem(RG_KEY, JSON.stringify(RG)); } catch (e) {} }
  function rgAge(dob) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob || ""); if (!m) return null; var t = new Date(), a = t.getFullYear() - +m[1]; if (t.getMonth() + 1 < +m[2] || (t.getMonth() + 1 === +m[2] && t.getDate() < +m[3])) a--; return a; }
  function rgTs(local) { if (!local) return null; var d = new Date(local.replace("T", " ").replace(/-/g, "/")); return isNaN(d) ? null : Math.floor(d.getTime() / 1000); }
  function rgState() {
    var st = rgStore(), s = st.settings, now = Math.floor(Date.now() / 1000), op = rgTs(s.opens_at), dl = rgTs(s.deadline), r = "";
    if (!s.enabled) r = "off"; else if (op && now < op) r = "not_yet"; else if (dl && now >= dl) r = "deadline";
    return { open: !r, reason: r, opens_ts: op, deadline_ts: dl, now_ts: now, settings: s };
  }
  function rgTaken(tid) {
    var st = rgStore(), out = players.filter(function (p) { return p.team_id === tid; }).map(function (p) { return +p.jersey_number; });
    st.rows.forEach(function (r) { if (r.team_id === tid && r.status !== "rejected") out.push(r.number); });
    return out.filter(function (n, i, a) { return n && a.indexOf(n) === i; }).sort(function (a, b) { return a - b; });
  }
  function regPublic(act, init, q) {
    var S = rgState(), s = S.settings;
    if (act === "status") return { success: true, data: { open: S.open, reason: S.reason, opens_ts: S.opens_ts, deadline_ts: S.deadline_ts, now_ts: S.now_ts, intro: s.intro, closed_message: s.closed_message, fee: s.fee, min_age: s.min_age,
      positions: s.positions || ["Goalkeeper", "Defender", "Midfielder", "Forward"], show_phone: s.show_phone !== false, phone_required: !!s.phone_required, currency: curGet(),
      texts: (function () { var o = {}; Object.keys(RG_TD).forEach(function (k) { o[k] = (s.texts || {})[k] || RG_TD[k][1]; }); return o; })(), teams: S.open ? teams.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (t) { return { id: t.id, name: t.name, logo: t.logo || "", full: false }; }) : [] } };
    if (act === "numbers") return { success: true, data: S.open ? rgTaken(+(q.get("team_id") || 0)) : [] };
    if (!S.open) return { success: false, code: "closed", message: "Registration is not open right now.", _status: 403 };
    var b = bodyOf(init), t = teams.filter(function (x) { return x.id === +b.team_id; })[0], a = rgAge(b.dob), errs = {};
    if (!t) errs.team_id = "Choose your team";
    if (!(+b.number >= 1 && +b.number <= 99)) errs.number = "Enter a shirt number from 1 to 99"; else if (t && rgTaken(t.id).indexOf(+b.number) >= 0) errs.number = "Number " + b.number + " is already taken in " + t.name;
    if (a == null || a < 4) errs.dob = "Enter a valid date of birth";
    if (!b.photo) errs.photo = "Take or upload a photo of yourself";
    var k = Object.keys(errs); if (k.length) return { success: false, message: errs[k[0]], errors: errs, _status: 422 };
    var st = rgStore();
    if (st.rows.some(function (r) { return r.status !== "rejected" && r.first_name.toLowerCase() === String(b.first_name).toLowerCase() && r.last_name.toLowerCase() === String(b.last_name).toLowerCase() && r.dob === b.dob; }))
      return { success: false, code: "duplicate", message: "A registration for " + b.first_name + " " + b.last_name + " with this date of birth already exists. Contact the league office if you need to change it.", _status: 409 };
    var ref = "R" + Math.random().toString(16).slice(2, 9).toUpperCase(), photo = String(b.photo);
    if (photo.length > 400000) photo = rgPhoto(st.seq);
    st.rows.unshift({ id: ++st.seq, ref: ref, player_id: 9100 + st.seq, team_id: t.id, team: t.name, first_name: b.first_name, last_name: b.last_name, name: b.first_name + " " + b.last_name, dob: b.dob, position: b.position, number: +b.number,
      email: b.email, phone: b.phone || "", photo: photo, guardian_name: b.guardian_name || "", guardian_phone: b.guardian_phone || "", status: "pending", note: "", email_status: "Received email: sent (demo)",
      created_at: new Date().toISOString(), reviewed_at: null, reviewed_by: "", payment: s.fee ? { id: 600 + st.seq, amount: s.fee, paid: 0, status: "unpaid" } : null });
    var em0 = String(b.email || "").trim().toLowerCase();
    if (st.rows.some(function (x, i) { return i > 0 && x.status !== "rejected" && String(x.email).toLowerCase() === em0; })) { st.rows.shift(); st.seq--; return { success: false, message: "This email address has already been used for a registration. Each player needs their own email.", errors: { email: "This email address has already been used for a registration. Each player needs their own email." }, _status: 422 }; }
    st.rows[0].email_verified = false; rgSave();
    var ver = slStore().sec.verify_email; if (ver) { slLink("verify", "player", st.rows[0].id, em0, st.rows[0].name); slSave(); }
    return { success: true, data: { ref: ref, team: t.name, name: b.first_name + " " + b.last_name, payment: s.fee ? { amount: s.fee, instructions: "Demo: pay to Paybill 123456, account = your reference.", reference: ref, online: slPublicGw().map(function (x) { return x.label; }) } : null, email_sent: true, verify_email: ver } };
  }
  function regAdmin(act, init, q) {
    var st = rgStore(), S = rgState(), b = bodyOf(init);
    var row = function (r) { var o = JSON.parse(JSON.stringify(r)); o.age = rgAge(r.dob); o.email_verified = r.email_verified != null ? !!r.email_verified : r.id % 2 === 1; o.link = slLatest("pay", "player", r.id); var vl = slLatest("verify", "player", r.id); o.verify_demo_url = !o.email_verified && vl && vl.demo_url || null; return o; };
    if (act === "settings" && (!init || init.method !== "POST")) return { success: true, data: { settings: S.settings, open: S.open, reason: S.reason, can_edit: true, utc_offset: 3, text_defaults: RG_TD, currency: curGet(), secure: slStore().sec } };
    if (act === "secure") { var ss = slStore(); ["verify_email", "player_approval", "publish_after_payment"].forEach(function (k) { if (k in b) ss.sec[k] = b[k]; }); slSave(); return { success: true, data: ss.sec, message: "Saved" }; }
    if (act === "settings") {
      st.settings = { enabled: !!b.enabled, opens_at: b.opens_at || "", deadline: b.deadline || "", fee: Math.max(0, +b.fee || 0), min_age: Math.max(0, +b.min_age || 0), max_squad: Math.max(0, +b.max_squad || 0), intro: String(b.intro || ""), closed_message: String(b.closed_message || ""),
        show_phone: b.show_phone !== false, phone_required: !!b.phone_required, positions: (b.positions && b.positions.length ? b.positions : ["Goalkeeper", "Defender", "Midfielder", "Forward"]).slice(0, 8), texts: b.texts || {} };
      rgSave(); try { sessionStorage.removeItem("wcnl:regStatus"); } catch (e) {} S = rgState(); return { success: true, data: { settings: S.settings, open: S.open, reason: S.reason } };
    }
    if (act === "list") {
      var f = q.get("status") || "pending", c = { pending: 0, approved: 0, rejected: 0 };
      st.rows.forEach(function (r) { c[r.status]++; });
      return { success: true, data: st.rows.filter(function (r) { return f === "all" || r.status === f; }).map(row), meta: { currency: curGet(), counts: c, open: S.open, reason: S.reason, can_edit: true, own_team: null, mail_on: true, secure: slStore().sec } };
    }
    var r = st.rows.filter(function (x) { return x.id === +b.id; })[0];
    if (!r) return { success: false, message: "Application not found", _status: 404 };
    var when = new Date().toISOString(), lbl = function (ok) { return (ok ? "Accepted" : "Not accepted") + " email: sent (demo) (" + new Date().toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) + ")"; };
    if (r.email_verified == null) r.email_verified = r.id % 2 === 1;
    if (act === "approve") { if (r.status !== "pending") return { success: false, message: "Already decided", _status: 409 };
      if (slStore().sec.verify_email && !r.email_verified && !b.force) return { success: false, code: "not_verified", message: "This player has not confirmed their email yet. Resend the confirmation email, or approve anyway.", _status: 409 };
      r.note = b.note || ""; r.email_status = lbl(true); var am = slPlayerApprove(r, "demo@westcnl.com"); rgSave(); return { success: true, data: row(r), email: "sent", message: "Approved. " + am }; }
    else if (act === "resend_verify") { slLink("verify", "player", r.id, r.email, r.name); slSave(); return { success: true, message: "Confirmation email sent" }; }
    else if (act === "paylink") { if (r.status !== "approved" || !r.payment || r.payment.status === "paid") return { success: false, message: "Nothing to pay for this registration.", _status: 409 }; slLink("pay", "player", r.id, r.email, r.name, { title: "Player registration: " + r.name, amount: r.payment.amount - (r.payment.paid || 0) }); slSave(); return { success: true, data: row(r), message: "New payment link emailed. The old one no longer works." }; }
    else if (act === "reject") { if (r.status === "rejected") return { success: false, message: "Already rejected", _status: 409 }; r.status = "rejected"; r.note = b.note || ""; r.reviewed_at = when; r.reviewed_by = "demo@westcnl.com"; r.email_status = lbl(false); if (r.payment && !r.payment.paid) r.payment.status = "waived"; }
    else if (act === "resend") { r.email_status = lbl(r.status === "approved"); }
    else return { success: false, message: "Unknown action", _status: 400 };
    rgSave(); return { success: true, data: row(r), email: "sent" };
  }

  /* ---------- Update 63 demo: online payments, private links, team applications (kept in this browser) ---------- */
  var SL_KEY = "wcnl:demoSecure", SL = null;
  function slStore() {
    if (SL) return SL;
    try { SL = JSON.parse(localStorage.getItem(SL_KEY) || "null"); } catch (e) { SL = null; }
    if (SL && SL.v === 1) return SL;
    SL = { v: 1, seq: 0, aseq: 0, links: [], apps: [], verified: {},
      sec: { verify_email: true, verify_hours: 72, player_approval: "manual", team_approval: "manual", link_delay: "now", link_hours: 48, publish_after_payment: true, team_fee: 20000, team_join_enabled: true, team_join_intro: "We are taking new clubs for the 2027 season. Clubs need a home ground and at least 18 registered players.", invite_days: 14 },
      gw: { mpesa: { enabled: true, env: "sandbox", currency: "KES", rate: 1, shortcode: "174379", type: "paybill", account: "WCNL", has_consumer_key: true, has_consumer_secret: true, has_passkey: true },
        mtn: { enabled: true, env: "sandbox", currency: "EUR", rate: 0.0067, target: "sandbox", has_subscription_key: true, has_api_user: true, has_api_key: true },
        airtel: { enabled: true, env: "sandbox", currency: "UGX", rate: 28.5, country: "UG", has_client_id: true, has_client_secret: true },
        stripe: { enabled: false, env: "sandbox", currency: "USD", rate: 0.0077, publishable_key: "", has_secret_key: false, has_webhook_secret: false } } };
    var now = Date.now(), iso = function (ms) { return new Date(ms).toISOString().slice(0, 19).replace("T", " "); };
    [["Lakeside Rovers", "Kisumu", "Jane Achieng", "secretary@lakesiderovers.example", true, "pending", "public"], ["Hill Stars FC", "Kericho", "Tom Kiprono", "tom@hillstars.example", false, "pending", "invite"], ["Bay United", "Homa Bay", "Mary Atieno", "mary@bayutd.example", true, "approved", "public"]].forEach(function (x, i) {
      SL.apps.push({ id: ++SL.aseq, ref: "T" + (7310 + i * 211) + "AC", team: x[0], short_name: "", town: x[1], home_ground: x[1] + " Stadium", founded: String(2008 + i * 3), contact_name: x[2], contact_role: "Secretary", email: x[3], phone: "0712 34" + (5000 + i * 77),
        logo: null, division_pref: i === 2 ? "Division Three" : "", message: i === 0 ? "We have played in the county league for six seasons and would love to join." : "", source: x[6], status: x[5], email_verified: x[4], team_id: null, note: "", created_at: iso(now - (i + 1) * 7.2e6), reviewed_at: x[5] === "approved" ? iso(now - 3.6e6) : null, reviewed_by: x[5] === "approved" ? "demo@westcnl.com" : "",
        payment: x[5] === "approved" ? { id: 800 + i, amount: 20000, paid: 0, status: "unpaid" } : null });
    });
    slLink("pay", "team", 3, "mary@bayutd.example", "Mary Atieno", { title: "Team registration: Bay United", amount: 20000 });
    return SL;
  }
  function slSave() { try { localStorage.setItem(SL_KEY, JSON.stringify(SL)); } catch (e) {} }
  function slIso(ms) { return new Date(ms).toISOString().slice(0, 19).replace("T", " "); }
  function slTok() { var a = new Uint8Array(32); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 256; }); return Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }
  function slMain() { var c = window.WNCL_CONFIG || {}; return (c.MAIN_SITE_BASE || (location.origin + (window.__WCNL_BASENAME || ""))).replace(/\/+$/, ""); }
  function slLink(kind, subject, sid, email, name, pay, extra) {
    var st = SL; st.links.forEach(function (l) { if (l.kind === kind && l.subject === subject && l.subject_id === sid && (l.status === "sent" || l.status === "scheduled")) l.status = "revoked"; });
    var hrs = kind === "pay" ? st.sec.link_hours : kind === "verify" ? st.sec.verify_hours : st.sec.invite_days * 24, now = Date.now(), tok = slTok();
    var l = { id: ++st.seq, kind: kind, subject: subject, subject_id: sid, email: email, name: name, token: tok, status: "sent", send_at: slIso(now), sent_at: slIso(now), expires_at: slIso(now + hrs * 3600e3), used_at: null, opened_at: null, last_error: null,
      title: pay ? pay.title : "", amount: pay ? pay.amount : null, paid: 0, pay_status: pay ? "unpaid" : null, extra: extra || {} };
    st.links.unshift(l); return l;
  }
  function slUrl(l) { return slMain() + "/secure-link/#" + { verify: "v", pay: "p", invite: "i" }[l.kind] + "=" + l.token; }
  function slFind(tok, kind) {
    var l = slStore().links.filter(function (x) { return x.token === String(tok || "").toLowerCase() && x.kind === kind; })[0];
    if (!l) return [null, "invalid"];
    if (l.status === "sent" && l.expires_at < slIso(Date.now())) { l.status = "expired"; slSave(); }
    if (l.status !== "sent") return [l, l.status === "scheduled" ? "invalid" : l.status];
    l.opened_at = l.opened_at || slIso(Date.now()); slSave(); return [l, "ok"];
  }
  function slReason(w) { return { expired: "This link has expired. Contact the league office for a new one.", used: "This link has already been used.", revoked: "This link was replaced by a newer one. Use the latest email from us." }[w] || "This link is not valid."; }
  function slPublicGw() { var g = slStore().gw, out = []; Object.keys(g).forEach(function (k) { var p = g[k]; if (p.enabled && (k !== "stripe" || p.has_secret_key)) out.push({ id: k, label: { mpesa: "M-Pesa", mtn: "MTN Mobile Money", airtel: "Airtel Money", stripe: "Card (Stripe)" }[k], currency: p.currency, rate: p.rate, needs_phone: k !== "stripe", country: k === "mpesa" ? "KE" : k === "mtn" ? "UG" : p.country, test: p.env !== "live" }); }); return out; }
  function slRow(l) { var o = {}; for (var k in l) if (k !== "token" && k !== "extra") o[k] = l[k]; o.demo_url = (l.status === "sent") ? slUrl(l) : null; return o; }
  function slPaid(l, method) {
    l.status = "used"; l.used_at = slIso(Date.now()); l.paid = l.amount; l.pay_status = "paid";
    if (l.subject === "team") { var a = SL.apps.filter(function (x) { return x.id === l.subject_id; })[0]; if (a) { a.payment = a.payment || { id: 0, amount: l.amount }; a.payment.paid = l.amount; a.payment.status = "paid"; a.status = "active"; a.team_id = 900 + a.id; } }
    if (l.subject === "player") { var r = rgStore().rows.filter(function (x) { return x.id === l.subject_id; })[0]; if (r && r.payment) { r.payment.paid = r.payment.amount; r.payment.status = "paid"; rgSave(); } }
    if (l.subject === "charge") { var c = pyStore().rows.filter(function (x) { return x.id === l.subject_id; })[0]; if (c) { PY.tx.push({ id: ++PY.txSeq, payment_id: c.id, amount: Math.max(0, c.amount - c.paid), method: method, reference: "DEMO" + l.id, paid_on: new Date().toISOString().slice(0, 10), note: "Paid online (demo)", state: "ok", who: "Payer", at: slIso(Date.now()) }); pyRefresh(c); pySave(); } }
    slSave();
  }
  function secureLinkApi(init) {
    var b = bodyOf(init), st = slStore(), a = b.action;
    if (a === "verify") {
      var v = slFind(b.token, "verify");
      if (v[1] === "used") return { success: true, message: "Your email is already confirmed. Thank you!" };
      if (v[1] !== "ok") return { success: false, message: v[1] === "expired" ? "This confirmation link has expired. Ask the league office to send a new one." : "This link is not valid any more.", _status: 410 };
      var l = v[0]; l.status = "used"; l.used_at = slIso(Date.now());
      var msg = "Thank you, your email is confirmed.";
      if (l.subject === "team") { var ap = st.apps.filter(function (x) { return x.id === l.subject_id; })[0]; if (ap) { ap.email_verified = true; if (st.sec.team_approval === "auto" && ap.status === "pending") { slTeamApprove(ap, "automatic"); msg += " Your team has been accepted. Check your email for the next step."; } else msg += " The league office will review your application and email you."; } }
      if (l.subject === "player") { var rr = rgStore().rows.filter(function (x) { return x.id === l.subject_id; })[0]; if (rr) { rr.email_verified = true; rgSave(); if (st.sec.player_approval === "auto" && rr.status === "pending") { slPlayerApprove(rr, "automatic"); msg += " Your registration has been approved. Check your email for the next step."; } else msg += " The league office will review your registration and email you."; } }
      slSave(); return { success: true, message: msg };
    }
    if (a === "invite") { var iv = slFind(b.token, "invite"); if (iv[1] !== "ok") return { success: false, message: slReason(iv[1]), _status: 410 };
      return { success: true, data: { email: iv[0].email, name: iv[0].name, team: iv[0].extra.invite_team || "", message: iv[0].extra.message || "" } }; }
    if (a === "stripe_return") { var sl = st.links.filter(function (x) { return x.cs === b.cs; })[0]; if (!sl) return { success: false, message: "Payment cancelled. Use the link in your email to try again.", _status: 400 }; if (sl.pay_status !== "paid") slPaid(sl, "stripe"); return { success: true, data: { state: "ok", title: sl.title } }; }
    var f = slFind(b.token, "pay"), pl = f[0];
    if (f[1] !== "ok" && !(a === "pay_status" && f[1] === "used")) return { success: false, code: f[1], message: slReason(f[1]), _status: 410 };
    if (a === "pay_info") return { success: true, data: { title: pl.title, name: String(pl.name || "").split(" ")[0], reference: "P" + pl.id, amount: pl.amount, amount_text: curFmt(pl.amount), currency: curGet(), expires_at: new Date(pl.expires_at.replace(" ", "T") + "Z").toISOString(), providers: slPublicGw() } };
    if (a === "pay_start") {
      var pv = slPublicGw().filter(function (x) { return x.id === b.provider; })[0]; if (!pv) return { success: false, message: "Choose a payment method.", _status: 422 };
      if (pv.needs_phone && String(b.phone || "").replace(/\D/g, "").length < 9) return { success: false, message: "Enter a valid " + pv.label + " number, for example " + (pv.country === "KE" ? "0712 345 678" : "0772 123 456") + ".", _status: 422 };
      pl.tx = (pl.tx || 0) + 1; pl.txAt = Date.now(); slSave();
      if (pv.id === "stripe") { pl.cs = "cs_test_demo" + pl.id + "x" + pl.tx; slSave(); return { success: true, data: { tx: pl.tx, redirect: slMain() + "/secure-link/?cs=" + pl.cs, message: "Opening the secure card payment page…" } }; }
      return { success: true, data: { tx: pl.tx, redirect: null, message: "Demo: pretend you approved the prompt on your phone. This page will show the payment as received in a few seconds." } };
    }
    if (a === "pay_status") { if (pl.pay_status === "paid") return { success: true, data: { state: "ok" } }; if (Date.now() - (pl.txAt || 0) > 5000) { slPaid(pl, "mpesa"); return { success: true, data: { state: "ok" } }; } return { success: true, data: { state: "pending" } }; }
    return { success: false, message: "Unknown action", _status: 400 };
  }
  function curFmt(n) { try { return window.WCNL && WCNL.money ? WCNL.money(n) : (curGet().symbol || "KSh") + " " + Math.round(n).toLocaleString(); } catch (e) { return "KSh " + n; } }
  function slTeamApprove(ap, who) {
    var st = slStore(); ap.status = "approved"; ap.reviewed_at = slIso(Date.now()); ap.reviewed_by = who;
    if (!(st.sec.team_fee > 0)) { ap.status = "active"; ap.team_id = 900 + ap.id; return "Team accepted and added to Teams."; }
    ap.payment = { id: 800 + ap.id, amount: st.sec.team_fee, paid: 0, status: "unpaid" };
    slLink("pay", "team", ap.id, ap.email, ap.contact_name, { title: "Team registration: " + ap.team, amount: st.sec.team_fee });
    return st.sec.link_delay === "now" ? "Approved. Payment link emailed." : "Approved. The payment link will be emailed after " + st.sec.link_delay.charAt(0) + " business day(s).";
  }
  function slPlayerApprove(r, who) {
    r.status = "approved"; r.reviewed_at = new Date().toISOString(); r.reviewed_by = who;
    if (r.payment && r.payment.status !== "paid" && r.payment.status !== "waived") { slLink("pay", "player", r.id, r.email, r.name, { title: "Player registration: " + r.name, amount: r.payment.amount - (r.payment.paid || 0) }); slSave(); rgSave(); return "Payment link emailed"; }
    rgSave(); return "Player published";
  }
  function slLatest(kind, subject, id) { var l = slStore().links.filter(function (x) { return x.kind === kind && x.subject === subject && x.subject_id === id; })[0]; return l ? slRow(l) : null; }
  function teamJoinApi(init, q) {
    var st = slStore(), act = q.get("action") || (init && init.method === "POST" ? "submit" : "status");
    if (act === "status") return { success: true, data: { open: st.sec.team_join_enabled, fee: st.sec.team_fee, fee_text: st.sec.team_fee ? curFmt(st.sec.team_fee) : "", intro: st.sec.team_join_intro, divisions: ["Premier Division", "Division One", "Division Two", "Division Three"], verify_email: st.sec.verify_email } };
    var b = bodyOf(init), inv = null;
    if (b.invite_token) { var iv = slFind(b.invite_token, "invite"); if (iv[1] !== "ok") return { success: false, message: "This invitation link is no longer valid. Contact the league office.", _status: 410 }; inv = iv[0]; }
    if (!inv && !st.sec.team_join_enabled) return { success: false, code: "closed", message: "Team applications are closed right now.", _status: 403 };
    var e = {}, em = String(b.email || "").trim().toLowerCase();
    if (String(b.team_name || "").trim().length < 3) e.team_name = "Enter the team name"; else if (teams.concat(st.apps.filter(function (x) { return x.status !== "rejected"; }).map(function (x) { return { name: x.team }; })).some(function (t) { return t.name.toLowerCase() === String(b.team_name).trim().toLowerCase(); })) e.team_name = "A team with this name is already in the league or has applied";
    if (String(b.town || "").trim().length < 2) e.town = "Enter the town or area";
    if (String(b.contact_name || "").trim().length < 3) e.contact_name = "Enter the contact person's full name";
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(em)) e.email = "Enter a valid email address"; else if (st.apps.some(function (x) { return x.email.toLowerCase() === em && x.status !== "rejected"; })) e.email = "This email has already been used for a team application. Each team needs its own email address.";
    if (String(b.phone || "").replace(/\D/g, "").length < 7) e.phone = "Enter a phone number";
    if (!b.consent) e.consent = "Please confirm the details are correct";
    var k = Object.keys(e); if (k.length) return { success: false, message: e[k[0]], errors: e, _status: 422 };
    var ap = { id: ++st.aseq, ref: "T" + Math.random().toString(16).slice(2, 9).toUpperCase(), team: String(b.team_name).trim(), short_name: b.short_name || "", town: b.town, home_ground: b.home_ground || "", founded: b.founded || "", contact_name: b.contact_name, contact_role: b.contact_role || "",
      email: em, phone: b.phone, logo: b.logo && b.logo.length < 300000 ? b.logo : null, division_pref: b.division_pref || "", message: b.message || "", source: inv ? "invite" : "public", status: "pending", email_verified: !!(inv && inv.email.toLowerCase() === em), team_id: null, note: "", created_at: slIso(Date.now()), reviewed_at: null, reviewed_by: "", payment: null };
    st.apps.unshift(ap); if (inv) { inv.status = "used"; inv.used_at = slIso(Date.now()); }
    var next = "review";
    if (st.sec.verify_email && !ap.email_verified) { slLink("verify", "team", ap.id, em, ap.contact_name); next = "verify"; }
    else if (st.sec.team_approval === "auto") { slTeamApprove(ap, "automatic"); next = "approved"; }
    slSave(); return { success: true, data: { ref: ap.ref, team: ap.team, next: next, fee_text: st.sec.team_fee ? curFmt(st.sec.team_fee) : "" } };
  }
  function teamAppsApi(init, q) {
    var st = slStore(), act = q.get("action") || "list", b = bodyOf(init), post = init && init.method === "POST";
    var row = function (a) { var o = JSON.parse(JSON.stringify(a)); o.link = slLatest("pay", "team", a.id); var vl = slLatest("verify", "team", a.id); o.verify_demo_url = !a.email_verified && vl && vl.demo_url || null; return o; };
    if (!post && act === "list") { var f = q.get("status") || "pending", c = { pending: 0, approved: 0, active: 0, rejected: 0 }; st.apps.forEach(function (a) { c[a.status]++; });
      return { success: true, data: st.apps.filter(function (a) { return f === "all" || a.status === f; }).map(row), meta: { counts: c, settings: st.sec, mail_on: true, currency: curGet(), join_url: slMain() + "/join-the-league" } }; }
    if (!post && act === "invites") return { success: true, data: st.links.filter(function (l) { return l.kind === "invite"; }).map(function (l) { var o = slRow(l); o.team = l.extra.invite_team || ""; return o; }) };
    if (act === "settings") { ["team_join_enabled", "team_join_intro", "team_fee", "team_approval", "invite_days", "verify_email", "link_delay", "link_hours"].forEach(function (k) { if (k in b) st.sec[k] = b[k]; }); st.sec.team_fee = Math.max(0, +st.sec.team_fee || 0); slSave(); try { sessionStorage.removeItem("wcnl:tj"); } catch (e) {} return { success: true, data: st.sec, message: "Saved" }; }
    if (act === "invite") { var em = String(b.email || "").trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(em)) return { success: false, message: "Enter a valid email address", _status: 422 };
      slLink("invite", "invite", em.length * 7919 % 100000, em, b.name || "", null, { invite_team: b.team || "", message: b.message || "" }); slSave(); return { success: true, message: "Invitation emailed to " + em + " (demo: use “Open test link” below)" }; }
    if (act === "revoke_invite") { var li = st.links.filter(function (l) { return l.id === +b.id && l.kind === "invite"; })[0]; if (!li || li.status !== "sent") return { success: false, message: "This invitation is no longer active", _status: 409 }; li.status = "revoked"; slSave(); return { success: true, message: "Invitation link revoked" }; }
    var ap = st.apps.filter(function (x) { return x.id === +b.id; })[0]; if (!ap) return { success: false, message: "Application not found", _status: 404 };
    if (act === "approve") { if (ap.status !== "pending") return { success: false, message: "This application is already " + ap.status + ".", _status: 409 };
      if (st.sec.verify_email && !ap.email_verified && !b.force) return { success: false, code: "not_verified", message: "The team contact has not confirmed their email yet. Resend the confirmation email, or approve anyway.", _status: 409 };
      ap.note = b.note || ""; var m = slTeamApprove(ap, "demo@westcnl.com"); slSave(); return { success: true, data: row(ap), message: m }; }
    if (act === "reject") { ap.status = "rejected"; ap.note = b.note || ""; ap.reviewed_at = slIso(Date.now()); ap.reviewed_by = "demo@westcnl.com"; st.links.forEach(function (l) { if (l.subject === "team" && l.subject_id === ap.id && l.status === "sent") l.status = "revoked"; }); if (ap.payment && ap.payment.status !== "paid") ap.payment.status = "waived"; slSave(); return { success: true, data: row(ap), message: "Rejected. Email: sent (demo)" }; }
    if (act === "resend_verify") { if (ap.email_verified) return { success: false, message: "This email is already confirmed.", _status: 409 }; slLink("verify", "team", ap.id, ap.email, ap.contact_name); slSave(); return { success: true, message: "Confirmation email sent" }; }
    if (act === "paylink") { if (ap.status !== "approved") return { success: false, message: "Only approved teams that still owe the fee get a payment link.", _status: 409 }; slLink("pay", "team", ap.id, ap.email, ap.contact_name, { title: "Team registration: " + ap.team, amount: ap.payment ? ap.payment.amount : st.sec.team_fee }); slSave(); return { success: true, data: row(ap), message: "New payment link emailed. The old one no longer works." }; }
    return { success: false, message: "Unknown action", _status: 400 };
  }
  function gatewaysApi(init, act) {
    var st = slStore(), b = bodyOf(init), post = init && init.method === "POST";
    if (act === "gateways") {
      if (post) { var k = b.provider, p = st.gw[k]; if (!p) return { success: false, message: "Unknown provider", _status: 422 };
        p.enabled = !!b.enabled; p.env = k === "stripe" ? (/^sk_live_/.test(b.secret_key || "") ? "live" : p.env) : (b.env === "live" ? "live" : "sandbox"); if (b.currency) p.currency = String(b.currency).toUpperCase().replace(/[^A-Z]/g, "") || p.currency; if (+b.rate > 0) p.rate = +b.rate;
        ({ mpesa: ["consumer_key", "consumer_secret", "passkey"], mtn: ["subscription_key", "api_user", "api_key"], airtel: ["client_id", "client_secret"], stripe: ["secret_key", "webhook_secret"] })[k].forEach(function (f) { if (b[f]) p["has_" + f] = true; if (b.clear_keys) p["has_" + f] = false; });
        if (k === "mpesa") { if (b.shortcode != null) p.shortcode = String(b.shortcode).replace(/\D/g, ""); if (b.type) p.type = b.type; if (b.account != null) p.account = b.account; p.currency = "KES"; }
        if (k === "mtn" && b.target) p.target = b.target; if (k === "airtel" && b.country) p.country = b.country; if (k === "stripe" && b.publishable_key != null) p.publishable_key = b.publishable_key;
        if (b.clear_keys) p.enabled = false; slSave();
        var o = JSON.parse(JSON.stringify(p)); o.label = { mpesa: "M-Pesa", mtn: "MTN Mobile Money", airtel: "Airtel Money", stripe: "Card (Stripe)" }[k]; o.ready = slPublicGw().some(function (x) { return x.id === k; });
        return { success: true, data: o, message: o.label + " saved (demo: no real keys are stored)" }; }
      var out = {}; Object.keys(st.gw).forEach(function (k2) { var o2 = JSON.parse(JSON.stringify(st.gw[k2])); o2.label = { mpesa: "M-Pesa", mtn: "MTN Mobile Money", airtel: "Airtel Money", stripe: "Card (Stripe)" }[k2]; o2.ready = slPublicGw().some(function (x) { return x.id === k2; }); out[k2] = o2; });
      var site = "https://westcnl.com/api";
      return { success: true, data: { providers: out, callbacks: { mpesa: site + "/payments_mpesa_callback.php?key=demo0key", mtn: site + "/payments_hook.php?p=mtn&key=demo0key", airtel: site + "/payments_hook.php?p=airtel&key=demo0key", stripe: site + "/payments_hook.php?p=stripe" }, links: st.sec, curl: true } };
    }
    if (post) {
      if (b.op === "settings") { if (b.link_delay) st.sec.link_delay = b.link_delay; if (+b.link_hours) st.sec.link_hours = +b.link_hours; slSave(); return { success: true, data: st.sec, message: "Saved" }; }
      var l = st.links.filter(function (x) { return x.id === +b.id && x.kind === "pay"; })[0]; if (!l) return { success: false, message: "Link not found", _status: 404 };
      if (b.op === "revoke") { l.status = "revoked"; slSave(); return { success: true, message: "Link revoked. It no longer works." }; }
      if (b.op === "resend") { if (l.pay_status === "paid") return { success: false, message: "This charge is already settled.", _status: 409 }; slLink("pay", l.subject, l.subject_id, l.email, l.name, { title: l.title, amount: l.amount }, l.extra); slSave(); return { success: true, message: "New link emailed. The old one no longer works." }; }
      if (b.op === "send_now") { l.status = "sent"; slSave(); return { success: true, message: "Email sent to " + l.email }; }
      return { success: false, message: "Unknown link action", _status: 400 };
    }
    return { success: true, data: st.links.filter(function (x) { return x.kind === "pay"; }).map(slRow), meta: { settings: st.sec } };
  }
  // ---- Security (Update 64): demo keeps settings in this browser; nobody is really blocked in the demo
  function secStore() {
    var st = null; try { st = JSON.parse(localStorage.getItem("wcnl:demoSec") || "null"); } catch (e) {}
    if (!st) st = { settings: { screenshots: "allow", shot_scope: "admin", watermark: false, copy_protect: false, vpn_mode: "off", vpn_scope: { admin: true, forms: true, site: false },
      checks: { headers: true, rdns: true, tor: true, vpn_list: true, datacenter: false }, trust_proxy: "none", lists: {}, block_ips: "", allow_ips: "", login_max: 5, login_lock: 15, idle_minutes: 0,
      message: "For security, this page cannot be used through a VPN, proxy or Tor. Please turn it off and try again." }, lists: {}, log: [
      { kind: "vpn_block", ip: "185.220.101.4", login: null, detail: "forms: Tor exit node", created_at: edNow() },
      { kind: "login_fail", ip: "41.90.64.12", login: "coach.otieno", detail: "", created_at: edNow() },
      { kind: "vpn_warn", ip: "104.28.42.9", login: null, detail: "main site: Known VPN address", created_at: edNow() }] };
    return st;
  }
  function securityApi(act, init) {
    var st = secStore(), b = bodyOf(init), save = function () { try { localStorage.setItem("wcnl:demoSec", JSON.stringify(st)); } catch (e) {} };
    var info = function () { var wk = {}; st.log.forEach(function (l) { wk[l.kind] = (wk[l.kind] || 0) + 1; });
      return { settings: st.settings, lists: { tor: st.lists.tor || {}, vpn_list: st.lists.vpn_list || {}, datacenter: st.lists.datacenter || {} }, week: wk, me: { ip: "203.0.113.7", flagged: false, reasons: [], allowed: false }, curl: true }; };
    if (act === "client") return { success: true, data: { screenshots: st.settings.screenshots, shot_scope: st.settings.shot_scope, copy_protect: st.settings.copy_protect, watermark: st.settings.watermark, idle_minutes: st.settings.idle_minutes, vpn: { mode: st.settings.vpn_mode, flagged: false, block_site: false } } };
    if (act === "get" || act === "test") return { success: true, data: info() };
    if (act === "save") { for (var k in b) if (k in st.settings) st.settings[k] = b[k]; st.log.unshift({ kind: "settings", ip: "203.0.113.7", login: "demo", detail: "Security settings changed", created_at: edNow() }); save(); return { success: true, message: "Security settings saved", data: info() }; }
    if (act === "refresh") { var at = edNow(); st.lists = { tor: { count: 1214, at: at }, vpn_list: { count: 11373, at: at }, datacenter: { count: 46016, at: at } }; save(); return { success: true, data: info(), message: "Demo: lists marked as downloaded" }; }
    if (act === "log") return { success: true, data: st.log };
    if (act === "unlock") return b.login ? { success: true, message: "Sign-in unlocked for " + b.login } : { success: false, message: "Enter the username", _status: 422 };
    return { success: false, message: "Unknown action" };
  }
  function bodyOf(init) { try { return JSON.parse((init && init.body) || "{}"); } catch (e) { return {}; } }
  function teamPortalPublic(q) {
    var t = teams.filter(function (x) { return x.slug === q.get("slug") || x.id === +(q.get("team_id") || 0); })[0];
    if (!t) return { success: false, message: "Team not found", _status: 404 };
    var p = ptGet(t.id); return { success: true, data: { team_id: t.id, name: t.name, theme: p.allow_theme ? p.theme : {}, footer: p.footer, staff: (p.staff || []).map(function (r) { var c = {}; for (var k in r) c[k] = r[k]; if (!r.show_contact) { c.email = ""; c.phone = ""; } delete c.show_contact; return c; }), media: demoMedia() } };
  }
  function demoUser() { try { return JSON.parse(localStorage.getItem("admin_user") || "null") || {}; } catch (e) { return {}; } }
  function portalAdmin(act, init, q) {
    var b = bodyOf(init), me = demoUser(), isAdmin = me.role === "admin" || !me.role, own = +(me.team_id || 0);
    if (!isAdmin && act === "save_team") {
      if (+b.team_id !== own) return { success: false, message: "You can only edit your own team", _status: 403 };
      if ("allow_theme" in b) return { success: false, message: "Only an admin can change colour access", _status: 403 };
      if (b.theme && !ptGet(own).allow_theme) return { success: false, message: "Your league admin has not turned on colour changes for this team yet.", _status: 403 };
    }
    if (act === "upload") return { success: true, id: 0, url: b.image };
    if (/^mvp_options/.test(act)) {
      var mt = +((q && q.get("team_id")) || 0);
      if (!isAdmin && mt !== own) return { success: false, message: "You can only edit your own team", _status: 403 };
      var ts = teamSeason(mt);
      return { success: true, data: { players: players.filter(function (p) { return p.team_id === mt; }).map(function (p) { return { id: p.id, name: p.name, position: p.position }; }),
        competitions: [{ key: "all", name: "Whole season (all competitions)" }].concat(ts.success ? ts.data.competitions.map(function (c) { return { key: c.key, name: c.name }; }) : []), mvp: ptGet(mt).mvp } };
    }
    if (act === "save_team") { var sv = ptSave(+b.team_id, b); return sv ? { success: true, data: sv, message: "Saved" } : { success: false, message: "Demo storage is full. Try a smaller image." }; }
    return { success: true, data: teams.filter(function (t) { return isAdmin || t.id === own; }).map(function (t) { var p = ptGet(t.id); return { id: t.id, name: t.name, logo: t.logo, slug: t.slug, team_id: t.id, can_grant: isAdmin, allow_theme: p.allow_theme, theme: p.theme, footer: p.footer, mvp: p.mvp, staff: p.staff, manager: t.manager }; }) };
  }
  /* ---------- News Studio / Pages demo store (added 2026-12-13; kept in this browser) ---------- */
  var ED_KEY = "wcnl:demoEditor";
  function edNow() { var d = new Date(), p = function (n) { return String(n).padStart(2, "0"); }; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds()); }
  function edAgo(days, h) { var d = new Date(Date.now() - days * 864e5); d.setHours(h || 10, 0, 0); var p = function (n) { return String(n).padStart(2, "0"); }; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":00:00"; }
  function edStore() {
    var s = null; try { s = JSON.parse(localStorage.getItem(ED_KEY) || "null"); } catch (e) {}
    if (s && s.v === 3) return s;
    var t0 = teams[0], t1 = teams[1], top = players.slice().sort(function (a, b) { return b.goals - a.goals; })[0];
    s = { v: 3, seq: 100, revs: [], cats: null, pages: [], news: [
      { id: 11, title: t0.name + " go top after thrilling win over " + t1.name, excerpt: "A late winner at Moi Stadium sends " + t0.name + " to the summit of the Premier Division.", image_url: "", category: "match-report", author: "WCNL Media", status: "published", published_at: edAgo(1, 18), created_at: edAgo(1, 17), updated_at: edAgo(1, 18), tags: [t0.name, t1.name, "Premier Division"], featured: true,
        seo: { title: t0.name + " top the table after late winner", description: "Match report: " + t0.name + " beat " + t1.name + " with a late goal to go top of the Western Conference Premier Division.", keyword: t0.name },
        content: "<p>" + t0.name + " moved to the top of the Premier Division with a dramatic late winner against " + t1.name + " in front of a packed crowd.</p><h2>How it happened</h2><p>The hosts dominated possession early on and deserved their lead at the break. " + t1.name + " came back strongly after half-time and levelled from a set piece.</p><blockquote>“The boys never stopped believing. That's what this club is about.” – " + t0.manager + "</blockquote><h2>Key numbers</h2><table class=\"ww-table\"><thead><tr><th>Stat</th><th>" + t0.name + "</th><th>" + t1.name + "</th></tr></thead><tbody><tr><td>Shots</td><td>14</td><td>9</td></tr><tr><td>Possession</td><td>58%</td><td>42%</td></tr><tr><td>Corners</td><td>7</td><td>3</td></tr></tbody></table><div class=\"ww-callout ww-info\"><p><strong>Next up:</strong> " + t0.name + " travel to " + teams[2].name + " on Saturday, 15:00.</p></div>" },
      { id: 12, title: "Golden Boot race: " + top.name + " sets the pace", excerpt: "The " + top.team + " forward leads the scoring charts with " + top.goals + " goals.", image_url: "", category: "feature", author: "Stats Desk", status: "published", published_at: edAgo(3, 9), created_at: edAgo(3, 8), updated_at: edAgo(3, 9), tags: [top.name, "Golden Boot"], featured: false, seo: {},
        content: "<p>" + top.name + " has been in sensational form this season.</p><h2>Top of the charts</h2><ol><li>" + top.name + " (" + top.team + ")</li><li>Chasing pack within three goals</li></ol>" },
      { id: 13, title: "Matchday 15 preview (draft)", excerpt: "What to watch this weekend across all four divisions.", image_url: "", category: "news", author: "WCNL Media", status: "draft", published_at: null, created_at: edAgo(0, 8), updated_at: edAgo(0, 9), tags: ["Matchday 15"], featured: false, seo: {},
        content: "<p>Notes for the weekend preview…</p><ul class=\"ww-check\"><li data-checked=\"true\">Premier Division fixtures</li><li data-checked=\"false\">Quotes from managers</li><li data-checked=\"false\">Add photos</li></ul>" },
      { id: 14, title: "Season awards night announced", excerpt: "Join us to celebrate the best players, coaches and fans of the season.", image_url: "", category: "announcement", author: "League Office", status: "published", published_at: edAgo(-3, 10), created_at: edAgo(0, 7), updated_at: edAgo(0, 7), tags: ["Awards"], featured: false, seo: {},
        content: "<p>The league's annual awards night will be held at the end of the season. Tickets go on sale soon.</p>" }] };
    edExtraNews(s);
    try { localStorage.setItem(ED_KEY, JSON.stringify(s)); } catch (e) {}
    return s;
  }
  function edSave(s) { try { localStorage.setItem(ED_KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }
  function edWords(h) { var t = String(h || "").replace(/<[^>]+>/g, " ").trim(); return t ? t.split(/\s+/).length : 0; }
  function edNewsRow(n) { var future = n.published_at && new Date(n.published_at.replace(" ", "T")) > new Date(); var c = {}; for (var k in n) c[k] = n[k]; c.state = n.status === "published" ? (future ? "scheduled" : "published") : "draft"; c.words = edWords(n.content); c.tags = n.tags || []; c.seo = n.seo || {}; return c; }
  function edPageRow(p) { var c = {}; for (var k in p) c[k] = p[k]; c.state = p.status; c.words = edWords(p.content); c.seo = p.seo || {}; return c; }
  function edRev(s, ent, id, title, content, meta, note, auto) {
    var last = s.revs.filter(function (r) { return r.entity === ent && r.entity_id === id; }).pop();
    if (last && last.title === title && last.content === content) return;
    s.revs.push({ id: ++s.seq, entity: ent, entity_id: id, title: title, content: content, meta: meta, author: (demoUser().full_name || "Demo Admin"), note: note || "", autosave: auto ? 1 : 0, words: edWords(content), created_at: edNow() });
    var mine = s.revs.filter(function (r) { return r.entity === ent && r.entity_id === id; }); if (mine.length > 30) s.revs.splice(s.revs.indexOf(mine[0]), 1);
  }
  var ED_CATS = [{ value: "news", label: "News" }, { value: "match-report", label: "Match Report" }, { value: "transfer", label: "Transfer" }, { value: "interview", label: "Interview" }, { value: "announcement", label: "Announcement" }, { value: "community", label: "Community" }, { value: "feature", label: "Feature" }];
  function edSlug(t) { return String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120) || "page"; }
  function editorApi(act, init, q) {
    var s = edStore(), b = bodyOf(init), id = +(q.get("id") || 0), out;
    switch (act) {
      case "blocks_list": try { out = JSON.parse(localStorage.getItem("wcnl:demoBlocks") || "[]"); } catch (e) { out = []; } return { success: true, data: out };
      case "blocks_save": case "blocks_delete":
        var bl; try { bl = JSON.parse(localStorage.getItem("wcnl:demoBlocks") || "[]"); } catch (e) { bl = []; }
        if (act === "blocks_save") { if (!String(b.name || "").trim()) return { success: false, message: "Give the block a name", _status: 400 }; out = { id: Math.random().toString(16).slice(2, 14), name: String(b.name).slice(0, 60), html: String(b.html || "").replace(/<script[\s\S]*?<\/script>/gi, "").replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, ""), by: "Demo admin", at: new Date().toISOString() }; bl.unshift(out); }
        else bl = bl.filter(function (x) { return x.id !== b.id; });
        try { localStorage.setItem("wcnl:demoBlocks", JSON.stringify(bl)); } catch (e) {}
        return { success: true, data: out };
      case "upload": return /^data:image\//.test(b.image || "") ? { success: true, data: { id: 0, url: b.image } } : { success: false, message: "Only JPG, PNG, WebP or GIF images can be uploaded", _status: 400 };
      case "news_list": return { success: true, data: s.news.slice().sort(function (a, c) { return String(c.published_at || c.created_at) < String(a.published_at || a.created_at) ? -1 : 1; }).map(edNewsRow) };
      case "news_get": out = s.news.filter(function (n) { return n.id === id; })[0]; return out ? { success: true, data: edNewsRow(out) } : { success: false, message: "Article not found", _status: 404 };
      case "news_save":
        if (!String(b.title || "").trim()) return { success: false, message: "Give the article a title", _status: 400 };
        var st = b.state === "draft" ? "draft" : "published", pa = null, prev = b.id ? s.news.filter(function (n) { return n.id === +b.id; })[0] : null;
        if (b.state === "scheduled") { var ts = new Date(String(b.publish_at || "").replace(" ", "T")); if (isNaN(ts) || ts <= new Date()) return { success: false, message: "Choose a future date and time to schedule", _status: 400 }; pa = b.publish_at; }
        else if (b.state === "published") pa = prev && prev.status === "published" && prev.published_at && new Date(prev.published_at.replace(" ", "T")) <= new Date() ? prev.published_at : edNow();
        if (prev && !s.revs.some(function (r) { return r.entity === "news" && r.entity_id === prev.id; })) s.revs.push({ id: ++s.seq, entity: "news", entity_id: prev.id, title: prev.title, content: prev.content, meta: { excerpt: prev.excerpt, image_url: prev.image_url, tags: prev.tags, seo: prev.seo }, author: prev.author || "Admin", note: "Original version", autosave: 0, words: edWords(prev.content), created_at: prev.updated_at || prev.published_at || edNow() });
        var row = prev || { id: ++s.seq, created_at: edNow() };
        ["title", "excerpt", "content", "image_url", "category", "author"].forEach(function (k) { row[k] = b[k] || ""; });
        row.status = st; row.published_at = pa; row.updated_at = edNow(); row.tags = b.tags || []; row.seo = b.seo || {}; row.featured = !!b.featured;
        if (!prev) s.news.unshift(row);
        edRev(s, "news", row.id, row.title, row.content, { excerpt: row.excerpt, image_url: row.image_url, tags: row.tags, seo: row.seo }, b.note, b.autosave);
        if (!edSave(s)) return { success: false, message: "Demo storage is full. Remove some large images." };
        return { success: true, data: edNewsRow(row) };
      case "news_delete": s.news = s.news.filter(function (n) { return n.id !== +b.id; }); edSave(s); return { success: true };
      case "news_duplicate": var o = s.news.filter(function (n) { return n.id === +b.id; })[0]; if (!o) return { success: false, message: "Article not found", _status: 404 };
        var cp = JSON.parse(JSON.stringify(o)); cp.id = ++s.seq; cp.title = "Copy of " + o.title; cp.status = "draft"; cp.published_at = null; cp.created_at = cp.updated_at = edNow(); s.news.unshift(cp); edSave(s); return { success: true, data: edNewsRow(cp) };
      case "revisions": var ent = q.get("entity") === "page" ? "page" : "news";
        return { success: true, data: s.revs.filter(function (r) { return r.entity === ent && r.entity_id === id; }).slice().reverse().map(function (r) { return { id: r.id, title: r.title, author: r.author, note: r.note, autosave: r.autosave, words: r.words, created_at: r.created_at }; }) };
      case "revision_get": out = s.revs.filter(function (r) { return r.id === +(q.get("rid") || 0); })[0]; return out ? { success: true, data: out } : { success: false, message: "Revision not found", _status: 404 };
      case "categories": return { success: true, data: s.cats || ED_CATS };
      case "categories_save": s.cats = (b.list || []).map(function (c) { return { value: c.value || edSlug(c.label), label: c.label }; }); edSave(s); return { success: true, data: s.cats };
      case "pages_list": return { success: true, data: s.pages.map(edPageRow) };
      case "page_get": out = s.pages.filter(function (p) { return q.get("slug") ? p.slug === q.get("slug") : p.id === id; })[0]; return out ? { success: true, data: edPageRow(out) } : { success: false, message: "Page not found", _status: 404 };
      case "page_save":
        if (!String(b.title || "").trim()) return { success: false, message: "Give the page a title", _status: 400 };
        var slug = edSlug(b.slug || b.title);
        if (s.pages.some(function (p) { return p.slug === slug && p.id !== +b.id; })) return { success: false, message: "Another page already uses the address /page/" + slug + ". Choose a different one.", _status: 409 };
        var pg = b.id ? s.pages.filter(function (p) { return p.id === +b.id; })[0] : null; if (!pg) { pg = { id: ++s.seq, created_at: edNow() }; s.pages.unshift(pg); }
        pg.slug = slug; pg.title = b.title; pg.excerpt = b.excerpt || ""; pg.content = b.content || ""; pg.status = b.state === "published" ? "published" : "draft"; pg.updated_at = edNow(); pg.seo = b.seo || {};
        edRev(s, "page", pg.id, pg.title, pg.content, { excerpt: pg.excerpt, slug: pg.slug, seo: pg.seo }, b.note, b.autosave);
        if (!edSave(s)) return { success: false, message: "Demo storage is full." };
        return { success: true, data: edPageRow(pg) };
      case "page_delete": s.pages = s.pages.filter(function (p) { return p.id !== +b.id; }); edSave(s); return { success: true };
    }
    return { success: false, message: "Unknown action", _status: 400 };
  }
  function publicNews(q) {
    var s = edStore(), now = new Date();
    var live = s.news.filter(function (n) { return n.status === "published" && (!n.published_at || new Date(n.published_at.replace(" ", "T")) <= now); })
      .sort(function (a, b) { return (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (String(b.published_at) > String(a.published_at) ? 1 : -1); })
      .map(function (n) { return { id: n.id, title: n.title, excerpt: n.excerpt, content: n.content, image: n.image_url, featured_image: n.image_url, date: n.published_at, created_at: n.created_at, published_at: n.published_at, category: n.category, author: n.author, tags: n.tags || [], seo: n.seo || {}, featured: !!n.featured, slug: "n" + n.id, status: "published" }; });
    var id = +(q.get("id") || 0);
    if (id) { var one = live.filter(function (n) { return n.id === id; })[0]; return one ? { success: true, data: one } : { success: false, message: "News not found", _status: 404 }; }
    var lim = +(q.get("limit") || 0); return { success: true, data: lim ? live.slice(0, lim) : live };
  }
  function publicPages(q) {
    var s = edStore(), live = s.pages.filter(function (p) { return p.status === "published"; });
    if (q.get("action") === "get") { var p = live.filter(function (x) { return x.slug === q.get("slug") || x.id === +(q.get("id") || 0); })[0]; return p ? { success: true, data: p } : { success: false, message: "Page not found", _status: 404 }; }
    return { success: true, data: live.map(function (p) { return { id: p.id, slug: p.slug, title: p.title, excerpt: p.excerpt, createdAt: p.created_at, updatedAt: p.updated_at }; }) };
  }
  /* ---------- admin portal demo data (added 2026-12-13, admin audit) ---------- */
  var ADM = { players: [], fixtures: [], disc: null, nextId: 9000 };
  function admComp(c) {
    var fl = fixtures.filter(function (f) { return f.competition_id === c.id; }), done = fl.filter(function (f) { return f.status === "completed"; }), tm = {};
    fl.forEach(function (f) { tm[f.home_team_id] = 1; tm[f.away_team_id] = 1; });
    var ds = fl.map(function (f) { return f.date; }).sort(), m = function (d) { if (!d) return "Soon"; var x = new Date(d + "T12:00:00"); return x.toLocaleDateString("en-GB", { month: "short", year: "numeric" }); };
    return { id: c.id, name: c.name, type: c.type, teams: Object.keys(tm).length || c.size || 0, status: c.status, startDate: m(ds[0]), endDate: m(ds[ds.length - 1]), matchesPlayed: done.length, totalMatches: fl.length, hasFixtures: fl.length > 0, season: c.season };
  }
  // ---- Update 68: Fixture Generator, Season Archive and History (demo state in this browser only)
  var FXG_FORMATS = { league2: "League: home and away (everyone plays everyone twice)", league1: "League: single round (everyone plays everyone once)", groups: "Groups (round robin in each group)", knockout: "Knockout round (cup)" };
  var FXG_VENUES = ["Moi Stadium", "Kisumu Sports Ground", "Bukhungu Stadium", "Kakamega Grounds", "Mumias Complex", "Rapudo Grounds"].map(function (n, i) { return { id: i + 1, name: n }; });
  function fxgSt() { var s = null; try { s = JSON.parse(localStorage.getItem("wcnl:demoFxg") || "null"); } catch (e) {} return s || { plans: [], next: 1 }; }
  function fxgSave(s) { try { localStorage.setItem("wcnl:demoFxg", JSON.stringify(s)); } catch (e) {} }
  function fxgComps() {
    var cs = admComps().map(function (c) {
      var tm = {}; fixtures.forEach(function (f) { if (f.competition_id === c.id) { tm[f.home_team_id] = 1; tm[f.away_team_id] = 1; } });
      var ids = Object.keys(tm).map(Number).sort(function (a, b) { return a - b; });
      return { id: c.id, name: c.name, type: c.type, status: c.status, teams: ids.map(function (i) { return { id: i, name: teams[i - 1].name, home_venue_id: (i % 6) + 1 }; }), fixtures: fixtures.filter(function (f) { return f.competition_id === c.id; }).length };
    });
    var prem = teams.filter(function (t) { return t.division_id === 1; });
    cs.unshift({ id: 20, name: "Premier Division 2027", type: "League", status: "upcoming", teams: prem.map(function (t) { return { id: t.id, name: t.name, home_venue_id: (t.id % 6) + 1 }; }), fixtures: 0 });
    return cs;
  }
  function fxgDefaults() { var d = new Date(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); return { format: "league2", groups: 2, group_legs: 1, start_date: d.toISOString().slice(0, 10), end_date: "", days: [6, 0], times: ["14:00", "16:00"], rounds_per_week: 1, venue_mode: "home", venues: [], per_slot: 1, rest_days: 2, blackout: [], avoid_clash: true, order: "random", team_ids: [], referees: false }; }
  function fxgCircle(ids) {
    ids = ids.slice(); if (ids.length < 2) return []; if (ids.length % 2) ids.push(0);
    var n = ids.length, out = [];
    for (var r = 0; r < n - 1; r++) { var pr = []; for (var i = 0; i < n / 2; i++) { var a = ids[i], b = ids[n - 1 - i]; if (!a || !b) continue; var fl = i === 0 ? r % 2 === 1 : i % 2 === 1; pr.push(fl ? [b, a] : [a, b]); } out.push(pr); var f0 = ids.shift(), l = ids.pop(); ids.unshift(l); ids.unshift(f0); }
    return out;
  }
  function fxgMake(p) {
    var S = p.settings, c = fxgComps().filter(function (x) { return x.id === p.competition_id; })[0];
    var tl = c ? c.teams : [], ids = (S.team_ids && S.team_ids.length ? S.team_ids : tl.map(function (t) { return t.id; })).slice();
    if (ids.length < 2) { p.status = "failed"; p.error = "At least 2 teams are needed. Add teams to the competition first."; return; }
    if (S.order === "random") ids.sort(function (a, b) { return ((a * 7919) % 97) - ((b * 7919) % 97); });
    var rounds = [], groups = {}, byes = [];
    var mk = function (rs, g, leg) { return rs.map(function (pr) { return pr.map(function (x) { return { h: x[0], a: x[1], group: g, leg: leg }; }); }); };
    if (S.format === "league1" || S.format === "league2") { var r1 = fxgCircle(ids); rounds = mk(r1, "", 1); if (S.format === "league2") rounds = rounds.concat(mk(r1.map(function (pr) { return pr.map(function (x) { return [x[1], x[0]]; }); }), "", 2)); }
    else if (S.format === "groups") { var G = Math.min(S.groups, Math.max(1, Math.floor(ids.length / 2))), gs = []; for (var g = 0; g < G; g++) gs.push([]);
      ids.forEach(function (id, i) { var row = Math.floor(i / G), col = i % G; gs[row % 2 ? G - 1 - col : col].push(id); });
      var per = gs.map(function (gi, k) { var lab = "Group " + String.fromCharCode(65 + k); groups[lab] = gi; var r = fxgCircle(gi), rs = mk(r, lab, 1); if (S.group_legs === 2) rs = rs.concat(mk(r.map(function (pr) { return pr.map(function (x) { return [x[1], x[0]]; }); }), lab, 2)); return rs; });
      var mx = Math.max.apply(null, per.map(function (x) { return x.length; })); for (var r = 0; r < mx; r++) { var rd = []; per.forEach(function (x) { if (x[r]) rd = rd.concat(x[r]); }); rounds.push(rd); } }
    else { var sz = 1; while (sz < ids.length) sz *= 2; byes = ids.slice(0, sz - ids.length); var rest = ids.slice(sz - ids.length), rd2 = []; for (var i = 0; i + 1 < rest.length; i += 2) rd2.push({ h: rest[i], a: rest[i + 1], group: "", leg: 1 }); rounds = [rd2]; }
    var ai = null;
    if (p.mode === "ai") { var A = aiGet(); ai = A.mode !== "off" && A.features.fixtures !== false ? { used: false, message: "AI was not used: the demo has no AI key, so the built-in rules made these fixtures. On your site the AI from AI Settings reads your wishes." } : { used: false, message: "AI was not used: AI is off in AI Settings. The built-in rules made these fixtures." }; }
    // dates: one round per window, matches spread over match days and kick-off times
    var order = S.days.slice().sort(function (a, b) { return (a + 6) % 7 - (b + 6) % 7; }), wins = [order];
    if (S.rounds_per_week === 2 && order.length >= 2) { var h2 = Math.ceil(order.length / 2); wins = [order.slice(0, h2), order.slice(h2)]; }
    var st = new Date(S.start_date + "T12:00:00"), mon = new Date(st); mon.setDate(st.getDate() - ((st.getDay() + 6) % 7));
    var black = {}; S.blackout.forEach(function (d) { black[d] = 1; });
    function wdates(w) { var wk = Math.floor(w / wins.length), part = wins[w % wins.length]; return part.map(function (d) { var x = new Date(mon); x.setDate(mon.getDate() + wk * 7 + (d + 6) % 7); return x; }).filter(function (x) { return x >= st && !black[x.toISOString().slice(0, 10)]; }).map(function (x) { return x.toISOString().slice(0, 10); }); }
    var td = {}, slot = {}, used = {}, out = [], un = [], win = 0;
    function restOk(t, d) { return (td[t] || []).every(function (x) { return Math.abs(new Date(x) - new Date(d)) / 864e5 >= Math.max(1, S.rest_days + 1); }); }
    rounds.forEach(function (ms, ri) {
      var guard = 0; while (!wdates(win).length && guard++ < 300) win++;
      var last = win;
      ms.forEach(function (m) {
        var placed = false;
        for (var w = win; w < win + 60 && !placed; w++) {
          var ds = wdates(w), cands = [];
          ds.forEach(function (d) { S.times.forEach(function (t) { cands.push([used[d] || 0, d, t]); }); });
          cands.sort(function (x, y) { return x[0] - y[0] || (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : x[2] < y[2] ? -1 : 1); });
          for (var k = 0; k < cands.length; k++) {
            var d = cands[k][1], t = cands[k][2]; if (!restOk(m.h, d) || !restOk(m.a, d)) continue;
            var v = null;
            if (S.venue_mode === "home") { v = (m.h % 6) + 1; if ((slot[v + d + t] || 0) >= S.per_slot) continue; }
            else if (S.venue_mode === "pool") { var pool = S.venues.length ? S.venues : FXG_VENUES.map(function (x) { return x.id; }); for (var q = 0; q < pool.length; q++) if ((slot[pool[q] + d + t] || 0) < S.per_slot) { v = pool[q]; break; } if (!v) continue; }
            if (v) slot[v + d + t] = (slot[v + d + t] || 0) + 1;
            (td[m.h] = td[m.h] || []).push(d); (td[m.a] = td[m.a] || []).push(d); used[d] = (used[d] || 0) + 1;
            out.push({ round: ri + 1, group: m.group, leg: m.leg, home_team_id: m.h, away_team_id: m.a, date: d, time: t, venue_id: v, division_id: null, referee_id: null });
            placed = true; last = Math.max(last, w); break;
          }
        }
        if (!placed) un.push({ round: ri + 1, home_team_id: m.h, away_team_id: m.a });
      });
      win = last + 1;
    });
    out.sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : x.time < y.time ? -1 : 1; });
    var bal = {}; ids.forEach(function (i) { bal[i] = { home: 0, away: 0 }; }); out.forEach(function (f) { bal[f.home_team_id].home++; bal[f.away_team_id].away++; });
    var warn = []; if (un.length) warn.push(un.length + " match(es) could not be given a date within a year. Add match days, kick-off times or venues, or lower the rest days.");
    if (out.length && S.end_date && out[out.length - 1].date > S.end_date) warn.push("The last match is on " + out[out.length - 1].date + ", after the finish date you set (" + S.end_date + ").");
    p.draft = out; p.status = "pending"; p.error = null; p.generated_at = edNow();
    p.report = { format: FXG_FORMATS[S.format], teams: ids.length, groups: groups, byes: byes, ai: ai, warnings: warn, matches: out.length, rounds: rounds.length, unplaced: un, first: out.length ? out[0].date : null, last: out.length ? out[out.length - 1].date : null, balance: bal };
  }
  function fxgSum(p, cs) { var c = cs.filter(function (x) { return x.id === p.competition_id; })[0]; return { id: p.id, competition_id: p.competition_id, competition: c ? c.name : "", name: p.name, status: p.status, mode: p.mode, release_at: p.release_at, release_ts: p.release_ts, generated_at: p.generated_at, matches: (p.draft || []).length, published_count: p.published_count || 0, error: p.error, first: p.report && p.report.first, last: p.report && p.report.last, format: p.settings.format, updated_at: p.updated_at }; }
  function fxgFull(p) { var tn = {}; teams.forEach(function (t) { tn[t.id] = { name: t.name, logo: t.logo }; }); var vn = {}; FXG_VENUES.forEach(function (v) { vn[v.id] = v.name; });
    return Object.assign({}, p, { team_names: tn, venue_names: vn, checks: {} }); }
  function fixtureGenApi(act, init, q) {
    var s = fxgSt(), b = bodyOf(init), now = Date.now() / 1000;
    s.plans.forEach(function (p) { if (p.status === "waiting" && p.release_ts && p.release_ts <= now) fxgMake(p); }); // the release-date automation
    fxgSave(s);
    var cs = fxgComps(), A = aiGet();
    if (act === "meta") return { success: true, data: { competitions: cs, venues: FXG_VENUES, formats: FXG_FORMATS, ai: { on: A.mode !== "off" && A.features.fixtures !== false, mode: A.mode, message: A.mode === "off" ? "AI is off in AI Settings. The built-in rules will be used." : "AI is ready." },
      plans: s.plans.slice().reverse().map(function (p) { return fxgSum(p, cs); }), can_edit: true, can_approve: true, defaults: fxgDefaults(), now: edNow() } };
    if (act === "winners") return { success: true, data: { teams: [], draws: [] } };
    var p = s.plans.filter(function (x) { return x.id === +(b.id || q.get("id")); })[0];
    if (act === "plan") return p ? { success: true, data: fxgFull(p) } : { success: false, message: "Plan not found" };
    if (act === "save") {
      if (!p) { p = { id: s.next++, created_by: 1, published_count: 0 }; s.plans.push(p); }
      var c = cs.filter(function (x) { return x.id === +b.competition_id; })[0];
      p.competition_id = +b.competition_id; p.name = b.name || ((c ? c.name : "") + " fixtures"); p.mode = b.mode === "ai" ? "ai" : "rules"; p.rules_text = b.rules_text || "";
      p.settings = Object.assign(fxgDefaults(), b.settings || {}); p.updated_at = edNow();
      p.release_ts = b.release === "date" && b.release_at ? Math.floor(new Date(b.release_at).getTime() / 1000) : null; p.release_at = p.release_ts ? edNow() : null;
      var msg;
      if (p.release_ts && p.release_ts > now) { p.status = "waiting"; p.draft = []; p.report = {}; msg = "Saved. The fixtures will be made on " + new Date(p.release_ts * 1000).toLocaleString() + " and wait for approval."; }
      else { fxgMake(p); msg = p.status === "failed" ? p.error : "Fixtures made. Check them, then approve to publish."; }
      fxgSave(s); return { success: true, data: fxgFull(p), message: msg };
    }
    if (!p) return { success: false, message: "Choose a plan" };
    if (act === "generate") { fxgMake(p); fxgSave(s); return { success: p.status === "pending", data: fxgFull(p), message: p.status === "pending" ? "New fixtures made" : p.error }; }
    if (act === "draft") { p.draft = (b.fixtures || []).slice().sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : x.time < y.time ? -1 : 1; }); p.report.matches = p.draft.length; p.report.first = p.draft[0] && p.draft[0].date; p.report.last = p.draft.length ? p.draft[p.draft.length - 1].date : null; fxgSave(s); return { success: true, data: fxgFull(p), message: "Changes saved" }; }
    if (act === "approve") { p.status = "published"; p.published_count = p.draft.length; p.approved_at = edNow(); fxgSave(s); return { success: true, data: fxgFull(p), message: "Published " + p.draft.length + " fixtures. (Demo: they are not added to the sample fixture list.)" }; }
    if (act === "reject") { p.status = "rejected"; p.report.rejected_note = b.note || ""; fxgSave(s); return { success: true, data: fxgFull(p), message: "Rejected. Change the settings and make them again when ready." }; }
    if (act === "withdraw") { p.status = "withdrawn"; fxgSave(s); return { success: true, data: fxgFull(p), message: "Removed " + p.published_count + " fixtures that had not been played." }; }
    if (act === "delete") { s.plans = s.plans.filter(function (x) { return x !== p; }); fxgSave(s); return { success: true, message: "Plan deleted" }; }
    return { success: false, message: "Unknown action" };
  }
  // archive
  function arcSt() { var s = null; try { s = JSON.parse(localStorage.getItem("wcnl:demoArc") || "null"); } catch (e) {} return s || { settings: { enabled: true, lock_days: 14, auto_complete: true, auto_restore: true, public_history: true }, finished: {}, reopened: {}, hidden: {}, restored: {}, lockNow: {} }; }
  function arcSave(s) { try { localStorage.setItem("wcnl:demoArc", JSON.stringify(s)); } catch (e) {} }
  function arcSnap(cid) {
    var c = admComps().filter(function (x) { return x.id === cid; })[0] || { id: cid, name: "Competition", type: "" };
    var fl = fixtures.filter(function (f) { return f.competition_id === cid; }).slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var tm = {}; fl.forEach(function (f) { tm[f.home_team_id] = 1; tm[f.away_team_id] = 1; });
    var ids = Object.keys(tm).map(Number), T = function (i) { var t = teams[i - 1]; return t ? { id: t.id, name: t.name, logo: t.logo || "" } : null; };
    var rows = {}; ids.forEach(function (i) { rows[i] = { team_id: i, team: teams[i - 1].name, logo: teams[i - 1].logo || "", p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0 }; });
    var played = fl.filter(function (f) { return f.home_score != null && f.away_score != null; }), goals = 0, big = null;
    played.forEach(function (f) { goals += f.home_score + f.away_score; if (!big || Math.abs(f.home_score - f.away_score) > Math.abs(big.home_score - big.away_score)) big = f;
      [[f.home_team_id, f.home_score, f.away_score], [f.away_team_id, f.away_score, f.home_score]].forEach(function (x) { var r = rows[x[0]]; r.p++; r.gf += x[1]; r.ga += x[2]; if (x[1] > x[2]) { r.w++; r.pts += 3; } else if (x[1] === x[2]) { r.d++; r.pts++; } else r.l++; }); });
    var table = Object.keys(rows).map(function (k) { var r = rows[k]; r.gd = r.gf - r.ga; return r; }).sort(function (a, b) { return b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || (a.team < b.team ? -1 : 1); });
    table.forEach(function (r, i) { r.pos = i + 1; });
    var lastM = played[played.length - 1], champ = null, ru = null;
    if (/league/i.test(c.type)) { champ = table[0] && T(table[0].team_id); ru = table[1] && T(table[1].team_id); }
    else if (lastM && lastM.home_score !== lastM.away_score) { var w = lastM.home_score > lastM.away_score; champ = T(w ? lastM.home_team_id : lastM.away_team_id); ru = T(w ? lastM.away_team_id : lastM.home_team_id); }
    var sc = players.filter(function (p) { return tm[p.team_id]; }).sort(function (a, b) { return b.goals - a.goals; }).slice(0, 10).map(function (p, i) { return { player_id: p.id, name: p.name, team_id: p.team_id, team: p.team, n: Math.max(1, Math.round(p.goals / 3) - i % 2) }; }).sort(function (a, b) { return b.n - a.n; });
    var as = players.filter(function (p) { return tm[p.team_id] && p.position !== "Forward"; }).slice(0, 8).map(function (p, i) { return { player_id: p.id, name: p.name, team_id: p.team_id, team: p.team, n: 4 - Math.floor(i / 2) }; });
    var cards = ids.map(function (i, k) { return { team_id: i, team: teams[i - 1].name, yellow: (i * 3 + k) % 9, red: (i + k) % 4 === 0 ? 1 : 0 }; }).sort(function (a, b) { return (a.red * 3 + a.yellow) - (b.red * 3 + b.yellow); });
    return { competition: { id: cid, name: c.name, type: c.type, start: fl[0] && fl[0].date, end: fl.length ? fl[fl.length - 1].date : null }, champion: champ, runner_up: ru, teams: ids.map(T),
      tables: [{ label: /league/i.test(c.type) ? "Final table" : "All matches", rows: table }],
      results: fl.map(function (f) { return { id: f.id, date: f.date, time: f.time, home_id: f.home_team_id, away_id: f.away_team_id, home: f.home_team_name, away: f.away_team_name, hs: f.home_score, as: f.away_score, status: f.status, venue: f.venue || "" }; }),
      scorers: sc, assists: as, cards: cards,
      stats: { matches: played.length, goals: goals, avg: played.length ? Math.round(goals / played.length * 100) / 100 : 0, teams: ids.length, biggest: big ? { home: big.home_team_name, away: big.away_team_name, hs: big.home_score, as: big.away_score, date: big.date } : null },
      saved_at: edNow(), season: c.season || (fl.length ? fl[fl.length - 1].date.slice(0, 4) : ""), completed_on: fl.length ? fl[fl.length - 1].date : edNow().slice(0, 10) };
  }
  function arcList(s) {
    var ids = [];
    admComps().forEach(function (c) { if ((c.status === "completed" && !s.reopened[c.id]) || s.finished[c.id]) ids.push(c.id); });
    return ids.map(function (id) {
      var sn = arcSnap(id), done = s.finished[id] || sn.completed_on, ends = new Date(new Date(done + "T12:00:00").getTime() + s.settings.lock_days * 864e5).toISOString().slice(0, 10);
      var locked = s.lockNow[id] || ends <= edNow().slice(0, 10);
      return { id: id, sn: sn, completed_on: done, access_ends: s.lockNow[id] ? edNow().slice(0, 10) : ends, locked_at: locked ? (s.lockNow[id] || ends) : null, hidden: !!s.hidden[id] };
    });
  }
  function seasonArchiveApi(act, init, q) {
    var s = arcSt(), b = bodyOf(init), A = arcList(s);
    if (act === "list") {
      var running = admComps().filter(function (c) { return !A.some(function (a) { return a.id === c.id; }); }).map(function (c) { return { id: c.id, name: c.name, status: c.status, fixtures: c.totalMatches || 0, played: c.matchesPlayed || 0, last_date: null }; });
      return { success: true, data: { settings: s.settings, today: edNow().slice(0, 10), can_settings: true, running: running, archived: A.map(function (a) {
        return { id: a.id, name: a.sn.competition.name, type: a.sn.competition.type, season: a.sn.season, completed_on: a.completed_on, access_ends: a.access_ends, locked_at: a.locked_at, hidden: a.hidden, champion: a.sn.champion, stats: a.sn.stats,
          teams: a.sn.teams.map(function (t, i) { var inNew = i % 3 === 0, rest = s.restored[a.id + ":" + t.id]; return { id: t.id, name: t.name, logo: t.logo, accounts: 1 + i % 2, in_new: inNew, locks: [],
            state: !a.locked_at ? "active" : inNew ? "new_competition" : rest ? "restored" : "locked" }; }) }; }) } };
    }
    if (act === "get") { var g = A.filter(function (a) { return a.id === +q.get("id"); })[0]; return g ? { success: true, data: g.sn } : { success: false, message: "Not archived" }; }
    if (act === "settings") { s.settings = Object.assign(s.settings, b); arcSave(s); return { success: true, data: s.settings, message: "Saved" }; }
    if (act === "run") return { success: true, data: {}, message: "Checked" };
    if (act === "finish") { s.finished[b.id] = edNow().slice(0, 10); delete s.reopened[b.id]; arcSave(s); return { success: true, message: "Finished and saved to history. Team access ends in " + s.settings.lock_days + " day(s)." }; }
    if (act === "hide") { s.hidden[b.id] = !!b.hidden; arcSave(s); return { success: true, message: b.hidden ? "Hidden from the public History page" : "Shown on the public History page" }; }
    if (act === "lock_now") { s.lockNow[b.id] = edNow().slice(0, 10); arcSave(s); return { success: true, message: "Access ended for the team accounts. Teams already in a new competition keep access." }; }
    if (act === "restore") { s.restored[b.id + ":" + b.team_id] = 1; arcSave(s); return { success: true, message: "Access given back" }; }
    if (act === "refresh") return { success: true, message: "History saved again from the current results" };
    if (act === "reopen") { delete s.finished[b.id]; s.reopened[b.id] = 1; delete s.lockNow[b.id]; arcSave(s); return { success: true, message: "Reopened. It is running again and team access is back." }; }
    return { success: false, message: "Unknown action" };
  }
  function historyApi(q) {
    var s = arcSt(); if (!s.settings.public_history) return { success: true, data: [], off: true };
    var A = arcList(s).filter(function (a) { return !a.hidden; });
    if ((q.get("action") || "list") === "get") { var g = A.filter(function (a) { return a.id === +q.get("id"); })[0]; return g ? { success: true, data: g.sn } : { success: false, message: "Not found" }; }
    return { success: true, data: A.map(function (a) { return { id: a.id, name: a.sn.competition.name, type: a.sn.competition.type, season: a.sn.season, completed_on: a.completed_on, champion: a.sn.champion, runner_up: a.sn.runner_up, stats: a.sn.stats, top_scorer: a.sn.scorers[0] || null, start: a.sn.competition.start, end: a.sn.competition.end }; }) };
  }
  function admComps() {
    return DIVS.map(function (d) { return { id: 10 + d.id, name: d.name + " 2026", type: "League", status: "active", season: "2026", size: d.size }; })
      .concat([{ id: 2, name: CUP, type: "Cup", status: "active", season: "2026" }], RR.map(function (c) { return { id: c.id, name: c.name, type: "Cup", status: c.id === 3 ? "active" : "completed", season: c.id === 3 ? "2026" : "2025" }; }))
      .map(admComp);
  }
  function admPlayers() {
    return sqAll().map(function (p) { var c = {}; for (var k in p) c[k] = p[k]; c.position = p.position === "Forward" ? "Striker" : p.position; return c; });
    return players.map(function (p, i) { return { id: p.id, first_name: p.first_name, last_name: p.last_name, name: p.name, team_id: p.team_id, team_name: p.team, position: p.position === "Forward" ? "Striker" : p.position,
      age: p.age, nationality: "Kenyan", status: i % 11 === 5 ? "pending" : i % 29 === 7 ? "suspended" : "registered", goals: p.goals, appearances: 6 + (p.id % 5) }; }).concat(ADM.players);
  }
  function admDisc() {
    if (ADM.disc) return ADM.disc;
    var off = ["Red Card", "Yellow Card Accumulation", "Dissent", "Violent Conduct", "Second Yellow Card", "Abusive Language"];
    ADM.disc = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { var p = players[(i * 13 + 5) % players.length], ban = i % 3 !== 1;
      return { id: 500 + i, player: p.name, team: p.team, offense: off[i % off.length], description: "", sanction: ban ? (1 + i % 3) + " Match Ban" : "KSh " + (2000 + i * 500).toLocaleString(), status: i < 3 ? "active" : i < 5 ? "pending" : "served",
        remainingMatches: ban && i < 3 ? 1 + i % 2 : null, matchDate: new Date(Date.now() - (i * 6 + 2) * 864e5).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }), match: "", issuedBy: "League Disciplinary Committee" }; });
    return ADM.disc;
  }
  function admCalendar(month) {
    var cd = {}; fixtures.concat(ADM.fixtures).forEach(function (f) { if (f.date.slice(0, 7) !== month) return; var d = +f.date.slice(8, 10); (cd[d] = cd[d] || []).push({ type: f.status === "pending" ? "pending" : "scheduled", count: 1 }); });
    return cd;
  }
  function admDashboard(q) {
    var now = new Date(), month = q.get("month") || (now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0"));
    var all = fixtures.concat(ADM.fixtures), up = all.filter(function (f) { return f.status !== "completed" && f.date >= iso(0); }).sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? -1 : 1; });
    var months = {}, order = [];
    all.filter(function (f) { return f.status === "completed" && f.date >= iso(-365); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (f) {
      var k = f.date.slice(0, 7); if (!months[k]) { months[k] = { month: new Date(f.date + "T12:00:00").toLocaleDateString("en-US", { month: "short" }), matches: 0, goals: 0 }; order.push(k); }
      months[k].matches++; months[k].goals += (f.homeScore || 0) + (f.awayScore || 0); });
    var lastRes = all.filter(function (f) { return f.status === "completed"; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var acts = lastRes.slice(0, 3).map(function (f, i) { return { id: i + 1, type: "fixture", title: "Result confirmed", description: f.home_team_name + " " + f.homeScore + "–" + f.awayScore + " " + f.away_team_name, time: (i + 1) * 3 + " hours ago" }; })
      .concat([{ id: 7, type: "registration", title: "Player registration submitted", description: players[17].name + " (" + players[17].team + ")", time: "Yesterday" },
               { id: 8, type: "approval", title: "Team details updated", description: teams[3].name + " updated their home venue", time: "2 days ago" },
               { id: 9, type: "alert", title: "Suspension issued", description: admDisc()[0].player + ": " + admDisc()[0].sanction, time: "3 days ago" }]);
    return { success: true, metrics: { totalTeams: teams.length, upcomingFixtures: up.length, pendingApprovals: 4, activeSuspensions: admDisc().filter(function (d) { return d.status === "active"; }).length, unassignedMatches: 3 },
      activities: acts, calendar: admCalendar(month), nextFixtures: up.slice(0, 3).map(function (f) { return { match: f.home_team_name + " vs " + f.away_team_name, venue: f.venue, date: f.date, time: f.time }; }),
      chartData: order.map(function (k) { return months[k]; }) };
  }
  function admUsers() {
    return [{ id: 1, username: "demo", email: "admin@example.com", full_name: "Demo Admin", role: "admin", role_key: "admin", role_label: "Main Admin", status: "active", team_id: null, team_name: null, created_at: "2026-01-04 09:12:00", allowed_sections: [] },
      { id: 2, username: "fixtures.office", email: "fixtures@example.com", full_name: "Grace Atieno", role: "staff", role_key: "fixtures_officer", role_label: "Fixtures Officer", status: "active", team_id: null, team_name: null, created_at: "2026-02-11 10:00:00", allowed_sections: ["fixtures", "venues", "referees"] },
      { id: 3, username: "media.desk", email: "media@example.com", full_name: "Brian Kiprotich", role: "staff", role_key: "media", role_label: "Media Officer", status: "active", team_id: null, team_name: null, created_at: "2026-03-02 14:20:00", allowed_sections: ["news", "gallery", "sponsors", "community"] }]
      .concat(teams.slice(0, 6).map(function (t, i) { return { id: 10 + i, username: t.slug + ".manager", email: t.slug.replace(/-/g, "") + "@example.com", full_name: t.manager, role: "team_manager", role_key: "team_manager", role_label: "Team Manager", status: i === 4 ? "inactive" : "active", team_id: t.id, team_name: t.name, created_at: "2026-0" + (i + 1) + "-15 08:00:00", allowed_sections: ["team_portal"] }; }));
  }
  function admin(file, q, act, id, init) {
    var m = (init && init.method) || "GET", b = bodyOf(init);
    if (m !== "GET") {
      if (file === "players.php" && (m === "POST" || m === "PUT")) return sqWrite(m, b);
      if (file === "players.php" && m === "POST") { var tt = teams.filter(function (t) { return t.name === b.team; })[0], nm = String(b.name || "").split(" ");
        ADM.players.unshift({ id: ++ADM.nextId, first_name: nm[0], last_name: nm.slice(1).join(" "), name: b.name, team_id: tt ? tt.id : null, team_name: tt ? tt.name : "Unassigned", position: b.position, age: b.age, nationality: b.nationality, status: b.status || "pending", goals: 0, appearances: 0 });
        return { success: true, id: ADM.nextId, message: "Player registered (demo: kept until you reload)" }; }
      if (file === "fixtures.php" && m === "POST") { var hi = teams.findIndex(function (t) { return t.name === b.homeTeam; }), ai = teams.findIndex(function (t) { return t.name === b.awayTeam; });
        if (hi < 0 || ai < 0) return { success: false, message: "Choose both teams", _status: 400 };
        var nf = fx(++ADM.nextId, hi, ai, Math.round((new Date(b.date + "T12:00:00") - Date.now()) / 864e5), b.status || "scheduled", null, null); nf.time = b.time || "15:00"; nf.competition_id = b.competition_id || null; if (b.venue) nf.venue = nf.venue_name = b.venue;
        fixtures.push(nf); return { success: true, id: nf.id }; }
      if (file === "disciplinary.php" && m === "POST") { var dp = players.filter(function (p) { return p.id === +b.player_id; })[0] || {};
        admDisc().unshift({ id: ++ADM.nextId, player: b.player, team: dp.team || "", offense: b.offense, description: b.description, sanction: b.sanctionType === "match_ban" ? b.matchBanMatches + " Match Ban" : b.sanctionType === "fine" ? "KSh " + (+b.sanctionValue).toLocaleString() : "Warning",
          status: b.status, remainingMatches: b.sanctionType === "match_ban" ? b.matchBanMatches : null, matchDate: b.matchDate ? new Date(b.matchDate + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : "", issuedBy: b.issuedBy });
        return { success: true, id: ADM.nextId }; }
      if (/^(auth|site_extras|email_center|player_photos|match_events|portal_admin|team_portal|settings|wcnl_editor|fan_vote_admin|fan_vote|photo_albums|transfers_admin|automations|payments|player_registrations|player_register|secure_link|team_join|team_applications|currency|user_photos|ai_settings|assistant_ai|calendar|security|fixture_generator|season_archive|history)\.php$/.test(file)) return null;
      return { success: true, data: {}, message: "Saved (demo: changes are not stored)" };
    }
    switch (file) {
      case "dashboard.php": return admDashboard(q);
      case "competitions.php": if (act === "list") return { success: true, data: admComps() }; return null;
      case "players.php": if (!q.get("type") && !q.get("team_id")) return { success: true, data: admPlayers() }; return null;
      case "disciplinary.php": return { success: true, data: admDisc() };
      case "notifications.php": return { success: true, total_unread: 9, data: [
        { id: "pending_players", type: "registration", title: "Player registrations", message: "5 players waiting for approval", count: 5, url: "/players?status=pending", icon: "UserCheck", priority: "medium", unread: true },
        { id: "contact", type: "contact", title: "New messages", message: "2 new contact form messages", count: 2, url: "/contact-submissions?status=new", icon: "Mail", priority: "medium", unread: true },
        { id: "active_suspensions", type: "disciplinary", title: "Active Suspensions", message: "2 active suspensions", count: 2, url: "/disciplinary?status=active", icon: "AlertTriangle", priority: "low", unread: true }] };
      case "communications.php":
        if (act === "unread_summary") return { success: true, data: { unread_count: 2 } };
        if (act === "list_conversations") return { success: true, data: [
          { id: 1, type: "channel", title: "League Office", channel_kind: "announcements", last_message: "Fixtures for matchday 14 are now published.", last_message_at: new Date(Date.now() - 36e5).toISOString(), unread_count: 1 },
          { id: 2, type: "channel", title: "Referees Desk", channel_kind: "officials", last_message: "Please confirm availability for Saturday.", last_message_at: new Date(Date.now() - 864e5).toISOString(), unread_count: 1 },
          { id: 3, type: "dm", peer_name: teams[0].manager + " (" + teams[0].name + ")", last_message: "Thanks, we have updated the squad list.", last_message_at: new Date(Date.now() - 2 * 864e5).toISOString(), unread_count: 0 }] };
        if (act === "list_contacts") return { success: true, data: admUsers().slice(1).map(function (u) { return { user_id: u.id, role: u.role, display_name: u.full_name, team_id: u.team_id }; }) };
        if (act === "list_messages") return { success: true, data: [
          { id: 1, sender_user_id: 1, sender_name: "Demo Admin", sender_role: "admin", body: "Fixtures for matchday 14 are now published. Please check kick-off times.", created_at: new Date(Date.now() - 2 * 36e5).toISOString() },
          { id: 2, sender_user_id: 10, sender_name: teams[0].manager, sender_role: "team_manager", body: "Received, thank you. Our home match moves to 16:00?", created_at: new Date(Date.now() - 36e5).toISOString() }] };
        return { success: true, data: [] };
      case "approvals.php": var ty = q.get("type") || "team";
        if (ty === "team") return { success: true, data: [{ id: 1, type: "team", name: "Kakamega Lions FC", submittedBy: "J. Shikuku", date: iso(-2), division: "Division Three", players: 18, documents: ["Registration form", "Kit photos"] }] };
        if (ty === "player") return { success: true, data: admPlayers().filter(function (p) { return p.status === "pending"; }).slice(0, 5).map(function (p, i) { return { id: 20 + i, type: "player", name: p.name, team: p.team_name, position: p.position, age: p.age, date: iso(-i - 1), transferType: "New Registration" }; }) };
        return { success: true, data: [] };
      case "venues.php": return { success: true, data: ["Moi Stadium", "Kisumu Sports Ground", "Bukhungu Stadium", "Kakamega Grounds", "Mumias Complex", "Rapudo Grounds"].map(function (n, i) {
        return { id: i + 1, name: n, address: ["Kisumu", "Kisumu", "Kakamega", "Kakamega", "Mumias", "Rapudo"][i], capacity: [10000, 3500, 5000, 2000, 2500, 1200][i], pitches: 1 + (i % 2), facilities: ["Floodlights", "Changing rooms", "Parking"].slice(0, 1 + i % 3), rating: 4 - (i % 2) * .5, homeTeam: teams[i].name, upcomingMatches: 2 + i % 3 }; }) };
      case "officials.php": return { success: true, data: ["James Otieno", "Mary Wanjiku", "Peter Barasa", "Ruth Chebet", "Daniel Ouma"].map(function (n, i) {
        return { id: i + 1, name: n, email: n.split(" ")[0].toLowerCase() + "@example.com", phone: "+254 7" + (10 + i) + " 000 00" + i, level: ["FIFA", "National", "National", "Regional", "Regional"][i], location: ["Kisumu", "Kakamega", "Bungoma", "Kisumu", "Siaya"][i], experience: (12 - i * 2) + " years", rating: 4.8 - i * .2, matchesThisSeason: 14 - i, availability: i === 3 ? "unavailable" : "available", nextMatch: fixtures[i].home_team_name + " vs " + fixtures[i].away_team_name, nextMatchDate: iso(i + 2), upcomingAssignments: 2, pastMatches: 40 - i * 5 }; }) };
      case "users.php": if (act === "list_templates") return { success: true, data: [{"id": 1, "name": "Administrator", "role_key": "admin", "role_label": "Administrator", "allowed_sections": ["competitions", "teams", "fixtures", "approvals", "venues", "players", "referees", "disciplinary", "users", "news", "sponsors", "gallery", "community", "statistics", "season_statistics", "communications", "contact_submissions", "public_portal", "settings", "team_portal", "payments"], "section_notes": {"settings": "Full access to every page and setting."}, "created_at": "2026-12-15 08:00:00"}, {"id": 2, "name": "Assistant Coach", "role_key": "coach", "role_label": "Assistant Coach", "allowed_sections": ["team_portal"], "section_notes": {"team_portal": "Same as the coach, for their own team. Assign the team on the user."}, "created_at": "2026-12-15 08:00:00"}, {"id": 3, "name": "Assistant Referee", "role_key": "referee", "role_label": "Assistant Referee", "allowed_sections": ["fixtures"], "section_notes": {"fixtures": "Sees appointed matches."}, "created_at": "2026-12-15 08:00:00"}, {"id": 4, "name": "Board Member", "role_key": "staff", "role_label": "Board Member", "allowed_sections": ["statistics", "season_statistics"], "section_notes": {"statistics": "Views league reports and dashboards (no editing pages)."}, "created_at": "2026-12-15 08:00:00"}, {"id": 5, "name": "Club Secretary", "role_key": "team_manager", "role_label": "Club Secretary", "allowed_sections": ["team_portal"], "section_notes": {"team_portal": "Handles club paperwork, fees and transfer requests for their own team. Assign the team on the user."}, "created_at": "2026-12-15 08:00:00"}, {"id": 6, "name": "Coach", "role_key": "coach", "role_label": "Head Coach", "allowed_sections": ["team_portal"], "section_notes": {"team_portal": "Uses the coach portal and their own team page. Assign the team on the user."}, "created_at": "2026-12-15 08:00:00"}, {"id": 7, "name": "Communications Officer", "role_key": "staff", "role_label": "Communications Officer", "allowed_sections": ["communications", "contact_submissions", "news"], "section_notes": {"communications": "Runs the Email Center: templates, bulk mail and automations.", "contact_submissions": "Answers messages sent from the website."}, "created_at": "2026-12-15 08:00:00"}, {"id": 8, "name": "Content Editor", "role_key": "staff", "role_label": "Content Editor", "allowed_sections": ["news", "community", "gallery"], "section_notes": {"news": "Writes and schedules news articles and pages."}, "created_at": "2026-12-15 08:00:00"}, {"id": 9, "name": "Disciplinary Committee", "role_key": "staff", "role_label": "Disciplinary Committee Member", "allowed_sections": ["disciplinary", "players", "fixtures"], "section_notes": {"disciplinary": "Hears cases, issues suspensions and fines.", "fixtures": "Reads match reports and cards."}, "created_at": "2026-12-15 08:00:00"}, {"id": 10, "name": "Fixtures Secretary", "role_key": "staff", "role_label": "Fixtures Secretary", "allowed_sections": ["fixtures", "competitions", "venues", "referees", "approvals"], "section_notes": {"fixtures": "Creates and reschedules fixtures, enters results, goals, assists and cards.", "venues": "Books grounds for each match day."}, "created_at": "2026-12-15 08:00:00"}, {"id": 11, "name": "League Secretary", "role_key": "staff", "role_label": "League Secretary", "allowed_sections": ["competitions", "teams", "fixtures", "approvals", "venues", "players", "referees", "disciplinary", "communications", "contact_submissions", "news", "statistics"], "section_notes": {"competitions": "Runs the season: competitions, teams, fixtures and approvals.", "communications": "Sends official league notices."}, "created_at": "2026-12-15 08:00:00"}, {"id": 12, "name": "Match Commissioner", "role_key": "official", "role_label": "Match Commissioner", "allowed_sections": ["fixtures", "disciplinary", "referees"], "section_notes": {"fixtures": "Files commissioner reports on matches.", "disciplinary": "Reports incidents for the committee."}, "created_at": "2026-12-15 08:00:00"}, {"id": 13, "name": "Match Referee", "role_key": "referee", "role_label": "Referee", "allowed_sections": ["fixtures"], "section_notes": {"fixtures": "Sees appointed matches and files match reports."}, "created_at": "2026-12-15 08:00:00"}, {"id": 14, "name": "Media Officer", "role_key": "staff", "role_label": "Media Officer", "allowed_sections": ["news", "gallery", "community", "sponsors", "public_portal"], "section_notes": {"news": "Writes match reports and news in News Studio.", "gallery": "Uploads photos and videos."}, "created_at": "2026-12-15 08:00:00"}, {"id": 15, "name": "Referees' Coordinator", "role_key": "official", "role_label": "Referees' Coordinator", "allowed_sections": ["referees", "fixtures", "venues"], "section_notes": {"referees": "Appoints referees and assistants to matches.", "fixtures": "Sees the fixture list to plan appointments."}, "created_at": "2026-12-15 08:00:00"}, {"id": 16, "name": "Registration Officer", "role_key": "staff", "role_label": "Registration Officer", "allowed_sections": ["players", "teams", "approvals", "payments"], "section_notes": {"players": "Approves player registrations, photos, albums and transfers.", "payments": "Checks registration fees before approving."}, "created_at": "2026-12-15 08:00:00"}, {"id": 17, "name": "Sponsorship Manager", "role_key": "staff", "role_label": "Sponsorship Manager", "allowed_sections": ["sponsors", "public_portal"], "section_notes": {"sponsors": "Adds sponsor logos, links and spotlights."}, "created_at": "2026-12-15 08:00:00"}, {"id": 18, "name": "Statistician", "role_key": "staff", "role_label": "Statistician", "allowed_sections": ["statistics", "season_statistics", "fixtures"], "section_notes": {"statistics": "Checks tables, top scorers and reports.", "fixtures": "Corrects goals, assists and cards."}, "created_at": "2026-12-15 08:00:00"}, {"id": 19, "name": "System Administrator", "role_key": "staff", "role_label": "System Administrator", "allowed_sections": ["settings", "users"], "section_notes": {"settings": "Security, automations, AI, page visibility and site settings.", "users": "Creates staff accounts and roles."}, "created_at": "2026-12-15 08:00:00"}, {"id": 20, "name": "Team Manager", "role_key": "team_manager", "role_label": "Team Manager", "allowed_sections": ["team_portal"], "section_notes": {"team_portal": "Edits their own team's portal, squad photos, staff and MVPs. Assign the team on the user."}, "created_at": "2026-12-15 08:00:00"}, {"id": 21, "name": "Transfers Officer", "role_key": "staff", "role_label": "Transfers Officer", "allowed_sections": ["players", "teams"], "section_notes": {"players": "Runs the Transfers Desk: transfers, loans and the transfer window."}, "created_at": "2026-12-15 08:00:00"}, {"id": 22, "name": "Treasurer", "role_key": "staff", "role_label": "Treasurer", "allowed_sections": ["payments", "statistics"], "section_notes": {"payments": "Records fees and fines, sends payment links, checks receipts.", "statistics": "Uses reports for the finance summary."}, "created_at": "2026-12-15 08:00:00"}, {"id": 23, "name": "Venue Manager", "role_key": "staff", "role_label": "Venue Manager", "allowed_sections": ["venues", "fixtures"], "section_notes": {"venues": "Keeps grounds, pitches and kick-off slots up to date."}, "created_at": "2026-12-15 08:00:00"}, {"id": 24, "name": "Website Manager", "role_key": "staff", "role_label": "Website Manager", "allowed_sections": ["public_portal", "news", "gallery", "sponsors", "community"], "section_notes": {"public_portal": "Controls the public website look, menus and pages."}, "created_at": "2026-12-15 08:00:00"}, {"id": 25, "name": "Welfare & Community Officer", "role_key": "staff", "role_label": "Welfare & Community Officer", "allowed_sections": ["community", "contact_submissions", "communications"], "section_notes": {"community": "Shares community stories and events.", "contact_submissions": "Follows up welfare and safeguarding messages."}, "created_at": "2026-12-15 08:00:00"}] };
        var us = admUsers(); if (q.get("role")) us = us.filter(function (u) { return u.role === q.get("role"); }); return { success: true, data: us };
      case "sponsors.php": return { success: true, data: [["Lakeside Bank", "Official banking partner"], ["Western Water", "Hydration partner"], ["Rapudo Motors", "Matchday sponsor"]].map(function (s, i) { return { id: i + 1, name: s[0], description: s[1], website_url: "https://example.com", logo_url: DEMO_LOGO, display_order: i, is_active: 1, created_at: "2026-01-10" }; }) };
      case "public_portal.php":
        if (act === "get_settings") return { success: true, data: { id: 1, league_name: "Western Conference", league_tagline: "Where champions rise", league_mission: "Growing football across the west.", season: "2026", logo_url: DEMO_LOGO, favicon_url: "", primary_color: "#0a1f44", secondary_color: "#c9a227", colors: {}, social_links: {}, contact_info: {}, page_customizations: {} } };
        if (act === "list_news") return { success: true, data: news.map(function (n, i) { return { id: n.id || i + 1, title: n.title, excerpt: n.excerpt || n.summary || "", content: n.content || n.excerpt || "", image_url: n.image || n.image_url || "", category: n.category || "League", status: "published", author: "Media Office", created_at: n.date || n.created_at || iso(-i * 3), published_at: n.date || iso(-i * 3) }; }) };
        if (act === "list_pages") return { success: true, data: [] };
        return null;
      case "public_portal_media.php": return { success: true, data: [] };
      case "community.php": return { success: true, data: {
        programs: [{ id: 1, title: "Youth Academy", description: "Weekend coaching for under-12s and under-15s at every club.", icon: "Users", color: "bg-blue-500/10 text-blue-600", participants_count: "640", programs_count: "12", is_visible: 1, display_order: 0 },
                   { id: 2, title: "Women's Football", description: "Growing the women's game with a new regional league.", icon: "Heart", color: "bg-pink-500/10 text-pink-600", participants_count: "180", programs_count: "6", is_visible: 1, display_order: 1 }],
        achievements: [{ id: 1, label: "Clubs", value: String(teams.length), icon: "Trophy", is_visible: 1 }, { id: 2, label: "Registered players", value: String(players.length), icon: "Users", is_visible: 1 }],
        highlights: [{ id: 1, title: "Clean-up day at Moi Stadium", description: "Fans and players joined to refresh the home of football in Kisumu.", type: "fan-moment", image_url: "", is_visible: 1 }] } };
      case "contact_submissions.php": var cs = [{ id: 1, name: "Mercy A.", email: "mercy@example.com", subject: "Season tickets", message: "Do you sell season passes for the Premier Division?", status: "new", created_at: new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 19).replace("T", " ") },
          { id: 2, name: "Coach Ken", email: "ken@example.com", subject: "Joining the league", message: "How can our community team join Division Three next season?", status: "new", created_at: new Date(Date.now() - 30 * 36e5).toISOString().slice(0, 19).replace("T", " ") },
          { id: 3, name: "Lilian", email: "lilian@example.com", subject: "Photo request", message: "Can we use match photos in our school magazine?", status: "replied", created_at: new Date(Date.now() - 80 * 36e5).toISOString().slice(0, 19).replace("T", " ") }];
        if (act === "count") return { success: true, new: 2, data: { new: 2 } };
        var stq = q.get("status"); return { success: true, data: stq && stq !== "all" ? cs.filter(function (c) { return c.status === stq; }) : cs, total: cs.length, status_counts: { new: 2, read: 0, replied: 1 } };
      case "season_statistics.php":
        var dn = fixtures.filter(function (f) { return f.status === "completed"; }), tg2 = 0; dn.forEach(function (f) { tg2 += f.homeScore + f.awayScore; });
        return { success: true, data: { id: 1, season_name: q.get("season") || "Current Season", competition_id: null, total_goals: tg2, matches_played: dn.length, average_attendance: 1240, top_scorer_id: null, clean_sheets: 0, is_auto_calculated: true } };
      case "settings.php":
        if (act === "system_info") return { success: true, data: { database: { users: 9, teams: teams.length, players: players.length, fixtures: fixtures.length, venues: 6, officials: 5, competitions: 7 }, php_version: "8.2 (demo)", mysql_version: "10.6 (demo)", server: { software: "Demo", timezone: "Africa/Nairobi", date: new Date().toISOString().slice(0, 19).replace("T", " ") } } };
        return { success: true, data: [
          { id: 1, key: "league_name", value: "Western Conference", type: "string", category: "general", description: "League name" },
          { id: 2, key: "points_win", value: 3, type: "number", category: "competition", description: "Points for a win" },
          { id: 3, key: "points_draw", value: 1, type: "number", category: "competition", description: "Points for a draw" },
          { id: 4, key: "yellow_card_suspension", value: 5, type: "number", category: "disciplinary", description: "Yellow cards before a one-match ban" },
          { id: 5, key: "allow_registrations", value: true, type: "boolean", category: "registration", description: "Allow new player registrations" },
          { id: 6, key: "email_notifications", value: true, type: "boolean", category: "notifications", description: "Send email notifications" }] };
    }
    return null;
  }

  /* ---- Update 81: one squad list for every portal. Admin adds/edits and website sign-ups are kept in this browser
     (localStorage), so the admin, main, team and coach demos all show the same players. ---- */
  var SQ_KEY = "wcnl:demoSquad", SQ_LBL = { registered: "Registered", pending: "Awaiting approval", suspended: "Suspended", injured: "Injured", inactive: "Inactive" };
  function sqStore() { try { var v = JSON.parse(localStorage.getItem(SQ_KEY) || "null"); if (v && v.added) return v; } catch (e) {} return { added: [], edits: {}, next: 9500 }; }
  function sqSave(st) { try { localStorage.setItem(SQ_KEY, JSON.stringify(st)); } catch (e) {} }
  function sqAll() {
    var st = sqStore(), out = [];
    players.forEach(function (p, i) {
      out.push({ id: p.id, first_name: p.first_name, last_name: p.last_name, name: p.name, team_id: p.team_id, position: p.position === "Forward" ? "Striker" : p.position, number: p.number != null ? p.number : null,
        age: p.age, goals: p.goals || 0, assists: p.assists || 0, appearances: 6 + (p.id % 5), photo_url: p.photo || "", status: i % 11 === 5 ? "pending" : i % 29 === 7 ? "suspended" : "registered",
        source: "league", joined_at: i % 11 === 5 ? new Date(Date.now() - (2 + i % 9) * 864e5).toISOString() : null, nationality: "Kenyan" });
    });
    st.added.forEach(function (a) { var c = {}; for (var k in a) c[k] = a[k]; out.push(c); });
    try { rgStore().rows.forEach(function (r) { if (r.status === "rejected") return;
      out.push({ id: r.player_id, first_name: r.first_name, last_name: r.last_name, name: r.name, team_id: r.team_id, position: r.position === "Forward" ? "Striker" : r.position, number: r.number || null,
        age: rgAge(r.dob), goals: 0, assists: 0, appearances: 0, photo_url: r.photo || "", status: r.status === "approved" ? "registered" : "pending", source: "website", joined_at: r.created_at, email: r.email,
        date_of_birth: r.dob, phone_number: r.phone || "", registration: { ref: r.ref, state: r.status, email: r.email, email_confirmed: !!r.email_verified, submitted_at: r.created_at, fee: r.payment ? r.payment.status : "none" } }); }); } catch (e) {}
    out.forEach(function (p) {
      var e = st.edits[p.id]; if (e) for (var k in e) p[k] = e[k];
      var t = teams.filter(function (x) { return x.id === p.team_id; })[0];
      p.team_name = t ? t.name : "Unassigned"; p.status_label = SQ_LBL[p.status] || p.status; p.public = ["registered", "suspended", "injured"].indexOf(p.status) >= 0;
      p.jersey_number = p.number; p.yellow_cards = p.yellow_cards || 0; p.red_cards = p.red_cards || 0; if (!p.registration) p.registration = null; if (!p.source) p.source = "league";
    });
    return out;
  }
  function sqTeam(tid, scope) { return sqAll().filter(function (p) { return p.team_id === tid && (scope === "staff" ? true : p.public); })
    .sort(function (a, b) { var L = function (x) { x = String(x || "").toLowerCase(); return x.indexOf("goal") >= 0 ? 0 : x.indexOf("def") >= 0 ? 1 : x.indexOf("mid") >= 0 ? 2 : 3; }; return L(a.position) - L(b.position) || (a.number || 99) - (b.number || 99) || String(a.last_name).localeCompare(b.last_name); }); }
  function sqPublicRow(p) { var src = players.filter(function (x) { return x.id === p.id; })[0], c = {}; if (src) for (var k in src) c[k] = src[k];
    c.id = p.id; c.first_name = p.first_name; c.last_name = p.last_name; c.name = p.name; c.team_id = p.team_id; c.team = c.team_name = c.teamName = p.team_name; c.position = p.position;
    c.number = c.jersey_number = p.number; c.age = p.age; c.goals = p.goals; c.assists = p.assists; c.appearances = p.appearances; c.photo = c.photo || p.photo_url; c.photo_url = p.photo_url; c.status = p.status; c.status_label = p.status_label; return c; }
  function sqWrite(m, b) {
    var st = sqStore(), d = {};
    if (b.first_name != null || b.name != null) { var nm = b.first_name != null ? [b.first_name, b.last_name || ""] : String(b.name).trim().split(" "); d.first_name = nm[0]; d.last_name = nm.slice(1).join(" "); d.name = (d.first_name + " " + d.last_name).trim(); }
    if ("team_id" in b) d.team_id = b.team_id ? +b.team_id : null;
    else if ("team" in b) { var tt = teams.filter(function (t) { return t.name === b.team; })[0]; d.team_id = tt ? tt.id : null; }
    ["position", "status", "age", "nationality"].forEach(function (k) { if (k in b) d[k] = b[k]; });
    if ("number" in b || "jersey_number" in b) { var nv = "number" in b ? b.number : b.jersey_number; d.number = nv === "" || nv == null ? null : +nv; }
    if (m === "POST") { d.id = ++st.next; d.status = d.status || "pending"; d.goals = 0; d.assists = 0; d.appearances = 0; d.source = "league"; d.joined_at = new Date().toISOString(); if (d.number === undefined) d.number = null; st.added.push(d); }
    else { var id = +b.id, a = st.added.filter(function (x) { return x.id === id; })[0]; if (a) { for (var k in d) a[k] = d[k]; } else { st.edits[id] = st.edits[id] || {}; for (var k2 in d) st.edits[id][k2] = d[k2]; } d.id = id; }
    sqSave(st);
    var row = sqAll().filter(function (x) { return x.id === d.id; })[0];
    return { success: true, id: d.id, data: row, message: "Saved (demo: kept in this browser)" };
  }
  /* coach portal demo (Rapudo Saints) */
  function coachFx(tid) {
    return fixtures.filter(function (f) { return f.home_team_id === tid || f.away_team_id === tid; }).map(function (f) { var home = f.home_team_id === tid;
      return { id: f.id, home_team_id: f.home_team_id, away_team_id: f.away_team_id, home_team_name: f.home_team_name, away_team_name: f.away_team_name, match_date: f.date, match_time: (f.time || "15:00") + ":00",
        venue_id: null, venue_name: f.venue_name || f.venue, competition_id: f.competition_id || null, competition_name: f.competition_name || f.division, status: f.status, home_score: f.homeScore, away_score: f.awayScore, is_home: home,
        opponent_name: home ? f.away_team_name : f.home_team_name }; }).sort(function (a, b) { return a.match_date < b.match_date ? -1 : 1; });
  }
  function coachApi(file, q, act, init) {
    var me = { id: 50, username: "coach", email: "coach@example.com", full_name: "Coach Otieno", role: "coach", role_label: "Coach", allowed_sections: [], team_id: teams[0].id, team_name: teams[0].name, home_venue_id: null };
    var tid = me.team_id, m = (init && init.method) || "GET";
    switch (file) {
      case "auth.php": return act === "login" ? { success: true, message: "Login successful", token: "ZGVtbw==", user: me } : { success: true, user: me, data: me, valid: true };
      case "coach_access.php": return { success: true, data: { full_name: me.full_name, role_label: "Coach", team_id: tid, team_name: me.team_name, pages: ["dashboard", "match-prep", "fixtures", "squad", "tactics", "analytics", "ai-assistant", "training", "communications", "media"], admin_links: [], admin_base: location.origin + "/wcnl-portals-demo/admin", ai: { on: false, mode: "off", message: "AI is switched off in this demo." } } };
      case "squad.php":
        var all = sqTeam(tid, "staff"), n = { total: all.length, registered: 0, pending: 0, suspended: 0, injured: 0, inactive: 0, public: 0 };
        all.forEach(function (p) { if (n[p.status] != null) n[p.status]++; if (p.public) n.public++; });
        if (act === "get") return { success: true, data: all.filter(function (p) { return p.id === +q.get("id"); })[0] };
        return { success: true, data: all, meta: { counts: n, team: { id: tid, name: me.team_name }, updated: new Date().toISOString() } };
      case "fixtures.php":
        var fl = coachFx(tid), today = new Date().toISOString().slice(0, 10), ty = q.get("type") || "all";
        if (ty === "upcoming") fl = fl.filter(function (f) { return f.match_date >= today && f.status !== "completed"; });
        if (ty === "past") fl = fl.filter(function (f) { return f.match_date < today || f.status === "completed"; }).reverse();
        if (act === "get") return { success: true, data: coachFx(tid).filter(function (f) { return f.id === +q.get("id"); })[0] };
        return { success: true, data: fl };
      case "dashboard.php":
        var sq = sqTeam(tid, "staff"), cnt = function (s) { return sq.filter(function (p) { return p.status === s; }).length; }, inSq = cnt("registered") + cnt("suspended") + cnt("injured");
        var cf = coachFx(tid), done = cf.filter(function (f) { return f.status === "completed" && f.home_score != null; }), gfor = 0, gag = 0;
        done.forEach(function (f) { gfor += +(f.is_home ? f.home_score : f.away_score); gag += +(f.is_home ? f.away_score : f.home_score); });
        var td = new Date().toISOString().slice(0, 10), up = cf.filter(function (f) { return f.match_date >= td && f.status !== "completed"; }), nx = up[0];
        var nm = null; if (nx) { var dt = new Date(nx.match_date + "T" + nx.match_time), df = Math.max(0, dt - Date.now());
          nm = { id: nx.id, opponent: nx.opponent_name, is_home: nx.is_home, venue: nx.venue_name, competition: nx.competition_name, date: nx.match_date, time: String(nx.match_time).slice(0, 5),
            days_until: Math.floor(df / 864e5), hours_until: Math.floor(df / 36e5) % 24, minutes_until: Math.floor(df / 6e4) % 60 }; }
        return { success: true, data: { team: { id: tid, name: me.team_name, manager_name: teams[0].manager || "", logo_url: teams[0].logo || null }, next_match: nm,
          metrics: { total_players: inSq, registered_players: inSq, available_players: cnt("registered"), injured_players: cnt("injured"), suspended_players: cnt("suspended"), pending_players: cnt("pending"), inactive_players: cnt("inactive"),
            availability_percentage: inSq ? Math.round(cnt("registered") * 100 / inSq) : 0, upcoming_fixtures: up.length, goals_for: gfor, goals_against: gag },
          recent_fixtures: done.slice(-5).reverse().map(function (f) { var a = +(f.is_home ? f.home_score : f.away_score), b2 = +(f.is_home ? f.away_score : f.home_score);
            return { id: f.id, opponent: f.opponent_name, score: a + " - " + b2, result: a > b2 ? "W" : a === b2 ? "D" : "L", competition: f.competition_name, date: new Date(f.match_date + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" }) }; }) } };
      case "training.php": case "tactics.php": case "media.php": return m === "GET" ? { success: true, data: [] } : { success: false, message: "Demo: changes are not saved", _status: 400 };
      case "account_security.php": return { success: true, data: { email: me.email, email_verified: true, totp: false, policy: { totp: "off" } } };
    }
    return null;
  }
  function route(url, init) {
    var u = new URL(url, location.href), file = u.pathname.split("/").pop(), q = u.searchParams, act = q.get("action") || "list";
    var slug = q.get("slug"), id = +(q.get("id") || 0);
    if (/\/coach(\/|$)/.test(location.pathname)) { var cm = coachApi(file, q, act, init); if (cm) return cm; }
    if (/\/admin(\/|$)/.test(location.pathname)) { var am = admin(file, q, act, id, init); if (am) return am; }
    switch (file) {
      case "auth.php":
        var user = { id: 1, username: "demo", email: "demo@example.com", full_name: "Demo Admin", role: "admin", access_role_key: "admin", allowed_sections: [], team_id: null, team_name: null };
        if (act === "forgot-password") return { success: true, message: "If that account exists and has an email address, a reset code is on its way." };
        if (act === "reset-password") { var rb = {}; try { rb = JSON.parse(init.body); } catch (e) {} return /^\d{6}$/.test(rb.code || "") ? { success: true, message: "Password updated. You can sign in now. (Demo: nothing was changed.)" } : { success: false, message: "That code is wrong or has expired. (Demo: any 6 digits work.)" }; }
        if (act === "login") { var lb = bodyOf(init); if (/manager/i.test(lb.username || "")) user = { id: 7, username: lb.username, email: "manager@example.com", full_name: "Riverside Team Manager", role: "team_manager", access_role_key: "team_manager", role_label: "Team Manager", allowed_sections: ["team_portal"], team_id: 2, team_name: teams[1].name }; }
        else { var du = demoUser(); if (du && du.role === "team_manager") user = du; }
        return act === "login" ? { success: true, user: user, token: "ZGVtbw==" } : { success: true, data: user, user: user, valid: true };
      case "teams.php":
        var one = slug ? teams.filter(function (t) { return t.slug === slug; })[0] : id ? teams.filter(function (t) { return t.id === id; })[0] : null;
        if (slug || id) { one = one || teams[0]; var c1 = {}; for (var k1 in one) c1[k1] = one[k1];
          c1.players = sqTeam(one.id, "public").map(sqPublicRow);
          c1.recentFixtures = fixtures.filter(function (f) { return f.home_team_id === one.id || f.away_team_id === one.id; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; })
            .filter(function (f) { return f.status === "completed"; }).slice(0, 5).map(function (f) { return { id: f.id, home_team_id: f.home_team_id, away_team_id: f.away_team_id, home_team_name: f.home_team_name, away_team_name: f.away_team_name,
              fixture_date: f.date + "T" + f.time + ":00", fixture_time: f.time + ":00", home_score: f.homeScore, away_score: f.awayScore, status: f.status, venue: f.venue, division: f.division }; });
          return { success: true, data: c1 }; }
        return { success: true, data: teams };
      case "fixtures.php":
        if (id) return { success: true, data: fixtures.filter(function (f) { return f.id === id; })[0] };
        var type = q.get("type") || "all", list = byTeam(fixtures, q);
        if (type === "upcoming") list = list.filter(function (f) { return f.status !== "completed"; });
        if (type === "results") list = list.filter(function (f) { return f.status === "completed"; }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
        if (type === "upcoming") list = list.slice().sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? -1 : 1; });
        var lim = +(q.get("limit") || 0);
        list = lim ? list.slice(0, lim) : list;
        if (/\/admin(\/|$)/.test(location.pathname)) list = list.map(function (f) { var c = {}; for (var k in f) c[k] = f[k]; c.homeTeam = f.homeTeam.name; c.awayTeam = f.awayTeam.name; return c; });
        return { success: true, data: list };
      case "standings.php": case "league_standings.php": case "league_table.php":
        return { success: true, data: standings, type: "league" };
      case "players.php":
        if (q.get("type") === "top_assists") return { success: true, data: players.slice().sort(function (a, b) { return b.assists - a.assists; }).slice(0, +(q.get("limit") || 10)).map(function (p) { return { id: p.id, name: p.name, teamName: p.team, teamLogo: "", position: p.position, goals: p.goals, assists: p.assists, appearances: 8 }; }) };
        if (q.get("type") === "top_scorers") return { success: true, data: players.slice().sort(function (a, b) { return b.goals - a.goals; }).slice(0, +(q.get("limit") || 10)).map(function (p) { return { id: p.id, name: p.name, teamName: p.team, teamLogo: "", position: p.position, goals: p.goals, assists: p.assists, appearances: 8 }; }) };
        return { success: true, data: q.get("team_id") ? sqTeam(+q.get("team_id"), "public").map(sqPublicRow) : players };
      case "news.php": return publicNews(q);
      case "transfers.php": return transfersPublic(q);
      case "pages.php": return publicPages(q);
      case "wcnl_editor.php": return editorApi(act, init, q);
      case "fan_vote.php": return fanVote(q.get("action") || "current", init, q);
      case "about_data.php":
        var dn = fixtures.filter(function (f) { return f.status === "completed" && f.homeScore != null; }), gl = 0; dn.forEach(function (f) { gl += f.homeScore + f.awayScore; });
        return { success: true, data: { clubs: teams.length, players: players.length, matches: dn.length, goals: gl,
          divisions: DIVS.map(function (d) { return { name: d.name, teams: teams.filter(function (t) { return t.division === d.name; }).map(function (t) { return { id: t.id, name: t.name, logo: t.logo || "" }; }) }; }) } };
      case "fan_vote_admin.php": return fanVoteAdmin(q.get("action") || "overview", init, q);
      case "competitions.php": return { success: true, data: DIVS.map(function (d) { return { id: 10 + d.id, name: d.name + " 2026", type: "league", status: "active", season: "2026", teams_count: d.size, division: d.name, level: d.level }; })
        .concat([{ id: 2, name: CUP, type: "cup", status: "active", season: "2026", teams_count: 6 }], RR.map(function (c) { return { id: c.id, name: c.name, type: c.type, status: c.id === 3 ? "active" : "completed", season: c.id === 3 ? "2026" : "2025", teams_count: c.id === 3 ? 16 : 8 }; })) };
      case "road_to_final.php":
        var rcfg = { enabled: true, title: "Road to the Final", show_odds: true, competitions: {} };
        try { var rsv = JSON.parse(localStorage.getItem("wcnl:demoExtras") || "null"); if (rsv && rsv.road) rcfg = rsv.road; } catch (e) {}
        var rcs = [{ id: 2, name: CUP, type: "Cup", status: "active" }].concat(RR).map(function (c) {
          var fl = fixtures.filter(function (f) { return f.competition_id === c.id; }), tm = {};
          fl.forEach(function (f) { [f.home_team_id, f.away_team_id].forEach(function (tid) { var t = teams[tid - 1]; tm[tid] = { id: t.id, name: t.name, logo: t.logo, slug: t.slug }; }); });
          return { id: c.id, name: c.name, type: c.type, status: c.status || (c.id === 3 ? "active" : "completed"), teams: Object.keys(tm).map(function (k) { return tm[k]; }),
            fixtures: fl.map(function (f) { return { id: f.id, h: f.home_team_id, a: f.away_team_id, date: f.date, time: f.time, status: f.status, hs: f.homeScore, as: f.awayScore, venue: f.venue }; }) };
        });
        return { success: true, data: { config: rcfg, competitions: rcs } };
      case "divisions.php": return { success: true, data: DIVS.map(function (d) { return { id: d.id, name: d.name, level: d.level, teams_count: d.size }; }) };
      case "stats.php":
        var done_ = fixtures.filter(function (f) { return f.status === "completed" && f.homeScore != null; }), tg = 0, cs_ = 0;
        done_.forEach(function (f) { tg += f.homeScore + f.awayScore; if (f.homeScore === 0) cs_++; if (f.awayScore === 0) cs_++; });
        var tsP = players.slice().sort(function (a, b) { return b.goals - a.goals || (a.name < b.name ? -1 : 1); })[0];
        return { success: true, data: { totalGoals: tg, matchesPlayed: done_.length, averageAttendance: "1,240", cleanSheets: cs_, yellowCards: 214, redCards: 9,
          topScorer: { id: tsP.id, name: tsP.name, team: tsP.team, goals: tsP.goals, photo: tsP.photo },
          topScorers: players.slice(0, 5).map(function (p) { return { id: p.id, name: p.name, teamName: p.team, goals: p.goals, value: p.goals }; }), topAssists: [], players: players } };
      case "player_profile.php":
        if (q.get("action") === "list") return { success: true, data: players.map(function (p) { return { id: p.id, name: p.name, position: p.position, teamId: p.team_id, teamName: p.team, photo: p.photo || "" }; }) };
        var pl = players.filter(function (p) { return p.id === id; })[0];
        if (!pl) return { success: false, message: "Player not found" };
        var tm = teams[pl.team_id - 1];
        var tf = [], rg = [], compName = function (f) { var c = f.competition_id; if (c > 10) { var dv = DIVS.filter(function (d) { return d.id === c - 10; })[0]; return dv ? dv.name + " 2026" : null; } return c === 3 ? "Western Champions Cup 2026" : c === 4 ? "Super Eight 2025" : (f.competition_name || null); };
        fixtures.filter(function (f) { return f.status === "completed" && f.homeScore != null && (f.home_team_id === tm.id || f.away_team_id === tm.id); })
          .sort(function (x, y) { return x.date < y.date ? 1 : x.date > y.date ? -1 : y.id - x.id; }).slice(0, 60).forEach(function (f) {
            var ev = mockEvents(f), home = f.home_team_id === tm.id, us = home ? f.homeScore : f.awayScore, them = home ? f.awayScore : f.homeScore;
            var mine = { goals: ev.goals.filter(function (g) { return g.playerId === pl.id; }).map(function (g) { return g.minute; }),
              assists: ev.goals.filter(function (g) { return g.assistId === pl.id; }).map(function (g) { return g.minute; }),
              cards: ev.cards.filter(function (c) { return c.playerId === pl.id; }).map(function (c) { return { type: c.card, minute: c.minute }; }) };
            tf.push({ id: f.id, date: f.date, time: f.time, venue: f.venue, competition: compName(f), homeTeam: f.homeTeam.name, awayTeam: f.awayTeam.name, homeLogo: f.homeTeam.logo || "", awayLogo: f.awayTeam.logo || "",
              homeScore: f.homeScore, awayScore: f.awayScore, isHome: home, result: us > them ? "W" : us < them ? "L" : "D", player: mine });
            mine.goals.forEach(function (m) { rg.push({ fixtureId: f.id, minute: m, date: f.date, homeTeam: f.homeTeam.name, awayTeam: f.awayTeam.name, homeLogo: f.homeTeam.logo || "", awayLogo: f.awayTeam.logo || "", homeScore: f.homeScore, awayScore: f.awayScore }); });
          });
        return { success: true, data: { id: pl.id, name: pl.name, firstName: pl.first_name, lastName: pl.last_name, position: pl.position, number: pl.number, age: pl.age, nationality: "Kenya",
          photo: pl.photo || null, teamId: tm.id, teamName: tm.name, teamLogo: tm.logo, division: tm.division, bio: null,
          stats: { appearances: 8, goals: pl.goals, assists: pl.assists, yellowCards: 1, redCards: 0, cleanSheets: pl.position === "Goalkeeper" ? 3 : 0 },
          recentGoals: rg, teamForm: tf } };
      case "team_season_stats.php": return teamSeason(+(q.get("team_id") || 0));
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
        var ev = mockEvents(mf), goals = ev.goals, cards = ev.cards;
        if (false) {
          [["home", mf.home_team_id, mf.homeScore], ["away", mf.away_team_id, mf.awayScore]].forEach(function (x, si) {
            var sq = squad(x[1]).filter(function (p) { return p.position !== "Goalkeeper"; });
            for (var g = 0; g < x[2]; g++) { var p = sq[(g + mf.id) % sq.length]; goals.push({ playerId: p.id, player: p.name, side: x[0], minute: 9 + ((g * 23 + mf.id * 7 + si * 11) % 80), type: g === 1 && si === 0 ? "penalty" : "regular" }); }
            var cp = sq[(mf.id + si) % sq.length]; cards.push({ playerId: cp.id, player: cp.name, side: x[0], card: "yellow", minute: 30 + ((mf.id * 13 + si * 17) % 55) });
          });
          if (mf.id % 7 === 3) { var rsq = squad(mf.away_team_id), rp = rsq[(mf.id >> 1) % rsq.length]; cards.push({ playerId: rp.id, player: rp.name, side: "away", card: "red", minute: 78 }); }
          goals.sort(function (a, b) { return a.minute - b.minute; }); cards.sort(function (a, b) { return a.minute - b.minute; });
        }
        var pair = [mf.home_team_id, mf.away_team_id];
        return { success: true, data: { id: mf.id, status: mf.status, homeTeam: mf.homeTeam.name, awayTeam: mf.awayTeam.name, homeScore: mf.homeScore, awayScore: mf.awayScore,
          goals: goals, cards: cards, report: mf.status === "completed" ? { attendance: 800 + mf.id * 13, pitch: "Good" } : null,
          homeStats: tstats(mf.home_team_id), awayStats: tstats(mf.away_team_id),
          headToHead: fixtures.filter(function (f) { return f.id !== mf.id && f.status === "completed" && pair.indexOf(f.home_team_id) >= 0 && pair.indexOf(f.away_team_id) >= 0; })
            .map(function (f) { return { date: f.date, homeTeam: f.homeTeam.name, awayTeam: f.awayTeam.name, homeScore: f.homeScore, awayScore: f.awayScore }; }) } };
      case "team_portal.php": return teamPortalPublic(q);
      case "team_logos.php": return { success: true, data: teams.map(function (t) { return { id: t.id, name: t.name, slug: t.slug, logo: t.logo || "" }; }) };
      case "season_leaders.php": return seasonLeaders();
      case "player_photos.php": return playerPhotos(q.get("action") || "list", init, q);
      case "photo_albums.php": return photoAlbums(q.get("action") || "list", init, q);
      case "automations.php": return automationsApi(q.get("action") || "overview", init);
      case "automations_tick.php": return { success: true, ran: false };
      case "cards.php": return cardsSummary();
      case "payments.php": return /^(gateways|links)$/.test(q.get("action") || "") ? gatewaysApi(init, q.get("action")) : paymentsApi(q.get("action") || "list", init, q);
      case "secure_link.php": return secureLinkApi(init);
      case "team_join.php": return teamJoinApi(init, q);
      case "team_applications.php": return teamAppsApi(init, q);
      case "player_register.php": return regPublic(q.get("action") || (init && init.method === "POST" ? "submit" : "status"), init, q);
      case "currency.php": return currencyApi(q.get("action") || "", init);
      case "user_photos.php": return userPhotos(q.get("action") || "list", init);
      case "calendar.php": return calendarApi(q, init);
      case "ai_settings.php": return aiSettingsApi(q.get("action") || "get", init);
      case "assistant_ai.php": return { success: false, off: true, on: false, message: "AI answers are switched off in the demo" };
      case "player_registrations.php": return regAdmin(q.get("action") || "list", init, q);
      case "transfers_admin.php": return transfersAdmin(q.get("action") || "list", init, q);
      case "match_events.php": return matchEvents(act === "list" ? "fixtures" : act, init, q);
      case "portal_admin.php": return portalAdmin(q.get("action") || "teams", init, q);
      case "email_center.php": return emailCenter(act === "list" ? "overview" : act, init);
      case "security.php": return securityApi(act, init);
      case "fixture_generator.php": return fixtureGenApi(act === "list" ? "meta" : act, init, q);
      case "season_archive.php": return seasonArchiveApi(act, init, q);
      case "history.php": return historyApi(q);
      case "settings.php":
        var sv = null; try { sv = JSON.parse(localStorage.getItem("wcnl:demoExtras") || "null"); } catch (e) {}
        return { success: true, data: { league_name: (sv && sv.branding && sv.branding.site_name) || "Western Conference", league_tagline: "Where champions rise", season: "2026", logo_url: DEMO_LOGO, primary_color: "#4169E1", secondary_color: "#FFDF00", colors: [], social_links: [], contact_info: [] } };
      case "site_extras.php":
        var saved = null; try { saved = JSON.parse(localStorage.getItem("wcnl:demoExtras") || "null"); } catch (e) {}
        var ex = saved || { branding: { site_name: "Western Conference", short_name: "WCNL" }, assistant: { enabled: true, name: "Conference Assistant",
          greeting: "Hi! Ask me about fixtures, results, standings, teams, players or news.", suggestions: ["Who is top of the table?", "When does Rapudo Saints play next?", "Who is the top scorer?", "How do I register a team?"],
          contact_text: "For anything else, please use the Contact page.",
          faqs: [{ question: "How do I register a team?", answer: "Team managers can register through the league office. Registration for next season opens in January.", keywords: "register, registration, join, sign up" },
                 { question: "How much are tickets?", answer: "Entry to league matches is free unless the home club announces otherwise.", keywords: "ticket, tickets, entry, price, cost" }] } };
        if (!ex.footer) ex.footer = demoFooter(); if (!ex.media) ex.media = demoMedia();
        if (!ex.road) ex.road = { enabled: true, title: "Road to the Final", show_odds: true, competitions: {} };
        if (!ex.mvp) ex.mvp = { player_id: 0, title: "MVP", note: "" };
        if (!ex.visibility) ex.visibility = { hidden: [], title: "This page isn't available", message: "This page is not open to the public right now. Please check back later." };
        if (!ex.match) ex.match = { half_minutes: 45, halves: 2, break_minutes: 15, countdown_minutes: 30, show_predictions: true, utc_offset: 3 };
        if (init && (init.method === "PUT" || init.method === "POST")) { try { var b = JSON.parse(init.body); if (b.branding) ex.branding = b.branding; if (b.assistant) ex.assistant = b.assistant; if (b.match) ex.match = b.match; if (b.footer) ex.footer = b.footer; if (b.media) ex.media = b.media; if (b.road) ex.road = b.road; if (b.mvp) ex.mvp = b.mvp; if (b.visibility) ex.visibility = { hidden: (b.visibility.hidden || []).slice(0, 100), title: b.visibility.title || "This page isn't available", message: b.visibility.message || "", predictions: b.visibility.predictions || { upcoming: true, live: true, completed: true }, search: b.visibility.search || { header: true, news: true } }; localStorage.setItem("wcnl:demoExtras", JSON.stringify(ex)); } catch (e) {} return { success: true, data: ex, message: "Saved" }; }
        if (q.has("public")) { var pb = {}; for (var bk in ex.branding) pb[bk] = ex.branding[bk]; pb.logo_url = DEMO_LOGO; return { success: true, data: { branding: pb, footer: ex.footer, media: ex.media } }; }
        return { success: true, data: ex };
      default: (window.__wcnlMockMiss = window.__wcnlMockMiss || []).push(file + u.search + " " + ((init && init.method) || "GET")); return { success: true, data: [] };
    }
  }
  var realFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || "";
    if (/\.php(\?|$)/.test(url)) {
      var body = route(url, init);
      var code = (body && body._status) || 200; if (body) delete body._status;
      return Promise.resolve(new Response(JSON.stringify(body), { status: code, headers: { "Content-Type": "application/json" } }));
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
