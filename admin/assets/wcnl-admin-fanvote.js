/*!
 * WCNL admin: Fan Voting (added 2026-12-13)
 * Settings for the main site's Fan MVP voting (Player of the Month, Season Fan MVP, Player of the Match),
 * live results of the open polls, every poll with its results, CSV export and reset.
 * API: /api/fan_vote_admin.php (admins, or roles with the Public Portal or Settings permission).
 */
(function () {
  var API = "/api/fan_vote_admin.php";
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
      else if (k === "value") n.value = v; else if (k === "checked") n.checked = !!v; else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function field(label, input, hint) { return el("label", { class: "wa-field" }, [el("span", { text: label }), input, hint ? el("small", { class: "wa-muted", text: hint }) : null]); }
  function sw(input, label) { return el("label", { class: "wa-switch" }, [input, el("span", { text: label })]); }
  function when(s) { if (!s) return ""; var d = new Date(String(s).replace(" ", "T")); return isNaN(d) ? s : d.toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }); }
  function toLocalInput(s) { if (!s) return ""; var d = new Date(String(s).replace(" ", "T")); if (isNaN(d)) return ""; var p = function (x) { return String(x).padStart(2, "0"); }; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":" + p(d.getMinutes()); }
  function csv(round) {
    var rows = [["Player", "Team", "Votes", "Share %"]].concat((round.nominees || []).map(function (n) { return [n.name, n.team || "", n.votes || 0, n.pct || 0]; }));
    var text = rows.map(function (r) { return r.map(function (c) { c = String(c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(","); }).join("\n");
    var a = el("a", { href: URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv" })), download: "fan-vote-" + round.key + ".csv" }); document.body.appendChild(a); a.click(); a.remove();
  }
  function results(round) {
    var list = (round.nominees || []).slice().sort(function (a, b) { return (b.votes || 0) - (a.votes || 0); }), max = list.length ? list[0].votes || 0 : 0;
    if (!list.length) return el("p", { class: "wa-muted", text: "No nominees yet." });
    return el("ol", { class: "wfa-res" }, list.map(function (n, i) {
      return el("li", { class: i === 0 && n.votes ? "lead" : "" }, [
        el("span", { class: "wfa-pos", text: String(i + 1) }),
        el("div", { class: "wfa-who" }, [el("strong", { text: n.name }), el("span", { class: "wa-muted", text: (n.team || "") + (n.late ? " · no longer on the shortlist" : "") })]),
        el("div", { class: "wfa-bar" }, [el("span", { style: "width:" + (max ? Math.max(1, 100 * (n.votes || 0) / max) : 0) + "%" })]),
        el("span", { class: "wfa-v", text: (n.votes || 0) + " · " + (n.pct || 0) + "%" })]);
    }));
  }

  function render(root) {
    root.innerHTML = "";
    root.appendChild(el("p", { class: "wa-muted", text: "Fans vote on the main website's Fan Vote page, on the home page and from every finished match. One vote per fan per poll. Polls run automatically: Player of the Month (shortlist from the month's goals and assists), Season Fan MVP and Player of the Match (both squads, opens at full time)." }));
    var live = el("section", { class: "wa-card" }, [el("h2", { text: "Open polls" }), el("p", { class: "wa-muted", text: "Loading…" })]);
    var setCard = el("section", { class: "wa-card wfa-set" }, [el("h2", { text: "Settings" }), el("p", { class: "wa-muted", text: "Loading…" })]);
    var polls = el("section", { class: "wa-card" }, [el("h2", { text: "All polls" }), el("p", { class: "wa-muted", text: "Loading…" })]);
    root.appendChild(live); root.appendChild(setCard); root.appendChild(polls);
    function load(keepSettings) {
      return call("action=overview").then(function (d) { drawLive(d); if (keepSettings !== true) drawSettings(d.settings); drawPolls(d.polls || []); })
        .catch(function (e) { live.innerHTML = ""; live.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });
    }
    function resetBtn(key, label) {
      return el("button", { type: "button", class: "wa-btn wa-danger", text: "Reset votes", onclick: function () {
        if (!confirm("Delete every vote in “" + label + "”? This can't be undone.")) return;
        call("action=reset", { round: key }).then(function (r) { alert((r && r.deleted != null ? r.deleted : 0) + " votes deleted."); load(true); }).catch(function (e) { alert(e.message); });
      } });
    }
    function drawLive(d) {
      live.innerHTML = "";
      live.appendChild(el("div", { class: "wfa-h" }, [el("h2", { text: "Open polls" }), el("button", { type: "button", class: "wa-btn", text: "Refresh", onclick: function () { load(true); } })]));
      if (!d.settings.enabled) live.appendChild(el("p", { class: "wa-status wa-err", text: "Fan voting is switched off, so fans can't see or use these polls." }));
      var g = el("div", { class: "wfa-grid" });
      (d.open || []).forEach(function (r) {
        var on = r.type === "month" ? d.settings.monthly : d.settings.season;
        g.appendChild(el("div", { class: "wfa-poll" }, [
          el("div", { class: "wfa-ph" }, [el("div", null, [el("strong", { text: r.title }), el("div", { class: "wa-muted", text: r.subtitle + (r.closesAt ? " · closes " + when(r.closesAt) : " · open until you set a closing date") })]),
            el("span", { class: "wfa-tot", text: (r.total || 0) + " votes" })]),
          !on ? el("p", { class: "wa-muted", text: "This poll is switched off in Settings." }) : null,
          r.basis === "season" && r.type === "month" ? el("p", { class: "wa-muted", text: "Few goals recorded this month, so the shortlist uses season form." }) : null,
          results(r),
          el("div", { class: "wfa-act" }, [el("button", { type: "button", class: "wa-btn", text: "Export CSV", onclick: function () { csv(r); } }), resetBtn(r.key, r.title + " " + r.subtitle)])]));
      });
      live.appendChild(g);
    }
    function drawSettings(s) {
      setCard.innerHTML = "";
      var en = el("input", { type: "checkbox", checked: s.enabled }), mo = el("input", { type: "checkbox", checked: s.monthly }), se = el("input", { type: "checkbox", checked: s.season }), po = el("input", { type: "checkbox", checked: s.potm });
      var title = el("input", { type: "text", maxlength: "40", value: s.title || "Fan MVP" }), intro = el("input", { type: "text", maxlength: "200", value: s.intro || "" });
      var res = el("select", null, [["after_vote", "After the fan votes (recommended)"], ["live", "Always (live)"], ["after_close", "Only when the poll closes"]].map(function (o) { var x = el("option", { value: o[0], text: o[1] }); if (o[0] === s.results) x.selected = true; return x; }));
      var hours = el("input", { type: "number", min: "6", max: "336", value: String(s.potm_hours || 168) });
      var size = el("input", { type: "number", min: "3", max: "12", value: String(s.shortlist_size || 8) });
      var ipl = el("input", { type: "number", min: "1", max: "50", value: String(s.ip_limit || 8) });
      var label = el("input", { type: "text", maxlength: "20", placeholder: String(new Date().getFullYear()), value: s.season_label || "" });
      var closes = el("input", { type: "datetime-local", value: toLocalInput(s.season_closes) });
      var chosen = (s.season_nominees || []).map(Number), all = [];
      var chips = el("div", { class: "wfa-chips" }), q = el("input", { type: "search", placeholder: "Add a player…", list: "wfa-pl" }), dl = el("datalist", { id: "wfa-pl" });
      function drawChips() {
        chips.innerHTML = "";
        if (!chosen.length) chips.appendChild(el("span", { class: "wa-muted", text: "Automatic: the season's top " + (size.value || 8) + " by goals and assists." }));
        chosen.forEach(function (id) { var p = all.filter(function (x) { return x.id === id; })[0];
          chips.appendChild(el("span", { class: "wfa-chip" }, [p ? p.name + " (" + p.team + ")" : "Player " + id, el("button", { type: "button", "aria-label": "Remove", text: "×", onclick: function () { chosen = chosen.filter(function (x) { return x !== id; }); drawChips(); } })])); });
      }
      q.addEventListener("change", function () {
        var p = all.filter(function (x) { return x.name + " (" + x.team + ")" === q.value; })[0];
        if (p && chosen.indexOf(p.id) < 0 && chosen.length < 12) { chosen.push(p.id); drawChips(); }
        q.value = "";
      });
      call("action=players").then(function (list) { all = list; dl.innerHTML = ""; list.forEach(function (p) { dl.appendChild(el("option", { value: p.name + " (" + p.team + ")", label: p.goals + " goals, " + p.assists + " assists" })); }); drawChips(); });
      drawChips();
      var status = el("span", { class: "wa-status", role: "status" });
      var save = el("button", { type: "button", class: "wa-btn wa-primary", text: "Save settings", onclick: function () {
        save.disabled = true; status.textContent = "Saving…"; status.className = "wa-status";
        call("action=settings", { enabled: en.checked, monthly: mo.checked, season: se.checked, potm: po.checked, title: title.value.trim(), intro: intro.value.trim(),
          results: res.value, potm_hours: +hours.value, shortlist_size: +size.value, ip_limit: +ipl.value, season_label: label.value.trim(),
          season_closes: closes.value ? closes.value.replace("T", " ") + ":00" : "", season_nominees: chosen })
          .then(function () { status.textContent = "Saved. Fans see the changes straight away."; status.className = "wa-status wa-ok"; load(true); })
          .catch(function (e) { status.textContent = e.message; status.className = "wa-status wa-err"; })
          .then(function () { save.disabled = false; });
      } });
      [setCard].forEach(function (c) {
        c.appendChild(el("h2", { text: "Settings" }));
        c.appendChild(el("div", { class: "wfa-sw" }, [sw(en, "Fan voting on"), sw(mo, "Player of the Month"), sw(se, "Season Fan MVP"), sw(po, "Player of the Match")]));
        c.appendChild(el("div", { class: "wa-grid" }, [field("Page title", title), field("Intro line", intro), field("Show results to fans", res),
          field("Player of the Match poll stays open (hours after kick-off)", hours, "168 = one week, until the next matchday."), field("Shortlist size", size, "Nominees for the monthly and automatic season polls (3–12)."),
          field("Votes per network (Wi-Fi/IP) per poll", ipl, "Lets a family vote while stopping one person from flooding a poll.")]));
        c.appendChild(el("h3", { class: "wfa-h3", text: "Season Fan MVP" }));
        c.appendChild(el("div", { class: "wa-grid" }, [field("Season name", label, "Starts a fresh poll when you change it, e.g. 2027."), field("Voting closes", closes, "Leave empty to keep the poll open. Winner is revealed when it closes.")]));
        c.appendChild(field("Nominees (optional)", el("div", null, [chips, q, dl]), "Leave empty for automatic, or add up to 12 players."));
        c.appendChild(el("div", { class: "wfa-save" }, [save, status]));
      });
    }
    function drawPolls(list) {
      polls.innerHTML = ""; polls.appendChild(el("h2", { text: "All polls" }));
      if (!list.length) { polls.appendChild(el("p", { class: "wa-muted", text: "No votes yet. Polls appear here after the first vote." })); return; }
      list.forEach(function (p) {
        var box = el("div", { class: "wfa-more", hidden: "" }), open = false;
        var btn = el("button", { type: "button", class: "wa-btn", text: "Results", onclick: function () {
          open = !open; btn.textContent = open ? "Hide" : "Results";
          if (!open) { box.setAttribute("hidden", ""); return; }
          box.removeAttribute("hidden"); box.innerHTML = ""; box.appendChild(el("p", { class: "wa-muted", text: "Loading…" }));
          call("action=round&key=" + encodeURIComponent(p.key)).then(function (r) { box.innerHTML = ""; box.appendChild(results(r));
            box.appendChild(el("div", { class: "wfa-act" }, [el("button", { type: "button", class: "wa-btn", text: "Export CSV", onclick: function () { csv(r); } }), resetBtn(p.key, p.label)])); })
            .catch(function (e) { box.innerHTML = ""; box.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });
        } });
        polls.appendChild(el("div", { class: "wfa-row" }, [el("div", { class: "wfa-who" }, [el("strong", { text: p.label }), el("span", { class: "wa-muted", text: p.votes + " votes" + (p.lastVote ? " · last vote " + when(p.lastVote) : "") })]), btn]));
        polls.appendChild(box);
      });
    }
    load();
  }

  var css = [
    ".wfa-save{display:flex;align-items:center;gap:12px;margin-top:16px;padding-top:14px;border-top:1px solid hsl(var(--border,214 32% 91%))}",
    ".wfa-set input[type=search],.wfa-set input[type=datetime-local],.wfa-set select{width:100%;padding:8px 10px;border:1px solid hsl(var(--input,214 32% 91%));border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:14px;color-scheme:light dark}",
    "html.dark .wfa-set select option{background:#111827}.wfa-set .wa-grid{align-items:start}",
    ".wfa-h{display:flex;justify-content:space-between;align-items:center;gap:10px}.wfa-h h2{margin:0}",
    ".wfa-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:16px;margin-top:12px}",
    ".wfa-poll{border:1px solid hsl(var(--border,214 32% 91%));border-top:4px solid #c9a227;border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:10px}",
    ".wfa-ph{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.wfa-tot{font-weight:800;color:#0a1f44;white-space:nowrap}html.dark .wfa-tot{color:#e9c84a}",
    ".wfa-res{list-style:none;margin:0;padding:0;display:grid;gap:6px}.wfa-res li{display:grid;grid-template-columns:26px minmax(120px,1.2fr) 1fr auto;align-items:center;gap:10px;font-size:14px}",
    ".wfa-pos{width:24px;height:24px;border-radius:50%;background:#eef1f6;color:#334155;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center}.wfa-res li.lead .wfa-pos{background:#c9a227;color:#0a1f44}",
    ".wfa-who{display:flex;flex-direction:column;min-width:0}.wfa-who strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".wfa-bar{height:8px;border-radius:999px;background:#eef1f6;overflow:hidden}.wfa-bar span{display:block;height:100%;background:#0a1f44;border-radius:999px}.wfa-res li.lead .wfa-bar span{background:#c9a227}",
    ".wfa-v{font-variant-numeric:tabular-nums;font-weight:700;white-space:nowrap}",
    ".wfa-act{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end}.wa-btn.wa-danger{color:#b91c1c;border-color:#fecaca}",
    ".wfa-sw{display:flex;flex-wrap:wrap;gap:10px 22px;margin:6px 0 14px}.wfa-h3{margin:18px 0 8px;font-size:16px}",
    ".wfa-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}.wfa-chip{display:inline-flex;align-items:center;gap:6px;padding:4px 6px 4px 10px;border-radius:999px;background:#0a1f44;color:#fff;font-size:13px}",
    ".wfa-chip button{border:0;background:rgba(255,255,255,.2);color:#fff;width:20px;height:20px;border-radius:50%;cursor:pointer}",
    ".wfa-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0;border-top:1px solid hsl(var(--border,214 32% 91%))}.wfa-more{padding:4px 0 14px}",
    "html.dark .wfa-pos,html.dark .wfa-bar{background:#1f2937;color:#cbd5e1}html.dark .wfa-bar span{background:#7aa2f7}",
    ".wa-page .wa-card{min-width:0}.wfa-row{flex-wrap:wrap}.wfa-row>.wfa-who{flex:1 1 180px;min-width:0}.wfa-who strong,.wfa-who span{overflow-wrap:break-word}",
    "@media(max-width:640px){.wfa-res li{grid-template-columns:24px minmax(0,1fr) auto}.wfa-res .wfa-bar{grid-column:2/4}.wfa-who strong{white-space:normal}}"
  ].join("\n");
  var Comp = null;
  window.__wcnlAdminFanVotePage = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlFanVotingPage() {
      var ref = React.useRef(null);
      React.useEffect(function () {
        if (window.__wcnlAdminBaseCss) window.__wcnlAdminBaseCss();
        if (!document.querySelector("style[data-wcnl=admin-fanvote]")) { var s = document.createElement("style"); s.setAttribute("data-wcnl", "admin-fanvote"); s.textContent = css; document.head.appendChild(s); }
        render(ref.current);
      }, []);
      return J.jsx("div", { ref: ref, className: "wa-page", style: { maxWidth: 1100 } });
    };
    return Comp;
  };
})();
