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

  /** Called from the patched bundles: __wcnlTL(jsxRuntime, value) */
  function teamLink(J, value) {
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
  window.WCNL = window.WCNL || {};
  window.WCNL.slugify = slugify;
  window.WCNL.teamPortalUrl = portalUrl;

  var css = ".wcnl-team-link{color:inherit;text-decoration:none;cursor:pointer;border-radius:2px;transition:color .15s}" +
    ".wcnl-team-link:hover,.wcnl-team-link:focus-visible{text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:2px}" +
    ".wcnl-team-link:focus-visible{outline:2px solid currentColor;outline-offset:2px}" +
    ".wcnl-team-fav{font-weight:700}.wcnl-team-fav::after{content:\" \\2605\";color:#f5b301;font-size:.85em}";
  var st = document.createElement("style");
  st.setAttribute("data-wcnl", "team-links");
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);
})();
