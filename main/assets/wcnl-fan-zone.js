/*!
 * WCNL Fan Zone (added 2026-12-13)
 * A small, self-contained widget for the public portal:
 *   - follow a team (saved in the browser), highlighted across the site
 *   - next match with countdown, add-to-calendar and share buttons
 *   - score predictions with a running points tally (kept in the browser)
 *   - recent form and quick link to the team portal
 * Needs: wcnl-team-links.js loaded first. Reads the existing public API
 * (teams.php, fixtures.php), so no database changes are required.
 */
(function () {
  if (window.__wcnlFanZone) return;
  window.__wcnlFanZone = true;

  var cfg = window.WNCL_CONFIG || {};
  var API_BASES = (cfg.FAN_ZONE_API_BASES || ["/api", "/public-portal/api"]);
  var KEY_TEAM = "wcnl:followTeam";        // slug
  var KEY_TEAM_ID = "wcnl:followTeamId";
  var KEY_PRED = "wcnl:predictions";       // { fixtureId: {h,a,teamId,ts} }
  var slugify = (window.WCNL && window.WCNL.slugify) || function (v) {
    return String(v).toLowerCase().trim().replace(/\s+/g, "-").replace(/[^\w\-]+/g, "").replace(/\-\-+/g, "-").replace(/^-+|-+$/g, "");
  };
  var portalUrl = (window.WCNL && window.WCNL.teamPortalUrl) || function (n) { return "https://team.westcnl.com/" + slugify(n); };

  // ---------- storage ----------
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
  function preds() { try { return JSON.parse(lsGet(KEY_PRED, "{}")) || {}; } catch (e) { return {}; } }
  function savePreds(p) { lsSet(KEY_PRED, JSON.stringify(p)); }

  // ---------- api ----------
  function api(path) {
    var i = 0;
    function next() {
      if (i >= API_BASES.length) return Promise.reject(new Error("API unavailable"));
      var url = API_BASES[i++].replace(/\/+$/, "") + path;
      return fetch(url, { headers: { Accept: "application/json" } }).then(function (r) {
        if (r.status === 404) return next();
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      }).then(function (j) { return j && j.success === false ? Promise.reject(new Error(j.message || "error")) : j; });
    }
    return next();
  }
  var teamsCache = null;
  function loadTeams() {
    if (teamsCache) return Promise.resolve(teamsCache);
    return api("/teams.php?action=list").then(function (j) { teamsCache = (j && j.data) || []; return teamsCache; });
  }
  function loadFixtures(teamId, type, limit) {
    return api("/fixtures.php?action=list&team_id=" + encodeURIComponent(teamId) + "&type=" + type + (limit ? "&limit=" + limit : ""))
      .then(function (j) { return (j && j.data) || []; });
  }

  // ---------- helpers ----------
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === "class") n.className = attrs[k];
      else if (k === "text") n.textContent = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] != null && attrs[k] !== false) n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function logoSrc(u) {
    if (!u) return "";
    if (/^(https?:)?\/\//.test(u) || u.charAt(0) === "/" || u.indexOf("data:") === 0) return u;
    return "/" + u;
  }
  function badge(team, size) {
    var wrap = el("span", { class: "wfz-badge", style: "width:" + size + "px;height:" + size + "px" });
    var initials = (team.name || "?").split(/\s+/).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase();
    var src = logoSrc(team.logo);
    if (src) {
      var img = el("img", { src: src, alt: "", loading: "lazy" });
      img.onerror = function () { wrap.textContent = initials; };
      wrap.appendChild(img);
    } else wrap.textContent = initials;
    return wrap;
  }
  function teamAnchor(name) {
    var sameSite = false;
    try { sameSite = new URL(portalUrl(name), location.href).host === location.host; } catch (e) {}
    var a = el("a", { href: portalUrl(name), class: "wfz-teamlink", text: name });
    if (!sameSite) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
    return a;
  }
  function kickoff(f) {
    if (!f.date) return null;
    var t = (f.time && /^\d{1,2}:\d{2}/.test(f.time)) ? f.time.slice(0, 5) : "15:00";
    var d = new Date(f.date + "T" + t + ":00");
    return isNaN(d) ? null : d;
  }
  function fmtDate(d) {
    try { return d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }) + " · " + d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }); }
    catch (e) { return d.toString(); }
  }
  function countdown(d) {
    var ms = d - new Date();
    if (ms <= 0) return "Kick-off time!";
    var m = Math.floor(ms / 60000), days = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
    return (days ? days + "d " : "") + h + "h " + mm + "m to kick-off";
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function icsDate(d) { return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + "T" + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + "00Z"; }
  function downloadIcs(f) {
    var d = kickoff(f); if (!d) return;
    var end = new Date(d.getTime() + 2 * 3600000);
    var title = f.homeTeam.name + " vs " + f.awayTeam.name;
    var esc = function (s) { return String(s || "").replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n"); };
    var ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//WCNL//Fan Zone//EN", "BEGIN:VEVENT",
      "UID:wcnl-fixture-" + f.id + "@westcnl.com", "DTSTAMP:" + icsDate(new Date()),
      "DTSTART:" + icsDate(d), "DTEND:" + icsDate(end), "SUMMARY:" + esc(title),
      "LOCATION:" + esc(f.venue), "DESCRIPTION:" + esc((f.division ? f.division + " · " : "") + "WCNL fixture. " + location.origin + "/fixtures"),
      "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    var a = el("a", { href: URL.createObjectURL(new Blob([ics], { type: "text/calendar" })), download: "wcnl-" + slugify(title) + ".ics" });
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function shareLinks(text, url) {
    var t = encodeURIComponent(text), u = encodeURIComponent(url);
    var row = el("div", { class: "wfz-share" });
    if (navigator.share) row.appendChild(el("button", { type: "button", class: "wfz-btn", text: "Share", onclick: function () { navigator.share({ title: "WCNL", text: text, url: url }).catch(function () {}); } }));
    row.appendChild(el("a", { class: "wfz-btn", target: "_blank", rel: "noopener noreferrer", href: "https://wa.me/?text=" + t + "%20" + u, text: "WhatsApp" }));
    row.appendChild(el("a", { class: "wfz-btn", target: "_blank", rel: "noopener noreferrer", href: "https://twitter.com/intent/tweet?text=" + t + "&url=" + u, text: "X" }));
    row.appendChild(el("a", { class: "wfz-btn", target: "_blank", rel: "noopener noreferrer", href: "https://www.facebook.com/sharer/sharer.php?u=" + u, text: "Facebook" }));
    return row;
  }
  function highlightFollowed(slug) {
    document.querySelectorAll("a.wcnl-team-link[data-wcnl-team]").forEach(function (a) {
      a.classList.toggle("wcnl-team-fav", !!slug && a.getAttribute("data-wcnl-team") === slug);
    });
  }

  // ---------- predictions scoring ----------
  function outcome(h, a) { return h > a ? "H" : h < a ? "A" : "D"; }
  function scorePredictions(results) {
    var p = preds(), pts = 0, exact = 0, right = 0, settled = 0;
    results.forEach(function (f) {
      var pr = p[f.id];
      if (!pr || f.homeScore == null || f.awayScore == null) return;
      settled++;
      if (pr.h === f.homeScore && pr.a === f.awayScore) { pts += 3; exact++; }
      else if (outcome(pr.h, pr.a) === outcome(f.homeScore, f.awayScore)) { pts += 1; right++; }
    });
    return { pts: pts, exact: exact, right: right, settled: settled };
  }

  // ---------- UI ----------
  var root, panel, body, fab, timer;
  function build() {
    root = el("div", { class: "wfz-root" });
    fab = el("button", { type: "button", class: "wfz-fab", "aria-expanded": "false", "aria-controls": "wfz-panel", onclick: toggle }, [
      el("span", { class: "wfz-star", "aria-hidden": "true", text: "★" }), el("span", { class: "wfz-fab-label", text: "Fan Zone" })
    ]);
    body = el("div", { class: "wfz-body" });
    panel = el("section", { id: "wfz-panel", class: "wfz-panel", role: "dialog", "aria-label": "WCNL Fan Zone", hidden: "" }, [
      el("header", { class: "wfz-head" }, [
        el("strong", { text: "★ Fan Zone" }),
        el("button", { type: "button", class: "wfz-x", "aria-label": "Close", text: "×", onclick: toggle })
      ]),
      body
    ]);
    root.appendChild(panel); root.appendChild(fab);
    document.body.appendChild(root);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) toggle(); });
    refreshFab();
  }
  function toggle() {
    var open = panel.hidden;
    panel.hidden = !open;
    fab.setAttribute("aria-expanded", String(open));
    if (open) render(); else clearInterval(timer);
  }
  function refreshFab() {
    var slug = lsGet(KEY_TEAM, "");
    var lbl = fab.querySelector(".wfz-fab-label");
    if (!slug) { lbl.textContent = "Follow your team"; return; }
    loadTeams().then(function (ts) {
      var t = ts.filter(function (x) { return slugify(x.name) === slug; })[0];
      lbl.textContent = t ? (t.shortName && t.name.length > 18 ? t.name.slice(0, 16) + "…" : t.name) : "Fan Zone";
    }).catch(function () { lbl.textContent = "Fan Zone"; });
  }
  function loading(msg) { body.innerHTML = ""; body.appendChild(el("p", { class: "wfz-muted", text: msg || "Loading…" })); }
  function error(msg) { body.innerHTML = ""; body.appendChild(el("p", { class: "wfz-muted", text: msg })); }

  function render() {
    clearInterval(timer);
    var slug = lsGet(KEY_TEAM, "");
    loading();
    loadTeams().then(function (teams) {
      var team = slug && teams.filter(function (t) { return slugify(t.name) === slug; })[0];
      if (!team) return renderPicker(teams);
      renderTeam(team);
    }).catch(function () { error("Couldn't load teams right now. Please try again later."); });
  }

  function renderPicker(teams) {
    body.innerHTML = "";
    body.appendChild(el("p", { class: "wfz-lead", text: "Pick your team to get their next match, live countdown, results and score predictions right here." }));
    var input = el("input", { type: "search", class: "wfz-input", placeholder: "Search teams…", "aria-label": "Search teams" });
    var list = el("ul", { class: "wfz-list", role: "list" });
    function draw() {
      var q = input.value.trim().toLowerCase();
      list.innerHTML = "";
      teams.filter(function (t) { return !q || t.name.toLowerCase().indexOf(q) >= 0 || (t.division || "").toLowerCase().indexOf(q) >= 0; })
        .slice(0, 60).forEach(function (t) {
          list.appendChild(el("li", null, [el("button", { type: "button", class: "wfz-pick", onclick: function () { follow(t); } }, [
            badge(t, 28), el("span", { class: "wfz-pick-name" }, [el("span", { text: t.name }), el("small", { text: t.division || "" })])
          ])]));
        });
      if (!list.children.length) list.appendChild(el("li", { class: "wfz-muted", text: "No teams match." }));
    }
    input.addEventListener("input", draw);
    body.appendChild(input); body.appendChild(list); draw();
    setTimeout(function () { input.focus(); }, 30);
  }

  function follow(t) {
    var slug = slugify(t.name);
    lsSet(KEY_TEAM, slug); lsSet(KEY_TEAM_ID, String(t.id));
    highlightFollowed(slug); refreshFab(); render();
  }
  function unfollow() {
    lsSet(KEY_TEAM, null); lsSet(KEY_TEAM_ID, null);
    highlightFollowed(""); refreshFab(); render();
  }

  function renderTeam(team) {
    body.innerHTML = "";
    var played = (team.wins || 0) + (team.draws || 0) + (team.losses || 0);
    body.appendChild(el("div", { class: "wfz-team" }, [
      badge(team, 44),
      el("div", { class: "wfz-team-meta" }, [
        el("strong", { text: team.name }),
        el("small", { text: (team.division || "") + (played ? " · " + team.points + " pts from " + played : "") })
      ])
    ]));
    var actions = el("div", { class: "wfz-actions" });
    var portal = teamAnchor(team.name); portal.className = "wfz-btn wfz-primary"; portal.textContent = "Open team portal";
    actions.appendChild(portal);
    actions.appendChild(el("button", { type: "button", class: "wfz-btn", text: "Change team", onclick: unfollow }));
    body.appendChild(actions);

    var nextBox = el("div", { class: "wfz-card" }, [el("p", { class: "wfz-muted", text: "Loading next match…" })]);
    var formBox = el("div", { class: "wfz-card" }, [el("p", { class: "wfz-muted", text: "Loading results…" })]);
    body.appendChild(nextBox); body.appendChild(formBox);

    Promise.all([
      loadFixtures(team.id, "upcoming", 3).catch(function () { return []; }),
      loadFixtures(team.id, "results", 20).catch(function () { return []; })
    ]).then(function (r) {
      renderNext(nextBox, team, r[0][0]);
      renderForm(formBox, team, r[1]);
    });
  }

  function renderNext(box, team, f) {
    box.innerHTML = "";
    box.appendChild(el("h4", { text: "Next match" }));
    if (!f) { box.appendChild(el("p", { class: "wfz-muted", text: "No upcoming fixture published yet. Check back soon!" })); return; }
    var isHome = f.homeTeam.id === team.id;
    var opp = isHome ? f.awayTeam : f.homeTeam;
    var d = kickoff(f);
    box.appendChild(el("div", { class: "wfz-match" }, [
      el("span", { class: "wfz-ha", text: isHome ? "HOME" : "AWAY" }),
      el("span", null, ["vs ", teamAnchor(opp.name)])
    ]));
    box.appendChild(el("p", { class: "wfz-muted", text: (d ? fmtDate(d) : f.date) + (f.venue ? " · " + f.venue : "") }));
    if (d) {
      var cd = el("p", { class: "wfz-countdown", text: countdown(d), "aria-live": "off" });
      box.appendChild(cd);
      timer = setInterval(function () { cd.textContent = countdown(d); }, 30000);
    }

    // prediction
    var p = preds(), mine = p[f.id];
    var hIn = el("input", { type: "number", min: "0", max: "30", inputmode: "numeric", class: "wfz-num", "aria-label": f.homeTeam.name + " goals", value: mine ? mine.h : "" });
    var aIn = el("input", { type: "number", min: "0", max: "30", inputmode: "numeric", class: "wfz-num", "aria-label": f.awayTeam.name + " goals", value: mine ? mine.a : "" });
    var status = el("small", { class: "wfz-muted", text: mine ? "Saved. You can change it until kick-off." : "Exact score = 3 pts, right result = 1 pt." });
    var locked = d && d <= new Date();
    if (locked) { hIn.disabled = aIn.disabled = true; }
    var save = el("button", { type: "button", class: "wfz-btn wfz-primary", text: mine ? "Update" : "Predict", disabled: locked ? "" : null, onclick: function () {
      var h = parseInt(hIn.value, 10), a = parseInt(aIn.value, 10);
      if (isNaN(h) || isNaN(a) || h < 0 || a < 0) { status.textContent = "Enter both scores first."; return; }
      var all = preds(); all[f.id] = { h: h, a: a, teamId: team.id, ts: Date.now() }; savePreds(all);
      status.textContent = "Prediction saved: " + f.homeTeam.name + " " + h + "–" + a + " " + f.awayTeam.name;
      save.textContent = "Update";
    } });
    box.appendChild(el("div", { class: "wfz-predict" }, [
      el("span", { class: "wfz-pl", text: f.homeTeam.name }), hIn, el("span", { text: "–" }), aIn, el("span", { class: "wfz-pl", text: f.awayTeam.name }), save
    ]));
    box.appendChild(status);

    var row = el("div", { class: "wfz-actions" });
    if (d) row.appendChild(el("button", { type: "button", class: "wfz-btn", text: "Add to calendar", onclick: function () { downloadIcs(f); } }));
    box.appendChild(row);
    box.appendChild(shareLinks("Matchday! " + f.homeTeam.name + " vs " + f.awayTeam.name + (d ? ", " + fmtDate(d) : "") + ". Come support " + team.name + "!", portalUrl(team.name)));
  }

  function renderForm(box, team, results) {
    box.innerHTML = "";
    box.appendChild(el("h4", { text: "Recent form" }));
    if (!results.length) { box.appendChild(el("p", { class: "wfz-muted", text: "No results yet this season." })); }
    else {
      var chips = el("div", { class: "wfz-form" });
      results.slice(0, 5).forEach(function (f) {
        if (f.homeScore == null || f.awayScore == null) return;
        var isHome = f.homeTeam.id === team.id;
        var us = isHome ? f.homeScore : f.awayScore, them = isHome ? f.awayScore : f.homeScore;
        var r = us > them ? "W" : us < them ? "L" : "D";
        var opp = isHome ? f.awayTeam.name : f.homeTeam.name;
        chips.appendChild(el("span", { class: "wfz-chip wfz-" + r, title: r + " " + us + "–" + them + " vs " + opp, text: r }));
      });
      box.appendChild(chips);
      var last = results[0];
      if (last && last.homeScore != null) {
        box.appendChild(el("p", { class: "wfz-last" }, [
          "Last: ", teamAnchor(last.homeTeam.name), " " + last.homeScore + "–" + last.awayScore + " ", teamAnchor(last.awayTeam.name)
        ]));
        box.appendChild(shareLinks("Full time: " + last.homeTeam.name + " " + last.homeScore + "–" + last.awayScore + " " + last.awayTeam.name + " #WCNL", portalUrl(team.name)));
      }
    }
    var s = scorePredictions(results);
    box.appendChild(el("div", { class: "wfz-points" }, [
      el("strong", { text: s.pts + " pts" }),
      el("small", { text: s.settled ? (s.exact + " exact, " + s.right + " right result from " + s.settled + " predictions") : "Make a prediction above to start scoring." })
    ]));
  }

  // ---------- styles ----------
  var css = [
    ".wfz-root{position:fixed;left:16px;bottom:16px;z-index:60;font-family:inherit;color:#111827}",
    ".wfz-fab{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:999px;border:2px solid #FFDF00;background:#4169E1;color:#fff;font-weight:600;font-size:14px;box-shadow:0 8px 24px rgba(0,0,0,.25);cursor:pointer;max-width:70vw}",
    ".wfz-fab:hover{filter:brightness(1.08)}.wfz-fab:focus-visible{outline:3px solid #FFDF00;outline-offset:2px}",
    ".wfz-fab-label{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wfz-star{color:#FFDF00}",
    "@media(max-width:640px){body{padding-bottom:84px}.wfz-root{left:12px;bottom:12px}.wfz-fab{width:52px;height:52px;padding:0;justify-content:center;font-size:20px}.wfz-fab .wfz-fab-label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}}",
    ".wfz-panel{position:absolute;left:0;bottom:56px;width:min(380px,calc(100vw - 32px));max-height:min(640px,calc(calc(var(--wvh,1vh)*100) - 100px));overflow:auto;background:#ffffff;color:#111827;border:1px solid #e5e7eb;border-radius:16px;box-shadow:0 20px 50px rgba(0,0,0,.3)}",
    ".wfz-panel[hidden]{display:none}",
    ".wfz-head{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;background:#4169E1;color:#fff;position:sticky;top:0;border-radius:16px 16px 0 0}",
    ".wfz-head strong{color:#FFDF00}.wfz-x{background:none;border:0;color:#fff;font-size:24px;line-height:1;cursor:pointer}",
    ".wfz-body{padding:14px 16px 16px;text-align:left;line-height:1.4;display:grid;gap:12px;font-size:14px}",
    ".wfz-lead{margin:0}.wfz-muted{margin:0;color:#6b7280;font-size:13px}",
    ".wfz-input{width:100%;padding:8px 10px;border:1px solid #e5e7eb;border-radius:8px;background:transparent;color:inherit}",
    ".wfz-list{list-style:none;margin:0;padding:0;display:grid;gap:4px;max-height:320px;overflow:auto}",
    ".wfz-pick{display:flex;align-items:center;gap:10px;width:100%;padding:6px 8px;border:0;border-radius:8px;background:none;color:inherit;text-align:left;cursor:pointer}",
    ".wfz-pick:hover,.wfz-pick:focus-visible{background:#f3f4f6}",
    ".wfz-pick-name{display:flex;flex-direction:column}.wfz-pick-name small{color:#6b7280}",
    ".wfz-badge{display:inline-flex;align-items:center;justify-content:center;flex:none;border-radius:999px;overflow:hidden;background:#f3f4f6;font-weight:700;font-size:12px}",
    ".wfz-badge img{width:100%;height:100%;object-fit:cover}",
    ".wfz-team{display:flex;align-items:center;gap:12px}.wfz-team-meta{display:flex;flex-direction:column}.wfz-team-meta small{color:#6b7280}",
    ".wfz-actions,.wfz-share{display:flex;flex-wrap:wrap;gap:6px}",
    ".wfz-btn{display:inline-flex;align-items:center;padding:6px 12px;border-radius:8px;border:1px solid #e5e7eb;background:transparent;color:inherit;font-size:13px;font-weight:500;text-decoration:none;cursor:pointer}",
    ".wfz-btn:hover{background:#f3f4f6}.wfz-btn[disabled]{opacity:.5;cursor:not-allowed}",
    ".wfz-primary{background:#4169E1;border-color:#4169E1;color:#fff}.wfz-primary:hover{background:#3557c4}",
    ".wfz-card{border:1px solid #e5e7eb;border-radius:12px;padding:12px;display:grid;gap:8px}",
    ".wfz-card h4{margin:0;font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:#6b7280}",
    ".wfz-match{display:flex;align-items:center;gap:8px;font-weight:600;font-size:15px}",
    ".wfz-ha{font-size:11px;padding:2px 6px;border-radius:4px;background:#FFDF00;color:#1a1a1a;font-weight:700}",
    ".wfz-teamlink{color:inherit;text-decoration:none;text-underline-offset:3px}.wfz-teamlink:hover{color:#4169E1}",
    ".wfz-countdown{margin:0;font-weight:700;color:#4169E1}",
    ".wfz-predict{display:flex;align-items:center;gap:6px;flex-wrap:wrap}",
    ".wfz-pl{max-width:90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}",
    ".wfz-num{width:48px;padding:6px;text-align:center;border:1px solid #e5e7eb;border-radius:8px;background:transparent;color:inherit}",
    ".wfz-form{display:flex;gap:6px}.wfz-chip{width:26px;height:26px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;color:#fff}",
    ".wfz-W{background:#16a34a}.wfz-D{background:#a3a3a3}.wfz-L{background:#dc2626}",
    ".wfz-last{margin:0}",
    ".wfz-points{display:flex;align-items:baseline;gap:8px;padding-top:8px;border-top:1px dashed #e5e7eb}.wfz-points strong{font-size:18px;color:#4169E1}",
    "@media (max-width:480px){.wfz-root{left:12px;bottom:12px}.wfz-fab{padding:9px 14px}}",
    "@media print{.wfz-root{display:none}}"
  ].join("");

  function start() {
    var st = document.createElement("style");
    st.setAttribute("data-wcnl", "fan-zone");
    st.textContent = css;
    document.head.appendChild(st);
    build();
    highlightFollowed(lsGet(KEY_TEAM, ""));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
