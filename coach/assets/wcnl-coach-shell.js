/*!
 * WCNL coach portal shell (added 2026-12-16, Update 78).
 * Makes the coach portal look and work like the admin panel, for the coach's own team:
 *  - the admin sidebar (league badge, site name, "Coach Portal", grouped menu, account + Log out at the bottom)
 *  - the admin header (page title, search, season, notifications, light/dark switch, account menu)
 *  - the admin colours and font, and the same sign-in page look
 *  - pages follow the role set in admin Users & Roles ("Coach portal" sections), and the role's admin pages
 *    (for example Team Portal) are linked under "Admin panel"
 *  - AI Coach follows Admin > AI Settings (a note explains when it's switched off)
 * The coach bundle calls window.__wcnlCoach.Sidebar / Title / Tools / BadgeC (see CHANGES.md, Update 78).
 */
(function () {
  var W = (window.__wcnlCoach = window.__wcnlCoach || {});
  function wPath() { var b = String(window.__WCNL_BASENAME || ""); return location.pathname.indexOf(b) === 0 ? location.pathname.slice(b.length) || "/" : location.pathname; } // demo: path without the demo folder
  var LS_B = "wcnl:coach-brand", LS_A = "wcnl:coach-access";
  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function tok() { try { return localStorage.getItem("coach_auth_token") || ""; } catch (e) { return ""; } }
  function user() { try { return JSON.parse(localStorage.getItem("coach_user") || "null") || {}; } catch (e) { return {}; } }
  function initials(n) { var p = String(n || "").trim().split(/\s+/).filter(Boolean); return ((p[0] || "C")[0] + (p.length > 1 ? p[p.length - 1][0] : (p[0] || "").slice(1, 2))).toUpperCase(); }
  function media(u) {
    u = String(u || "").trim(); if (!u) return "";
    if (/^(https?:|data:|blob:)/i.test(u)) return u;
    if (/wcnl_media\.php\?/.test(u)) return "/api/" + u.slice(u.indexOf("wcnl_media.php"));
    return "";                                    // older file-based badges live on the admin site only
  }

  // ---------- brand (league badge, site name, season) ----------
  var brand = ls(LS_B) || { name: "Western Conference", short: "WCNL", logo: "", favicon: "", season: "" }, bSubs = [];
  function setBrand(b) { brand = b; ls(LS_B, b); bSubs.slice().forEach(function (f) { try { f(b); } catch (e) {} }); applyHead(); }
  function applyHead() {
    var t = "Coach Portal | " + (brand.name || "Western Conference"); if (document.title !== t) document.title = t;
    var href = brand.favicon || brand.logo; if (!href) return;
    var l = document.querySelector('link[rel~="icon"][data-wcnl]');
    if (!l) { l = document.createElement("link"); l.rel = "icon"; l.setAttribute("data-wcnl", "1"); document.head.appendChild(l); }
    if (l.getAttribute("href") !== href) l.href = href;
  }
  function loadBrand() {
    return fetch("/api/site_extras.php", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
      var d = (j && j.data) || {}, b = d.branding || {};
      setBrand({ name: b.site_name || "Western Conference", short: b.short_name || "WCNL", logo: media(b.logo_url), favicon: media(b.favicon_url || b.logo_url), season: d.season || "" });
    }).catch(function () {});
  }
  W.brand = function () { return brand; };
  W.useBrand = function (React) {
    var tick = React.useReducer(function (x) { return x + 1; }, 0)[1];
    React.useEffect(function () { var cb = function () { tick(); }; bSubs.push(cb); tick(); return function () { bSubs = bSubs.filter(function (f) { return f !== cb; }); }; }, []);
    return brand;
  };

  // ---------- access (from admin Users & Roles) ----------
  var access = ls(LS_A), aSubs = [], aAt = 0;
  function setAccess(a) { access = a; ls(LS_A, a); aSubs.slice().forEach(function (f) { try { f(a); } catch (e) {} }); guard(); aiNote(); }
  function loadAccess() {
    if (!tok()) return; aAt = Date.now();
    fetch("/api/coach_access.php", { cache: "no-store", headers: { Authorization: "Bearer " + tok() } })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.success && j.data) setAccess(j.data); }).catch(function () {});
  }
  W.access = function () { return access; };
  W.useAccess = function (React) {
    var tick = React.useReducer(function (x) { return x + 1; }, 0)[1];
    React.useEffect(function () { var cb = function () { tick(); }; aSubs.push(cb); tick(); if (!access || Date.now() - aAt > 120000) loadAccess(); return function () { aSubs = aSubs.filter(function (f) { return f !== cb; }); }; }, []);
    return access;
  };
  W.roleLabel = function () { return (access && access.role_label) || user().role_label || "Coach"; };
  W.canSee = function (path) { return !access || !access.pages || path === "dashboard" || access.pages.indexOf(path) >= 0; };

  // ---------- menu groups (same idea as the admin sidebar) ----------
  var GROUPS = [["Overview", ["dashboard", "analytics"]], ["Matchday", ["match-prep", "fixtures", "tactics", "ai-assistant"]], ["Team", ["squad", "training"]], ["Messages & media", ["communications", "media"]]];
  W.group = function (path) { for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i][1].indexOf(path) >= 0) return GROUPS[i][0]; return "More"; };
  function order(items) {
    var out = []; GROUPS.forEach(function (g) { g[1].forEach(function (p) { items.forEach(function (it) { if (it.path === p) out.push(it); }); }); });
    items.forEach(function (it) { if (out.indexOf(it) < 0) out.push(it); });
    return out;
  }
  W.pageLabel = function (pathname, items) {
    var seg = String(pathname || "").split("/").filter(Boolean)[1] || "dashboard";
    for (var i = 0; i < (items || []).length; i++) if (items[i].path === seg) return items[i].label;
    return seg.replace(/-/g, " ").replace(/^\w/, function (c) { return c.toUpperCase(); });
  };
  W.logout = function () {
    try { localStorage.removeItem("coach_auth_token"); localStorage.removeItem("coach_user"); localStorage.removeItem(LS_A); } catch (e) {}
    location.href = (window.__WCNL_BASENAME || "") + "/login";
  };

  function svg(React, d, size) {
    return React.createElement("svg", { viewBox: "0 0 24 24", width: size || 18, height: size || 18, fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
      [].concat(d).map(function (p, i) { return React.createElement("path", { key: i, d: p }); }));
  }
  var IC = {
    chevL: "m15 18-6-6 6-6", chevR: "m9 18 6-6-6-6", chevD: "m6 9 6 6 6-6",
    out: ["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", "m16 17 5-5-5-5", "M21 12H9"],
    ext: ["M15 3h6v6", "M10 14 21 3", "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"],
    moon: "M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z", sun: ["M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z", "M12 2v2", "M12 20v2", "m4.93 4.93 1.41 1.41", "m17.66 17.66 1.41 1.41", "M2 12h2", "M20 12h2", "m6.34 17.66-1.41 1.41", "m19.07 4.93-1.41 1.41"],
    search: ["m21 21-4.3-4.3", "M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16z"], globe: ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z", "M2 12h20", "M12 2a15 15 0 0 1 0 20", "M12 2a15 15 0 0 0 0 20"]
  };

  // ---------- league badge (sidebar, sign-in page) ----------
  var BadgeComp = null;
  W.BadgeC = function (React) {
    if (BadgeComp) return BadgeComp;
    BadgeComp = function WcnlCoachBadge(p) {
      var b = W.useBrand(React), er = React.useState(false);
      if (b.logo && !er[0]) {
        var img = React.createElement("img", { src: b.logo, alt: b.name || "", className: "wcs-badge-img", onError: function () { er[1](true); } });
        return p.wrap ? React.createElement("div", { className: p.wrap }, img) : img;
      }
      return p.fallback || null;
    };
    return BadgeComp;
  };
  W.loginTitle = function () { return (brand.name || "Western Conference") + " Coach Portal"; };

  // ---------- sidebar (admin look) ----------
  W.Sidebar = function (React, jsx, deps, props) {
    var h = React.createElement, collapsed = !!props.collapsed;
    var loc = deps.useLocation(), prm = deps.useParams(), slug = prm.teamSlug;
    var b = W.useBrand(React), a = W.useAccess(React), u = user();
    var items = order(deps.items.filter(function (i) { return W.canSee(i.path); }));
    var Badge = W.BadgeC(React);
    var nav = [], prev = null;
    items.forEach(function (it) {
      var g = W.group(it.path), href = "/" + slug + "/" + it.path;
      var act = loc.pathname === href || loc.pathname.indexOf(href + "/") === 0 || (it.path === "dashboard" && (loc.pathname === "/" + slug || loc.pathname === "/" + slug + "/"));
      if (g !== prev) { nav.push(h("button", { key: "h-" + g, type: "button", className: "wnav-h", "data-wgh": g, "aria-expanded": "true", title: g }, h("span", null, g), svg(React, IC.chevD, 14))); prev = g; }
      nav.push(h(deps.NavLink, { key: it.path, to: it.path, onClick: props.onNavigate, "data-wg": g, title: collapsed ? it.label : undefined, className: "wcs-item" + (act ? " wcs-active" : "") },
        h(it.icon, { className: "wcs-ic" }), collapsed ? null : h("span", { className: "wcs-lbl" }, it.label)));
    });
    var links = (a && a.admin_links) || [];
    if (links.length) {
      nav.push(h("button", { key: "h-admin", type: "button", className: "wnav-h", "data-wgh": "Admin panel", "aria-expanded": "true", title: "Admin panel" }, h("span", null, "Admin panel"), svg(React, IC.chevD, 14)));
      links.forEach(function (l) {
        nav.push(h("a", { key: "a-" + l.key, href: l.href, target: "_blank", rel: "noopener", "data-wg": "Admin panel", className: "wcs-item", title: l.label + " (opens the admin panel; sign in with the same username and password)" },
          h("span", { className: "wcs-ic wcs-ic-svg" }, svg(React, IC.ext, 20)), collapsed ? null : h("span", { className: "wcs-lbl" }, l.label)));
      });
    }
    var name = (a && a.full_name) || u.full_name || "Coach", role = W.roleLabel();
    return h("aside", { className: "wcs-aside" + (collapsed ? " wcs-collapsed" : "") },
      h("div", { className: "wcs-top" },
        h("div", { className: "wcs-brand" },
          h("div", { className: "wcs-badge" }, h(Badge, { fallback: h(deps.Logo, { className: "wcs-badge-fb", strokeWidth: 2.5 }) })),
          collapsed ? null : h("div", { className: "wcs-brand-t" }, h("h1", null, b.short || "WCNL"), h("p", null, "Coach Portal"))),
        h("button", { type: "button", className: "wcs-tg", onClick: props.onToggle, title: props.onNavigate ? "Close menu" : (collapsed ? "Expand menu" : "Collapse menu"), "aria-label": collapsed ? "Expand menu" : "Collapse menu" },
          svg(React, collapsed ? IC.chevR : IC.chevL, 20))),
      h("nav", { className: "wcs-nav" }, nav),
      h("div", { className: "wcs-foot" },
        h("div", { className: "wcs-me" },
          h("div", { className: "wcs-av" }, initials(name)),
          collapsed ? null : h("div", { className: "wcs-me-t" }, h("p", { className: "wcs-me-n" }, name), h("p", { className: "wcs-me-r" }, role + ((a && a.team_name) || u.team_name ? " · " + ((a && a.team_name) || u.team_name) : "")))),
        h("button", { type: "button", className: "wcs-out", onClick: W.logout, title: "Log out" }, svg(React, IC.out, 16), collapsed ? null : h("span", null, "Log out"))));
  };

  // ---------- header: page title (left) ----------
  W.Title = function (p) {
    var React = p.React, h = React.createElement;
    var loc = p.useLocation(), b = W.useBrand(React);
    var label = W.pageLabel(loc.pathname, p.items);
    return h("div", { className: "wcs-title" },
      h("nav", { className: "wcs-crumbs" }, h("span", null, "Coach Portal"), h("span", null, "/"), h("span", null, p.teamName || (b.name || ""))),
      h("h1", null, label));
  };

  // ---------- header: search, season, light/dark (right) ----------
  var squad = null;
  function loadSquad() {
    if (squad) return Promise.resolve(squad);
    return fetch("/api/squad.php?action=list&team_id=" + encodeURIComponent(user().team_id || ""), { headers: { Authorization: "Bearer " + tok() } })
      .then(function (r) { return r.json(); }).then(function (j) { squad = (j && (j.data || j.players)) || []; if (!Array.isArray(squad)) squad = []; return squad; }).catch(function () { return []; });
  }
  W.Tools = function (p) {
    var React = p.React, h = React.createElement, b = W.useBrand(React);
    var q = React.useState(""), open = React.useState(false), list = React.useState([]), dk = React.useState(document.documentElement.classList.contains("dark"));
    var nav = p.useNavigate(), prm = p.useParams(), slug = prm.teamSlug;
    React.useEffect(function () {
      var f = function (e) { dk[1](!!(e && e.detail && e.detail.dark)); }; window.addEventListener("wcnl:theme", f);
      return function () { window.removeEventListener("wcnl:theme", f); };
    }, []);
    React.useEffect(function () {
      var s = q[0].trim().toLowerCase(); if (!s) { list[1]([]); return; }
      var pages = order(p.items.filter(function (i) { return W.canSee(i.path); })).filter(function (i) { return i.label.toLowerCase().indexOf(s) >= 0; })
        .map(function (i) { return { k: "p" + i.path, t: i.label, s: "Page", go: i.path }; });
      list[1](pages);
      loadSquad().then(function (sq) {
        var pl = sq.filter(function (x) { return (String(x.first_name || "") + " " + String(x.last_name || x.name || "")).toLowerCase().indexOf(s) >= 0; }).slice(0, 6)
          .map(function (x) { return { k: "s" + x.id, t: ((x.first_name || "") + " " + (x.last_name || x.name || "")).trim(), s: "Player" + (x.position ? " · " + x.position : ""), go: "squad" }; });
        list[1](pages.concat(pl));
      });
    }, [q[0]]);
    function pick(r) { open[1](false); q[1](""); nav("/" + slug + "/" + r.go); }
    function toggleDark() {
      var root = document.documentElement, d = !root.classList.contains("dark");
      root.classList.toggle("dark", d); root.classList.toggle("light", !d); root.style.colorScheme = d ? "dark" : "light"; root.setAttribute("data-wcnl-manual", "1");
      try { window.dispatchEvent(new CustomEvent("wcnl:theme", { detail: { dark: d } })); } catch (e) {}
    }
    var season = b.season ? b.season : String(new Date().getFullYear());
    return h("div", { className: "wcs-tools" },
      h("div", { className: "wcs-search" },
        h("span", { className: "wcs-search-ic" }, svg(React, IC.search, 16)),
        h("input", { type: "search", value: q[0], placeholder: "Search pages, players…", "aria-label": "Search", "data-wcnl-nosuggest": "1", autoComplete: "off",
          onChange: function (e) { q[1](e.target.value); open[1](true); }, onFocus: function () { open[1](true); loadSquad(); },
          onBlur: function () { setTimeout(function () { open[1](false); }, 150); },
          onKeyDown: function (e) { if (e.key === "Enter" && list[0][0]) pick(list[0][0]); if (e.key === "Escape") { open[1](false); e.target.blur(); } } }),
        open[0] && q[0].trim() ? h("div", { className: "wcs-results" }, list[0].length ? list[0].map(function (r) {
          return h("button", { key: r.k, type: "button", onMouseDown: function (e) { e.preventDefault(); pick(r); } }, h("b", null, r.t), h("small", null, r.s));
        }) : h("p", null, "No matches")) : null),
      h("span", { className: "wcs-season", title: "Season" }, season + " Season"),
      h("button", { type: "button", className: "wcs-iconbtn", onClick: toggleDark, title: dk[0] ? "Light mode" : "Dark mode", "aria-label": dk[0] ? "Light mode" : "Dark mode" }, svg(React, dk[0] ? IC.sun : IC.moon, 18)),
      h("span", { className: "wcs-div" }));
  };

  // account menu: replaces the old placeholder items that did nothing
  W.menuItems = function (jsx, Item) {
    var a = access || {}, u = user(), out = [];
    var team = (a.team_name || u.team_name || "").toString();
    var slug = team.toLowerCase().trim().replace(/\s+/g, "-").replace(/[^\w\-]+/g, "");
    if (slug) out.push(jsx.jsx(Item, { onClick: function () { window.open("https://team.westcnl.com/" + slug, "_blank", "noopener"); }, children: "Team website" }, "wcs-tw"));
    if ((a.admin_links || []).length) out.push(jsx.jsx(Item, { onClick: function () { window.open(a.admin_base || "https://admin.westcnl.com", "_blank", "noopener"); }, children: "Open admin panel" }, "wcs-ap"));
    return out;
  };

  // ---------- keep coaches on the pages their role allows ----------
  function guard() {
    if (!access || !access.pages) return;
    var seg = wPath().split("/").filter(Boolean);
    if (seg.length >= 2 && seg[0] !== "login" && !W.canSee(seg[1]) && /^[a-z-]+$/.test(seg[1])) {
      history.replaceState(null, "", (window.__WCNL_BASENAME || "") + "/" + seg[0] + "/dashboard"); window.dispatchEvent(new PopStateEvent("popstate"));
      toast("That page isn't part of your role. Ask the league admin to add it in Users & Roles.");
    }
  }
  function toast(msg) {
    var t = document.createElement("div"); t.className = "wcs-toast"; t.textContent = msg; document.body.appendChild(t);
    setTimeout(function () { t.style.opacity = "0"; }, 4200); setTimeout(function () { t.remove(); }, 4800);
  }
  // AI note on the AI Coach and Match Prep pages when AI is switched off in Admin > AI Settings
  function aiNote() {
    var seg = wPath().split("/").filter(Boolean)[1] || "", main = document.querySelector("main > div");
    var old = document.getElementById("wcs-ai-note");
    var show = access && access.ai && !access.ai.on && (seg === "ai-assistant" || seg === "match-prep");
    if (!show) { if (old) old.remove(); return; }
    if (!main || (old && old.parentNode === main)) return;
    if (old) old.remove();
    var n = document.createElement("div"); n.id = "wcs-ai-note"; n.className = "wcs-note";
    n.textContent = access.ai.message || "AI is switched off. The league admin can turn it on in Admin > AI Settings.";
    main.insertBefore(n, main.firstChild);
  }
  var lastPath = "";
  function onRoute() {
    if (location.pathname === lastPath) return; lastPath = location.pathname;
    guard(); setTimeout(aiNote, 300);
    if (tok() && Date.now() - aAt > 120000) loadAccess();
  }
  ["pushState", "replaceState"].forEach(function (m) { var o = history[m]; history[m] = function () { var r = o.apply(this, arguments); setTimeout(onRoute, 0); return r; }; });
  window.addEventListener("popstate", function () { setTimeout(onRoute, 0); });

  // ---------- admin look: colours, font, sidebar, header ----------
  var css = [
    "@import url('https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;500;700&display=swap');",
    ":root{--secondary:220 60% 95%;--muted:220 14% 96%;--muted-foreground:220 10% 40%;--sidebar-background:220 100% 15%;--sidebar-accent:220 100% 25%;--sidebar-border:220 100% 25%}",
    ".dark{--background:220 20% 8%;--foreground:0 0% 95%;--sidebar-background:220 100% 10%;--sidebar-accent:220 100% 20%;--sidebar-border:220 100% 15%;--accent:220 100% 40%;--destructive:0 62% 50%}",
    "html,html body,html button,html input,html select,html textarea{font-family:Roboto,system-ui,-apple-system,'Segoe UI',Arial,sans-serif}",
    ".wcs-pcrumb{display:none!important}.wcs-pcrumb+*{margin-top:0!important}.wcs-mlabel{text-transform:uppercase;letter-spacing:.04em;font-weight:500}",
    "body{background:hsl(var(--background))}",
    // sidebar
    ".wcs-aside{position:fixed;left:0;top:0;z-index:40;height:100vh;height:calc(var(--wvh,1vh)*100);width:16rem;display:flex;flex-direction:column;background:hsl(var(--sidebar-background));color:hsl(var(--sidebar-foreground));transition:width .3s}",
    ".wcs-aside.wcs-collapsed{width:72px}",
    "[role=dialog] .wcs-aside{position:relative;width:100%;height:100%}",
    ".wcs-top{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:16px;border-bottom:1px solid hsl(var(--sidebar-border))}",
    ".wcs-collapsed .wcs-top{flex-direction:column;padding:14px 8px}",
    ".wcs-brand{display:flex;align-items:center;gap:12px;min-width:0}",
    ".wcs-badge{width:40px;height:40px;border-radius:9999px;background:hsl(var(--gold,51 100% 50%));display:flex;align-items:center;justify-content:center;overflow:hidden;flex:none}",
    ".wcs-badge-img{width:100%;height:100%;object-fit:contain;background:#fff;padding:3px;border-radius:9999px}",
    ".wcs-badge-fb{width:22px;height:22px;color:hsl(var(--primary))}.dark .wcs-badge-fb{color:hsl(220 100% 20%)}",
    ".wcs-brand-t{min-width:0}.wcs-brand-t h1{margin:0;font-size:18px;line-height:1.3;font-weight:700;color:hsl(var(--sidebar-foreground));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".wcs-brand-t p{margin:0;font-size:12px;color:hsl(var(--sidebar-foreground)/.6)}",
    ".wcs-tg{all:unset;box-sizing:border-box;display:flex;padding:8px;border-radius:8px;cursor:pointer;color:hsl(var(--sidebar-foreground)/.8)}",
    ".wcs-tg:hover{background:hsl(var(--sidebar-accent));color:hsl(var(--sidebar-foreground))}.wcs-tg:focus-visible{outline:2px solid #c9a227}",
    ".wcs-nav{flex:1 1 auto;min-height:0;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:4px;scrollbar-width:thin}",
    ".wcs-item{display:flex;align-items:center;gap:12px;border-radius:.75rem;padding:12px 16px;color:hsl(var(--sidebar-foreground)/.8);transition:all .2s;font-size:14px;text-decoration:none}",
    ".wcs-item:hover{background:hsl(var(--sidebar-accent));color:hsl(var(--sidebar-foreground))}",
    ".wcs-item.wcs-active{background:hsl(var(--sidebar-accent));color:hsl(var(--sidebar-foreground));font-weight:500}",
    ".wcs-ic{width:20px;height:20px;flex:none;color:hsl(var(--sidebar-foreground)/.6);transition:color .2s;display:inline-flex}",
    ".wcs-item:hover .wcs-ic{color:hsl(var(--sidebar-foreground))}.wcs-item.wcs-active .wcs-ic{color:hsl(var(--sidebar-primary))}",
    ".wcs-lbl{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".wcs-collapsed .wcs-nav{padding:12px 8px}.wcs-collapsed .wcs-item{justify-content:center;padding:12px 0}",
    ".wcs-foot{padding:16px;border-top:1px solid hsl(var(--sidebar-border))}",
    ".wcs-collapsed .wcs-foot{padding:12px 8px;display:flex;flex-direction:column;align-items:center;gap:6px}",
    ".wcs-me{display:flex;align-items:center;gap:12px;margin-bottom:8px;min-width:0}.wcs-collapsed .wcs-me{margin:0}",
    ".wcs-av{width:40px;height:40px;flex:none;border-radius:9999px;background:hsl(var(--sidebar-accent));display:flex;align-items:center;justify-content:center;font-weight:700;font-size:15px;color:hsl(var(--sidebar-foreground))}",
    ".wcs-me-t{min-width:0}.wcs-me-n{margin:0;font-size:14px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".wcs-me-r{margin:0;font-size:12px;color:hsl(var(--sidebar-foreground)/.6);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".wcs-out{all:unset;box-sizing:border-box;width:100%;display:flex;align-items:center;gap:8px;padding:8px 16px;border-radius:.5rem;font-size:14px;font-weight:500;cursor:pointer;color:hsl(var(--sidebar-foreground)/.8)}",
    ".wcs-collapsed .wcs-out{width:auto;padding:8px}",
    ".wcs-out:hover{background:hsl(var(--sidebar-accent));color:hsl(var(--sidebar-foreground))}.wcs-out:focus-visible{outline:2px solid #c9a227}",
    // grouped headings (same as the admin sidebar)
    ".wnav-h{all:unset;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;width:100%;margin:14px 0 4px;padding:6px 12px;border-radius:8px;cursor:pointer;font:700 11px/1.2 Roboto,ui-sans-serif,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:hsl(var(--sidebar-foreground)/.55)}",
    ".wnav-h:first-child{margin-top:0}.wnav-h:hover{color:hsl(var(--sidebar-foreground)/.9);background:hsl(var(--sidebar-accent)/.5)}",
    ".wnav-h:focus-visible{outline:2px solid #c9a227;outline-offset:1px}.wnav-h svg{transition:transform .2s;flex:none}.wnav-h.has-active{color:#c9a227}",
    ".wcs-collapsed .wnav-h{margin:8px 6px 4px;padding:0;height:1px;width:auto;background:hsl(var(--sidebar-foreground)/.15);pointer-events:none}.wcs-collapsed .wnav-h>*{display:none}.wcs-collapsed .wnav-h:first-child{display:none}",
    "@media (hover:none){.wcs-item:not(.wcs-active):hover{background:transparent}}",
    // header
    "header.wcs-header{height:64px;padding-top:0;padding-bottom:0;gap:12px}",
    ".wcs-title{min-width:0}.wcs-title h1{margin:0;font-size:20px;line-height:1.25;font-weight:700;color:hsl(var(--foreground));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".wcs-crumbs{display:flex;gap:8px;font-size:12px;line-height:1.2;color:hsl(var(--muted-foreground));margin-bottom:2px;white-space:nowrap;overflow:hidden}",
    ".wcs-crumbs span:last-child{overflow:hidden;text-overflow:ellipsis}",
    ".wcs-tools{display:flex;align-items:center;gap:12px}",
    ".wcs-search{position:relative}.wcs-search-ic{position:absolute;left:12px;top:50%;transform:translateY(-50%);color:hsl(var(--muted-foreground));display:flex;pointer-events:none}",
    ".wcs-search input{width:16rem;padding:8px 14px 8px 38px;border:0;border-radius:.5rem;background:hsl(var(--muted));color:hsl(var(--foreground));font-size:14px;outline:none}",
    ".wcs-search input:focus{box-shadow:0 0 0 2px hsl(var(--primary)/.2)}",
    ".wcs-results{position:absolute;top:calc(100% + 6px);left:0;right:0;z-index:60;background:hsl(var(--popover));color:hsl(var(--popover-foreground));border:1px solid hsl(var(--border));border-radius:.75rem;box-shadow:0 10px 30px rgba(0,0,0,.12);padding:6px;max-height:320px;overflow:auto}",
    ".wcs-results button{all:unset;box-sizing:border-box;display:flex;justify-content:space-between;gap:10px;width:100%;padding:8px 10px;border-radius:8px;cursor:pointer;font-size:14px}",
    ".wcs-results button:hover,.wcs-results button:focus{background:hsl(var(--muted))}.wcs-results small{color:hsl(var(--muted-foreground));font-size:12px}.wcs-results p{margin:6px 10px;font-size:13px;color:hsl(var(--muted-foreground))}",
    ".wcs-season{display:inline-flex;align-items:center;padding:8px 16px;border-radius:.5rem;background:hsl(var(--secondary));color:hsl(var(--secondary-foreground));font-size:14px;font-weight:500;white-space:nowrap}",
    ".wcs-iconbtn{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:.5rem;cursor:pointer;color:hsl(var(--muted-foreground))}",
    ".wcs-iconbtn:hover{background:hsl(var(--muted));color:hsl(var(--foreground))}.wcs-iconbtn:focus-visible{outline:2px solid hsl(var(--ring))}",
    ".wcs-div{width:1px;height:32px;background:hsl(var(--border))}",
    "header.wcs-header .wcs-avatar{width:40px;height:40px}header.wcs-header .wcs-avatar>*{background:hsl(var(--primary));color:hsl(var(--primary-foreground));font-weight:700}",
    ".dark header.wcs-header .wcs-avatar>*{background:hsl(220 100% 30%);color:#fff}",
    "@media (max-width:1279px){.wcs-search input{width:12rem}}",
    "@media (max-width:1023px){.wcs-search,.wcs-div{display:none}}",
    "@media (max-width:767px){.wcs-season{display:none}.wcs-title h1{font-size:17px}.wcs-crumbs{display:none}.wcs-tools{gap:4px}}",
    // sign-in page
    ".wcs-login-badge{width:64px;height:64px;border-radius:9999px;overflow:hidden;display:flex;align-items:center;justify-content:center}",
    ".wcs-login-badge .wcs-badge-img{padding:4px;box-shadow:0 0 0 2px hsl(var(--primary))}",
    // notes
    ".wcs-note{margin:0 0 16px;padding:12px 16px;border-radius:.75rem;border:1px solid #c9a227;background:rgba(201,162,39,.1);color:hsl(var(--foreground));font-size:14px}",
    ".wcs-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9999;max-width:92vw;padding:12px 18px;border-radius:12px;background:#0a1f44;color:#fff;border:1px solid #c9a227;font-size:14px;box-shadow:0 10px 30px rgba(0,0,0,.25);transition:opacity .5s}"
  ].join("\n");
  var st = document.createElement("style"); st.id = "wcnl-coach-shell"; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  applyHead(); loadBrand(); if (tok()) loadAccess();
  document.addEventListener("visibilitychange", function () { if (!document.hidden && tok() && Date.now() - aAt > 60000) { loadAccess(); loadBrand(); } });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", onRoute); else onRoute();
})();
