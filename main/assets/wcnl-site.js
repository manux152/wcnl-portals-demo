/*!
 * WCNL site helpers (added 2026-12-13). Load before the app bundle on every portal.
 *  - Site name from admin settings ("Western Conference" by default), replacing old hard-coded names
 *  - __wcnlRank: auto-ranks standings (points, goal difference, goals scored, wins; A-Z if no games played)
 *  - __wcnlLogo: team logo with initials fallback
 *  - __wcnlPL:   player name -> player page link
 *  - __wcnlPA:   player avatar (photo, initials fallback); WCNL.avatarEl for plain DOM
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
    order.forEach(function (k) { var d = k.split("|").slice(1).join("|"); knownLevels[d] = guessLevel(d); });
    order.sort(function (a, b) { return guessLevel(a.split("|").slice(1).join("|")) - guessLevel(b.split("|").slice(1).join("|")); });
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

  // ---------- league table zones (promotion / relegation colour bars) ----------
  // Settings: site_extras "zones" = { divisions: { "<division name>": { level: 1, zones: [{label, color, from: "top"|"bottom", count}] } } }
  // Without settings: the top level gets top 4 blue + bottom 3 red; middle levels get promotion (green),
  // play-offs (amber) and relegation (red); the lowest level gets promotion and play-offs only.
  var ZC = { blue: "#2563eb", green: "#16a34a", amber: "#f59e0b", red: "#dc2626" };
  var zoneCfg = null; try { zoneCfg = JSON.parse(localStorage.getItem("wcnl:zones") || "null"); } catch (e) {}
  function divName(t) { return String((t && (t.division || t.division_name)) || "").trim(); }
  function groupKey(t) { return (t && (t.group || "")) + "|" + divName(t); }
  function cfgFor(d) { var all = (zoneCfg && zoneCfg.divisions) || {}; return all[d] || all[d.toLowerCase()] || null; }
  function guessLevel(d) {
    var c = cfgFor(d); if (c && +c.level) return +c.level;
    var n = d.toLowerCase();
    if (!n || /premier|super|elite|top|national|championship/.test(n)) return 1;
    var m = n.match(/\b(one|two|three|four|five|1|2|3|4|5)\b/); if (!m) return 1;
    return ({ one: 1, two: 2, three: 3, four: 4, five: 5 }[m[1]] || +m[1]) + 1;
  }
  var knownLevels = {};
  function maxLevel() { var m = 1; for (var k in knownLevels) m = Math.max(m, knownLevels[k]); if (zoneCfg && zoneCfg.divisions) for (var d in zoneCfg.divisions) m = Math.max(m, +zoneCfg.divisions[d].level || 1); return m; }
  function zonesFor(d) {
    var c = cfgFor(d); if (c && Array.isArray(c.zones)) return c.zones;
    return autoZones(d);
  }
  function autoZones(d, lvIn) {
    var lv = lvIn || guessLevel(d), max = maxLevel();
    if (lv <= 1) return [{ label: "Top four", color: ZC.blue, from: "top", count: 4 }].concat(max > 1 ? [{ label: "Relegation", color: ZC.red, from: "bottom", count: 3 }] : []);
    var z = [{ label: "Promotion", color: ZC.green, from: "top", count: 2 }, { label: "Promotion play-offs", color: ZC.amber, from: "top", count: 4, after: 2 }];
    if (lv < max) z.push({ label: "Relegation", color: ZC.red, from: "bottom", count: 3 });
    return z;
  }
  function zoneOf(row, size) {
    var pos = +row.position || 0; if (!pos || !size) return null;
    var z = zonesFor(divName(row)), topUsed = 0;
    for (var i = 0; i < z.length; i++) {
      var c = Math.max(0, +z[i].count || 0);
      if (z[i].from === "bottom") { if (pos > size - c) return z[i]; }
      else { var start = z[i].after != null ? +z[i].after : topUsed; if (pos > start && pos <= start + c) return z[i]; topUsed = Math.max(topUsed, start + c); }
    }
    return null;
  }
  function sizeOf(row, list) {
    if (typeof list === "number") return list;
    var k = groupKey(row); return (list || []).filter(function (t) { return groupKey(t) === k; }).length;
  }
  /** Style for the position cell / row: a coloured bar on the left. */
  window.__wcnlZone = function (row, list) {
    var z = zoneOf(row, sizeOf(row, list)); if (!z) return { boxShadow: "inset 4px 0 0 transparent" };
    return { boxShadow: "inset 4px 0 0 " + z.color };
  };
  /** For the admin settings page: automatic zones for a list of division names. */
  W.zoneDefaults = function (names) {
    (names || []).forEach(function (n) { knownLevels[n] = guessLevel(n); });
    var o = {}; (names || []).forEach(function (n) { var lv = guessLevel(n); o[n] = { level: lv, zones: autoZones(n, lv) }; }); return o;
  };
  W.zoneAuto = autoZones;
  W.setZoneConfig = function (c) { zoneCfg = c; try { localStorage.setItem("wcnl:zones", JSON.stringify(c)); } catch (e) {} };
  W.zoneOf = function (row, list) { return zoneOf(row, sizeOf(row, list)); };
  /** Legend under a table. */
  window.__wcnlZoneLegend = function (J, list) {
    var rows = list || []; if (!rows.length || !J) return null;
    var d = divName(rows[0]), seen = {}, items = [];
    zonesFor(d).forEach(function (z) { if (!seen[z.label + z.color] && (+z.count || 0) > 0) { seen[z.label + z.color] = 1;
      items.push(J.jsxs("span", { style: { display: "inline-flex", alignItems: "center", gap: "6px", marginRight: "16px", whiteSpace: "nowrap" },
        children: [J.jsx("i", { style: { width: "12px", height: "12px", borderRadius: "3px", background: z.color, display: "inline-block" } }), z.label] }, z.label + z.color)); } });
    if (!items.length) return null;
    return J.jsx("div", { className: "wcnl-zone-legend", style: { display: "flex", flexWrap: "wrap", rowGap: "6px", padding: "10px 16px", fontSize: "12px", color: "hsl(var(--muted-foreground, 220 9% 46%))", borderTop: "1px solid hsl(var(--border, 220 13% 91%))" }, children: items });
  };
  /** The top-level division only, ranked (used by the home page League Table). */
  window.__wcnlTopLeague = function (list) {
    var r = rank(list || []); if (!Array.isArray(r) || !r.length) return r;
    var best = null; r.forEach(function (t) { var lv = guessLevel(divName(t)); if (best == null || lv < best) best = lv; });
    var first = r.filter(function (t) { return guessLevel(divName(t)) === best; });
    var k = groupKey(first[0]); return first.filter(function (t) { return groupKey(t) === k; });
  };
  W.extrasReady.then(function (d) { if (d && d.zones) { zoneCfg = d.zones; try { localStorage.setItem("wcnl:zones", JSON.stringify(d.zones)); } catch (e) {} } });

  // ---------- any broken logo / avatar image: show initials instead of the browser's broken-image + alt text ----------
  document.addEventListener("error", function (e) {
    var img = e.target;
    if (!img || img.tagName !== "IMG" || img.getAttribute("data-wcnl-fallback")) return;
    var box = img.parentNode, r = img.getBoundingClientRect();
    var small = (r.width && r.width <= 120) || /rounded-full|avatar|logo/i.test((box && box.className && String(box.className)) || "") || /logo|avatar|badge/i.test(img.className || "");
    if (!small || !box) return;
    img.setAttribute("data-wcnl-fallback", "1");
    var label = (img.getAttribute("alt") || "").trim();
    var txt = label ? label.replace(/\b(logo|fc|f\.c\.)\b/gi, " ").split(/\s+/).filter(Boolean).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase() : "";
    var span = document.createElement("span");
    span.className = "wcnl-img-fallback"; span.textContent = txt; span.setAttribute("aria-label", label || "");
    span.style.cssText = "display:flex;align-items:center;justify-content:center;width:100%;height:100%;font-weight:700;font-size:" + Math.max(10, Math.round((r.height || 40) * 0.38)) + "px;line-height:1;letter-spacing:.02em;color:inherit";
    img.style.display = "none"; img.insertAdjacentElement("afterend", span);
  }, true);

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

  // ---------- player avatars (photo, or initials when there is none) ----------
  // React side: __wcnlPA(J, name, id, photo, size) renders an empty span; photos are filled in below,
  // looked up by player id (or name) from player_profile.php?action=list when not passed in.
  var photoMap = null, photoReq = null, paTimer = null;
  function photoBases() {
    var b = ["/api", "/public-portal/api"], m = mainBase();
    if (m) b.push(m + "/api");
    return b;
  }
  function loadPhotos() {
    if (photoReq) return photoReq;
    var list = photoBases();
    photoReq = (function next(i) {
      if (i >= list.length) return Promise.resolve([]);
      return fetch(list[i] + "/player_profile.php?action=list", { headers: { Accept: "application/json" } })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) { if (!j || !Array.isArray(j.data)) throw 0; return j.data; })
        .catch(function () { return next(i + 1); });
    })(0).then(function (rows) {
      photoMap = { id: {}, name: {} };
      rows.forEach(function (p) { if (!p || !p.photo) return; var u = absPhoto(p.photo, list); photoMap.id[p.id] = u; if (p.name) photoMap.name[String(p.name).toLowerCase().trim()] = u; });
      fillAvatars();
    });
    return photoReq;
  }
  function absPhoto(u) { return String(u || ""); } // /api/wcnl_media.php works on every portal (shared database)
  function fillOne(el) {
    var url = el.getAttribute("data-photo") || "";
    if (!url && photoMap) { var id = el.getAttribute("data-pid"), nm = (el.getAttribute("data-pname") || "").toLowerCase().trim(); url = (id && photoMap.id[id]) || photoMap.name[nm] || ""; }
    if (!url && !photoMap) { loadPhotos(); return; }
    if ((el.getAttribute("data-src") || "") === url && (el.querySelector("img") || !url)) return;
    el.setAttribute("data-src", url);
    var old = el.querySelector("img"); if (old) old.remove();
    el.classList.remove("has-img");
    if (!url) return;
    var img = document.createElement("img");
    img.alt = ""; img.loading = "lazy"; img.decoding = "async"; img.setAttribute("data-wcnl-fallback", "1");
    img.onload = function () { el.classList.add("has-img"); };
    img.onerror = function () { img.remove(); el.classList.remove("has-img"); };
    img.src = url; el.appendChild(img);
  }
  function fillAvatars() { paTimer = null; var a = document.querySelectorAll(".wcnl-pa"); for (var i = 0; i < a.length; i++) fillOne(a[i]); }
  function queueFill() { if (!paTimer) paTimer = setTimeout(fillAvatars, 30); }
  function startAvatarWatch() {
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i];
        if (m.type === "attributes") { queueFill(); return; }
        for (var j = 0; j < m.addedNodes.length; j++) { var n = m.addedNodes[j]; if (n.nodeType === 1 && (n.classList.contains("wcnl-pa") || n.querySelector(".wcnl-pa"))) { queueFill(); return; } }
      }
    }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-pid", "data-photo", "data-pname"] });
  }
  if (document.documentElement) startAvatarWatch();
  function paProps(nm, id, photo, size) {
    var px = size === "fill" ? null : (+size || 40);
    return { cls: "wcnl-pa" + (px ? "" : " wcnl-pa-fill"), ini: initials(nm), pid: id != null ? String(id) : "", pname: String(nm || ""),
      photo: photo && typeof photo === "string" ? photo : "", style: px ? { width: px + "px", height: px + "px", fontSize: Math.max(10, Math.round(px * 0.38)) + "px" } : null };
  }
  window.__wcnlPA = function (J, nm, id, photo, size) {
    var p = paProps(nm, id, photo, size);
    if (!J || !J.jsx) return null;
    return J.jsx("span", { className: p.cls, "data-ini": p.ini, "data-pid": p.pid, "data-pname": p.pname, "data-photo": p.photo, "aria-hidden": "true", style: p.style || undefined });
  };
  W.avatarEl = function (nm, id, photo, size) {
    var p = paProps(nm, id, photo, size), s = document.createElement("span");
    s.className = p.cls; s.setAttribute("data-ini", p.ini); s.setAttribute("data-pid", p.pid); s.setAttribute("data-pname", p.pname); s.setAttribute("data-photo", p.photo); s.setAttribute("aria-hidden", "true");
    if (p.style) { s.style.width = p.style.width; s.style.height = p.style.height; s.style.fontSize = p.style.fontSize; }
    queueFill(); return s;
  };

  var st = document.createElement("style");
  st.setAttribute("data-wcnl", "site");
  st.textContent = ".wcnl-player-link{color:inherit;text-decoration:none;cursor:pointer}.wcnl-player-link:hover,.wcnl-player-link:focus-visible{text-decoration:none;text-underline-offset:3px;text-decoration-thickness:2px}"
    + ".wcnl-pa{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none;border-radius:999px;overflow:hidden;vertical-align:middle;background:linear-gradient(135deg,#0a1f44,#1d3d7a);color:#e9c84a;font-weight:700;line-height:1;letter-spacing:.02em;box-shadow:0 0 0 2px rgba(201,162,39,.55);font-family:inherit}"
    + ".wcnl-pa::before{content:attr(data-ini)}.wcnl-pa.has-img::before{content:none}"
    + ".wcnl-pa img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .2s;background:#fff}.wcnl-pa.has-img img{opacity:1}"
    + ".wcnl-pa-fill{width:100%;height:100%;font-size:clamp(14px,30%,40px)}"
    + ".wcnl-pa-row{display:flex;align-items:center;gap:10px;min-width:0}.wcnl-pa-row>*:last-child{min-width:0}"
    + "html.dark .wcnl-pa{background:linear-gradient(135deg,#132a55,#21457f);box-shadow:0 0 0 2px rgba(201,162,39,.6)}";
  (document.head || document.documentElement).appendChild(st);
})();
