/*!
 * WCNL main-site search with instant results (added 2026-12-14).
 * Takes over the header Search dialog: as people type it shows grouped results
 * (players, teams, matches, news, transfers, pages), completes the word they are typing
 * (grey text, Tab or → accepts it), remembers recent searches and offers popular picks
 * when the box is empty. Arrow keys + Enter pick a result, Esc closes.
 * Data: /api/team_logos.php, /api/player_profile.php?action=list, /api/fixtures.php,
 *       /api/news.php?action=list, /api/transfers.php?action=list (all public, read-only).
 */
(function () {
  var W = (window.WCNL = window.WCNL || {});
  var API = ["/api", "/public-portal/api"];
  var RECENT_KEY = "wcnl:recentSearches";
  function base() { return (window.__WCNL_BASENAME || "").replace(/\/+$/, ""); }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim(); }
  function api(path) {
    var i = 0;
    function next() {
      if (i >= API.length) return Promise.resolve(null);
      return fetch(API[i++] + path, { headers: { Accept: "application/json" } }).then(function (r) {
        if (!r.ok) return next();
        return r.json();
      }, next).catch(function () { return null; });
    }
    return next();
  }
  // Site automations: a visit nudges the server (at most every 5 minutes per browser); the server decides if anything is due.
  (function autoTick() {
    try { var k = "wcnl:autoTick", last = +localStorage.getItem(k) || 0; if (Date.now() - last < 5 * 60000) return; localStorage.setItem(k, String(Date.now())); } catch (e) { return; }
    setTimeout(function () { fetch("/api/automations_tick.php", { method: "POST", keepalive: true }).catch(function () {}); }, 6000);
  })();
  function list(j) { var d = j && (j.data !== undefined ? j.data : j); return Array.isArray(d) ? d : (d && Array.isArray(d.moves) ? d.moves : []); }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "style" && typeof v === "object") { for (var s in v) n.style.setProperty(s, v[s]); }
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function svg(d, size) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", size || 16); s.setAttribute("height", size || 16);
    s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "2"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round");
    var p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", d); s.appendChild(p); return s;
  }
  var IC = {
    search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3",
    clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
    page: "M6 3h9l4 4v14H6zM14 3v5h5",
    arrow: "M5 12h14M13 6l6 6-6 6",
    news: "M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5",
    swap: "M7 7h13l-4-4M17 17H4l4 4",
    ball: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7l4 3-1.5 4.5h-5L8 10z",
    x: "M18 6 6 18M6 6l12 12"
  };
  function initials(n) { return String(n || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join("").toUpperCase(); }
  function pic(src, name, round) {
    var b = el("span", { class: "wss-pic" + (round ? " round" : "") }, [el("span", { text: initials(name) })]);
    if (src) b.appendChild(el("img", { src: src, alt: "", onerror: function () { this.remove(); } }));
    return b;
  }
  function fmtDate(d) {
    if (!d) return ""; var t = new Date(String(d).slice(0, 10) + "T12:00:00"); if (isNaN(t)) return "";
    return t.toLocaleDateString(undefined, { day: "numeric", month: "short", year: t.getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
  }

  // ---------- pages ----------
  var PAGES = [
    ["Home", "/", "home main start"], ["About the league", "/about", "about mission history who we are"],
    ["Fixtures & results", "/fixtures", "fixtures results matches games schedule scores calendar"],
    ["Standings", "/standings", "standings table league table ranking points position"],
    ["Road to the Final", "/road-to-final", "road to the final bracket cup knockout groups"],
    ["Teams", "/teams", "teams clubs squads"], ["News", "/news", "news stories articles"],
    ["Transfer Centre", "/news?tab=transfers", "transfer centre transfers signings loans arrivals window moves"],
    ["Highlights", "/highlights", "highlights videos goals clips"], ["Fan Vote", "/fan-vote", "fan vote mvp player of the match voting"],
    ["Player Registration", "/player-registration", "player registration register join sign up new player squad"],
    ["Community", "/community", "community outreach programmes volunteers"], ["Gallery", "/gallery", "gallery photos pictures"],
    ["Statistics", "/statistics", "statistics stats top scorers assists clean sheets"], ["Contact", "/contact", "contact email phone address"],
    ["Privacy Policy", "/privacy", "privacy policy data"], ["Terms of Service", "/terms", "terms of service"]
  ];

  // ---------- data ----------
  var dataP = null;
  function load() {
    if (dataP) return dataP;
    dataP = Promise.all([
      api("/team_logos.php"), api("/player_profile.php?action=list"),
      api("/fixtures.php?action=list&type=upcoming"), api("/fixtures.php?action=list&type=results&limit=200"),
      api("/news.php?action=list&limit=60"), api("/transfers.php?action=list")
    ]).then(function (r) {
      var items = [];
      var hidden = W.isPageHidden || function () { return false; };
      PAGES.forEach(function (p) { if (!hidden(p[1].split("?")[0])) items.push({ kind: "page", name: p[0], kw: p[2], href: p[1] }); });
      var teamLogo = {};
      list(r[0]).forEach(function (t) {
        if (!t || !t.name) return; teamLogo[t.id] = t.logo || t.logo_url || "";
        if (hidden("/teams")) return;
        items.push({ kind: "team", name: t.name, kw: t.short_name || t.shortName || "", logo: teamLogo[t.id],
          href: W.teamPortalUrl ? W.teamPortalUrl(t.name) : "/team/" + (t.slug || norm(t.name).replace(/ /g, "-")) });
      });
      list(r[1]).forEach(function (p) {
        if (!p || !p.name) return;
        items.push({ kind: "player", id: p.id, name: p.name, kw: (p.position || "") + " " + (p.teamName || p.team_name || ""), sub: [p.position, p.teamName || p.team_name].filter(Boolean).join(" · "),
          photo: p.photo || p.photo_url || "", teamLogo: teamLogo[p.teamId || p.team_id] || "", href: W.playerUrl ? W.playerUrl(p.id, p.name) : "/player/" + p.id });
      });
      var seen = {};
      list(r[2]).concat(list(r[3])).forEach(function (f) {
        if (!f || seen[f.id]) return; seen[f.id] = 1;
        var h = (f.homeTeam && f.homeTeam.name) || f.home_team_name, a = (f.awayTeam && f.awayTeam.name) || f.away_team_name;
        if (!h || !a) return;
        var done = /complet|finish|ft|played/i.test(f.status || "") && f.homeScore != null;
        items.push({ kind: "match", f: f, name: h + " vs " + a, kw: (f.division || f.division_name || "") + " " + (f.venue || ""),
          home: h, away: a, hl: (f.homeTeam && f.homeTeam.logo) || f.home_team_logo || "", al: (f.awayTeam && f.awayTeam.logo) || f.away_team_logo || "",
          score: done ? (f.homeScore + " – " + f.awayScore) : String(f.time || f.fixture_time || "").slice(0, 5),
          done: done, date: f.date || f.fixture_date, sub: [fmtDate(f.date || f.fixture_date), f.division || f.division_name].filter(Boolean).join(" · "), href: "/fixtures" });
      });
      if (!hidden("/news")) list(r[4]).forEach(function (n) {
        if (!n || !n.title) return;
        items.push({ kind: "news", name: n.title, kw: (n.category || "") + " " + (n.excerpt || ""), img: n.image || n.featured_image || "",
          sub: [String(n.category || "News").replace(/^./, function (c) { return c.toUpperCase(); }), fmtDate(n.published_at || n.date)].filter(Boolean).join(" · "), href: "/news/" + n.id });
      });
      if (!hidden("/news")) list(r[5]).forEach(function (m) {
        if (!m || !m.player) return;
        var fr = (m.from && m.from.name) || "", to = (m.to && m.to.name) || "";
        items.push({ kind: "transfer", name: m.player, kw: fr + " " + to + " " + (m.type || ""), photo: m.photo || "",
          sub: (fr ? fr + " → " : "") + to + (m.status === "pending" ? " · awaiting clearance" : ""), href: "/news?tab=transfers" });
      });
      items.forEach(function (it) { it.href = rel(it.href); });
      items.forEach(function (it) { it.n = norm(it.name); it.k = norm(it.kw); it.words = it.n.split(" "); });
      return items;
    });
    return dataP;
  }

  var KINDS = [["all", "All"], ["player", "Players"], ["team", "Teams"], ["match", "Matches"], ["news", "News"], ["transfer", "Transfers"], ["page", "Pages"]];
  var LABEL = { player: "Players", team: "Teams", match: "Matches", news: "News", transfer: "Transfers", page: "Pages" };
  var LIMIT = { player: 5, team: 5, match: 4, news: 4, transfer: 3, page: 4 };

  function score(it, q, toks) {
    var s = 0;
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i], hit = 0;
      if (it.n.indexOf(t) === 0) hit = 60;
      else if (it.words.some(function (w) { return w.indexOf(t) === 0; })) hit = 40;
      else if (it.n.indexOf(t) >= 0) hit = 22;
      else if (it.k && (" " + it.k).indexOf(" " + t) >= 0) hit = 12;
      if (!hit) return 0;
      s += hit;
    }
    if (it.n === q) s += 80; else if (it.n.indexOf(q) === 0) s += 40;
    s += { team: 8, player: 6, page: 5, transfer: 3, news: 2, match: 0 }[it.kind] || 0;
    return s - it.n.length * 0.05;
  }
  function search(items, q, kind) {
    var toks = q.split(" ").filter(Boolean), out = [];
    items.forEach(function (it) { if (kind !== "all" && it.kind !== kind) return; var s = score(it, q, toks); if (s > 0) out.push([s, it]); });
    out.sort(function (a, b) { return b[0] - a[0]; });
    return out.map(function (x) { return x[1]; });
  }
  // Text to finish the word being typed: the best result whose name (or one of its words) starts with the query.
  var ghostFull = "";
  function completion(results, raw) {
    ghostFull = "";
    var q = raw.replace(/^\s+/, ""); if (!q || /\s$/.test(raw)) return "";
    var nq = q.toLowerCase(), pref = results.filter(function (r) { return r.kind !== "match" && r.kind !== "news"; }).concat(results);
    for (var i = 0; i < Math.min(pref.length, 16); i++) {
      var name = pref[i].name;
      if (name.toLowerCase().indexOf(nq) === 0 && name.length > q.length) { ghostFull = raw.replace(/^\s+/, "").length === q.length ? name : q + name.slice(q.length); return name.slice(q.length); }
    }
    var last = q.split(/\s+/).pop().toLowerCase(); if (last.length < 2) return "";
    for (var j = 0; j < Math.min(results.length, 12); j++) {
      var ws = results[j].name.split(/\s+/);
      for (var k = 0; k < ws.length; k++) if (ws[k].toLowerCase().indexOf(last) === 0 && ws[k].length > last.length) { ghostFull = q.slice(0, q.length - last.length) + ws[k]; return ws[k].slice(last.length); }
    }
    return "";
  }
  function mark(text, q) {
    var frag = document.createDocumentFragment(), toks = norm(q).split(" ").filter(Boolean), low = text.toLowerCase(), ranges = [];
    toks.forEach(function (t) { var re = new RegExp("(^|[^a-z0-9])(" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi"), m; while ((m = re.exec(low))) ranges.push([m.index + m[1].length, m.index + m[1].length + t.length]); });
    ranges.sort(function (a, b) { return a[0] - b[0]; });
    var pos = 0;
    ranges.forEach(function (r) { if (r[0] < pos) return; frag.appendChild(document.createTextNode(text.slice(pos, r[0]))); frag.appendChild(el("mark", { text: text.slice(r[0], r[1]) })); pos = r[1]; });
    frag.appendChild(document.createTextNode(text.slice(pos)));
    return frag;
  }
  function recent() { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]").slice(0, 6); } catch (e) { return []; } }
  function remember(q) { q = String(q || "").trim(); if (q.length < 2) return; var r = recent().filter(function (x) { return x.toLowerCase() !== q.toLowerCase(); }); r.unshift(q); try { localStorage.setItem(RECENT_KEY, JSON.stringify(r.slice(0, 6))); } catch (e) {} }

  function rel(h) {
    h = String(h || "/");
    if (/^https?:/i.test(h)) { if (h.indexOf(location.origin + "/") !== 0) return h; h = h.slice(location.origin.length); }
    var b = base(); if (b && (h === b || h.indexOf(b + "/") === 0)) return h.slice(b.length) || "/";
    if (b && h.charAt(0) === "/" && /^\/[^/]+\/(team|admin|coach)\//.test(h) && h.indexOf(b.split("/").slice(0, 2).join("/") + "/") === 0) return location.origin + h; // another app on this site (demo)
    return h;
  }
  function go(href, closeDlg) {
    closeDlg();
    if (/^https?:/i.test(href)) { location.href = href; return; }
    if (W.navigate) W.navigate(href); else location.href = base() + href;
  }

  // ---------- UI ----------
  function mount(dialog, oldInput) {
    if (dialog.querySelector(".wss")) return;
    injectCss();
    var form = oldInput.closest("form"), oldRes = form && form.nextElementSibling;
    if (form) form.style.display = "none"; if (oldRes) oldRes.style.display = "none";
    dialog.classList.add("wss-dialog");
    var desc = dialog.querySelector("p"); if (desc && /search for/i.test(desc.textContent)) desc.textContent = "Players, teams, matches, news, transfers and pages. Results appear as you type.";
    var closeDlg = function () { var x = dialog.querySelector("button[aria-label='Close'], button > .sr-only"); if (x) (x.closest("button") || x).click(); else document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); };

    var kind = "all", items = [], results = [], flat = [], on = -1, ghostTail = "";
    var inp = el("input", { type: "search", class: "wss-in", placeholder: "Search players, teams, matches, news…", autocomplete: "off", spellcheck: "false", "aria-autocomplete": "both", "aria-controls": "wss-list", role: "combobox", "aria-expanded": "true", "data-wcnl-nosuggest": "1" });
    var ghost = el("div", { class: "wss-ghost", "aria-hidden": "true" }, [el("span", { class: "typed" }), el("span", { class: "tail" })]);
    var clr = el("button", { type: "button", class: "wss-clr", "aria-label": "Clear search", onclick: function () { inp.value = ""; update(); inp.focus(); } }, [svg(IC.x, 14)]);
    var tabHint = el("span", { class: "wss-tab", text: "Tab" });
    var field = el("div", { class: "wss-field" }, [svg(IC.search, 18), el("div", { class: "wss-iw" }, [ghost, inp]), tabHint, clr]);
    var chips = el("div", { class: "wss-chips", role: "tablist" });
    var body = el("div", { class: "wss-body", id: "wss-list", role: "listbox" });
    var foot = el("div", { class: "wss-foot" }, [el("span", {}, [el("kbd", { text: "↑" }), el("kbd", { text: "↓" }), " to move"]), el("span", {}, [el("kbd", { text: "Enter" }), " to open"]), el("span", {}, [el("kbd", { text: "Tab" }), " to complete"]), el("span", {}, [el("kbd", { text: "Esc" }), " to close"])]);
    var root = el("div", { class: "wss" }, [field, chips, body, foot]);
    if (form) form.parentNode.insertBefore(root, form); else dialog.appendChild(root);

    function drawChips(counts) {
      chips.textContent = "";
      KINDS.forEach(function (k) {
        var c = k[0] === "all" ? null : counts && counts[k[0]];
        if (counts && k[0] !== "all" && !c && kind !== k[0]) return;
        chips.appendChild(el("button", { type: "button", role: "tab", class: "wss-chip" + (kind === k[0] ? " on" : ""), "aria-selected": kind === k[0] ? "true" : "false",
          onclick: function () { kind = k[0]; update(); inp.focus(); } }, [k[1], c ? el("b", { text: String(c) }) : null]));
      });
    }
    function row(it, q) {
      var lead, right = null;
      if (it.kind === "player") lead = pic(it.photo, it.name, true);
      else if (it.kind === "team") lead = pic(it.logo, it.name, false);
      else if (it.kind === "transfer") lead = pic(it.photo, it.name, true);
      else if (it.kind === "news") { lead = el("span", { class: "wss-pic news" }, [svg(IC.news, 16)]); if (it.img) lead.appendChild(el("img", { src: it.img, alt: "", onerror: function () { this.remove(); } })); }
      else if (it.kind === "page") lead = el("span", { class: "wss-pic page" }, [svg(IC.page, 16)]);
      else lead = el("span", { class: "wss-pic match" }, [svg(IC.ball, 16)]);
      var title;
      if (it.kind === "match") {
        title = el("span", { class: "wss-mt" }, [pic(it.hl, it.home), el("span", { class: "nm" }, [mark(it.home, q)]), el("span", { class: "wss-sc" + (it.done ? " ft" : ""), text: it.score || "vs" }), el("span", { class: "nm" }, [mark(it.away, q)]), pic(it.al, it.away)]);
        lead = null;
      } else title = el("span", { class: "wss-t" }, [mark(it.name, q)]);
      if (it.kind === "transfer") right = el("span", { class: "wss-tag tr", text: "Transfer" });
      if (it.kind === "match") right = el("span", { class: "wss-tag" + (it.done ? "" : " up"), text: it.done ? "Result" : "Upcoming" });
      var b = el("a", { class: "wss-row k-" + it.kind, href: base() + (/^https?:/.test(it.href) ? "" : it.href), role: "option",
        onclick: function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); pick(it); } },
        [lead, el("span", { class: "wss-tx" }, [title, it.sub ? el("small", { text: it.sub }) : null]), right, el("span", { class: "wss-go" }, [svg(IC.arrow, 14)])]);
      if (/^https?:/.test(it.href)) b.setAttribute("href", it.href);
      b._it = it; flat.push(b); return b;
    }
    function pick(it) { remember(inp.value || it.name); go(it.href, closeDlg); }
    function setOn(i) {
      if (!flat.length) { on = -1; return; }
      on = (i + flat.length) % flat.length;
      flat.forEach(function (b, j) { b.classList.toggle("on", j === on); b.setAttribute("aria-selected", j === on ? "true" : "false"); });
      flat[on].scrollIntoView({ block: "nearest" });
    }
    function setGhost(tail) {
      ghostTail = tail || "";
      ghost.firstChild.textContent = inp.value; ghost.lastChild.textContent = ghostTail;
      tabHint.style.display = ghostTail ? "" : "none";
      clr.style.display = inp.value ? "" : "none";
    }
    function empty() {
      var r = recent();
      if (r.length) {
        body.appendChild(el("div", { class: "wss-h" }, [el("span", { text: "Recent searches" }), el("button", { type: "button", class: "wss-lnk", text: "Clear", onclick: function () { try { localStorage.removeItem(RECENT_KEY); } catch (e) {} update(); } })]));
        var wrap = el("div", { class: "wss-recent" });
        r.forEach(function (q) { wrap.appendChild(el("button", { type: "button", class: "wss-rc", onclick: function () { inp.value = q; update(); inp.focus(); } }, [svg(IC.clock, 13), q])); });
        body.appendChild(wrap);
      }
      var up = items.filter(function (i) { return i.kind === "match" && !i.done; }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }).slice(0, 3);
      if (up.length) { body.appendChild(el("div", { class: "wss-h" }, [el("span", { text: "Coming up" })])); up.forEach(function (it) { body.appendChild(row(it, "")); }); }
      var pages = items.filter(function (i) { return i.kind === "page" && /fixtures|standings|transfer|news|road/i.test(i.href); }).slice(0, 5);
      if (pages.length) {
        body.appendChild(el("div", { class: "wss-h" }, [el("span", { text: "Popular" })]));
        var w2 = el("div", { class: "wss-recent" });
        pages.forEach(function (p) { w2.appendChild(el("button", { type: "button", class: "wss-rc pop", onclick: function () { go(p.href, closeDlg); } }, [p.name])); });
        body.appendChild(w2);
      }
    }
    function update() {
      body.textContent = ""; flat = []; on = -1;
      var raw = inp.value, q = norm(raw);
      if (!items.length) { body.appendChild(el("div", { class: "wss-load" }, [el("span", { class: "sp" }), "Loading the league…"])); setGhost(""); drawChips(null); return; }
      if (!q) { setGhost(""); drawChips(null); empty(); return; }
      var all = search(items, q, "all"); results = kind === "all" ? all : all.filter(function (i) { return i.kind === kind; });
      var counts = {}; all.forEach(function (i) { counts[i.kind] = (counts[i.kind] || 0) + 1; });
      drawChips(counts);
      setGhost(completion(results, raw));
      if (!results.length) {
        body.appendChild(el("div", { class: "wss-none" }, [el("b", { text: "No matches for “" + raw.trim() + "”" }), el("span", { text: "Check the spelling, or try a team, a player's name or a page such as Fixtures." })]));
        return;
      }
      if (kind === "all") {
        var best = results[0];
        body.appendChild(el("div", { class: "wss-h" }, [el("span", { text: "Top result" })]));
        body.appendChild(row(best, raw)).classList.add("top");
        var order = [], firstAt = {};
        results.forEach(function (it, i) { if (it !== best && firstAt[it.kind] == null) { firstAt[it.kind] = i; order.push(it.kind); } });
        order.forEach(function (k) {
          var g = results.filter(function (i) { return i.kind === k && i !== best; }); if (!g.length) return;
          var lim = LIMIT[k];
          body.appendChild(el("div", { class: "wss-h" }, [el("span", { text: LABEL[k] }), g.length > lim ? el("button", { type: "button", class: "wss-lnk", text: "See all " + (g.length + (best.kind === k ? 1 : 0)), onclick: function () { kind = k; update(); inp.focus(); } }) : null]));
          g.slice(0, lim).forEach(function (it) { body.appendChild(row(it, raw)); });
        });
      } else {
        body.appendChild(el("div", { class: "wss-h" }, [el("span", { text: results.length + " " + LABEL[kind].toLowerCase() })]));
        results.slice(0, 40).forEach(function (it) { body.appendChild(row(it, raw)); });
      }
      setOn(0);
    }
    inp.addEventListener("input", update);
    inp.addEventListener("scroll", function () { ghost.scrollLeft = inp.scrollLeft; });
    inp.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); setOn(on + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setOn(on - 1); }
      else if ((e.key === "Tab" && !e.shiftKey) || (e.key === "ArrowRight" && inp.selectionStart === inp.value.length)) {
        if (ghostTail) { e.preventDefault(); inp.value = (ghostFull || inp.value + ghostTail) + " "; update(); }
      }
      else if (e.key === "Enter") { e.preventDefault(); if (on >= 0 && flat[on]) pick(flat[on]._it); }
    });
    update();
    setTimeout(function () { inp.focus(); }, 30);
    load().then(function (it) { items = it; if (document.body.contains(inp)) update(); });
  }

  function scan() {
    var ins = document.querySelectorAll('[role="dialog"] input[placeholder="Search..."]');
    for (var i = 0; i < ins.length; i++) { var d = ins[i].closest('[role="dialog"]'); if (d) mount(d, ins[i]); }
  }
  new MutationObserver(function () { scan(); }).observe(document.documentElement, { childList: true, subtree: true });
  // "/" or Ctrl/Cmd+K opens search from anywhere
  document.addEventListener("keydown", function (e) {
    var t = e.target, typing = t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName));
    if ((e.key === "/" && !typing) || ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K"))) {
      if (window.__wcnlNoHeaderSearch) return;
      var btn = document.querySelector('header button svg.lucide-search'); if (!btn) return;
      e.preventDefault(); (btn.closest("button")).click();
    }
  });
  W.siteSearchLoad = load;

  var styled = false;
  function injectCss() {
    if (styled) return; styled = true;
    var css = [
      ".wss-dialog{max-width:min(680px,calc(100vw - 24px))!important;width:100%!important;padding:20px 20px 14px!important;max-height:min(calc(var(--wvh,1vh)*86),760px);display:flex!important;flex-direction:column}",
      ".wss{display:flex;flex-direction:column;gap:10px;min-height:0;flex:1;margin-top:6px}",
      ".wss-field{display:flex;align-items:center;gap:10px;border:2px solid #0a1f44;border-radius:14px;padding:0 12px;background:#fff;color:#0a1f44;box-shadow:0 6px 18px rgba(10,31,68,.08)}",
      ".wss-field:focus-within{border-color:#c9a227;box-shadow:0 0 0 4px rgba(201,162,39,.18)}",
      ".wss-iw{position:relative;flex:1;min-width:0}",
      ".wss-in,.wss-ghost{font:inherit;font-size:16px;line-height:24px;padding:12px 0;letter-spacing:normal}",
      ".wss-in{position:relative;width:100%;border:0;outline:0;background:transparent;color:#0f172a;z-index:1}",
      ".wss-in::-webkit-search-cancel-button{display:none}",
      ".wss-ghost{position:absolute;inset:0;white-space:pre;overflow:hidden;pointer-events:none;color:transparent}",
      ".wss-ghost .tail{color:#94a3b8}",
      ".wss-tab{font-size:11px;font-weight:700;border:1px solid #cbd5e1;border-radius:6px;padding:2px 6px;color:#64748b}",
      ".wss-clr{border:0;background:#f1f5f9;color:#475569;border-radius:999px;width:26px;height:26px;display:grid;place-items:center;cursor:pointer;flex:none}",
      ".wss-chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}.wss-chips::-webkit-scrollbar{display:none}",
      ".wss-chip{flex:none;border:1px solid #e2e8f0;background:#fff;color:#334155;border-radius:999px;padding:5px 12px;font-size:13px;font-weight:600;cursor:pointer;display:inline-flex;gap:6px;align-items:center}",
      ".wss-chip b{font-size:11px;background:#f1f5f9;border-radius:999px;padding:0 6px;color:#475569}",
      ".wss-chip.on{background:#0a1f44;border-color:#0a1f44;color:#fff}.wss-chip.on b{background:#c9a227;color:#0a1f44}",
      ".wss-body{overflow-y:auto;min-height:120px;max-height:calc(var(--wvh,1vh)*56);margin:0 -6px;padding:0 6px;overscroll-behavior:contain}",
      ".wss-h{display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#9a7b12;margin:12px 4px 6px}",
      ".wss-lnk{border:0;background:none;color:#0a1f44;font-size:12px;font-weight:700;letter-spacing:0;text-transform:none;cursor:pointer}",
      ".wss-row{display:flex;align-items:center;gap:12px;padding:9px 10px;border-radius:12px;color:#0f172a;cursor:pointer;border:1px solid transparent}",
      ".wss-row:hover,.wss-row.on{background:#f8fafc;border-color:#e2e8f0}.wss-row.on{box-shadow:inset 3px 0 0 #c9a227}",
      ".wss-row.top{background:linear-gradient(90deg,rgba(201,162,39,.12),transparent);border-color:rgba(201,162,39,.35)}",
      ".wss-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}",
      ".wss-t{font-weight:700;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".wss-tx small{font-size:12px;color:#64748b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".wss mark{background:rgba(201,162,39,.28);color:inherit;border-radius:3px;padding:0 1px}",
      ".wss-pic{position:relative;flex:none;width:36px;height:36px;border-radius:10px;overflow:hidden;display:grid;place-items:center;background:linear-gradient(135deg,#0a1f44,#1d3d7a);color:#c9a227;font-size:12px;font-weight:800}",
      ".wss-pic.round{border-radius:50%}.wss-pic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}",
      ".wss-pic.page{background:#eef2ff;color:#3730a3}.wss-pic.news{background:#fef3c7;color:#92400e}.wss-pic.match{background:#dcfce7;color:#166534}",
      ".wss-mt{display:flex;align-items:center;gap:7px;min-width:0;font-weight:700;font-size:14px}",
      ".wss-mt .wss-pic{width:22px;height:22px;border-radius:50%;font-size:8px}.wss-mt .nm{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".wss-sc{flex:none;font-size:12px;font-weight:800;background:#f1f5f9;color:#334155;border-radius:999px;padding:2px 8px}.wss-sc.ft{background:#0a1f44;color:#fff}",
      ".wss-tag{flex:none;font-size:11px;font-weight:700;border-radius:999px;padding:2px 8px;background:#f1f5f9;color:#475569}.wss-tag.up{background:#dcfce7;color:#166534}.wss-tag.tr{background:#ede9fe;color:#5b21b6}",
      ".wss-go{color:#94a3b8;opacity:0;transition:opacity .15s,transform .15s}.wss-row:hover .wss-go,.wss-row.on .wss-go{opacity:1;transform:translateX(2px)}",
      ".wss-recent{display:flex;flex-wrap:wrap;gap:6px;padding:0 4px}",
      ".wss-rc{display:inline-flex;align-items:center;gap:6px;border:1px solid #e2e8f0;background:#fff;color:#334155;border-radius:999px;padding:5px 12px;font-size:13px;cursor:pointer}",
      ".wss-rc.pop{border-color:rgba(201,162,39,.5);background:rgba(201,162,39,.08);font-weight:600}",
      ".wss-none{display:flex;flex-direction:column;gap:4px;align-items:center;text-align:center;padding:28px 10px;color:#64748b}.wss-none b{color:#0f172a}",
      ".wss-load{display:flex;gap:10px;align-items:center;justify-content:center;padding:30px;color:#64748b}",
      ".wss-load .sp{width:16px;height:16px;border:2px solid #e2e8f0;border-top-color:#c9a227;border-radius:50%;animation:wssSpin .8s linear infinite}@keyframes wssSpin{to{transform:rotate(360deg)}}",
      ".wss-foot{display:flex;gap:14px;flex-wrap:wrap;font-size:11px;color:#94a3b8;border-top:1px solid #f1f5f9;padding-top:10px}",
      ".wss-foot kbd{font:inherit;font-weight:700;border:1px solid #e2e8f0;border-radius:5px;padding:0 5px;margin-right:2px;color:#64748b;background:#f8fafc}",
      "@media (max-width:640px){.wss-dialog{padding:16px 12px 10px!important;max-height:calc(var(--wvh,1vh)*92)}.wss-foot{display:none}.wss-tab{display:none!important}.wss-body{max-height:calc(var(--wvh,1vh)*62)}.wss-row{padding:8px}.wss-tag{display:none}.wss-mt{font-size:13px}}",
      "html.dark .wss-field{background:#0f172a;border-color:#334155;color:#e2e8f0}html.dark .wss-in{color:#f1f5f9}html.dark .wss-ghost .tail{color:#64748b}",
      "html.dark .wss-chip,html.dark .wss-rc{background:#0f172a;border-color:#334155;color:#cbd5e1}html.dark .wss-chip b{background:#1e293b;color:#cbd5e1}",
      "html.dark .wss-chip.on{background:#c9a227;border-color:#c9a227;color:#0a1f44}html.dark .wss-chip.on b{background:#0a1f44;color:#fff}",
      "html.dark .wss-row{color:#e2e8f0}html.dark .wss-row:hover,html.dark .wss-row.on{background:#1e293b;border-color:#334155}",
      "html.dark .wss-h{color:#d4b24a}html.dark .wss-lnk{color:#e2e8f0}html.dark .wss-tx small{color:#94a3b8}html.dark .wss-none b{color:#f1f5f9}",
      "html.dark .wss-sc{background:#1e293b;color:#cbd5e1}html.dark .wss-sc.ft{background:#c9a227;color:#0a1f44}html.dark .wss-tag{background:#1e293b;color:#cbd5e1}",
      "html.dark .wss-clr{background:#1e293b;color:#cbd5e1}html.dark .wss-foot{border-color:#1e293b}html.dark .wss-foot kbd{background:#1e293b;border-color:#334155;color:#cbd5e1}"
    ].join("\n");
    var s = document.createElement("style"); s.setAttribute("data-wcnl", "site-search"); s.textContent = css; document.head.appendChild(s);
  }
})();
