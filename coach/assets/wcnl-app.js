/*!
 * WCNL app (added 2026-12-16, Update 73): installable app + offline mode on every portal.
 *  - Registers /sw.js (offline support) unless "Offline mode" is switched off in admin Site & Assistant > App & offline.
 *  - Install card: Android / desktop Chrome / Edge use the browser's install prompt; iPhone and iPad get
 *    "Share > Add to Home Screen" steps. "Not now" hides it for 30 days. WCNL.installApp() opens it any time,
 *    and public footers get a "Get the app" button.
 *  - Offline pill: says when you're offline and how old the saved information is; "Back online" when it returns.
 *  - "New version ready" toast when the site is updated (Refresh activates it).
 *  - Admin and coach portals: saved data is wiped from the device when you sign out.
 * Settings: site_extras "app" {name, short_name, install_prompt, offline}. Prefix: wpa-.
 */
(function () {
  if (window.__wcnlApp) return; window.__wcnlApp = 1;
  var cfg = window.WNCL_CONFIG || {};
  var me = document.currentScript;
  var PORTAL = (me && me.getAttribute("data-portal")) || cfg.PORTAL || "main";
  var TOKEN_KEY = { admin: "admin_auth_token", coach: "coach_auth_token" }[PORTAL];
  var LS = "wcnl:app:" + PORTAL;
  var nav = navigator, ua = nav.userAgent || "";
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
  var standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || nav.standalone === true;
  if (standalone) document.documentElement.classList.add("wcnl-standalone");

  function get(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var S = get(LS + ":settings", {}) || {};
  function setting(k) { return S[k] !== false; } // install_prompt, offline: on unless switched off

  function brandName() {
    try { if (window.WCNL && WCNL.brand) { var b = WCNL.brand(); if (b && b.site_name) return b.site_name; } } catch (e) {}
    var b2 = get("wcnl:brand", null); return (b2 && b2.site_name) || "Western Conference";
  }
  function appName() {
    if (PORTAL === "team" && window.__wcnlTeamName) return window.__wcnlTeamName;
    if (S.name) return S.name + (PORTAL === "admin" ? " Admin" : PORTAL === "coach" ? " Coach" : "");
    return brandName() + (PORTAL === "admin" ? " Admin" : PORTAL === "coach" ? " Coach" : "");
  }

  // ---------- styles ----------
  var css = [
    ".wpa-card{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:2147482000;width:380px;max-width:calc(100% - 24px);box-sizing:border-box;",
    "background:#0a1f44;color:#fff;border:1px solid #c9a227;border-radius:14px;box-shadow:0 12px 32px rgba(0,0,0,.28);padding:14px 14px 12px;display:grid;grid-template-columns:48px minmax(0,1fr);gap:4px 12px;",
    "font:14px/1.45 Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;transform:translateY(16px);opacity:0;transition:transform .25s ease,opacity .25s ease}",
    ".wpa-card.wpa-in{transform:none;opacity:1}",
    ".wpa-card img{width:48px;height:48px;border-radius:11px;grid-row:span 2;align-self:start;background:#0a1f44}",
    ".wpa-card strong{font-size:15px;font-weight:700;display:block;min-width:0;overflow-wrap:anywhere}",
    ".wpa-card p{margin:0;color:#dbe3f1;font-size:13.5px;min-width:0}",
    ".wpa-card .wpa-ios{display:inline-block;width:16px;height:16px;vertical-align:-3px;margin:0 2px}",
    ".wpa-btns{grid-column:1/-1;display:flex;gap:8px;justify-content:flex-end;margin-top:8px;flex-wrap:wrap}",
    ".wpa-btn{appearance:none;border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff;border-radius:9px;padding:8px 14px;font:600 14px/1 inherit;font-family:inherit;cursor:pointer;min-height:38px}",
    ".wpa-btn.wpa-main{background:#c9a227;border-color:#c9a227;color:#0a1f44}",
    ".wpa-btn:focus-visible{outline:2px solid #fff;outline-offset:2px}",
    ".wpa-x{position:absolute;top:6px;right:8px;background:none;border:0;color:#cbd5e1;font-size:20px;line-height:1;cursor:pointer;padding:4px 6px}",
    ".wpa-pill{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));transform:translate(-50%,20px);opacity:0;z-index:2147481000;pointer-events:none;",
    "max-width:calc(100% - 120px);box-sizing:border-box;background:#1f2937;color:#fff;border-radius:999px;padding:8px 14px;font:600 13px/1.3 Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;",
    "box-shadow:0 6px 20px rgba(0,0,0,.25);display:flex;align-items:center;gap:8px;transition:transform .25s ease,opacity .25s ease;text-align:left}",
    ".wpa-pill.wpa-in{transform:translate(-50%,0);opacity:1}",
    ".wpa-pill.wpa-ok{background:#15803d}.wpa-pill.wpa-act{pointer-events:auto}",
    ".wpa-pill svg{flex:0 0 auto;width:16px;height:16px}",
    ".wpa-pill button{pointer-events:auto;background:#c9a227;color:#0a1f44;border:0;border-radius:999px;padding:5px 11px;font:700 13px/1 inherit;font-family:inherit;cursor:pointer;margin-left:4px}",
    ".wpa-foot{display:flex;justify-content:center;padding:10px 12px 14px}",
    ".wpa-foot button{display:inline-flex;align-items:center;gap:8px;background:transparent;color:inherit;border:1px solid currentColor;border-radius:999px;padding:7px 14px;font:600 13px/1 inherit;font-family:inherit;cursor:pointer;opacity:.9}",
    ".wpa-foot svg{width:16px;height:16px}",
    "html.dark .wpa-card{background:#0b1730;box-shadow:0 12px 32px rgba(0,0,0,.6)}html.dark .wpa-pill{background:#334155}html.dark .wpa-pill.wpa-ok{background:#166534}",
    "@media (max-width:640px){.wpa-card{left:10px;right:10px;width:auto;max-width:none}.wpa-pill{max-width:calc(100% - 24px)}}",
    "@media (prefers-reduced-motion:reduce){.wpa-card,.wpa-pill{transition:none}}"
  ].join("");
  function addCss() { if (document.getElementById("wpa-css")) return; var s = document.createElement("style"); s.id = "wpa-css"; s.textContent = css; document.head.appendChild(s); }

  var ICON = {
    off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 2l20 20"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M2 8.8a15 15 0 0 1 4.2-2.7"/><path d="M10.7 5.1A15 15 0 0 1 22 8.8"/><path d="M5 12.9a10 10 0 0 1 5.2-2.8"/><path d="M16.8 13.3a10 10 0 0 1 2.2 1.6"/><path d="M12 20h.01"/></svg>',
    on: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
    share: '<svg class="wpa-ios" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="Share"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>',
    add: '<svg class="wpa-ios" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/></svg>'
  };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function iconUrl() {
    var l = document.querySelector('link[rel="apple-touch-icon"]');
    return (l && l.href) || "/app-icons/icon-192.png";
  }

  // ---------- pill (offline / online / updates) ----------
  var pill, pillTimer;
  function showPill(html, opts) {
    addCss(); opts = opts || {};
    if (!pill) { pill = document.createElement("div"); pill.className = "wpa-pill"; pill.setAttribute("role", "status"); pill.setAttribute("aria-live", "polite"); document.body.appendChild(pill); }
    pill.innerHTML = html;
    pill.className = "wpa-pill" + (opts.ok ? " wpa-ok" : "") + (opts.act ? " wpa-act" : "");
    requestAnimationFrame(function () { pill.classList.add("wpa-in"); });
    clearTimeout(pillTimer);
    if (opts.hide) pillTimer = setTimeout(hidePill, opts.hide);
    return pill;
  }
  function hidePill() { if (pill) pill.classList.remove("wpa-in"); }
  function ago(t) {
    if (!t) return "";
    var m = Math.round((Date.now() - t) / 60000);
    if (m < 2) return "just now"; if (m < 60) return m + " min ago";
    var h = Math.round(m / 60); if (h < 24) return h + " hour" + (h > 1 ? "s" : "") + " ago";
    var d = Math.round(h / 24); return d + " day" + (d > 1 ? "s" : "") + " ago";
  }
  var oldest = 0, missed = false;
  function offlineText() {
    var t = missed ? "Offline. Part of this page isn't saved yet."
      : "Offline. Showing saved info" + (oldest ? " from " + ago(oldest) : "") + ".";
    showPill(ICON.off + "<span>" + esc(t) + "</span>");
  }
  window.addEventListener("offline", function () { oldest = 0; missed = false; offlineText(); });
  window.addEventListener("online", function () { showPill(ICON.on + "<span>Back online</span>", { ok: true, hide: 2500 }); oldest = 0; missed = false; });

  // ---------- service worker ----------
  var reg = null, reloading = false;
  function wipe() {
    if (!window.caches) return Promise.resolve();
    return caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf("wcnl-") === 0; }).map(function (k) { return caches.delete(k); })); });
  }
  function clearData() { if (window.caches) caches.delete("wcnl-data-v1"); }
  function onUpdateFound(r) {
    function ask(w) {
      if (!w || !nav.serviceWorker.controller) return;
      showPill("<span>A new version of the site is ready.</span>", { act: true }).appendChild((function () {
        var b = document.createElement("button"); b.type = "button"; b.textContent = "Refresh";
        b.onclick = function () { w.postMessage({ type: "skip-waiting" }); hidePill(); };
        return b;
      })());
    }
    if (r.waiting) ask(r.waiting);
    r.addEventListener("updatefound", function () {
      var w = r.installing; if (!w) return;
      w.addEventListener("statechange", function () { if (w.state === "installed") ask(w); });
    });
  }
  function register() {
    if (!("serviceWorker" in nav) || location.protocol === "file:") return;
    if (!setting("offline")) { // switched off in admin: remove the worker and everything it saved
      nav.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { if (/\/sw\.js/.test((r.active || r.waiting || r.installing || {}).scriptURL || "")) r.unregister(); }); }).catch(function () {});
      wipe(); return;
    }
    nav.serviceWorker.register("/sw.js", { scope: "/" }).then(function (r) {
      reg = r; onUpdateFound(r);
      setInterval(function () { r.update().catch(function () {}); }, 60 * 60 * 1000);
      warmUp();
    }).catch(function () {});
    nav.serviceWorker.addEventListener("controllerchange", function () { if (reloading) return; reloading = true; location.reload(); });
    nav.serviceWorker.addEventListener("message", function (e) {
      var d = e.data || {};
      if (d.type === "wcnl-offline-data") { if (d.saved && (!oldest || d.saved < oldest)) oldest = d.saved; offlineText(); }
      else if (d.type === "wcnl-offline-miss") { missed = true; offlineText(); }
      else if (d.type === "wcnl-offline-write") showPill(ICON.off + "<span>You're offline, so changes can't be saved until you reconnect.</span>", { hide: 6000 });
    });
  }
  function warmUp() {
    // Public portals: save the main data in the background (max every 6 hours, never on Data Saver).
    if (PORTAL !== "main" && PORTAL !== "team") return;
    var c = nav.connection || {};
    if (!nav.onLine || c.saveData || /(^|-)2g$/.test(c.effectiveType || "")) return;
    var last = get(LS + ":warm", 0);
    if (Date.now() - last < 6 * 3600 * 1000) return;
    nav.serviceWorker.ready.then(function (r) {
      setTimeout(function () { if (r.active) { r.active.postMessage({ type: "warm", urls: window.__wcnlWarm || [] }); put(LS + ":warm", Date.now()); } }, 8000);
    });
  }

  // Admin / coach: forget saved data when signing out (and if nobody is signed in).
  if (TOKEN_KEY) {
    var had = !!get2(TOKEN_KEY);
    if (!had) clearData();
    setInterval(function () { var has = !!get2(TOKEN_KEY); if (had && !has) { clearData(); try { reg && reg.active && reg.active.postMessage({ type: "clear-data" }); } catch (e) {} } had = has; }, 2000);
  }
  function get2(k) { try { return localStorage.getItem(k); } catch (e) { return ""; } }

  // ---------- install ----------
  var deferred = null, card = null;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; footButton(); maybeShow(); });
  window.addEventListener("appinstalled", function () { deferred = null; closeCard(); put(LS + ":installed", Date.now()); var f = document.querySelector(".wpa-foot"); if (f) f.remove(); });
  function canInstall() { return !standalone && (deferred || isIOS); }
  function closeCard() { if (!card) return; var c = card; card = null; c.classList.remove("wpa-in"); setTimeout(function () { c.remove(); }, 260); }
  function openCard(force) {
    if (!canInstall() || card) return false;
    addCss();
    var name = appName();
    var body = isIOS
      ? "Tap " + ICON.share + " <b>Share</b>, then " + ICON.add + " <b>Add to Home Screen</b>. It opens like an app and works without a connection."
      : "Fixtures, results and tables on your home screen, and it keeps working without a connection.";
    if (PORTAL === "admin" || PORTAL === "coach") body = isIOS ? body : "Open it from your home screen or taskbar like any other app. Pages you've opened stay readable offline.";
    card = document.createElement("div"); card.className = "wpa-card"; card.setAttribute("role", "dialog"); card.setAttribute("aria-label", "Install the app");
    card.innerHTML = '<img alt="" src="' + esc(iconUrl()) + '"><strong>Get the ' + esc(name) + ' app</strong><p>' + body + '</p>' +
      '<div class="wpa-btns">' + (isIOS ? '<button type="button" class="wpa-btn wpa-main" data-a="ok">Got it</button>'
        : '<button type="button" class="wpa-btn" data-a="later">Not now</button><button type="button" class="wpa-btn wpa-main" data-a="install">Install</button>') + "</div>" +
      '<button type="button" class="wpa-x" aria-label="Close" data-a="later">&times;</button>';
    card.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("[data-a]"); if (!a) return;
      var act = a.getAttribute("data-a");
      if (act === "install" && deferred) {
        var p = deferred; deferred = null; closeCard();
        p.prompt(); (p.userChoice || Promise.resolve({})).then(function (r) { if (!r || r.outcome !== "accepted") put(LS + ":later", Date.now()); });
      } else { put(LS + ":later", Date.now()); closeCard(); }
    });
    document.body.appendChild(card);
    requestAnimationFrame(function () { requestAnimationFrame(function () { card && card.classList.add("wpa-in"); }); });
    return true;
  }
  var visits = get(LS + ":visits", 0) + 1; put(LS + ":visits", visits);
  function maybeShow() {
    if (!setting("install_prompt") || !canInstall()) return;
    if (Date.now() - get(LS + ":later", 0) < 30 * 864e5) return;
    if (/\/(secure-link|player-registration|join-the-league)/.test(location.pathname)) return;
    // Second visit, or after 40 seconds on the first one.
    var wait = visits >= 2 ? 6000 : 40000;
    clearTimeout(maybeShow.t); maybeShow.t = setTimeout(function () { if (!document.hidden) openCard(); }, wait);
  }
  function footButton() {
    if (PORTAL !== "main" && PORTAL !== "team") return;
    if (!canInstall() || document.querySelector(".wpa-foot")) return;
    var f = document.querySelector("footer"); if (!f) return;
    addCss();
    var w = document.createElement("div"); w.className = "wpa-foot";
    w.innerHTML = '<button type="button">' + ICON.phone + "<span>Get the app</span></button>";
    w.firstChild.onclick = function () { if (!openCard(true) && card) card.focus(); };
    f.appendChild(w);
  }
  window.WCNL = window.WCNL || {};
  window.WCNL.installApp = function () { return openCard(true); };
  window.WCNL.appSettings = function () { return S; };

  // ---------- settings ----------
  function loadSettings() {
    var url = PORTAL === "admin" ? "/api/site_extras.php?public=1" : (PORTAL === "main" || PORTAL === "team") ? "/api/site_extras.php" : null;
    if (!url || !nav.onLine) return;
    fetch(url, { headers: { Accept: "application/json" } }).then(function (r) { return r.json(); }).then(function (j) {
      var a = j && j.data && j.data.app; if (!a || typeof a !== "object") return;
      var was = setting("offline"); S = a; put(LS + ":settings", a);
      if (was !== setting("offline")) register();
    }).catch(function () {});
  }

  function start() {
    register(); loadSettings();
    if (!nav.onLine) offlineText();
    if (isIOS) { footButton(); maybeShow(); }
    // React renders the footer after load; try again a few times.
    var n = 0, t = setInterval(function () { footButton(); if (++n > 10 || document.querySelector(".wpa-foot")) clearInterval(t); }, 1500);
    document.addEventListener("click", function () { setTimeout(footButton, 900); }, true);
    window.addEventListener("popstate", function () { setTimeout(footButton, 900); });
  }
  if (document.readyState === "complete") start(); else window.addEventListener("load", start);
})();
