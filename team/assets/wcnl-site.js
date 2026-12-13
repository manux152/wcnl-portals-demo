/*!
 * WCNL site helpers (added 2026-12-13). Load before the app bundle on every portal.
 *  - Site name from admin settings ("Western Conference" by default), replacing old hard-coded names
 *  - __wcnlRank: auto-ranks standings (points, goal difference, goals scored, wins; A-Z if no games played)
 *  - __wcnlLogo: team logo with initials fallback
 *  - __wcnlPL:   player name -> player page link
 * Config (optional, before this script): window.WNCL_CONFIG = {
 *   MAIN_SITE_BASE: "https://westcnl.com",   // where player pages live ("" = this site)
 *   EXTRAS_API: "/api/site_extras.php"       // public settings endpoint
 * }
 */
(function () {
  var cfg = (window.WNCL_CONFIG = window.WNCL_CONFIG || {});
  var W = (window.WCNL = window.WCNL || {});

  // ---------- branding ----------
  var DEFAULT_BRAND = { site_name: "Western Conference", short_name: "WCNL" };
  var brand = DEFAULT_BRAND;
  try { var cached = JSON.parse(localStorage.getItem("wcnl:brand") || "null"); if (cached && cached.site_name) brand = cached; } catch (e) {}
  var OLD_LONG = /Western National Conference League|Western National Conference|West(?:ern)? Conference National League/g;
  var OLD_SHORT = /\bW(?:N|C)CL\b|\bWNCL\b/g;

  function fixText(s) {
    if (!s || (s.indexOf("Western") < 0 && s.indexOf("CL") < 0)) return s;
    var out = s.replace(OLD_LONG, brand.site_name);
    if (brand.short_name) out = out.replace(OLD_SHORT, brand.short_name);
    return out;
  }
  function fixNode(n) {
    if (n.nodeType === 3) { var t = fixText(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; return; }
    if (n.nodeType !== 1 || n.tagName === "SCRIPT" || n.tagName === "STYLE" || n.isContentEditable || n.tagName === "INPUT" || n.tagName === "TEXTAREA") return;
    ["title", "alt", "aria-label", "placeholder"].forEach(function (a) {
      var v = n.getAttribute && n.getAttribute(a); if (v) { var f = fixText(v); if (f !== v) n.setAttribute(a, f); }
    });
    for (var c = n.firstChild; c; c = c.nextSibling) fixNode(c);
  }
  function fixHead() {
    var t = fixText(document.title); if (t !== document.title) document.title = t;
    document.querySelectorAll('meta[name="description"],meta[property^="og:"],meta[name^="twitter:"]').forEach(function (m) {
      var v = m.getAttribute("content"); if (v) { var f = fixText(v); if (f !== v) m.setAttribute("content", f); }
    });
  }
  function startBranding() {
    fixHead(); if (document.body) fixNode(document.body);
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        if (m.type === "characterData") fixNode(m.target);
        else m.addedNodes.forEach(fixNode);
      });
      fixHead();
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  }
  function apiBases() {
    var b = cfg.EXTRAS_API ? [cfg.EXTRAS_API] : ["/api/site_extras.php", "/public-portal/api/site_extras.php"];
    return b;
  }
  W.extras = null;
  W.extrasReady = (function load(i) {
    var list = apiBases();
    if (i >= list.length) return Promise.resolve(null);
    return fetch(list[i], { headers: { Accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (j) { return j && j.success && j.data ? j.data : Promise.reject(0); })
      .catch(function () { return load(i + 1); });
  })(0).then(function (d) {
    W.extras = d;
    if (d && d.branding && d.branding.site_name) {
      brand = d.branding;
      try { localStorage.setItem("wcnl:brand", JSON.stringify(brand)); } catch (e) {}
      fixHead(); if (document.body) fixNode(document.body);
    }
    return d;
  });
  W.brand = function () { return brand; };
  W.fixText = fixText;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startBranding); else startBranding();

  // ---------- standings ranking ----------
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function played(t) { return num(t.played != null ? t.played : (t.matches_played != null ? t.matches_played : t.games_played)); }
  function gf(t) { return num(t.goalsFor != null ? t.goalsFor : t.goals_for); }
  function ga(t) { return num(t.goalsAgainst != null ? t.goalsAgainst : t.goals_against); }
  function gd(t) { var v = t.goalDifference != null ? t.goalDifference : t.goal_difference; return v != null ? num(v) : gf(t) - ga(t); }
  function name(t) { return String(t.name || t.team_name || t.teamName || ""); }
  function cmp(a, b) {
    var pa = played(a) > 0, pb = played(b) > 0;
    if (pa !== pb) return pa ? -1 : 1;                 // teams that have played first
    if (pa && pb) {
      var d = num(b.points) - num(a.points); if (d) return d;
      d = gd(b) - gd(a); if (d) return d;
      d = gf(b) - gf(a); if (d) return d;
      d = num(b.wins) - num(a.wins); if (d) return d;
    }
    return name(a).localeCompare(name(b), undefined, { sensitivity: "base" });
  }
  /** Returns a new, ranked array (positions rewritten). Ranks within each group/division if mixed. */
  function rank(list) {
    if (!Array.isArray(list) || list.length < 2) return list;
    var groups = {}, order = [];
    list.forEach(function (t) {
      var k = (t && (t.group || "")) + "|" + (t && (t.division || t.division_name || ""));
      if (!groups[k]) { groups[k] = []; order.push(k); }
      groups[k].push(t);
    });
    var out = [];
    order.forEach(function (k) {
      groups[k].slice().sort(cmp).forEach(function (t, i) {
        var c = {}; for (var p in t) c[p] = t[p];
        c.position = i + 1;
        out.push(c);
      });
    });
    return out;
  }
  window.__wcnlRank = rank;
  W.rankStandings = rank;

  // ---------- team logo with fallback ----------
  function initials(n) { return String(n || "?").split(/\s+/).filter(Boolean).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase(); }
  window.__wcnlLogo = function (J, teamName, logo, size) {
    size = size || 32;
    var box = { width: size + "px", height: size + "px", borderRadius: "999px", overflow: "hidden", flex: "none", display: "inline-flex",
      alignItems: "center", justifyContent: "center", background: "rgba(65,105,225,.12)", color: "#4169E1", fontWeight: 700, fontSize: Math.round(size * 0.38) + "px" };
    if (!logo) return J.jsx("span", { "aria-hidden": "true", className: "wcnl-logo-fallback", style: box, children: initials(teamName) });
    return J.jsx("span", { className: "wcnl-logo", style: box, children: J.jsx("img", {
      src: logo, alt: teamName ? teamName + " logo" : "", loading: "lazy", style: { width: "100%", height: "100%", objectFit: "contain", background: "#fff" },
      onError: function (e) { var s = e.currentTarget.parentNode; if (s) { s.textContent = initials(teamName); } }
    }) });
  };

  // ---------- player links ----------
  function mainBase() { return cfg.MAIN_SITE_BASE != null ? String(cfg.MAIN_SITE_BASE).replace(/\/+$/, "") : ""; }
  function appBase() { return (window.__WCNL_BASENAME || "").replace(/\/+$/, ""); }
  function playerPath(id, nm) {
    return "/player/" + (id ? encodeURIComponent(id) : "find/" + encodeURIComponent(String(nm || "").trim()));
  }
  W.playerUrl = function (id, nm) { var b = mainBase(); return (b || appBase()) + playerPath(id, nm); };
  W.navigate = function (path) {
    var full = appBase() + path;
    history.pushState({}, "", full);
    window.dispatchEvent(new PopStateEvent("popstate", { state: {} }));
    window.scrollTo(0, 0);
  };
  window.__wcnlPL = function (J, nm, id) {
    if (typeof nm !== "string" || !nm.trim() || /^(n\/a|tbd|unknown)$/i.test(nm.trim()) || !J || !J.jsx) return nm;
    var external = !!mainBase();
    var props = { href: W.playerUrl(id, nm), className: "wcnl-player-link", title: "View " + nm + "'s profile", children: nm,
      onClick: function (e) {
        e.stopPropagation();
        if (external || e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
        e.preventDefault(); W.navigate(playerPath(id, nm));
      } };
    if (external) { props.target = "_blank"; props.rel = "noopener noreferrer"; }
    return J.jsx("a", props);
  };

  var st = document.createElement("style");
  st.setAttribute("data-wcnl", "site");
  st.textContent = ".wcnl-player-link{color:inherit;text-decoration:none;cursor:pointer}.wcnl-player-link:hover,.wcnl-player-link:focus-visible{text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:2px}";
  (document.head || document.documentElement).appendChild(st);
})();
