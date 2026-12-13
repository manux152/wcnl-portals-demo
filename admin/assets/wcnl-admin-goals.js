/*!
 * WCNL admin: Goals & Assists (added 2026-12-13)
 * Pick any completed match, then set each goal's scorer, minute and "Assisted by" player.
 * Assists feed Top Assists on the team portals (per competition), player pages and match "See more".
 * API: /api/match_events.php (admins, or roles with the Fixtures & Results permission).
 */
(function () {
  var API = "/api/match_events.php";
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function call(qs, body) {
    return fetch(API + "?" + qs, { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) throw new Error(j.message || "Request failed (" + r.status + ")"); return j.data; }); });
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v;
      else if (k === "value") n.value = v; else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function fmt(d) { var x = new Date(d + "T12:00:00"); return isNaN(x) ? d : x.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); }

  function render(root) {
    root.innerHTML = "";
    var q = el("input", { type: "search", class: "wg-in", placeholder: "Search by team…" });
    var comp = el("select", { class: "wg-in" }, [el("option", { value: "", text: "All competitions" })]);
    var missing = el("input", { type: "checkbox" });
    var list = el("div", { class: "wg-list" }, [el("p", { class: "wa-muted", text: "Loading matches…" })]);
    root.appendChild(el("p", { class: "wa-muted", text: "Choose a finished match and set who scored, when, and who provided the assist. Assists show on each team portal's Top assists (per competition), on player pages and in a match's “See more”. Match reports that send an assist fill this in automatically." }));
    root.appendChild(el("div", { class: "wg-bar" }, [q, comp, el("label", { class: "wa-switch" }, [missing, el("span", { text: "Only matches with goals missing an assist" })])]));
    root.appendChild(list);
    fetch("/api/competitions.php?action=list", { headers: { Accept: "application/json", Authorization: "Bearer " + token() } }).then(function (r) { return r.json(); })
      .then(function (j) { (Array.isArray(j.data) ? j.data : []).forEach(function (c) { comp.appendChild(el("option", { value: c.id, text: c.name })); }); }).catch(function () {});
    var t = null;
    function load() {
      list.innerHTML = ""; list.appendChild(el("p", { class: "wa-muted", text: "Loading matches…" }));
      call("action=fixtures&limit=80&q=" + encodeURIComponent(q.value.trim()) + (comp.value ? "&competition_id=" + comp.value : "")).then(function (rows) {
        if (missing.checked) rows = rows.filter(function (r) { return r.goals > r.assists; });
        list.innerHTML = "";
        if (!rows.length) { list.appendChild(el("p", { class: "wa-muted", text: "No finished matches match these filters." })); return; }
        rows.forEach(function (r) { list.appendChild(matchCard(r)); });
      }).catch(function (e) { list.innerHTML = ""; list.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });
    }
    q.addEventListener("input", function () { clearTimeout(t); t = setTimeout(load, 300); });
    comp.addEventListener("change", load); missing.addEventListener("change", load);
    load();
  }

  function matchCard(r) {
    var body = el("div", { class: "wg-body", hidden: "" }), open = false;
    var badge = el("span", { class: "wg-badge" + (r.goals && r.assists >= r.goals ? " ok" : ""), text: r.goals ? r.assists + " of " + r.goals + " goals have an assist" : "No goals entered" });
    var btn = el("button", { type: "button", class: "wa-btn", text: "Edit goals", onclick: function () {
      open = !open; btn.textContent = open ? "Close" : "Edit goals";
      if (open) { body.removeAttribute("hidden"); editor(r, body, badge); } else body.setAttribute("hidden", "");
    } });
    return el("section", { class: "wa-card wg-card" }, [el("div", { class: "wg-head" }, [
      el("div", { class: "wg-m" }, [el("strong", { text: r.home + "  " + (r.homeScore != null ? r.homeScore : "–") + " – " + (r.awayScore != null ? r.awayScore : "–") + "  " + r.away }),
        el("span", { class: "wa-muted", text: fmt(r.date) + (r.competition ? " · " + r.competition : "") })]), badge, btn]), body]);
  }

  function editor(r, box, badge) {
    box.innerHTML = ""; box.appendChild(el("p", { class: "wa-muted", text: "Loading…" }));
    call("action=fixture&id=" + r.id).then(function (d) {
      var goals = d.goals.map(function (g) { return { id: g.id, team: g.team, minute: g.minute, player_id: g.player_id, assist_player_id: g.assist_player_id }; });
      var sq = d.squads, F = d.fixture;
      var rowsBox = el("div", { class: "wg-rows" }), warn = el("p", { class: "wg-warn", hidden: "" }), st = el("span", { class: "wa-status" });
      function opts(list, sel, none, skip) {
        return [el("option", { value: "", text: none })].concat(list.filter(function (p) { return p.id !== skip; }).map(function (p) {
          var o = el("option", { value: p.id, text: p.name + (p.position ? " (" + p.position + ")" : "") }); if (+sel === p.id) o.selected = true; return o; }));
      }
      function check() {
        var h = goals.filter(function (g) { return g.team === "home"; }).length, a = goals.length - h, msg = [];
        if (F.homeScore != null && h !== F.homeScore) msg.push(F.home + " scored " + F.homeScore + " but " + h + " goal" + (h === 1 ? " is" : "s are") + " listed");
        if (F.awayScore != null && a !== F.awayScore) msg.push(F.away + " scored " + F.awayScore + " but " + a + " goal" + (a === 1 ? " is" : "s are") + " listed");
        warn.textContent = msg.length ? "Check: " + msg.join("; ") + "." : ""; if (msg.length) warn.removeAttribute("hidden"); else warn.setAttribute("hidden", "");
      }
      function draw() {
        rowsBox.innerHTML = "";
        rowsBox.appendChild(el("div", { class: "wg-row wg-th" }, ["Team", "Minute", "Scorer", "Assisted by", ""].map(function (h) { return el("span", { text: h }); })));
        goals.slice().sort(function (a, b) { return a.minute - b.minute; }).forEach(function (g) {
          var side = el("select", null, [["home", F.home], ["away", F.away]].map(function (o) { var x = el("option", { value: o[0], text: o[1] }); if (g.team === o[0]) x.selected = true; return x; }));
          var min = el("input", { type: "number", min: "0", max: "130", value: g.minute, "aria-label": "Minute" });
          var sc = el("select", { "aria-label": "Scorer" }, opts(sq[g.team] || [], g.player_id, "Unknown scorer"));
          var as = el("select", { "aria-label": "Assisted by", class: g.assist_player_id ? "" : "wg-none" }, opts(sq[g.team] || [], g.assist_player_id, "No assist", g.player_id));
          side.onchange = function () { g.team = side.value; g.player_id = null; g.assist_player_id = null; draw(); };
          min.oninput = function () { g.minute = +min.value || 0; };
          min.onchange = function () { draw(); };
          sc.onchange = function () { g.player_id = +sc.value || null; if (g.assist_player_id === g.player_id) g.assist_player_id = null; draw(); };
          as.onchange = function () { g.assist_player_id = +as.value || null; as.className = g.assist_player_id ? "" : "wg-none"; };
          rowsBox.appendChild(el("div", { class: "wg-row" }, [side, min, sc, as,
            el("button", { type: "button", class: "wa-btn wa-danger", text: "Remove", onclick: function () { goals.splice(goals.indexOf(g), 1); draw(); } })]));
        });
        if (!goals.length) rowsBox.appendChild(el("p", { class: "wa-muted", text: "No goals listed for this match." }));
        check();
      }
      var save = el("button", { type: "button", class: "wa-btn wa-primary", text: "Save goals & assists", onclick: function () {
        save.disabled = true; st.textContent = "Saving…"; st.className = "wa-status";
        call("action=save", { fixture_id: r.id, goals: goals }).then(function (d2) {
          goals = d2.goals.map(function (g) { return { id: g.id, team: g.team, minute: g.minute, player_id: g.player_id, assist_player_id: g.assist_player_id }; }); draw();
          var n = goals.filter(function (g) { return g.assist_player_id; }).length; r.goals = goals.length; r.assists = n;
          badge.textContent = goals.length ? n + " of " + goals.length + " goals have an assist" : "No goals entered"; badge.className = "wg-badge" + (goals.length && n >= goals.length ? " ok" : "");
          st.textContent = "Saved."; st.className = "wa-status wa-ok";
        }).catch(function (e) { st.textContent = e.message; st.className = "wa-status wa-err"; }).then(function () { save.disabled = false; });
      } });
      box.innerHTML = "";
      box.appendChild(rowsBox); box.appendChild(warn);
      box.appendChild(el("div", { class: "wa-actions" }, [
        el("button", { type: "button", class: "wa-btn", text: "+ Add " + F.home + " goal", onclick: function () { goals.push({ id: 0, team: "home", minute: 0, player_id: null, assist_player_id: null }); draw(); } }),
        el("button", { type: "button", class: "wa-btn", text: "+ Add " + F.away + " goal", onclick: function () { goals.push({ id: 0, team: "away", minute: 0, player_id: null, assist_player_id: null }); draw(); } }),
        save, st]));
      draw();
    }).catch(function (e) { box.innerHTML = ""; box.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });
  }

  var css = [
    ".wg-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:4px 0 14px}",
    ".wg-in{padding:8px 10px;border:1px solid hsl(var(--input,214 32% 91%));border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:14px;min-width:220px}",
    ".wg-in option,.wg-row select option{color:#111;background:#fff}",
    ".wg-list{display:grid;gap:10px}.wg-card{gap:10px}.wg-head{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.wg-m{display:grid;flex:1;min-width:220px;gap:2px}",
    ".wg-badge{font-size:12px;font-weight:600;padding:3px 10px;border-radius:999px;background:#fef3c7;color:#92400e}.wg-badge.ok{background:#dcfce7;color:#166534}",
    "html.dark .wg-badge{background:rgba(245,158,11,.16);color:#fcd34d}html.dark .wg-badge.ok{background:rgba(22,163,74,.18);color:#86efac}",
    ".wg-rows{display:grid;gap:8px}.wg-row{display:grid;grid-template-columns:minmax(130px,1.1fr) 80px minmax(170px,1.6fr) minmax(170px,1.6fr) auto;gap:8px;align-items:center}",
    ".wg-row select,.wg-row input{padding:7px 9px;border:1px solid hsl(var(--input,214 32% 91%));border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:14px;width:100%}",
    ".wg-row select.wg-none{color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".wg-th span{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".wg-warn{margin:6px 0 0;font-size:13px;color:#b45309}html.dark .wg-warn{color:#fcd34d}",
    "@media(max-width:760px){.wg-row{grid-template-columns:1fr 1fr}.wg-th{display:none}}"
  ].join("\n");
  var Comp = null;
  window.__wcnlAdminGoalsPage = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlGoalsAssistsPage() {
      var ref = React.useRef(null);
      React.useEffect(function () {
        if (window.__wcnlAdminBaseCss) window.__wcnlAdminBaseCss();
        if (!document.querySelector("style[data-wcnl=admin-goals]")) { var s = document.createElement("style"); s.setAttribute("data-wcnl", "admin-goals"); s.textContent = css; document.head.appendChild(s); }
        render(ref.current);
      }, []);
      return J.jsx("div", { ref: ref, className: "wa-page", style: { maxWidth: 1100 } });
    };
    return Comp;
  };
})();
