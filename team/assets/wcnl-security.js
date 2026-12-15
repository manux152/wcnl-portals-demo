/*!
 * WCNL security in the browser (Update 64). Settings come from Admin -> System Settings -> Security.
 *  - Screenshot deterrence ("deter"): the page blurs when the app is switched away from or loses focus
 *    (app switcher, most screen-capture tools), Print Screen briefly hides the page and clears the
 *    clipboard, printing is blocked, images can't be dragged / long-pressed / right-click saved.
 *    Phones and computers can always take a screenshot of what is on screen; this only makes it
 *    harder, and the admin watermark makes any capture traceable.
 *  - Copy protection (public sites): text selection and copying off, except in form fields.
 *  - Admin watermark with the signed-in name and time, and automatic sign-out after inactivity.
 *  - VPN / proxy: the server decides (no IP lookup happens in the browser). "warn" shows a small notice;
 *    "block" shows a "not available" screen where the admin chose to block the whole site.
 */
(function () {
  if (window.__wcnlSecurity) return; window.__wcnlSecurity = 1;
  var CFG = window.WNCL_CONFIG || {};
  var me = document.currentScript, PORTAL = (me && me.getAttribute("data-portal")) || (CFG.PORTAL === "team" ? "team" : "main");
  var MAIN = String(CFG.MAIN_SITE_BASE || "https://westcnl.com").replace(/\/+$/, "");
  var URLS = PORTAL === "admin" ? ["/api/security.php?action=client"] : PORTAL === "team" ? [MAIN + "/api/security.php?action=client&portal=team"] : ["/api/security.php?action=client&portal=main"];
  var KEY = "wcnl:sec:" + PORTAL;

  function css(t, id) { if (document.getElementById(id)) return; var s = document.createElement("style"); s.id = id; s.textContent = t; (document.head || document.documentElement).appendChild(s); }
  function load(i) {
    if (i >= URLS.length) return Promise.resolve(null);
    return fetch(URLS[i], { headers: { Accept: "application/json" }, credentials: "omit" }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (j) { if (!j || !j.data) throw 0; return j.data; }).catch(function () { return load(i + 1); });
  }
  var cached = null; try { cached = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) {}
  if (cached && cached.d && Date.now() - cached.t < 60 * 1000) apply(cached.d);
  else load(0).then(function (d) { if (!d) return; try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d: d })); } catch (e) {} apply(d); });

  var applied = false;
  function apply(d) {
    if (applied) return; applied = true;
    var on = d.screenshots === "deter" || d.screenshots === "strict";
    var deter = on && (PORTAL === "admin" || d.shot_scope === "all");
    if (deter) deterShots();
    if (deter && d.screenshots === "strict") strictShots();
    if (d.copy_protect && PORTAL !== "admin") noCopy();
    if (PORTAL === "admin" && d.watermark) watermark();
    if (PORTAL === "admin" && +d.idle_minutes > 0) idle(+d.idle_minutes);
    var v = d.vpn || {};
    if (v.block_site) blockScreen(v.message);
    else if (v.flagged && v.mode !== "off") notice(v.message, v.mode === "block");
  }

  // ---------------------------------------------------------------- screenshots
  function deterShots() {
    css("html.wsec-hide body>*:not(.wsec-keep){filter:blur(22px)!important;transition:filter .08s}" +
      "html.wsec-hide body::after{content:'Hidden for privacy';position:fixed;inset:0;display:flex;align-items:center;justify-content:center;font:600 18px system-ui,sans-serif;color:#c9a227;background:rgba(10,31,68,.55);z-index:2147483646}" +
      "img,video{-webkit-user-drag:none;user-drag:none;-webkit-touch-callout:none}" +
      "@media print{body{display:none!important}html::after{content:'Printing is turned off on this site.';display:block;padding:40px;font:16px sans-serif}}", "wsec-shot-css");
    var root = document.documentElement, t = null;
    function hide(ms) { root.classList.add("wsec-hide"); clearTimeout(t); if (ms) t = setTimeout(show, ms); }
    function show() { if (document.visibilityState === "visible" && document.hasFocus()) root.classList.remove("wsec-hide"); }
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") hide(); else setTimeout(show, 120); });
    window.addEventListener("blur", function () { setTimeout(function () { var a = document.activeElement; if (a && a.tagName === "IFRAME") return; hide(); }, 0); }); // not when typing in an embedded editor
    window.addEventListener("focus", function () { setTimeout(show, 120); });
    window.addEventListener("pagehide", function () { hide(); });
    document.addEventListener("keydown", function (e) {
      var k = (e.key || "").toLowerCase(), mod = e.ctrlKey || e.metaKey;
      if (k === "printscreen" || (mod && e.shiftKey && (k === "s" || k === "3" || k === "4" || k === "5"))) { hide(1500); clearClip(); }
      if (mod && (k === "p" || k === "s") && !e.shiftKey) { e.preventDefault(); hide(800); }
    }, true);
    document.addEventListener("keyup", function (e) { if ((e.key || "").toLowerCase() === "printscreen") { hide(1500); clearClip(); } }, true);
    document.addEventListener("contextmenu", function (e) { if (e.target && e.target.closest && e.target.closest("img,video,canvas,picture,svg")) e.preventDefault(); }, true);
    document.addEventListener("dragstart", function (e) { if (e.target && e.target.tagName === "IMG") e.preventDefault(); }, true);
    window.addEventListener("beforeprint", function () { hide(); });
    window.addEventListener("afterprint", function () { setTimeout(show, 200); });
  }
  /* Strict mode. Phones (iPhone and Android) never tell a web page that a screenshot or screen recording
     is being taken, so the only real protection is to keep the page blurred unless someone is touching it:
     taking a screenshot means pressing the phone's buttons, and the picture then shows the blurred page.
     On computers the page blurs as soon as the mouse leaves the window (where capture tools are). */
  function strictShots() {
    var root = document.documentElement, touch = window.matchMedia && matchMedia("(pointer:coarse)").matches, t = null, HOLD = 1200;
    root.classList.add("wsec-strict");
    css("html.wsec-strict.wsec-hide body::after{content:'" + (touch ? "Touch the screen to view" : "Move the mouse here to view") + "'}html.wsec-strict.wsec-hide body>*:not(.wsec-keep){filter:blur(26px) saturate(.6)!important}", "wsec-strict-css");
    function typing() { var a = document.activeElement; return a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || (a && a.isContentEditable); }
    function reveal() { if (document.visibilityState !== "visible") return; root.classList.remove("wsec-hide"); clearTimeout(t); t = setTimeout(cover, HOLD); }
    function cover() { if (typing()) { t = setTimeout(cover, HOLD); return; } root.classList.add("wsec-hide"); }
    if (touch) {
      var held = false;
      ["touchstart", "touchmove", "pointerdown", "scroll", "wheel", "keydown", "input"].forEach(function (ev) { window.addEventListener(ev, function () { if (ev === "touchstart" || ev === "pointerdown") held = true; reveal(); }, { passive: true, capture: true }); });
      ["touchend", "touchcancel", "pointerup"].forEach(function (ev) { window.addEventListener(ev, function () { held = false; clearTimeout(t); t = setTimeout(cover, HOLD); }, { passive: true, capture: true }); });
      setInterval(function () { if (held) reveal(); }, 500);
      cover();
    } else {
      document.addEventListener("mouseleave", function () { clearTimeout(t); root.classList.add("wsec-hide"); });
      document.addEventListener("mouseenter", function () { if (document.hasFocus()) root.classList.remove("wsec-hide"); });
      document.addEventListener("mousemove", function () { if (document.hasFocus() && root.classList.contains("wsec-hide")) root.classList.remove("wsec-hide"); }, { passive: true });
    }
  }
  function clearClip() { try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText("").catch(function () {}); } catch (e) {} }

  // ---------------------------------------------------------------- copy protection (public sites)
  function noCopy() {
    css("body{-webkit-user-select:none;user-select:none}input,textarea,select,[contenteditable],[contenteditable] *{-webkit-user-select:text;user-select:text}img{-webkit-touch-callout:none;-webkit-user-drag:none}", "wsec-copy-css");
    function field(t) { return t && t.closest && t.closest("input,textarea,[contenteditable]"); }
    ["copy", "cut"].forEach(function (ev) { document.addEventListener(ev, function (e) { if (!field(e.target)) e.preventDefault(); }, true); });
    document.addEventListener("contextmenu", function (e) { if (!field(e.target)) e.preventDefault(); }, true);
  }

  // ---------------------------------------------------------------- admin watermark
  function watermark() {
    var u = {}; try { u = JSON.parse(localStorage.getItem("admin_user") || "{}") || {}; } catch (e) {}
    if (!localStorage.getItem("admin_auth_token")) return;
    var who = String(u.full_name || u.name || u.username || u.email || "Admin").replace(/[<>&"']/g, "");
    var when = new Date().toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
    var txt = who + " · " + when;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="200"><text x="20" y="120" transform="rotate(-24 180 100)" font-family="Arial,sans-serif" font-size="15" fill="#64748b" fill-opacity=".13">' + txt + '</text></svg>';
    var d = document.createElement("div"); d.className = "wsec-wm wsec-keep"; d.setAttribute("aria-hidden", "true");
    d.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483000;background-image:url(\"data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg) + "\");background-repeat:repeat";
    (document.body ? Promise.resolve() : new Promise(function (r) { document.addEventListener("DOMContentLoaded", r); })).then(function () { document.body.appendChild(d); });
  }

  // ---------------------------------------------------------------- admin idle sign-out
  function idle(min) {
    var last = Date.now(), warned = null;
    ["mousemove", "keydown", "pointerdown", "touchstart", "scroll", "wheel"].forEach(function (ev) { window.addEventListener(ev, function () { last = Date.now(); if (warned) { warned.remove(); warned = null; } }, { passive: true, capture: true }); });
    setInterval(function () {
      if (!localStorage.getItem("admin_auth_token")) return;
      var left = min * 60000 - (Date.now() - last);
      if (left <= 0) { localStorage.removeItem("admin_auth_token"); localStorage.removeItem("admin_user"); try { sessionStorage.setItem("wcnl:idle-out", "1"); } catch (e) {} location.reload(); return; }
      if (left < 60000 && !warned) {
        warned = document.createElement("div"); warned.className = "wsec-idle wsec-keep"; warned.setAttribute("role", "alert");
        warned.textContent = "You will be signed out in a minute because there has been no activity. Move the mouse or tap to stay signed in.";
        document.body.appendChild(warned);
      }
    }, 10000);
    css(".wsec-idle{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:2147483600;max-width:min(520px,calc(100vw - 24px));background:#0a1f44;color:#fff;border:2px solid #c9a227;border-radius:10px;padding:12px 16px;font:14px/1.45 system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.3)}", "wsec-idle-css");
    try { if (sessionStorage.getItem("wcnl:idle-out")) { sessionStorage.removeItem("wcnl:idle-out"); setTimeout(function () { var n = document.createElement("div"); n.className = "wsec-idle wsec-keep"; n.textContent = "You were signed out after " + min + " minutes without activity."; document.body.appendChild(n); setTimeout(function () { n.remove(); }, 7000); }, 800); } } catch (e) {}
  }

  // ---------------------------------------------------------------- VPN / proxy
  var SHIELD = '<svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="#c9a227" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9.5 12l1.8 1.8L15 10"/></svg>';
  function esc(s) { return String(s || "").replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function blockScreen(msg) {
    css(".wsec-block{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:20px;background:#0a1f44;color:#fff;font-family:system-ui,sans-serif}" +
      ".wsec-block>div{max-width:460px;text-align:center;border:2px solid #c9a227;border-radius:14px;padding:28px 22px;background:#0d2552}.wsec-block h1{font-size:22px;margin:12px 0 8px;color:#c9a227}.wsec-block p{font-size:15px;line-height:1.55;margin:0 0 16px;color:#e5e7eb}" +
      ".wsec-block button{background:#c9a227;color:#0a1f44;border:0;border-radius:8px;padding:10px 18px;font-weight:700;font-size:15px;cursor:pointer}html.wsec-blocked body{overflow:hidden}", "wsec-block-css");
    var go = function () {
      if (document.querySelector(".wsec-block")) return;
      document.documentElement.classList.add("wsec-blocked");
      var d = document.createElement("div"); d.className = "wsec-block wsec-keep"; d.setAttribute("role", "alertdialog"); d.setAttribute("aria-modal", "true");
      d.innerHTML = "<div>" + SHIELD + "<h1>Not available through a VPN or proxy</h1><p>" + esc(msg) + "</p><button type=\"button\">I've turned it off, try again</button></div>";
      d.querySelector("button").onclick = function () { try { sessionStorage.removeItem(KEY); } catch (e) {} location.reload(); };
      document.body.appendChild(d);
    };
    document.body ? go() : document.addEventListener("DOMContentLoaded", go);
  }
  function notice(msg, forms) {
    var go = function () {
      if (document.querySelector(".wsec-note")) return;
      css(".wsec-note{position:fixed;left:12px;right:12px;bottom:12px;z-index:2147483500;max-width:560px;margin:0 auto;display:flex;gap:10px;align-items:flex-start;background:#fffbeb;color:#713f12;border:1px solid #f59e0b;border-left:5px solid #c9a227;border-radius:10px;padding:10px 12px;font:14px/1.45 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.18)}" +
        ".wsec-note button{margin-left:auto;background:none;border:0;font-size:20px;line-height:1;color:inherit;cursor:pointer}html.dark .wsec-note{background:#3b2f0b;color:#fde68a;border-color:#a16207}", "wsec-note-css");
      var d = document.createElement("div"); d.className = "wsec-note wsec-keep"; d.setAttribute("role", "status");
      d.innerHTML = "<span>" + (forms ? "You seem to be using a VPN or proxy. Registration, applications and payments will not work until you turn it off." : "You seem to be using a VPN or proxy. " + esc(msg)) + "</span><button type=\"button\" aria-label=\"Close\">×</button>";
      d.querySelector("button").onclick = function () { d.remove(); };
      document.body.appendChild(d);
    };
    document.body ? go() : document.addEventListener("DOMContentLoaded", go);
  }
})();
