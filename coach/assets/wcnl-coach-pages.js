/*!
 * WCNL coach portal pages (Update 81, 2026-12-16).
 * Pages drawn from live league data, in the same admin-panel design as the rest of the coach portal:
 *   - Squad:      every player whose team is this coach's team. Players the league office adds or moves here,
 *                 and players who sign up on the website and pick this team, appear automatically (refreshes every
 *                 minute). Waiting players are marked "Awaiting approval". Same rules as the admin panel, main
 *                 website and team portal (api/wcnl_squad_lib.php on every site).
 *   - Analytics:  results, goals, form and squad leaders from the real fixtures and players (no sample numbers).
 *   - Dashboard "Training" card: the team's real training sessions (was sample data).
 *   - "New" badge on the Squad menu item when players join the squad.
 * The coach bundle mounts these with window.__wcnlCoachMount(kind, element).
 */
(function () {
  "use strict";
  var API = "/api/";
  var REFRESH = 60000;

  function tok() { try { return localStorage.getItem("coach_auth_token") || ""; } catch (e) { return ""; } }
  function user() { try { return JSON.parse(localStorage.getItem("coach_user") || "null") || {}; } catch (e) { return {}; } }
  function slugify(n) { return String(n || "team").toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, ""); }
  var BASE = String(window.__WCNL_BASENAME || "").replace(/\/+$/, "");   // "" on the real site
  function teamSlug() { var m = location.pathname.slice(BASE.length).match(/^\/([^\/]+)\//); return m ? m[1] : slugify(user().team_name); }
  function go(page) { var p = BASE + "/" + teamSlug() + "/" + page; history.pushState({}, "", p); dispatchEvent(new PopStateEvent("popstate")); }
  function api(path) {
    return fetch(API + path, { headers: { Accept: "application/json", Authorization: "Bearer " + tok() }, cache: "no-store" })
      .then(function (r) { return r.json().catch(function () { return { success: false, message: "Bad reply (" + r.status + ")" }; }); })
      .then(function (j) { if (!j || j.success === false) throw new Error((j && j.message) || "Could not load"); return j; });
  }
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "text") e.textContent = v; else if (k === "html") e.innerHTML = v;
      else if (k.slice(0, 2) === "on" && typeof v === "function") e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? "" : v);
    }
    (kids || []).forEach(function (c) { if (c == null || c === false) return; e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function initials(n) { var p = String(n || "").trim().split(/\s+/).filter(Boolean); return ((p[0] || "?")[0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); }
  function toast(msg) {
    var t = el("div", { class: "wcs-toast", text: msg }); document.body.appendChild(t);
    setTimeout(function () { t.style.opacity = "0"; }, 2600); setTimeout(function () { t.remove(); }, 3200);
  }
  function fmtDate(s) { if (!s) return ""; var d = new Date(String(s).replace(" ", "T")); return isNaN(d) ? String(s) : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); }
  function fmtShort(s) { if (!s) return ""; var d = new Date(String(s).replace(" ", "T")); return isNaN(d) ? String(s) : d.toLocaleDateString(undefined, { day: "numeric", month: "short" }); }
  function ago(s) {
    if (!s) return ""; var d = new Date(String(s).replace(" ", "T")); if (isNaN(d)) return "";
    var m = Math.round((Date.now() - d.getTime()) / 60000);
    if (m < 2) return "just now"; if (m < 60) return m + " min ago"; var h = Math.round(m / 60); if (h < 24) return h + " h ago";
    var dd = Math.round(h / 24); return dd < 14 ? dd + " day" + (dd === 1 ? "" : "s") + " ago" : fmtDate(s);
  }
  var IC = {
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/></svg>',
    msg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/></svg>',
    trend: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
    dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>'
  };
  function icon(n, cls) { return el("span", { class: "wcp-ic" + (cls ? " " + cls : ""), html: IC[n] || "", "aria-hidden": "true" }); }

  /* ---------------- shared bits ---------------- */
  var STATUS = {
    registered: { label: "Available", cls: "ok", note: "Registered with the league and shown on the public website." },
    pending: { label: "Awaiting approval", cls: "wait", note: "Not shown on the public website yet. The league office approves new players (after any fee or email check). You can already plan with them." },
    suspended: { label: "Suspended", cls: "bad", note: "Registered but suspended. Shown on the public website as suspended." },
    injured: { label: "Injured", cls: "bad", note: "Registered but injured." },
    inactive: { label: "Inactive", cls: "off", note: "No longer active for the team. Not shown on the public website." }
  };
  function stInfo(p) { return STATUS[p.status] || { label: p.status_label || p.status || "–", cls: "off", note: "" }; }
  function badge(p) { var s = stInfo(p); return el("span", { class: "wcp-badge wcp-" + s.cls, text: s.label }); }
  function avatar(p, size) {
    var a = el("div", { class: "wcp-av" + (size ? " wcp-av-" + size : "") });
    if (p.photo_url) { var img = el("img", { src: p.photo_url, alt: "", loading: "lazy" }); img.onerror = function () { a.textContent = initials(p.name); }; a.appendChild(img); }
    else a.textContent = initials(p.name);
    if (p.number != null) a.appendChild(el("span", { class: "wcp-no", text: String(p.number) }));
    return a;
  }
  function statCard(label, value, sub, ic, tone) {
    return el("div", { class: "wcp-stat" + (tone ? " wcp-stat-" + tone : "") }, [
      el("div", { class: "wcp-stat-ic" }, [icon(ic)]),
      el("div", { class: "wcp-stat-l", text: label }),
      el("div", { class: "wcp-stat-v", text: String(value) }),
      sub ? el("div", { class: "wcp-stat-s", text: sub }) : null
    ]);
  }
  function btn(label, ic, onClick, primary) {
    return el("button", { type: "button", class: "wcp-btn" + (primary ? " wcp-btn-p" : ""), onclick: onClick }, [ic ? icon(ic) : null, el("span", { text: label })]);
  }
  function modal(title, body, actions) {
    var back = el("div", { class: "wcp-modal-bg", role: "presentation" });
    var box = el("div", { class: "wcp-modal", role: "dialog", "aria-modal": "true", "aria-label": title });
    function close() { back.remove(); document.removeEventListener("keydown", esc); }
    function esc(e) { if (e.key === "Escape") close(); }
    box.appendChild(el("div", { class: "wcp-modal-h" }, [el("h3", { text: title }), el("button", { type: "button", class: "wcp-x", "aria-label": "Close", onclick: close, html: IC.x })]));
    box.appendChild(el("div", { class: "wcp-modal-b" }, [body]));
    if (actions && actions.length) box.appendChild(el("div", { class: "wcp-modal-f" }, actions.map(function (a) { return btn(a.label, a.icon, function () { if (a.onClick) a.onClick(close); else close(); }, a.primary); })));
    back.appendChild(box); back.addEventListener("click", function (e) { if (e.target === back) close(); });
    document.addEventListener("keydown", esc); document.body.appendChild(back);
    var f = box.querySelector("button.wcp-btn-p") || box.querySelector("button"); if (f) f.focus();
    return close;
  }

  /* ---------------- "new players" tracking + Squad menu badge ---------------- */
  function seenKey() { return "wcnl:coach-seen:" + (user().team_id || 0); }
  function seenGet() { try { var v = JSON.parse(localStorage.getItem(seenKey()) || "null"); return Array.isArray(v) ? v : null; } catch (e) { return null; } }
  function seenSet(ids) { try { localStorage.setItem(seenKey(), JSON.stringify(ids)); } catch (e) {} }
  function newIds(list) {
    var seen = seenGet(); if (!seen) { seenSet(list.map(function (p) { return p.id; })); return []; }
    return list.filter(function (p) { return seen.indexOf(p.id) < 0; }).map(function (p) { return p.id; });
  }
  function setNavBadge(n) {
    var links = document.querySelectorAll('aside a, aside button, nav a, nav button');
    for (var i = 0; i < links.length; i++) {
      var a = links[i], t = (a.textContent || "").replace(/\d+\s*new$/i, "").trim();
      if (t !== "Squad") continue;
      var b = a.querySelector(".wcp-navnew");
      if (n > 0) {
        var txt = n + " new";
        if (!b) { b = el("span", { class: "wcp-navnew" }); a.appendChild(b); }
        if (b.textContent !== txt) { b.textContent = txt; b.title = n + " player" + (n === 1 ? "" : "s") + " joined your squad"; } // only touch the DOM when it changes (the observer below watches it)
      }
      else if (b) b.remove();
    }
  }
  var lastCount = 0;
  function pollNew() {
    if (!tok() || !user().team_id) return;
    api("squad.php?action=list").then(function (j) { lastCount = newIds(j.data || []).length; setNavBadge(lastCount); }).catch(function () {});
  }
  // keep the badge on the menu after React re-renders it
  var navTimer = 0;
  new MutationObserver(function () { if (lastCount && !navTimer) navTimer = setTimeout(function () { navTimer = 0; setNavBadge(lastCount); }, 250); }).observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(pollNew, 1500); setInterval(pollNew, 180000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) pollNew(); });

  /* ---------------- Squad page ---------------- */
  function mainSite() { return String((window.WNCL_CONFIG && window.WNCL_CONFIG.MAIN_SITE_BASE) || "https://westcnl.com").replace(/\/+$/, ""); }
  function regLink() { return mainSite() + "/player-registration?team=" + encodeURIComponent(user().team_id || ""); }

  function mountSquad(root) {
    var S = { q: "", f: "all", pos: "", view: localStorage.getItem("wcnl:coach-squad-view") || "grid", list: [], meta: {}, fresh: [], err: "" };
    var timer;
    root.innerHTML = "";
    root.className = "wcp-page";
    var head = el("div", { class: "wcp-head" }, [
      el("div", {}, [
        el("h1", { class: "wcp-h1", text: "Squad & Availability" }),
        el("p", { class: "wcp-sub", text: "Everyone registered to " + (user().team_name || "your team") + ". Players the league office adds or moves here, and players who sign up on the website for your team, appear automatically." })
      ]),
      el("div", { class: "wcp-acts" }, [
        btn("Message squad", "msg", function () { go("communications"); }),
        btn("Add a player", "plus", addPlayer, true)
      ])
    ]);
    var stats = el("div", { class: "wcp-stats" });
    var fresh = el("div", { class: "wcp-fresh", hidden: true });
    var search = el("input", { type: "search", class: "wcp-in", placeholder: "Search players…", "aria-label": "Search players", "data-wcnl-nosuggest": "1" });
    search.addEventListener("input", function () { S.q = search.value; draw(); });
    var chips = el("div", { class: "wcp-chips", role: "tablist" });
    var posSel = el("select", { class: "wcp-sel", "aria-label": "Position" }, [["", "All positions"], ["Goalkeeper", "Goalkeepers"], ["Defender", "Defenders"], ["Midfielder", "Midfielders"], ["Striker", "Forwards"]].map(function (o) { return el("option", { value: o[0], text: o[1] }); }));
    posSel.addEventListener("change", function () { S.pos = posSel.value; draw(); });
    var vGrid = el("button", { type: "button", class: "wcp-vbtn", "aria-label": "Cards", html: IC.grid, onclick: function () { setView("grid"); } });
    var vList = el("button", { type: "button", class: "wcp-vbtn", "aria-label": "List", html: IC.list, onclick: function () { setView("list"); } });
    var tools = el("div", { class: "wcp-tools" }, [
      el("div", { class: "wcp-search" }, [icon("search"), search]),
      chips,
      el("div", { class: "wcp-tools-r" }, [posSel, el("div", { class: "wcp-vt" }, [vGrid, vList])])
    ]);
    var body = el("div", { class: "wcp-body" });
    var foot = el("p", { class: "wcp-foot" });
    [head, fresh, stats, tools, body, foot].forEach(function (n) { root.appendChild(n); });
    body.appendChild(el("div", { class: "wcp-empty", text: "Loading squad…" }));

    function setView(v) { S.view = v; try { localStorage.setItem("wcnl:coach-squad-view", v); } catch (e) {} draw(); }
    function isLine(p, line) { var q = String(p.position || "").toLowerCase(); return line === "Striker" ? /str|for|att|wing/.test(q) : q.indexOf(line.toLowerCase().slice(0, 3)) >= 0; }
    function inFilter(p) {
      if (S.f === "available" && p.status !== "registered") return false;
      if (S.f === "pending" && p.status !== "pending") return false;
      if (S.f === "out" && ["suspended", "injured"].indexOf(p.status) < 0) return false;
      if (S.f === "inactive" && p.status !== "inactive") return false;
      if (S.f === "all" && p.status === "inactive") return false;
      if (S.pos && !isLine(p, S.pos)) return false;
      var q = S.q.trim().toLowerCase();
      if (q && (p.name + " " + p.position + " " + (p.number != null ? "#" + p.number : "")).toLowerCase().indexOf(q) < 0) return false;
      return true;
    }
    function load(first) {
      api("squad.php?action=list").then(function (j) {
        var before = S.list.map(function (p) { return p.id; });
        S.list = j.data || []; S.meta = j.meta || {}; S.err = "";
        var nw = newIds(S.list);
        if (first) S.fresh = nw;
        else { var added = S.list.filter(function (p) { return before.indexOf(p.id) < 0; }); if (added.length) { S.fresh = S.fresh.concat(added.map(function (p) { return p.id; })); toast(added.length === 1 ? added[0].name + " joined your squad" : added.length + " players joined your squad"); } }
        seenSet(S.list.map(function (p) { return p.id; })); lastCount = 0; setNavBadge(0);
        draw();
      }).catch(function (e) { S.err = e.message; draw(); });
    }
    function draw() {
      var c = (S.meta && S.meta.counts) || {}, inSquad = (c.registered || 0) + (c.suspended || 0) + (c.injured || 0);
      stats.innerHTML = "";
      stats.appendChild(statCard("In squad", inSquad, "Approved by the league", "users"));
      stats.appendChild(statCard("Available", c.registered || 0, inSquad ? Math.round((c.registered || 0) * 100 / inSquad) + "% of the squad" : "No players yet", "check", "ok"));
      stats.appendChild(statCard("Awaiting approval", c.pending || 0, (c.pending || 0) ? "New sign-ups and additions" : "Nobody waiting", "clock", "wait"));
      stats.appendChild(statCard("Suspended / injured", (c.suspended || 0) + (c.injured || 0), (c.inactive || 0) ? c.inactive + " inactive" : "Unavailable for selection", "alert", "bad"));

      var fr = S.list.filter(function (p) { return S.fresh.indexOf(p.id) >= 0; });
      fresh.hidden = !fr.length; fresh.innerHTML = "";
      if (fr.length) {
        fresh.appendChild(icon("plus"));
        fresh.appendChild(el("div", {}, [el("strong", { text: fr.length === 1 ? "New in your squad: " : fr.length + " new players: " }), el("span", { text: fr.map(function (p) { return p.name + " (" + stInfo(p).label.toLowerCase() + ")"; }).join(", ") })]));
        fresh.appendChild(el("button", { type: "button", class: "wcp-link", text: "Dismiss", onclick: function () { S.fresh = []; draw(); } }));
      }

      chips.innerHTML = "";
      [["all", "All", inSquad + (c.pending || 0)], ["available", "Available", c.registered || 0], ["pending", "Awaiting approval", c.pending || 0], ["out", "Suspended / injured", (c.suspended || 0) + (c.injured || 0)], ["inactive", "Inactive", c.inactive || 0]]
        .forEach(function (o) {
          if (o[0] === "inactive" && !o[2]) return;
          chips.appendChild(el("button", { type: "button", role: "tab", "aria-selected": S.f === o[0] ? "true" : "false", class: "wcp-chip" + (S.f === o[0] ? " on" : ""), onclick: function () { S.f = o[0]; draw(); } }, [o[1], el("span", { class: "wcp-chip-n", text: String(o[2]) })]));
        });
      vGrid.classList.toggle("on", S.view === "grid"); vList.classList.toggle("on", S.view !== "grid");

      body.innerHTML = "";
      if (S.err && !S.list.length) { body.appendChild(el("div", { class: "wcp-empty wcp-err" }, [el("strong", { text: "Couldn't load the squad. " }), S.err])); return; }
      var rows = S.list.filter(inFilter);
      if (!S.list.length) {
        body.appendChild(el("div", { class: "wcp-empty" }, [el("strong", { text: "No players in your squad yet." }), el("p", { text: "Players appear here as soon as the league office adds them to your team, or when they sign up on the website and choose your team." }), btn("Add a player", "plus", addPlayer, true)]));
      } else if (!rows.length) {
        body.appendChild(el("div", { class: "wcp-empty", text: "No players match this filter." }));
      } else if (S.view === "grid") {
        var g = el("div", { class: "wcp-grid" });
        rows.forEach(function (p) { g.appendChild(card(p)); });
        body.appendChild(g);
      } else {
        var t = el("div", { class: "wcp-table", role: "table" });
        t.appendChild(el("div", { class: "wcp-tr wcp-th", role: "row" }, ["Player", "Position", "Status", "Apps", "Goals", "Assists"].map(function (h) { return el("div", { role: "columnheader", text: h }); })));
        rows.forEach(function (p) {
          var r = el("button", { type: "button", class: "wcp-tr" + (S.fresh.indexOf(p.id) >= 0 ? " wcp-isnew" : ""), role: "row", onclick: function () { detail(p); } }, [
            el("div", { class: "wcp-tname" }, [avatar(p, "s"), el("div", {}, [el("strong", { text: p.name }), S.fresh.indexOf(p.id) >= 0 ? el("span", { class: "wcp-new", text: "New" }) : null])]),
            el("div", { class: "wcp-muted", text: p.position || "–" }), el("div", {}, [badge(p)]),
            el("div", { text: String(p.appearances) }), el("div", { text: String(p.goals) }), el("div", { text: String(p.assists) })
          ]);
          t.appendChild(r);
        });
        body.appendChild(t);
      }
      foot.textContent = "Updated " + new Date().toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }) + " · refreshes every minute · " + "the same list the league office sees in the admin panel.";
    }
    function card(p) {
      var isNew = S.fresh.indexOf(p.id) >= 0, reg = p.registration;
      var src = p.status === "pending" ? (p.source === "website" ? "Signed up on the website" + (p.joined_at ? " " + ago(p.joined_at) : "") : "Added by the league office" + (p.joined_at ? " " + ago(p.joined_at) : "")) : "";
      var checks = [];
      if (p.status === "pending" && reg) {
        checks.push(reg.email_confirmed ? "Email confirmed" : "Email not confirmed yet");
        if (reg.fee && reg.fee !== "none") checks.push(reg.fee === "paid" ? "Fee paid" : reg.fee === "waived" ? "Fee waived" : "Fee not paid yet");
      }
      return el("button", { type: "button", class: "wcp-card" + (isNew ? " wcp-isnew" : "") + (p.status === "pending" ? " wcp-ispend" : ""), onclick: function () { detail(p); } }, [
        el("div", { class: "wcp-card-top" }, [avatar(p), el("div", { class: "wcp-card-id" }, [
          el("div", { class: "wcp-card-n" }, [el("strong", { text: p.name }), p.is_captain ? el("span", { class: "wcp-cap", title: "Captain", text: "C" }) : null]),
          el("div", { class: "wcp-muted", text: [p.position || "Player", p.age ? p.age + " yrs" : ""].filter(Boolean).join(" · ") })
        ]), isNew ? el("span", { class: "wcp-new", text: "New" }) : null]),
        el("div", { class: "wcp-card-mid" }, [badge(p), src ? el("span", { class: "wcp-src", text: src }) : null]),
        checks.length ? el("div", { class: "wcp-checks", text: checks.join(" · ") }) : null,
        el("div", { class: "wcp-mini" }, [["Apps", p.appearances], ["Goals", p.goals], ["Assists", p.assists]].map(function (s) { return el("div", {}, [el("b", { text: String(s[1]) }), el("span", { text: s[0] })]); }))
      ]);
    }
    function detail(p) {
      var s = stInfo(p), reg = p.registration;
      var dl = el("dl", { class: "wcp-dl" });
      function row(k, v) { if (v == null || v === "") return; dl.appendChild(el("dt", { text: k })); dl.appendChild(el("dd", { text: String(v) })); }
      row("Position", p.position); row("Shirt number", p.number != null ? "#" + p.number : "Not set");
      row("Age", p.age); row("Date of birth", p.date_of_birth ? fmtDate(p.date_of_birth) : ""); row("Nationality", p.nationality);
      row("Email", p.email); row("Phone", p.phone_number);
      row("Joined", p.source === "website" ? "Signed up on the website" + (p.joined_at ? ", " + fmtDate(p.joined_at) : "") : (p.joined_at ? fmtDate(p.joined_at) : ""));
      if (reg) { row("Registration ref", reg.ref); row("Email check", reg.email_confirmed ? "Confirmed" : "Not confirmed yet"); if (reg.fee && reg.fee !== "none") row("Registration fee", reg.fee === "paid" ? "Paid" : reg.fee === "waived" ? "Waived" : "Not paid yet"); }
      var body = el("div", { class: "wcp-detail" }, [
        el("div", { class: "wcp-d-top" }, [avatar(p, "l"), el("div", {}, [el("h4", { text: p.name }), el("div", { class: "wcp-muted", text: [p.position, user().team_name].filter(Boolean).join(" · ") }), el("div", { style: "margin-top:8px" }, [badge(p)])])]),
        el("div", { class: "wcp-mini wcp-mini-l" }, [["Appearances", p.appearances], ["Goals", p.goals], ["Assists", p.assists], ["Yellow", p.yellow_cards], ["Red", p.red_cards]].map(function (x) { return el("div", {}, [el("b", { text: String(x[1] || 0) }), el("span", { text: x[0] })]); })),
        s.note ? el("p", { class: "wcp-note wcp-note-" + s.cls, text: s.note }) : null,
        dl,
        el("p", { class: "wcp-muted wcp-small", text: "Details are kept by the league office. To change a name, team, shirt number or status, ask them in Comms or the admin panel (Players & Registrations)." })
      ]);
      var acts = [];
      if (p.public) acts.push({ label: "Public profile", icon: "ext", onClick: function (close) { window.open(mainSite() + "/player/" + p.id, "_blank", "noopener"); close(); } });
      acts.push({ label: "Close", primary: true });
      modal("Player", body, acts);
    }
    function addPlayer() {
      var link = regLink();
      var inp = el("input", { class: "wcp-in", value: link, readonly: true, "aria-label": "Registration link" });
      var body = el("div", { class: "wcp-detail" }, [
        el("p", { text: "New players join your squad through the league, so every portal shows the same list:" }),
        el("ol", { class: "wcp-ol" }, [
          el("li", {}, [el("strong", { text: "Share the registration link. " }), "Your team is already picked. When the player submits the form, they appear here straight away as “Awaiting approval”."]),
          el("li", {}, [el("strong", { text: "Or ask the league office " }), "to add them in the admin panel (Players & Registrations). They appear here as soon as they are saved."])
        ]),
        el("div", { class: "wcp-copy" }, [inp, btn("Copy", "copy", function () { inp.select(); (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { toast("Link copied"); }, function () { document.execCommand("copy"); toast("Link copied"); }); })]),
        el("p", { class: "wcp-muted wcp-small", text: "The website form only takes sign-ups while registration is open (set by the league office)." })
      ]);
      modal("Add a player", body, [{ label: "Message the league office", icon: "msg", onClick: function (close) { close(); go("communications"); } }, { label: "Open the form", icon: "ext", primary: true, onClick: function (close) { window.open(link, "_blank", "noopener"); close(); } }]);
    }
    load(true);
    timer = setInterval(function () { if (!document.hidden) load(false); }, REFRESH);
    function vis() { if (!document.hidden) load(false); }
    document.addEventListener("visibilitychange", vis);
    return function () { clearInterval(timer); document.removeEventListener("visibilitychange", vis); };
  }

  /* ---------------- Analytics page ---------------- */
  function mountAnalytics(root) {
    root.innerHTML = ""; root.className = "wcp-page";
    var S = { range: "season", fx: [], squad: [], a: null, b: null };
    var range = el("select", { class: "wcp-sel", "aria-label": "Period" }, [["season", "Full season"], ["10", "Last 10 matches"], ["5", "Last 5 matches"]].map(function (o) { return el("option", { value: o[0], text: o[1] }); }));
    range.addEventListener("change", function () { S.range = range.value; draw(); });
    root.appendChild(el("div", { class: "wcp-head" }, [
      el("div", {}, [el("h1", { class: "wcp-h1", text: "Performance Analytics" }), el("p", { class: "wcp-sub", text: "Results, goals and squad leaders from your league matches. The same results and player totals are shown on the main website and your team portal." })]),
      el("div", { class: "wcp-acts" }, [range, btn("Export CSV", "dl", exportCsv)])
    ]));
    var body = el("div", { class: "wcp-body" }, [el("div", { class: "wcp-empty", text: "Loading…" })]);
    root.appendChild(body);
    var tid = user().team_id;
    Promise.all([api("fixtures.php?action=list&type=all&team_id=" + tid).catch(function () { return { data: [] }; }), api("squad.php?action=list").catch(function () { return { data: [] }; })]).then(function (r) {
      S.fx = (r[0].data || []).filter(function (f) { return f.home_score != null && f.away_score != null && f.home_score !== "" && String(f.status || "").toLowerCase() !== "scheduled"; })
        .map(function (f) {
          var home = !!f.is_home || String(f.home_team_id) === String(tid), gf = +(home ? f.home_score : f.away_score), ga = +(home ? f.away_score : f.home_score);
          return { id: f.id, date: f.match_date, opp: f.opponent_name || (home ? f.away_team_name : f.home_team_name), home: home, gf: gf, ga: ga, res: gf > ga ? "W" : gf === ga ? "D" : "L", comp: f.competition_name || "" };
        }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
      S.squad = (r[1].data || []).filter(function (p) { return p.status !== "inactive"; });
      draw();
    });
    function matches() { var n = S.range === "season" ? 0 : +S.range; return n ? S.fx.slice(-n) : S.fx; }
    function draw() {
      body.innerHTML = "";
      var m = matches(), w = 0, d = 0, l = 0, gf = 0, ga = 0, cs = 0;
      m.forEach(function (x) { if (x.res === "W") w++; else if (x.res === "D") d++; else l++; gf += x.gf; ga += x.ga; if (!x.ga) cs++; });
      var st = el("div", { class: "wcp-stats wcp-stats-6" });
      st.appendChild(statCard("Played", m.length, w + "W " + d + "D " + l + "L", "trophy"));
      st.appendChild(statCard("Points per game", m.length ? ((w * 3 + d) / m.length).toFixed(2) : "–", (w * 3 + d) + " points", "trend"));
      st.appendChild(statCard("Goals scored", gf, m.length ? (gf / m.length).toFixed(1) + " per match" : "No results yet", "target", "ok"));
      st.appendChild(statCard("Goals conceded", ga, m.length ? (ga / m.length).toFixed(1) + " per match" : "No results yet", "shield", "bad"));
      st.appendChild(statCard("Clean sheets", cs, m.length ? Math.round(cs * 100 / m.length) + "% of matches" : "–", "shield"));
      st.appendChild(statCard("Goal difference", (gf - ga > 0 ? "+" : "") + (gf - ga), "", "trend"));
      body.appendChild(st);
      if (!m.length) {
        body.appendChild(el("div", { class: "wcp-empty" }, [el("strong", { text: "No results yet." }), el("p", { text: "Charts fill in as soon as your first match result is entered by the league office." })]));
      } else {
        var form = el("div", { class: "wcp-form" }, m.slice(-5).map(function (x) { return el("span", { class: "wcp-res wcp-res-" + x.res, title: (x.home ? "vs " : "at ") + x.opp + " " + x.gf + "-" + x.ga, text: x.res }); }));
        body.appendChild(panel("Form (last " + Math.min(5, m.length) + ")", form));
        body.appendChild(panel("Goals per match", chart(m.slice(-12))));
        var tbl = el("div", { class: "wcp-table" });
        tbl.appendChild(el("div", { class: "wcp-tr wcp-th wcp-tr-r" }, ["Date", "Opponent", "Score", "Result"].map(function (h) { return el("div", { text: h }); })));
        m.slice().reverse().forEach(function (x) { tbl.appendChild(el("div", { class: "wcp-tr wcp-tr-r" }, [el("div", { class: "wcp-muted", text: fmtDate(x.date) }), el("div", { text: (x.home ? "vs " : "at ") + x.opp }), el("div", { text: x.gf + " - " + x.ga }), el("div", {}, [el("span", { class: "wcp-res wcp-res-" + x.res, text: x.res })])])); });
        body.appendChild(panel("Results", tbl));
      }
      body.appendChild(leaders());
      body.appendChild(compare());
    }
    function panel(title, content, extra) { return el("div", { class: "wcp-panel" }, [el("div", { class: "wcp-panel-h" }, [el("h3", { text: title }), extra || null]), content]); }
    function chart(m) {
      var max = Math.max(3, Math.max.apply(null, m.map(function (x) { return Math.max(x.gf, x.ga); }))), W = 640, H = 200, pad = 28, bw = (W - pad * 2) / m.length;
      var svg = '<svg viewBox="0 0 ' + W + ' ' + (H + 34) + '" class="wcp-chart" role="img" aria-label="Goals scored and conceded per match">';
      for (var g = 0; g <= max; g++) { var y = H - (g / max) * (H - 10); svg += '<line x1="' + pad + '" x2="' + (W - 6) + '" y1="' + y + '" y2="' + y + '" class="wcp-gl"/><text x="' + (pad - 8) + '" y="' + (y + 4) + '" class="wcp-gt" text-anchor="end">' + g + '</text>'; }
      m.forEach(function (x, i) {
        var x0 = pad + i * bw + bw * 0.15, w = bw * 0.33, h1 = (x.gf / max) * (H - 10), h2 = (x.ga / max) * (H - 10);
        svg += '<rect x="' + x0 + '" y="' + (H - h1) + '" width="' + w + '" height="' + h1 + '" rx="3" class="wcp-b1"><title>' + esc(x.opp) + ': scored ' + x.gf + '</title></rect>';
        svg += '<rect x="' + (x0 + w + 2) + '" y="' + (H - h2) + '" width="' + w + '" height="' + h2 + '" rx="3" class="wcp-b2"><title>' + esc(x.opp) + ': conceded ' + x.ga + '</title></rect>';
        svg += '<text x="' + (x0 + w) + '" y="' + (H + 16) + '" text-anchor="middle" class="wcp-gt">' + esc(fmtShort(x.date)) + '</text>';
        svg += '<text x="' + (x0 + w) + '" y="' + (H + 30) + '" text-anchor="middle" class="wcp-gt wcp-gt2">' + esc(String(x.opp).split(" ")[0].slice(0, 10)) + '</text>';
      });
      svg += "</svg>";
      return el("div", {}, [el("div", { html: svg }), el("div", { class: "wcp-legend" }, [el("span", { class: "wcp-lg1", text: "Scored" }), el("span", { class: "wcp-lg2", text: "Conceded" })])]);
    }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
    function leaders() {
      var box = el("div", { class: "wcp-lead" });
      [["Top scorers", "goals"], ["Most assists", "assists"], ["Most appearances", "appearances"]].forEach(function (k) {
        var top = S.squad.filter(function (p) { return p[k[1]] > 0; }).sort(function (a, b) { return b[k[1]] - a[k[1]]; }).slice(0, 5);
        box.appendChild(el("div", { class: "wcp-panel" }, [el("div", { class: "wcp-panel-h" }, [el("h3", { text: k[0] })]),
          top.length ? el("ol", { class: "wcp-ranks" }, top.map(function (p) { return el("li", {}, [avatar(p, "s"), el("span", { text: p.name }), el("b", { text: String(p[k[1]]) })]); }))
            : el("p", { class: "wcp-muted wcp-small", text: "Nothing recorded yet." })]));
      });
      return box;
    }
    function compare() {
      var ps = S.squad.slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
      if (ps.length < 2) return el("div");
      if (S.a == null) S.a = ps[0].id; if (S.b == null) S.b = ps[1].id;
      function sel(key) { var s = el("select", { class: "wcp-sel", "aria-label": key === "a" ? "First player" : "Second player" }, ps.map(function (p) { return el("option", { value: p.id, text: p.name, selected: String(p.id) === String(S[key]) }); })); s.addEventListener("change", function () { S[key] = +s.value; draw(); }); return s; }
      var A = ps.filter(function (p) { return p.id === S.a; })[0] || ps[0], B = ps.filter(function (p) { return p.id === S.b; })[0] || ps[1];
      var rows = el("div", { class: "wcp-cmp" });
      [["Appearances", "appearances"], ["Goals", "goals"], ["Assists", "assists"], ["Yellow cards", "yellow_cards"], ["Red cards", "red_cards"]].forEach(function (k) {
        var a = A[k[1]] || 0, b = B[k[1]] || 0, mx = Math.max(1, a, b);
        rows.appendChild(el("div", { class: "wcp-cmp-r" }, [el("b", { text: String(a) }), el("div", { class: "wcp-cmp-bar l" }, [el("i", { style: "width:" + (a * 100 / mx) + "%" })]), el("span", { text: k[0] }), el("div", { class: "wcp-cmp-bar r" }, [el("i", { style: "width:" + (b * 100 / mx) + "%" })]), el("b", { text: String(b) })]));
      });
      return panel("Player comparison", el("div", {}, [el("div", { class: "wcp-cmp-h" }, [sel("a"), el("span", { class: "wcp-muted", text: "vs" }), sel("b")]), rows]));
    }
    function exportCsv() {
      var m = matches(); if (!m.length) { toast("No results to export yet."); return; }
      var out = [["Date", "Opponent", "Home/Away", "Scored", "Conceded", "Result", "Competition"]].concat(m.map(function (x) { return [x.date, x.opp, x.home ? "Home" : "Away", x.gf, x.ga, x.res, x.comp]; }))
        .map(function (r) { return r.map(function (v) { v = v == null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(","); }).join("\r\n");
      var a = el("a", { href: URL.createObjectURL(new Blob(["﻿" + out], { type: "text/csv" })), download: "results-" + teamSlug() + ".csv" });
      document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 300);
    }
    return function () {};
  }

  /* ---------------- Dashboard: training card ---------------- */
  function mountTraining(root) {
    root.innerHTML = ""; root.className = "wcp-panel wcp-train";
    var list = el("div", { class: "wcp-tlist" }, [el("p", { class: "wcp-muted wcp-small", text: "Loading…" })]);
    root.appendChild(el("div", { class: "wcp-panel-h" }, [el("h3", { text: "Training sessions" }), el("button", { type: "button", class: "wcp-link", text: "View all", onclick: function () { go("training"); } })]));
    root.appendChild(list);
    api("training.php?action=list&team_id=" + (user().team_id || 0) + "&status=all").then(function (j) {
      var rows = (j.data || []).slice(0, 3); list.innerHTML = "";
      if (!rows.length) throw new Error("none");
      rows.forEach(function (t) {
        var st = String(t.status || "draft"), due = t.deadline ? "Due " + fmtShort(t.deadline) : (t.created_at ? "Created " + fmtShort(t.created_at) : "");
        list.appendChild(el("button", { type: "button", class: "wcp-titem", onclick: function () { go("training"); } }, [
          el("div", { class: "wcp-titem-h" }, [el("strong", { text: t.title || t.topic || "Training session" }), el("span", { class: "wcp-badge wcp-" + (st === "published" ? "ok" : st === "completed" ? "off" : "wait"), text: st.charAt(0).toUpperCase() + st.slice(1) })]),
          el("div", { class: "wcp-muted wcp-small", text: [t.topic && t.title ? t.topic : "", due, (+t.player_response_count || 0) + " response" + (+t.player_response_count === 1 ? "" : "s")].filter(Boolean).join(" · ") })
        ]));
      });
    }).catch(function () {
      list.innerHTML = "";
      list.appendChild(el("div", { class: "wcp-empty wcp-empty-s" }, [el("p", { text: "No training sessions yet." }), btn("Plan a session", "book", function () { go("training"); }, true)]));
    });
    return function () {};
  }

  var KINDS = { squad: mountSquad, analytics: mountAnalytics, "training-card": mountTraining };
  window.__wcnlCoachMount = function (kind, node) { var f = KINDS[kind]; if (!f || !node) return null; try { return f(node); } catch (e) { console.error(e); return null; } };

  /* ---------------- styles (admin-panel look; light + dark via the portal's colour variables) ---------------- */
  var css = [
    ".wcp-page{display:grid;gap:20px;min-width:0}",
    ".wcp-head{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start;justify-content:space-between}",
    ".wcp-h1{font-size:24px;font-weight:700;color:hsl(var(--foreground));margin:0}.wcp-sub{color:hsl(var(--muted-foreground));margin:4px 0 0;max-width:720px;font-size:14px;line-height:1.5}",
    ".wcp-acts{display:flex;gap:8px;flex-wrap:wrap;align-items:center}",
    ".wcp-btn{display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 14px;border-radius:10px;border:1.5px solid hsl(var(--primary));background:hsl(var(--card));color:hsl(var(--primary));font-weight:600;font-size:14px;cursor:pointer;white-space:nowrap}",
    ".wcp-btn:hover{background:hsl(var(--secondary))}.wcp-btn-p{background:hsl(var(--primary));color:hsl(var(--primary-foreground))}.wcp-btn-p:hover{background:hsl(var(--primary));filter:brightness(1.12)}",
    ".wcp-ic{display:inline-flex;width:18px;height:18px;flex:none}.wcp-ic svg{width:100%;height:100%}",
    ".wcp-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}.wcp-stats-6{grid-template-columns:repeat(6,minmax(0,1fr))}",
    "@media(max-width:1200px){.wcp-stats-6{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:900px){.wcp-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}",
    ".wcp-stat{background:hsl(var(--card));border:1px solid hsl(var(--border));border-radius:14px;padding:18px;min-width:0;box-shadow:var(--shadow-card)}",
    ".wcp-stat-ic{width:40px;height:40px;border-radius:10px;background:hsl(var(--secondary));color:hsl(var(--primary));display:grid;place-items:center;margin-bottom:12px}.wcp-stat-ic .wcp-ic{width:20px;height:20px}",
    ".wcp-stat-ok .wcp-stat-ic{background:hsl(var(--success)/.12);color:hsl(var(--success))}.wcp-stat-wait .wcp-stat-ic{background:hsl(var(--warning)/.16);color:hsl(38 92% 40%)}.wcp-stat-bad .wcp-stat-ic{background:hsl(var(--destructive)/.12);color:hsl(var(--destructive))}",
    "html.dark .wcp-stat-wait .wcp-stat-ic{color:hsl(var(--warning))}html.dark .wcp-stat-bad .wcp-stat-ic{color:hsl(0 84% 70%)}",
    ".wcp-stat-l{font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:hsl(var(--muted-foreground))}",
    ".wcp-stat-v{font-size:28px;font-weight:700;color:hsl(var(--primary));line-height:1.2;margin-top:2px}.wcp-stat-s{font-size:12px;color:hsl(var(--muted-foreground));margin-top:4px}",
    ".wcp-fresh[hidden]{display:none!important}.wcp-fresh{display:flex;gap:12px;align-items:center;padding:12px 16px;border-radius:12px;border:1px solid #c9a227;background:hsl(var(--accent)/.14);color:hsl(var(--foreground));font-size:14px}",
    "html.dark .wcp-fresh{background:rgba(201,162,39,.14)}.wcp-fresh>div{flex:1;min-width:0}.wcp-fresh .wcp-ic{color:#a88514}html.dark .wcp-fresh .wcp-ic{color:#e8c547}",
    ".wcp-link{background:none;border:0;color:hsl(var(--primary));font-weight:600;cursor:pointer;font-size:13px;padding:4px}",
    ".wcp-tools{display:flex;flex-wrap:wrap;gap:12px;align-items:center}.wcp-tools-r{display:flex;gap:8px;margin-left:auto;align-items:center}",
    ".wcp-search{position:relative;flex:1 1 240px;max-width:340px}.wcp-search .wcp-ic{position:absolute;left:12px;top:50%;transform:translateY(-50%);color:hsl(var(--muted-foreground));width:16px;height:16px}",
    ".wcp-in{width:100%;height:40px;border-radius:10px;border:1px solid hsl(var(--input));background:hsl(var(--background));color:hsl(var(--foreground));padding:0 12px;font-size:14px}.wcp-search .wcp-in{padding-left:36px}",
    ".wcp-in:focus,.wcp-sel:focus{outline:2px solid hsl(var(--ring));outline-offset:1px}",
    ".wcp-sel{height:40px;border-radius:10px;border:1px solid hsl(var(--input));background:hsl(var(--background));color:hsl(var(--foreground));padding:0 10px;font-size:14px;max-width:100%}",
    ".wcp-chips{display:flex;gap:6px;flex-wrap:wrap}",
    ".wcp-chip{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 12px;border-radius:999px;border:1px solid hsl(var(--border));background:hsl(var(--card));color:hsl(var(--foreground));font-size:13px;font-weight:500;cursor:pointer}",
    ".wcp-chip.on{background:hsl(var(--primary));border-color:hsl(var(--primary));color:hsl(var(--primary-foreground))}.wcp-chip-n{font-size:11px;font-weight:700;min-width:20px;padding:1px 6px;border-radius:999px;background:hsl(var(--muted));color:hsl(var(--muted-foreground))}",
    ".wcp-chip.on .wcp-chip-n{background:rgba(255,255,255,.22);color:inherit}html.dark .wcp-chip.on .wcp-chip-n{background:rgba(0,0,0,.18)}",
    ".wcp-vt{display:flex;border:1px solid hsl(var(--border));border-radius:10px;overflow:hidden}.wcp-vbtn{width:38px;height:38px;display:grid;place-items:center;background:hsl(var(--card));border:0;color:hsl(var(--muted-foreground));cursor:pointer}.wcp-vbtn svg{width:16px;height:16px}.wcp-vbtn.on{background:hsl(var(--primary));color:hsl(var(--primary-foreground))}",
    ".wcp-body{min-width:0;display:grid;gap:20px;align-content:start}.wcp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}",
    ".wcp-card{display:grid;gap:12px;text-align:left;background:hsl(var(--card));border:1px solid hsl(var(--border));border-radius:14px;padding:16px;cursor:pointer;color:hsl(var(--foreground));box-shadow:var(--shadow-card);transition:border-color .15s,box-shadow .15s;min-width:0;font:inherit}",
    ".wcp-card:hover{border-color:hsl(var(--primary)/.5);box-shadow:0 6px 18px rgba(10,31,68,.08)}.wcp-card.wcp-ispend{border-style:dashed;border-color:hsl(var(--warning)/.7)}.wcp-isnew{box-shadow:0 0 0 2px #c9a227 inset}",
    ".wcp-card-top{display:flex;gap:12px;align-items:center;min-width:0}.wcp-card-id{flex:1;min-width:0}.wcp-card-n{display:flex;gap:6px;align-items:center}.wcp-card-n strong{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".wcp-card-mid{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.wcp-src,.wcp-checks{font-size:12px;color:hsl(var(--muted-foreground))}",
    ".wcp-av{position:relative;width:48px;height:48px;border-radius:50%;background:hsl(var(--secondary));color:hsl(var(--primary));display:grid;place-items:center;font-weight:700;font-size:15px;flex:none;border:2px solid hsl(var(--border))}",
    ".wcp-av img{width:100%;height:100%;border-radius:50%;object-fit:cover}.wcp-av-s{width:34px;height:34px;font-size:12px}.wcp-av-l{width:76px;height:76px;font-size:22px}",
    ".wcp-no{position:absolute;right:-6px;bottom:-4px;min-width:20px;height:20px;padding:0 4px;border-radius:999px;background:#0a1f44;color:#fff;border:1.5px solid #c9a227;font-size:10px;font-weight:700;display:grid;place-items:center}.wcp-av-s .wcp-no{display:none}",
    ".wcp-cap{font-size:10px;font-weight:800;width:18px;height:18px;border-radius:50%;background:#c9a227;color:#0a1f44;display:grid;place-items:center}",
    ".wcp-new{font-size:10px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;padding:3px 8px;border-radius:999px;background:#c9a227;color:#0a1f44;margin-left:6px}",
    ".wcp-badge{display:inline-flex;align-items:center;font-size:12px;font-weight:600;padding:3px 10px;border-radius:999px;border:1px solid transparent;white-space:nowrap}",
    ".wcp-ok{background:hsl(var(--success)/.1);color:hsl(var(--success));border-color:hsl(var(--success)/.3)}",
    ".wcp-wait{background:hsl(var(--warning)/.14);color:hsl(32 90% 34%);border-color:hsl(var(--warning)/.4)}html.dark .wcp-wait{color:hsl(var(--warning))}",
    ".wcp-bad{background:hsl(var(--destructive)/.1);color:hsl(var(--destructive));border-color:hsl(var(--destructive)/.3)}html.dark .wcp-bad{color:hsl(0 84% 72%);border-color:hsl(0 84% 60%/.4)}",
    ".wcp-off{background:hsl(var(--muted));color:hsl(var(--muted-foreground));border-color:hsl(var(--border))}",
    "html.dark .wcp-ok{color:hsl(142 70% 55%)}",
    ".wcp-mini{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;border-top:1px solid hsl(var(--border));padding-top:10px}.wcp-mini>div{text-align:center}.wcp-mini b{display:block;font-size:17px;color:hsl(var(--primary))}.wcp-mini span{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:hsl(var(--muted-foreground))}",
    ".wcp-mini-l{grid-template-columns:repeat(5,1fr)}",
    ".wcp-muted{color:hsl(var(--muted-foreground));font-size:13px}.wcp-small{font-size:12px;line-height:1.5}",
    ".wcp-table{background:hsl(var(--card));border:1px solid hsl(var(--border));border-radius:14px;overflow:hidden}",
    ".wcp-tr{display:grid;grid-template-columns:minmax(0,2.4fr) minmax(0,1.1fr) minmax(0,1.4fr) repeat(3,minmax(0,.6fr));gap:10px;align-items:center;padding:10px 16px;border:0;border-bottom:1px solid hsl(var(--border));width:100%;background:none;text-align:left;color:hsl(var(--foreground));font:inherit;font-size:14px;cursor:pointer}",
    ".wcp-tr:last-child{border-bottom:0}.wcp-tr:hover:not(.wcp-th){background:hsl(var(--muted)/.5)}.wcp-th{cursor:default;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;color:hsl(var(--muted-foreground));background:hsl(var(--muted)/.4)}",
    ".wcp-tr-r{grid-template-columns:minmax(0,1fr) minmax(0,2fr) minmax(0,.7fr) minmax(0,.6fr);cursor:default}",
    ".wcp-tname{display:flex;gap:10px;align-items:center;min-width:0}.wcp-tname strong{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    "@media(max-width:700px){.wcp-tr{grid-template-columns:minmax(0,1fr) auto}.wcp-tr>div:nth-child(2),.wcp-tr>div:nth-child(n+4){display:none}.wcp-tr-r{grid-template-columns:minmax(0,1fr) auto auto}.wcp-tr-r>div:nth-child(2){display:block}.wcp-tr-r>div:first-child{display:none}.wcp-tools-r{margin-left:0}.wcp-search{max-width:none}}",
    ".wcp-empty{background:hsl(var(--card));border:1px dashed hsl(var(--border));border-radius:14px;padding:32px;text-align:center;color:hsl(var(--muted-foreground));display:grid;gap:10px;justify-items:center}.wcp-empty strong{color:hsl(var(--foreground))}.wcp-empty p{margin:0;max-width:520px}",
    ".wcp-empty-s{padding:20px}.wcp-err{border-color:hsl(var(--destructive)/.5)}",
    ".wcp-foot{font-size:12px;color:hsl(var(--muted-foreground));margin:0}",
    ".wcp-modal-bg{position:fixed;inset:0;z-index:80;background:rgba(5,12,30,.55);display:grid;place-items:center;padding:16px}",
    ".wcp-modal{width:min(560px,100%);max-height:calc(var(--wvh,1vh)*90);overflow:auto;background:hsl(var(--card));color:hsl(var(--foreground));border-radius:16px;border:1px solid hsl(var(--border));box-shadow:0 24px 60px rgba(0,0,0,.3)}",
    ".wcp-modal-h{display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid hsl(var(--border))}.wcp-modal-h h3{margin:0;font-size:17px}.wcp-x{width:32px;height:32px;border:0;background:none;color:hsl(var(--muted-foreground));cursor:pointer;border-radius:8px}.wcp-x svg{width:18px;height:18px}.wcp-x:hover{background:hsl(var(--muted))}",
    ".wcp-modal-b{padding:20px}.wcp-modal-f{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;padding:14px 20px;border-top:1px solid hsl(var(--border))}",
    ".wcp-detail{display:grid;gap:16px;font-size:14px}.wcp-detail p{margin:0;line-height:1.55}.wcp-d-top{display:flex;gap:16px;align-items:center}.wcp-d-top h4{margin:0;font-size:19px}",
    ".wcp-dl{display:grid;grid-template-columns:auto 1fr;gap:8px 16px;margin:0}.wcp-dl dt{color:hsl(var(--muted-foreground))}.wcp-dl dd{margin:0;font-weight:500;word-break:break-word}",
    ".wcp-note{padding:10px 12px;border-radius:10px;font-size:13px}.wcp-note-wait{background:hsl(var(--warning)/.12);border:1px solid hsl(var(--warning)/.35)}.wcp-note-ok{background:hsl(var(--success)/.08);border:1px solid hsl(var(--success)/.25)}.wcp-note-bad{background:hsl(var(--destructive)/.08);border:1px solid hsl(var(--destructive)/.25)}.wcp-note-off{background:hsl(var(--muted))}",
    ".wcp-ol{list-style:decimal;margin:0;padding-left:20px;display:grid;gap:8px;line-height:1.5}.wcp-copy{display:flex;gap:8px}.wcp-copy .wcp-in{flex:1;min-width:0;font-size:13px}",
    ".wcp-navnew{margin-left:auto;font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px;background:#c9a227;color:#0a1f44;white-space:nowrap}",
    ".wcp-panel{background:hsl(var(--card));border:1px solid hsl(var(--border));border-radius:14px;padding:18px;min-width:0;box-shadow:var(--shadow-card)}",
    ".wcp-panel-h{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}.wcp-panel-h h3{margin:0;font-size:15px;font-weight:600;color:hsl(var(--foreground))}",
    ".wcp-form{display:flex;gap:8px}.wcp-res{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:8px;font-weight:800;font-size:13px;color:#fff}.wcp-res-W{background:hsl(var(--success))}.wcp-res-D{background:hsl(38 92% 45%)}.wcp-res-L{background:hsl(0 72% 52%)}",
    ".wcp-chart{width:100%;max-width:820px;max-height:280px;height:auto;display:block;margin:0 auto}.wcp-gl{stroke:hsl(var(--border));stroke-width:1}.wcp-gt{fill:hsl(var(--muted-foreground));font-size:11px}.wcp-gt2{font-size:10px}.wcp-b1{fill:#0a1f44}html.dark .wcp-b1{fill:#5b8def}.wcp-b2{fill:#c9a227}",
    ".wcp-legend{display:flex;gap:16px;justify-content:center;font-size:12px;color:hsl(var(--muted-foreground))}.wcp-legend span::before{content:'';display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}.wcp-lg1::before{background:#0a1f44}html.dark .wcp-lg1::before{background:#5b8def}.wcp-lg2::before{background:#c9a227}",
    ".wcp-lead{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}@media(max-width:900px){.wcp-lead{grid-template-columns:minmax(0,1fr)}}",
    ".wcp-ranks{list-style:none;margin:0;padding:0;display:grid;gap:8px;counter-reset:r}.wcp-ranks li{display:flex;align-items:center;gap:10px;counter-increment:r;font-size:14px;min-width:0}.wcp-ranks li::before{content:counter(r);width:18px;color:hsl(var(--muted-foreground));font-size:12px;font-weight:700}",
    ".wcp-ranks li span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wcp-ranks li b{color:hsl(var(--primary))}",
    ".wcp-cmp-h{display:flex;gap:10px;align-items:center;margin-bottom:14px;flex-wrap:wrap}.wcp-cmp-h .wcp-sel{flex:1 1 180px}",
    ".wcp-cmp{display:grid;gap:10px}.wcp-cmp-r{display:grid;grid-template-columns:32px minmax(0,1fr) 110px minmax(0,1fr) 32px;gap:10px;align-items:center;font-size:13px}.wcp-cmp-r span{text-align:center;color:hsl(var(--muted-foreground))}.wcp-cmp-r b:last-child{text-align:right}",
    ".wcp-cmp-bar{height:10px;border-radius:999px;background:hsl(var(--muted));overflow:hidden;display:flex}.wcp-cmp-bar.l{justify-content:flex-end}.wcp-cmp-bar i{display:block;height:100%;border-radius:999px;background:#0a1f44}html.dark .wcp-cmp-bar i{background:#5b8def}.wcp-cmp-bar.r i{background:#c9a227}",
    "@media(max-width:560px){.wcp-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.wcp-card{padding:12px;gap:8px}.wcp-card-top{flex-direction:column;align-items:flex-start;gap:8px}.wcp-card-n strong{font-size:14px;white-space:normal}.wcp-av{width:42px;height:42px;font-size:13px}.wcp-src,.wcp-checks{display:none}.wcp-mini b{font-size:15px}.wcp-mini span{font-size:10px;letter-spacing:0}.wcp-new{position:absolute;top:10px;right:10px;margin:0}.wcp-card{position:relative}.wcp-badge{font-size:11px;padding:2px 8px}.wcp-stat{padding:14px}.wcp-stat-v{font-size:24px}}",
    ".wcp-tlist{display:grid;gap:10px}.wcp-titem{display:grid;gap:6px;text-align:left;padding:12px;border-radius:10px;border:0;background:hsl(var(--muted)/.5);color:hsl(var(--foreground));cursor:pointer;font:inherit}.wcp-titem:hover{background:hsl(var(--muted))}.wcp-titem-h{display:flex;justify-content:space-between;gap:10px;align-items:center}.wcp-titem-h strong{font-size:14px;font-weight:600}"
  ].join("");
  var st = document.createElement("style"); st.id = "wcnl-coach-pages"; st.textContent = css; document.head.appendChild(st);
})();
