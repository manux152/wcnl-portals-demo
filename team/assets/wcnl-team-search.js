/*!
 * WCNL team portal search (added 2026-12-13).
 * The search button in the team portal header opens this panel. It searches, as you type:
 *   - this portal's pages (Home, About, Fixtures, Squad, News, Gallery)
 *   - this team's squad (opens the player's page on the main site)
 *   - this team's fixtures and results (opens Fixtures)
 *   - this team's news
 *   - every club in the league (opens that club's portal)
 * Data: /api/team_logos.php, /api/players.php?team_id=, /api/player_profile.php?action=list,
 *       /api/fixtures.php?team_id=, /api/news.php?action=list&team_id= (all on the team portal's own api).
 * Shortcut: "/" or Ctrl/Cmd+K opens it, Esc closes, arrow keys + Enter pick a result.
 */
(function () {
  var W = (window.WCNL = window.WCNL || {});
  var CFG = window.WNCL_CONFIG || {};
  function base() { return (window.__WCNL_BASENAME || "").replace(/\/+$/, ""); }
  function mainBase() { return String(CFG.MAIN_SITE_BASE || "https://westcnl.com").replace(/\/+$/, ""); }
  function portalBase() { return String(CFG.TEAM_PORTAL_BASE || location.origin).replace(/\/+$/, ""); }
  function slug() { return (location.pathname.slice(base().length).split("/").filter(Boolean)[0] || "").toLowerCase(); }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim(); }
  function api(p) { return fetch("/api/" + p, { headers: { Accept: "application/json" } }).then(function (r) { return r.json(); }).then(function (j) { return (j && j.data) || []; }).catch(function () { return []; }); }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function go(href, internal) {
    close();
    if (internal && W.navigate) { W.navigate(internal); return; }
    location.href = href;
  }

  var dataP = null, dataSlug = "";
  function loadData() {
    var s = slug();
    if (dataP && dataSlug === s) return dataP;
    dataSlug = s;
    dataP = api("team_logos.php").then(function (teams) {
      var me = teams.filter(function (t) { return t.slug === s; })[0] || null;
      var id = me ? me.id : 0;
      return Promise.all([
        id ? api("players.php?action=list&team_id=" + id) : Promise.resolve([]),
        id ? api("fixtures.php?team_id=" + id) : Promise.resolve([]),
        id ? api("news.php?action=list&team_id=" + id) : Promise.resolve([]),
        api("player_profile.php?action=list")
      ]).then(function (r) {
        var profiles = {}; (r[3] || []).forEach(function (p) { profiles[norm(p.name)] = p; });
        return { teams: teams, me: me, squad: r[0] || [], fixtures: r[1] || [], news: r[2] || [], profiles: profiles };
      });
    });
    return dataP;
  }

  var PAGES = [["Home", ""], ["About", "/about"], ["Fixtures & Results", "/fixtures"], ["Squad", "/squad"], ["News", "/news"], ["Gallery", "/gallery"]];
  function score(text, q) {
    var t = norm(text); if (!q) return 0; if (!t) return -1;
    if (t === q) return 100; if (t.indexOf(q) === 0) return 80;
    var words = q.split(" "), hit = 0;
    words.forEach(function (w) { if (t.indexOf(w) >= 0) hit++; });
    return hit === words.length ? 60 - Math.min(20, t.indexOf(words[0])) : hit ? 20 * hit / words.length : -1;
  }
  function pName(p) { return p.name || [p.first_name || p.firstName, p.last_name || p.lastName].filter(Boolean).join(" "); }
  function fxText(f) {
    var h = f.homeTeam && f.homeTeam.name || f.home_team_name || "", a = f.awayTeam && f.awayTeam.name || f.away_team_name || "";
    var sc = f.homeScore != null && f.awayScore != null ? f.homeScore + " – " + f.awayScore : "vs";
    return { title: h + " " + sc + " " + a, h: h, a: a, date: f.date || f.fixture_date || "" };
  }
  function fmtDate(d) { if (!d) return ""; var x = new Date(String(d).slice(0, 10) + "T12:00:00"); return isNaN(x) ? d : x.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }); }

  function results(d, q) {
    var s = slug(), groups = [];
    function add(title, items) { if (items.length) groups.push({ title: title, items: items }); }
    var pg = PAGES.map(function (p) { return { sc: q ? score(p[0], q) : 1, label: p[0], sub: "Page", internal: "/" + s + p[1] }; })
      .filter(function (x) { return x.sc > 0; }).sort(function (a, b) { return b.sc - a.sc; });
    add("Pages", pg.slice(0, q ? 4 : 6));
    if (!q) return groups;
    add("Squad", d.squad.map(function (p) {
      var n = pName(p), prof = d.profiles[norm(n)], pid = (prof && prof.id) || p.id;
      return { sc: Math.max(score(n, q), score(p.position, q) - 10), label: n, sub: [p.position, p.jersey_number || p.number ? "#" + (p.jersey_number || p.number) : ""].filter(Boolean).join(" · "),
               href: mainBase() + "/player/" + pid, avatar: n };
    }).filter(function (x) { return x.sc > 0; }).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 6));
    add("Matches", d.fixtures.map(function (f) {
      var t = fxText(f); return { sc: Math.max(score(t.h, q), score(t.a, q), score(f.venue, q) - 10, score(f.division || f.competition, q) - 10), label: t.title, sub: fmtDate(t.date) + (f.venue ? " · " + f.venue : ""), internal: "/" + s + "/fixtures" };
    }).filter(function (x) { return x.sc > 0; }).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 5));
    add("News", d.news.map(function (n) {
      return { sc: Math.max(score(n.title, q), score(n.excerpt, q) - 15), label: n.title, sub: fmtDate(n.date || n.created_at), internal: "/" + s + "/news/" + n.id };
    }).filter(function (x) { return x.sc > 0; }).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 4));
    add("Clubs", d.teams.map(function (t) {
      return { sc: score(t.name, q), label: t.name, sub: t.slug === s ? "This club" : "Team portal", href: portalBase() + "/" + t.slug, logo: t.logo, team: t.name };
    }).filter(function (x) { return x.sc > 0; }).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 6));
    return groups;
  }

  var css = [
    ".wts-ov{position:fixed;inset:0;z-index:200;background:rgba(10,15,30,.55);backdrop-filter:blur(3px);display:flex;justify-content:center;align-items:flex-start;padding:min(calc(var(--wvh,1vh)*12),90px) 14px 14px;animation:wtsIn .15s ease}",
    "@keyframes wtsIn{from{opacity:0}to{opacity:1}}",
    ".wts-box{width:100%;max-width:620px;max-height:calc(calc(var(--wvh,1vh)*100) - 120px);display:flex;flex-direction:column;background:#fff;color:#0f172a;border-radius:16px;box-shadow:0 24px 60px rgba(0,0,0,.3);overflow:hidden;border-top:4px solid #c9a227}",
    ".wts-in{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid #e5e7eb}",
    ".wts-in svg{flex:none;color:#64748b}.wts-in input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:inherit;font:inherit;font-size:17px}",
    ".wts-x{border:0;background:#f1f5f9;color:#334155;border-radius:8px;padding:4px 9px;font-size:12px;font-weight:600;cursor:pointer}",
    ".wts-list{overflow:auto;padding:6px 0 10px}",
    ".wts-g{padding:10px 16px 4px;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#64748b}",
    ".wts-it{display:flex;align-items:center;gap:12px;width:100%;padding:9px 16px;border:0;background:transparent;color:inherit;text-align:left;cursor:pointer;font:inherit}",
    ".wts-it:hover,.wts-it.on{background:#f1f5f9}.wts-it.on{box-shadow:inset 3px 0 0 #c9a227}",
    ".wts-ic{flex:none;width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#0a1f44;color:#e9c84a;font-size:12px;font-weight:800;overflow:hidden}",
    ".wts-ic img{width:100%;height:100%;object-fit:contain;background:#fff}",
    ".wts-t{display:flex;flex-direction:column;min-width:0}.wts-t b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wts-t small{color:#64748b;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".wts-empty{padding:22px 16px;color:#64748b;text-align:center}",
    ".wts-foot{display:flex;gap:14px;justify-content:flex-end;padding:8px 16px;border-top:1px solid #e5e7eb;font-size:12px;color:#64748b}.wts-foot kbd{font:inherit;font-size:11px;padding:1px 5px;border:1px solid #cbd5e1;border-radius:4px}",
    "html.dark .wts-box{background:#0f172a;color:#e5e7eb}html.dark .wts-in,html.dark .wts-foot{border-color:#1f2937}html.dark .wts-it:hover,html.dark .wts-it.on{background:#1e293b}",
    "html.dark .wts-x{background:#1e293b;color:#cbd5e1}html.dark .wts-ic{background:#c9a227;color:#0a1f44}",
    "@media(max-width:640px){.wts-ov{padding:10px}.wts-box{max-height:calc(calc(var(--wvh,1vh)*100) - 20px)}.wts-foot{display:none}}"
  ].join("\n");
  var ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';
  W.teamSearchIcon = ICON;

  var ov = null, lastFocus = null;
  function close() { if (!ov) return; ov.remove(); ov = null; document.documentElement.style.overflow = ""; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  W.openTeamSearch = function () {
    if (ov) return;
    if (!document.getElementById("wts-css")) { var st = document.createElement("style"); st.id = "wts-css"; st.textContent = css; document.head.appendChild(st); }
    lastFocus = document.activeElement;
    var input = el("input", { type: "search", placeholder: "Search players, matches, news, clubs…", "aria-label": "Search", autocomplete: "off" });
    var list = el("div", { class: "wts-list", role: "listbox" }, [el("p", { class: "wts-empty", text: "Loading…" })]);
    var box = el("div", { class: "wts-box", role: "dialog", "aria-modal": "true", "aria-label": "Search this team portal" }, [
      el("div", { class: "wts-in" }, [el("span", { html: ICON }), input, el("button", { type: "button", class: "wts-x", text: "Esc", "aria-label": "Close search", onclick: close })]),
      list,
      el("div", { class: "wts-foot" }, [el("span", null, [el("kbd", { text: "↑" }), " ", el("kbd", { text: "↓" }), " to move"]), el("span", null, [el("kbd", { text: "Enter" }), " to open"]), el("span", null, [el("kbd", { text: "Esc" }), " to close"])])]);
    ov = el("div", { class: "wts-ov", onclick: function (e) { if (e.target === ov) close(); } }, [box]);
    document.body.appendChild(ov); document.documentElement.style.overflow = "hidden";
    setTimeout(function () { input.focus(); }, 20);
    var data = null, items = [], cur = 0;
    function draw() {
      var q = norm(input.value);
      list.innerHTML = ""; items = [];
      if (!data) { list.appendChild(el("p", { class: "wts-empty", text: "Loading…" })); return; }
      var gs = results(data, q);
      if (!gs.length || (q && gs.length === 1 && gs[0].title === "Pages" && !gs[0].items.length)) { list.appendChild(el("p", { class: "wts-empty", text: "No results for “" + input.value.trim() + "”." })); return; }
      gs.forEach(function (g) {
        list.appendChild(el("div", { class: "wts-g", text: g.title }));
        g.items.forEach(function (it) {
          var ic = el("span", { class: "wts-ic" });
          if (it.team && W.teamAvatarEl) { ic.style.background = "transparent"; ic.appendChild(W.teamAvatarEl(it.team, it.logo, 34)); }
          else if (it.logo) ic.appendChild(el("img", { src: it.logo, alt: "" }));
          else if (it.avatar && W.avatarEl) { ic.style.background = "transparent"; ic.appendChild(W.avatarEl(it.avatar, null, null, 34)); }
          else ic.innerHTML = g.title === "Pages" ? "→" : g.title === "Matches" ? "⚽" : g.title === "News" ? "📰" : String(it.label).slice(0, 2).toUpperCase();
          var b = el("button", { type: "button", class: "wts-it", role: "option", onclick: function () { go(it.href || base() + it.internal, it.href ? null : it.internal); },
            onmouseenter: function () { cur = items.indexOf(b); mark(); } }, [ic, el("span", { class: "wts-t" }, [el("b", { text: it.label }), it.sub ? el("small", { text: it.sub }) : null])]);
          items.push(b); list.appendChild(b);
        });
      });
      cur = 0; mark();
    }
    function mark() { items.forEach(function (b, i) { b.classList.toggle("on", i === cur); b.setAttribute("aria-selected", i === cur ? "true" : "false"); }); if (items[cur]) items[cur].scrollIntoView({ block: "nearest" }); }
    input.addEventListener("input", draw);
    box.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); if (items.length) { cur = (cur + 1) % items.length; mark(); } }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (items.length) { cur = (cur - 1 + items.length) % items.length; mark(); } }
      else if (e.key === "Enter" && items[cur]) { e.preventDefault(); items[cur].click(); }
    });
    loadData().then(function (d) { data = d; if (ov) draw(); });
  };
  document.addEventListener("keydown", function (e) {
    if (ov) return;
    var t = e.target, typing = t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName));
    if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) { e.preventDefault(); W.openTeamSearch(); }
  });
})();
