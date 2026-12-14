/*!
 * WCNL News & Transfer Centre (added 2026-12-14), main site /news (and /news?tab=transfers).
 * Newsroom: masthead, live headline ticker, category chips with counts, search, lead story with "also today",
 * latest-stories grid with load more, "in case you missed it" rail and a transfer window widget.
 * Transfer Centre: window status + countdown, season numbers, move cards for every kind of move in a refugee
 * league (transfer, loan, new arrival, youth promotion, free agent, return, farewell when a player is resettled),
 * filters, a player-journey panel, and privacy-first rules (only consented moves; no origin, nationality or fees).
 * Data: /api/news.php and /api/transfers.php. Mounted by the patched News page chunk: WCNL.mountNews(el).
 */
(function () {
  var W = (window.WCNL = window.WCNL || {});
  var API = ["/api", "/public-portal/api"], apiBase = null;
  function req(path) {
    var list = apiBase ? [apiBase] : API, i = 0;
    return (function next() {
      if (i >= list.length) return Promise.reject(new Error("unavailable"));
      var base = list[i++];
      return fetch(base + path, { headers: { Accept: "application/json" } }).then(function (r) {
        return r.json().catch(function () { return null; }).then(function (j) { if (!j) throw { retry: true }; apiBase = base; if (!r.ok || j.success === false) throw new Error(j.message || "error"); return j.data; });
      }).catch(function (e) { if (e && e.retry || e instanceof TypeError) return next(); throw e; });
    })();
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k === "style" && typeof v === "object") { for (var s in v) n.style.setProperty(s, v[s]); }
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function base() { return (window.__WCNL_BASENAME || "").replace(/\/+$/, ""); }
  function go(path, e) { if (e && (e.metaKey || e.ctrlKey || e.button === 1)) return; if (e) e.preventDefault(); if (W.navigate) W.navigate(path); else location.href = base() + path; }
  function link(path, cls, kids, label) { return el("a", { class: cls, href: base() + path, "aria-label": label || null, onclick: function (e) { go(path, e); } }, kids); }
  function initials(n) { return String(n || "?").split(/\s+/).filter(Boolean).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase(); }
  function siteName() { var b = W.brand ? W.brand() : null; return (b && (b.site_name || b.name)) || "Western Conference"; }
  function pdate(s) { if (!s) return null; var d = new Date(String(s).replace(" ", "T")); return isNaN(d) ? null : d; }
  function fdate(s, long) { var d = pdate(s); return d ? d.toLocaleDateString(undefined, long ? { weekday: "long", day: "numeric", month: "long", year: "numeric" } : { day: "numeric", month: "short", year: "numeric" }) : ""; }
  function ago(s) {
    var d = pdate(s); if (!d) return ""; var m = Math.round((Date.now() - d) / 6e4);
    if (m < 1) return "Just now"; if (m < 60) return m + " min ago"; var h = Math.round(m / 60); if (h < 24) return h + "h ago"; var dd = Math.round(h / 24); if (dd < 7) return dd + (dd === 1 ? " day ago" : " days ago");
    return fdate(s);
  }
  function readMins(n) { var t = String(n.content || n.excerpt || "").replace(/<[^>]+>/g, " "); var w = t.split(/\s+/).filter(Boolean).length; return Math.max(1, Math.round(w / 220)); }
  function img(u) { u = String(u || "").trim(); if (!u) return ""; if (/^(https?:|data:|blob:|\/)/.test(u)) return u; return "/api/serve_media.php?file=" + encodeURIComponent(u) + "&section=general"; }

  var CATS = {
    news: ["News", "#1d4ed8", "M4 5h13a2 2 0 0 1 2 2v12H6a2 2 0 0 1-2-2zM19 9h1a1 1 0 0 1 1 1v8a1 1 0 0 1-2 0M8 9h7M8 13h7M8 17h4"],
    "match-report": ["Match report", "#15803d", "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4 3 2.2-1.1 3.6h-3.8L9 9.2zM12 7V3M15 9.2l4-1.4M13.9 12.8l2.4 3.4M10.1 12.8l-2.4 3.4M9 9.2 5 7.8"],
    transfer: ["Transfers", "#b45309", "M4 8h13l-3-3M20 16H7l3 3"],
    interview: ["Interview", "#7c3aed", "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3"],
    community: ["Community", "#0f766e", "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 3-5 6-5s6 2 6 5M14 15c3 0 8 1 8 5"],
    announcement: ["Announcement", "#b91c1c", "M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1zM16 8a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14"],
    feature: ["Feature", "#0369a1", "m12 3 2.6 5.6 6 .6-4.5 4 1.3 6L12 16.3 6.6 19.2l1.3-6-4.5-4 6-.6z"]
  };
  function cat(c) { c = String(c || "news").toLowerCase().replace(/\s+/g, "-"); if (c === "match-reports" || c === "report") c = "match-report"; if (c === "transfers") c = "transfer"; return CATS[c] ? c : (c || "news"); }
  function catInfo(c) { return CATS[c] || [c.replace(/-/g, " ").replace(/^./, function (x) { return x.toUpperCase(); }), "#475569", CATS.news[2]]; }
  function icon(d, size) { return el("span", { class: "wnw-ic", "aria-hidden": "true", html: '<svg viewBox="0 0 24 24" width="' + (size || 18) + '" height="' + (size || 18) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>' }); }
  function chip(c) { var i = catInfo(c); return el("span", { class: "wnw-cat", style: { "--c": i[1] }, text: i[0] }); }
  function cover(n, big) {
    var c = cat(n.category), i = catInfo(c), u = img(n.image || n.featured_image || n.image_url);
    var box = el("div", { class: "wnw-cover" + (u ? "" : " wnw-gen"), style: { "--c": i[1] } });
    if (u) box.appendChild(el("img", { src: u, alt: "", loading: "lazy", onerror: function () { this.remove(); box.classList.add("wnw-gen"); addGen(); } }));
    function addGen() { box.appendChild(el("span", { class: "wnw-gen-wm", text: initials(siteName()) })); box.appendChild(icon(i[2], big ? 64 : 40)); }
    if (!u) addGen();
    return box;
  }
  function meta(n) {
    return el("div", { class: "wnw-meta" }, [el("span", { text: ago(n.published_at || n.date || n.created_at) }), el("span", { text: readMins(n) + " min read" }), n.author ? el("span", { text: n.author }) : null]);
  }

  // ------------------------------------------------------------------ state + shell
  var S = { news: [], moves: [], settings: {}, stats: {}, tab: "news", cat: "all", q: "", shown: 9, mtype: "all", mteam: "", loaded: false };
  W.mountNews = function (root) {
    if (!root) return;
    addCss();
    var qs = new URLSearchParams(location.search); S.tab = qs.get("tab") === "transfers" ? "transfers" : "news"; S.cat = "all"; S.q = ""; S.shown = 9;
    root.innerHTML = "";
    var shell = el("div", { class: "wnw" });
    root.appendChild(shell);
    shell.appendChild(el("div", { class: "wnw-skel" }, [el("div"), el("div"), el("div")]));
    Promise.all([req("/news.php?action=list&limit=100").catch(function () { return []; }), req("/transfers.php?action=list").catch(function () { return null; })]).then(function (r) {
      S.news = (Array.isArray(r[0]) ? r[0] : (r[0] && r[0].data) || []).filter(function (n) { return n && n.title; });
      S.news.sort(function (a, b) { return (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || ((pdate(b.published_at || b.date) || 0) - (pdate(a.published_at || a.date) || 0)); });
      var t = r[1] || {}; S.moves = t.moves || []; S.settings = t.settings || {}; S.stats = t.stats || {}; S.hasTransfers = !!r[1];
      draw(shell);
    });
    var timer = setInterval(function () { if (!document.body.contains(shell)) return clearInterval(timer); var c = shell.querySelector("[data-wnw-count]"); if (c) c.textContent = countdown(); }, 1000);
    return function () { clearInterval(timer); };
  };
  function setTab(t, shell) { S.tab = t; var u = new URL(location.href); if (t === "transfers") u.searchParams.set("tab", "transfers"); else u.searchParams.delete("tab"); history.replaceState(history.state, "", u); draw(shell); window.scrollTo({ top: 0, behavior: "smooth" }); }
  function draw(shell) {
    shell.innerHTML = "";
    var search = el("input", { type: "search", class: "wnw-search", placeholder: S.tab === "news" ? "Search stories…" : "Search players or teams…", value: S.q, "aria-label": "Search" });
    var st = null; search.addEventListener("input", function () { clearTimeout(st); st = setTimeout(function () { S.q = search.value.trim().toLowerCase(); S.shown = 9; body(); }, 200); });
    shell.appendChild(el("header", { class: "wnw-mast" }, [
      el("div", { class: "wnw-mast-in" }, [
        el("div", {}, [el("small", { class: "wnw-kicker", text: siteName() + " · Newsroom" }), el("h1", { text: S.tab === "news" ? "News & Stories" : (S.settings.title || "Transfer Centre") }),
          el("p", { text: new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) })]),
        el("div", { class: "wnw-srch" }, [icon("M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.3-4.3", 18), search])])]));
    shell.appendChild(ticker(shell));
    var tabs = el("div", { class: "wnw-tabs", role: "tablist" }, [
      el("button", { type: "button", role: "tab", "aria-selected": S.tab === "news" ? "true" : "false", onclick: function () { if (S.tab !== "news") { S.q = ""; setTab("news", shell); } } }, [icon(CATS.news[2]), "News", el("b", { text: String(S.news.length) })]),
      el("button", { type: "button", role: "tab", "aria-selected": S.tab === "transfers" ? "true" : "false", onclick: function () { if (S.tab !== "transfers") { S.q = ""; setTab("transfers", shell); } } }, [icon(CATS.transfer[2]), "Transfer Centre", el("b", { text: String(S.moves.length) })])]);
    shell.appendChild(tabs);
    var main = el("div", { class: "wnw-body" }); shell.appendChild(main);
    function body() { main.innerHTML = ""; if (S.tab === "news") newsTab(main, shell); else transfersTab(main, shell); }
    body();
  }
  function ticker(shell) {
    var items = [];
    S.news.slice(0, 6).forEach(function (n) { items.push(link("/news/" + n.id, "wnw-tk-i", [el("i", { style: { background: catInfo(cat(n.category))[1] } }), n.title])); });
    S.moves.filter(function (m) { return m.status === "confirmed"; }).slice(0, 6).forEach(function (m) {
      items.push(el("a", { class: "wnw-tk-i", href: base() + "/news?tab=transfers", onclick: function (e) { e.preventDefault(); setTab("transfers", shell); } }, [el("i", { style: { background: TYPES[m.type] ? TYPES[m.type][1] : "#b45309" } }), moveLine(m)]));
    });
    if (!items.length) return el("div");
    var track = el("div", { class: "wnw-tk-track" }, items.concat(items.map(function (n) { var c = n.cloneNode(true); c.setAttribute("aria-hidden", "true"); c.tabIndex = -1; c.onclick = n.onclick; return c; })));
    track.style.animationDuration = Math.max(30, items.length * 7) + "s";
    return el("div", { class: "wnw-ticker" }, [el("span", { class: "wnw-tk-l" }, [el("i"), "Latest"]), el("div", { class: "wnw-tk-v" }, [track])]);
  }

  // ------------------------------------------------------------------ news tab
  function newsTab(main, shell) {
    var list = S.news.filter(function (n) { return S.cat === "all" || cat(n.category) === S.cat; })
      .filter(function (n) { return !S.q || (n.title + " " + (n.excerpt || "") + " " + (n.author || "")).toLowerCase().indexOf(S.q) >= 0; });
    var counts = {}; S.news.forEach(function (n) { var c = cat(n.category); counts[c] = (counts[c] || 0) + 1; });
    var chips = el("div", { class: "wnw-chips" }, [el("button", { type: "button", class: "wnw-chipb" + (S.cat === "all" ? " on" : ""), onclick: function () { S.cat = "all"; S.shown = 9; draw(shell); } }, ["All stories", el("b", { text: String(S.news.length) })])]);
    Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).forEach(function (c) {
      chips.appendChild(el("button", { type: "button", class: "wnw-chipb" + (S.cat === c ? " on" : ""), style: { "--c": catInfo(c)[1] }, onclick: function () { S.cat = c; S.shown = 9; draw(shell); } }, [el("i"), catInfo(c)[0], el("b", { text: String(counts[c]) })]));
    });
    main.appendChild(chips);
    var grid = el("div", { class: "wnw-layout" }), col = el("div", { class: "wnw-main" }), rail = el("aside", { class: "wnw-rail" });
    grid.appendChild(col); grid.appendChild(rail); main.appendChild(grid);
    if (!list.length) { col.appendChild(empty(S.news.length ? "No stories match your search." : "No stories yet. Check back soon.", "news")); }
    else {
      var lead = list[0], side = list.slice(1, 4), rest = list.slice(4);
      if (!S.q && S.cat === "all" || list.length > 1) {
        col.appendChild(el("section", { class: "wnw-top" }, [
          link("/news/" + lead.id, "wnw-lead", [cover(lead, true), el("div", { class: "wnw-lead-b" }, [el("div", { class: "wnw-row" }, [chip(cat(lead.category)), lead.featured ? el("span", { class: "wnw-feat", text: "Featured" }) : null]),
            el("h2", { text: lead.title }), lead.excerpt ? el("p", { text: lead.excerpt }) : null, meta(lead)])]),
          side.length ? el("div", { class: "wnw-side" }, [el("h3", { class: "wnw-h", text: "Also today" })].concat(side.map(function (n) {
            return link("/news/" + n.id, "wnw-mini", [cover(n), el("div", {}, [chip(cat(n.category)), el("strong", { text: n.title }), el("small", { text: ago(n.published_at || n.date) + " · " + readMins(n) + " min read" })])]);
          }))) : null]));
      } else rest = list;
      if (rest.length) {
        col.appendChild(el("h3", { class: "wnw-h wnw-h2", text: "Latest stories" }));
        var g = el("div", { class: "wnw-grid" }); col.appendChild(g);
        rest.slice(0, S.shown).forEach(function (n, i) { g.appendChild(card(n, i)); });
        if (rest.length > S.shown) col.appendChild(el("button", { type: "button", class: "wnw-more", text: "Load more stories (" + (rest.length - S.shown) + ")", onclick: function () { S.shown += 9; var y = scrollY; newsTab((main.innerHTML = "", main), shell); scrollTo(0, y); } }));
      }
    }
    // rail
    rail.appendChild(windowWidget(shell));
    var older = S.news.slice(4, 9);
    if (older.length) rail.appendChild(el("section", { class: "wnw-box" }, [el("h3", { class: "wnw-h", text: "In case you missed it" }), el("ol", { class: "wnw-icymi" }, older.map(function (n, i) {
      return el("li", {}, [el("span", { text: String(i + 1) }), link("/news/" + n.id, "", [el("strong", { text: n.title }), el("small", { text: catInfo(cat(n.category))[0] + " · " + ago(n.published_at || n.date) })])]);
    }))]));
  }
  function card(n, i) {
    return link("/news/" + n.id, "wnw-card", [cover(n), el("div", { class: "wnw-card-b" }, [chip(cat(n.category)), el("h4", { text: n.title }), n.excerpt ? el("p", { text: n.excerpt }) : null, meta(n)])]);
  }
  function empty(t, kind) { return el("div", { class: "wnw-empty" }, [icon(kind === "news" ? CATS.news[2] : CATS.transfer[2], 40), el("p", { text: t })]); }

  // ------------------------------------------------------------------ transfers
  var TYPES = {
    transfer: ["Transfer", "#1d4ed8", "Signs for", "M4 8h13l-3-3M20 16H7l3 3"],
    loan: ["Loan", "#7c3aed", "On loan to", "M12 6v6l4 2M12 3a9 9 0 1 0 9 9"],
    arrival: ["New arrival", "#0f766e", "Welcomed by", "M3 18h18M5 18a7 7 0 0 1 14 0M12 4v3M5.6 8.6l1.5 1.5M18.4 8.6l-1.5 1.5"],
    youth: ["Youth promotion", "#15803d", "Promoted to", "M12 19V5M5 12l7-7 7 7"],
    free_agent: ["Free agent", "#0369a1", "Signs for", "M12 3l2.6 5.6 6 .6-4.5 4 1.3 6L12 16.3 6.6 19.2l1.3-6-4.5-4 6-.6z"],
    "return": ["Welcome back", "#b45309", "Returns to", "M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-1"],
    farewell: ["Farewell", "#be185d", "Leaves for", "M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"]
  };
  function tinfo(t) { return TYPES[t] || TYPES.transfer; }
  function moveLine(m) {
    var t = m.type;
    if (t === "farewell") return "Farewell, " + m.player + " · " + (m.from.name || "") + " wishes you well";
    if (t === "arrival") return "Karibu! " + m.player + " joins " + (m.to.name || "");
    if (t === "loan") return m.player + " on loan to " + (m.to.name || "");
    if (t === "youth") return m.player + " promoted to " + (m.to.name || "") + " first team";
    if (t === "return") return m.player + " returns to " + (m.to.name || "");
    return m.player + " joins " + (m.to.name || "") + (m.from.name ? " from " + m.from.name : "");
  }
  function windowState() {
    var s = S.settings || {}, now = new Date(), st = pdate(s.window_start), en = pdate(s.window_end ? s.window_end + " 23:59:59" : "");
    if (s.window_open === false) return { open: false, label: "Registration window closed", next: st && st > now ? st : null };
    if (st && st > now) return { open: false, label: "Window opens " + fdate(s.window_start), next: st };
    if (en && en < now) return { open: false, label: "Window closed " + fdate(s.window_end) };
    return { open: true, label: "Registration window open", end: en };
  }
  function countdown() {
    var w = windowState(), target = w.open ? w.end : w.next; if (!target) return w.open ? "Open all season" : "";
    var ms = target - Date.now(); if (ms <= 0) return "";
    var d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
    return (w.open ? "Closes in " : "Opens in ") + (d ? d + "d " : "") + h + "h " + ("0" + m).slice(-2) + "m " + ("0" + s).slice(-2) + "s";
  }
  function windowWidget(shell) {
    var w = windowState(), latest = S.moves.filter(function (m) { return m.status === "confirmed"; }).slice(0, 4);
    return el("section", { class: "wnw-box wnw-win" }, [
      el("div", { class: "wnw-win-h" }, [el("span", { class: "wnw-dot" + (w.open ? " on" : "") }), el("strong", { text: w.label })]),
      el("p", { class: "wnw-count", "data-wnw-count": "1", text: countdown() }),
      latest.length ? el("ul", { class: "wnw-wl" }, latest.map(function (m) { return el("li", {}, [moveAvatar(m, 30), el("div", {}, [el("strong", { text: m.player }), el("small", { text: tinfo(m.type)[2] + " " + (m.to.name || "") })])]); })) : el("p", { class: "wnw-muted", text: "No moves announced yet." }),
      el("button", { type: "button", class: "wnw-btn", onclick: function () { setTab("transfers", shell); } }, ["Open the Transfer Centre", icon("M5 12h14M13 6l6 6-6 6", 16)])]);
  }
  function moveAvatar(m, size) {
    var c = tinfo(m.type)[1];
    var a = el("span", { class: "wnw-av", style: { width: size + "px", height: size + "px", "--c": c, "font-size": Math.round(size * 0.36) + "px" } }, [el("span", { text: initials(m.player) })]);
    if (m.photo) a.appendChild(el("img", { src: img(m.photo), alt: "", onerror: function () { this.remove(); } }));
    return a;
  }
  function crest(t, size) {
    if (t && t.id && W.teamAvatarEl) return W.teamAvatarEl(t.name, t.logo || "", size);
    return el("span", { class: "wnw-ext", style: { width: size + "px", height: size + "px" } });
  }
  function side(t, label, ext) {
    var href = t && t.id && W.teamPortalUrl ? W.teamPortalUrl(t.name) : null;
    var nm = el("strong", { text: (t && t.name) || ext || "" });
    return el("div", { class: "wnw-mv-s" + (t && t.id ? "" : " wnw-mv-x") }, [t && t.id ? crest(t, 36) : el("span", { class: "wnw-ext", html: ext === "abroad" ? "" : "" }, [icon(label === "from" ? "M3 18h18M5 18a7 7 0 0 1 14 0M12 4v3" : "M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18", 20)]),
      href ? el("a", { href: href, class: "wnw-tlink" }, [nm]) : nm, el("small", { text: label === "from" ? "From" : "To" })]);
  }
  function moveCard(m, shell) {
    var ti = tinfo(m.type), badge = ti[0] + (m.type === "loan" && m.loan_until ? " · until " + fdate(m.loan_until) : "");
    var who = m.player_id && W.playerUrl ? el("a", { href: W.playerUrl(m.player_id, m.player), class: "wnw-pl", text: m.player }) : el("strong", { class: "wnw-pl", text: m.player });
    var greet = m.type === "arrival" ? "Karibu! Welcome to the family" : m.type === "farewell" ? "Go well. Once one of us, always one of us" : m.type === "return" ? "Good to have you back" : m.type === "youth" ? "From the academy to the first team" : "";
    var c = el("article", { class: "wnw-mv wnw-t-" + m.type + (m.status === "pending" ? " wnw-pend" : ""), style: { "--c": ti[1] } }, [
      el("div", { class: "wnw-mv-top" }, [el("span", { class: "wnw-mv-type" }, [icon(ti[3], 14), badge]), m.status === "pending" ? el("span", { class: "wnw-mv-st", text: "Awaiting clearance" }) : el("span", { class: "wnw-mv-date", text: fdate(m.date) })]),
      el("div", { class: "wnw-mv-who" }, [moveAvatar(m, 58), el("div", {}, [who, el("small", { text: m.position || "Player" })])]),
      el("div", { class: "wnw-mv-path" }, [side(m.from, "from", m.from.name), el("span", { class: "wnw-mv-arr", "aria-label": ti[2] }, [el("i"), el("i"), el("i")]), side(m.to, "to", m.to.name)]),
      greet ? el("p", { class: "wnw-mv-greet", text: greet }) : null,
      m.story ? el("blockquote", { class: "wnw-mv-q", text: "“" + m.story.replace(/^["“]|["”]$/g, "") + "”" }) : null,
      m.player_id ? el("button", { type: "button", class: "wnw-mv-j", onclick: function () { journey(m); } }, [icon("M4 19c3-6 5-9 8-9s5 3 8 9M12 10V4M9 7l3-3 3 3", 15), "See " + m.player.split(" ")[0] + "'s journey"]) : null
    ]);
    return c;
  }
  function transfersTab(main, shell) {
    var s = S.settings || {}, st = S.stats || {}, w = windowState();
    main.appendChild(el("section", { class: "wnw-th" }, [
      el("div", { class: "wnw-th-in" }, [el("small", { class: "wnw-kicker", text: "Season " + new Date().getFullYear() + " · " + siteName() }),
        el("h2", { text: s.title || "Transfer Centre" }), el("p", { text: s.intro || "Every move, every new beginning." }),
        el("div", { class: "wnw-th-win" }, [el("span", { class: "wnw-dot" + (w.open ? " on" : "") }), el("strong", { text: w.label }), el("span", { class: "wnw-count", "data-wnw-count": "1", text: countdown() })])]),
      el("div", { class: "wnw-th-art", "aria-hidden": "true" }, [el("span"), el("span"), el("span")])]));
    var tiles = [["total", "Moves this season", "#c9a227", "M4 8h13l-3-3M20 16H7l3 3"], ["arrival", "New arrivals", TYPES.arrival[1], TYPES.arrival[3]], ["transfer", "Transfers", TYPES.transfer[1], TYPES.transfer[3]],
      ["loan", "Loans", TYPES.loan[1], TYPES.loan[3]], ["youth", "Youth promotions", TYPES.youth[1], TYPES.youth[3]], ["farewell", "Farewells", TYPES.farewell[1], TYPES.farewell[3]]];
    main.appendChild(el("div", { class: "wnw-stats" }, tiles.map(function (t) { return el("div", { class: "wnw-stat", style: { "--c": t[2] } }, [icon(t[3], 20), el("b", { text: String(st[t[0]] || 0) }), el("small", { text: t[1] })]); })));
    // filters
    var types = el("div", { class: "wnw-chips" }, [el("button", { type: "button", class: "wnw-chipb" + (S.mtype === "all" ? " on" : ""), onclick: function () { S.mtype = "all"; draw(shell); } }, ["All moves"])]);
    Object.keys(TYPES).forEach(function (k) { var n = S.moves.filter(function (m) { return m.type === k; }).length; if (!n) return;
      types.appendChild(el("button", { type: "button", class: "wnw-chipb" + (S.mtype === k ? " on" : ""), style: { "--c": TYPES[k][1] }, onclick: function () { S.mtype = k; draw(shell); } }, [el("i"), TYPES[k][0], el("b", { text: String(n) })])); });
    var teams = {}; S.moves.forEach(function (m) { [m.from, m.to].forEach(function (t) { if (t && t.id) teams[t.id] = t.name; }); });
    var sel = el("select", { class: "wnw-sel", "aria-label": "Team" }, [el("option", { value: "", text: "All teams" })].concat(Object.keys(teams).sort(function (a, b) { return teams[a].localeCompare(teams[b]); }).map(function (id) { return el("option", { value: id, text: teams[id] }); })));
    sel.value = S.mteam; sel.addEventListener("change", function () { S.mteam = sel.value; draw(shell); });
    main.appendChild(el("div", { class: "wnw-fbar" }, [types, sel]));
    var list = S.moves.filter(function (m) { return (S.mtype === "all" || m.type === S.mtype) && (!S.mteam || String(m.from.id) === S.mteam || String(m.to.id) === S.mteam) &&
      (!S.q || (m.player + " " + m.from.name + " " + m.to.name + " " + (m.position || "")).toLowerCase().indexOf(S.q) >= 0); });
    if (!S.hasTransfers) main.appendChild(empty("The Transfer Centre is unavailable right now. Please try again later.", "t"));
    else if (!list.length) main.appendChild(empty(S.moves.length ? "No moves match these filters." : "No moves announced yet. When the window opens, every signing appears here.", "t"));
    else {
      var groups = [], cur = null;
      list.forEach(function (m) { var d = pdate(m.date), k = d ? d.toLocaleDateString(undefined, { month: "long", year: "numeric" }) : ""; if (!cur || cur.k !== k) groups.push(cur = { k: k, items: [] }); cur.items.push(m); });
      groups.forEach(function (g) { main.appendChild(el("h3", { class: "wnw-h wnw-month", text: g.k })); main.appendChild(el("div", { class: "wnw-mvs" }, g.items.map(function (m) { return moveCard(m, shell); }))); });
    }
    main.appendChild(el("p", { class: "wnw-privacy" }, [icon("M12 3 4 6v6c0 5 3.4 8.4 8 9 4.6-.6 8-4 8-9V6z M9 12l2 2 4-4", 18),
      "Players' privacy comes first. We only share moves that players agree to publish, and we never share where anyone comes from."]));
  }
  function journey(m) {
    var ov = el("div", { class: "wnw-ov", role: "dialog", "aria-modal": "true", "aria-label": m.player + "'s journey" });
    var panel = el("div", { class: "wnw-jp" }, [el("button", { type: "button", class: "wnw-x", "aria-label": "Close", text: "×", onclick: close }),
      el("div", { class: "wnw-jp-h" }, [moveAvatar(m, 64), el("div", {}, [el("small", { text: "Player journey" }), el("h3", { text: m.player }), el("span", { text: m.position || "Player" })])]),
      el("p", { class: "wnw-muted", text: "Loading…" })]);
    ov.appendChild(panel); document.body.appendChild(ov);
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    function esc(e) { if (e.key === "Escape") close(); } document.addEventListener("keydown", esc);
    function close() { ov.remove(); document.removeEventListener("keydown", esc); }
    req("/transfers.php?action=player&player_id=" + m.player_id).then(function (rows) {
      panel.lastChild.remove();
      rows = (rows || []).slice().sort(function (a, b) { return String(a.date) < String(b.date) ? -1 : 1; });
      panel.appendChild(el("ol", { class: "wnw-tl" }, rows.map(function (r) {
        var ti = tinfo(r.type);
        return el("li", { style: { "--c": ti[1] } }, [el("span", { class: "wnw-tl-d", text: fdate(r.date) }), el("strong", { text: ti[0] }),
          el("div", { class: "wnw-tl-p" }, [r.from.name ? el("span", { text: r.from.name }) : null, r.from.name ? icon("M5 12h14M13 6l6 6-6 6", 14) : null, el("span", { text: r.to.name })]),
          r.story ? el("em", { text: r.story }) : null]);
      })));
      if (W.playerUrl) panel.appendChild(el("a", { class: "wnw-btn", href: W.playerUrl(m.player_id, m.player) }, ["Full player profile", icon("M5 12h14M13 6l6 6-6 6", 16)]));
    }, function () { panel.lastChild.textContent = "The journey couldn't be loaded."; });
  }

  // ------------------------------------------------------------------ styles
  var styled = false;
  function addCss() {
    if (styled) return; styled = true;
    var N = "#0a1f44", G = "#c9a227";
    var css = [
      ".wnw{--n:" + N + ";--g:" + G + ";max-width:1280px;margin:0 auto;padding:0 16px 48px;color:inherit}",
      ".wnw *{box-sizing:border-box}.wnw a{color:inherit;text-decoration:none}",
      ".wnw-ic{display:inline-flex;flex:none}",
      ".wnw-skel{display:grid;gap:16px;padding:24px 0}.wnw-skel div{height:120px;border-radius:18px;background:linear-gradient(90deg,rgba(127,127,127,.1),rgba(127,127,127,.2),rgba(127,127,127,.1));background-size:200% 100%;animation:wnwSh 1.2s infinite}.wnw-skel div:first-child{height:160px}",
      "@keyframes wnwSh{to{background-position:-200% 0}}",
      // masthead
      ".wnw-mast{margin:24px 0 0;border-radius:22px 22px 0 0;background:radial-gradient(120% 160% at 0% 0%,#1d3d7a 0,var(--n) 55%,#06122a 100%);color:#fff;position:relative;overflow:hidden}",
      ".wnw-mast::after{content:'';position:absolute;right:-60px;top:-60px;width:260px;height:260px;border-radius:50%;border:40px solid rgba(201,162,39,.12)}",
      ".wnw-mast-in{position:relative;z-index:1;display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;padding:28px 28px 22px}",
      ".wnw-kicker{display:block;font-size:12px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:var(--g)}",
      ".wnw-mast h1{margin:6px 0 4px;font-size:clamp(30px,5vw,52px);line-height:1;font-weight:800;letter-spacing:-.01em}.wnw-mast p{margin:0;color:#cbd5e1;font-size:14px}",
      ".wnw-srch{display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.2);border-radius:999px;padding:0 14px;min-width:min(320px,100%);flex:0 1 320px}",
      ".wnw-search{flex:1;min-width:0;background:none;border:0;color:#fff;font:inherit;font-size:15px;padding:11px 0;outline:none}.wnw-search::placeholder{color:#cbd5e1}.wnw-srch:focus-within{border-color:var(--g);box-shadow:0 0 0 3px rgba(201,162,39,.25)}",
      // ticker
      ".wnw-ticker{display:flex;align-items:stretch;background:var(--g);color:var(--n);overflow:hidden;border-radius:0 0 14px 14px}",
      ".wnw-tk-l{display:flex;align-items:center;gap:8px;padding:0 16px;font-weight:800;font-size:12px;letter-spacing:.16em;text-transform:uppercase;background:var(--n);color:var(--g);flex:none;position:relative;z-index:1}",
      ".wnw-tk-l i{width:8px;height:8px;border-radius:50%;background:#ef4444;box-shadow:0 0 0 0 rgba(239,68,68,.6);animation:wnwPulse 1.6s infinite}",
      "@keyframes wnwPulse{70%{box-shadow:0 0 0 8px rgba(239,68,68,0)}100%{box-shadow:0 0 0 0 rgba(239,68,68,0)}}",
      ".wnw-tk-v{flex:1;overflow:hidden;min-width:0;-webkit-mask-image:linear-gradient(90deg,transparent,#000 30px,#000 calc(100% - 30px),transparent);mask-image:linear-gradient(90deg,transparent,#000 30px,#000 calc(100% - 30px),transparent)}",
      ".wnw-tk-track{display:flex;width:max-content;animation:wnwTk 60s linear infinite}.wnw-ticker:hover .wnw-tk-track,.wnw-ticker:focus-within .wnw-tk-track{animation-play-state:paused}",
      "@keyframes wnwTk{to{transform:translateX(-50%)}}",
      ".wnw-tk-i{display:inline-flex;align-items:center;gap:8px;padding:11px 22px;font-weight:700;font-size:14px;white-space:nowrap}.wnw-tk-i i{width:8px;height:8px;border-radius:2px;transform:rotate(45deg)}",
      // tabs + chips
      ".wnw-tabs{display:flex;gap:6px;margin:22px 0 14px;border-bottom:1px solid rgba(127,127,127,.25);overflow-x:auto;scrollbar-width:none}",
      ".wnw-tabs button{display:inline-flex;align-items:center;gap:8px;background:none;border:0;border-bottom:3px solid transparent;padding:12px 14px;font:inherit;font-size:16px;font-weight:700;color:inherit;opacity:.65;cursor:pointer;white-space:nowrap}",
      ".wnw-tabs button[aria-selected=true]{opacity:1;border-color:var(--g)}.wnw-tabs b{font-size:12px;background:rgba(127,127,127,.15);border-radius:999px;padding:1px 8px}",
      ".wnw-chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 18px}",
      ".wnw-chipb{display:inline-flex;align-items:center;gap:7px;border:1px solid rgba(127,127,127,.3);background:transparent;color:inherit;border-radius:999px;padding:7px 14px;font:inherit;font-size:14px;font-weight:600;cursor:pointer}",
      ".wnw-chipb i{width:9px;height:9px;border-radius:50%;background:var(--c,#64748b)}.wnw-chipb b{font-size:12px;opacity:.6}",
      ".wnw-chipb.on{background:var(--n);border-color:var(--n);color:#fff}.wnw-chipb.on b{opacity:.85}html.dark .wnw-chipb.on{background:var(--g);border-color:var(--g);color:var(--n)}",
      ".wnw-cat{display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--c)}.wnw-cat::before{content:'';width:14px;height:3px;border-radius:2px;background:var(--c)}",
      "html.dark .wnw-cat{filter:brightness(1.5)}",
      // layout
      ".wnw-layout{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:28px;align-items:start}",
      ".wnw-main{min-width:0;display:grid;gap:18px;align-content:start}",
      ".wnw-rail{display:grid;gap:18px;position:sticky;top:90px}",
      ".wnw-top{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:18px}",
      ".wnw-cover{position:relative;overflow:hidden;background:#0f172a;aspect-ratio:16/9}.wnw-cover img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .5s}",
      ".wnw-gen{background:radial-gradient(120% 140% at 0% 0%,color-mix(in srgb,var(--c) 70%,#fff 0%) 0,var(--n) 70%);display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,.9)}",
      ".wnw-gen::before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(-45deg,transparent 0 18px,rgba(255,255,255,.04) 18px 36px)}",
      ".wnw-gen-wm{position:absolute;right:-10px;bottom:-30px;font-size:120px;font-weight:900;color:rgba(255,255,255,.07);letter-spacing:-.04em}",
      ".wnw-lead{position:relative;display:block;border-radius:20px;overflow:hidden;min-height:420px;background:#0f172a;color:#fff;box-shadow:0 18px 40px rgba(10,31,68,.25)}",
      ".wnw-lead .wnw-cover{position:absolute;inset:0;aspect-ratio:auto}.wnw-lead:hover .wnw-cover img,.wnw-card:hover .wnw-cover img,.wnw-mini:hover .wnw-cover img{transform:scale(1.05)}",
      ".wnw-lead-b{position:absolute;left:0;right:0;bottom:0;padding:90px 26px 24px;background:linear-gradient(180deg,transparent,rgba(3,10,26,.6) 35%,rgba(3,10,26,.95));display:grid;gap:10px}",
      ".wnw-lead .wnw-cat{color:#fff;background:var(--c);padding:4px 10px;border-radius:6px}.wnw-lead .wnw-cat::before{display:none}.wnw-row{display:flex;gap:8px;align-items:center}",
      ".wnw-feat{font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;background:var(--g);color:var(--n);padding:4px 10px;border-radius:6px}",
      ".wnw-lead h2{margin:0;color:#fff!important;font-size:clamp(22px,3vw,34px);line-height:1.15;font-weight:800}.wnw-lead p{margin:0;color:#e2e8f0;font-size:15px;line-height:1.55;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
      ".wnw-meta{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px;opacity:.75}.wnw-lead .wnw-meta{color:#cbd5e1!important;opacity:1}.wnw-meta span+span::before{content:'·';margin-right:14px;margin-left:-8px}",
      ".wnw-side{display:grid;gap:12px;align-content:start}",
      ".wnw-h{margin:0;font-size:13px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;display:flex;align-items:center;gap:10px}.wnw-h::after{content:'';flex:1;height:2px;background:linear-gradient(90deg,var(--g),transparent)}",
      ".wnw-h2{margin-top:10px}",
      ".wnw-mini{display:grid;grid-template-columns:112px minmax(0,1fr);gap:12px;align-items:center;padding:10px;border-radius:14px;border:1px solid rgba(127,127,127,.2);background:var(--wnw-card,#fff);transition:transform .2s,box-shadow .2s}",
      ".wnw-mini:hover,.wnw-card:hover{transform:translateY(-3px);box-shadow:0 14px 30px rgba(10,31,68,.14)}",
      ".wnw-mini .wnw-cover{border-radius:10px;aspect-ratio:4/3}.wnw-mini>div:last-child{display:grid;gap:4px;min-width:0}",
      ".wnw-mini strong{font-size:15px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.wnw-mini small{font-size:12px;opacity:.65}",
      ".wnw-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(260px,100%),1fr));gap:18px}",
      ".wnw-card{display:flex;flex-direction:column;border-radius:18px;overflow:hidden;border:1px solid rgba(127,127,127,.2);background:var(--wnw-card,#fff);transition:transform .2s,box-shadow .2s}",
      ".wnw-card-b{padding:16px 18px 18px;display:grid;gap:8px;align-content:start;flex:1}",
      ".wnw-card h4{margin:0;font-size:18px;line-height:1.3;font-weight:800}.wnw-card p{margin:0;font-size:14px;line-height:1.55;opacity:.8;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}",
      ".wnw-card .wnw-meta{margin-top:auto;padding-top:6px}",
      "html.dark .wnw{--wnw-card:#111827}html.dark .wnw-mini,html.dark .wnw-card,html.dark .wnw-box,html.dark .wnw-mv,html.dark .wnw-stat{border-color:rgba(255,255,255,.1)}",
      ".wnw-more{justify-self:center;border:2px solid var(--n);background:transparent;color:var(--n);border-radius:999px;padding:11px 24px;font:inherit;font-weight:800;cursor:pointer}html.dark .wnw-more{border-color:var(--g);color:var(--g)}",
      ".wnw-more:hover{background:var(--n);color:#fff}html.dark .wnw-more:hover{background:var(--g);color:var(--n)}",
      // rail
      ".wnw-box{border:1px solid rgba(127,127,127,.2);border-radius:18px;padding:18px;background:var(--wnw-card,#fff);display:grid;gap:12px}",
      ".wnw-win{background:radial-gradient(120% 120% at 100% 0%,#1d3d7a 0,var(--n) 60%);color:#fff;border:2px solid var(--g)}",
      ".wnw-win-h{display:flex;align-items:center;gap:10px;font-size:15px}.wnw-dot{width:10px;height:10px;border-radius:50%;background:#94a3b8;flex:none}.wnw-dot.on{background:#22c55e;box-shadow:0 0 0 0 rgba(34,197,94,.6);animation:wnwPulseG 1.8s infinite}",
      "@keyframes wnwPulseG{70%{box-shadow:0 0 0 9px rgba(34,197,94,0)}100%{box-shadow:0 0 0 0 rgba(34,197,94,0)}}",
      ".wnw-count{margin:0;font-variant-numeric:tabular-nums;font-weight:800;color:var(--g);font-size:18px;letter-spacing:.02em}",
      ".wnw-wl{list-style:none;margin:0;padding:0;display:grid;gap:10px}.wnw-wl li{display:flex;gap:10px;align-items:center}.wnw-wl li>div{display:grid;min-width:0}.wnw-wl strong{font-size:14px}.wnw-wl small{font-size:12px;color:#cbd5e1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".wnw-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:var(--g);color:var(--n)!important;border:0;border-radius:12px;padding:11px 16px;font:inherit;font-weight:800;cursor:pointer}.wnw-btn:hover{filter:brightness(1.08)}",
      ".wnw-icymi{list-style:none;margin:0;padding:0;display:grid;gap:14px}.wnw-icymi li{display:grid;grid-template-columns:34px minmax(0,1fr);gap:10px;align-items:start}",
      ".wnw-icymi li>span{font-size:28px;font-weight:900;line-height:1;color:var(--g)}.wnw-icymi a{display:grid;gap:3px}.wnw-icymi strong{font-size:14px;line-height:1.35}.wnw-icymi small{font-size:12px;opacity:.6}",
      ".wnw-muted{opacity:.7;margin:0;font-size:14px}",
      ".wnw-empty{display:grid;justify-items:center;gap:10px;padding:48px 20px;border:2px dashed rgba(127,127,127,.3);border-radius:18px;text-align:center;opacity:.85}.wnw-empty p{margin:0}",
      // avatars
      ".wnw-av{position:relative;border-radius:50%;overflow:hidden;flex:none;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(135deg,var(--n),#1d3d7a);color:var(--g);font-weight:800;box-shadow:0 0 0 2px var(--c,var(--g))}",
      ".wnw-av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}",
      ".wnw-ext{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;width:36px;height:36px;background:rgba(127,127,127,.15);color:var(--c);flex:none}",
      // transfer hero
      ".wnw-th{position:relative;overflow:hidden;border-radius:22px;padding:30px 28px;background:linear-gradient(120deg,var(--n),#13306a 60%,#0a1f44);color:#fff;margin:0 0 16px;display:grid;grid-template-columns:minmax(0,1fr) 240px;gap:20px;align-items:center}",
      ".wnw-th h2{margin:6px 0 8px;font-size:clamp(28px,4.5vw,46px);font-weight:900;line-height:1.05}.wnw-th p{margin:0 0 16px;color:#cbd5e1;font-size:16px;max-width:620px;line-height:1.55}",
      ".wnw-th-win{display:inline-flex;align-items:center;gap:12px;flex-wrap:wrap;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);border-radius:14px;padding:10px 16px}",
      ".wnw-th-art{position:relative;height:160px}.wnw-th-art span{position:absolute;border-radius:50%;border:3px solid var(--g);opacity:.9}",
      ".wnw-th-art span:nth-child(1){width:90px;height:90px;left:10px;top:30px;animation:wnwFloat 6s ease-in-out infinite}.wnw-th-art span:nth-child(2){width:60px;height:60px;right:20px;top:10px;border-color:#22c55e;animation:wnwFloat 7s ease-in-out infinite reverse}",
      ".wnw-th-art span:nth-child(3){width:120px;height:120px;right:40px;bottom:-10px;border-style:dashed;opacity:.5;animation:wnwSpin 30s linear infinite}",
      "@keyframes wnwFloat{50%{transform:translateY(-14px)}}@keyframes wnwSpin{to{transform:rotate(360deg)}}",
      ".wnw-stats{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px;margin:0 0 18px}",
      ".wnw-stat{border:1px solid rgba(127,127,127,.2);border-radius:16px;padding:14px;display:grid;gap:4px;background:var(--wnw-card,#fff);border-top:4px solid var(--c);color:inherit}",
      ".wnw-stat .wnw-ic{color:var(--c)}.wnw-stat b{font-size:28px;font-weight:900;line-height:1}.wnw-stat small{font-size:12px;opacity:.7;font-weight:600}",
      ".wnw-fbar{display:flex;gap:12px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}.wnw-fbar .wnw-chips{flex:1}",
      ".wnw-sel{height:40px;padding:0 12px;border-radius:999px;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;font:inherit;font-size:14px;font-weight:600;max-width:240px}.wnw-sel option{color:#111;background:#fff}",
      ".wnw-month{margin:10px 0 12px}",
      ".wnw-mvs{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr));gap:16px;margin-bottom:10px}",
      ".wnw-mv{position:relative;border-radius:20px;padding:16px 18px 18px;background:var(--wnw-card,#fff);border:1px solid rgba(127,127,127,.2);display:grid;gap:14px;overflow:hidden;transition:transform .2s,box-shadow .2s}",
      ".wnw-mv::before{content:'';position:absolute;left:0;right:0;top:0;height:5px;background:var(--c)}.wnw-mv:hover{transform:translateY(-3px);box-shadow:0 14px 30px rgba(10,31,68,.14)}",
      ".wnw-mv::after{content:'';position:absolute;right:-50px;top:-50px;width:140px;height:140px;border-radius:50%;background:var(--c);opacity:.07}",
      ".wnw-mv-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}",
      ".wnw-mv-type{display:inline-flex;align-items:center;gap:6px;background:var(--c);color:#fff;font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;border-radius:999px;padding:5px 11px}",
      ".wnw-mv-date{font-size:12px;opacity:.65;font-weight:600}.wnw-mv-st{font-size:11px;font-weight:800;letter-spacing:.06em;color:#b45309;background:#fef3c7;border-radius:999px;padding:4px 10px}",
      ".wnw-pend{border-style:dashed}",
      ".wnw-mv-who{display:flex;gap:14px;align-items:center}.wnw-mv-who>div{display:grid;min-width:0}.wnw-pl{font-size:20px;font-weight:800;line-height:1.2}a.wnw-pl:hover{color:var(--c)}.wnw-mv-who small{font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;opacity:.6}",
      ".wnw-mv-path{display:grid;grid-template-columns:minmax(0,1fr) 54px minmax(0,1fr);align-items:center;gap:6px;background:rgba(127,127,127,.07);border-radius:14px;padding:12px}",
      ".wnw-mv-s{display:grid;justify-items:center;gap:6px;text-align:center;min-width:0}.wnw-mv-s strong{font-size:13px;line-height:1.25;overflow-wrap:anywhere}.wnw-mv-s small{font-size:10px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;opacity:.5}",
      ".wnw-mv-x strong{font-style:italic;opacity:.85}",
      ".wnw-mv-arr{display:flex;justify-content:center;gap:3px}.wnw-mv-arr i{width:9px;height:9px;border-top:3px solid var(--c);border-right:3px solid var(--c);transform:rotate(45deg);opacity:.25;animation:wnwArr 1.5s infinite}",
      ".wnw-mv-arr i:nth-child(2){animation-delay:.2s}.wnw-mv-arr i:nth-child(3){animation-delay:.4s}@keyframes wnwArr{40%{opacity:1}}",
      ".wnw-mv-greet{margin:0;font-weight:800;color:var(--c);font-size:14px}html.dark .wnw-mv-greet,html.dark a.wnw-pl:hover{filter:brightness(1.6)}",
      ".wnw-mv-q{margin:0;padding:0 0 0 12px;border-left:3px solid var(--c);font-style:italic;font-size:14px;line-height:1.55;opacity:.85}",
      ".wnw-mv-j{justify-self:start;display:inline-flex;align-items:center;gap:6px;background:none;border:0;padding:0;color:inherit;font:inherit;font-size:13px;font-weight:700;cursor:pointer;opacity:.75}.wnw-mv-j:hover{opacity:1;color:var(--c)}",
      ".wnw-privacy{display:flex;gap:10px;align-items:flex-start;margin:20px 0 0;padding:14px 16px;border-radius:14px;background:rgba(201,162,39,.1);border:1px solid rgba(201,162,39,.35);font-size:14px;line-height:1.5}.wnw-privacy .wnw-ic{color:var(--g)}",
      // journey panel
      ".wnw-ov{position:fixed;inset:0;z-index:2147480000;background:rgba(2,8,23,.6);display:flex;justify-content:flex-end;animation:wnwFade .2s}@keyframes wnwFade{from{opacity:0}}",
      ".wnw-jp{width:min(440px,100%);height:100%;overflow:auto;background:#fff;color:#0f172a;padding:24px;display:grid;gap:16px;align-content:start;position:relative;animation:wnwSlide .25s}@keyframes wnwSlide{from{transform:translateX(40px)}}",
      "html.dark .wnw-jp{background:#0f172a;color:#e5e7eb}",
      ".wnw-x{position:absolute;right:14px;top:10px;background:none;border:0;font-size:30px;line-height:1;cursor:pointer;color:inherit}",
      ".wnw-jp-h{display:flex;gap:14px;align-items:center}.wnw-jp-h small{font-size:11px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--g,#c9a227)}.wnw-jp-h h3{margin:2px 0;font-size:24px}.wnw-jp-h span{opacity:.6;font-size:13px}",
      ".wnw-tl{list-style:none;margin:0;padding:0 0 0 18px;border-left:3px solid rgba(127,127,127,.25);display:grid;gap:18px}",
      ".wnw-tl li{position:relative;display:grid;gap:4px}.wnw-tl li::before{content:'';position:absolute;left:-27px;top:2px;width:15px;height:15px;border-radius:50%;background:var(--c);box-shadow:0 0 0 4px #fff}html.dark .wnw-tl li::before{box-shadow:0 0 0 4px #0f172a}",
      ".wnw-tl-d{font-size:12px;opacity:.6;font-weight:700}.wnw-tl strong{color:var(--c)}.wnw-tl-p{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-weight:600}.wnw-tl em{font-size:13px;opacity:.8}",
      // responsive
      "@media (max-width:1100px){.wnw-layout{grid-template-columns:minmax(0,1fr)}.wnw-rail{position:static;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))}.wnw-stats{grid-template-columns:repeat(3,minmax(0,1fr))}}",
      "@media (max-width:860px){.wnw-top{grid-template-columns:minmax(0,1fr)}.wnw-lead{min-height:340px}.wnw-th{grid-template-columns:minmax(0,1fr)}.wnw-th-art{display:none}}",
      "@media (max-width:640px){.wnw{padding:0 12px 40px}.wnw-mast{margin-top:14px;border-radius:18px 18px 0 0}.wnw-mast-in{padding:20px 18px 16px}.wnw-srch{flex:1 1 100%}",
      ".wnw-lead{min-height:300px;border-radius:16px}.wnw-lead-b{padding:70px 16px 16px}.wnw-mini{grid-template-columns:92px minmax(0,1fr)}.wnw-stats{grid-template-columns:repeat(2,minmax(0,1fr))}",
      ".wnw-th{padding:22px 18px;border-radius:18px}.wnw-fbar{flex-direction:column}.wnw-sel{max-width:none;width:100%}.wnw-tabs button{font-size:15px;padding:10px 10px}.wnw-chips{flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px;scrollbar-width:none;max-width:100%}.wnw-chipb{white-space:nowrap}}",
      "@media (prefers-reduced-motion:reduce){.wnw-tk-track,.wnw-th-art span,.wnw-mv-arr i,.wnw-dot.on,.wnw-tk-l i{animation:none!important}.wnw-tk-v{overflow-x:auto}}"
    ].join("\n");
    var s = document.createElement("style"); s.id = "wcnl-news-css"; s.textContent = css; document.head.appendChild(s);
  }
})();
