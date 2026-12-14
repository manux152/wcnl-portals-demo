/*!
 * WCNL admin: Automations (added 2026-12-14). Route /automations (section "settings").
 * One place for every automatic job: master switch, run on site traffic, interval, a switch per job,
 * last run + what changed, Run now, results waiting for a score, the server cron link, a run log,
 * and a list of the automations that are built into other pages (with links to their switches).
 * API: api/automations.php. Also ticks the engine quietly while admins use the panel (every 5 minutes at most).
 */
(function () {
  var API = "/api/automations.php";
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function call(qs, body) {
    return fetch(API + "?" + qs, { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) throw new Error(j.message || "Request failed (" + r.status + ")"); return j; }); });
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
  function ago(s) {
    if (!s) return "never"; var t = new Date(String(s).replace(" ", "T")); if (isNaN(t)) return s;
    var m = Math.round((Date.now() - t.getTime()) / 60000);
    if (m < 1) return "just now"; if (m < 60) return m + " min ago"; var h = Math.round(m / 60); if (h < 24) return h + " h ago";
    return t.toLocaleDateString(undefined, { day: "numeric", month: "short" }) + " " + t.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  }
  function toast(t, kind) {
    var n = document.getElementById("wau-toast") || document.body.appendChild(el("div", { id: "wau-toast", role: "status" }));
    n.textContent = t; n.className = "show" + (kind ? " " + kind : ""); clearTimeout(n._t); n._t = setTimeout(function () { n.className = ""; }, 2600);
  }
  function sw(on, label, onchange) {
    var i = el("input", { type: "checkbox", role: "switch", "aria-label": label }); i.checked = !!on;
    i.addEventListener("change", function () { onchange(i.checked, i); });
    return el("label", { class: "wau-sw" }, [i, el("span", { class: "tr" })]);
  }

  // Built in elsewhere: always on or switched on their own pages.
  var BUILT_IN = [
    ["Standings, form and Last 5", "Worked out live from results on every visit, on the main site and team portals.", "/fixtures", "Fixtures & Results"],
    ["Season statistics and leaders", "Golden Boot, top assists, MVP (automatic = most goals + assists) and clean sheets update from results.", "/site-assistant", "Site & Assistant"],
    ["Match status and clock", "Upcoming, countdown, live clock, half-time and full time switch by themselves from kick-off time.", "/site-assistant", "Site & Assistant"],
    ["Match predictions", "Win/draw/win chances recalculate from form and results; shown or hidden per match status.", "/page-visibility", "Page Visibility"],
    ["Road to the Final", "Groups, bracket, projected winners and odds rebuild from fixtures and results.", "/site-assistant", "Site & Assistant"],
    ["Fan MVP voting", "Match, monthly and season votes open and close on their own, with automatic shortlists.", "/fan-voting", "Fan Voting"],
    ["Scheduled news", "Stories saved with a future publish time go live at that time.", "/news", "News Studio"],
    ["Transfers", "Confirmed moves can move the player to the new club automatically; the window opens and closes on its dates.", "/transfers", "Transfers Desk"],
    ["Account emails", "Welcome email, sign-in codes, new-device alerts, password reset and password changed.", "/email-center", "Email Center"],
    ["Photo Studio", "Every image upload opens the studio; player IDs are created automatically.", "/photo-albums", "Photo Albums"],
    ["Dark mode", "Every portal follows the visitor's device light/dark setting.", null, null]
  ];

  var S = {}, root = null;
  function render(r) {
    root = r; root.innerHTML = "";
    root.appendChild(el("div", { class: "wau-top" }, [el("div", {}, [el("h1", { text: "Automations" }),
      el("p", { class: "wa-muted", text: "Everything the site does by itself. Enter results once and tables, player totals, suspensions, match reports and emails follow. Switch any job on or off here." })])]));
    root.appendChild(el("p", { class: "wa-muted", text: "Loading…" }));
    load();
  }
  function load() {
    call("action=overview").then(function (j) { S = j.data; draw(); }, function (e) { root.lastChild.textContent = e.message; root.lastChild.className = "wa-status wa-err"; });
  }
  function save(patch, msg) {
    return call("action=save", patch).then(function (j) { S.settings = j.data; toast(msg || "Saved"); draw(); }, function (e) { toast(e.message, "err"); load(); });
  }
  function draw() {
    while (root.children.length > 1) root.lastChild.remove();
    var st = S.settings, state = S.state || {};
    // master card
    var interval = el("select", { class: "wau-in", "aria-label": "Run every" }, [5, 10, 15, 30, 60, 120].map(function (m) { return el("option", { value: m, text: m < 60 ? "Every " + m + " minutes" : "Every " + (m / 60) + " hour" + (m > 60 ? "s" : "") }); }));
    interval.value = String(st.interval); interval.addEventListener("change", function () { save({ interval: +interval.value }); });
    var runAll = el("button", { type: "button", class: "wa-btn wa-primary", text: "Run all now", onclick: function () { run(null, runAll); } });
    root.appendChild(el("section", { class: "wau-card wau-master" + (st.enabled ? "" : " off") }, [
      el("div", { class: "wau-mrow" }, [
        el("div", { class: "wau-mi" }, [el("b", { text: st.enabled ? "Automations are on" : "Automations are paused" }),
          el("small", { text: "Last run " + (state.last_run ? ago(new Date(state.last_run * 1000).toISOString()) + " (" + ({ cron: "server schedule", traffic: "site visit", admin: "admin panel" }[state.last_source] || state.last_source) + ")" : "never") })]),
        sw(st.enabled, "All automations", function (v) { save({ enabled: v }, v ? "Automations on" : "Automations paused"); })]),
      el("div", { class: "wau-opts" }, [
        el("label", { class: "wau-opt" }, [el("span", { text: "Check for work" }), interval]),
        el("div", { class: "wau-opt" }, [el("span", { text: "Run while people use the site" }), sw(st.traffic, "Run on site traffic", function (v) { save({ traffic: v }); }),
          el("small", { class: "wa-muted", text: "Keeps things moving without a server schedule. Turn off if you set up the cron link below." })]),
        runAll])]));

    // missing results
    var miss = S.missing || [];
    if (miss.length) root.appendChild(el("section", { class: "wau-card wau-warn" }, [
      el("h2", { text: miss.length + " finished match" + (miss.length > 1 ? "es are" : " is") + " waiting for a score" }),
      el("p", { class: "wa-muted", text: "Tables, stats, reports and emails update as soon as the score is entered." }),
      el("ul", { class: "wau-miss" }, miss.slice(0, 12).map(function (f) { return el("li", {}, [el("b", { text: f.home + " vs " + f.away }), el("span", { text: new Date(f.fixture_date + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }) })]); })),
      el("a", { class: "wa-btn", href: "/fixtures", onclick: function (e) { e.preventDefault(); history.pushState({}, "", (window.__WCNL_BASENAME || "") + "/fixtures"); dispatchEvent(new PopStateEvent("popstate")); } }, ["Enter results"])]));

    // jobs
    var groups = {};
    S.jobs.forEach(function (j) { (groups[j.group] = groups[j.group] || []).push(j); });
    var grid = el("div", { class: "wau-grid" });
    Object.keys(groups).forEach(function (g) {
      groups[g].forEach(function (j) {
        var on = st.jobs[j.key] && st.jobs[j.key].enabled, L = j.last;
        var extra = null;
        if (j.key === "match_reports") {
          var mode = el("select", { class: "wau-in sm", "aria-label": "Match report mode" }, [el("option", { value: "publish", text: "Publish straight away" }), el("option", { value: "draft", text: "Save as draft to check" })]);
          mode.value = st.report_mode; mode.addEventListener("change", function () { save({ report_mode: mode.value }); });
          extra = el("div", { class: "wau-extra" }, [mode]);
        }
        if (j.key === "card_bans") {
          var numSel = function (key, label, from, to, unit) {
            var sel = el("select", { class: "wau-in sm", "aria-label": label }, []);
            for (var n = from; n <= to; n++) sel.appendChild(el("option", { value: n, text: n + " " + unit + (n > 1 ? "s" : "") }));
            sel.value = st[key] || from; sel.addEventListener("change", function () { var p = {}; p[key] = +sel.value; save(p, "Saved"); });
            return el("label", { class: "wau-mini" }, [el("span", { text: label }), sel]);
          };
          extra = el("div", { class: "wau-extra wau-cardset" }, [numSel("card_yellow_limit", "Ban after every", 2, 12, "yellow card"), numSel("card_yellow_ban", "Yellow-card ban", 1, 5, "match"), numSel("card_red_ban", "Red-card ban", 1, 5, "match"),
            el("div", { class: "wau-note" }, ["Enter cards on ", el("a", { href: "/goals-assists", onclick: nav("/goals-assists") }, ["Goals, Assists & Cards"]), ". Bans appear in Disciplinary."])]);
        }
        if (j.key === "email_scheduled" && !S.mail_on) extra = el("div", { class: "wau-note" }, ["Email Center sending is off, so no emails go out. ", el("a", { href: "/email-center", onclick: nav("/email-center") }, ["Open Email Center"])]);
        if (j.key === "transfer_window") extra = el("div", { class: "wau-note" }, ["Set the dates in ", el("a", { href: "/transfers", onclick: nav("/transfers") }, ["Transfers Desk"]), "."]);
        if (j.key === "player_totals") extra = el("div", { class: "wau-note" }, ["Goal events come from ", el("a", { href: "/goals-assists", onclick: nav("/goals-assists") }, ["Goals, Assists & Cards"]), " and officials' match reports."]);
        var runBtn = el("button", { type: "button", class: "wa-btn sm", text: "Run now", onclick: function () { run(j.key, runBtn); } });
        grid.appendChild(el("article", { class: "wau-job" + (on ? "" : " off") }, [
          el("div", { class: "wau-jh" }, [el("span", { class: "wau-tag", text: j.group }), sw(on, j.name, function (v) { var p = { jobs: {} }; p.jobs[j.key] = { enabled: v }; save(p, j.name + (v ? " on" : " off")); })]),
          el("h3", { text: j.name }), el("p", { text: j.description }), extra,
          el("div", { class: "wau-jf" }, [el("span", { class: "wau-last" + (L && !L.ok ? " err" : "") }, [L ? (L.ok ? "✓ " : "⚠ ") + L.message : "Not run yet", el("small", { text: L ? ago(L.at) + (j.week ? " · " + j.week + " change" + (j.week > 1 ? "s" : "") + " this week" : "") : "" })]), runBtn])]));
      });
    });
    root.appendChild(el("h2", { class: "wau-h2", text: "Scheduled jobs" }));
    root.appendChild(grid);

    // built-in
    root.appendChild(el("h2", { class: "wau-h2", text: "Always automatic" }));
    root.appendChild(el("section", { class: "wau-card" }, [el("ul", { class: "wau-built" }, BUILT_IN.map(function (b) {
      return el("li", {}, [el("span", { class: "dot" }), el("div", {}, [el("b", { text: b[0] }), el("span", { text: b[1] })]), b[2] ? el("a", { class: "wa-btn sm", href: b[2], onclick: nav(b[2]) }, [b[3]]) : null]);
    }))]));

    // cron
    var cronIn = el("input", { class: "wau-in mono", readonly: "readonly", value: S.cron_url || "" });
    root.appendChild(el("h2", { class: "wau-h2", text: "Server schedule (optional, recommended)" }));
    root.appendChild(el("section", { class: "wau-card" }, [
      el("p", { class: "wa-muted", text: "Ask your host to call this link every 10 minutes (cPanel → Cron Jobs). Then jobs run on time even when nobody visits, and emails go out promptly. Keep the link private." }),
      el("div", { class: "wau-cron" }, [cronIn, el("button", { type: "button", class: "wa-btn sm", text: "Copy", onclick: function () { cronIn.select(); try { navigator.clipboard.writeText(cronIn.value); } catch (e) { document.execCommand("copy"); } toast("Link copied"); } })]),
      el("code", { class: "wau-code", text: "*/10 * * * * curl -s \"" + (S.cron_url || "") + "\" > /dev/null" })]));

    // log
    root.appendChild(el("h2", { class: "wau-h2", text: "Recent activity" }));
    var names = {}; S.jobs.forEach(function (j) { names[j.key] = j.name; });
    var log = (S.log || []).filter(function (l) { return +l.changed > 0 || +l.ok === 0; });
    root.appendChild(el("section", { class: "wau-card" }, [log.length ? el("ul", { class: "wau-log" }, log.slice(0, 25).map(function (l) {
      return el("li", { class: +l.ok ? "" : "err" }, [el("span", { class: "t", text: ago(l.created_at) }), el("b", { text: names[l.job] || l.job }), el("span", { text: l.message })]);
    })) : el("p", { class: "wa-muted", text: "Nothing has needed changing yet. Jobs that found nothing to do are not listed." })]));
  }
  function nav(path) { return function (e) { e.preventDefault(); history.pushState({}, "", (window.__WCNL_BASENAME || "") + path); dispatchEvent(new PopStateEvent("popstate")); }; }
  function run(job, btn) {
    btn.disabled = true; var t = btn.textContent; btn.textContent = "Running…";
    call("action=run", job ? { job: job } : {}).then(function (j) {
      var n = 0; Object.keys(j.jobs || {}).forEach(function (k) { n += j.jobs[k].changed || 0; });
      toast(job ? (j.jobs && j.jobs[job] ? j.jobs[job].message : "Done") : "Ran " + Object.keys(j.jobs || {}).length + " jobs, " + n + " change" + (n === 1 ? "" : "s"));
      load();
    }, function (e) { toast(e.message, "err"); btn.disabled = false; btn.textContent = t; });
  }

  // quiet tick while admins use the panel
  function tick() {
    if (!token()) return;
    try { var last = +sessionStorage.getItem("wau:tick") || 0; if (Date.now() - last < 5 * 60000) return; sessionStorage.setItem("wau:tick", String(Date.now())); } catch (e) {}
    fetch(API + "?action=tick", { headers: { Authorization: "Bearer " + token() } }).catch(function () {});
  }
  setTimeout(tick, 4000); setInterval(tick, 5 * 60000 + 1000);

  var cssDone = false;
  function addCss() {
    if (cssDone) return; cssDone = true;
    var s = document.createElement("style"); s.setAttribute("data-wcnl", "admin-automations");
    s.textContent = [
      ".wau-top h1{margin:0 0 4px;font-size:26px;font-weight:800}.wau-top{margin-bottom:14px}",
      ".wau-card{border:1px solid hsl(var(--border,214 32% 91%));border-radius:14px;padding:16px;background:hsl(var(--card,0 0% 100%));margin-bottom:14px}",
      ".wau-master{background:linear-gradient(120deg,#0a1f44,#16336b);color:#fff;border-color:#c9a227}.wau-master.off{background:linear-gradient(120deg,#334155,#475569)}",
      ".wau-mrow{display:flex;justify-content:space-between;align-items:center;gap:12px}.wau-mi{display:grid;gap:2px}.wau-mi b{font-size:18px}.wau-mi small{color:#cbd5e1}",
      ".wau-opts{display:flex;flex-wrap:wrap;gap:16px;align-items:flex-end;margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,.15)}",
      ".wau-card .wa-btn,.wau-master .wa-btn,.wau-job .wa-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:7px 14px;border-radius:8px;border:1px solid hsl(var(--border,214 32% 91%));background:transparent;color:inherit;font:inherit;font-size:14px;font-weight:600;cursor:pointer;text-decoration:none;white-space:nowrap}.wau-card .wa-btn:hover,.wau-job .wa-btn:hover{background:rgba(10,31,68,.06)}.wau-job .wa-btn.sm,.wau-card .wa-btn.sm{padding:5px 11px;font-size:12.5px}.wa-btn[disabled]{opacity:.5;cursor:wait}html.dark .wau-job .wa-btn:hover,html.dark .wau-card .wa-btn:hover{background:rgba(255,255,255,.08)}",
      ".wau-cardset{display:grid;gap:8px}.wau-mini{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px}.wau-mini span{color:hsl(var(--muted-foreground,215 16% 47%))}",
      ".wau-opt{display:grid;gap:6px;font-size:13px;min-width:0;max-width:360px}.wau-opt small{color:#cbd5e1!important;font-size:11px}.wau-master .wa-btn.wa-primary{margin-left:auto;background:#c9a227;color:#0a1f44;border-color:#c9a227}",
      ".wau-in{padding:8px 10px;border:1px solid hsl(var(--input,214 32% 91%));border-radius:8px;background:#fff;color:#0f172a;font:inherit;font-size:14px;width:auto}.wau-in.sm{font-size:13px;padding:6px 8px}.wau-in.mono{font-family:ui-monospace,monospace;font-size:12px;flex:1;min-width:0}",
      ".wau-sw{position:relative;display:inline-block;width:44px;height:24px;flex:none;cursor:pointer}.wau-sw input{position:absolute;opacity:0;width:100%;height:100%;margin:0;cursor:pointer}",
      ".wau-sw .tr{position:absolute;inset:0;border-radius:999px;background:#cbd5e1;transition:background .2s}.wau-sw .tr:after{content:'';position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .2s}",
      ".wau-sw input:checked+.tr{background:#16a34a}.wau-sw input:checked+.tr:after{transform:translateX(20px)}.wau-sw input:focus-visible+.tr{outline:2px solid #c9a227;outline-offset:2px}",
      ".wau-warn{border-color:#f59e0b;background:#fffbeb}.wau-warn h2{margin:0 0 4px;font-size:17px;color:#92400e}.wau-miss{list-style:none;margin:10px 0;padding:0;display:grid;gap:4px}.wau-miss li{display:flex;justify-content:space-between;gap:10px;font-size:14px;border-bottom:1px dashed #fde68a;padding:4px 0}.wau-miss span{color:#92400e;font-size:12px}",
      ".wau-h2{font-size:15px;font-weight:800;margin:18px 0 8px;text-transform:uppercase;letter-spacing:.08em;color:#9a7b12}",
      ".wau-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}",
      ".wau-job{border:1px solid hsl(var(--border,214 32% 91%));border-left:4px solid #16a34a;border-radius:12px;padding:14px;background:hsl(var(--card,0 0% 100%));display:flex;flex-direction:column;gap:6px}",
      ".wau-job.off{border-left-color:#cbd5e1;opacity:.75}.wau-jh{display:flex;justify-content:space-between;align-items:center}",
      ".wau-tag{font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#64748b;background:rgba(100,116,139,.12);border-radius:999px;padding:2px 8px}",
      ".wau-job h3{margin:2px 0 0;font-size:16px;font-weight:800}.wau-job p{margin:0;font-size:13px;color:#475569;line-height:1.45}",
      ".wau-note{font-size:12px;color:#64748b}.wau-note a{color:#0a1f44;font-weight:700}.wau-extra{margin-top:2px}",
      ".wau-jf{margin-top:auto;padding-top:8px;border-top:1px solid hsl(var(--border,214 32% 91%));display:flex;justify-content:space-between;align-items:center;gap:8px}",
      ".wau-last{display:grid;font-size:12px;color:#166534;min-width:0}.wau-last.err{color:#b91c1c}.wau-last small{color:#64748b;font-size:11px}",
      ".wa-btn.sm{padding:5px 10px;font-size:12px}",
      ".wau-built{list-style:none;margin:0;padding:0;display:grid;gap:10px}.wau-built li{display:grid;grid-template-columns:10px minmax(0,1fr) auto;gap:4px 10px;align-items:center}.wau-built .dot{align-self:start;margin-top:6px}.wau-card>p.wa-muted{font-size:14px;line-height:1.5}.wau-built .dot{width:8px;height:8px;border-radius:50%;background:#16a34a}",
      ".wau-built b{display:block;font-size:14px}.wau-built span:not(.dot){font-size:12px;color:#64748b}",
      ".wau-cron{display:flex;gap:8px;margin:8px 0}.wau-code{display:block;font-size:11px;background:#0f172a;color:#e2e8f0;border-radius:8px;padding:8px 10px;overflow-x:auto;white-space:nowrap}",
      ".wau-log{list-style:none;margin:0;padding:0;display:grid}.wau-log li{display:grid;grid-template-columns:110px 210px minmax(0,1fr);gap:10px;font-size:13px;padding:6px 0;border-bottom:1px solid hsl(var(--border,214 32% 91%))}.wau-log li.err{color:#b91c1c}.wau-log .t{color:#64748b;font-size:12px}",
      "#wau-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%) translateY(20px);background:#0a1f44;color:#fff;padding:10px 16px;border-radius:10px;font-size:14px;opacity:0;pointer-events:none;transition:.2s;z-index:9999;border-left:4px solid #16a34a}#wau-toast.show{opacity:1;transform:translateX(-50%)}#wau-toast.err{border-left-color:#dc2626}",
      "@media (max-width:640px){.wau-grid{grid-template-columns:minmax(0,1fr)}.wau-log li{grid-template-columns:minmax(0,1fr)}.wau-master .wa-btn.wa-primary{margin-left:0;width:100%}.wau-built li{grid-template-columns:10px minmax(0,1fr)}.wau-built .wa-btn{grid-column:2;justify-self:start}}",
      "html.dark .wau-in{background:#0f172a;color:#e2e8f0;border-color:#334155}html.dark .wau-job p{color:#cbd5e1}html.dark .wau-warn{background:#422006;border-color:#b45309}html.dark .wau-warn h2,html.dark .wau-miss span{color:#fcd34d}html.dark .wau-note a{color:#f4e3a1}html.dark .wau-last{color:#4ade80}"
    ].join("\n");
    document.head.appendChild(s);
  }

  var Comp = null;
  window.__wcnlAdminAutomationsPage = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlAutomations() {
      var ref = React.useRef(null);
      React.useEffect(function () { addCss(); render(ref.current); }, []);
      return J.jsx("div", { ref: ref, className: "wa-page", style: { maxWidth: 1300 } });
    };
    return Comp;
  };
})();
