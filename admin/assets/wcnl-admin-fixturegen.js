/*!
 * WCNL admin: Fixture Generator (added 2026-12-15, Update 68). Page /fixture-generator (window.__wcnlAdminFixtureGenPage).
 * Plans say how fixtures are made (format, dates, kick-offs, venues, rest days, plain-language rules for AI help).
 * A plan is made now or on its release date, then waits for approval; approving publishes the fixtures.
 * API: api/fixture_generator.php. Prefix wfg-.
 */
(function () {
  var API = "/api/fixture_generator.php";
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function call(qs, body) {
    return fetch(API + "?" + qs, { method: body ? "POST" : "GET", headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) { var e = new Error(j.message || "Request failed (" + r.status + ")"); e.data = j.data; throw e; } return j; }); });
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "value") n.value = v; else if (k === "checked") n.checked = !!v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  var uid = 0; function id() { return "wfg" + (++uid); }
  function toast(t, kind) {
    var n = document.getElementById("wfg-toast"); if (!n) { n = el("div", { id: "wfg-toast", role: "status" }); document.body.appendChild(n); }
    n.textContent = t; n.className = "show " + (kind || ""); clearTimeout(n._t); n._t = setTimeout(function () { n.className = ""; }, 5000);
  }
  var DAYS = [[1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"], [0, "Sun"]];
  var STATUS = { waiting: ["Waiting for release date", "w"], generating: ["Being made", "w"], pending: ["Waiting for approval", "p"], published: ["Published", "ok"], rejected: ["Rejected", "x"], withdrawn: ["Withdrawn", "x"], failed: ["Could not be made", "x"] };
  function fday(d) { if (!d) return "TBC"; var x = new Date(d + "T12:00:00"); return isNaN(x) ? d : x.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" }); }
  function fts(ts) { if (!ts) return ""; return new Date(ts * 1000).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }); }
  function localInput(ts) { var d = ts ? new Date(ts * 1000) : new Date(Date.now() + 7 * 864e5); d.setSeconds(0, 0); var p = function (n) { return (n < 10 ? "0" : "") + n; }; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":" + p(d.getMinutes()); }
  function tz() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { return ""; } }
  function toggle(label, help, on, onchange) {
    var i = id(), cb = el("input", { type: "checkbox", id: i, checked: on, onchange: function () { onchange(cb.checked); } });
    return el("div", { class: "wfg-tg" }, [el("label", { class: "wfg-sw", for: i }, [cb, el("span", { class: "wfg-knob", "aria-hidden": "true" })]),
      el("label", { for: i, class: "wfg-tl" }, [el("strong", { text: label }), help ? el("small", { text: help }) : null])]);
  }
  function choice(name, opts, val, onchange) {
    return el("div", { class: "wfg-seg", role: "radiogroup" }, opts.map(function (o) {
      var i = id(), r = el("input", { type: "radio", name: name, id: i, value: o[0], checked: val === o[0], disabled: o[3] ? true : null, onchange: function () { if (r.checked) onchange(o[0]); } });
      return el("label", { for: i, class: "wfg-opt" + (o[3] ? " off" : "") }, [r, el("span", null, [el("strong", { text: o[1] }), o[2] ? el("small", { text: o[2] }) : null])]);
    }));
  }
  function field(label, input, hint) { return el("label", { class: "wfg-f" }, [el("span", { text: label }), input, hint ? el("small", { text: hint }) : null]); }
  function chip(v, text, on, onclick) { return el("button", { type: "button", class: "wfg-chip" + (on ? " on" : ""), "aria-pressed": on ? "true" : "false", text: text, onclick: onclick }); }

  function render(root) {
    var M = null, view = { mode: "list", plan: null, edit: null };
    root.innerHTML = "";
    root.appendChild(el("div", { class: "wfg-top" }, [el("div", null, [el("h1", { text: "Fixture Generator" }),
      el("p", { class: "wa-muted", text: "Tell the site how you want fixtures made. It makes them now or on the release date you choose, then waits for approval. Nothing goes on the website until it is approved." })])]));
    var how = el("details", { class: "wfg-how" }, [el("summary", { text: "How it works" }), el("ol", null, [
      el("li", null, [el("strong", { text: "Plan. " }), "Pick the competition, the format (league, groups or knockout), start date, match days, kick-off times, venues, rest days and dates with no matches."]),
      el("li", null, [el("strong", { text: "Rules. " }), "Use the built-in rules, or switch on AI help and write your wishes in plain words (for example “Riverside can't play on Sundays”, “derbies after the first month”). The AI suggests changes; the built-in rules still check every match."]),
      el("li", null, [el("strong", { text: "Release. " }), "Make the fixtures now, or set a release date. The site remembers it and makes them automatically on that date (Automations > Fixture release dates)."]),
      el("li", null, [el("strong", { text: "Approve. " }), "Admins get an email. Check dates, venues and kick-offs, change anything, then approve to publish. Published fixtures that have not been played can be withdrawn."])])]);
    root.appendChild(how);
    var body = el("div", { class: "wfg-body" }, [el("p", { class: "wa-muted", text: "Loading…" })]);
    root.appendChild(body);
    load();

    function load(thenOpen) {
      return call("action=meta").then(function (j) { M = j.data; if (thenOpen) return open(thenOpen); draw(); })
        .catch(function (e) { body.innerHTML = ""; body.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });
    }
    function comp(id) { for (var i = 0; i < M.competitions.length; i++) if (M.competitions[i].id === id) return M.competitions[i]; return null; }
    function draw() {
      body.innerHTML = "";
      if (view.mode === "edit") return drawEditor();
      if (view.mode === "plan" && view.plan) return drawPlan();
      drawList();
    }
    function open(pid) {
      return call("action=plan&id=" + pid).then(function (j) { view = { mode: "plan", plan: j.data, editRows: false }; draw(); window.scrollTo(0, 0); }).catch(function (e) { toast(e.message, "err"); });
    }

    // ------------------------------------------------------------------ list
    function drawList() {
      var bar = el("div", { class: "wfg-bar" }, [
        M.can_edit ? el("button", { type: "button", class: "wa-btn wa-primary", text: "New fixture plan", onclick: function () { startEdit(null); } }) : null,
        el("span", { class: "wfg-ai " + (M.ai.on ? "on" : ""), text: (M.ai.on ? "AI help is available" : "AI help is off") + " · " + M.ai.message })]);
      body.appendChild(bar);
      if (!M.competitions.length) { body.appendChild(el("p", { class: "wfg-empty", text: "Create a competition and add its teams first (Competitions page)." })); return; }
      if (!M.plans.length) { body.appendChild(el("div", { class: "wfg-empty" }, [el("strong", { text: "No fixture plans yet." }), el("p", { text: "Make your first plan: choose a competition, how fixtures should be made, and when they should be released." })])); return; }
      var groups = [["Needs your approval", ["pending"]], ["Scheduled to be made", ["waiting", "generating", "failed"]], ["Done", ["published", "rejected", "withdrawn"]]];
      groups.forEach(function (g) {
        var ps = M.plans.filter(function (p) { return g[1].indexOf(p.status) >= 0; }); if (!ps.length) return;
        body.appendChild(el("h2", { class: "wfg-h2", text: g[0] + " (" + ps.length + ")" }));
        body.appendChild(el("div", { class: "wfg-cards" }, ps.map(function (p) {
          var s = STATUS[p.status] || [p.status, ""];
          return el("button", { type: "button", class: "wfg-card", onclick: function () { open(p.id); } }, [
            el("span", { class: "wfg-st " + s[1], text: s[0] }),
            el("strong", { text: p.name }), el("span", { class: "wfg-sub", text: p.competition + " · " + (M.formats[p.format] || p.format) }),
            el("span", { class: "wfg-meta", text: p.status === "waiting" ? "Will be made " + fts(p.release_ts) : p.status === "failed" ? (p.error || "") : p.matches ? p.matches + " matches · " + fday(p.first) + " to " + fday(p.last) : "" }),
            p.mode === "ai" ? el("span", { class: "wfg-tag", text: "AI help" }) : null]);
        })));
      });
    }

    // ------------------------------------------------------------------ editor
    function startEdit(plan) {
      var d = JSON.parse(JSON.stringify(M.defaults));
      var e = { id: null, competition_id: M.competitions[0] ? M.competitions[0].id : 0, name: "", mode: "rules", rules_text: "", release: "now", release_local: localInput(null), settings: d };
      if (plan) {
        e = { id: plan.id, competition_id: plan.competition_id, name: plan.name, mode: plan.mode, rules_text: plan.rules_text || "", release: plan.release_ts ? "date" : "now",
          release_local: localInput(plan.release_ts), settings: Object.assign(d, plan.settings || {}) };
      }
      view = { mode: "edit", edit: e, back: plan }; draw(); window.scrollTo(0, 0);
    }
    function drawEditor() {
      var E = view.edit, S = E.settings, c = comp(E.competition_id);
      body.appendChild(el("div", { class: "wfg-bar" }, [el("button", { type: "button", class: "wa-btn", text: "← Back", onclick: function () { view.back ? open(view.back.id) : (view = { mode: "list" }, draw()); } }),
        el("h2", { class: "wfg-h2 m0", text: E.id ? "Change plan" : "New fixture plan" })]));
      var grid = el("div", { class: "wfg-grid" }); body.appendChild(grid);
      function redraw() { body.innerHTML = ""; drawEditor(); }

      // 1. competition + teams
      var cs = el("select", { class: "wfg-in", onchange: function () { E.competition_id = +cs.value; S.team_ids = []; redraw(); } }, M.competitions.map(function (x) { return el("option", { value: x.id, text: x.name + (x.status ? " (" + x.status + ")" : "") }); }));
      cs.value = E.competition_id;
      var teamBox = el("div", { class: "wfg-teams" });
      var chosen = S.team_ids && S.team_ids.length ? S.team_ids : (c ? c.teams.map(function (t) { return t.id; }) : []);
      (c ? c.teams : []).forEach(function (t) {
        var i = id(), cb = el("input", { type: "checkbox", id: i, checked: chosen.indexOf(t.id) >= 0, onchange: function () {
          var all = c.teams.map(function (x) { return x.id; }); var cur = S.team_ids && S.team_ids.length ? S.team_ids.slice() : all.slice();
          if (cb.checked) { if (cur.indexOf(t.id) < 0) cur.push(t.id); } else cur = cur.filter(function (x) { return x !== t.id; });
          S.team_ids = cur.length === all.length ? [] : cur; count.textContent = (S.team_ids.length || all.length) + " of " + all.length + " teams";
        } });
        teamBox.appendChild(el("label", { class: "wfg-team", for: i }, [cb, el("span", { text: t.name }), t.home_venue_id ? null : el("small", { text: "no home ground" })]));
      });
      var count = el("small", { class: "wa-muted", text: c ? ((S.team_ids.length || c.teams.length) + " of " + c.teams.length + " teams") : "" });
      grid.appendChild(el("section", { class: "wa-card" }, [el("h3", { text: "1. Competition and teams" }), field("Competition", cs),
        c && c.fixtures ? el("p", { class: "wfg-warn", text: "This competition already has " + c.fixtures + " fixture(s). New ones are added; the generator avoids clashing with them." }) : null,
        c && !c.teams.length ? el("p", { class: "wfg-warn", text: "This competition has no teams yet. Add them on the Competitions page." }) : null,
        el("div", { class: "wfg-row" }, [count, S.format === "knockout" ? el("button", { type: "button", class: "wa-btn sm", text: "Pick winners of the last round", onclick: function () {
          call("action=winners&competition_id=" + E.competition_id).then(function (j) {
            if (!j.data.teams.length) return toast("No finished knockout matches found yet.", "err");
            S.team_ids = j.data.teams; toast("Picked " + j.data.teams.length + " winner(s)." + (j.data.draws.length ? " " + j.data.draws.length + " match(es) ended level: tick the team that went through." : "")); redraw();
          }).catch(function (e) { toast(e.message, "err"); });
        } }) : null]), teamBox,
        field("Plan name (optional)", el("input", { class: "wfg-in", value: E.name, placeholder: (c ? c.name : "") + " fixtures", oninput: function (ev) { E.name = ev.target.value; } }))]));

      // 2. format
      var fmt = choice("wfg-fmt", Object.keys(M.formats).map(function (k) { return [k, M.formats[k], { league2: "Every team plays every other team at home and away.", league1: "Every team plays every other team once; home games are shared out evenly.", groups: "Teams are drawn into groups (seeded snake draw); each group plays a round robin.", knockout: "One knockout round. Teams that don't fit get a bye. Make the next round from the winners." }[k]]; }), S.format, function (v) { S.format = v; redraw(); });
      grid.appendChild(el("section", { class: "wa-card" }, [el("h3", { text: "2. Format" }), fmt,
        S.format === "groups" ? el("div", { class: "wfg-g2" }, [field("Number of groups", numIn(S.groups, 2, 8, function (v) { S.groups = v; })),
          field("Games against each team", (function () { var s = el("select", { class: "wfg-in", onchange: function () { S.group_legs = +s.value; } }, [el("option", { value: 1, text: "Once" }), el("option", { value: 2, text: "Home and away" })]); s.value = S.group_legs; return s; })())]) : null,
        field("Draw order", (function () { var s = el("select", { class: "wfg-in", onchange: function () { S.order = s.value; } }, [el("option", { value: "random", text: "Random draw" }), el("option", { value: "listed", text: "Keep the team order (seeded)" })]); s.value = S.order; return s; })(),
          "Seeded keeps the order above, so the first teams get byes in a knockout and are spread across groups.")]));

      // 3. dates
      var dayRow = el("div", { class: "wfg-chips" }, DAYS.map(function (d) { return chip(d[0], d[1], S.days.indexOf(d[0]) >= 0, function () { var i = S.days.indexOf(d[0]); if (i >= 0) { if (S.days.length > 1) S.days.splice(i, 1); } else S.days.push(d[0]); redraw(); }); }));
      var timeRow = el("div", { class: "wfg-chips" }, S.times.map(function (t) { return el("span", { class: "wfg-chip on" }, [t, S.times.length > 1 ? el("button", { type: "button", class: "wfg-x", "aria-label": "Remove " + t, text: "×", onclick: function () { S.times = S.times.filter(function (x) { return x !== t; }); redraw(); } }) : null]); }));
      var tIn = el("input", { type: "time", class: "wfg-in sm", value: "18:00" });
      var bIn = el("input", { type: "date", class: "wfg-in sm" });
      var blackRow = el("div", { class: "wfg-chips" }, S.blackout.length ? S.blackout.map(function (d) { return el("span", { class: "wfg-chip" }, [fday(d), el("button", { type: "button", class: "wfg-x", "aria-label": "Remove", text: "×", onclick: function () { S.blackout = S.blackout.filter(function (x) { return x !== d; }); redraw(); } })]); }) : [el("small", { class: "wa-muted", text: "None" })]);
      grid.appendChild(el("section", { class: "wa-card" }, [el("h3", { text: "3. Dates and kick-off times" }),
        el("div", { class: "wfg-g2" }, [field("First match day", el("input", { type: "date", class: "wfg-in", value: S.start_date, onchange: function (ev) { S.start_date = ev.target.value; } })),
          field("Finish by (optional)", el("input", { type: "date", class: "wfg-in", value: S.end_date, onchange: function (ev) { S.end_date = ev.target.value; } }), "You'll be warned if the fixtures run past it.")]),
        el("div", { class: "wfg-f" }, [el("span", { text: "Match days" }), dayRow]),
        el("div", { class: "wfg-f" }, [el("span", { text: "Kick-off times" }), timeRow, el("div", { class: "wfg-row" }, [tIn, el("button", { type: "button", class: "wa-btn sm", text: "Add time", onclick: function () { if (tIn.value && S.times.indexOf(tIn.value) < 0) { S.times.push(tIn.value); S.times.sort(); redraw(); } } })])]),
        el("div", { class: "wfg-g2" }, [field("Rounds per week", (function () { var s = el("select", { class: "wfg-in", onchange: function () { S.rounds_per_week = +s.value; } }, [el("option", { value: 1, text: "One round a week" }), el("option", { value: 2, text: "Two (weekend and midweek)" })]); s.value = S.rounds_per_week; return s; })()),
          field("Rest days between a team's matches", numIn(S.rest_days, 0, 14, function (v) { S.rest_days = v; })) ]),
        el("div", { class: "wfg-f" }, [el("span", { text: "No matches on (holidays, Eid, exams…)" }), blackRow, el("div", { class: "wfg-row" }, [bIn, el("button", { type: "button", class: "wa-btn sm", text: "Add date", onclick: function () { if (bIn.value && S.blackout.indexOf(bIn.value) < 0) { S.blackout.push(bIn.value); S.blackout.sort(); redraw(); } } })])])]));

      // 4. venues
      var vBox = el("div", { class: "wfg-teams" }, M.venues.map(function (v) {
        var i = id(), cb = el("input", { type: "checkbox", id: i, checked: S.venues.indexOf(+v.id) >= 0, onchange: function () { var x = +v.id; if (cb.checked) S.venues.push(x); else S.venues = S.venues.filter(function (y) { return y !== x; }); } });
        return el("label", { class: "wfg-team", for: i }, [cb, el("span", { text: v.name })]);
      }));
      grid.appendChild(el("section", { class: "wa-card" }, [el("h3", { text: "4. Venues" }),
        choice("wfg-ven", [["home", "Home team's ground", "Uses the home ground saved on each team."], ["pool", "Shared venues", "Matches are spread over the venues you tick below."], ["none", "Decide later", "No venue is set; add them before approving."]], S.venue_mode, function (v) { S.venue_mode = v; redraw(); }),
        S.venue_mode === "pool" ? (M.venues.length ? vBox : el("p", { class: "wfg-warn", text: "No venues saved yet. Add them on the Venues page." })) : null,
        S.venue_mode !== "none" ? field("Matches at the same venue and time", numIn(S.per_slot, 1, 10, function (v) { S.per_slot = v; }), "More than 1 only if a ground has several pitches.") : null,
        toggle("Avoid clashes with other competitions", "Checks every fixture already saved, so no team or venue is double-booked.", S.avoid_clash, function (v) { S.avoid_clash = v; }),
        toggle("Give each match a referee", "Shares out referees marked available, never two matches on the same day.", S.referees, function (v) { S.referees = v; })]));

      // 5. how
      var ta = el("textarea", { class: "wfg-in", rows: 5, placeholder: "For example:\n• Kakuma Stars can't play on Sundays.\n• Keep the derby between Lakeside and Hill Stars for the last weekend.\n• Teams from Kalobeyei prefer the 16:00 kick-off.", oninput: function () { E.rules_text = ta.value; } }); ta.value = E.rules_text;
      grid.appendChild(el("section", { class: "wa-card" }, [el("h3", { text: "5. How should the site make them?" }),
        choice("wfg-mode", [["rules", "Built-in rules only", "Fast and free. Uses the settings above exactly."], ["ai", "Built-in rules with AI help", M.ai.on ? "The AI reads your wishes below and suggests the round order, home/away swaps, dates to avoid and preferred kick-offs. Every suggestion is checked before use." : M.ai.message, !M.ai.on]], E.mode, function (v) { E.mode = v; redraw(); }),
        field("Your wishes in plain words" + (E.mode === "ai" ? "" : " (used with AI help; also shown to whoever approves)"), ta)]));

      // 6. release
      var dt = el("input", { type: "datetime-local", class: "wfg-in", value: E.release_local, onchange: function () { E.release_local = dt.value; } });
      grid.appendChild(el("section", { class: "wa-card" }, [el("h3", { text: "6. When should they be made?" }),
        choice("wfg-rel", [["now", "Now", "Make them straight away. They wait for approval."], ["date", "On a release date", "The site remembers the date, makes them automatically then, and emails admins to approve them."]], E.release, function (v) { E.release = v; redraw(); }),
        E.release === "date" ? field("Release date and time", dt, "Your time zone: " + tz() + ".") : null,
        el("p", { class: "wfg-note", text: "Nothing is published until an admin (or someone with Approvals) approves it." })]));

      var st = el("span", { class: "wa-status", role: "status" });
      var go = el("button", { type: "button", class: "wa-btn wa-primary", text: E.release === "date" ? "Save plan" : "Make fixtures", onclick: function () {
        if (E.release === "date" && !E.release_local) return toast("Choose the release date and time.", "err");
        go.disabled = true; st.textContent = E.release === "date" ? "Saving…" : "Making fixtures…"; st.className = "wa-status";
        call("action=save", { id: E.id, competition_id: E.competition_id, name: E.name, mode: E.mode, rules_text: E.rules_text, settings: S, release: E.release,
          release_at: E.release === "date" ? new Date(E.release_local).toISOString() : null })
          .then(function (j) { toast(j.message, j.data && j.data.status === "failed" ? "err" : ""); return load(j.data.id); })
          .catch(function (e) { go.disabled = false; st.textContent = e.message; st.className = "wa-status wa-err"; });
      } });
      body.appendChild(el("div", { class: "wfg-actions" }, [go, st]));
    }
    function numIn(v, min, max, set) { return el("input", { type: "number", class: "wfg-in", min: min, max: max, value: v, oninput: function (ev) { var n = parseInt(ev.target.value, 10); if (!isNaN(n)) set(Math.max(min, Math.min(max, n))); } }); }

    // ------------------------------------------------------------------ plan view
    function drawPlan() {
      var P = view.plan, R = P.report || {}, s = STATUS[P.status] || [P.status, ""], T = P.team_names || {}, V = P.venue_names || {};
      var tn = function (i) { return (T[i] && T[i].name) || ("Team " + i); };
      body.appendChild(el("div", { class: "wfg-bar" }, [el("button", { type: "button", class: "wa-btn", text: "← All plans", onclick: function () { view = { mode: "list" }; load(); } }),
        el("span", { class: "wfg-st " + s[1], text: s[0] })]));
      var compName = (comp(P.competition_id) || {}).name || "";
      body.appendChild(el("div", { class: "wfg-head" }, [el("h2", { text: P.name }), el("p", { class: "wa-muted", text: compName + " · " + (M.formats[P.settings.format] || "") + (P.mode === "ai" ? " · AI help" : " · Built-in rules") })]));

      if (P.status === "waiting") body.appendChild(el("div", { class: "wfg-banner" }, [el("strong", { text: "Will be made on " + fts(P.release_ts) }),
        el("p", { text: "The site remembers this date. On it, the fixtures are made and wait here for approval, and admins get an email." })]));
      if (P.status === "failed") body.appendChild(el("p", { class: "wfg-warn", text: P.error || "Could not be made." }));
      if (P.status === "rejected" && R.rejected_note) body.appendChild(el("p", { class: "wfg-warn", text: "Rejected: " + R.rejected_note }));
      if (P.rules_text) body.appendChild(el("div", { class: "wfg-rules" }, [el("strong", { text: "Wishes written for this plan" }), el("p", { text: P.rules_text })]));

      if (P.draft && P.draft.length) {
        var stats = el("div", { class: "wfg-stats" }, [
          stat(R.matches || P.draft.length, "matches"), stat(R.rounds || "", "rounds"), stat(fday(R.first), "first match"), stat(fday(R.last), "last match")]);
        body.appendChild(stats);
        if (R.ai) body.appendChild(el("div", { class: "wfg-aibox " + (R.ai.used ? "on" : "") }, [el("strong", { text: R.ai.used ? "AI help (" + R.ai.by + ")" : "AI help" }),
          R.ai.notes ? el("p", { text: R.ai.notes }) : null, R.ai.message ? el("p", { text: R.ai.message }) : null,
          R.ai.applied && R.ai.applied.length ? el("ul", null, R.ai.applied.map(function (a) { return el("li", { text: a }); })) : null]));
        (R.warnings || []).forEach(function (w) { body.appendChild(el("p", { class: "wfg-warn", text: w })); });
        if (R.groups && Object.keys(R.groups).length) body.appendChild(el("div", { class: "wfg-groups" }, Object.keys(R.groups).map(function (g) { return el("div", null, [el("strong", { text: g }), el("span", { text: R.groups[g].map(tn).join(", ") })]); })));
        if (R.byes && R.byes.length) body.appendChild(el("p", { class: "wfg-note", text: "Byes to the next round: " + R.byes.map(tn).join(", ") }));
        if (R.balance) {
          var bal = Object.keys(R.balance).map(function (k) { var b = R.balance[k]; return tn(+k) + " " + b.home + "H/" + b.away + "A"; });
          body.appendChild(el("details", { class: "wfg-how" }, [el("summary", { text: "Home and away balance" }), el("p", { class: "wfg-small", text: bal.join(" · ") })]));
        }
      }

      // actions
      var st = el("span", { class: "wa-status", role: "status" });
      var acts = el("div", { class: "wfg-actions top" });
      function act(label, fn, cls) { return el("button", { type: "button", class: "wa-btn " + (cls || ""), text: label, onclick: fn }); }
      function run(action, body2, msg) {
        st.textContent = msg || "Working…"; st.className = "wa-status";
        return call("action=" + action, body2).then(function (j) { toast(j.message); if (action === "delete") { view = { mode: "list" }; return load(); } view.plan = Object.assign(j.data, { team_names: T, venue_names: V, checks: j.data.checks || {} }); return load(P.id); })
          .catch(function (e) { st.textContent = e.message; st.className = "wa-status wa-err"; });
      }
      if (P.status === "pending") {
        if (M.can_approve) acts.appendChild(act("Approve and publish", function () { run("approve", { id: P.id }, "Publishing…"); }, "wa-primary"));
        if (M.can_edit) { acts.appendChild(act(view.editRows ? "Stop editing" : "Edit matches", function () { view.editRows = !view.editRows; draw(); }));
          acts.appendChild(act("Make again", function () { run("generate", { id: P.id }, "Making fixtures…"); })); }
        if (M.can_approve) acts.appendChild(rejectBox());
      }
      if ((P.status === "waiting" || P.status === "failed") && M.can_edit) acts.appendChild(act("Make them now", function () { run("generate", { id: P.id }, "Making fixtures…"); }, "wa-primary"));
      if (P.status !== "published" && P.status !== "generating" && M.can_edit) acts.appendChild(act("Change settings", function () { startEdit(P); }));
      if (P.status === "published" && M.can_approve) acts.appendChild(act("Withdraw unplayed fixtures", function () { if (confirmBox("Remove the " + P.published_count + " published fixtures that have no result yet?")) run("withdraw", { id: P.id }); }, "wa-danger"));
      if (P.status !== "published" && M.can_edit) acts.appendChild(act("Delete plan", function () { if (confirmBox("Delete this plan?")) run("delete", { id: P.id }); }, "wa-danger"));
      acts.appendChild(st);
      body.appendChild(acts);
      function rejectBox() {
        var w = el("span", { class: "wfg-rej" }); var inp = el("input", { class: "wfg-in sm", placeholder: "Reason (optional)" });
        w.appendChild(act("Reject", function () { if (!w.classList.contains("open")) { w.classList.add("open"); w.insertBefore(inp, w.firstChild); inp.focus(); return; } run("reject", { id: P.id, note: inp.value }); }));
        return w;
      }

      if (!P.draft || !P.draft.length) return;
      var rows = P.draft.map(function (f) { return Object.assign({}, f); });
      var checks = P.checks || {};
      var edit = view.editRows && P.status === "pending";
      var tbl = el("div", { class: "wfg-table" + (edit ? " edit" : "") });
      tbl.appendChild(el("div", { class: "wfg-tr th" }, ["Round", "Date", "Time", "Home", "", "Away", "Venue"].map(function (h) { return el("span", { text: h }); })));
      var lastRound = null;
      rows.forEach(function (f, i) {
        var label = (f.group ? f.group + " · " : "") + "R" + f.round;
        var warn = checks[i] || checks[String(i)];
        var cells;
        if (edit) {
          var vs = el("select", { class: "wfg-in sm", onchange: function () { f.venue_id = vs.value ? +vs.value : null; } }, [el("option", { value: "", text: "No venue" })].concat(Object.keys(V).map(function (k) { return el("option", { value: k, text: V[k] }); })));
          vs.value = f.venue_id || "";
          cells = [el("span", { class: "wfg-rd", text: label }),
            el("input", { type: "date", class: "wfg-in sm", value: f.date, onchange: function (ev) { f.date = ev.target.value; } }),
            el("input", { type: "time", class: "wfg-in sm", value: f.time, onchange: function (ev) { f.time = ev.target.value; } }),
            el("span", { class: "wfg-tm h", text: tn(f.home_team_id) }),
            el("button", { type: "button", class: "wfg-swap", title: "Swap home and away", "aria-label": "Swap home and away", text: "⇄", onclick: function () { var x = f.home_team_id; f.home_team_id = f.away_team_id; f.away_team_id = x; draw2(); } }),
            el("span", { class: "wfg-tm a", text: tn(f.away_team_id) }), vs];
        } else {
          cells = [el("span", { class: "wfg-rd", text: label }), el("span", { class: "wfg-dt", text: fday(f.date) }), el("span", { class: "wfg-time", text: f.time }),
            el("span", { class: "wfg-tm h", text: tn(f.home_team_id) }), el("span", { class: "wfg-v", text: "v" }), el("span", { class: "wfg-tm a", text: tn(f.away_team_id) }),
            el("span", { class: "wfg-ven", text: f.venue_id ? (V[f.venue_id] || "") : "No venue" })];
        }
        var tr = el("div", { class: "wfg-tr" + (warn ? " bad" : "") + (lastRound !== label ? " first" : "") }, cells);
        lastRound = label;
        tbl.appendChild(tr);
        if (warn) tbl.appendChild(el("div", { class: "wfg-rowwarn", text: warn.join(" · ") }));
      });
      body.appendChild(tbl);
      function draw2() { view.plan.draft = rows; draw(); }
      if (edit) body.appendChild(el("div", { class: "wfg-actions" }, [el("button", { type: "button", class: "wa-btn wa-primary", text: "Save changes", onclick: function () {
        run("draft", { id: P.id, fixtures: rows }, "Saving…").then(function () { view.editRows = false; });
      } })]));
    }
    function stat(v, l) { return el("div", null, [el("b", { text: String(v) }), el("span", { text: l })]); }
  }
  function confirmBox(q) { return window.confirm(q); }

  var css = [
    ".wfg-top h1{font-size:26px;font-weight:800;margin:0 0 4px}.wfg-top p{margin:0;max-width:820px}",
    ".wfg-how{border:1px solid hsl(var(--border,214 32% 91%));border-left:4px solid #c9a227;border-radius:10px;padding:10px 14px;background:hsl(var(--card,0 0% 100%))}.wfg-how summary{cursor:pointer;font-weight:700}.wfg-how ol{margin:8px 0 0 18px;display:grid;gap:6px;font-size:14px}",
    ".wfg-body{display:grid;gap:14px;padding-bottom:40px;min-width:0}.wfg-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.wfg-h2{font-size:17px;font-weight:700;margin:6px 0 0}.wfg-h2.m0{margin:0}",
    ".wfg-ai{font-size:13px;color:hsl(var(--muted-foreground,215 16% 47%))}.wfg-ai.on{color:#15803d}html.dark .wfg-ai.on{color:#4ade80}",
    ".wfg-empty{border:1px dashed hsl(var(--border,214 32% 91%));border-radius:12px;padding:20px;text-align:center}.wfg-empty p{margin:6px 0 0;font-size:14px;color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".wfg-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:12px}.wfg-card{all:unset;box-sizing:border-box;display:grid;gap:4px;cursor:pointer;border:1px solid hsl(var(--border,214 32% 91%));border-top:3px solid #0a1f44;border-radius:12px;padding:14px;background:hsl(var(--card,0 0% 100%));min-width:0}",
    ".wfg-card:hover,.wfg-card:focus-visible{border-color:#c9a227;box-shadow:0 4px 14px rgba(10,31,68,.12)}html.dark .wfg-card{border-top-color:#c9a227}.wfg-card strong{font-size:15px;overflow-wrap:anywhere}.wfg-sub,.wfg-meta{font-size:13px;color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".wfg-st{justify-self:start;font-size:12px;font-weight:700;border-radius:99px;padding:2px 10px;background:#e2e8f0;color:#334155}.wfg-st.w{background:#dbeafe;color:#1e3a8a}.wfg-st.p{background:#fef3c7;color:#92400e}.wfg-st.ok{background:#dcfce7;color:#166534}.wfg-st.x{background:#fee2e2;color:#991b1b}",
    ".wfg-tag{justify-self:start;font-size:11px;font-weight:700;color:#0a1f44;background:rgba(201,162,39,.25);border-radius:6px;padding:1px 6px}html.dark .wfg-tag{color:#e8c95a}",
    ".wfg-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:14px;align-items:start}.wfg-grid>*{min-width:0}",
    ".wfg-grid .wa-card{border:1px solid hsl(var(--border,214 32% 91%));border-top:3px solid #c9a227;border-radius:12px;padding:16px;background:hsl(var(--card,0 0% 100%));display:grid;gap:10px;grid-template-columns:minmax(0,1fr)}",
    ".wfg-grid h3{font-size:15px;font-weight:700;margin:0;color:#0a1f44}html.dark .wfg-grid h3{color:#e8c95a}",
    ".wfg-f{display:grid;gap:5px;font-size:13px;font-weight:600;min-width:0}.wfg-f small{font-weight:400;color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".wfg-in{width:100%;min-width:0;box-sizing:border-box;border:1px solid hsl(var(--border,214 32% 91%));border-radius:8px;padding:8px 10px;font:inherit;font-weight:400;font-size:14px;background:hsl(var(--background,0 0% 100%));color:inherit}.wfg-in.sm{padding:5px 8px;font-size:13px;width:auto}textarea.wfg-in{resize:vertical}",
    ".wfg-g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:10px}.wfg-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}",
    ".wfg-seg{display:grid;gap:8px}.wfg-opt{display:flex;gap:10px;align-items:flex-start;border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px;padding:9px 12px;cursor:pointer}.wfg-opt.off{opacity:.55;cursor:not-allowed}",
    ".wfg-opt:has(input:checked){border-color:#c9a227;background:rgba(201,162,39,.08)}.wfg-opt input{margin-top:3px;accent-color:#0a1f44}.wfg-opt span{display:grid;gap:2px}.wfg-opt strong{font-size:14px}.wfg-opt small,.wfg-tl small{color:hsl(var(--muted-foreground,215 16% 47%));font-size:12.5px;line-height:1.4}",
    ".wfg-teams{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,170px),1fr));gap:6px;max-height:calc(var(--wvh,1vh)*40);overflow:auto;padding:2px}.wfg-team{display:flex;gap:8px;align-items:center;font-size:14px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:8px;padding:6px 8px;cursor:pointer;min-width:0}",
    ".wfg-team span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wfg-team small{margin-left:auto;font-size:11px;color:#b45309;white-space:nowrap}.wfg-team input{accent-color:#0a1f44}",
    ".wfg-chips{display:flex;flex-wrap:wrap;gap:6px}.wfg-chip{display:inline-flex;align-items:center;gap:4px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:99px;padding:4px 12px;font-size:13px;font-weight:600;background:transparent;color:inherit;cursor:pointer}",
    ".wfg-chip.on{background:#0a1f44;color:#fff;border-color:#0a1f44}html.dark .wfg-chip.on{background:#c9a227;color:#0a1f44;border-color:#c9a227}.wfg-x{all:unset;cursor:pointer;font-size:15px;line-height:1;padding:0 2px;opacity:.8}",
    ".wfg-tg{display:flex;gap:12px;align-items:flex-start;padding:6px 0}.wfg-tl{display:grid;gap:2px;cursor:pointer;min-width:0}.wfg-tl strong{font-size:14px}",
    ".wfg-sw{position:relative;flex:none;width:42px;height:24px;margin-top:1px;cursor:pointer}.wfg-sw input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}.wfg-knob{position:absolute;inset:0;border-radius:24px;background:#cbd5e1;transition:.2s}",
    ".wfg-knob::after{content:'';position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:.2s;box-shadow:0 1px 3px rgba(0,0,0,.3)}.wfg-sw input:checked+.wfg-knob{background:#0a1f44}.wfg-sw input:checked+.wfg-knob::after{transform:translateX(18px);background:#c9a227}",
    ".wfg-sw input:focus-visible+.wfg-knob{outline:2px solid #c9a227;outline-offset:2px}html.dark .wfg-sw input:checked+.wfg-knob{background:#c9a227}html.dark .wfg-sw input:checked+.wfg-knob::after{background:#0a1f44}",
    ".wfg-note,.wfg-warn,.wfg-banner,.wfg-rules,.wfg-aibox{font-size:13.5px;margin:0;padding:10px 12px;border-radius:8px;background:rgba(201,162,39,.1);border-left:4px solid #c9a227}.wfg-warn{background:rgba(220,38,38,.08);border-left-color:#dc2626}",
    ".wfg-banner{background:rgba(37,99,235,.08);border-left-color:#2563eb}.wfg-banner p,.wfg-rules p,.wfg-aibox p{margin:4px 0 0}.wfg-rules p{white-space:pre-wrap}.wfg-aibox ul{margin:6px 0 0 18px}.wfg-aibox.on{background:rgba(22,163,74,.08);border-left-color:#16a34a}",
    ".wfg-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;position:sticky;bottom:0;padding:10px 0;background:hsl(var(--background,0 0% 100%));z-index:2;border-top:1px solid hsl(var(--border,214 32% 91%))}.wfg-actions.top{position:static;border:0;padding:0;background:none}",
    ".wfg-rej{display:inline-flex;gap:6px;align-items:center}.wa-danger{color:#dc2626!important;border-color:rgba(220,38,38,.4)!important}",
    ".wfg-head h2{font-size:22px;font-weight:800;margin:0}.wfg-head p{margin:2px 0 0}",
    ".wfg-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr));gap:8px}.wfg-stats div{border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px;padding:8px 12px;display:grid}.wfg-stats b{font-size:18px}.wfg-stats span{font-size:12px;color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".wfg-groups{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:8px}.wfg-groups div{border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px;padding:8px 12px;display:grid;gap:2px;font-size:13px}.wfg-small{font-size:13px;margin:8px 0 0}",
    ".wfg-table{display:grid;border:1px solid hsl(var(--border,214 32% 91%));border-radius:12px;overflow:hidden;background:hsl(var(--card,0 0% 100%))}",
    ".wfg-tr{display:grid;grid-template-columns:90px 150px 60px minmax(0,1fr) 30px minmax(0,1fr) minmax(0,170px);gap:8px;align-items:center;padding:7px 12px;border-top:1px solid hsl(var(--border,214 32% 91%));font-size:14px}",
    ".wfg-table.edit .wfg-tr{grid-template-columns:90px 150px 100px minmax(0,1fr) 34px minmax(0,1fr) minmax(0,190px)}",
    ".wfg-tr.th{background:#0a1f44;color:#fff;font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:.03em;border-top:0}.wfg-tr.first:not(.th){border-top:2px solid rgba(201,162,39,.6)}",
    ".wfg-tr.bad{background:rgba(220,38,38,.06)}.wfg-rowwarn{font-size:12px;color:#b91c1c;padding:0 12px 6px}html.dark .wfg-rowwarn{color:#fca5a5}",
    ".wfg-rd{font-size:12px;font-weight:700;color:#0a1f44}html.dark .wfg-rd{color:#e8c95a}.wfg-tm{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wfg-tm.h{text-align:right}.wfg-v{text-align:center;color:hsl(var(--muted-foreground,215 16% 47%));font-size:12px}",
    ".wfg-ven{font-size:13px;color:hsl(var(--muted-foreground,215 16% 47%));overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wfg-time{font-variant-numeric:tabular-nums}",
    ".wfg-swap{border:1px solid hsl(var(--border,214 32% 91%));border-radius:8px;background:transparent;color:inherit;cursor:pointer;height:30px}",
    "@media (max-width:760px){.wfg-tr.th{display:none}.wfg-tr,.wfg-table.edit .wfg-tr{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);row-gap:4px}",
    ".wfg-rd{grid-column:1/-1;order:-2}.wfg-dt,.wfg-ven{grid-column:1/-1;order:-1;font-size:12.5px}.wfg-time{grid-column:1/-1;order:-1;font-size:12.5px}.wfg-tm.h{text-align:right}",
    ".wfg-table.edit .wfg-tr>input,.wfg-table.edit .wfg-tr>select{grid-column:1/-1;width:100%}}",
    "#wfg-toast{position:fixed;top:16px;left:50%;transform:translate(-50%,-150%);transition:transform .25s;z-index:2147483600;background:#0a1f44;color:#fff;border-left:5px solid #c9a227;border-radius:8px;padding:10px 16px;font-size:14px;max-width:min(560px,calc(100vw - 24px))}#wfg-toast.show{transform:translate(-50%,0)}#wfg-toast.err{border-left-color:#dc2626}"
  ].join("");
  function addCss() { if (!document.querySelector("style[data-wcnl=admin-fixturegen]")) { var s = document.createElement("style"); s.setAttribute("data-wcnl", "admin-fixturegen"); s.textContent = css; document.head.appendChild(s); } }

  var Comp = null;
  window.__wcnlAdminFixtureGenPage = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlFixtureGenPage() {
      var ref = React.useRef(null);
      React.useEffect(function () { if (window.__wcnlAdminBaseCss) window.__wcnlAdminBaseCss(); addCss(); render(ref.current); }, []);
      return J.jsx("div", { ref: ref, className: "wa-page", style: { maxWidth: 1240 } });
    };
    return Comp;
  };
})();
