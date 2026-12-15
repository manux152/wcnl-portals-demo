/*!
 * WCNL admin brand (added 2026-12-15, Update 61).
 * The admin logo (sidebar, login page, browser tab icon) is the website's own logo from
 * Public Portal Settings, so changing the website logo changes it everywhere in the admin too.
 * Also remembers the collapsed sidebar and lets the page fill the space (html.wcnl-sb-collapsed).
 */
(function () {
  var W = (window.WCNL = window.WCNL || {});
  var state = { logo: "", favicon: "", name: "", short: "" }, subs = [], loading = null;
  function media(u) { return W.mediaUrl ? W.mediaUrl(u || "") : (u || ""); }
  function emit() { subs.slice().forEach(function (f) { try { f(state); } catch (e) {} }); setFavicon(); }
  function setFavicon() {
    var href = state.favicon || state.logo; if (!href) return;
    var l = document.querySelector('link[rel~="icon"][data-wcnl]');
    if (!l) { [].forEach.call(document.querySelectorAll('link[rel~="icon"]'), function (n) { n.parentNode.removeChild(n); }); l = document.createElement("link"); l.rel = "icon"; l.setAttribute("data-wcnl", "1"); document.head.appendChild(l); }
    if (l.getAttribute("href") !== href) l.href = href;
  }
  function load() {
    if (loading) return loading;
    var hdr = {}; try { var t = localStorage.getItem("admin_auth_token"); if (t) hdr.Authorization = "Bearer " + t; } catch (e) {}
    var a = fetch("/api/public_portal.php?action=get_settings", { headers: hdr, cache: "no-store" }).then(function (r) { return r.json(); }).catch(function () { return {}; });
    var b = fetch("/api/site_extras.php?public=1", { cache: "no-store" }).then(function (r) { return r.json(); }).catch(function () { return {}; });
    loading = Promise.all([a, b]).then(function (res) {
      var s = (res[0] && res[0].data) || {}, br = (res[1] && res[1].data && res[1].data.branding) || {};
      state = { logo: media(s.logo_url || br.logo_url || ""), favicon: media(s.favicon_url || ""), name: br.site_name || s.league_name || "Western Conference", short: br.short_name || "" };
      loading = null; emit(); return state;
    });
    return loading;
  }
  W.adminBrand = function () { return state; };
  W.refreshAdminBrand = load;
  // Saving Public Portal Settings or Site & Assistant: refresh the logo straight away.
  var of = window.fetch;
  if (of && !of.__wcnlBrand) {
    window.fetch = function (u) {
      var p = of.apply(this, arguments), url = typeof u === "string" ? u : (u && u.url) || "";
      var init = arguments[1], m = (init && init.method) || (u && u.method) || "GET";
      if (String(m).toUpperCase() !== "GET" && /public_portal\.php|site_extras\.php/.test(url)) p.then(function (r) { if (r && r.ok) setTimeout(load, 400); }).catch(function () {});
      return p;
    };
    window.fetch.__wcnlBrand = true;
  }

  var LogoC = null;
  window.__wcnlAdminLogoC = function (React, J) {
    if (LogoC) return LogoC;
    LogoC = function WcnlAdminLogo(props) {
      var st = React.useState(state), s = st[0], set = st[1];
      var er = React.useState(false), bad = er[0], setBad = er[1];
      React.useEffect(function () { var f = function (n) { set(n); setBad(false); }; subs.push(f); if (!state.logo && !loading) load(); return function () { subs.splice(subs.indexOf(f), 1); }; }, []);
      if (!s.logo || bad) return props.fallback || null;
      return J.jsx("img", { src: s.logo, alt: (s.name || "League") + " logo", className: "wcnl-admin-logo" + (props.big ? " big" : ""), onError: function () { setBad(true); } });
    };
    return LogoC;
  };
  var NameC = null;
  window.__wcnlAdminNameC = function (React, J) {
    if (NameC) return NameC;
    NameC = function WcnlAdminName(props) {
      var st = React.useState(state), s = st[0], set = st[1];
      React.useEffect(function () { subs.push(set); if (!state.name && !loading) load(); return function () { subs.splice(subs.indexOf(set), 1); }; }, []);
      return J.jsx(React.Fragment, { children: (s.name || props.def || "") + (props.suffix || "") });
    };
    return NameC;
  };

  var css = document.createElement("style"); css.setAttribute("data-wcnl", "admin-brand");
  css.textContent = [
    "img.wcnl-admin-logo{width:100%;height:100%;object-fit:contain;border-radius:50%;background:#fff;padding:3px;box-sizing:border-box;display:block}",
    "img.wcnl-admin-logo.big{width:64px;height:64px;padding:5px}",
    // collapsed sidebar: let the page use the freed space (sidebar is w-20 = 5rem)
    "@media (min-width:1024px){html.wcnl-sb-collapsed .lg\\:ml-64{margin-left:5rem!important}}"
  ].join("\n");
  (document.head || document.documentElement).appendChild(css);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load); else load();
})();
