/*!
 * WCNL team links (added 2026-12-13)
 * Turns team names rendered by the portals into links to that team's public portal.
 * Config (optional, set before this script loads):
 *   window.WNCL_CONFIG.TEAM_PORTAL_BASE  e.g. "https://team.westcnl.com"   (default)
 *   window.WNCL_CONFIG.TEAM_LINK_NEW_TAB true|false  (default: true unless already on the team portal)
 */
(function () {
  var cfg = (window.WNCL_CONFIG = window.WNCL_CONFIG || {});
  var SKIP = { "": 1, tbd: 1, tbc: 1, "n/a": 1, "no team": 1, unassigned: 1, bye: 1, "-": 1 };

  function slugify(v) {
    return String(v).toLowerCase().trim()
      .replace(/\s+/g, "-").replace(/[^\w\-]+/g, "")
      .replace(/\-\-+/g, "-").replace(/^-+/, "").replace(/-+$/, "");
  }
  function base() {
    var b = cfg.TEAM_PORTAL_BASE || "https://team.westcnl.com";
    return String(b).replace(/\/+$/, "");
  }
  function portalUrl(name) { return base() + "/" + slugify(name); }
  function sameSite() {
    try { return new URL(base(), location.href).host === location.host; } catch (e) { return false; }
  }
  function followed() {
    try { return localStorage.getItem("wcnl:followTeam") || ""; } catch (e) { return ""; }
  }

  // ---------- team logo avatars (logo, or initials when there is none); clicking opens the team portal ----------
  var logoMap = null, logoReq = null, taTimer = null;
  function initials(n) {
    var w = String(n || "").replace(/\b(fc|f\.c\.|sc|afc)\b/gi, " ").split(/\s+/).filter(Boolean);
    return (w.length > 1 ? w[0].charAt(0) + w[1].charAt(0) : (w[0] || "?").slice(0, 2)).toUpperCase();
  }
  function logoUrl(u) {
    u = String(u || "").trim(); if (!u) return "";
    if (typeof window.__wcnlLogoUrl === "function") { try { return window.__wcnlLogoUrl(u) || ""; } catch (e) {} }
    return u;
  }
  function loadLogos() {
    if (logoReq) return logoReq;
    var b = ["/api", "/public-portal/api"], m = cfg.MAIN_SITE_BASE ? String(cfg.MAIN_SITE_BASE).replace(/\/+$/, "") + "/api" : "";
    if (m) b.push(m);
    logoReq = (function next(i) {
      if (i >= b.length) return Promise.resolve([]);
      return fetch(b[i] + "/team_logos.php", { headers: { Accept: "application/json" } })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) { if (!j || !Array.isArray(j.data)) throw 0; return j.data; })
        .catch(function () { return next(i + 1); });
    })(0).then(function (rows) {
      logoMap = {};
      rows.forEach(function (t) { if (t && t.name && t.logo) logoMap[slugify(t.name)] = logoUrl(t.logo); });
      fillLogos();
    });
    return logoReq;
  }
  function fillOne(el) {
    var url = el.getAttribute("data-logo") || "";
    if (!url && logoMap) url = logoMap[el.getAttribute("data-wcnl-team") || ""] || "";
    if (!url && !logoMap) { loadLogos(); return; }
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
  function fillLogos() { taTimer = null; var a = document.querySelectorAll(".wcnl-ta"); for (var i = 0; i < a.length; i++) fillOne(a[i]); }
  function queueFill() { if (!taTimer) taTimer = setTimeout(fillLogos, 30); }
  new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      if (m.type === "attributes") { queueFill(); return; }
      for (var j = 0; j < m.addedNodes.length; j++) { var n = m.addedNodes[j]; if (n.nodeType === 1 && (n.classList.contains("wcnl-ta") || n.querySelector(".wcnl-ta"))) { queueFill(); return; } }
    }
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-wcnl-team", "data-logo"] });

  function taProps(name, logo, size) {
    var slug = slugify(name), px = size === "fill" ? null : (+size || 22);
    var newTab = cfg.TEAM_LINK_NEW_TAB != null ? !!cfg.TEAM_LINK_NEW_TAB : !sameSite();
    var p = { href: portalUrl(name), className: "wcnl-ta" + (px ? "" : " wcnl-ta-fill"), title: "Open the " + name + " team portal",
      "aria-label": name + " team portal", "data-wcnl-team": slug, "data-ini": initials(name), "data-logo": logo && typeof logo === "string" ? logoUrl(logo) : "" };
    if (px) p.style = { width: px + "px", height: px + "px", fontSize: Math.max(8, Math.round(px * 0.4)) + "px" };
    if (newTab) { p.target = "_blank"; p.rel = "noopener noreferrer"; }
    return p;
  }
  /** Linked team logo avatar: __wcnlTA(jsxRuntime, teamName, logoUrl, sizePx | "fill") */
  function teamAvatar(J, name, logo, size) {
    if (typeof name !== "string" || !J || !J.jsx || SKIP[name.trim().toLowerCase()] || !slugify(name)) return null;
    var p = taProps(name.trim(), logo, size);
    p.onClick = function (e) { e.stopPropagation(); };
    return J.jsx("a", p);
  }
  /** Plain-DOM version for the add-on scripts. */
  function teamAvatarEl(name, logo, size) {
    if (!name || SKIP[String(name).trim().toLowerCase()]) return document.createElement("span");
    var p = taProps(String(name).trim(), logo, size), a = document.createElement("a");
    a.href = p.href; a.className = p.className; a.title = p.title; a.setAttribute("aria-label", p["aria-label"]);
    a.setAttribute("data-wcnl-team", p["data-wcnl-team"]); a.setAttribute("data-ini", p["data-ini"]); a.setAttribute("data-logo", p["data-logo"]);
    if (p.style) { a.style.width = p.style.width; a.style.height = p.style.height; a.style.fontSize = p.style.fontSize; }
    if (p.target) { a.target = p.target; a.rel = p.rel; }
    a.addEventListener("click", function (e) { e.stopPropagation(); });
    queueFill(); return a;
  }

  /** Called from the patched bundles: __wcnlTL(jsxRuntime, value[, opts])
   *  opts false = name link only (a logo is already shown next to it); {logo, size} = logo avatar options. */
  function teamLink(J, value, opts) {
    var nameLink = nameOnly(J, value);
    if (opts === false || nameLink === value || !J.jsxs) return nameLink;
    var o = opts || {};
    return J.jsxs("span", { className: "wcnl-tl", children: [teamAvatar(J, value.trim(), o.logo, o.size || 22), nameLink] });
  }
  function nameOnly(J, value) {
    if (typeof value !== "string" || !J || !J.jsx) return value;
    var name = value.trim();
    if (SKIP[name.toLowerCase()]) return value;
    var slug = slugify(name);
    if (!slug) return value;
    var newTab = cfg.TEAM_LINK_NEW_TAB != null ? !!cfg.TEAM_LINK_NEW_TAB : !sameSite();
    var cls = "wcnl-team-link" + (followed() === slug ? " wcnl-team-fav" : "");
    var props = {
      href: portalUrl(name),
      className: cls,
      title: "Open the " + name + " team portal",
      "data-wcnl-team": slug,
      onClick: function (e) { e.stopPropagation(); },
      children: value
    };
    if (newTab) { props.target = "_blank"; props.rel = "noopener noreferrer"; }
    return J.jsx("a", props);
  }

  window.__wcnlTL = teamLink;
  window.__wcnlTA = teamAvatar;
  window.WCNL = window.WCNL || {};
  window.WCNL.slugify = slugify;
  window.WCNL.teamPortalUrl = portalUrl;
  window.WCNL.teamAvatarEl = teamAvatarEl;

  var css = ".wcnl-team-link{color:inherit;text-decoration:none;cursor:pointer;border-radius:2px;transition:color .15s}" +
    ".wcnl-team-link:hover,.wcnl-team-link:focus-visible{text-decoration:none;text-underline-offset:3px;text-decoration-thickness:2px}" +
    ".wcnl-team-link:focus-visible{outline:2px solid currentColor;outline-offset:2px}" +
    ".wcnl-team-fav{font-weight:700}.wcnl-team-fav::after{content:\" \\2605\";color:#f5b301;font-size:.85em}" +
    ".wcnl-tl{display:inline-flex;align-items:center;gap:.4em;max-width:100%;vertical-align:middle}.wcnl-tl>.wcnl-team-link{min-width:0;overflow:hidden;text-overflow:ellipsis}" +
    ".wcnl-ta{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none;border-radius:999px;overflow:hidden;vertical-align:middle;text-decoration:none!important;" +
    "background:linear-gradient(135deg,#0a1f44,#1d3d7a);color:#e9c84a;font-weight:700;line-height:1;letter-spacing:.02em;cursor:pointer;box-shadow:0 0 0 1px rgba(201,162,39,.55);transition:transform .15s,box-shadow .15s}" +
    ".wcnl-ta::before{content:attr(data-ini)}.wcnl-ta.has-img::before{content:none}.wcnl-ta.has-img{background:#fff}" +
    ".wcnl-ta img{position:absolute;inset:8%;width:84%;height:84%;object-fit:contain;opacity:0;transition:opacity .2s}.wcnl-ta.has-img img{opacity:1}" +
    ".wcnl-ta:hover,.wcnl-ta:focus-visible{transform:scale(1.08);box-shadow:0 0 0 2px #c9a227}" +
    ".wcnl-ta-fill{width:100%;height:100%;font-size:clamp(11px,34%,28px);box-shadow:none}" +
    "html.dark .wcnl-ta{background:linear-gradient(135deg,#132a55,#21457f)}html.dark .wcnl-ta.has-img{background:#f8fafc}";
  var st = document.createElement("style");
  st.setAttribute("data-wcnl", "team-links");
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);
})();
