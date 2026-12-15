/*!
 * WCNL admin calendar (added 2026-12-15, Update 60).
 *  - Dashboard card (replaces the old "Fixtures Calendar"): window.__wcnlAdminCalWidget(React, J)
 *  - Full page /calendar (nav "Calendar"):                  window.__wcnlAdminCalendarPage(React, J)
 * Click a date to see everything on it: matches (with times, scores, venues) and planned events
 * (meetings, training, deadlines, league events, officials, pitch/venue, media, other), plus automatic dates
 * (registration opens/deadline, transfer window). Add, edit, repeat and delete events. API: api/calendar.php.
 */
(function () {
  var W = (window.WCNL = window.WCNL || {});
  var API = "/api/calendar.php";
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function call(qs, body) {
    return fetch(API + "?" + qs, { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) throw new Error(j.message || "Request failed (" + r.status + ")"); return j; }); });
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function toast(t, kind) {
    var n = document.getElementById("wcal-toast") || document.body.appendChild(el("div", { id: "wcal-toast", role: "status" }));
    n.textContent = t; n.className = "show" + (kind ? " " + kind : ""); clearTimeout(n._t); n._t = setTimeout(function () { n.className = ""; }, 2600);
  }
  function go(path) { if (window.__wcnlAdm && window.__wcnlAdm.go) window.__wcnlAdm.go(path); else location.href = path; }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function parse(s) { var p = String(s).split("-"); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
  function todayStr() { return ymd(new Date()); }
  function fmtTime(t) { if (!t) return ""; var p = t.split(":"), d = new Date(2000, 0, 1, +p[0], +p[1]); return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }); }
  function longDate(s) { return parse(s).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" }); }

  var CAT = {
    match: ["Matches", "#c9a227"], meeting: ["Meeting", "#2563eb"], training: ["Training", "#16a34a"], deadline: ["Deadline", "#dc2626"],
    event: ["League event", "#7c3aed"], officials: ["Referees & officials", "#0891b2"], venue: ["Pitch & venue", "#ea580c"],
    media: ["Media & sponsors", "#db2777"], other: ["Other", "#64748b"]
  };
  var ICON = {
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    repeat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 013-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 01-3 3H3"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    ball: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 4.5h-5L8 10z"/><path d="M12 3v4M21 10.5l-5-.5M17.5 19l-3-4.5M6.5 19l3-4.5M3 10.5l5-.5"/></svg>'
  };
  function icon(n, cls) { return el("span", { class: "wcal-i" + (cls ? " " + cls : ""), "aria-hidden": "true", html: ICON[n] }); }

  // ------------------------------------------------------------------ data
  var cache = {}, teamsP = null, meta = { can_plan: false, me: 0, is_admin: false };
  function month(m, force) {
    if (!force && cache[m]) return Promise.resolve(cache[m]);
    return call("action=month&month=" + m).then(function (j) { cache[m] = j.days || {}; meta = { can_plan: !!j.can_plan, me: j.me, is_admin: !!j.is_admin }; return cache[m]; });
  }
  function teams() {
    if (!teamsP) teamsP = fetch("/api/team_logos.php", { headers: { Authorization: "Bearer " + token() } }).then(function (r) { return r.json(); })
      .then(function (j) { return (j.data || []).filter(function (t) { return t.id; }).sort(function (a, b) { return a.name < b.name ? -1 : 1; }); }).catch(function () { return []; });
    return teamsP;
  }
  var HIDE_KEY = "wcnl:calHidden", hidden = {};
  try { hidden = JSON.parse(localStorage.getItem(HIDE_KEY) || "{}") || {}; } catch (e) {}
  function catOf(it) { return it.kind === "match" ? "match" : (CAT[it.category] ? it.category : "other"); }
  function visible(list) { return (list || []).filter(function (it) { return !hidden[catOf(it)]; }); }

  // ------------------------------------------------------------------ calendar view
  function Cal(root, opts) {
    this.root = root; this.full = !!opts.full; this.embed = opts.embed || "";
    var t = new Date(); this.cur = new Date(t.getFullYear(), t.getMonth(), 1); this.sel = todayStr();
    var q = /[?&]date=(\d{4}-\d{2}-\d{2})/.exec(location.search); if (q && this.full) { this.sel = q[1]; var d = parse(q[1]); this.cur = new Date(d.getFullYear(), d.getMonth(), 1); }
    this.showAll = false; this.draw(); this.load();
  }
  Cal.prototype.key = function () { return this.cur.getFullYear() + "-" + pad(this.cur.getMonth() + 1); };
  Cal.prototype.load = function (force) {
    var self = this, k = this.key(); this.loading = true; this.err = null;
    month(k, force).then(function () { self.loading = false; self.draw(); })
      .catch(function (e) { self.loading = false; self.err = e.message; self.draw(); });
    if (!this.full) this.loadUpcoming();
  };
  Cal.prototype.loadUpcoming = function () {
    var self = this;
    call("action=upcoming&days=14").then(function (j) { self.upcoming = j.days || {}; self.draw(); }).catch(function () {});
  };
  Cal.prototype.move = function (n) { this.cur = new Date(this.cur.getFullYear(), this.cur.getMonth() + n, 1); this.showAll = false; this.load(); };
  Cal.prototype.select = function (s, focus) {
    var d = parse(s); this.sel = s; this.showAll = false;
    if (d.getMonth() !== this.cur.getMonth() || d.getFullYear() !== this.cur.getFullYear()) { this.cur = new Date(d.getFullYear(), d.getMonth(), 1); this.load(); }
    else this.draw();
    if (focus) { var b = this.root.querySelector('.wcal-day[data-date="' + s + '"]'); if (b) b.focus(); }
    if (!this.full && window.innerWidth < 900) { var p = this.root.querySelector(".wcal-panel"); if (p && p.scrollIntoView) p.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
  };
  Cal.prototype.draw = function () {
    var self = this, r = this.root, ae = document.activeElement, refocus = ae && ae.classList && ae.classList.contains("wcal-day") ? ae.getAttribute("data-date") : null;
    r.innerHTML = ""; r.className = "wcal" + (this.full ? " full" : " mini");
    var days = cache[this.key()] || {};

    var head = el("div", { class: "wcal-head" }, [
      el("h3", { class: "wcal-title" }, [icon("cal"), this.embed ? "Fixtures calendar" : this.full ? "League calendar" : "Calendar"]),
      el("div", { class: "wcal-nav" }, [
        el("button", { type: "button", class: "wcal-ib", "aria-label": "Previous month", title: "Previous month", html: ICON.left, onclick: function () { self.move(-1); } }),
        el("span", { class: "wcal-month", "aria-live": "polite", text: this.cur.toLocaleDateString(undefined, { month: "long", year: "numeric" }) }),
        el("button", { type: "button", class: "wcal-ib", "aria-label": "Next month", title: "Next month", html: ICON.right, onclick: function () { self.move(1); } }),
        el("button", { type: "button", class: "wcal-btn sm", text: "Today", onclick: function () { self.select(todayStr()); } })]),
      meta.can_plan ? el("button", { type: "button", class: "wcal-btn primary", onclick: function () { self.edit(null); } }, [icon("plus"), "Add event"]) : null,
      !this.full ? el("button", { type: "button", class: "wcal-btn sm ghost", text: "Open full calendar", onclick: function () { go("/calendar?date=" + self.sel); } }) : null
    ]);
    r.appendChild(head);

    // legend + filters
    var used = {}; Object.keys(days).forEach(function (d) { days[d].forEach(function (it) { used[catOf(it)] = 1; }); });
    var chips = Object.keys(CAT).filter(function (c) { return this.full || used[c] || c === "match"; }, this).map(function (c) {
      var on = !hidden[c];
      return el("button", { type: "button", class: "wcal-chip" + (on ? "" : " off"), "aria-pressed": String(on), title: on ? "Hide " + CAT[c][0] : "Show " + CAT[c][0],
        onclick: function () { if (hidden[c]) delete hidden[c]; else hidden[c] = 1; try { localStorage.setItem(HIDE_KEY, JSON.stringify(hidden)); } catch (e) {} self.draw(); } },
        [el("i", { style: "background:" + CAT[c][1] }), CAT[c][0]]);
    });
    r.appendChild(el("div", { class: "wcal-chips", role: "group", "aria-label": "Show or hide" }, chips));

    var body = el("div", { class: "wcal-body" });
    r.appendChild(body);
    // grid
    var grid = el("div", { class: "wcal-grid", role: "grid", "aria-label": "Calendar " + this.cur.toLocaleDateString(undefined, { month: "long", year: "numeric" }) });
    var wk = []; for (var i = 0; i < 7; i++) wk.push(new Date(2023, 0, 1 + i).toLocaleDateString(undefined, { weekday: this.full && window.innerWidth > 700 ? "short" : "narrow" }));
    var hrow = el("div", { class: "wcal-row wcal-wd", role: "row" }, wk.map(function (w) { return el("div", { role: "columnheader", text: w }); }));
    grid.appendChild(hrow);
    var first = new Date(this.cur.getFullYear(), this.cur.getMonth(), 1), start = new Date(first); start.setDate(1 - first.getDay());
    var today = todayStr();
    for (var w = 0; w < 6; w++) {
      var row = el("div", { class: "wcal-row", role: "row" });
      for (var k = 0; k < 7; k++) {
        var d = new Date(start); d.setDate(start.getDate() + w * 7 + k);
        var s = ymd(d), inM = d.getMonth() === this.cur.getMonth(), list = inM ? visible(days[s]) : [];
        var m = list.filter(function (x) { return x.kind === "match"; }), ev = list.filter(function (x) { return x.kind !== "match"; });
        var lbl = d.getDate() + " " + d.toLocaleDateString(undefined, { month: "long" }) + (m.length ? ", " + m.length + " match" + (m.length > 1 ? "es" : "") : "") + (ev.length ? ", " + ev.length + " event" + (ev.length > 1 ? "s" : "") : "") + (s === today ? ", today" : "");
        var cell = el("button", { type: "button", role: "gridcell", class: "wcal-day" + (inM ? "" : " out") + (s === today ? " today" : "") + (s === this.sel ? " sel" : "") + (list.length ? " has" : ""),
          "data-date": s, "aria-label": lbl, "aria-selected": String(s === this.sel), tabindex: s === this.sel ? "0" : "-1", disabled: inM ? null : "disabled" });
        cell.appendChild(el("span", { class: "n", text: String(d.getDate()) }));
        if (inM && list.length) cell.appendChild(this.full ? this.cellFull(m, ev) : this.cellMini(m, ev));
        (function (s) {
          cell.addEventListener("click", function () { self.select(s); });
          cell.addEventListener("dblclick", function () { if (meta.can_plan) self.edit(null, s); });
        })(s);
        row.appendChild(cell);
      }
      grid.appendChild(row);
    }
    grid.addEventListener("keydown", function (e) {
      var map = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }, n = map[e.key];
      if (e.key === "Home" || e.key === "End") { var dd = parse(self.sel); n = e.key === "Home" ? -dd.getDay() : 6 - dd.getDay(); }
      if (e.key === "PageUp" || e.key === "PageDown") { e.preventDefault(); var p = parse(self.sel); p.setMonth(p.getMonth() + (e.key === "PageUp" ? -1 : 1)); self.select(ymd(p), true); return; }
      if (n == null) return; e.preventDefault(); var x = parse(self.sel); x.setDate(x.getDate() + n); self.select(ymd(x), true);
    });
    body.appendChild(el("div", { class: "wcal-gridwrap" + (this.loading ? " loading" : "") }, [grid, this.err ? el("p", { class: "wcal-err", text: this.err }) : null]));
    body.appendChild(this.panel(visible(days[this.sel])));
    if (!this.full) body.appendChild(this.coming());
    if (refocus) { var b = r.querySelector('.wcal-day[data-date="' + refocus + '"]') || r.querySelector('.wcal-day[data-date="' + this.sel + '"]'); if (b) b.focus(); }
  };
  Cal.prototype.cellMini = function (m, ev) {
    var dots = el("span", { class: "dots" });
    if (m.length) dots.appendChild(el("span", { class: "dot", style: "background:" + CAT.match[1] }));
    var seen = {}; ev.forEach(function (x) { var c = catOf(x); if (!seen[c] && Object.keys(seen).length < 3) { seen[c] = 1; dots.appendChild(el("span", { class: "dot", style: "background:" + CAT[c][1] })); } });
    var n = m.length + ev.length; if (n > 1) dots.appendChild(el("small", { text: String(n) }));
    return dots;
  };
  Cal.prototype.cellFull = function (m, ev) {
    var box = el("span", { class: "items" }), shown = 0, max = 3;
    if (m.length) { box.appendChild(el("span", { class: "it m", style: "--c:" + CAT.match[1] }, [m.length === 1 ? (m[0].home || "") + " v " + (m[0].away || "") : m.length + " matches"])); shown++; }
    ev.slice(0, max - shown).forEach(function (x) { box.appendChild(el("span", { class: "it", style: "--c:" + CAT[catOf(x)][1] }, [(x.start_time && !x.all_day ? x.start_time + " " : "") + x.title])); shown++; });
    var rest = ev.length - (max - (m.length ? 1 : 0)); if (rest > 0) box.appendChild(el("span", { class: "more", text: "+" + rest + " more" }));
    return box;
  };

  // ------------------------------------------------------------------ day panel
  Cal.prototype.panel = function (list) {
    var self = this, m = list.filter(function (x) { return x.kind === "match"; }), ev = list.filter(function (x) { return x.kind !== "match"; });
    var isToday = this.sel === todayStr();
    var p = el("section", { class: "wcal-panel", "aria-label": "What's on " + longDate(this.sel) }, [
      el("div", { class: "wcal-ph" }, [
        el("div", {}, [el("small", { text: isToday ? "Today" : parse(this.sel).toLocaleDateString(undefined, { weekday: "long" }) }),
          el("h4", { text: parse(this.sel).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) })]),
        meta.can_plan ? el("button", { type: "button", class: "wcal-btn sm", onclick: function () { self.edit(null, self.sel); } }, [icon("plus"), "Add"]) : null])]);
    if (!list.length) {
      p.appendChild(el("div", { class: "wcal-empty" }, [el("p", { text: this.loading ? "Loading…" : "Nothing on this day." }),
        meta.can_plan && !this.loading ? el("button", { type: "button", class: "wcal-btn sm", text: "Plan something", onclick: function () { self.edit(null, self.sel); } }) : null]));
      return p;
    }
    if (ev.length) {
      p.appendChild(el("h5", { text: "Planned (" + ev.length + ")" }));
      p.appendChild(el("ul", { class: "wcal-evs" }, ev.map(function (x) { return self.evRow(x); })));
    }
    if (m.length) {
      var limit = this.showAll ? m.length : (this.full ? 12 : 5);
      p.appendChild(el("h5", {}, [icon("ball"), "Matches (" + m.length + ")"]));
      var byComp = {}, order = [];
      m.forEach(function (x) { var c = x.competition || "Matches"; if (!byComp[c]) { byComp[c] = []; order.push(c); } byComp[c].push(x); });
      var shown = 0, ul = el("div", { class: "wcal-ms" });
      order.forEach(function (c) {
        if (shown >= limit) return;
        if (order.length > 1) ul.appendChild(el("div", { class: "wcal-comp", text: c }));
        byComp[c].forEach(function (x) { if (shown++ < limit) ul.appendChild(self.matchRow(x)); });
      });
      p.appendChild(ul);
      if (m.length > limit) p.appendChild(el("button", { type: "button", class: "wcal-btn sm ghost wcal-all", text: "Show all " + m.length + " matches", onclick: function () { self.showAll = true; self.draw(); } }));
      p.appendChild(el("button", { type: "button", class: "wcal-link", text: "Open in Fixtures & Results", onclick: function () { go("/fixtures"); } }));
    }
    return p;
  };
  Cal.prototype.matchRow = function (x) {
    var done = x.status === "completed" && x.home_score != null && x.away_score != null;
    var mid = done ? x.home_score + " - " + x.away_score : (x.time ? fmtTime(x.time) : "TBC");
    var st = { completed: "Full time", live: "Live", postponed: "Postponed", pending: "Pending", pending_approval: "Awaiting approval" }[x.status] || "";
    return el("div", { class: "wcal-m" + (done ? " done" : "") }, [
      el("span", { class: "h" }, [el("span", { text: x.home || "TBC" })]),
      el("span", { class: "s", text: mid }),
      el("span", { class: "a" }, [el("span", { text: x.away || "TBC" })]),
      (x.venue || st) ? el("span", { class: "v" }, [x.venue ? icon("pin") : null, x.venue || "", st && x.venue ? " · " : "", st]) : null
    ]);
  };
  Cal.prototype.evRow = function (x) {
    var self = this, c = CAT[catOf(x)];
    var when = x.kind === "auto" ? (x.time ? fmtTime(x.time) : "All day") : x.all_day ? "All day" : fmtTime(x.start_time) + (x.end_time ? " – " + fmtTime(x.end_time) : "");
    var canEdit = x.kind === "event" && (meta.is_admin || meta.can_plan || x.created_by === meta.me);
    var li = el("li", { class: "wcal-ev", style: "--c:" + c[1] }, [
      el("div", { class: "top" }, [el("span", { class: "tag", text: c[0] }), x.day_of ? el("span", { class: "tag soft", text: "Day " + x.day_of[0] + " of " + x.day_of[1] }) : null,
        x.repeat && x.repeat !== "none" ? el("span", { class: "tag soft" }, [icon("repeat"), { daily: "Daily", weekly: "Weekly", monthly: "Monthly" }[x.repeat]]) : null,
        x.kind === "auto" ? el("span", { class: "tag soft", text: "Automatic" }) : null]),
      el("b", { text: x.title }),
      el("div", { class: "meta" }, [el("span", {}, [icon("clock"), when]), x.location ? el("span", {}, [icon("pin"), x.location]) : null,
        x.team_name ? el("span", { class: "team" }, [el("span", { text: x.team_name })]) : null]),
      x.notes ? el("p", { class: "notes", text: x.notes }) : null,
      el("div", { class: "acts" }, [
        canEdit ? el("button", { type: "button", class: "wcal-btn sm", onclick: function () { self.edit(x); } }, [icon("edit"), "Edit"]) : null,
        x.link ? el("button", { type: "button", class: "wcal-btn sm", text: "Open settings", onclick: function () { go(x.link); } }) : null,
        x.created_by_name && x.kind === "event" ? el("small", { text: "Added by " + x.created_by_name }) : null])
    ]);
    return li;
  };
  Cal.prototype.coming = function () {
    var self = this, up = this.upcoming;
    var box = el("section", { class: "wcal-coming" }, [el("h5", { text: "Coming up (next 14 days)" })]);
    if (!up) { box.appendChild(el("p", { class: "wcal-muted", text: "Loading…" })); return box; }
    var keys = Object.keys(up).sort().filter(function (d) { return visible(up[d]).length; }).slice(0, 6);
    if (!keys.length) { box.appendChild(el("p", { class: "wcal-muted", text: "Nothing in the next two weeks." })); return box; }
    box.appendChild(el("ul", {}, keys.map(function (d) {
      var l = visible(up[d]), m = l.filter(function (x) { return x.kind === "match"; }).length, ev = l.filter(function (x) { return x.kind !== "match"; });
      var parts = []; if (m) parts.push(m + " match" + (m > 1 ? "es" : "")); ev.slice(0, 2).forEach(function (x) { parts.push(x.title); }); if (ev.length > 2) parts.push("+" + (ev.length - 2) + " more");
      return el("li", {}, [el("button", { type: "button", onclick: function () { self.select(d); } }, [
        el("span", { class: "d" }, [el("b", { text: String(parse(d).getDate()) }), el("small", { text: parse(d).toLocaleDateString(undefined, { weekday: "short", month: "short" }) })]),
        el("span", { class: "dots" }, (m ? [CAT.match[1]] : []).concat(ev.slice(0, 3).map(function (x) { return CAT[catOf(x)][1]; })).map(function (c) { return el("span", { class: "dot", style: "background:" + c }); })),
        el("span", { class: "t", text: parts.join(" · ") })])]);
    })));
    return box;
  };

  // ------------------------------------------------------------------ add / edit
  Cal.prototype.edit = function (x, date) {
    var self = this, isNew = !x; x = x || { title: "", category: "meeting", start_date: date || this.sel, all_day: true, repeat: "none" };
    var back = el("div", { class: "wcal-modal", role: "dialog", "aria-modal": "true", "aria-labelledby": "wcal-mt" });
    var f = el("form", { class: "wcal-form", novalidate: "novalidate" });
    function fld(label, input, cls) { return el("label", { class: "wcal-f" + (cls ? " " + cls : "") }, [el("span", { text: label }), input]); }
    var title = el("input", { class: "wcal-in", required: "required", maxlength: "160", placeholder: "e.g. Executive committee meeting", value: x.title || "", "data-wcnl-nosuggest": "1" });
    var cats = el("div", { class: "wcal-cats", role: "radiogroup", "aria-label": "Type" }, Object.keys(CAT).filter(function (c) { return c !== "match"; }).map(function (c) {
      var b = el("button", { type: "button", role: "radio", "aria-checked": String(x.category === c), class: "wcal-cat" + (x.category === c ? " sel" : ""), style: "--c:" + CAT[c][1],
        onclick: function () { x.category = c; cats.querySelectorAll(".wcal-cat").forEach(function (n) { var on = n === b; n.classList.toggle("sel", on); n.setAttribute("aria-checked", String(on)); }); } }, [el("i"), CAT[c][0]]);
      return b;
    }));
    var d1 = el("input", { class: "wcal-in", type: "date", value: x.start_date || "" });
    var d2 = el("input", { class: "wcal-in", type: "date", value: x.end_date || "", "aria-label": "End date (optional)" });
    var ad = el("input", { type: "checkbox" }); ad.checked = !!x.all_day;
    var t1 = el("input", { class: "wcal-in", type: "time", value: x.start_time || "" });
    var t2 = el("input", { class: "wcal-in", type: "time", value: x.end_time || "" });
    var times = el("div", { class: "wcal-two" }, [fld("Starts", t1), fld("Ends (optional)", t2)]);
    function syncAd() { times.style.display = ad.checked ? "none" : ""; }
    ad.addEventListener("change", syncAd); syncAd();
    var rep = el("select", { class: "wcal-in" }, [["none", "Does not repeat"], ["daily", "Every day"], ["weekly", "Every week"], ["monthly", "Every month"]].map(function (o) { var n = el("option", { value: o[0], text: o[1] }); if ((x.repeat || "none") === o[0]) n.selected = true; return n; }));
    var until = el("input", { class: "wcal-in", type: "date", value: x.repeat_until || "" });
    var untilF = fld("Repeat until", until);
    function syncRep() { untilF.style.display = rep.value === "none" ? "none" : ""; }
    rep.addEventListener("change", syncRep); syncRep();
    var loc = el("input", { class: "wcal-in", maxlength: "160", placeholder: "e.g. League office, Kakuma Stadium, Zoom", value: x.location || "", "data-wcnl-nosuggest": "1" });
    var team = el("select", { class: "wcal-in", "data-wcnl-nologo": "1" }, [el("option", { value: "", text: "Whole league (no team)" })]);
    teams().then(function (ts) { ts.forEach(function (t) { var o = el("option", { value: String(t.id), text: t.name }); if (x.team_id && +x.team_id === +t.id) o.selected = true; team.appendChild(o); }); });
    var notes = el("textarea", { class: "wcal-in", rows: "3", maxlength: "4000", placeholder: "Agenda, who should attend, what to bring…", "data-wcnl-nosuggest": "1" }); notes.value = x.notes || "";
    var err = el("p", { class: "wcal-err", role: "alert" });
    var del = !isNew ? el("button", { type: "button", class: "wcal-btn danger", text: x.repeat && x.repeat !== "none" ? "Delete all repeats" : "Delete", onclick: function () {
      if (del.dataset.sure !== "1") { del.dataset.sure = "1"; del.textContent = "Tap again to delete"; return; }
      call("action=delete", { id: x.id }).then(function () { close(); toast("Event deleted"); self.refresh(); }).catch(function (e) { err.textContent = e.message; });
    } }) : null;
    var save = el("button", { type: "submit", class: "wcal-btn primary", text: isNew ? "Add to calendar" : "Save changes" });
    f.appendChild(el("h3", { id: "wcal-mt", text: isNew ? "Plan something" : "Edit event" }));
    f.appendChild(fld("Title", title));
    f.appendChild(el("div", { class: "wcal-f" }, [el("span", { text: "Type" }), cats]));
    f.appendChild(el("div", { class: "wcal-two" }, [fld("Date", d1), fld("Until (for multi-day)", d2)]));
    f.appendChild(el("label", { class: "wcal-check" }, [ad, " All day"]));
    f.appendChild(times);
    f.appendChild(el("div", { class: "wcal-two" }, [fld("Repeat", rep), untilF]));
    f.appendChild(el("div", { class: "wcal-two" }, [fld("Where", loc), fld("Team", team)]));
    f.appendChild(fld("Notes", notes));
    f.appendChild(err);
    f.appendChild(el("div", { class: "wcal-mf" }, [del, el("span", { class: "sp" }), el("button", { type: "button", class: "wcal-btn", text: "Cancel", onclick: function () { close(); } }), save]));
    f.addEventListener("submit", function (e) {
      e.preventDefault(); err.textContent = "";
      if (!title.value.trim()) { err.textContent = "Give the event a title."; title.focus(); return; }
      if (!d1.value) { err.textContent = "Choose a date."; d1.focus(); return; }
      if (!ad.checked && !t1.value) { err.textContent = "Add a start time, or tick “All day”."; t1.focus(); return; }
      save.disabled = true; save.textContent = "Saving…";
      call("action=save", { id: x.id || 0, title: title.value.trim(), category: x.category, date: d1.value, end_date: d2.value || null, all_day: ad.checked,
        start_time: t1.value || null, end_time: t2.value || null, repeat: rep.value, repeat_until: until.value || null, location: loc.value.trim(), team_id: team.value ? +team.value : null, notes: notes.value.trim() })
        .then(function () { close(); toast(isNew ? "Added to the calendar" : "Saved"); self.sel = d1.value; var dd = parse(d1.value); self.cur = new Date(dd.getFullYear(), dd.getMonth(), 1); self.refresh(); })
        .catch(function (e2) { err.textContent = e2.message; save.disabled = false; save.textContent = isNew ? "Add to calendar" : "Save changes"; });
    });
    back.appendChild(f);
    var prev = document.activeElement;
    function close() { back.remove(); document.removeEventListener("keydown", onKey, true); if (prev && prev.focus) try { prev.focus(); } catch (e) {} }
    function onKey(e) { if (e.key === "Escape") { e.stopPropagation(); close(); } }
    back.addEventListener("mousedown", function (e) { if (e.target === back) close(); });
    document.addEventListener("keydown", onKey, true);
    document.body.appendChild(back); setTimeout(function () { title.focus(); }, 30);
  };
  Cal.prototype.refresh = function () { cache = {}; this.load(true); };

  // ------------------------------------------------------------------ css
  var cssDone = false;
  function addCss() {
    if (cssDone) return; cssDone = true;
    var s = document.createElement("style"); s.setAttribute("data-wcnl", "admin-calendar");
    s.textContent = [
      ".wcal{display:block;min-width:0}.wcal-embed .wcal{background:hsl(var(--card,0 0% 100%));border:1px solid hsl(var(--border,214 32% 91%));border-radius:12px;padding:20px}.wcal-embed .wcal .wcal-title{font-size:20px}.wcal.mini{background:hsl(var(--card,0 0% 100%));border:1px solid hsl(var(--border,214 32% 91%));border-radius:12px;padding:20px}",
      ".wcal-i{display:inline-flex;width:15px;height:15px;flex:none}.wcal-i svg{width:100%;height:100%}",
      ".wcal-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}.wcal-title{display:flex;align-items:center;gap:8px;margin:0;font-size:18px;font-weight:700;margin-right:auto}.wcal-title .wcal-i{width:20px;height:20px;color:#c9a227}",
      ".wcal.full .wcal-title{font-size:24px;font-weight:800}",
      ".wcal-nav{display:flex;align-items:center;gap:4px}.wcal-month{min-width:136px;text-align:center;font-weight:700;font-size:14px}",
      ".wcal-ib{width:34px;height:34px;display:grid;place-items:center;border-radius:8px;border:1px solid transparent;background:transparent;color:inherit;cursor:pointer}.wcal-ib:hover{background:hsl(var(--muted,210 40% 96%))}.wcal-ib svg{width:18px;height:18px}",
      ".wcal-btn{display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:8px;border:1px solid hsl(var(--border,214 32% 91%));background:transparent;color:inherit;font:inherit;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap}",
      ".wcal-btn:hover{background:hsl(var(--muted,210 40% 96%))}.wcal-btn.sm{padding:5px 10px;font-size:12px}.wcal-btn.primary{background:#0a1f44;color:#fff;border-color:#0a1f44}.wcal-btn.primary:hover{background:#16336b}",
      ".wcal-btn.ghost{border-color:transparent;color:#9a7b12}.wcal-btn.danger{color:#b91c1c;border-color:#fca5a5}.wcal-btn:disabled{opacity:.6}.wcal-btn .wcal-i{width:14px;height:14px}",
      ".wcal-ib:focus-visible,.wcal-btn:focus-visible,.wcal-day:focus-visible,.wcal-chip:focus-visible,.wcal-cat:focus-visible{outline:2px solid #c9a227;outline-offset:2px}",
      ".wcal-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}.wcal-chip{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;border:1px solid hsl(var(--border,214 32% 91%));background:transparent;color:inherit;font:inherit;font-size:12px;cursor:pointer}",
      ".wcal-chip i{width:9px;height:9px;border-radius:50%}.wcal-chip.off{opacity:.45;text-decoration:line-through}",
      ".wcal-body{display:grid;gap:16px;min-width:0}.wcal.full .wcal-body{grid-template-columns:minmax(0,1fr) 360px;align-items:start}",
      ".wcal-gridwrap{min-width:0;transition:opacity .2s}.wcal-gridwrap.loading{opacity:.55}",
      ".wcal-grid{display:grid;gap:3px}.wcal-row{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}.wcal-wd div{text-align:center;font-size:12px;font-weight:600;color:hsl(var(--muted-foreground,215 16% 47%));padding:4px 0}",
      ".wcal-day{position:relative;min-width:0;aspect-ratio:1/1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:10px;border:1px solid transparent;background:transparent;color:inherit;font:inherit;cursor:pointer;padding:2px}",
      ".wcal-day:hover{background:hsl(var(--muted,210 40% 96%))}.wcal-day.out{opacity:.28;cursor:default}.wcal-day.out:hover{background:transparent}",
      ".wcal-day .n{font-size:14px;font-weight:500;line-height:1}.wcal-day.today .n{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#c9a227;color:#0a1f44;font-weight:800}",
      ".wcal-day.sel{border-color:#c9a227;background:rgba(201,162,39,.12);box-shadow:inset 0 0 0 1px #c9a227}",
      ".wcal-day .dots{display:flex;align-items:center;gap:2px;height:10px}.dot{width:7px;height:7px;border-radius:50%;display:inline-block;flex:none}.wcal-day .dots small{font-size:10px;color:hsl(var(--muted-foreground,215 16% 47%));margin-left:1px}",
      ".wcal.full .wcal-day{aspect-ratio:auto;min-height:104px;align-items:stretch;justify-content:flex-start;padding:6px;border-color:hsl(var(--border,214 32% 91%));text-align:left}",
      ".wcal.full .wcal-day .n{align-self:flex-start;font-size:13px}.wcal.full .wcal-day.today .n{width:24px;height:24px}",
      ".wcal-day .items{display:grid;gap:2px;min-width:0;width:100%}.wcal-day .it{display:block;font-size:11px;line-height:1.3;padding:1px 5px;border-radius:4px;background:color-mix(in srgb,var(--c) 16%,transparent);border-left:3px solid var(--c);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".wcal-day .more{font-size:10px;color:hsl(var(--muted-foreground,215 16% 47%));padding-left:4px}",
      ".wcal-panel{border:1px solid hsl(var(--border,214 32% 91%));border-radius:12px;padding:14px;min-width:0;background:hsl(var(--card,0 0% 100%))}.wcal.full .wcal-panel{position:sticky;top:84px;max-height:calc(calc(var(--wvh,1vh)*100) - 100px);overflow:auto}",
      ".wcal-ph{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;padding-bottom:10px;border-bottom:2px solid #c9a227;margin-bottom:10px}.wcal-ph small{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#9a7b12;font-weight:800}.wcal-ph h4{margin:2px 0 0;font-size:17px;font-weight:800}",
      ".wcal-panel h5,.wcal-coming h5{display:flex;align-items:center;gap:6px;margin:12px 0 6px;font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:hsl(var(--muted-foreground,215 16% 47%))}",
      ".wcal-empty{text-align:center;padding:14px 0;color:hsl(var(--muted-foreground,215 16% 47%));font-size:14px}.wcal-empty p{margin:0 0 8px}",
      ".wcal-evs{list-style:none;margin:0;padding:0;display:grid;gap:8px}.wcal-ev{border:1px solid hsl(var(--border,214 32% 91%));border-left:4px solid var(--c);border-radius:10px;padding:10px;display:grid;gap:4px;min-width:0}",
      ".wcal-ev .top{display:flex;flex-wrap:wrap;gap:4px}.wcal-ev .tag{display:inline-flex;align-items:center;gap:3px;font-size:10px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--c);background:color-mix(in srgb,var(--c) 13%,transparent);border-radius:999px;padding:2px 8px}",
      ".wcal-ev .tag.soft{color:hsl(var(--muted-foreground,215 16% 47%));background:rgba(100,116,139,.12)}.wcal-ev .tag .wcal-i{width:11px;height:11px}.wcal-ev b{font-size:15px;overflow-wrap:anywhere}",
      ".wcal-ev .meta{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:hsl(var(--muted-foreground,215 16% 47%))}.wcal-ev .meta>span{display:inline-flex;align-items:center;gap:4px;min-width:0}.wcal-ev .meta .wcal-i{width:13px;height:13px}",
      ".wcal-ev .notes{margin:2px 0 0;font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.45}.wcal-ev .acts{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.wcal-ev .acts small{margin-left:auto;font-size:11px;color:hsl(var(--muted-foreground,215 16% 47%))}",
      ".wcal-ms{display:grid;gap:4px}.wcal-comp{font-size:11px;font-weight:700;color:#9a7b12;margin-top:6px}",
      ".wcal-m{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:8px;padding:7px 8px;border-radius:8px;background:hsl(var(--muted,210 40% 96%)/.6);font-size:13px}",
      ".wcal-m .h{display:flex;justify-content:flex-end;align-items:center;gap:6px;text-align:right;min-width:0}.wcal-m .a{display:flex;align-items:center;gap:6px;min-width:0}.wcal-m .h>span:last-child,.wcal-m .a>span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".wcal-m .s{font-size:12px;font-weight:800;padding:2px 8px;border-radius:999px;background:rgba(100,116,139,.15);white-space:nowrap}.wcal-m.done .s{background:#0a1f44;color:#fff}",
      ".wcal-m .v{grid-column:1/-1;display:flex;justify-content:center;align-items:center;gap:4px;font-size:11px;color:hsl(var(--muted-foreground,215 16% 47%))}.wcal-m .v .wcal-i{width:12px;height:12px}",
      ".wcal-all{margin-top:6px;width:100%;justify-content:center}.wcal-link{display:block;margin-top:8px;border:0;background:none;color:#9a7b12;font:inherit;font-size:13px;font-weight:700;cursor:pointer;padding:0}",
      ".wcal-coming ul{list-style:none;margin:0;padding:0;display:grid;gap:4px}.wcal-coming button{width:100%;display:grid;grid-template-columns:48px auto minmax(0,1fr);align-items:center;gap:10px;padding:6px 8px;border-radius:8px;border:0;background:hsl(var(--muted,210 40% 96%)/.6);color:inherit;font:inherit;text-align:left;cursor:pointer}",
      ".wcal-coming button:hover{background:rgba(201,162,39,.12)}.wcal-coming .d{display:grid;text-align:center;line-height:1.1}.wcal-coming .d b{font-size:17px}.wcal-coming .d small{font-size:10px;color:hsl(var(--muted-foreground,215 16% 47%))}",
      ".wcal-coming .dots{display:flex;gap:3px}.wcal-coming .t{font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wcal-muted{font-size:13px;color:hsl(var(--muted-foreground,215 16% 47%));margin:0}",
      ".wcal-err{color:#b91c1c;font-size:13px;margin:6px 0 0}.wcal-err:empty{display:none}",
      ".wcal-modal{position:fixed;inset:0;z-index:9990;background:rgba(2,6,23,.55);display:grid;place-items:center;padding:16px;overflow:auto}",
      ".wcal-form{width:min(560px,100%);background:hsl(var(--card,0 0% 100%));color:hsl(var(--foreground,222 47% 11%));border-radius:14px;border-top:4px solid #c9a227;padding:18px;display:grid;gap:10px;box-shadow:0 20px 50px rgba(0,0,0,.3);max-height:calc(calc(var(--wvh,1vh)*100) - 32px);overflow:auto}",
      ".wcal-form h3{margin:0;font-size:19px;font-weight:800}.wcal-f{display:grid;gap:4px;font-size:13px;font-weight:600;min-width:0}.wcal-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}",
      ".wcal-in{padding:8px 10px;border:1px solid hsl(var(--input,214 32% 91%));border-radius:8px;background:#fff;color:#0f172a;font:inherit;font-size:14px;font-weight:400;width:100%;box-sizing:border-box;min-width:0}textarea.wcal-in{resize:vertical}",
      ".wcal-cats{display:flex;flex-wrap:wrap;gap:6px}.wcal-cat{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;border:1.5px solid hsl(var(--border,214 32% 91%));background:transparent;color:inherit;font:inherit;font-size:12px;font-weight:600;cursor:pointer}",
      ".wcal-cat i{width:9px;height:9px;border-radius:50%;background:var(--c)}.wcal-cat.sel{border-color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent)}",
      ".wcal-check{display:flex;align-items:center;gap:6px;font-size:14px;font-weight:600}.wcal-check input{width:18px;height:18px;accent-color:#0a1f44}",
      ".wcal-mf{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:4px}.wcal-mf .sp{flex:1}",
      "#wcal-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%) translateY(20px);background:#0a1f44;color:#fff;padding:10px 16px;border-radius:10px;font-size:14px;opacity:0;pointer-events:none;transition:.2s;z-index:9999;border-left:4px solid #16a34a}#wcal-toast.show{opacity:1;transform:translateX(-50%)}",
      "@media (max-width:1100px){.wcal.full .wcal-body{grid-template-columns:minmax(0,1fr)}.wcal.full .wcal-panel{position:static;max-height:none}}",
      "@media (max-width:700px){.wcal.mini{padding:14px}.wcal.full .wcal-day{min-height:64px;padding:4px}.wcal.full .wcal-day .it{font-size:0;height:6px;padding:0;border-left-width:0;background:var(--c)}.wcal.full .wcal-day .more{font-size:9px}",
      "  .wcal-month{min-width:110px}.wcal-head .wcal-btn.primary{order:5;width:100%;justify-content:center}.wcal-two{grid-template-columns:minmax(0,1fr)}.wcal-day .n{font-size:13px}}",
      "html.dark .wcal-in{background:#0f172a;color:#e2e8f0;border-color:#334155}html.dark .wcal-btn.primary{background:#c9a227;color:#0a1f44;border-color:#c9a227}html.dark .wcal-btn.ghost,html.dark .wcal-link,html.dark .wcal-comp,html.dark .wcal-ph small{color:#f4e3a1}",
      "html.dark .wcal-m.done .s{background:#c9a227;color:#0a1f44}html.dark .wcal-check input{accent-color:#c9a227}"
    ].join("\n");
    document.head.appendChild(s);
  }

  W.mountAdminCalendar = function (el0, opts) { addCss(); return new Cal(el0, opts || {}); };
  function comp(React, J, full) {
    return function WcnlCalendar(props) {
      var ref = React.useRef(null), embed = props && props.embed;
      React.useEffect(function () { W.mountAdminCalendar(ref.current, { full: full, embed: embed }); }, []);
      return J.jsx("div", { ref: ref, className: full && !embed ? "wa-page" : "wcal-embed", style: full && !embed ? { maxWidth: 1400 } : undefined });
    };
  }
  var CW = null, CP = null;
  window.__wcnlAdminCalWidget = function (React, J) { return CW || (CW = comp(React, J, false)); };
  window.__wcnlAdminCalendarPage = function (React, J) { return CP || (CP = comp(React, J, true)); };
})();
