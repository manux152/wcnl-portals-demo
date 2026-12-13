/*!
 * WCNL league tables (added 2026-12-13), main site + team portals.
 *  - Every league table slides sideways: position and team stay fixed on the left while the
 *    other columns scroll left and right (with a thin gold slider bar underneath).
 *  - A "Last 5" column is added to every table that has points: green tick = win,
 *    grey dash = draw, red X = loss, oldest on the left and the latest on the right.
 *    Hover or tap an icon for the opponent, score and date.
 * Works on <table> elements whose header has "Team" and "Pts", other wide tables in the page
 * (sticky first two columns only), and the home page's mini league table (grid rows).
 * Form comes from completed fixtures (/api/fixtures.php?type=results). Matches between teams in the
 * same table are used first (so a league table shows league form); if a team has fewer than 5 of
 * those, all its matches are used.
 */
(function () {
  var W = (window.WCNL = window.WCNL || {});
  var CFG = window.WNCL_CONFIG || {};
  var ON_TEAM = CFG.PORTAL === "team", MAIN = String(CFG.MAIN_SITE_BASE || "").replace(/\/+$/, "");
  var BASES = ON_TEAM && MAIN ? [MAIN + "/api", "/api"] : ["/api", "/public-portal/api"];

  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, ""); }
  function fetchJson(path) {
    var i = 0;
    function next() {
      if (i >= BASES.length) return Promise.resolve(null);
      return fetch(BASES[i++] + path, { headers: { Accept: "application/json" } })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) { if (!j || j.success === false || !j.data) throw 0; return j; })
        .catch(function () { return next(); });
    }
    return next();
  }

  // ------------------------------------------------------------------ results → per-team matches
  var resultsP = null;
  function results() {
    if (!resultsP) resultsP = fetchJson("/fixtures.php?action=list&type=results&limit=500").then(function (j) {
      var list = (j && Array.isArray(j.data) ? j.data : []).map(function (f) {
        var h = f.homeTeam && f.homeTeam.name || f.home_team_name || f.homeTeam, a = f.awayTeam && f.awayTeam.name || f.away_team_name || f.awayTeam;
        var hs = f.homeScore != null ? f.homeScore : f.home_score, as = f.awayScore != null ? f.awayScore : f.away_score;
        var st = String(f.status || "").toLowerCase();
        if (typeof h !== "string" || typeof a !== "string" || hs == null || as == null || hs === "" || as === "") return null;
        if (st && !/^(completed|finished|played|ft|full_time|result)$/.test(st)) return null;
        return { h: h, a: a, hk: norm(h), ak: norm(a), hs: +hs, as: +as, d: String(f.date || f.fixture_date || "").slice(0, 10) + " " + String(f.time || f.fixture_time || "").slice(0, 5) };
      }).filter(Boolean);
      list.sort(function (x, y) { return x.d < y.d ? -1 : x.d > y.d ? 1 : 0; });
      return list;
    });
    return resultsP;
  }
  function formFor(key, keys, list) {
    var mine = list.filter(function (m) { return m.hk === key || m.ak === key; });
    var inTable = mine.filter(function (m) { return keys[m.hk] && keys[m.ak]; });
    var use = inTable.length >= 5 ? inTable : mine;
    return use.slice(-5).map(function (m) {
      var home = m.hk === key, us = home ? m.hs : m.as, them = home ? m.as : m.hs;
      return { r: us > them ? "W" : us === them ? "D" : "L", opp: home ? m.a : m.h, score: us + "–" + them, home: home, d: m.d };
    });
  }
  var TICK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var DASH = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8h8" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>';
  var CROSS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>';
  function fmtD(d) { var x = new Date(d.slice(0, 10) + "T12:00:00"); return isNaN(x) ? "" : x.toLocaleDateString(undefined, { day: "numeric", month: "short" }); }
  function formEl(form) {
    var wrap = document.createElement("span"); wrap.className = "wlt-form";
    if (!form.length) { wrap.innerHTML = '<span class="wlt-none">–</span>'; return wrap; }
    form.forEach(function (f) {
      var i = document.createElement("span");
      i.className = "wlt-f wlt-" + f.r;
      i.innerHTML = f.r === "W" ? TICK : f.r === "D" ? DASH : CROSS;
      var t = (f.r === "W" ? "Won " : f.r === "D" ? "Drew " : "Lost ") + f.score + (f.home ? " vs " : " at ") + f.opp + (f.d ? " · " + fmtD(f.d) : "");
      i.title = t; i.setAttribute("aria-label", t); i.tabIndex = 0;
      wrap.appendChild(i);
    });
    return wrap;
  }

  // ------------------------------------------------------------------ helpers
  function bgOf(node) {
    for (var n = node; n && n.nodeType === 1; n = n.parentElement) {
      var c = getComputedStyle(n).backgroundColor;
      if (c && c !== "transparent" && !/rgba\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)/.test(c)) {
        var m = c.match(/rgba?\(([^)]+)\)/); if (!m) return c;
        var p = m[1].split(",").map(function (x) { return parseFloat(x); });
        if (p.length < 4 || p[3] >= 0.98) return c;
        var under = bgOf(n.parentElement), um = under.match(/rgba?\(([^)]+)\)/), u = um ? um[1].split(",").map(parseFloat) : [255, 255, 255];
        return "rgb(" + [0, 1, 2].map(function (k) { return Math.round(p[k] * p[3] + u[k] * (1 - p[3])); }).join(",") + ")";
      }
    }
    return document.documentElement.classList.contains("dark") ? "rgb(17,24,39)" : "rgb(255,255,255)";
  }
  function teamName(cell) {
    var best = "", tw = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
    while (tw.nextNode()) { var t = tw.currentNode.nodeValue.trim(); if (t.length > best.length) best = t; }
    return best;
  }
  function headText(th) { return String(th.textContent || "").trim().toLowerCase(); }
  function scroller(table) {
    var p = table.parentElement;
    if (p && /(auto|scroll)/.test(getComputedStyle(p).overflowX)) { p.classList.add("wlt-scroll"); return p; }
    var w = document.createElement("div"); w.className = "wlt-scroll";
    table.parentNode.insertBefore(w, table); w.appendChild(table);
    return w;
  }
  function watchScroll(sc, target) {
    if (sc.__wlt) return; sc.__wlt = 1;
    var upd = function () {
      target.classList.toggle("wlt-moved", sc.scrollLeft > 2);
      sc.classList.toggle("wlt-more", sc.scrollLeft + sc.clientWidth < sc.scrollWidth - 2);
    };
    sc.addEventListener("scroll", upd, { passive: true }); window.addEventListener("resize", upd); setTimeout(upd, 50); upd();
  }

  // ------------------------------------------------------------------ <table>
  function enhanceTable(table) {
    var hr = table.tHead && table.tHead.rows[0]; if (!hr || hr.cells.length < 4) return;
    var heads = [].map.call(hr.cells, headText);
    var league = heads.indexOf("team") >= 0 && (heads.indexOf("pts") >= 0 || heads.indexOf("points") >= 0);
    if (!league && hr.cells.length < 6) return;
    if (!table.classList.contains("wlt")) {
      table.classList.add("wlt");
      var sc = scroller(table); watchScroll(sc, table);
      for (var n = sc; n && n !== document.body; n = n.parentElement) { var pd = n.parentElement && getComputedStyle(n.parentElement).display; if (pd && /grid|flex/.test(pd)) n.style.minWidth = "0"; }
    }
    table.style.setProperty("--wlt-bg", bgOf(table));
    var c1 = hr.cells[0].getBoundingClientRect().width; if (c1) table.style.setProperty("--wlt-c1", Math.round(c1) + "px");
    // sticky cells need a solid background: blend the cell/row colour over the card colour
    [].forEach.call(table.rows, function (tr) {
      [tr.cells[0], tr.cells[1]].forEach(function (td) {
        if (!td) return; td.style.background = ""; var c = bgOf(td);
        td.style.setProperty("background", c, "important");
      });
    });
    if (!league || table.hasAttribute("data-wlt-noform")) return;
    var teamCol = heads.indexOf("team");
    tagColumns(table);
    if (heads.indexOf("last 5") < 0) {
      var th = document.createElement("th"); th.textContent = "Last 5"; th.className = "wlt-fh " + (hr.cells[hr.cells.length - 1].className || "");
      th.style.textAlign = "center"; hr.appendChild(th);
    }
    var rows = [].slice.call(table.tBodies[0] ? table.tBodies[0].rows : []);
    var keys = {}; rows.forEach(function (tr) { if (tr.cells[teamCol]) keys[norm(teamName(tr.cells[teamCol]))] = 1; });
    var need = rows.filter(function (tr) { return !tr.querySelector(":scope > td.wlt-fc") || tr.getAttribute("data-wlt-k") !== norm(teamName(tr.cells[teamCol] || tr)); });
    if (!need.length) return;
    results().then(function (list) {
      need.forEach(function (tr) {
        if (!tr.cells[teamCol]) return;
        var k = norm(teamName(tr.cells[teamCol]));
        var td = tr.querySelector(":scope > td.wlt-fc");
        if (!td) { td = document.createElement("td"); td.className = "wlt-fc " + (tr.cells[tr.cells.length - 1].className || ""); tr.appendChild(td); }
        tr.setAttribute("data-wlt-k", k);
        td.innerHTML = ""; td.appendChild(formEl(formFor(k, keys, list)));
      });
    });
  }

  // Phone layout (≤640px): each row becomes a CSS grid, so the key columns can move up front without touching
  // React's DOM order: Pos | Team | P W D L Pts GF GA GD | Last 5 (person's order). Desktop uses the same grid order.
  function tagColumns(table) {
    var hr = table.tHead.rows[0], heads = [].map.call(hr.cells, headText), n = heads.length;
    table.classList.add("wlt-m");
    var cols = [];
    heads.forEach(function (h, i) {
      var role = i === 0 ? "pos" : h === "team" ? "team" : (h === "pts" || h === "points") ? "pts" : h === "last 5" ? "form" : h === "gd" ? "gd" : h === "qualify" ? "q" : "x";
      var w = role === "pos" ? "34px" : role === "team" ? "var(--wlt-tw,132px)" : role === "pts" ? "42px" : role === "form" ? "124px" : role === "gd" ? "46px" : role === "q" ? "70px" : "38px";
      var dw = role === "pos" ? "44px" : role === "team" ? "minmax(170px,1fr)" : role === "pts" ? "56px" : role === "form" ? "150px" : role === "q" ? "96px" : "minmax(46px,64px)";
      var order = role === "pos" ? 1 : role === "team" ? 2 : role === "form" ? 999 : 10 + 2 * i;
      cols.push({ i: i, role: role, w: w, dw: dw, order: order, h: h });
    });
    // Pts goes straight after L (lost), when the table has an L column
    var lc = cols.filter(function (c) { return c.h === "l" || c.h === "lost"; })[0], pc = cols.filter(function (c) { return c.role === "pts"; })[0];
    if (lc && pc) pc.order = lc.order + 1;
    var sorted = cols.slice().sort(function (a, b) { return a.order - b.order; });
    table.style.setProperty("--wlt-cols", sorted.map(function (c) { return c.w; }).join(" "));
    table.style.setProperty("--wlt-cols-d", sorted.map(function (c) { return c.dw; }).join(" "));
    [].forEach.call(table.rows, function (tr) {
      [].forEach.call(tr.cells, function (td, i) { var c = cols[i]; if (!c) return; td.setAttribute("data-wlt", c.role); td.style.order = c.order; });
    });
    var rest = cols.slice().sort(function (a, b) { return a.order - b.order; }).filter(function (c) { return c.order >= 10; }).map(function (c) { return String(hr.cells[c.i].textContent || "").trim(); }).filter(Boolean);
    if (rest.indexOf("Last 5") < 0) rest.push("Last 5");
    var sc = table.closest(".wlt-scroll");
    if (sc && rest.length && !sc.previousElementSibling?.classList?.contains("wlt-hint")) {
      var hint = document.createElement("div"); hint.className = "wlt-hint";
      hint.innerHTML = '<span class="wlt-hint-ic" aria-hidden="true">⟷</span> Swipe the table for ' + rest.join(" · ");
      sc.parentNode.insertBefore(hint, sc);
      sc.addEventListener("scroll", function () { hint.classList.add("wlt-hint-done"); }, { once: true, passive: true });
    }
  }

  // ------------------------------------------------------------------ home page mini table (grid rows)
  function enhanceGrid(head) {
    var box = head.parentElement; if (!box || box.classList.contains("wlt-gbox-done")) return;
    var rows = [].filter.call(box.children, function (r) { return /\bgrid-cols-12\b/.test(r.className); });
    if (rows.length < 2) return;
    box.classList.add("wlt-gwrap"); box.style.maxWidth = "100%";
    // grid/flex parents would otherwise grow to fit the wide rows instead of letting them scroll
    for (var n = box; n && n !== document.body; n = n.parentElement) { var pd = n.parentElement && getComputedStyle(n.parentElement).display; if (pd && /grid|flex/.test(pd)) n.style.minWidth = "0"; }
    rows.forEach(function (r) { r.classList.add("wlt-grow"); });
    var hdTxt = [].map.call(head.children, function (c) { return String(c.textContent || "").trim().toLowerCase(); });
    if (!head.querySelector(".wlt-fh")) { var h = document.createElement("div"); h.className = "wlt-fh"; h.textContent = "Last 5"; head.appendChild(h); }
    box.style.setProperty("--wlt-bg", bgOf(box));
    var keys = {}; rows.slice(1).forEach(function (r) { if (r.children[1]) keys[norm(teamName(r.children[1]))] = 1; });
    rows.forEach(function (r) { [].forEach.call(r.children, function (c, i) {
      var h = c.classList.contains("wlt-fh") || c.classList.contains("wlt-fc") ? "last 5" : hdTxt[i];
      c.style.setProperty("--wlt-o", i === 0 ? 1 : i === 1 ? 2 : h === "last 5" ? 99 : 10 + i);
    }); });
    var need = rows.slice(1).filter(function (r) { return r.children[1] && r.getAttribute("data-wlt-k") !== norm(teamName(r.children[1])); });
    if (!need.length) return;
    results().then(function (list) {
      need.forEach(function (r) {
        var k = norm(teamName(r.children[1])), cell = r.querySelector(":scope > .wlt-fc");
        if (!cell) { cell = document.createElement("div"); cell.className = "wlt-fc"; r.appendChild(cell); }
        r.setAttribute("data-wlt-k", k); cell.innerHTML = ""; cell.appendChild(formEl(formFor(k, keys, list)));
      });
    });

    var sc = box.closest(".overflow-hidden") || box;
    if (!box.__wltScroll) { box.__wltScroll = 1; box.classList.add("wlt-scroll"); watchScroll(box, box); }
  }

  function scan() {
    document.querySelectorAll("main table, #root table, .wrd table, table.ts-table").forEach(function (t) { if (!t.closest(".wx-chat-root,.wts-box,.ww,[contenteditable]")) enhanceTable(t); });
    document.querySelectorAll("div.grid.grid-cols-12").forEach(function (g) {
      var txt = [].map.call(g.children, function (c) { return String(c.textContent || "").trim().toLowerCase(); });
      if (txt[0] === "#" && txt[1] === "team" && txt.indexOf("pts") >= 0) enhanceGrid(g);
    });
  }

  var css = [
    ".wlt-scroll{overflow-x:auto!important;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;scrollbar-width:thin;scrollbar-color:#c9a227 transparent;position:relative}",
    ".wlt-scroll::-webkit-scrollbar{height:6px}.wlt-scroll::-webkit-scrollbar-thumb{background:#c9a227;border-radius:6px}.wlt-scroll::-webkit-scrollbar-track{background:rgba(127,127,127,.12);border-radius:6px}",
    "table.wlt th:nth-child(1),table.wlt td:nth-child(1),table.wlt th:nth-child(2),table.wlt td:nth-child(2){position:sticky;z-index:2;background-color:var(--wlt-bg);background-image:linear-gradient(var(--wlt-row,transparent),var(--wlt-row,transparent))}",
    "table.wlt th:nth-child(1),table.wlt td:nth-child(1){left:0}table.wlt th:nth-child(2),table.wlt td:nth-child(2){left:var(--wlt-c1,44px)}",
    "table.wlt td:nth-child(2),table.wlt th:nth-child(2){white-space:nowrap}",
    "table.wlt.wlt-moved th:nth-child(2),table.wlt.wlt-moved td:nth-child(2){box-shadow:6px 0 8px -6px rgba(0,0,0,.35)}",
    "html.dark table.wlt.wlt-moved th:nth-child(2),html.dark table.wlt.wlt-moved td:nth-child(2){box-shadow:6px 0 8px -6px rgba(0,0,0,.8)}",
    ".wlt-form{display:inline-flex;gap:4px;align-items:center;justify-content:center;vertical-align:middle}",
    ".wlt-f{width:20px;height:20px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;flex:none;cursor:default}",
    ".wlt-f svg{width:13px;height:13px}.wlt-W{background:#16a34a}.wlt-D{background:#9ca3af}.wlt-L{background:#dc2626}",
    ".wlt-f:focus-visible{outline:2px solid #c9a227;outline-offset:1px}.wlt-none{color:#9ca3af}",
    "td.wlt-fc,th.wlt-fh{text-align:center!important;white-space:nowrap;padding-left:10px!important;padding-right:10px!important}",
    /* home mini table */
    ".wlt-gwrap{overflow-x:auto}.wlt-gwrap>.wlt-grow{grid-template-columns:30px minmax(150px,1fr) 64px 52px 52px 132px!important;min-width:540px}",
    ".wlt-gwrap>.wlt-grow>*{grid-column:auto!important}table.wlt-m td.wlt-fc,table.wlt-m th.wlt-fh{order:99}",
    ".wlt-gwrap>.wlt-grow>:nth-child(1),.wlt-gwrap>.wlt-grow>:nth-child(2){position:sticky;z-index:2;background:var(--wlt-bg);align-self:stretch;display:flex;align-items:center}",
    ".wlt-gwrap>.wlt-grow>:nth-child(1){left:0;margin-left:-1rem;padding-left:1rem}.wlt-gwrap>.wlt-grow>:nth-child(2){left:30px;min-width:0}",
    ".wlt-gwrap>.wlt-grow>.wlt-fh,.wlt-gwrap>.wlt-grow>.wlt-fc{display:flex;justify-content:center;align-items:center}",
    ".wlt-gwrap.wlt-moved>.wlt-grow>:nth-child(2){box-shadow:6px 0 8px -6px rgba(0,0,0,.35)}",
    /* ---- phones: slim fixed columns, Pts + Last 5 up front, rest swipes ---- */
    ".wlt-hint{display:none}",
    "@media (min-width:641px){table.wlt-m{display:block;width:100%}table.wlt-m>thead,table.wlt-m>tbody{display:block}" +
      "table.wlt-m tr{display:grid;grid-template-columns:var(--wlt-cols-d);align-items:stretch}" +
      "table.wlt-m th,table.wlt-m td{display:flex;align-items:center;justify-content:center;min-width:0}" +
      "table.wlt-m [data-wlt=pos],table.wlt-m [data-wlt=team]{justify-content:flex-start}table.wlt-m [data-wlt=team]{left:44px!important}table.wlt-m td[data-wlt=pts]{font-weight:800}}",
    "@media (max-width:640px){" +
      "table.wlt-m{display:block;width:max-content;min-width:100%}table.wlt-m>thead,table.wlt-m>tbody{display:block}" +
      "table.wlt-m tr{display:grid;grid-template-columns:var(--wlt-cols);align-items:stretch}" +
      "table.wlt-m th,table.wlt-m td{display:flex;align-items:center;justify-content:center;padding:9px 4px!important;font-size:13px;min-width:0}" +
      "table.wlt-m th{font-size:11px;text-transform:uppercase;letter-spacing:.04em}" +
      "table.wlt-m [data-wlt=pos]{justify-content:flex-start;padding-left:10px!important}table.wlt-m [data-wlt=pos] svg{display:none}" +
      "table.wlt-m [data-wlt=team]{justify-content:flex-start;left:34px!important;padding-right:6px!important}" +
      "table.wlt-m [data-wlt=team] .wcnl-ta{width:24px!important;height:24px!important;min-width:24px;font-size:9px!important}" +
      "table.wlt-m [data-wlt=team]>*{gap:7px!important;min-width:0;max-width:100%}" +
      "table.wlt-m [data-wlt=team] span,table.wlt-m [data-wlt=team] a:not(.wcnl-ta){overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;font-size:13px}" +
      "table.wlt-m td[data-wlt=pts]{font-weight:800;font-size:14px}" +

      "table.wlt-m [data-wlt=form] .wlt-f{width:18px;height:18px}table.wlt-m [data-wlt=form] .wlt-form{gap:3px}" +

      ".wlt-scroll.wlt-more{-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 30px),rgba(0,0,0,.25));mask-image:linear-gradient(to right,#000 calc(100% - 30px),rgba(0,0,0,.25))}" +
      "table.wlt-m{--wlt-tw:124px}" +
      ".wlt-hint{display:flex;align-items:center;gap:8px;margin:0 0 8px;font-size:12px;color:#64748b;transition:opacity .4s,max-height .4s;max-height:40px;overflow:hidden}" +
      ".wlt-hint-ic{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#c9a227;color:#0a1f44;font-weight:800;animation:wltNudge 1.6s ease-in-out 3}" +
      "@keyframes wltNudge{0%,100%{transform:translateX(0)}50%{transform:translateX(5px)}}" +
      ".wlt-hint.wlt-hint-done{opacity:0;max-height:0;margin:0}" +
      ".wlt-gwrap>.wlt-grow{grid-template-columns:26px 124px 56px 46px 42px 124px!important;min-width:418px}" +
      ".wlt-gwrap>.wlt-grow>:nth-child(2){left:26px}.wlt-gwrap>.wlt-grow .wcnl-ta{width:24px!important;height:24px!important;min-width:24px}" +
      ".wlt-gwrap>.wlt-grow>*{font-size:13px;order:var(--wlt-o,0)}.wlt-gwrap>.wlt-grow>.wlt-fh,.wlt-gwrap>.wlt-grow>.wlt-fc{order:99}" +
    "}",
    "@media (max-width:380px){table.wlt-m{--wlt-tw:108px}}"
  ].join("\n");

  var queued = false;
  function schedule() { if (queued) return; queued = true; setTimeout(function () { queued = false; try { scan(); } catch (e) {} }, 120); }
  function start() {
    var st = document.createElement("style"); st.id = "wcnl-tables-css"; st.textContent = css; document.head.appendChild(st);
    schedule();
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var t = muts[i].target; if (t && t.closest && t.closest(".wlt-form,.wlt-fc")) continue;
        schedule(); return;
      }
    }).observe(document.body, { childList: true, subtree: true });
    document.documentElement.addEventListener("change", schedule);
  }
  W.refreshTables = schedule;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
