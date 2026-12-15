/*!
 * WCNL admin: Season Archive (added 2026-12-15, Update 68). Page /season-archive (window.__wcnlAdminArchivePage).
 * Finished competitions are saved as history; team accounts lose admin-panel access a set number of days later
 * (14 by default) while the teams stay on the websites. API: api/season_archive.php. Uses WCNL.renderHistory
 * (wcnl-history.js) to show a saved competition. Prefix wsa-.
 */
(function () {
  var API = "/api/season_archive.php";
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function call(qs, body) {
    return fetch(API + "?" + qs, { method: body ? "POST" : "GET", headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) throw new Error(j.message || "Request failed (" + r.status + ")"); return j; }); });
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "value") n.value = v; else if (k === "checked") n.checked = !!v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  var uid = 0; function id() { return "wsa" + (++uid); }
  function toast(t, kind) {
    var n = document.getElementById("wsa-toast"); if (!n) { n = el("div", { id: "wsa-toast", role: "status" }); document.body.appendChild(n); }
    n.textContent = t; n.className = "show " + (kind || ""); clearTimeout(n._t); n._t = setTimeout(function () { n.className = ""; }, 5000);
  }
  function fday(d) { if (!d) return ""; var x = new Date(String(d).slice(0, 10) + "T12:00:00"); return isNaN(x) ? d : x.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); }
  function toggle(label, help, on, onchange) {
    var i = id(), cb = el("input", { type: "checkbox", id: i, checked: on, onchange: function () { onchange(cb.checked); } });
    return el("div", { class: "wsa-tg" }, [el("label", { class: "wsa-sw", for: i }, [cb, el("span", { class: "wsa-knob", "aria-hidden": "true" })]),
      el("label", { for: i, class: "wsa-tl" }, [el("strong", { text: label }), help ? el("small", { text: help }) : null])]);
  }
  var STATE = { active: ["Has access", "ok"], locked: ["Access ended", "x"], restored: ["Access given back", "ok"], new_competition: ["In a new competition", "ok"], no_accounts: ["No accounts", ""] };

  function render(root) {
    var D = null;
    root.innerHTML = "";
    root.appendChild(el("div", { class: "wsa-top" }, [el("h1", { text: "Season Archive" }),
      el("p", { class: "wa-muted", text: "When a competition finishes, its final table, results, top players and cards are saved as history on the website. Two weeks later (you can change this) team managers and coaches of its teams lose access to the admin panel. Their teams stay on the websites, and access comes back when a team joins a new competition." })]));
    var body = el("div", { class: "wsa-body" }, [el("p", { class: "wa-muted", text: "Loading…" })]);
    root.appendChild(body);
    load();
    function load() { return call("action=list").then(function (j) { D = j.data; draw(); }).catch(function (e) { body.innerHTML = ""; body.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); }); }
    function act(action, b, msg) { return call("action=" + action, b).then(function (j) { toast(j.message || msg || "Done"); return load(); }).catch(function (e) { toast(e.message, "err"); }); }

    function draw() {
      body.innerHTML = "";
      var S = JSON.parse(JSON.stringify(D.settings));
      // settings
      var days = el("input", { type: "number", class: "wsa-in", min: 0, max: 180, value: S.lock_days, style: "max-width:110px", oninput: function () { S.lock_days = Math.max(0, Math.min(180, parseInt(days.value, 10) || 0)); } });
      var save = el("button", { type: "button", class: "wa-btn wa-primary", text: "Save settings", onclick: function () { act("settings", S, "Saved"); } });
      body.appendChild(el("section", { class: "wa-card wsa-set" }, [el("h2", { text: "Settings" }),
        toggle("Season archive is on", "Saves finished competitions and ends team access on time. Runs with Automations (Season archive and team access).", S.enabled, function (v) { S.enabled = v; }),
        el("label", { class: "wsa-f" }, [el("span", { text: "Days after the last match before team access ends" }), days, el("small", { text: "0 ends access as soon as the competition is finished." })]),
        toggle("Finish competitions automatically", "A competition counts as finished when every match has a result and its last match day has passed. Otherwise finish it with the button below.", S.auto_complete, function (v) { S.auto_complete = v; }),
        toggle("Give access back when a team joins a new competition", "As soon as a team is added to a competition that is still running, its accounts work again.", S.auto_restore, function (v) { S.auto_restore = v; }),
        toggle("Show the History page on the website", "Visitors can browse every finished competition (westcnl.com/history).", S.public_history, function (v) { S.public_history = v; }),
        D.can_settings ? el("div", { class: "wsa-row" }, [save, el("button", { type: "button", class: "wa-btn", text: "Check now", onclick: function () { act("run", {}, "Checked"); } })]) : el("p", { class: "wa-muted", text: "Only an admin or System Settings can change these settings." })]));

      // running competitions
      if (D.running.length) body.appendChild(el("section", { class: "wa-card" }, [el("h2", { text: "Running competitions" }),
        el("div", { class: "wsa-list" }, D.running.map(function (c) {
          var done = c.fixtures && c.played === c.fixtures;
          return el("div", { class: "wsa-run" }, [el("div", { class: "wsa-rt" }, [el("strong", { text: c.name }),
            el("small", { text: (c.fixtures ? c.played + " of " + c.fixtures + " matches played" : "No fixtures yet") + (c.last_date ? " · last match " + fday(c.last_date) : "") + (c.status ? " · " + c.status : "") })]),
            el("button", { type: "button", class: "wa-btn sm" + (done ? " wa-primary" : ""), text: "Finish and archive", onclick: function () {
              if (!window.confirm("Finish " + c.name + " now? Its history is saved and team access ends in " + S.lock_days + " day(s).")) return;
              act("finish", { id: c.id });
            } })]);
        }))]));

      // archived
      body.appendChild(el("h2", { class: "wsa-h2", text: "Finished competitions (" + D.archived.length + ")" }));
      if (!D.archived.length) body.appendChild(el("p", { class: "wsa-empty", text: "Nothing archived yet." }));
      D.archived.forEach(function (a) {
        var ended = !!a.locked_at, today = D.today;
        var status = ended ? "Team access ended " + fday(a.locked_at) : (a.access_ends <= today ? "Team access ends at the next check" : "Team access ends " + fday(a.access_ends));
        var teams = el("div", { class: "wsa-teams" }, a.teams.map(function (t) {
          var s = STATE[t.state] || [t.state, ""];
          return el("div", { class: "wsa-team" }, [el("span", { class: "wsa-tn", text: t.name }), el("span", { class: "wsa-st " + s[1], text: s[0] + (t.accounts ? " · " + t.accounts + " account" + (t.accounts === 1 ? "" : "s") : "") }),
            t.state === "locked" ? el("button", { type: "button", class: "wa-btn sm", text: "Give access back", onclick: function () { act("restore", { id: a.id, team_id: t.id }); } }) : null]);
        }));
        var view = el("div", { class: "wsa-view" });
        var card = el("section", { class: "wa-card wsa-arc" + (a.hidden ? " hid" : "") }, [
          el("div", { class: "wsa-ah" }, [el("div", null, [el("strong", { class: "wsa-an", text: a.name }), el("small", { text: "Season " + a.season + " · finished " + fday(a.completed_on) + (a.champion ? " · champions " + a.champion.name : "") })]),
            el("span", { class: "wsa-st " + (ended ? "x" : "w"), text: status })]),
          teams,
          el("div", { class: "wsa-row" }, [
            el("button", { type: "button", class: "wa-btn sm", text: "View history", onclick: function () {
              if (view.firstChild) { view.innerHTML = ""; return; }
              view.appendChild(el("p", { class: "wa-muted", text: "Loading…" }));
              call("action=get&id=" + a.id).then(function (j) { view.innerHTML = ""; if (window.WCNL && WCNL.renderHistory) WCNL.renderHistory(view, j.data); }).catch(function (e) { view.textContent = e.message; });
            } }),
            !ended ? el("button", { type: "button", class: "wa-btn sm", text: "End team access now", onclick: function () { if (window.confirm("End admin-panel access now for the teams of " + a.name + "? Teams already in a new competition keep access.")) act("lock_now", { id: a.id }); } }) : null,
            el("button", { type: "button", class: "wa-btn sm", text: "Save history again", title: "Use after correcting a result", onclick: function () { act("refresh", { id: a.id }); } }),
            el("button", { type: "button", class: "wa-btn sm", text: a.hidden ? "Show on website" : "Hide from website", onclick: function () { act("hide", { id: a.id, hidden: !a.hidden }); } }),
            el("button", { type: "button", class: "wa-btn sm wa-danger", text: "Reopen", onclick: function () { if (window.confirm("Reopen " + a.name + "? It goes back to running, its history is removed and every team gets access back.")) act("reopen", { id: a.id }); } })]),
          view]);
        body.appendChild(card);
      });
    }
  }

  var css = [
    ".wsa-top h1{font-size:26px;font-weight:800;margin:0 0 4px}.wsa-top p{margin:0;max-width:860px}.wsa-body{display:grid;gap:14px;min-width:0;padding-bottom:40px}",
    ".wsa-body .wa-card{border:1px solid hsl(var(--border,214 32% 91%));border-top:3px solid #c9a227;border-radius:12px;padding:16px;background:hsl(var(--card,0 0% 100%));display:grid;gap:10px;grid-template-columns:minmax(0,1fr);min-width:0}",
    ".wsa-body h2{font-size:17px;font-weight:700;margin:0}.wsa-h2{margin-top:6px!important}.wsa-empty{color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".wsa-f{display:grid;gap:4px;font-size:13px;font-weight:600}.wsa-f small{font-weight:400;color:hsl(var(--muted-foreground,215 16% 47%))}.wsa-in{border:1px solid hsl(var(--border,214 32% 91%));border-radius:8px;padding:7px 10px;font:inherit;font-size:14px;background:hsl(var(--background,0 0% 100%));color:inherit}",
    ".wsa-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.wsa-list{display:grid;gap:8px}.wsa-run{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px;padding:10px 12px}",
    ".wsa-rt{display:grid;min-width:0}.wsa-rt small,.wsa-ah small{font-size:12.5px;color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".wsa-ah{display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:flex-start}.wsa-ah>div{display:grid;min-width:0}.wsa-an{font-size:16px}.wsa-arc.hid{opacity:.75}",
    ".wsa-teams{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:8px}.wsa-team{display:flex;flex-wrap:wrap;gap:6px;align-items:center;border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px;padding:8px 10px;min-width:0}",
    ".wsa-tn{font-weight:600;flex:1 1 100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".wsa-st{font-size:12px;font-weight:700;border-radius:99px;padding:2px 10px;background:#e2e8f0;color:#334155}.wsa-st.ok{background:#dcfce7;color:#166534}.wsa-st.x{background:#fee2e2;color:#991b1b}.wsa-st.w{background:#fef3c7;color:#92400e}",
    ".wsa-view{min-width:0;display:grid;gap:12px}.wsa-view:empty{display:none}",
    ".wsa-tg{display:flex;gap:12px;align-items:flex-start;padding:4px 0}.wsa-tl{display:grid;gap:2px;cursor:pointer;min-width:0}.wsa-tl strong{font-size:14px}.wsa-tl small{color:hsl(var(--muted-foreground,215 16% 47%));font-size:12.5px;line-height:1.4}",
    ".wsa-sw{position:relative;flex:none;width:42px;height:24px;margin-top:1px;cursor:pointer}.wsa-sw input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}.wsa-knob{position:absolute;inset:0;border-radius:24px;background:#cbd5e1;transition:.2s}",
    ".wsa-knob::after{content:'';position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:.2s;box-shadow:0 1px 3px rgba(0,0,0,.3)}.wsa-sw input:checked+.wsa-knob{background:#0a1f44}.wsa-sw input:checked+.wsa-knob::after{transform:translateX(18px);background:#c9a227}",
    ".wsa-sw input:focus-visible+.wsa-knob{outline:2px solid #c9a227;outline-offset:2px}html.dark .wsa-sw input:checked+.wsa-knob{background:#c9a227}html.dark .wsa-sw input:checked+.wsa-knob::after{background:#0a1f44}",
    ".wa-danger{color:#dc2626!important;border-color:rgba(220,38,38,.4)!important}",
    "#wsa-toast{position:fixed;top:16px;left:50%;transform:translate(-50%,-150%);transition:transform .25s;z-index:2147483600;background:#0a1f44;color:#fff;border-left:5px solid #c9a227;border-radius:8px;padding:10px 16px;font-size:14px;max-width:min(560px,calc(100vw - 24px))}#wsa-toast.show{transform:translate(-50%,0)}#wsa-toast.err{border-left-color:#dc2626}"
  ].join("");
  function addCss() { if (!document.querySelector("style[data-wcnl=admin-archive]")) { var s = document.createElement("style"); s.setAttribute("data-wcnl", "admin-archive"); s.textContent = css; document.head.appendChild(s); } }

  var Comp = null;
  window.__wcnlAdminArchivePage = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlArchivePage() {
      var ref = React.useRef(null);
      React.useEffect(function () { if (window.__wcnlAdminBaseCss) window.__wcnlAdminBaseCss(); addCss(); render(ref.current); }, []);
      return J.jsx("div", { ref: ref, className: "wa-page", style: { maxWidth: 1240 } });
    };
    return Comp;
  };
})();
