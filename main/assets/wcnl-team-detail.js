/*!
 * WCNL team page: Squad + Fixtures (added 2026-12-14).
 * The main-site team page chunk renders two empty hosts:
 *   div.wtd-squad  (team data on el.__team: players, playerCount, name, id)
 *   div.wtd-fx     (team data on el.__team: recentFixtures, id, name)
 * Squad: position chips with counts (All, Goalkeepers, Defenders, Midfielders, Forwards), sort by
 *        number / name / goals, compact cards with shirt number, age and G/A, first 8 then "Show full squad".
 * Fixtures: Results / Upcoming tabs with counts, compact rows (date, crests, score or kick-off,
 *        W/D/L badge from this team's side), 5 at a time, "Match centre" opens the match extras
 *        (prediction, countdown/clock, See more) from wcnl-fixtures.js.
 * Data: the team page's own data, plus /api/fixtures.php?action=list&team_id= for the full list.
 */
(function () {
  if (window.__wcnlTeamDetail) return; window.__wcnlTeamDetail = 1;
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
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k === "style" && typeof v === "object") { for (var s in v) n.style.setProperty(s, v[s]); }
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  var IC = {
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5z"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>'
  };
  var GROUPS = [["gk", "Goalkeepers", "GK", /keep|gk|goal/i], ["def", "Defenders", "DEF", /def|back/i], ["mid", "Midfielders", "MID", /mid/i], ["fwd", "Forwards", "FWD", /forw|strik|wing|att|fw/i]];
  function groupOf(pos) { for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i][3].test(pos || "")) return GROUPS[i]; return ["oth", "Others", "—", null]; }

  // ---------- Squad ----------
  function mountSquad(host) {
    var t = host.__team || {}; host.setAttribute("data-m", "1"); css();
    var ps = (t.players || []).map(function (p) {
      var name = p.name || ((p.first_name || "") + " " + (p.last_name || "")).trim();
      return { id: p.id, name: name, pos: p.position || "", g: groupOf(p.position), no: p.jersey_number || p.number || "", age: p.age || "", goals: num(p.goals), assists: num(p.assists), apps: num(p.appearances), photo: p.photo_url || p.photo || p.image || "" };
    }).filter(function (p) { return p.name; });
    if (!ps.length) { host.hidden = true; return; }
    var S = { f: "all", sort: "pos", all: false };
    var chips = el("div", { class: "wtd-chips", role: "tablist", "aria-label": "Positions" });
    var sortSel = el("select", { class: "wtd-sel", "aria-label": "Sort squad" }, [["pos", "By position"], ["no", "Shirt number"], ["name", "Name"], ["goals", "Goals"]].map(function (o) { return el("option", { value: o[0], text: o[1] }); }));
    var grid = el("div", { class: "wtd-grid" }), more = el("div", { class: "wtd-more" });
    host.textContent = "";
    host.appendChild(el("div", { class: "wtd-card" }, [
      el("div", { class: "wtd-head" }, [el("h2", {}, [el("span", { class: "ic", html: IC.shield }), "Squad", el("b", { class: "wtd-n", text: String(ps.length) })]), sortSel]),
      chips, grid, more]));
    sortSel.addEventListener("change", function () { S.sort = sortSel.value; draw(); });
    function order(a, b) {
      if (S.sort === "no") return (num(a.no) || 99) - (num(b.no) || 99);
      if (S.sort === "name") return a.name.localeCompare(b.name);
      if (S.sort === "goals") return (b.goals - a.goals) || (b.assists - a.assists) || a.name.localeCompare(b.name);
      var ga = GROUPS.indexOf(a.g), gb = GROUPS.indexOf(b.g); if (ga < 0) ga = 9; if (gb < 0) gb = 9;
      return (ga - gb) || ((num(a.no) || 99) - (num(b.no) || 99)) || a.name.localeCompare(b.name);
    }
    function card(p) {
      var av = W.avatarEl ? W.avatarEl(p.name, p.id, p.photo, 48) : el("span", { class: "wtd-ini", text: p.name.split(" ").map(function (w) { return w[0]; }).join("").slice(0, 2) });
      var href = W.playerUrl ? W.playerUrl(p.id, p.name) : "#";
      var a = el("a", { class: "wtd-p", href: href }, [
        el("span", { class: "wtd-av" }, [av, p.no ? el("span", { class: "wtd-no", text: String(p.no) }) : null]),
        el("span", { class: "wtd-pn", text: p.name }),
        el("span", { class: "wtd-pm" }, [el("span", { class: "wtd-pos " + p.g[0], text: p.g[2] }), p.age ? el("span", { text: p.age + " yrs" }) : null]),
        (p.goals || p.assists) ? el("span", { class: "wtd-ga" }, [p.goals ? el("span", { title: "Goals", text: "⚽ " + p.goals }) : null, p.assists ? el("span", { title: "Assists", text: "🅰 " + p.assists }) : null]) : null
      ]);
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || !W.navigate) return; var h = href, b = (window.__WCNL_BASENAME || "").replace(/\/+$/, "");
        if (h.indexOf(location.origin) === 0) h = h.slice(location.origin.length);
        if (b && h.indexOf(b + "/") === 0) { e.preventDefault(); W.navigate(h.slice(b.length)); } else if (!b && h.charAt(0) === "/") { e.preventDefault(); W.navigate(h); }
      });
      return a;
    }
    function draw() {
      chips.textContent = "";
      [["all", "All", ps.length]].concat(GROUPS.map(function (g) { return [g[0], g[1], ps.filter(function (p) { return p.g[0] === g[0]; }).length]; })).forEach(function (c) {
        if (!c[2] && c[0] !== "all") return;
        chips.appendChild(el("button", { type: "button", role: "tab", class: "wtd-chip" + (S.f === c[0] ? " on" : ""), "aria-selected": S.f === c[0] ? "true" : "false",
          onclick: function () { S.f = c[0]; S.all = false; draw(); } }, [c[1], el("b", { text: String(c[2]) })]));
      });
      var list = ps.filter(function (p) { return S.f === "all" || p.g[0] === S.f; }).sort(order);
      var limit = S.all || S.f !== "all" ? list.length : 8;
      grid.textContent = "";
      var lastG = null;
      list.slice(0, limit).forEach(function (p) {
        if (S.f === "all" && S.sort === "pos" && p.g !== lastG) { lastG = p.g; grid.appendChild(el("div", { class: "wtd-gh", text: p.g[1] })); }
        grid.appendChild(card(p));
      });
      more.textContent = "";
      if (list.length > limit) more.appendChild(el("button", { type: "button", class: "wtd-btn", onclick: function () { S.all = true; draw(); } }, ["Show full squad (" + list.length + ")", el("span", { class: "ic", html: IC.chev })]));
      else if (S.all && S.f === "all" && list.length > 8) more.appendChild(el("button", { type: "button", class: "wtd-btn ghost", onclick: function () { S.all = false; draw(); host.scrollIntoView({ block: "start", behavior: "smooth" }); } }, ["Show less", el("span", { class: "ic up", html: IC.chev })]));
    }
    draw();
  }

  // ---------- Fixtures ----------
  function normFx(f) {
    var h = (f.homeTeam && f.homeTeam.name) || f.home_team_name, a = (f.awayTeam && f.awayTeam.name) || f.away_team_name;
    var hs = f.homeScore != null ? f.homeScore : f.home_score, as = f.awayScore != null ? f.awayScore : f.away_score;
    var date = String(f.date || f.fixture_date || "").slice(0, 10), time = String(f.time || f.fixture_time || (String(f.fixture_date || "").split("T")[1] || "")).slice(0, 5);
    var done = /complet|finish|full|played/i.test(f.status || "") || (hs != null && as != null && hs !== "" && !/sched|upcom|live|progress/i.test(f.status || ""));
    return { raw: f, id: f.id, h: h, a: a, hid: f.home_team_id || (f.homeTeam && f.homeTeam.id), aid: f.away_team_id || (f.awayTeam && f.awayTeam.id),
      hl: (f.homeTeam && f.homeTeam.logo) || f.home_team_logo || "", al: (f.awayTeam && f.awayTeam.logo) || f.away_team_logo || "",
      hs: hs, as: as, done: done, live: /live|progress/i.test(f.status || ""), date: date, time: time, comp: f.division || f.division_name || f.competition_name || "", venue: f.venue || f.venue_name || "" };
  }
  function mountFx(host) {
    var t = host.__team || {}; host.setAttribute("data-m", "1"); css();
    var S = { tab: "results", shown: 5, open: {} };
    var tabs = el("div", { class: "wtd-tabs", role: "tablist" }), list = el("div", { class: "wtd-fxl" }), more = el("div", { class: "wtd-more" });
    host.textContent = "";
    host.appendChild(el("div", { class: "wtd-card" }, [el("div", { class: "wtd-head" }, [el("h2", {}, [el("span", { class: "ic", html: IC.cal }), "Fixtures & results"])]), tabs, list, more]));
    list.appendChild(el("div", { class: "wtd-empty", text: "Loading matches…" }));
    var all = [];
    function me(f) { return f.hid == t.id || (!f.hid && f.h === t.name) ? "h" : "a"; }
    function draw() {
      var res = all.filter(function (f) { return f.done; }).sort(function (x, y) { return (y.date + y.time).localeCompare(x.date + x.time); });
      var up = all.filter(function (f) { return !f.done; }).sort(function (x, y) { return (x.date + x.time).localeCompare(y.date + y.time); });
      if (S.tab === "results" && !res.length && up.length) S.tab = "upcoming";
      tabs.textContent = "";
      [["results", "Results", res.length], ["upcoming", "Upcoming", up.length]].forEach(function (c) {
        tabs.appendChild(el("button", { type: "button", role: "tab", class: "wtd-tab" + (S.tab === c[0] ? " on" : ""), "aria-selected": S.tab === c[0] ? "true" : "false",
          onclick: function () { S.tab = c[0]; S.shown = 5; draw(); } }, [c[1], el("b", { text: String(c[2]) })]));
      });
      var rows = S.tab === "results" ? res : up;
      if (S.tab === "results") {
        var form = res.slice(0, 5).map(function (f) { var s = me(f), x = num(s === "h" ? f.hs : f.as), y = num(s === "h" ? f.as : f.hs); return x > y ? "W" : x === y ? "D" : "L"; });
        if (form.length) tabs.appendChild(el("span", { class: "wtd-form", title: "Last " + form.length + " results, newest first" }, [el("small", { text: "Form" })].concat(form.map(function (c) { return el("i", { class: c.toLowerCase(), text: c }); }))));
      }
      list.textContent = "";
      if (!rows.length) { list.appendChild(el("div", { class: "wtd-empty", text: S.tab === "results" ? "No results yet." : "No upcoming matches scheduled." })); more.textContent = ""; return; }
      rows.slice(0, S.shown).forEach(function (f) { list.appendChild(row(f)); });
      more.textContent = "";
      if (rows.length > S.shown) more.appendChild(el("button", { type: "button", class: "wtd-btn", onclick: function () { S.shown += 5; draw(); } }, ["Show more (" + (rows.length - S.shown) + " left)", el("span", { class: "ic", html: IC.chev })]));
    }
    function row(f) {
      var side = me(f), res = null;
      if (f.done) { var x = num(side === "h" ? f.hs : f.as), y = num(side === "h" ? f.as : f.hs); res = x > y ? "W" : x === y ? "D" : "L"; }
      var d = f.date ? new Date(f.date + "T12:00:00") : null;
      var dateBox = el("span", { class: "wtd-date" }, d && !isNaN(d) ? [el("b", { text: String(d.getDate()) }), el("small", { text: d.toLocaleDateString(undefined, { month: "short" }) })] : [el("small", { text: "TBC" })]);
      var mid = f.done ? el("span", { class: "wtd-sc", text: f.hs + " – " + f.as }) : el("span", { class: "wtd-sc up" + (f.live ? " live" : ""), text: f.live ? "LIVE" : (f.time || "TBC") });
      var teams = el("span", { class: "wtd-tm" }, [
        el("span", { class: "s h" + (side === "h" ? " me" : "") }, [el("span", { class: "nm", text: f.h }), W.teamAvatarEl ? W.teamAvatarEl(f.h, f.hl, 24) : null]),
        mid,
        el("span", { class: "s a" + (side === "a" ? " me" : "") }, [W.teamAvatarEl ? W.teamAvatarEl(f.a, f.al, 24) : null, el("span", { class: "nm", text: f.a })])]);
      var sub = el("small", { class: "wtd-sub", text: [d && !isNaN(d) ? d.toLocaleDateString(undefined, { weekday: "short" }) : "", f.comp, f.venue].filter(Boolean).join(" · ") });
      var extras = el("div", { class: "wtd-x" }); extras.hidden = !S.open[f.id];
      var toggle = el("button", { type: "button", class: "wtd-mc", "aria-expanded": S.open[f.id] ? "true" : "false" }, ["Match centre", el("span", { class: "ic", html: IC.chev })]);
      function fill() { if (extras.__f || !W.renderMatchExtras) return; extras.__f = 1; try { W.renderMatchExtras(extras, f.raw, f.done ? "result" : f.live ? "live" : "upcoming"); } catch (e) { extras.__f = 0; } }
      toggle.addEventListener("click", function () { S.open[f.id] = !S.open[f.id]; extras.hidden = !S.open[f.id]; toggle.setAttribute("aria-expanded", S.open[f.id] ? "true" : "false"); if (S.open[f.id]) fill(); });
      if (S.open[f.id]) setTimeout(fill, 0);
      return el("div", { class: "wtd-fx" + (res ? " r-" + res.toLowerCase() : "") }, [
        el("div", { class: "wtd-fr" }, [dateBox, el("span", { class: "wtd-mid" }, [teams, sub]), res ? el("span", { class: "wtd-res " + res.toLowerCase(), title: res === "W" ? "Win" : res === "D" ? "Draw" : "Loss", text: res }) : el("span", { class: "wtd-res none" })]),
        el("div", { class: "wtd-fb" }, [toggle]), extras]);
    }
    var base = (t.recentFixtures || []).map(normFx);
    all = base; draw();
    if (t.id) api("/fixtures.php?action=list&team_id=" + encodeURIComponent(t.id)).then(function (j) {
      var d = j && Array.isArray(j.data) ? j.data : null; if (!d || !d.length) return;
      var seen = {}; all = d.map(normFx).filter(function (f) { if (!f.h || !f.a || seen[f.id]) return false; seen[f.id] = 1; return true; });
      var up = all.filter(function (f) { return !f.done; }).sort(function (x, y) { return (x.date + x.time).localeCompare(y.date + y.time); })[0];
      if (up) S.open[up.id] = true; // the next match opens with its countdown and prediction
      draw();
    });
  }

  // ---------- Club staff ----------
  // Host div.wtd-staff gets the team on el.__team and the page's own staff list (manager, coaches, officials) on el.__staff.
  // Profiles (photo, role, since, qualifications, bio) come from /api/team_portal.php (edited in admin Team Portals).
  function initials(n) { return String(n || "?").split(/\s+/).filter(Boolean).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase(); }
  function staffPic(r, size) {
    var b = el("span", { class: "wts-pic", style: { width: size + "px", height: size + "px", "font-size": Math.round(size * 0.36) + "px" } });
    if (r.photo) b.appendChild(el("img", { src: W.mediaUrl ? W.mediaUrl(r.photo) : r.photo, alt: "", loading: "lazy" })); else b.textContent = initials(r.name);
    return b;
  }
  var SIC = { mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14.8c1.9.7 3.1 2.5 3.5 5.2"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>' };
  function staffModal(r, teamName) {
    var prev = document.activeElement;
    var close = function () { ov.remove(); document.removeEventListener("keydown", key); if (prev && prev.focus) prev.focus(); };
    var key = function (e) { if (e.key === "Escape") close(); };
    var facts = [["With the club since", r.since], ["Qualifications", r.qualifications]].filter(function (x) { return x[1]; });
    var box = el("div", { class: "wts-dlg", role: "dialog", "aria-modal": "true", "aria-label": r.name + " profile" }, [
      el("button", { type: "button", class: "wts-x", "aria-label": "Close", html: SIC.x, onclick: function () { close(); } }),
      el("div", { class: "wts-top" }, [staffPic(r, 112), el("div", { class: "wts-tt" }, [el("small", { text: teamName || "" }), el("h3", { text: r.name }), el("span", { class: "wts-role", text: r.role || "Staff" })])]),
      facts.length ? el("dl", { class: "wts-facts" }, facts.map(function (x) { return el("div", {}, [el("dt", { text: x[0] }), el("dd", { text: x[1] })]); })) : null,
      r.bio ? el("p", { class: "wts-bio", text: r.bio }) : null,
      (r.email || r.phone) ? el("div", { class: "wts-ct" }, [
        r.email ? el("a", { href: "mailto:" + r.email, html: SIC.mail + "<span></span>" }) : null,
        r.phone ? el("a", { href: "tel:" + String(r.phone).replace(/[^0-9+]/g, ""), html: SIC.phone + "<span></span>" }) : null]) : null]);
    [].forEach.call(box.querySelectorAll(".wts-ct a"), function (a) { a.querySelector("span").textContent = /^mailto/.test(a.href) ? r.email : r.phone; });
    var ov = el("div", { class: "wts-ov", onclick: function (e) { if (e.target === ov) close(); } }, [box]);
    document.body.appendChild(ov); document.addEventListener("keydown", key); box.querySelector(".wts-x").focus();
  }
  function mountStaff(host) {
    var t = host.__team || {}, base = host.__staff || []; host.setAttribute("data-m", "1"); css();
    function draw(profiles) {
      var seen = {}, list = [];
      (profiles || []).forEach(function (r) { seen[(r.name || "").trim().toLowerCase()] = 1; list.push(r); });
      base.forEach(function (r) { var k = (r.name || "").trim().toLowerCase(); if (k && !seen[k]) { seen[k] = 1; list.push({ name: r.name, role: r.title || "Staff", email: r.email || "", phone: r.phone || "" }); } });
      host.textContent = ""; if (!list.length) { host.hidden = true; return; } host.hidden = false;
      var ul = el("div", { class: "wts-list" });
      list.forEach(function (r) {
        var rich = !!(r.bio || r.since || r.qualifications || r.photo || r.email || r.phone);
        var b = el("button", { type: "button", class: "wts-row", title: "See " + r.name + "'s profile" }, [staffPic(r, 52),
          el("span", { class: "wts-info" }, [el("b", { text: r.name }), el("span", { class: "wts-r", text: r.role || "Staff" }), r.since ? el("small", { text: "Since " + r.since }) : null]),
          el("span", { class: "wts-go", "aria-hidden": "true", html: IC.chev })]);
        if (rich) b.addEventListener("click", function () { staffModal(r, t.name); }); else { b.disabled = true; b.classList.add("plain"); }
        ul.appendChild(b);
      });
      host.appendChild(el("div", { class: "wtd-card wts-card" }, [el("div", { class: "wtd-head" }, [el("h2", {}, [el("span", { class: "ic", html: SIC.users }), "Club Staff", el("b", { class: "wtd-n", text: String(list.length) })])]), ul]));
    }
    draw(null);
    if (t.id || t.slug) api("/team_portal.php?" + (t.id ? "team_id=" + encodeURIComponent(t.id) : "slug=" + encodeURIComponent(t.slug))).then(function (j) { if (j && j.data && Array.isArray(j.data.staff) && j.data.staff.length) draw(j.data.staff); });
  }

  function scan() {
    document.querySelectorAll(".wtd-squad:not([data-m])").forEach(function (h) { if (h.__team) mountSquad(h); });
    document.querySelectorAll(".wtd-fxhost:not([data-m])").forEach(function (h) { if (h.__team) mountFx(h); });
    document.querySelectorAll(".wtd-staff:not([data-m])").forEach(function (h) { if (h.__team) mountStaff(h); });
  }
  W.mountTeamDetail = scan;
  new MutationObserver(function () { scan(); }).observe(document.documentElement, { childList: true, subtree: true });

  var styled = false;
  function css() {
    if (styled) return; styled = true;
    var s = document.createElement("style"); s.setAttribute("data-wcnl", "team-detail");
    s.textContent = [
      ".wtd-card{background:hsl(var(--card,0 0% 100%));border:1px solid #e2e8f0;border-radius:16px;padding:18px;display:grid;gap:12px;min-width:0}",
      ".wtd-head{display:flex;align-items:center;justify-content:space-between;gap:10px}",
      ".wtd-head h2{margin:0;display:flex;align-items:center;gap:8px;font-size:24px;font-weight:800;color:inherit}.wtd-head .ic svg{width:22px;height:22px;display:block;color:#c9a227}",
      ".wtd-n{font-size:12px;font-weight:800;background:#0a1f44;color:#fff;border-radius:999px;padding:2px 9px;font-family:Inter,system-ui,sans-serif}",
      ".wtd-sel{border:1px solid #e2e8f0;border-radius:9px;padding:6px 8px;font:inherit;font-size:13px;background:transparent;color:inherit}.wtd-sel option{color:#111;background:#fff}",
      ".wtd-chips,.wtd-tabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;align-items:center}.wtd-chips::-webkit-scrollbar,.wtd-tabs::-webkit-scrollbar{display:none}",
      ".wtd-chip,.wtd-tab{flex:none;display:inline-flex;gap:6px;align-items:center;border:1px solid #e2e8f0;background:transparent;color:inherit;border-radius:999px;padding:5px 12px;font-size:13px;font-weight:600;cursor:pointer}",
      ".wtd-chip b,.wtd-tab b{font-size:11px;background:rgba(100,116,139,.15);border-radius:999px;padding:0 6px}",
      ".wtd-chip.on,.wtd-tab.on{background:#0a1f44;border-color:#0a1f44;color:#fff}.wtd-chip.on b,.wtd-tab.on b{background:#c9a227;color:#0a1f44}",
      ".wtd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}",
      ".wtd-gh{grid-column:1/-1;font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#9a7b12;margin-top:4px;padding-bottom:4px;border-bottom:1px solid rgba(201,162,39,.35)}",
      ".wtd-p{display:grid;justify-items:center;text-align:center;gap:4px;padding:12px 8px;border:1px solid #e2e8f0;border-radius:12px;color:inherit;transition:border-color .15s,box-shadow .15s,transform .15s;min-width:0}",
      ".wtd-p:hover{border-color:#c9a227;box-shadow:0 8px 20px rgba(10,31,68,.1);transform:translateY(-2px)}",
      ".wtd-av{position:relative;display:inline-grid}.wtd-ini{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;background:#0a1f44;color:#c9a227;font-weight:800}",
      ".wtd-no{position:absolute;right:-6px;bottom:-4px;min-width:20px;height:20px;padding:0 4px;border-radius:999px;background:#c9a227;color:#0a1f44;font-size:11px;font-weight:800;display:grid;place-items:center;border:2px solid hsl(var(--card,0 0% 100%))}",
      ".wtd-pn{font-weight:700;font-size:14px;line-height:1.2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.4em;width:100%}",
      ".wtd-pm{display:flex;gap:6px;align-items:center;font-size:11px;color:#64748b}",
      ".wtd-pos{font-weight:800;font-size:10px;border-radius:5px;padding:1px 5px;color:#fff;background:#64748b}.wtd-pos.gk{background:#c2410c}.wtd-pos.def{background:#1d4ed8}.wtd-pos.mid{background:#15803d}.wtd-pos.fwd{background:#be123c}",
      ".wtd-ga{display:flex;gap:6px;font-size:11px;font-weight:700}",
      ".wtd-more{display:flex;justify-content:center}.wtd-more:empty{display:none}",
      ".wtd-btn{display:inline-flex;gap:6px;align-items:center;border:0;background:#0a1f44;color:#fff;border-radius:999px;padding:8px 16px;font-weight:700;font-size:13px;cursor:pointer}.wtd-btn .ic svg{width:15px;height:15px;display:block}.wtd-btn .ic.up svg{transform:rotate(180deg)}",
      ".wtd-btn.ghost{background:transparent;color:inherit;border:1px solid #cbd5e1}",
      ".wtd-form{margin-left:auto;display:flex;gap:3px;align-items:center}.wtd-form small{font-size:11px;color:#64748b;margin-right:4px}",
      ".wtd-form i,.wtd-res{font-style:normal;width:20px;height:20px;border-radius:5px;display:grid;place-items:center;font-size:10px;font-weight:800;color:#fff}.wtd-form .w,.wtd-res.w{background:#16a34a}.wtd-form .d,.wtd-res.d{background:#94a3b8}.wtd-form .l,.wtd-res.l{background:#dc2626}.wtd-res.none{background:transparent}",
      ".wtd-fxl{display:grid;gap:8px}",
      ".wtd-fx{border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;display:grid;gap:6px;border-left-width:4px}.wtd-fx.r-w{border-left-color:#16a34a}.wtd-fx.r-d{border-left-color:#94a3b8}.wtd-fx.r-l{border-left-color:#dc2626}",
      ".wtd-fr{display:grid;grid-template-columns:42px minmax(0,1fr) 24px;gap:10px;align-items:center}",
      ".wtd-date{display:grid;justify-items:center;line-height:1;border-radius:9px;background:rgba(10,31,68,.06);padding:6px 0}.wtd-date b{font-size:17px;font-weight:800}.wtd-date small{font-size:10px;text-transform:uppercase;color:#64748b;margin-top:2px}",
      ".wtd-mid{display:grid;gap:3px;min-width:0}",
      ".wtd-tm{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px;align-items:center}",
      ".wtd-tm .s{display:flex;gap:6px;align-items:center;min-width:0;font-size:14px;font-weight:600}.wtd-tm .s.h{justify-content:flex-end;text-align:right}.wtd-tm .s.me{font-weight:800}",
      ".wtd-tm .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".wtd-sc{font-weight:800;font-size:13px;background:#0a1f44;color:#fff;border-radius:999px;padding:3px 10px;white-space:nowrap;font-variant-numeric:tabular-nums}.wtd-sc.up{background:rgba(100,116,139,.15);color:inherit}.wtd-sc.live{background:#dc2626;color:#fff}",
      ".wtd-sub{text-align:center;font-size:11px;color:#64748b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".wtd-fb{display:flex;justify-content:center}",
      ".wtd-mc{display:inline-flex;gap:4px;align-items:center;border:0;background:none;color:#9a7b12;font-size:12px;font-weight:700;cursor:pointer;padding:2px 6px}.wtd-mc .ic svg{width:13px;height:13px;display:block;transition:transform .2s}.wtd-mc[aria-expanded=true] .ic svg{transform:rotate(180deg)}",
      ".wtd-x{border-top:1px dashed #e2e8f0;padding-top:8px}",
      ".wtd-empty{padding:18px;text-align:center;color:#64748b;font-size:14px}",
      "@media (max-width:640px){",
      "  .wtd-card{padding:12px;border-radius:14px;gap:10px}.wtd-head h2{font-size:19px}.wtd-head .ic svg{width:18px;height:18px}",
      "  .wtd-chip,.wtd-tab{padding:6px 11px;font-size:13px}",
      "  .wtd-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}",
      "  .wtd-p{padding:10px 6px;gap:4px;border-radius:10px}.wtd-av>span:first-child{width:42px!important;height:42px!important;font-size:14px!important}.wtd-ini{width:42px;height:42px}",
      "  .wtd-no{min-width:18px;height:18px;font-size:10px;right:-5px}.wtd-pn{font-size:13px}.wtd-pm{font-size:11px;gap:5px}.wtd-pos{font-size:10px}.wtd-ga{font-size:11px;gap:5px}",
      "  .wtd-form small{display:none}.wtd-form i{width:16px;height:16px;font-size:9px}",
      "  .wtd-fx{padding:8px;gap:4px}.wtd-fr{grid-template-columns:34px minmax(0,1fr) 20px;gap:6px}.wtd-date{padding:4px 0}.wtd-date b{font-size:14px}",
      "  .wtd-tm{grid-template-columns:minmax(0,1fr) auto;row-gap:4px;column-gap:8px}.wtd-tm .s.h{grid-row:1;grid-column:1;flex-direction:row-reverse;justify-content:flex-end;text-align:left}.wtd-tm .s.a{grid-row:2;grid-column:1}.wtd-tm .wtd-sc{grid-row:1/span 2;grid-column:2}.wtd-sub{text-align:left}.wtd-fb{justify-content:flex-start;margin-left:40px}",
"  .wtd-tm{gap:6px}.wtd-tm .s{font-size:13px;gap:5px}.wtd-tm .s>a:not(.nm),.wtd-tm .s .wcnl-ta{width:20px!important;height:20px!important;font-size:8px!important}.wtd-sc{font-size:12px;padding:3px 8px}.wtd-res{width:20px;height:20px}.wtd-sub{font-size:11px}",
      "}",
      ".wts-card .wtd-head h2{font-size:20px}.wts-list{display:grid;gap:8px}",
      ".wts-row{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;background:transparent;color:inherit;font:inherit;cursor:pointer;transition:border-color .15s,box-shadow .15s}",
      ".wts-row:hover:not(.plain){border-color:#c9a227;box-shadow:0 6px 16px rgba(10,31,68,.1)}.wts-row.plain{cursor:default}.wts-row.plain .wts-go{display:none}",
      ".wts-pic{flex:none;border-radius:50%;overflow:hidden;background:#0a1f44;color:#c9a227;font-weight:800;display:grid;place-items:center;box-shadow:0 0 0 2px #c9a227}.wts-pic img{width:100%;height:100%;object-fit:cover}",
      ".wts-info{display:grid;min-width:0;flex:1}.wts-info b{font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wts-r{font-size:13px;font-weight:700;color:#9a7b12}.wts-info small{font-size:12px;color:#64748b}",
      ".wts-go svg{width:18px;height:18px;transform:rotate(-90deg);color:#94a3b8;display:block}",
      ".wts-ov{position:fixed;inset:0;z-index:1000;background:rgba(2,6,23,.6);display:grid;place-items:center;padding:16px}",
      ".wts-dlg{position:relative;width:min(520px,100%);max-height:calc(var(--wvh,1vh)*90);overflow:auto;background:#fff;color:#0f172a;border-radius:18px;border-top:5px solid #c9a227;padding:22px;display:grid;gap:14px;box-shadow:0 30px 60px rgba(0,0,0,.35)}",
      ".wts-x{position:absolute;top:10px;right:10px;width:34px;height:34px;border-radius:50%;border:0;background:rgba(100,116,139,.12);color:inherit;cursor:pointer;display:grid;place-items:center}.wts-x svg{width:18px;height:18px}",
      ".wts-top{display:flex;gap:16px;align-items:center}.wts-tt{display:grid;gap:2px;min-width:0}.wts-tt small{font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:.08em}.wts-tt h3{margin:0;font-size:22px;font-weight:800}",
      ".wts-role{justify-self:start;background:#0a1f44;color:#e9c84a;border-radius:999px;padding:3px 12px;font-size:13px;font-weight:700}",
      ".wts-facts{display:grid;gap:8px;margin:0;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}.wts-facts div{border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px}.wts-facts dt{font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:.06em}.wts-facts dd{margin:2px 0 0;font-weight:600;font-size:14px}",
      ".wts-bio{margin:0;line-height:1.6;font-size:15px;white-space:pre-line}",
      ".wts-ct{display:flex;flex-wrap:wrap;gap:8px}.wts-ct a{display:inline-flex;align-items:center;gap:6px;border:1px solid #e2e8f0;border-radius:999px;padding:6px 12px;color:inherit;font-size:13px;word-break:break-all}.wts-ct svg{width:15px;height:15px;color:#9a7b12;flex:none}",
      "@media (max-width:640px){.wts-row{padding:8px 10px;gap:10px}.wts-info b{font-size:14px}.wts-dlg{padding:18px}.wts-top{flex-direction:column;text-align:center}.wts-tt{justify-items:center}.wts-role{justify-self:center}}",
      "html.dark .wts-row,html.dark .wts-facts div,html.dark .wts-ct a{border-color:#1e293b}html.dark .wts-dlg{background:#0f172a;color:#e2e8f0}html.dark .wts-r,html.dark .wts-ct svg{color:#e6c65a}html.dark .wts-role{background:#c9a227;color:#0a1f44}",
      "html.dark .wtd-card{background:#0f172a;border-color:#1e293b}html.dark .wtd-p,html.dark .wtd-fx,html.dark .wtd-chip,html.dark .wtd-tab,html.dark .wtd-sel{border-color:#1e293b}",
      "html.dark .wtd-chip.on,html.dark .wtd-tab.on{background:#c9a227;border-color:#c9a227;color:#0a1f44}html.dark .wtd-chip.on b,html.dark .wtd-tab.on b{background:#0a1f44;color:#fff}",
      "html.dark .wtd-n{background:#c9a227;color:#0a1f44}html.dark .wtd-gh,html.dark .wtd-mc{color:#e6c65a}html.dark .wtd-date{background:rgba(255,255,255,.06)}html.dark .wtd-sc{background:#c9a227;color:#0a1f44}html.dark .wtd-sc.up{background:#1e293b;color:#e2e8f0}",
      "html.dark .wtd-btn{background:#c9a227;color:#0a1f44}html.dark .wtd-btn.ghost{background:transparent;color:#e2e8f0;border-color:#334155}html.dark .wtd-x{border-color:#1e293b}html.dark .wtd-no{border-color:#0f172a}"
    ].join("\n");
    document.head.appendChild(s);
  }
})();
