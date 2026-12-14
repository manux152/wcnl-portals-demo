/*!
 * WCNL Teams directory (added 2026-12-14). Mounted by the Teams page chunk: WCNL.mountTeams(el, {slug, site}).
 * - Sticky finder: search, division tabs with counts, sort (Division / A to Z / League position), grid or list view
 * - A to Z jump letters when sorted alphabetically
 * - Compact cards: crest, name, division, position + points, last 5 form, Team page + Team site buttons
 * - Phones: 2-column mini cards (or one-line rows in list view)
 * Choices are kept in the address (?div=Premier%20Division&sort=az&view=list).
 * Data: /api/teams.php?action=list and /api/standings.php (public, read-only).
 */
(function () {
  var W = (window.WCNL = window.WCNL || {});
  var API = ["/api", "/public-portal/api"];
  function api(path) {
    var i = 0;
    function next() {
      if (i >= API.length) return Promise.resolve(null);
      return fetch(API[i++] + path, { headers: { Accept: "application/json" } }).then(function (r) { return r.ok ? r.json() : next(); }, next).catch(function () { return null; });
    }
    return next();
  }
  function arr(j) { var d = j && j.data; return Array.isArray(d) ? d : []; }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k === "style" && typeof v === "object") { for (var s in v) n.style.setProperty(s, v[s]); }
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function slugify(s) { return norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function ordinal(n) { var s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  var IC = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>',
    ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>'
  };

  W.mountTeams = function (root, opts) {
    if (!root || root.__wtm) return; root.__wtm = 1; opts = opts || {};
    css();
    var slug = opts.slug || slugify, site = opts.site || (W.teamPortalUrl ? W.teamPortalUrl : function () { return null; });
    var qs = new URLSearchParams(location.search);
    var S = { div: qs.get("div") || "", sort: /^(div|az|pos)$/.test(qs.get("sort")) ? qs.get("sort") : "div", view: qs.get("view") === "list" ? "list" : "grid", q: "" };
    root.innerHTML = '<div class="wtm-load"><span class="sp"></span>Loading teams…</div>';
    Promise.all([api("/teams.php?action=list"), api("/standings.php")]).then(function (r) {
      var teams = arr(r[0]), table = arr(r[1]);
      var st = {}, byDiv = {};
      table.forEach(function (t) { var n = t.name || t.team_name, d = t.division || t.division_name || ""; if (!n) return; (byDiv[d] = byDiv[d] || []).push(t); st[norm(n)] = t; });
      Object.keys(byDiv).forEach(function (d) {
        byDiv[d].sort(function (a, b) { return (b.points - a.points) || ((b.goalDifference || b.goal_difference || 0) - (a.goalDifference || a.goal_difference || 0)) || ((b.goalsFor || b.goals_for || 0) - (a.goalsFor || a.goals_for || 0)); })
          .forEach(function (t, i) { t.__pos = t.position > 0 ? t.position : i + 1; });
      });
      var divOrder = [];
      var T = teams.filter(function (t) { return t && t.name && t.status !== "inactive"; }).map(function (t) {
        var s = st[norm(t.name)] || {}, d = t.division || t.division_name || s.division || "Unassigned";
        if (divOrder.indexOf(d) < 0) divOrder.push(d);
        return { id: t.id, name: t.name, short: t.shortName || t.short_name || "", logo: t.logo || t.logo_url || s.logo || "", div: d, divId: t.division_id || 999,
          venue: t.homeVenue || t.home_venue_name || "", manager: t.manager || t.manager_name || "", founded: t.founded || t.founded_year || "",
          pos: s.__pos || null, pts: s.points != null ? +s.points : (t.points != null ? +t.points : null), played: s.played != null ? +s.played : (t.played != null ? +t.played : null),
          form: String(s.form || "").toUpperCase().slice(-5), slug: t.slug || slug(t.name) };
      });
      var divId = {}; T.forEach(function (t) { if (divId[t.div] == null || t.divId < divId[t.div]) divId[t.div] = t.divId; });
      divOrder.sort(function (a, b) { return (divId[a] - divId[b]) || a.localeCompare(b); });
      if (S.div && divOrder.indexOf(S.div) < 0) S.div = "";

      root.innerHTML = "";
      var input = el("input", { type: "search", class: "wtm-q", placeholder: window.innerWidth < 640 ? "Find a team…" : "Find a team, venue or manager…", "aria-label": "Find a team", "data-wcnl-nosuggest": "1" });
      var tabs = el("div", { class: "wtm-tabs", role: "tablist", "aria-label": "Divisions" });
      var sortSel = el("select", { class: "wtm-sel", "aria-label": "Sort teams" }, [["div", "By division"], ["az", "A to Z"], ["pos", "League position"]].map(function (o) { return el("option", { value: o[0], text: o[1] }); }));
      sortSel.value = S.sort;
      var viewBtns = el("div", { class: "wtm-view", role: "group", "aria-label": "View" }, [
        el("button", { type: "button", "data-v": "grid", "aria-label": "Grid view", html: IC.grid }), el("button", { type: "button", "data-v": "list", "aria-label": "List view", html: IC.list })]);
      var letters = el("nav", { class: "wtm-az", "aria-label": "Jump to letter" });
      var bar = el("div", { class: "wtm-bar" }, [
        el("div", { class: "wtm-row1" }, [el("label", { class: "wtm-search" }, [el("span", { class: "ic", html: IC.search }), input]), sortSel, viewBtns]),
        tabs, letters]);
      var count = el("div", { class: "wtm-count", "aria-live": "polite" });
      var body = el("div", { class: "wtm-body" });
      root.appendChild(bar); root.appendChild(count); root.appendChild(body);

      input.addEventListener("input", function () { S.q = norm(input.value.trim()); draw(); });
      sortSel.addEventListener("change", function () { S.sort = sortSel.value; draw(); });
      viewBtns.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; S.view = b.getAttribute("data-v"); draw(); });

      function sync() {
        var u = new URL(location.href);
        [["div", S.div], ["sort", S.sort === "div" ? "" : S.sort], ["view", S.view === "grid" ? "" : S.view]].forEach(function (p) { if (p[1]) u.searchParams.set(p[0], p[1]); else u.searchParams.delete(p[0]); });
        history.replaceState(history.state, "", u.pathname + u.search + u.hash);
      }
      function fitBar() {
        var bgEl = root.closest(".bg-background") || document.body, c = getComputedStyle(bgEl).backgroundColor;
        if (!c || c === "rgba(0, 0, 0, 0)") c = getComputedStyle(document.body).backgroundColor;
        root.style.setProperty("--wtm-bg", c && c !== "rgba(0, 0, 0, 0)" ? c : "#fff");
        var hd = document.querySelector("header"), cs = hd && getComputedStyle(hd);
        root.style.setProperty("--wtm-top", (hd && (cs.position === "fixed" || cs.position === "sticky") ? Math.round(hd.getBoundingClientRect().height) : 0) + "px");
      }
      fitBar(); setTimeout(fitBar, 600); window.addEventListener("resize", fitBar);
      if (window.matchMedia) { var mq = matchMedia("(prefers-color-scheme: dark)"); if (mq.addEventListener) mq.addEventListener("change", function () { setTimeout(fitBar, 50); }); }

      function match(t) { if (!S.q) return true; return norm(t.name + " " + t.short + " " + t.venue + " " + t.manager + " " + t.div).indexOf(S.q) >= 0; }
      function card(t) {
        var href = "/team/" + t.slug, ext = site(t.slug, t.name);
        var pos = t.pos ? el("span", { class: "wtm-pos", title: "League position", text: ordinal(t.pos) }) : null;
        var go = el("a", { class: "wtm-main", href: (window.__WCNL_BASENAME || "") + href, "aria-label": t.name + " team page",
          onclick: function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey || !W.navigate) return; e.preventDefault(); W.navigate(href); } }, [
          W.teamAvatarEl ? (function () { var a = W.teamAvatarEl(t.name, t.logo, 56); var sp = el("span", { class: "wtm-crest" }); sp.appendChild(a); a.addEventListener("click", function (e) { e.preventDefault(); }); return sp; })() : el("span", { class: "wtm-crest" }),
          el("span", { class: "wtm-info" }, [
            el("span", { class: "wtm-name", text: t.name }),
            el("span", { class: "wtm-meta" }, [el("span", { class: "wtm-div", text: t.div }), t.pts != null ? el("span", { text: t.pts + " pts" }) : null]),
            t.venue ? el("span", { class: "wtm-venue" }, [el("span", { class: "ic", html: IC.pin }), el("span", { text: t.venue })]) : null,
            t.form ? el("span", { class: "wtm-form", "aria-label": "Last 5: " + t.form.split("").join(" ") }, t.form.split("").map(function (c) { return el("i", { class: c === "W" ? "w" : c === "D" ? "d" : "l", text: c }); })) : null
          ])]);
        var acts = el("div", { class: "wtm-acts" }, [
          el("a", { class: "wtm-btn", href: (window.__WCNL_BASENAME || "") + href, onclick: function (e) { if (e.metaKey || e.ctrlKey || !W.navigate) return; e.preventDefault(); W.navigate(href); } }, ["Team page", el("span", { class: "ic", html: IC.arrow })]),
          ext ? el("a", { class: "wtm-btn ghost", href: ext, target: "_blank", rel: "noopener noreferrer", title: "Open the team's own site" }, ["Team site", el("span", { class: "ic", html: IC.ext })]) : null]);
        return el("article", { class: "wtm-card", "data-letter": t.name.charAt(0).toUpperCase() }, [pos, go, acts]);
      }
      function draw() {
        sync();
        viewBtns.querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-v") === S.view); b.setAttribute("aria-pressed", b.getAttribute("data-v") === S.view ? "true" : "false"); });
        var shown = T.filter(match);
        tabs.textContent = "";
        [""].concat(divOrder).forEach(function (d) {
          var n = shown.filter(function (t) { return !d || t.div === d; }).length;
          tabs.appendChild(el("button", { type: "button", role: "tab", class: "wtm-tab" + (S.div === d ? " on" : ""), "aria-selected": S.div === d ? "true" : "false",
            onclick: function () { S.div = d; draw(); var b = tabs.querySelector(".on"); if (b) b.scrollIntoView({ inline: "center", block: "nearest" }); } }, [d || "All teams", el("b", { text: String(n) })]));
        });
        var list = shown.filter(function (t) { return !S.div || t.div === S.div; });
        count.textContent = list.length + (list.length === 1 ? " team" : " teams") + (S.q ? " match “" + input.value.trim() + "”" : "") + (S.div ? " in " + S.div : "");
        body.textContent = ""; body.className = "wtm-body " + S.view;
        letters.textContent = ""; letters.hidden = true;
        if (!list.length) { body.appendChild(el("div", { class: "wtm-empty" }, [el("b", { text: "No teams found" }), el("span", { text: "Try another name, or pick All teams." })])); return; }
        var groups = [];
        if (S.sort === "div") {
          divOrder.forEach(function (d) { var g = list.filter(function (t) { return t.div === d; }).sort(function (a, b) { return (a.pos || 99) - (b.pos || 99) || a.name.localeCompare(b.name); }); if (g.length) groups.push([d, g]); });
        } else if (S.sort === "pos") {
          groups.push(["", list.slice().sort(function (a, b) { return (divOrder.indexOf(a.div) - divOrder.indexOf(b.div)) || (a.pos || 99) - (b.pos || 99); })]);
        } else {
          var sorted = list.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }), by = {};
          sorted.forEach(function (t) { var L = /[A-Z]/.test(t.name.charAt(0).toUpperCase()) ? t.name.charAt(0).toUpperCase() : "#"; (by[L] = by[L] || []).push(t); });
          Object.keys(by).sort().forEach(function (L) { groups.push([L, by[L], true]); });
          letters.hidden = false;
          "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach(function (L) {
            letters.appendChild(el("button", { type: "button", class: "wtm-l", disabled: by[L] ? null : "disabled", text: L,
              onclick: function () { var h = body.querySelector('[data-group="' + L + '"]'); if (h) { var y = h.getBoundingClientRect().top + window.scrollY - bar.getBoundingClientRect().height - (parseInt(getComputedStyle(root).getPropertyValue("--wtm-top")) || 0) - 8; window.scrollTo({ top: y, behavior: "smooth" }); } } }));
          });
        }
        groups.forEach(function (g) {
          var sec = el("section", { class: "wtm-sec", "data-group": g[0] });
          if (g[0]) sec.appendChild(el("div", { class: "wtm-sh" + (g[2] ? " letter" : "") }, [el("h2", { text: g[0] }), el("span", { text: g[1].length + (g[1].length === 1 ? " team" : " teams") }),
            !g[2] && g[0] !== "Unassigned" ? el("a", { class: "wtm-lnk", href: (window.__WCNL_BASENAME || "") + "/standings", onclick: function (e) { if (!W.navigate) return; e.preventDefault(); W.navigate("/standings"); } }, ["View table", el("span", { class: "ic", html: IC.arrow })]) : null]));
          var grid = el("div", { class: "wtm-grid" }); g[1].forEach(function (t) { grid.appendChild(card(t)); }); sec.appendChild(grid);
          body.appendChild(sec);
        });
      }
      draw();
    });
  };

  var styled = false;
  function css() {
    if (styled) return; styled = true;
    var s = document.createElement("style"); s.setAttribute("data-wcnl", "teams");
    s.textContent = [
      ".wtm-root{display:grid;gap:14px;min-width:0}",
      ".wtm-load{display:flex;gap:10px;align-items:center;justify-content:center;padding:40px;color:#64748b}.wtm-load .sp{width:18px;height:18px;border:2px solid #e2e8f0;border-top-color:#c9a227;border-radius:50%;animation:wtmSpin .8s linear infinite}@keyframes wtmSpin{to{transform:rotate(360deg)}}",
      ".wtm-bar{position:sticky;top:var(--wtm-top,0px);z-index:20;background:var(--wtm-bg,#fff);display:grid;gap:8px;padding:10px 0;border-bottom:1px solid #e2e8f0}",
      ".wtm-row1{display:flex;gap:8px;align-items:center;min-width:0}",
      ".wtm-search{flex:1;min-width:0;display:flex;align-items:center;gap:8px;border:2px solid #0a1f44;border-radius:12px;padding:0 12px;background:#fff}.wtm-search:focus-within{border-color:#c9a227;box-shadow:0 0 0 3px rgba(201,162,39,.2)}",
      ".wtm-search .ic svg{width:16px;height:16px;display:block;color:#64748b}.wtm-q{flex:1;min-width:0;border:0;outline:0;background:transparent;font:inherit;font-size:15px;padding:10px 0;color:#0f172a}",
      ".wtm-sel{border:1px solid #e2e8f0;border-radius:10px;padding:9px 10px;font:inherit;font-size:14px;background:#fff;color:#0f172a}",
      ".wtm-view{display:flex;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;flex:none}.wtm-view button{border:0;background:#fff;color:#64748b;width:40px;height:40px;display:grid;place-items:center;cursor:pointer}.wtm-view button svg{width:17px;height:17px}.wtm-view button.on{background:#0a1f44;color:#fff}",
      ".wtm-tabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}.wtm-tabs::-webkit-scrollbar{display:none}",
      ".wtm-tab{flex:none;display:inline-flex;align-items:center;gap:6px;border:1px solid #e2e8f0;background:#fff;color:#334155;border-radius:999px;padding:6px 13px;font-size:13px;font-weight:600;cursor:pointer}",
      ".wtm-tab b{font-size:11px;background:#f1f5f9;border-radius:999px;padding:0 6px;color:#475569}.wtm-tab.on{background:#0a1f44;border-color:#0a1f44;color:#fff}.wtm-tab.on b{background:#c9a227;color:#0a1f44}",
      ".wtm-az{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none}.wtm-az::-webkit-scrollbar{display:none}.wtm-az[hidden]{display:none}",
      ".wtm-l{flex:none;width:26px;height:26px;border:0;border-radius:6px;background:transparent;font-weight:700;font-size:12px;color:#0a1f44;cursor:pointer}.wtm-l:hover:not(:disabled){background:rgba(201,162,39,.2)}.wtm-l:disabled{color:#cbd5e1;cursor:default}",
      ".wtm-count{font-size:13px;color:#64748b}",
      ".wtm-body{display:grid;gap:22px}",
      ".wtm-sh{display:flex;align-items:baseline;gap:10px;margin-bottom:10px;padding-bottom:6px;border-bottom:2px solid rgba(201,162,39,.5)}",
      ".wtm-sh h2{margin:0;font-size:20px;font-weight:800;color:#0a1f44}.wtm-sh span{font-size:12px;color:#64748b}.wtm-sh.letter h2{font-size:22px;color:#9a7b12;min-width:24px}",
      ".wtm-lnk{margin-left:auto;display:inline-flex;align-items:center;gap:4px;font-size:13px;font-weight:700;color:#0a1f44}.wtm-lnk .ic svg{width:14px;height:14px;display:block}",
      ".wtm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}",
      ".wtm-card{position:relative;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:14px;display:grid;gap:12px;min-width:0;transition:box-shadow .15s,border-color .15s,transform .15s}",
      ".wtm-card:hover{border-color:#c9a227;box-shadow:0 10px 24px rgba(10,31,68,.1);transform:translateY(-2px)}",
      ".wtm-main{display:flex;gap:12px;align-items:center;min-width:0;color:inherit}",
      ".wtm-crest{flex:none;display:grid;place-items:center}",
      ".wtm-info{min-width:0;display:grid;gap:3px}",
      ".wtm-name{font-weight:800;font-size:16px;color:#0f172a;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-right:34px}",
      ".wtm-meta{display:flex;gap:8px;flex-wrap:wrap;font-size:12px;color:#64748b}.wtm-div{color:#9a7b12;font-weight:700}",
      ".wtm-venue{display:flex;gap:4px;align-items:center;font-size:12px;color:#64748b;min-width:0}.wtm-venue .ic svg{width:12px;height:12px;display:block}.wtm-venue span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".wtm-form{display:flex;gap:3px}.wtm-form i{font-style:normal;width:16px;height:16px;border-radius:4px;display:grid;place-items:center;font-size:9px;font-weight:800;color:#fff}.wtm-form .w{background:#16a34a}.wtm-form .d{background:#94a3b8}.wtm-form .l{background:#dc2626}",
      ".wtm-pos{position:absolute;top:10px;right:10px;font-size:11px;font-weight:800;color:#0a1f44;background:rgba(201,162,39,.2);border-radius:999px;padding:2px 7px}",
      ".wtm-acts{display:grid;grid-template-columns:1fr 1fr;gap:6px}",
      ".wtm-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;border-radius:9px;padding:7px 8px;font-size:12px;font-weight:700;background:#0a1f44;color:#fff;white-space:nowrap}.wtm-btn .ic svg{width:13px;height:13px;display:block}",
      ".wtm-btn.ghost{background:transparent;color:#0a1f44;border:1px solid #cbd5e1}.wtm-btn:hover{filter:brightness(1.15)}",
      ".wtm-body.list .wtm-grid{grid-template-columns:minmax(0,1fr);gap:0;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;background:#fff}",
      ".wtm-body.list .wtm-card{grid-template-columns:minmax(0,1fr) auto;align-items:center;border:0;border-bottom:1px solid #f1f5f9;border-radius:0;padding:8px 12px;gap:10px}.wtm-body.list .wtm-card:hover{transform:none;box-shadow:none;background:#f8fafc}",
      ".wtm-body.list .wtm-pos{position:static;order:-1}.wtm-body.list .wtm-card{grid-template-columns:44px minmax(0,1fr) auto}.wtm-body.list .wtm-venue,.wtm-body.list .wtm-form{display:none}.wtm-body.list .wtm-name{padding-right:0;font-size:15px}",
      ".wtm-body.list .wtm-crest .wcnl-ta,.wtm-body.list .wtm-crest>a{width:36px!important;height:36px!important;font-size:12px!important}.wtm-body.list .wtm-acts{grid-template-columns:auto auto}",
      ".wtm-empty{display:grid;gap:4px;justify-items:center;padding:40px 10px;color:#64748b;text-align:center}.wtm-empty b{color:#0f172a}",
      "@media (max-width:640px){",
      "  .wtm-root{gap:10px}.wtm-bar{padding:8px 0;gap:6px}.wtm-q{font-size:14px;padding:8px 0}.wtm-sel{padding:7px 6px;font-size:12px;max-width:112px}.wtm-view button{width:34px;height:36px}",
      "  .wtm-tab{padding:5px 10px;font-size:12px}.wtm-l{width:24px;height:24px;font-size:11px}",
      "  .wtm-sh h2{font-size:16px}.wtm-body{gap:16px}",
      "  .wtm-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}",
      "  .wtm-card{padding:10px 8px 8px;gap:8px;border-radius:12px}",
      "  .wtm-main{flex-direction:column;text-align:center;gap:6px}.wtm-crest .wcnl-ta,.wtm-crest>a{width:40px!important;height:40px!important;font-size:13px!important}",
      "  .wtm-info{justify-items:center;gap:2px;width:100%}.wtm-name{font-size:13px;padding-right:0;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.2;min-height:2.4em}",
      "  .wtm-meta{justify-content:center;font-size:10px;gap:4px}.wtm-venue{display:none}.wtm-form i{width:13px;height:13px;font-size:8px}",
      "  .wtm-pos{top:6px;right:6px;font-size:10px;padding:1px 5px}",
      "  .wtm-acts{grid-template-columns:1fr auto;gap:4px}.wtm-btn{padding:6px 4px;font-size:11px}.wtm-btn.ghost{font-size:0;gap:0;padding:6px 8px}.wtm-btn.ghost .ic svg{width:13px;height:13px}",
      "  .wtm-body.list .wtm-grid{grid-template-columns:minmax(0,1fr);gap:0}.wtm-body.list .wtm-card{grid-template-columns:34px minmax(0,1fr) auto;padding:7px 10px}",
      "  .wtm-body.list .wtm-main{flex-direction:row;text-align:left}.wtm-body.list .wtm-info{justify-items:start}.wtm-body.list .wtm-name{min-height:0;-webkit-line-clamp:1;font-size:13px}.wtm-body.list .wtm-meta{justify-content:flex-start}",
      "  .wtm-body.list .wtm-crest .wcnl-ta,.wtm-body.list .wtm-crest>a{width:30px!important;height:30px!important}.wtm-body.list .wtm-btn:not(.ghost){display:none}",
      "}",
      "html.dark .wtm-search,html.dark .wtm-sel,html.dark .wtm-view button,html.dark .wtm-tab,html.dark .wtm-card,html.dark .wtm-body.list .wtm-grid{background:#0f172a;border-color:#1e293b;color:#e2e8f0}",
      "html.dark .wtm-search{border-color:#334155}html.dark .wtm-q,html.dark .wtm-name,html.dark .wtm-empty b{color:#f1f5f9}html.dark .wtm-bar{border-color:#1e293b}",
      "html.dark .wtm-view button.on,html.dark .wtm-tab.on{background:#c9a227;border-color:#c9a227;color:#0a1f44}html.dark .wtm-tab.on b{background:#0a1f44;color:#fff}html.dark .wtm-tab b{background:#1e293b;color:#cbd5e1}",
      "html.dark .wtm-sh h2,html.dark .wtm-lnk,html.dark .wtm-l{color:#f4e3a1}html.dark .wtm-l:disabled{color:#334155}html.dark .wtm-pos{color:#f4e3a1}",
      "html.dark .wtm-btn{background:#c9a227;color:#0a1f44}html.dark .wtm-btn.ghost{background:transparent;color:#e2e8f0;border-color:#334155}",
      "html.dark .wtm-body.list .wtm-card{border-color:#1e293b}html.dark .wtm-body.list .wtm-card:hover{background:#111c33}"
    ].join("\n");
    document.head.appendChild(s);
  }
})();
