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
  var CUP = "Western Cup 2026";
  [fx(201, 0, 3, -7, "completed", 2, 1), fx(202, 1, 4, -7, "completed", 0, 1), fx(203, 2, 5, -8, "completed", 1, 1), fx(204, 0, 4, 6, "scheduled", null, null)]
    .forEach(function (f) { f.division = f.division_name = CUP; f.competition_id = 2; fixtures.push(f); });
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
        position: ["Goalkeeper", "Defender", "Midfielder", "Forward"][j], jersey_number: [1, 4, 8, 9][j], number: [1, 4, 8, 9][j], age: 19 + j + (t.id % 4), goals: j ? (j * 3 + t.id * 2) % 11 : 0, assists: j ? (j * 2 + t.id * 3) % 9 : 0, status: "active", photo: "" });
    });
  });
  var news = [{ id: 1, title: "Matchday preview: title race heats up", slug: "matchday-preview", excerpt: "Sample news article for the demo.", content: "<p>Sample news article for the demo.</p>",
    image: "", featured_image: "", category: "News", published_at: iso(-1), date: iso(-1), created_at: iso(-1), author: "WCNL Media", status: "published" }];

  function byTeam(list, q) {
    var tid = +(q.get("team_id") || 0);
    return tid ? list.filter(function (f) { return f.home_team_id === tid || f.away_team_id === tid; }) : list;
  }
  var DEMO_LOGO = svgLogo("#0a1f44", "#c9a227", "WC");
  // ---- Email Center (demo: nothing is really sent; data is kept in this browser)
  var EC_KEY = "wcnl:demoEmail";
  var EC_TPL = [
    ["account_created", "Welcome / new account", "automation", "Welcome to {{site_name}}, {{first_name}}", "<h2>Welcome, {{first_name}}!</h2>\n<p>An account has been created for you on the {{site_name}} admin portal.</p>\n<p><strong>Username:</strong> {{username}}</p>\n<p>Your verification code is:</p>\n{{code_box}}\n<p>You'll be asked for this code the first time you sign in.</p>\n{{button:Sign in|{{login_url}}}}"],
    ["login_code", "Sign-in verification code", "automation", "{{code}} is your {{site_name}} verification code", "<h2>Your verification code</h2>\n<p>Hi {{first_name}}, use this code to finish signing in:</p>\n{{code_box}}\n<p>It expires in 15 minutes.</p>\n<p class=\"muted\">Device: {{device}} · IP: {{ip}} · {{time}}</p>"],
    ["new_device", "New device sign-in alert", "automation", "New sign-in to your {{site_name}} account", "<h2>New sign-in detected</h2>\n<p>Hi {{first_name}}, your account was just used to sign in from a new device.</p>\n<table class=\"kv\"><tr><td>Device</td><td>{{device}}</td></tr><tr><td>IP address</td><td>{{ip}}</td></tr><tr><td>Time</td><td>{{time}}</td></tr></table>\n<p>If this wasn't you, change your password now.</p>"],
    ["password_reset", "Password reset code", "automation", "Reset your {{site_name}} password", "<h2>Password reset</h2>\n<p>Hi {{first_name}}, use this code to reset your password:</p>\n{{code_box}}\n<p>It expires in 15 minutes.</p>"],
    ["password_changed", "Password changed notice", "automation", "Your {{site_name}} password was changed", "<h2>Password changed</h2>\n<p>Hi {{first_name}}, the password for your account ({{username}}) was changed on {{time}}.</p>"],
    ["fixture_reminder", "Fixture reminder", "automation", "Match reminder: {{fixture}} on {{date}}", "<h2>Match reminder</h2>\n<p>Hi {{first_name}}, {{team}} has a match coming up.</p>\n<table class=\"kv\"><tr><td>Match</td><td>{{fixture}}</td></tr><tr><td>Date</td><td>{{date}}</td></tr><tr><td>Kick-off</td><td>{{kickoff}}</td></tr><tr><td>Venue</td><td>{{venue}}</td></tr></table>\n{{button:View fixtures|{{site_url}}/fixtures}}"],
    ["result_published", "Result published", "automation", "Full time: {{score}}", "<h2>Full time</h2>\n<p class=\"score\">{{score}}</p>\n<p>Hi {{first_name}}, the result for {{team}}'s match on {{date}} has been published.</p>\n{{button:See the standings|{{site_url}}/standings}}"],
    ["announcement", "General announcement", "custom", "Announcement from {{site_name}}", "<h2>Announcement</h2>\n<p>Dear {{first_name}},</p>\n<p>Write your message here.</p>\n<p>Regards,<br>{{site_name}}</p>"],
    ["newsletter", "Newsletter", "custom", "{{site_name}} news", "<h2>This week in the {{site_name}}</h2>\n<p>Hi {{first_name}},</p>\n<h3>Headlines</h3>\n<p>Add your stories here.</p>\n{{button:Visit the website|{{site_url}}}}"],
    ["meeting_notice", "Meeting notice", "custom", "Meeting notice: {{site_name}}", "<h2>Meeting notice</h2>\n<p>Dear {{first_name}},</p>\n<p>You are invited to a meeting.</p>\n<table class=\"kv\"><tr><td>Date</td><td>…</td></tr><tr><td>Venue</td><td>…</td></tr></table>"]
  ];
  var EC_USERS = [["Demo Admin", "demo@example.com", "admin", null], ["Grace Wanjiru", "grace@example.com", "admin", null]].concat(teams.map(function (t, i) { return [["Coach", "Manager"][i % 2] + " " + t.name.split(" ")[0], "staff" + t.id + "@example.com", "team_manager", t.id]; }))
    .concat([["Ref. Otieno", "ref1@example.com", "official", null], ["Ref. Kamau", "ref2@example.com", "official", null]]);
  function ecState() {
    var st = null; try { st = JSON.parse(localStorage.getItem(EC_KEY) || "null"); } catch (e) {}
    if (!st) st = { settings: { enabled: false, transport: "smtp", from_email: "", from_name: "Western Conference", reply_to: "", smtp_host: "", smtp_port: 587, smtp_secure: "tls", smtp_user: "", smtp_pass_set: false,
        site_url: "https://westcnl.com", admin_url: "https://admin.westcnl.com", batch_size: 20, footer_text: "Western Conference · Kisumu, Kenya · info@westcnl.com",
        automations: { account_created: { enabled: true, template: "account_created" }, email_verify: { enabled: true, template: "login_code" }, new_device: { enabled: true, template: "new_device", mode: "alert" },
          password_reset: { enabled: true, template: "password_reset" }, password_changed: { enabled: true, template: "password_changed" }, fixture_reminder: { enabled: false, template: "fixture_reminder", hours_before: 24 },
          result_published: { enabled: false, template: "result_published" } }, cron_url: "https://admin.westcnl.com/api/email_center.php?action=cron&key=(shown on the live site)" },
      templates: EC_TPL.map(function (t, i) { return { id: i + 1, slug: t[0], name: t[1], category: t[2], subject: t[3], body: t[4], is_system: t[2] === "automation" ? 1 : 0 }; }), log: [], nextId: 100 };
    return st;
  }
  function ecSave(st) { try { localStorage.setItem(EC_KEY, JSON.stringify(st)); } catch (e) {} }
  function ecEsc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function ecRender(st, subject, body, vars, unsub) {
    var N = "#0a1f44", G = "#c9a227", site = "Western Conference";
    try { var b = JSON.parse(localStorage.getItem("wcnl:demoExtras") || "null"); if (b && b.branding && b.branding.site_name) site = b.branding.site_name; } catch (e) {}
    var V = { site_name: site, site_url: st.settings.site_url, login_url: st.settings.admin_url + "/login", year: "2026", time: new Date().toLocaleString() };
    for (var k in vars) V[k] = vars[k];
    function fill(t, html) { return t.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, function (m, k) { k = k.toLowerCase(); return k === "code_box" ? m : (V[k] != null ? (html ? ecEsc(V[k]) : V[k]) : ""); }); }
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
        var r = ecRender(st, b.subject, b.body, { name: "Jane Achieng", first_name: "Jane", email: "jane@example.com", username: "jane.achieng", team: "Rapudo Saints", code: "482913", device: "Chrome on Windows", ip: "197.248.0.10", fixture: "Rapudo Saints vs Kisumu Stars", date: "Sat 19 Dec 2026", kickoff: "15:00", venue: "Moi Stadium", score: "Rapudo Saints 2 – 1 Kisumu Stars" }, b.bulk);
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
      case "run_scheduled": return { success: true, data: { reminders: 0, results: 0 } };
    }
    return { success: false, message: "Unknown action" };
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
      if (mf.id % 2) { var rp = squad(mf.away_team_id)[1]; cards.push({ playerId: rp.id, player: rp.name, teamId: mf.away_team_id, side: "away", card: "red", minute: 78 }); }
      goals.sort(function (a, b) { return a.minute - b.minute; }); cards.sort(function (a, b) { return a.minute - b.minute; });
    }
    return { goals: goals, cards: cards };
  }
  function ordinal(n) { var s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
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
      var league = name !== CUP, rows = {};
      if (league) teams.forEach(function (t) { rows[t.id] = blank(t); });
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
      var sc = {}, cards = { yellow: 0, red: 0 }, cs = 0, big = null;
      played.forEach(function (f) {
        var ev = mockEvents(f); ev.goals.forEach(function (g) { if (g.teamId === tid) { sc[g.playerId] = sc[g.playerId] || { id: g.playerId, name: g.player, goals: 0 }; sc[g.playerId].goals++; } });
        ev.cards.forEach(function (c) { if (c.teamId === tid) cards[c.card]++; });
        var b = brief(f), p2 = b.score.split("–").map(Number); if (!p2[1]) cs++; if (p2[0] > p2[1] && (!big || p2[0] - p2[1] > big.margin)) { big = b; big.margin = p2[0] - p2[1]; }
        ofx.push(f);
      });
      var lb = brief(played[0]);
      comps.push({ key: name, name: league ? "WCNL Premier League 2026" : name, type: league ? "league" : "cup", record: me, position: league ? me.pos : null, teams: tb.length,
        positionLabel: league ? (me.played ? ordinal(me.pos) + " of " + tb.length : "Not started") : (up.length ? "Still in the competition" : lb && lb.result === "L" ? "Knocked out" : "Waiting for the next round"),
        table: league ? tb.map(function (r) { return { pos: r.pos, id: r.id, name: r.name, played: r.played, wins: r.wins, draws: r.draws, losses: r.losses, gd: r.gd, points: r.points, isTeam: r.id === tid }; }) : [],
        form: played.slice(0, 5).map(function (f) { return brief(f).result; }), cleanSheets: cs, biggestWin: big,
        topScorers: Object.keys(sc).map(function (k) { return sc[k]; }).sort(function (a, b) { return b.goals - a.goals; }).slice(0, 5), cards: cards,
        next: brief(up[0]), last: lb, matches: mine.length });
    });
    comps.sort(function (a, b) { return a.type !== b.type ? (a.type === "league" ? -1 : 1) : b.matches - a.matches; });
    comps.forEach(function (c, i) { c.primary = i === 0; });
    var all = {}; ofx.sort(function (a, b) { return a.date < b.date ? 1 : -1; }).forEach(function (f) {
      var b = brief(f), p2 = b.score.split("–").map(Number); overall.played++; overall.gf += p2[0]; overall.ga += p2[1];
      if (b.result === "W") { overall.wins++; overall.points += 3; } else if (b.result === "D") { overall.draws++; overall.points++; } else overall.losses++;
      mockEvents(f).goals.forEach(function (g) { if (g.teamId === tid) { all[g.playerId] = all[g.playerId] || { id: g.playerId, name: g.player, goals: 0 }; all[g.playerId].goals++; } });
    });
    overall.gd = overall.gf - overall.ga; overall.form = ofx.slice(0, 5).map(function (f) { return brief(f).result; });
    overall.topScorers = Object.keys(all).map(function (k) { return all[k]; }).sort(function (a, b) { return b.goals - a.goals; }).slice(0, 5);
    return { success: true, data: { team: { id: tid, name: team.name }, overall: overall, competitions: comps } };
  }
  // ---- team portals (footer, colours, admin access) — demo state in localStorage
  var PT_KEY = "wcnl:demoPortal";
  function ptState() {
    var st = null; try { st = JSON.parse(localStorage.getItem(PT_KEY) || "null"); } catch (e) {}
    if (!st) { st = { teams: {} };
      st.teams[1] = { allow_theme: true, theme: { primary: "#c8102e", accent: "#ffffff", navBg: "#7a0a1c", navText: "#ffffff", footerBg: "#7a0a1c", footerText: "#ffffff", footerAccent: "#ffd166" },
        footer: { enabled: true, image: LOGOS[0], title: "Rapudo Saints", motto: "Faith, grit and goals", vision: "To grow the best youth football programme in the west and give every player a pathway.", layout: "left" } };
      st.teams[2] = { allow_theme: false, theme: {}, footer: { enabled: true, image: LOGOS[1], title: "Riverside United FC", motto: "United by the river", vision: "", layout: "center" } };
    }
    return st;
  }
  function ptGet(tid) { var t = ptState().teams[tid] || {}; return { team_id: tid, allow_theme: !!t.allow_theme, theme: t.theme || {}, footer: t.footer || { enabled: false, image: "", title: "", motto: "", vision: "", layout: "left" } }; }
  function ptSave(tid, f) { var st = ptState(), t = st.teams[tid] || (st.teams[tid] = {}); ["allow_theme", "theme", "footer"].forEach(function (k) { if (k in f) t[k] = f[k]; });
    try { localStorage.setItem(PT_KEY, JSON.stringify(st)); } catch (e) { return null; } return ptGet(tid); }
  function demoExtras() { var e = null; try { e = JSON.parse(localStorage.getItem("wcnl:demoExtras") || "null"); } catch (x) {} return e || {}; }
  function demoMedia() { return demoExtras().media || { fit: "contain", banners: "cover", hover_zoom: false }; }
  function demoFooter() { return demoExtras().footer || { enabled: true, image: DEMO_LOGO, title: "Western Conference", motto: "One league. One community.", vision: "Growing football across the west, from grassroots to the top flight, with fair play at the heart of every match.", layout: "left" }; }
  function bodyOf(init) { try { return JSON.parse((init && init.body) || "{}"); } catch (e) { return {}; } }
  function teamManage(act, q, init) {
    var b = bodyOf(init), slug = q.get("slug") || b.slug;
    if (act === "public") { var t = teams.filter(function (x) { return x.slug === slug; })[0]; if (!t) return { success: false, message: "Team not found", _status: 404 };
      var p = ptGet(t.id); return { success: true, data: { team_id: t.id, name: t.name, theme: p.allow_theme ? p.theme : {}, footer: p.footer, media: demoMedia() } }; }
    if (act === "login") { var lt = teams.filter(function (x) { return x.slug === slug; })[0];
      if (!lt || !b.username || !b.password) return { success: false, message: "Enter your username and password", _status: 400 };
      return { success: true, token: "demo." + lt.id, user: { name: b.username, role: "team_manager" }, team: { id: lt.id, name: lt.name } }; }
    var auth = ((init && init.headers && (init.headers.Authorization || init.headers.authorization)) || "").replace(/^Bearer\s+/, "");
    var tid = +(auth.split(".")[1] || 0); if (!tid) return { success: false, message: "Please sign in again", _status: 401 };
    if (act === "get") return { success: true, data: ptGet(tid) };
    if (act === "save") { var cur = ptGet(tid), f = {};
      if (b.footer) f.footer = b.footer;
      if (b.theme) { if (!cur.allow_theme) return { success: false, message: "Your league admin has not turned on colour changes for this team yet.", _status: 403 }; f.theme = b.theme; }
      var sv = ptSave(tid, f); return sv ? { success: true, data: sv, message: "Saved" } : { success: false, message: "Demo storage is full. Try a smaller image." }; }
    if (act === "upload") return { success: true, id: 0, url: b.image };
    return { success: false, message: "Unknown action", _status: 400 };
  }
  function portalAdmin(act, init) {
    var b = bodyOf(init);
    if (act === "upload") return { success: true, id: 0, url: b.image };
    if (act === "save_team") { var sv = ptSave(+b.team_id, b); return sv ? { success: true, data: sv, message: "Saved" } : { success: false, message: "Demo storage is full. Try a smaller image." }; }
    return { success: true, data: teams.map(function (t) { var p = ptGet(t.id); return { id: t.id, name: t.name, logo: t.logo, slug: t.slug, team_id: t.id, allow_theme: p.allow_theme, theme: p.theme, footer: p.footer }; }) };
  }
  function route(url, init) {
    var u = new URL(url, location.href), file = u.pathname.split("/").pop(), q = u.searchParams, act = q.get("action") || "list";
    var slug = q.get("slug"), id = +(q.get("id") || 0);
    switch (file) {
      case "auth.php":
        var user = { id: 1, username: "demo", email: "demo@example.com", full_name: "Demo Admin", role: "admin", access_role_key: "admin", allowed_sections: [], team_id: null, team_name: null };
        if (act === "forgot-password") return { success: true, message: "If that account exists and has an email address, a reset code is on its way." };
        if (act === "reset-password") { var rb = {}; try { rb = JSON.parse(init.body); } catch (e) {} return /^\d{6}$/.test(rb.code || "") ? { success: true, message: "Password updated. You can sign in now. (Demo: nothing was changed.)" } : { success: false, message: "That code is wrong or has expired. (Demo: any 6 digits work.)" }; }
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
        if (q.get("type") === "top_assists") return { success: true, data: players.slice().sort(function (a, b) { return b.assists - a.assists; }).slice(0, +(q.get("limit") || 10)).map(function (p) { return { id: p.id, name: p.name, teamName: p.team, teamLogo: "", position: p.position, goals: p.goals, assists: p.assists, appearances: 8 }; }) };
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
          if (mf.id % 2) { var rp = squad(mf.away_team_id)[1]; cards.push({ playerId: rp.id, player: rp.name, side: "away", card: "red", minute: 78 }); }
          goals.sort(function (a, b) { return a.minute - b.minute; }); cards.sort(function (a, b) { return a.minute - b.minute; });
        }
        var pair = [mf.home_team_id, mf.away_team_id];
        return { success: true, data: { id: mf.id, status: mf.status, homeTeam: mf.homeTeam.name, awayTeam: mf.awayTeam.name, homeScore: mf.homeScore, awayScore: mf.awayScore,
          goals: goals, cards: cards, report: mf.status === "completed" ? { attendance: 800 + mf.id * 13, pitch: "Good" } : null,
          homeStats: tstats(mf.home_team_id), awayStats: tstats(mf.away_team_id),
          headToHead: fixtures.filter(function (f) { return f.id !== mf.id && f.status === "completed" && pair.indexOf(f.home_team_id) >= 0 && pair.indexOf(f.away_team_id) >= 0; })
            .map(function (f) { return { date: f.date, homeTeam: f.homeTeam.name, awayTeam: f.awayTeam.name, homeScore: f.homeScore, awayScore: f.awayScore }; }) } };
      case "team_manage.php": return teamManage(q.get("action") || "public", q, init);
      case "portal_admin.php": return portalAdmin(q.get("action") || "teams", init);
      case "email_center.php": return emailCenter(act === "list" ? "overview" : act, init);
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
        if (!ex.match) ex.match = { half_minutes: 45, halves: 2, break_minutes: 15, countdown_minutes: 30, show_predictions: true, utc_offset: 3 };
        if (init && (init.method === "PUT" || init.method === "POST")) { try { var b = JSON.parse(init.body); if (b.branding) ex.branding = b.branding; if (b.assistant) ex.assistant = b.assistant; if (b.match) ex.match = b.match; if (b.footer) ex.footer = b.footer; if (b.media) ex.media = b.media; localStorage.setItem("wcnl:demoExtras", JSON.stringify(ex)); } catch (e) {} return { success: true, data: ex, message: "Saved" }; }
        if (q.has("public")) { var pb = {}; for (var bk in ex.branding) pb[bk] = ex.branding[bk]; pb.logo_url = DEMO_LOGO; return { success: true, data: { branding: pb, footer: ex.footer, media: ex.media } }; }
        return { success: true, data: ex };
      default: return { success: true, data: [] };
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
