/*!
 * WCNL sign-in checks (Update 77, 2026-12-16). Admin panel + coach portal (script tag data-portal="admin|coach").
 *  - Sign-in steps: confirm email (code), emailed sign-in code (OTP), authenticator app code or recovery code,
 *    and first-time authenticator setup with a QR code, then recovery codes to save.
 *  - Account menu item "Sign-in & 2FA": email status, turn two-factor on/off, move to a new phone, new recovery codes.
 *  - Admin only: window.__wcnlSigninCards() builds the "Sign-in checks" settings and the accounts list for
 *    System Settings > Security (wcnl-admin-security.js).
 * Server: api/auth.php (wcnl_signin_guard in api/wcnl_signin_lib.php) and api/account_security.php.
 * QR codes: assets/wcnl-qr.js (qrcode-generator, MIT), loaded only when needed.
 */
(function () {
  if (window.__wcnlSignin) return; window.__wcnlSignin = 1;
  var me = document.currentScript;
  var PORTAL = (me && me.getAttribute("data-portal")) || "admin";
  var QR_SRC = "/assets/wcnl-qr.js?v=20261216a";
  var TK = PORTAL === "coach" ? "coach_auth_token" : "admin_auth_token";
  var API = "/api/account_security.php";
  var NAVY = "#0a1f44", GOLD = "#c9a227";

  // ------------------------------------------------------------------ helpers
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "value") n.value = v; else if (k === "checked") n.checked = !!v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function token() { try { return localStorage.getItem(TK) || ""; } catch (e) { return ""; } }
  function deviceId() {
    try { var d = localStorage.getItem("wcnl:device"); if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2)).replace(/[^A-Za-z0-9-]/g, ""); localStorage.setItem("wcnl:device", d); } return d; } catch (e) { return ""; }
  }
  var rawFetch = window.fetch.bind(window);
  function api(action, body) {
    return rawFetch(API + "?action=" + action, { method: body ? "POST" : "GET", headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: "Bearer " + token(), "X-WCNL-Device": deviceId() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) { var e = new Error(j.message || "Something went wrong (" + r.status + ")."); e.data = j; e.status = r.status; throw e; } return j; }); });
  }
  function fdate(d) { if (!d) return ""; var x = new Date(String(d).replace(" ", "T")); return isNaN(x) ? d : x.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); }
  function fwhen(d) { if (!d) return "Never"; var x = new Date(String(d).replace(" ", "T")); return isNaN(x) ? d : x.toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
  var ICON = {
    shield: "M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3z",
    mail: "M3 6h18v12H3z M3 7l9 6 9-6",
    phone: "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z M11 18h2",
    key: "M14 10a4 4 0 1 1-1.2-2.8L21 15v3h-3v-2h-2v-2h-2.2 M8.5 10.5h.01",
    check: "M5 12l4 4 10-10"
  };
  function svg(name, size) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", size || 18); s.setAttribute("height", size || 18); s.setAttribute("aria-hidden", "true");
    s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "2"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round");
    ICON[name].split(" M").forEach(function (d, i) { var p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", (i ? "M" : "") + d); s.appendChild(p); });
    return s;
  }

  var css = [
    ".wsi-bg{position:fixed;inset:0;background:rgba(10,31,68,.6);display:flex;align-items:center;justify-content:center;z-index:2147483000;padding:16px;overflow:auto}",
    ".wsi-m{background:#fff;color:#111827;border:2px solid " + GOLD + ";border-top:6px solid " + NAVY + ";border-radius:14px;width:100%;max-width:420px;padding:22px;display:grid;gap:12px;box-shadow:0 20px 50px rgba(0,0,0,.35);font-family:inherit;margin:auto;max-height:calc(var(--wvh,1vh)*100 - 32px);overflow:auto}",
    ".wsi-m.wide{max-width:560px}.wsi-m *{box-sizing:border-box}",
    ".wsi-hd{display:flex;gap:10px;align-items:center}.wsi-hd .wsi-ic{flex:none;width:38px;height:38px;border-radius:10px;background:" + NAVY + ";color:" + GOLD + ";display:grid;place-items:center}",
    ".wsi-m h3{margin:0;color:" + NAVY + ";font-size:19px;line-height:1.25}.wsi-m h4{margin:6px 0 0;color:" + NAVY + ";font-size:15px}.wsi-m p{margin:0;font-size:14px;line-height:1.5;color:#374151}",
    ".wsi-in{width:100%;padding:10px 12px;border:1px solid #d8cfa8;border-radius:8px;font:inherit;font-size:15px;background:#fff;color:#111827}.wsi-in:focus{outline:2px solid " + GOLD + ";outline-offset:1px}",
    ".wsi-code{font-size:26px!important;letter-spacing:.35em;text-align:center;font-family:Consolas,Menlo,monospace!important;padding:10px 6px!important}",
    ".wsi-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.wsi-row.end{justify-content:flex-end}.wsi-grow{flex:1}",
    ".wsi-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:9px 16px;border-radius:8px;border:1px solid #d8cfa8;background:#fff;color:" + NAVY + ";font:inherit;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap}",
    ".wsi-btn:hover{background:#fbf7e9}.wsi-btn.gold{background:" + GOLD + ";border-color:" + GOLD + ";color:" + NAVY + "}.wsi-btn.gold:hover{filter:brightness(1.05)}.wsi-btn.navy{background:" + NAVY + ";border-color:" + NAVY + ";color:#fff}.wsi-btn.danger{color:#b91c1c;border-color:#fecaca}.wsi-btn[disabled]{opacity:.55;cursor:wait}",
    ".wsi-btn.sm{padding:5px 11px;font-size:12.5px}.wsi-link{background:none;border:0;padding:0;color:" + NAVY + ";font:inherit;font-size:13px;font-weight:600;cursor:pointer}",
    ".wsi-err{color:#b91c1c!important;font-size:13.5px!important;min-height:1em}.wsi-ok{color:#166534!important}",
    ".wsi-chk{display:flex;gap:8px;align-items:flex-start;font-size:13.5px;color:#374151;cursor:pointer}.wsi-chk input{margin-top:3px;width:16px;height:16px;accent-color:" + NAVY + "}",
    ".wsi-steps{display:grid;gap:12px;counter-reset:s}.wsi-step{display:grid;grid-template-columns:28px minmax(0,1fr);gap:10px;align-items:start}",
    ".wsi-step>b{width:28px;height:28px;border-radius:50%;background:" + NAVY + ";color:" + GOLD + ";display:grid;place-items:center;font-size:13px}.wsi-step>div{display:grid;gap:8px;min-width:0}",
    ".wsi-qr{display:flex;flex-wrap:wrap;gap:14px;align-items:center}.wsi-qr canvas{width:168px;height:168px;border:2px solid " + GOLD + ";border-radius:10px;background:#fff;image-rendering:pixelated;flex:none}",
    ".wsi-key{display:flex;flex-wrap:wrap;gap:2px 10px;font-family:Consolas,Menlo,monospace;font-size:14px;letter-spacing:.08em;background:#fbf7e9;border:1px dashed " + GOLD + ";border-radius:8px;padding:8px 10px;word-break:break-all;color:" + NAVY + "}",
    ".wsi-codes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;padding:12px;background:#fbf7e9;border:1px dashed " + GOLD + ";border-radius:10px}.wsi-codes code{font-family:Consolas,Menlo,monospace;font-size:15px;text-align:center;color:" + NAVY + ";padding:4px;background:#fff;border-radius:6px}",
    ".wsi-kv{display:grid;gap:0;border:1px solid #eadfb8;border-radius:10px;overflow:hidden}.wsi-kv>div{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:1px solid #eadfb8;font-size:14px}.wsi-kv>div:last-child{border-bottom:0}",
    ".wsi-kv span{color:#6b7280}.wsi-pill{display:inline-flex;align-items:center;gap:4px;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:700;white-space:nowrap}.wsi-pill.on{background:#dcfce7;color:#166534}.wsi-pill.off{background:#f3f4f6;color:#4b5563}.wsi-pill.warn{background:#fef3c7;color:#92400e}.wsi-pill.bad{background:#fee2e2;color:#991b1b}",
    ".wsi-note{font-size:13px;padding:10px 12px;border-radius:8px;background:rgba(201,162,39,.12);border-left:4px solid " + GOLD + ";color:#374151}",
    ".wsi-apps{font-size:13px!important;color:#6b7280!important}",
    "html.dark .wsi-m{background:#0f1b33;color:#e5e7eb;border-top-color:" + GOLD + "}html.dark .wsi-m h3,html.dark .wsi-m h4{color:#e8c95a}html.dark .wsi-m p,html.dark .wsi-chk{color:#cbd5e1}",
    "html.dark .wsi-in{background:#0a1428;color:#f3f4f6;border-color:#3b4a6b}html.dark .wsi-btn{background:#13254a;color:#f3f4f6;border-color:#3b4a6b}html.dark .wsi-btn.gold{background:" + GOLD + ";color:" + NAVY + "}html.dark .wsi-link{color:#e8c95a}",
    "html.dark .wsi-key,html.dark .wsi-codes{background:#13254a;color:#f3f4f6}html.dark .wsi-codes code{background:#0a1428;color:#e8c95a}html.dark .wsi-kv,html.dark .wsi-kv>div{border-color:#3b4a6b}html.dark .wsi-note{color:#e5e7eb}",
    // admin settings card + account list (Security page)
    ".wsi-card .wsi-sub{display:grid;gap:4px;margin:6px 0 4px 2px;padding-left:12px;border-left:3px solid rgba(201,162,39,.5)}",
    ".wsi-warn{font-size:13px;margin:0 0 12px;padding:10px 12px;border-radius:8px;background:#fef3c7;color:#78350f;border-left:4px solid #d97706}.wsi-warn a{color:inherit;font-weight:700}html.dark .wsi-warn{background:#3a2a05;color:#fde68a}",
    ".wsi-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,120px),1fr));gap:8px;margin-bottom:12px}.wsi-stats div{border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px;padding:8px 10px;display:grid}.wsi-stats b{font-size:22px}.wsi-stats span{font-size:12px;color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".wsi-acc{overflow:auto;max-height:520px}.wsi-acc table{width:100%;border-collapse:collapse;font-size:13px}.wsi-acc th{position:sticky;top:0;background:" + NAVY + ";color:" + GOLD + ";text-align:left;padding:8px;white-space:nowrap;z-index:1}",
    ".wsi-acc td{padding:7px 8px;border-bottom:1px solid hsl(var(--border,214 32% 91%));vertical-align:middle}.wsi-acc td small{display:block;color:hsl(var(--muted-foreground,215 16% 47%));font-size:12px}.wsi-acc .wsi-row{flex-wrap:nowrap}",
    ".wsi-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}.wsi-tools .wsi-in{flex:1 1 200px;width:auto;padding:7px 10px;font-size:14px}",
    "@media (max-width:640px){.wsi-m{padding:18px}.wsi-qr canvas{width:150px;height:150px}.wsi-acc td:nth-child(4),.wsi-acc th:nth-child(4){display:none}}"
  ].join("");
  function addCss() { if (!document.querySelector("style[data-wcnl=signin]")) { var s = document.createElement("style"); s.setAttribute("data-wcnl", "signin"); s.textContent = css; document.head.appendChild(s); } }

  function modal(build, wide) {
    addCss();
    var prev = document.activeElement;
    var bg = el("div", { class: "wsi-bg" }), m = el("div", { class: "wsi-m" + (wide ? " wide" : ""), role: "dialog", "aria-modal": "true" });
    bg.appendChild(m); document.body.appendChild(bg);
    var close = function () { bg.remove(); try { prev && prev.focus && prev.focus(); } catch (e) {} };
    build(m, close);
    setTimeout(function () { var f = m.querySelector("input:not([type=checkbox]),button.gold"); if (f) f.focus(); }, 40);
    return close;
  }
  function head(icon, title) { return el("div", { class: "wsi-hd" }, [el("span", { class: "wsi-ic" }, [svg(icon, 20)]), el("h3", { text: title })]); }
  function codeInput(onFull) {
    var i = el("input", { class: "wsi-in wsi-code", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "6", placeholder: "000000", "aria-label": "6-digit code" });
    i.addEventListener("input", function () { var v = i.value.replace(/\D/g, "").slice(0, 6); if (v !== i.value) i.value = v; if (v.length === 6 && onFull) onFull(v); });
    return i;
  }

  // ------------------------------------------------------------------ QR code
  var qrP = null;
  function loadQr() {
    if (window.qrcode) return Promise.resolve(window.qrcode);
    if (qrP) return qrP;
    qrP = new Promise(function (res, rej) { var s = document.createElement("script"); s.src = QR_SRC; s.onload = function () { res(window.qrcode); }; s.onerror = function () { qrP = null; rej(new Error("QR code could not load")); }; document.head.appendChild(s); });
    return qrP;
  }
  function qrCanvas(text) {
    var c = document.createElement("canvas"); c.setAttribute("role", "img"); c.setAttribute("aria-label", "QR code to scan with your authenticator app");
    loadQr().then(function (qrcode) {
      var q = qrcode(0, "M"); q.addData(text); q.make();
      var n = q.getModuleCount(), cell = 6, pad = 3, size = (n + pad * 2) * cell;
      c.width = size; c.height = size; var g = c.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, size, size); g.fillStyle = NAVY;
      for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect((k + pad) * cell, (r + pad) * cell, cell, cell);
    }).catch(function () { c.replaceWith(el("p", { class: "wsi-err", text: "The QR code could not load. Type the key below into the app instead." })); });
    return c;
  }
  function spaced(secret) { return String(secret).replace(/(.{4})/g, "$1 ").trim(); }
  function copy(text, btn) {
    var done = function () { if (btn) { var t = btn.textContent; btn.textContent = "Copied"; setTimeout(function () { btn.textContent = t; }, 1500); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () {}); else { var a = el("textarea", { value: text }); document.body.appendChild(a); a.select(); try { document.execCommand("copy"); done(); } catch (e) {} a.remove(); }
  }
  var mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  /** Authenticator setup screen. onCode(code) returns a promise: resolve to finish, reject(Error) to show the message. */
  function setupView(m, info, onCode, onCancel) {
    m.innerHTML = ""; m.classList.add("wide");
    var err = el("p", { class: "wsi-err", role: "alert" }); if (info.error) err.textContent = info.error;
    var busy = false;
    var code = codeInput(function () { go(); });
    function go() {
      var v = code.value.replace(/\D/g, ""); if (v.length !== 6) { err.textContent = "Enter the 6 digits shown in the app."; return; }
      if (busy) return; busy = true; ok.disabled = true; err.textContent = "";
      Promise.resolve(onCode(v)).catch(function (e) { busy = false; ok.disabled = false; err.textContent = e.message || "That code is not right."; code.value = ""; code.focus(); });
    }
    code.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
    var ok = el("button", { type: "button", class: "wsi-btn gold", text: "Turn on and continue", onclick: go });
    var keyBox = el("div", { class: "wsi-key", "aria-label": info.secret }, spaced(info.secret).split(" ").map(function (g) { return el("span", { text: g }); }));
    m.appendChild(head("shield", "Set up two-factor authentication"));
    if (info.message) m.appendChild(el("p", { text: info.message }));
    m.appendChild(el("div", { class: "wsi-steps" }, [
      el("div", { class: "wsi-step" }, [el("b", { text: "1" }), el("div", null, [el("p", null, [el("strong", { text: "Install an authenticator app" }), " on your phone if you don't have one."]),
        el("p", { class: "wsi-apps", text: "Free apps: Google Authenticator, Microsoft Authenticator, Authy, or the passwords app on iPhone. 1Password and Bitwarden work too." })])]),
      el("div", { class: "wsi-step" }, [el("b", { text: "2" }), el("div", null, [el("p", null, [el("strong", { text: mobile ? "Add this account to the app" : "Scan this QR code" }), mobile ? " (tap the button, or scan the code from another screen)." : " with the app (tap + or “Add account”, then scan)."]),
        el("div", { class: "wsi-qr" }, [qrCanvas(info.uri), el("div", { style: "display:grid;gap:8px;min-width:0;flex:1 1 180px" }, [
          mobile ? el("a", { class: "wsi-btn navy", href: info.uri, text: "Open in authenticator app" }) : null,
          el("p", { class: "wsi-apps", text: "Can't scan it? Choose “Enter a setup key” in the app and type this key (time-based):" }), keyBox,
          el("div", { class: "wsi-row" }, [el("button", { type: "button", class: "wsi-btn sm", text: "Copy key", onclick: function (e) { copy(info.secret, e.currentTarget); } }),
            info.account ? el("small", { class: "wsi-apps", text: "Account: " + info.account }) : null])])])])]),
      el("div", { class: "wsi-step" }, [el("b", { text: "3" }), el("div", null, [el("p", null, [el("strong", { text: "Type the 6-digit code" }), " the app shows for this account."]), code, err])])]));
    m.appendChild(el("div", { class: "wsi-row end" }, [el("button", { type: "button", class: "wsi-btn", text: "Cancel", onclick: onCancel }), ok]));
  }

  /** Recovery codes: shown once. Resolves when the person says they saved them. */
  function recoveryView(m, codes, title) {
    return new Promise(function (resolve) {
      m.innerHTML = ""; m.classList.add("wide");
      var text = "Recovery codes for " + (document.title || "your account") + "\nMade " + new Date().toLocaleString() + "\nEach code works once.\n\n" + codes.join("\n") + "\n";
      var saved = el("input", { type: "checkbox" });
      var go = el("button", { type: "button", class: "wsi-btn gold", text: "Continue", disabled: true, onclick: function () { resolve(); } });
      saved.addEventListener("change", function () { go.disabled = !saved.checked; });
      m.appendChild(head("key", title || "Save your recovery codes"));
      m.appendChild(el("p", { text: "If you lose your phone, each of these codes lets you sign in once instead of the app code. Keep them somewhere safe, like a password manager or a printed copy. They won't be shown again." }));
      m.appendChild(el("div", { class: "wsi-codes" }, codes.map(function (c) { return el("code", { text: c }); })));
      m.appendChild(el("div", { class: "wsi-row" }, [
        el("button", { type: "button", class: "wsi-btn sm", text: "Copy", onclick: function (e) { copy(codes.join("\n"), e.currentTarget); } }),
        el("button", { type: "button", class: "wsi-btn sm", text: "Download", onclick: function () { var a = el("a", { href: URL.createObjectURL(new Blob([text], { type: "text/plain" })), download: "recovery-codes.txt" }); document.body.appendChild(a); a.click(); a.remove(); } }),
        el("button", { type: "button", class: "wsi-btn sm", text: "Print", onclick: function () { var w = window.open("", "_blank", "width=480,height=640"); if (!w) return; w.document.write("<pre style='font:16px Consolas,monospace;padding:20px'>" + text.replace(/</g, "&lt;") + "</pre>"); w.document.close(); w.focus(); w.print(); } })]));
      m.appendChild(el("label", { class: "wsi-chk" }, [saved, el("span", { text: "I have saved these codes somewhere safe" })]));
      m.appendChild(el("div", { class: "wsi-row end" }, [go]));
    });
  }

  // ------------------------------------------------------------------ sign-in steps
  function askCode(j) {
    return new Promise(function (resolve) {
      modal(function (m, close) {
        var totp = j.purpose === "totp", recovery = false;
        var err = el("p", { class: "wsi-err", role: "alert", text: j.wrong ? j.message : "" });
        var code = codeInput(function () { if (!recovery) submit(); });
        var rc = el("input", { class: "wsi-in", autocomplete: "off", placeholder: "xxxx-xxxx", hidden: true, "aria-label": "Recovery code", style: "font-family:Consolas,monospace;font-size:18px;text-align:center;letter-spacing:.08em" });
        var remember = el("input", { type: "checkbox" });
        function done(v) { close(); resolve(v); }
        function submit() {
          if (recovery) { var r = rc.value.trim(); if (r.replace(/[^A-Za-z0-9]/g, "").length < 8) { err.textContent = "Type the whole recovery code."; return; } done({ totp: r }); return; }
          var v = code.value.replace(/\D/g, ""); if (v.length !== 6) { err.textContent = "Enter all 6 digits."; return; }
          var o = {}; o[totp ? "totp" : "code"] = v; if (remember.checked) o.remember = 1; done(o);
        }
        [code, rc].forEach(function (i) { i.addEventListener("keydown", function (e) { if (e.key === "Enter") submit(); }); });
        var title = totp ? "Two-factor authentication" : j.purpose === "verify" ? "Confirm your email" : "Check your email";
        m.appendChild(head(totp ? "phone" : "mail", title));
        var msg = el("p", { text: j.wrong ? (totp ? "Open your authenticator app and enter the 6-digit code it shows for this site." : "Enter the 6-digit code from the newest email we sent" + (j.email_hint ? " to " + j.email_hint : "") + ".") : (j.message || "") });
        m.appendChild(msg); m.appendChild(code); m.appendChild(rc); m.appendChild(err);
        if (!totp && j.remember_days > 0) m.appendChild(el("label", { class: "wsi-chk" }, [remember, el("span", { text: "Don't ask for a code on this device for " + j.remember_days + " day" + (j.remember_days > 1 ? "s" : "") + " (only on your own device)" })]));
        var alt;
        if (totp) {
          alt = el("button", { type: "button", class: "wsi-link", text: "Use a recovery code instead", onclick: function () {
            recovery = !recovery; code.hidden = recovery; rc.hidden = !recovery; err.textContent = "";
            alt.textContent = recovery ? "Use the app code instead" : "Use a recovery code instead";
            msg.textContent = recovery ? "Type one of the recovery codes you saved when you turned on two-factor. Each code works once." : "Open your authenticator app and enter the 6-digit code it shows for this site.";
            (recovery ? rc : code).focus();
          } });
        } else {
          alt = el("button", { type: "button", class: "wsi-link", text: "Send a new code", onclick: function () { done({ resend: 1 }); } });
        }
        m.appendChild(el("div", { class: "wsi-row" }, [alt, el("span", { class: "wsi-grow" }),
          el("button", { type: "button", class: "wsi-btn", text: "Cancel", onclick: function () { done(null); } }),
          el("button", { type: "button", class: "wsi-btn gold", text: totp || j.purpose === "login" ? "Sign in" : "Confirm", onclick: submit })]));
        if (totp) m.appendChild(el("p", { class: "wsi-apps", text: "Lost your phone and your recovery codes? Ask an admin to reset two-factor for your account." }));
        else m.appendChild(el("p", { class: "wsi-apps", text: "Can't find it? Check your spam or junk folder. The code works for a few minutes only." }));
      });
    });
  }
  function askSetup(j) {
    return new Promise(function (resolve) {
      modal(function (m, close) {
        setupView(m, j, function (v) { close(); resolve({ totp_setup: v }); return Promise.resolve(); }, function () { close(); resolve(null); });
      }, true);
    });
  }
  function showRecovery(codes, title) {
    return new Promise(function (resolve) { var c = modal(function (m) { recoveryView(m, codes, title).then(function () { c(); resolve(); }); }, true); });
  }
  function notice(title, text) {
    return new Promise(function (resolve) {
      modal(function (m, close) {
        m.appendChild(head("key", title)); m.appendChild(el("p", { text: text }));
        m.appendChild(el("div", { class: "wsi-row end" }, [el("button", { type: "button", class: "wsi-btn gold", text: "OK", onclick: function () { close(); resolve(); } })]));
      });
    });
  }
  function ask(title, text, yes) {
    return new Promise(function (resolve) {
      modal(function (m, close) {
        m.appendChild(head("shield", title)); m.appendChild(el("p", { text: text }));
        m.appendChild(el("div", { class: "wsi-row end" }, [el("button", { type: "button", class: "wsi-btn", text: "Cancel", onclick: function () { close(); resolve(false); } }),
          el("button", { type: "button", class: "wsi-btn gold", text: yes || "OK", onclick: function () { close(); resolve(true); } })]));
      });
    });
  }
  function cancelled() { return new Response(JSON.stringify({ success: false, message: "Sign-in was not finished. Please sign in again." }), { status: 401, headers: { "Content-Type": "application/json" } }); }

  var prevFetch = window.fetch;
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || String(input || "");
    if (!/auth\.php\?action=login(\b|&|$)/.test(url) || !init || String(init.method || "GET").toUpperCase() !== "POST") return prevFetch.apply(this, arguments);
    var ctx = this, base = {}, ticket = "", dev = deviceId();
    try { base = JSON.parse(init.body || "{}") || {}; } catch (e) {}
    function send(extra) {
      var h = new Headers(init.headers || {}); if (dev) h.set("X-WCNL-Device", dev);
      var b = Object.assign({}, base, ticket ? { ticket: ticket } : {}, extra || {});
      return prevFetch.call(ctx, input, Object.assign({}, init, { body: JSON.stringify(b), headers: h }));
    }
    function handle(res) {
      return res.clone().json().catch(function () { return null; }).then(function (j) {
        if (!j) return res;
        if (j.ticket) ticket = j.ticket;
        if (j.needs_code) return askCode(j).then(function (a) { return a ? send(a).then(handle) : cancelled(); });
        if (j.needs_2fa_setup) return askSetup(j).then(function (a) { return a ? send(a).then(handle) : cancelled(); });
        if (j.success && j.recovery_codes && j.recovery_codes.length) return showRecovery(j.recovery_codes, "Two-factor is on. Save your recovery codes").then(function () { return res; });
        if (j.success && typeof j.recovery_left === "number") return notice("You used a recovery code", j.recovery_left ? "You have " + j.recovery_left + " recovery code" + (j.recovery_left === 1 ? "" : "s") + " left. If you lost your phone, set up two-factor again on your new phone from your account menu (Sign-in & 2FA)." : "That was your last recovery code. Open your account menu (Sign-in & 2FA) now and make new ones.").then(function () { return res; });
        return res;
      });
    }
    return send(null).then(handle);
  };

  // ------------------------------------------------------------------ "Sign-in & 2FA" window
  function askPassword(m, intro, then) {
    var pw = el("input", { type: "password", class: "wsi-in", autocomplete: "current-password", placeholder: "Your password" });
    var err = el("p", { class: "wsi-err", role: "alert" });
    var ok = el("button", { type: "button", class: "wsi-btn gold", text: "Continue", onclick: go });
    function go() { if (!pw.value) { err.textContent = "Type your password."; return; } ok.disabled = true; Promise.resolve(then(pw.value)).catch(function (e) { ok.disabled = false; err.textContent = e.message; pw.select(); }); }
    pw.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
    var box = el("div", { style: "display:grid;gap:8px" }, [el("p", { text: intro }), pw, err, el("div", { class: "wsi-row end" }, [ok])]);
    m.appendChild(box); setTimeout(function () { pw.focus(); }, 30);
    return box;
  }
  function openAccount() {
    var closeFn;
    closeFn = modal(function (m, close) {
      m.classList.add("wide");
      m.appendChild(head("shield", "Sign-in & 2FA")); m.appendChild(el("p", { text: "Loading…" }));
      function load() { api("me").then(function (j) { draw(j.data); }).catch(function (e) { m.innerHTML = ""; m.appendChild(head("shield", "Sign-in & 2FA")); m.appendChild(el("p", { class: "wsi-err", text: e.message })); m.appendChild(el("div", { class: "wsi-row end" }, [el("button", { type: "button", class: "wsi-btn", text: "Close", onclick: close })])); }); }
      function draw(d) {
        m.innerHTML = ""; m.appendChild(head("shield", "Sign-in & 2FA"));
        var P = d.policy || {};
        var otpText = { off: "Not used", new_device: "On new devices", always: "Every sign-in" }[P.login_otp] || "Not used";
        m.appendChild(el("div", { class: "wsi-kv" }, [
          el("div", null, [el("div", null, [el("strong", { text: "Email address" }), el("br"), el("span", { text: d.email_hint || "No email on this account" })]),
            el("span", { class: "wsi-pill " + (d.verified ? "on" : P.verify_email ? "warn" : "off"), text: d.verified ? "Confirmed" : "Not confirmed yet" })]),
          el("div", null, [el("div", null, [el("strong", { text: "Emailed sign-in code" }), el("br"), el("span", { text: "Set by the league" })]), el("span", { class: "wsi-pill " + (P.login_otp === "off" ? "off" : "on"), text: otpText })]),
          el("div", null, [el("div", null, [el("strong", { text: "Two-factor (authenticator app)" }), el("br"), el("span", { text: d.twofa ? "On since " + fdate(d.twofa_since) + " · " + d.recovery_left + " recovery code" + (d.recovery_left === 1 ? "" : "s") + " left" : P.twofa === "off" ? "Switched off by the league" : d.twofa_required ? "Required for your account" : "Optional" })]),
            el("span", { class: "wsi-pill " + (d.twofa ? "on" : d.twofa_required ? "bad" : "off"), text: d.twofa ? "On" : "Off" })])]));
        if (!d.verified && P.verify_email) m.appendChild(el("p", { class: "wsi-note", text: "You'll be asked to confirm your email with a code the next time you sign in." }));
        var actions = el("div", { class: "wsi-row" });
        if (P.twofa !== "off") {
          if (!d.twofa) {
            m.appendChild(el("p", { text: "Two-factor authentication protects your account even if someone learns your password: signing in also needs a 6-digit code from an app on your phone." }));
            if (d.twofa_required) m.appendChild(el("p", { class: "wsi-note", text: "The league requires two-factor for your account. If you don't set it up now, you'll be asked to at your next sign-in." }));
            actions.appendChild(el("button", { type: "button", class: "wsi-btn gold", text: "Set up two-factor", onclick: begin }));
          } else {
            actions.appendChild(el("button", { type: "button", class: "wsi-btn", text: "Move to a new phone", onclick: begin }));
            actions.appendChild(el("button", { type: "button", class: "wsi-btn", text: "New recovery codes", onclick: newCodes }));
            if (!d.twofa_required) actions.appendChild(el("button", { type: "button", class: "wsi-btn danger", text: "Turn off", onclick: turnOff }));
            if (d.recovery_left < 3) m.appendChild(el("p", { class: "wsi-note", text: "You're running low on recovery codes. Make new ones and save them." }));
          }
        }
        actions.appendChild(el("span", { class: "wsi-grow" }));
        actions.appendChild(el("button", { type: "button", class: "wsi-btn", text: "Close", onclick: close }));
        m.appendChild(actions);
        var st = el("p", { class: "wsi-ok", role: "status" }); m.appendChild(st);
        if (d._msg) st.textContent = d._msg;

        function sub(title) { m.innerHTML = ""; m.appendChild(head("shield", title)); }
        function begin() {
          sub(d.twofa ? "Move two-factor to a new phone" : "Set up two-factor");
          var back = el("div", { class: "wsi-row" }, [el("button", { type: "button", class: "wsi-link", text: "Back", onclick: load })]);
          askPassword(m, "First, type your password to confirm it's you.", function (pw) {
            return api("totp_begin", { password: pw }).then(function (j) {
              setupView(m, Object.assign({ message: d.twofa ? "Add the account to the app on your new phone. Your old phone stops working as soon as you finish." : "" }, j.data), function (code) {
                return api("totp_confirm", { code: code }).then(function (r) { return recoveryView(m, r.data.recovery_codes, "Two-factor is on. Save your recovery codes").then(function () { r.data._msg = "Two-factor authentication is on."; draw(r.data); }); });
              }, load);
            });
          });
          m.appendChild(back);
        }
        function newCodes() {
          sub("New recovery codes");
          askPassword(m, "Your old recovery codes will stop working. Type your password to make 10 new ones.", function (pw) {
            return api("recovery_new", { password: pw }).then(function (r) { return recoveryView(m, r.data.recovery_codes).then(function () { r.data._msg = "New recovery codes saved."; draw(r.data); }); });
          });
          m.appendChild(el("div", { class: "wsi-row" }, [el("button", { type: "button", class: "wsi-link", text: "Back", onclick: load })]));
        }
        function turnOff() {
          sub("Turn off two-factor");
          var pw = el("input", { type: "password", class: "wsi-in", autocomplete: "current-password", placeholder: "Your password" });
          var code = el("input", { class: "wsi-in", autocomplete: "one-time-code", placeholder: "App code or recovery code" });
          var err = el("p", { class: "wsi-err", role: "alert" });
          var ok = el("button", { type: "button", class: "wsi-btn danger", text: "Turn off two-factor", onclick: function () {
            ok.disabled = true; err.textContent = "";
            api("totp_off", { password: pw.value, code: code.value }).then(function (r) { r.data._msg = r.message; draw(r.data); }).catch(function (e) { ok.disabled = false; err.textContent = e.message; });
          } });
          [pw, code].forEach(function (i) { i.addEventListener("keydown", function (e) { if (e.key === "Enter") ok.click(); }); });
          m.appendChild(el("p", { text: "Your account will only be protected by your password. Type your password and a code from your app (or a recovery code)." }));
          [pw, code, err].forEach(function (x) { m.appendChild(x); });
          m.appendChild(el("div", { class: "wsi-row end" }, [el("button", { type: "button", class: "wsi-btn", text: "Back", onclick: load }), ok]));
          pw.focus();
        }
      }
      load();
    }, true);
    return closeFn;
  }
  window.__wcnlOpenSigninSettings = openAccount;

  // account menu (top right): add "Sign-in & 2FA" above "Log out" / "Sign Out"
  function addMenuItem() {
    if (!token()) return;
    var menus = document.querySelectorAll("[role=menu]");
    for (var i = 0; i < menus.length; i++) {
      var m = menus[i];
      if (m.querySelector(".wsi-mi") || !/log ?out|sign ?out/i.test(m.textContent)) continue;
      var items = m.querySelectorAll("[role=menuitem]"); if (!items.length) continue;
      var last = items[items.length - 1], ref = items[0], mi = ref.cloneNode(false);
      mi.classList.add("wsi-mi"); mi.classList.remove("text-destructive"); mi.removeAttribute("data-highlighted"); mi.removeAttribute("id");
      var ic = svg("shield", 16); ic.style.marginRight = PORTAL === "coach" ? "8px" : "0"; mi.appendChild(ic); mi.appendChild(document.createTextNode((PORTAL === "coach" ? "" : " ") + "Sign-in & 2FA"));
      mi.style.gap = "8px";
      mi.addEventListener("click", function (e) { e.preventDefault(); document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); setTimeout(openAccount, 60); });
      mi.addEventListener("pointerenter", function () { mi.setAttribute("data-highlighted", ""); }); mi.addEventListener("pointerleave", function () { mi.removeAttribute("data-highlighted"); });
      // put it just before the log-out item
      var out = null; for (var k = items.length - 1; k >= 0; k--) if (/log ?out|sign ?out/i.test(items[k].textContent)) { out = items[k]; break; }
      (out || last).parentNode.insertBefore(mi, out || last);
    }
  }
  var mt = null;
  new MutationObserver(function () { if (mt) return; mt = setTimeout(function () { mt = null; addMenuItem(); }, 60); }).observe(document.documentElement, { childList: true, subtree: true });

  if (PORTAL !== "admin") return;

  // ------------------------------------------------------------------ admin: Security > Sign-in checks
  var uid = 0; function nid() { return "wsi" + (++uid); }
  function toggle(label, help, on, onchange) {
    var i = nid(), cb = el("input", { type: "checkbox", id: i, checked: on, onchange: function () { onchange(cb.checked); } });
    return el("div", { class: "wsc-tg" }, [el("label", { class: "wsc-sw", for: i }, [cb, el("span", { class: "wsc-knob", "aria-hidden": "true" })]),
      el("label", { for: i, class: "wsc-tl" }, [el("strong", { text: label }), help ? el("small", { text: help }) : null])]);
  }
  function choice(name, opts, val, onchange) {
    return el("div", { class: "wsc-seg", role: "radiogroup" }, opts.map(function (o) {
      var i = nid(), r = el("input", { type: "radio", name: name, id: i, value: o[0], checked: val === o[0], onchange: function () { if (r.checked) onchange(o[0]); } });
      return el("label", { for: i, class: "wsc-opt" }, [r, el("span", null, [el("strong", { text: o[1] }), o[2] ? el("small", { text: o[2] }) : null])]);
    }));
  }
  function field(label, input, hint) { return el("label", { class: "wsc-f" }, [el("span", { text: label }), input, hint ? el("small", { text: hint }) : null]); }
  function select(opts, val, onchange) { var s = el("select", { class: "wsc-in", onchange: function () { onchange(s.value); } }, opts.map(function (o) { return el("option", { value: String(o[0]), text: o[1] }); })); s.value = String(val); return s; }
  function go(path) { return function (e) { if (window.__wcnlAdm && window.__wcnlAdm.go) { e.preventDefault(); window.__wcnlAdm.go(path); } }; }

  window.__wcnlSigninCards = function () {
    addCss();
    var card = el("section", { class: "wa-card wsi-card" }, [el("h2", { text: "Sign-in checks" }), el("p", { class: "wa-muted", text: "Loading…" })]);
    var list = el("section", { class: "wa-card wsc-wide wsi-card" }, [el("h2", { text: "Accounts: email and two-factor" }), el("p", { class: "wa-muted", text: "Loading…" })]);
    var D = null;
    function say(t, kind) {
      var n = document.getElementById("wsc-toast") || document.body.appendChild(el("div", { id: "wsc-toast", role: "status" }));
      n.textContent = t; n.className = "show " + (kind || ""); clearTimeout(n._t); n._t = setTimeout(function () { n.className = ""; }, 4200);
    }
    function load() { api("settings").then(function (j) { D = j.data; drawCard(); drawList(); }).catch(function (e) { card.lastChild.textContent = e.message; list.lastChild.textContent = e.message; }); }

    function drawCard() {
      var S = JSON.parse(JSON.stringify(D.settings)); var playersVerify = !!D.players_verify;
      card.innerHTML = "";
      card.appendChild(el("h2", { text: "Sign-in checks" }));
      card.appendChild(el("p", { class: "wa-muted", text: "Make sure the person signing in is really the account owner. Applies from each person's next sign-in." }));
      if (D.emergency_off) card.appendChild(el("p", { class: "wsi-warn", text: "The emergency switch is on (the file api/config/signin-off.txt exists on the server), so none of these checks run. Delete that file to turn them back on." }));
      if (!D.mail_on) card.appendChild(el("p", { class: "wsi-warn" }, ["Email sending is off, so email confirmation and sign-in codes are skipped (nobody gets locked out). Turn it on in ", el("a", { href: "/email-center", text: "Email Center > Settings", onclick: go("/email-center") }), ". Two-factor with an app works without email."]));
      var dirty = false, save = el("button", { type: "button", class: "wa-btn wa-primary", text: "Save sign-in checks", disabled: true, onclick: function () { doSave(false); } });
      function changed() { dirty = true; save.disabled = false; }
      // 1. email confirmation
      card.appendChild(el("h3", { text: "Email confirmation" }));
      card.appendChild(toggle("Every account must confirm its email address", "Staff, managers, officials and coaches type a 6-digit code we email them once (and again if their email address changes). Until then they can't sign in.", S.verify_email, function (v) { S.verify_email = v; changed(); }));
      card.appendChild(toggle("People who sign up on the website confirm their email", "Players registering and clubs applying to join get a one-time link to confirm their email before approval (same switch as Payments > Payment links).", playersVerify, function (v) { playersVerify = v; changed(); }));
      // 2. sign-in code
      card.appendChild(el("h3", { text: "Sign-in code by email (OTP)" }));
      var rememberBox = el("div", { class: "wsi-sub" }, [
        field("Trusted devices can skip the code for", select([[0, "Never: ask at every sign-in"], [1, "1 day"], [7, "7 days"], [30, "30 days"]], S.remember_days, function (v) { S.remember_days = +v; changed(); }), "When set, people can tick “Don't ask on this device” after typing a code.")]);
      card.appendChild(choice("wsi-otp", [["off", "Off", "Password only (plus two-factor for those who use it)."], ["new_device", "New devices only", "A code is emailed the first time someone signs in on a new phone, computer or browser."], ["always", "Every sign-in", "A 6-digit code is emailed every time someone signs in. Strongest without an app."]], S.login_otp, function (v) { S.login_otp = v; rememberBox.hidden = v !== "always"; changed(); }));
      rememberBox.hidden = S.login_otp !== "always";
      card.appendChild(rememberBox);
      card.appendChild(field("Codes work for", select([[5, "5 minutes"], [10, "10 minutes"], [15, "15 minutes"], [30, "30 minutes"]], S.code_minutes, function (v) { S.code_minutes = +v; changed(); })));
      // 3. 2FA
      card.appendChild(el("h3", { text: "Two-factor authentication (2FA)" }));
      card.appendChild(choice("wsi-2fa", [["off", "Off", "Nobody is asked for an app code."], ["optional", "Optional", "Anyone can turn it on for their own account (account menu > Sign-in & 2FA)."],
        ["admins", "Required for admins", "Admins must set up an authenticator app at their next sign-in. Others can choose."], ["all", "Required for everyone", "Every account must use an authenticator app."]], S.twofa, function (v) { S.twofa = v; changed(); }));
      card.appendChild(el("p", { class: "wsc-note", text: "People who use an authenticator app type its code instead of an emailed sign-in code. If someone loses their phone they can use a recovery code, or you can reset two-factor for them in the list below." }));
      // where
      card.appendChild(el("h3", { text: "Where to apply" }));
      card.appendChild(toggle("Admin panel", "Admins, staff, team managers and officials.", S.portals.admin, function (v) { S.portals.admin = v; changed(); }));
      card.appendChild(toggle("Coach portal", "Coaches signing in at the coach portal.", S.portals.coach, function (v) { S.portals.coach = v; changed(); }));
      card.appendChild(el("div", { class: "wsc-row" }, [save]));
      card.appendChild(el("p", { class: "wa-muted", style: "font-size:12.5px;margin:8px 0 0", text: "Locked out? Create an empty file named signin-off.txt in the admin site's api/config folder (cPanel File Manager) to skip these checks, sign in, fix the settings, then delete the file." }));

      function doSave(confirmSelf) {
        save.disabled = true;
        api("save_settings", Object.assign({}, S, { players_verify: playersVerify, confirm_self: confirmSelf ? 1 : 0 })).then(function (j) { D = j.data; drawCard(); drawList(); say(j.message, "ok"); })
          .catch(function (e) {
            save.disabled = false;
            if (e.data && e.data.needs_confirm) { modal(function (m, close) { m.appendChild(head("shield", "Required for you too")); m.appendChild(el("p", { text: e.message }));
              m.appendChild(el("div", { class: "wsi-row end" }, [el("button", { type: "button", class: "wsi-btn", text: "Set it up now", onclick: function () { close(); openAccount(); } }), el("button", { type: "button", class: "wsi-btn gold", text: "Save anyway", onclick: function () { close(); doSave(true); } })])); }); return; }
            say(e.message, "err");
          });
      }
    }

    function drawList() {
      var A = D.accounts || [], st = D.stats || {};
      list.innerHTML = "";
      list.appendChild(el("h2", { text: "Accounts: email and two-factor" }));
      list.appendChild(el("div", { class: "wsi-stats" }, [[st.total, "Active accounts"], [st.verified, "Email confirmed"], [st.twofa, "Two-factor on"], [st.no_email, "No usable email"]].map(function (x) { return el("div", null, [el("b", { text: String(x[0] || 0) }), el("span", { text: x[1] })]); })));
      var q = el("input", { class: "wsi-in", type: "search", placeholder: "Search name, username or email", "data-wcnl-nosuggest": "1" });
      var filt = select([["all", "Everyone"], ["unverified", "Email not confirmed"], ["no2fa", "Two-factor off"], ["need2fa", "Two-factor required, not set up"], ["noemail", "No usable email"]], "all", function () { rows(); });
      list.appendChild(el("div", { class: "wsi-tools" }, [q, filt]));
      var tb = el("tbody"), wrap = el("div", { class: "wsi-acc" }, [el("table", null, [el("thead", null, [el("tr", null, ["Account", "Role", "Email", "Last sign-in", "Two-factor", ""].map(function (h) { return el("th", { text: h }); }))]), tb])]);
      list.appendChild(wrap);
      q.addEventListener("input", rows);
      function act(action, body, btn) {
        btn.disabled = true;
        api(action, body).then(function (j) { D = j.data; drawList(); say(j.message, "ok"); }).catch(function (e) { btn.disabled = false; say(e.message, "err"); });
      }
      function rows() {
        var t = q.value.trim().toLowerCase(), f = filt.value; tb.innerHTML = "";
        var shown = A.filter(function (a) {
          if (t && (a.name + " " + a.username + " " + (a.email || "")).toLowerCase().indexOf(t) < 0) return false;
          if (f === "unverified") return !a.verified; if (f === "no2fa") return !a.twofa; if (f === "need2fa") return a.twofa_required && !a.twofa; if (f === "noemail") return !a.email_ok; return true;
        });
        if (!shown.length) { tb.appendChild(el("tr", null, [el("td", { colspan: "6", class: "wa-muted", text: "No accounts match." })])); return; }
        shown.forEach(function (a) {
          var emailPill = !a.email_ok ? el("span", { class: "wsi-pill bad", text: "No usable email" }) : el("span", { class: "wsi-pill " + (a.verified ? "on" : "warn"), text: a.verified ? "Confirmed" : "Not confirmed" });
          var tfPill = el("span", { class: "wsi-pill " + (a.twofa ? "on" : a.twofa_required ? "bad" : "off"), text: a.twofa ? "On" : a.twofa_required ? "Required, not set up" : "Off" });
          var btns = el("div", { class: "wsi-row" });
          if (a.twofa) btns.appendChild(el("button", { type: "button", class: "wsi-btn sm", text: "Reset 2FA", title: "For someone who lost their phone: they set it up again", onclick: function (e) { var b = e.currentTarget; ask("Reset two-factor for " + a.name + "?", "Their authenticator app and recovery codes stop working." + (a.twofa_required ? " They will set it up again at their next sign-in." : " They can turn it on again from their account menu."), "Reset 2FA").then(function (y) { if (y) act("reset_2fa", { user_id: a.id }, b); }); } }));
          if (a.email_ok) btns.appendChild(el("button", { type: "button", class: "wsi-btn sm", text: a.verified ? "Ask to confirm again" : "Mark confirmed", onclick: function (e) { act("set_verified", { user_id: a.id, verified: a.verified ? 0 : 1 }, e.currentTarget); } }));
          tb.appendChild(el("tr", null, [
            el("td", null, [el("strong", { text: a.name }), el("small", { text: a.username })]),
            el("td", { text: String(a.role || "").replace(/_/g, " ") }),
            el("td", null, [emailPill, el("small", { text: a.email || "" })]),
            el("td", { text: fwhen(a.last_seen) }),
            el("td", null, [tfPill]),
            el("td", null, [btns])]));
        });
      }
      rows();
    }
    load();
    return [card, list];
  };
})();
