/*!
 * WCNL admin: Transfers Desk (added 2026-12-14)
 * Record every player move for the public Transfer Centre (main site /news?tab=transfers):
 * transfer, loan, new arrival, youth promotion, free agent, return, farewell (resettlement).
 * Privacy first: publish only with the player's consent, optional photo and shortened name; no origin, nationality
 * or fees are collected. Confirming a move can move the registered player to the new team.
 * Also sets the registration window (open/closed, dates, title, intro) used for the public countdown.
 * API: /api/transfers_admin.php (admins and "Players" roles; "Team Portal" managers propose moves for their own team).
 */
(function () {
  var API = "/api/transfers_admin.php";
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function call(qs, body) {
    return fetch(API + "?" + qs, { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) throw new Error(j.message || "Request failed (" + r.status + ")"); return j; }); });
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k === "value") n.value = v; else if (k === "checked") n.checked = !!v; else if (k === "style" && typeof v === "object") { for (var s in v) n.style.setProperty(s, v[s]); }
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function fdate(s) { if (!s) return ""; var d = new Date(String(s).replace(" ", "T") + (String(s).length === 10 ? "T12:00:00" : "")); return isNaN(d) ? s : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); }
  var TYPES = {
    transfer: ["Transfer", "#1d4ed8", "A player moves from one league team to another."],
    loan: ["Loan", "#7c3aed", "A temporary move with a return date."],
    arrival: ["New arrival", "#0f766e", "Someone new to the community joins a team. Shown with a warm welcome."],
    youth: ["Youth promotion", "#15803d", "From the academy or youth side to the first team."],
    free_agent: ["Free agent", "#0369a1", "A player without a team signs for one."],
    "return": ["Return", "#b45309", "A player comes back after time away."],
    farewell: ["Farewell", "#be185d", "A player leaves the league, for example after resettlement. Shown as a send-off."]
  };
  var STATUS = { pending: "Awaiting clearance", confirmed: "Confirmed", cancelled: "Cancelled" };
  var S = { meta: null, moves: [], stats: {}, type: "", team: "", q: "" };
  var root = null, listBox = null, statsBox = null;
  function toast(t, kind) {
    var n = document.getElementById("wtd-toast") || document.body.appendChild(el("div", { id: "wtd-toast", role: "status" }));
    n.textContent = t; n.className = "show" + (kind ? " " + kind : ""); clearTimeout(n._t); n._t = setTimeout(function () { n.className = ""; }, 2600);
  }

  function render(r) {
    root = r; root.innerHTML = "";
    root.appendChild(el("div", { class: "wtd-top" }, [el("div", {}, [el("h1", { text: "Transfers Desk" }),
      el("p", { class: "wa-muted", text: "Record every move for the public Transfer Centre: signings, loans, new arrivals, youth promotions, returns and farewells. Only moves the player agrees to publish appear on the website, and no one's origin, nationality or fees are ever collected." })]),
      el("button", { type: "button", class: "wa-btn wa-primary", text: "+ Record a move", onclick: function () { editor(null); } })]));
    root.appendChild(el("p", { class: "wa-muted", text: "Loading…" }));
    call("action=meta").then(function (j) { S.meta = j.data; root.lastChild.remove(); build(); load(); }, function (e) { root.lastChild.textContent = e.message; root.lastChild.className = "wa-status wa-err"; });
  }
  function build() {
    root.appendChild(windowCard());
    statsBox = el("div", { class: "wtd-stats" }); root.appendChild(statsBox);
    var type = el("select", { class: "wtd-in", "aria-label": "Type" }, [el("option", { value: "", text: "All kinds of move" })].concat(Object.keys(TYPES).map(function (k) { return el("option", { value: k, text: TYPES[k][0] }); })));
    var team = el("select", { class: "wtd-in", "aria-label": "Team" }, [el("option", { value: "", text: "All teams" })].concat(S.meta.teams.map(function (t) { return el("option", { value: t.id, text: t.name }); })));
    if (S.meta.ownTeam) { team.value = S.meta.ownTeam; team.disabled = true; }
    var q = el("input", { type: "search", class: "wtd-in", placeholder: "Search player…" });
    type.addEventListener("change", function () { S.type = type.value; load(); }); team.addEventListener("change", function () { S.team = team.value; load(); });
    q.addEventListener("input", function () { S.q = q.value.trim().toLowerCase(); drawList(); });
    root.appendChild(el("div", { class: "wtd-bar" }, [type, team, q]));
    listBox = el("div", { class: "wtd-list" }); root.appendChild(listBox);
  }
  function load() {
    listBox.innerHTML = ""; listBox.appendChild(el("p", { class: "wa-muted", text: "Loading moves…" }));
    call("action=list" + (S.type ? "&type=" + S.type : "") + (S.team ? "&team_id=" + S.team : "")).then(function (j) { S.moves = j.data.moves; S.stats = j.data.stats; drawStats(); drawList(); },
      function (e) { listBox.innerHTML = ""; listBox.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });
  }
  function drawStats() {
    statsBox.innerHTML = "";
    var pend = S.moves.filter(function (m) { return m.status === "pending"; }).length;
    [["Confirmed this season", S.stats.total || 0, "#c9a227"], ["Awaiting clearance", pend, "#b45309"], ["New arrivals", S.stats.arrival || 0, TYPES.arrival[1]], ["Transfers", S.stats.transfer || 0, TYPES.transfer[1]], ["Loans", S.stats.loan || 0, TYPES.loan[1]], ["Farewells", S.stats.farewell || 0, TYPES.farewell[1]]]
      .forEach(function (t) { statsBox.appendChild(el("div", { class: "wtd-stat", style: { "--c": t[2] } }, [el("b", { text: String(t[1]) }), el("small", { text: t[0] })])); });
  }
  function drawList() {
    listBox.innerHTML = "";
    var rows = S.moves.filter(function (m) { return !S.q || (m.full_name + " " + m.from.name + " " + m.to.name).toLowerCase().indexOf(S.q) >= 0; });
    if (!rows.length) { listBox.appendChild(el("div", { class: "wtd-empty" }, [el("strong", { text: "No moves yet" }), el("p", { text: "Use “Record a move” to add the first one." })])); return; }
    rows.forEach(function (m) {
      var t = TYPES[m.type] || TYPES.transfer;
      listBox.appendChild(el("div", { class: "wtd-row" + (m.status === "cancelled" ? " wtd-off" : ""), style: { "--c": t[1] } }, [
        el("span", { class: "wtd-type", text: t[0] }),
        el("div", { class: "wtd-who" }, [el("strong", { text: m.full_name }), el("small", { text: (m.position || "Player") + " · " + fdate(m.date) + (m.loan_until ? " · loan until " + fdate(m.loan_until) : "") })]),
        el("div", { class: "wtd-path" }, [el("span", { text: m.from.name || "—" }), el("i", { text: "→" }), el("span", { text: m.to.name || "—" })]),
        el("span", { class: "wtd-st wtd-st-" + m.status, text: STATUS[m.status] || m.status }),
        el("div", { class: "wtd-flags" }, [el("span", { class: m.publish ? "on" : "", title: m.publish ? "Published with consent" : "Not on the website", text: m.publish ? "Public" : "Private" }),
          m.publish && !m.show_photo ? el("span", { title: "Photo hidden", text: "No photo" }) : null, m.publish && m.short_name ? el("span", { title: "Shown as first name + initial", text: "Short name" }) : null, m.moved ? el("span", { class: "on", title: "Player moved to the new team", text: "Squad updated" }) : null]),
        el("div", { class: "wtd-acts" }, [el("button", { type: "button", class: "wa-btn", text: "Edit", onclick: function () { editor(m); } }),
          el("button", { type: "button", class: "wa-btn wa-danger", text: "Delete", onclick: function () { if (!confirm("Delete this move for " + m.full_name + "?")) return; call("action=delete", { id: m.id }).then(function () { toast("Move deleted", "ok"); load(); }, function (e) { toast(e.message, "err"); }); } })])
      ]));
    });
  }
  function windowNow(s) {
    if (!s || s.window_open === false) return false;
    var t = new Date(), d = t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + "-" + ("0" + t.getDate()).slice(-2);
    return !(s.window_start && d < s.window_start) && !(s.window_end && d > s.window_end);
  }
  function windowCard() {
    var s = S.meta.settings || {};
    var open = el("input", { type: "checkbox", checked: s.window_open !== false }), st = el("input", { type: "date", value: s.window_start || "" }), en = el("input", { type: "date", value: s.window_end || "" });
    var title = el("input", { type: "text", value: s.title || "Transfer Centre", maxlength: 80 }), intro = el("textarea", { rows: 2, maxlength: 400 }); intro.value = s.intro || "";
    var enf = el("input", { type: "checkbox", checked: s.enforce_window !== false });
    var msg = el("span", { class: "wa-status" });
    var body = el("div", { class: "wtd-win-b" }, [
      el("label", { class: "wa-switch" }, [open, el("span", { text: "Registration window is open" })]),
      el("label", { class: "wa-switch" }, [enf, el("span", { text: "Block transfers and loans while the window is closed (arrivals, youth players, free agents, returns and farewells are always allowed)" })]),
      el("div", { class: "wtd-g2" }, [el("label", { class: "wtd-f" }, [el("span", { text: "Opens" }), st]), el("label", { class: "wtd-f" }, [el("span", { text: "Closes" }), en])]),
      el("label", { class: "wtd-f" }, [el("span", { text: "Page title" }), title]), el("label", { class: "wtd-f" }, [el("span", { text: "Introduction" }), intro]),
      el("div", { class: "wtd-acts" }, [el("button", { type: "button", class: "wa-btn wa-primary", text: "Save window", onclick: function () {
        call("action=settings", { window_open: open.checked, window_start: st.value, window_end: en.value, enforce_window: enf.checked, title: title.value, intro: intro.value }).then(function (j) { S.meta.settings = j.data; S.meta.window_now = windowNow(j.data); msg.textContent = "Saved. The public countdown uses these dates."; msg.className = "wa-status wa-ok"; },
          function (e) { msg.textContent = e.message; msg.className = "wa-status wa-err"; });
      } }), msg])]);
    var det = el("details", { class: "wtd-win" }, [el("summary", {}, [el("strong", { text: "Transfer window" }), el("span", { text: (s.window_open === false ? "Closed" : "Open") + (s.window_end ? " · closes " + fdate(s.window_end) : "") })]), body]);
    if (S.meta.ownTeam) det.style.display = "none";
    return det;
  }

  // ------------------------------------------------------------------ editor
  function editor(m) {
    var d = m ? JSON.parse(JSON.stringify(m)) : { type: "transfer", status: "pending", publish: true, show_photo: true, short_name: false, date: new Date().toISOString().slice(0, 10), from: {}, to: {}, story: "" };
    var ov = el("div", { class: "wtd-ov" }), panel = el("div", { class: "wtd-dlg", role: "dialog", "aria-modal": "true", "aria-label": m ? "Edit move" : "Record a move" });
    ov.appendChild(panel); document.body.appendChild(ov);
    function close() { ov.remove(); }
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    var types = el("div", { class: "wtd-types" });
    Object.keys(TYPES).forEach(function (k) {
      types.appendChild(el("button", { type: "button", class: "wtd-tc" + (d.type === k ? " on" : ""), style: { "--c": TYPES[k][1] }, onclick: function () { d.type = k; [].forEach.call(types.children, function (b) { b.classList.remove("on"); }); this.classList.add("on"); sync(); } },
        [el("strong", { text: TYPES[k][0] }), el("small", { text: TYPES[k][2] })]));
    });
    function teamSel(v) { var s = el("select", {}, [el("option", { value: "", text: "— Not a league team —" })].concat(S.meta.teams.map(function (t) { return el("option", { value: t.id, text: t.name }); }))); s.value = v || ""; return s; }
    var src = el("select", {}, [el("option", { value: "reg", text: "A registered player" }), el("option", { value: "new", text: "Someone not registered yet" })]);
    src.value = d.player_id || !m ? "reg" : "new";
    var pTeam = teamSel(d.from.id || ""), pSel = el("select", {}, [el("option", { value: "", text: "Choose a team first" })]);
    var nm = el("input", { type: "text", maxlength: 120, value: m ? m.full_name : "", placeholder: "Full name" }), pos = el("input", { type: "text", maxlength: 60, value: d.position || "", placeholder: "e.g. Midfielder" });
    var fromSel = teamSel(d.from.id), fromL = el("input", { type: "text", maxlength: 120, value: m ? m.from_label : "", placeholder: "e.g. Youth academy, New to the league" });
    var toSel = teamSel(d.to.id), toL = el("input", { type: "text", maxlength: 120, value: m ? m.to_label : "", placeholder: "e.g. A new chapter abroad" });
    var date = el("input", { type: "date", value: d.date || "" }), loan = el("input", { type: "date", value: d.loan_until || "" });
    var status = el("select", {}, Object.keys(STATUS).map(function (k) { return el("option", { value: k, text: STATUS[k] }); })); status.value = d.status;
    if (S.meta.ownTeam) { status.disabled = true; status.title = "League staff confirm moves"; }
    var story = el("textarea", { rows: 3, maxlength: 600, placeholder: "A short quote or welcome message, in the player's own words if they like (optional)" }); story.value = d.story || "";
    var pub = el("input", { type: "checkbox", checked: d.publish }), photo = el("input", { type: "checkbox", checked: d.show_photo }), shortN = el("input", { type: "checkbox", checked: d.short_name });
    var mv = el("input", { type: "checkbox", checked: !m || !m.moved });
    var mvRow = el("label", { class: "wa-switch" }, [mv, el("span", { text: "When confirmed, move the player to the new team's squad" })]);
    var ovr = el("input", { type: "checkbox" });
    var winClosed = (S.meta.settings || {}).enforce_window !== false && S.meta.window_now === false;
    var ovrRow = el("div", { class: "wtd-wclosed" }, [el("strong", { text: "The transfer window is closed." }),
      el("span", { text: S.meta.ownTeam ? " Transfers and loans can't be recorded until it opens. New arrivals, youth players and free agents can still be added." : " Transfers and loans are blocked until it opens." }),
      S.meta.ownTeam ? null : el("label", { class: "wa-switch" }, [ovr, el("span", { text: "Allow outside the window (league decision)" })])]);
    if (!winClosed) ovrRow.style.display = "none";
    var msg = el("span", { class: "wa-status" });
    function loadPlayers(sel) {
      pSel.innerHTML = ""; if (!pTeam.value) { pSel.appendChild(el("option", { value: "", text: "Choose a team first" })); return; }
      pSel.appendChild(el("option", { value: "", text: "Loading…" }));
      call("action=players&team_id=" + pTeam.value).then(function (j) {
        pSel.innerHTML = ""; pSel.appendChild(el("option", { value: "", text: "Choose a player" }));
        j.data.forEach(function (p) { pSel.appendChild(el("option", { value: p.id, text: p.name + (p.position ? " · " + p.position : "") })); });
        if (sel) pSel.value = sel;
      });
    }
    pTeam.addEventListener("change", function () { loadPlayers(); if (!fromSel.value && (d.type === "transfer" || d.type === "loan" || d.type === "farewell")) fromSel.value = pTeam.value; });
    pSel.addEventListener("change", function () { var o = pSel.selectedOptions[0]; if (o && o.value) { var t = o.textContent.split(" · "); nm.value = t[0]; if (t[1]) pos.value = t[1]; } });
    var regBox = el("div", { class: "wtd-g2" }, [el("label", { class: "wtd-f" }, [el("span", { text: "Player's current team" }), pTeam]), el("label", { class: "wtd-f" }, [el("span", { text: "Player" }), pSel])]);
    var newBox = el("div", { class: "wtd-g2" }, [el("label", { class: "wtd-f" }, [el("span", { text: "Name" }), nm]), el("label", { class: "wtd-f" }, [el("span", { text: "Position" }), pos])]);
    var loanBox = el("label", { class: "wtd-f" }, [el("span", { text: "Loan ends" }), loan]);
    var preview = el("p", { class: "wtd-prev" });
    function sync() {
      var reg = src.value === "reg";
      regBox.style.display = reg ? "" : "none"; newBox.style.display = reg ? "none" : "";
      loanBox.style.display = d.type === "loan" ? "" : "none";
      mvRow.style.display = reg && !S.meta.ownTeam ? "" : "none";
      fromL.placeholder = { arrival: "New to the league", youth: "Youth academy", free_agent: "Free agent", "return": "Time away" }[d.type] || "Outside the league (optional)";
      toL.placeholder = d.type === "farewell" ? "A new chapter abroad" : "Only if not a league team";
      var who = (reg ? (pSel.selectedOptions[0] && pSel.value ? pSel.selectedOptions[0].textContent.split(" · ")[0] : (m ? m.full_name : "The player")) : (nm.value || "The player"));
      if (shortN.checked) { var p = who.split(/\s+/); if (p.length > 1) who = p[0] + " " + p[p.length - 1].charAt(0) + "."; }
      var to = toSel.value ? toSel.selectedOptions[0].textContent : (toL.value || toL.placeholder);
      preview.textContent = pub.checked ? "On the website: " + TYPES[d.type][0] + " · " + who + " → " + to + (status.value === "pending" ? " (shown as “Awaiting clearance”)" : "") : "Not shown on the website until the player agrees to publish.";
    }
    [src, pSel, nm, toSel, toL, pub, shortN, status].forEach(function (x) { x.addEventListener("input", sync); x.addEventListener("change", sync); });
    panel.appendChild(el("div", { class: "wtd-dh" }, [el("h2", { text: m ? "Edit move" : "Record a move" }), el("button", { type: "button", class: "wtd-x", "aria-label": "Close", text: "×", onclick: close })]));
    panel.appendChild(el("div", { class: "wtd-db" }, [
      el("h3", { text: "1. What kind of move?" }), types,
      el("h3", { text: "2. Who" }), el("label", { class: "wtd-f" }, [el("span", { text: "Player" }), src]), regBox, newBox,
      el("h3", { text: "3. From and to" }),
      el("div", { class: "wtd-g2" }, [el("label", { class: "wtd-f" }, [el("span", { text: "From team" }), fromSel]), el("label", { class: "wtd-f" }, [el("span", { text: "…or from" }), fromL])]),
      el("div", { class: "wtd-g2" }, [el("label", { class: "wtd-f" }, [el("span", { text: "To team" }), toSel]), el("label", { class: "wtd-f" }, [el("span", { text: "…or to" }), toL])]),
      el("div", { class: "wtd-g2" }, [el("label", { class: "wtd-f" }, [el("span", { text: "Date" }), date]), loanBox]),
      el("label", { class: "wtd-f" }, [el("span", { text: "Status" }), status]),
      el("label", { class: "wtd-f" }, [el("span", { text: "Story or welcome message" }), story]),
      el("h3", { text: "4. Consent and privacy" }),
      el("div", { class: "wtd-consent" }, [
        el("label", { class: "wa-switch" }, [pub, el("span", { text: "The player agreed to publish this move on the website" })]),
        el("label", { class: "wa-switch" }, [photo, el("span", { text: "Show the player's photo" })]),
        el("label", { class: "wa-switch" }, [shortN, el("span", { text: "Show first name and initial only (e.g. “Amani K.”)" })]),
        el("p", { class: "wa-muted", text: "Never add where a player comes from, their nationality, camp or block, or any fees. The Transfer Centre doesn't show them." })]),
      mvRow, preview
    ]));
    panel.appendChild(ovrRow);
    panel.appendChild(el("div", { class: "wtd-df" }, [msg, el("button", { type: "button", class: "wa-btn", text: "Cancel", onclick: close }), el("button", { type: "button", class: "wa-btn wa-primary", text: "Save move", onclick: save })]));
    if (d.player_id && d.from.id) loadPlayers(d.player_id);
    sync();
    function save() {
      var reg = src.value === "reg";
      var body = { id: m ? m.id : 0, type: d.type, player_id: reg ? +pSel.value || (m && m.player_id) || 0 : 0, player_name: reg ? (pSel.value ? pSel.selectedOptions[0].textContent.split(" · ")[0] : (m ? m.full_name : "")) : nm.value.trim(),
        position: reg ? (pSel.value ? (pSel.selectedOptions[0].textContent.split(" · ")[1] || "") : (m ? m.position : "")) : pos.value.trim(),
        from_team_id: +fromSel.value || 0, from_label: fromL.value.trim(), to_team_id: +toSel.value || 0, to_label: toL.value.trim(), date: date.value, loan_until: loan.value,
        status: status.value, story: story.value.trim(), publish: pub.checked, show_photo: photo.checked, short_name: shortN.checked, move_player: reg && mv.checked };
      body.override_window = ovr.checked;
      if (reg && !body.player_id) { msg.textContent = "Choose the player"; msg.className = "wa-status wa-err"; return; }
      msg.textContent = "Saving…"; msg.className = "wa-status";
      call("action=save", body).then(function (j) { close(); toast(j.moved ? "Move saved and the squad was updated" : "Move saved", "ok"); load(); }, function (e) { msg.textContent = e.message; msg.className = "wa-status wa-err"; });
    }
  }

  var css = [
    ".wtd-top{display:flex;justify-content:space-between;gap:16px;align-items:flex-end;flex-wrap:wrap}.wtd-top h1{font-size:28px;font-weight:700;margin:0}.wtd-top>div{max-width:720px}",
    ".wtd-win{border:1px solid hsl(var(--border,214 32% 91%));border-radius:12px;background:hsl(var(--card,0 0% 100%));padding:0}.wtd-win summary{display:flex;gap:12px;align-items:center;padding:14px 18px;cursor:pointer;list-style:none}",
    ".wtd-win summary::-webkit-details-marker{display:none}.wtd-win summary::after{content:'▾';margin-left:auto;opacity:.6}.wtd-win[open] summary::after{content:'▴'}.wtd-win summary span{font-size:13px;color:#6b7280}",
    ".wtd-win-b{display:grid;gap:12px;padding:0 18px 18px}",
    ".wtd-wclosed{display:grid;gap:6px;margin:4px 0 0;padding:10px 12px;border-radius:10px;background:#fef3c7;color:#78350f;font-size:13px}.wtd-wclosed span{display:inline}html.dark .wtd-wclosed{background:rgba(245,158,11,.14);color:#fcd34d}",
    ".wtd-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}.wtd-stat{border:1px solid hsl(var(--border,214 32% 91%));border-top:4px solid var(--c);border-radius:12px;padding:12px 14px;display:grid;gap:2px;background:hsl(var(--card,0 0% 100%))}",
    ".wtd-stat b{font-size:24px}.wtd-stat small{font-size:12px;color:#6b7280}",
    ".wtd-bar{display:flex;gap:10px;flex-wrap:wrap}.wtd-in{padding:8px 10px;border:1px solid hsl(var(--input,214 32% 91%));border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:14px;min-width:180px}.wa-page .wtd-bar .wtd-in{width:auto;flex:0 1 220px;margin:0}.wa-page .wtd-bar input.wtd-in{flex:1 1 220px}.wtd-in option,.wtd-dlg option{color:#111;background:#fff}",
    ".wtd-list{display:grid;gap:8px}",
    ".wtd-row{display:grid;grid-template-columns:120px minmax(160px,1.2fr) minmax(160px,1.3fr) 140px minmax(120px,1fr) auto;gap:12px;align-items:center;padding:12px 14px;border:1px solid hsl(var(--border,214 32% 91%));border-left:5px solid var(--c);border-radius:12px;background:hsl(var(--card,0 0% 100%))}",
    ".wtd-off{opacity:.55}.wtd-type{font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--c)}html.dark .wtd-type{filter:brightness(1.6)}",
    ".wtd-who{display:grid;min-width:0}.wtd-who strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wtd-who small{font-size:12px;color:#6b7280}",
    ".wtd-path{display:flex;gap:8px;align-items:center;font-size:13px;min-width:0;flex-wrap:wrap}.wtd-path i{font-style:normal;color:var(--c);font-weight:800}",
    ".wtd-st{font-size:12px;font-weight:700;border-radius:999px;padding:3px 10px;justify-self:start}.wtd-st-pending{background:#fef3c7;color:#92400e}.wtd-st-confirmed{background:#dcfce7;color:#166534}.wtd-st-cancelled{background:#f1f5f9;color:#475569}",
    ".wtd-flags{display:flex;gap:4px;flex-wrap:wrap}.wtd-flags span{font-size:11px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:6px;padding:1px 6px;color:#6b7280}.wtd-flags span.on{border-color:#86efac;color:#15803d}",
    ".wtd-acts{display:flex;gap:6px;align-items:center;flex-wrap:wrap}",
    ".wtd-empty{border:2px dashed hsl(var(--border,214 32% 91%));border-radius:12px;padding:28px;text-align:center}.wtd-empty p{margin:4px 0 0;color:#6b7280}",
    ".wtd-ov{position:fixed;inset:0;z-index:1000;background:rgba(2,8,23,.55);display:flex;justify-content:center;align-items:flex-start;padding:calc(var(--wvh,1vh)*4) 12px;overflow:auto}",
    ".wtd-dlg{width:min(760px,100%);background:hsl(var(--card,0 0% 100%));color:hsl(var(--foreground,222 47% 11%));border-radius:16px;box-shadow:0 30px 80px rgba(0,0,0,.35);display:flex;flex-direction:column}",
    ".wtd-dh{display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-bottom:1px solid hsl(var(--border,214 32% 91%))}.wtd-dh h2{margin:0;font-size:20px}.wtd-x{background:none;border:0;font-size:28px;cursor:pointer;color:inherit;line-height:1}",
    ".wtd-db{padding:16px 20px;display:grid;gap:12px}.wtd-db h3{margin:8px 0 0;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#b08d1f}",
    ".wtd-types{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}",
    ".wtd-tc{display:grid;gap:3px;text-align:left;border:2px solid hsl(var(--border,214 32% 91%));border-radius:12px;padding:10px 12px;background:transparent;color:inherit;font:inherit;cursor:pointer}.wtd-tc strong{color:var(--c);font-size:14px}.wtd-tc small{font-size:12px;color:#6b7280;line-height:1.35}",
    ".wtd-tc.on{border-color:var(--c);box-shadow:0 0 0 3px color-mix(in srgb,var(--c) 20%,transparent)}html.dark .wtd-tc strong{filter:brightness(1.6)}",
    ".wtd-g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}",
    ".wtd-f{display:grid;gap:5px;font-size:13px;font-weight:600}.wtd-f input,.wtd-f select,.wtd-f textarea,.wtd-win-b input[type=date]{width:100%;padding:8px 10px;border:1px solid hsl(var(--input,214 32% 91%));border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:14px;font-weight:400;box-sizing:border-box}",
    ".wtd-consent{display:grid;gap:8px;padding:12px;border-radius:10px;background:rgba(201,162,39,.08);border:1px solid rgba(201,162,39,.35)}.wtd-consent p{margin:0;font-size:12px}",
    ".wtd-prev{margin:0;font-size:13px;padding:10px 12px;border-radius:8px;background:rgba(65,105,225,.08)}",
    ".wtd-df{display:flex;justify-content:flex-end;gap:10px;align-items:center;padding:14px 20px;border-top:1px solid hsl(var(--border,214 32% 91%));flex-wrap:wrap}.wtd-df .wa-status{margin-right:auto}",
    "#wtd-toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,20px);background:#0a1f44;color:#fff;padding:10px 16px;border-radius:10px;font-size:14px;opacity:0;pointer-events:none;transition:.25s;z-index:2147483600;border-left:4px solid #c9a227}",
    "#wtd-toast.show{opacity:1;transform:translate(-50%,0)}#wtd-toast.err{border-color:#ef4444}#wtd-toast.ok{border-color:#22c55e}",
    "@media (max-width:1100px){.wtd-row{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.wtd-row>.wtd-type{grid-column:1/-1}.wtd-acts{grid-column:1/-1}}",
    "@media (max-width:640px){.wtd-row{grid-template-columns:minmax(0,1fr)}.wtd-g2{grid-template-columns:minmax(0,1fr)}.wtd-in{min-width:0;flex:1 1 100%}}"
  ].join("\n");
  var styled = false;
  function addCss() { if (styled) return; styled = true; if (window.__wcnlAdminBaseCss) window.__wcnlAdminBaseCss(); var s = document.createElement("style"); s.id = "wcnl-transfers-css"; s.textContent = css; document.head.appendChild(s); }
  var Comp = null;
  window.__wcnlAdminTransfersPage = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlTransfersDesk() {
      var ref = React.useRef(null);
      React.useEffect(function () { addCss(); render(ref.current); }, []);
      return J.jsx("div", { ref: ref, className: "wa-page", style: { maxWidth: 1300 } });
    };
    return Comp;
  };
})();
