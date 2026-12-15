/*!
 * WCNL admin: System Settings -> Security (added 2026-12-15, Update 64).
 * Page /security (window.__wcnlAdminSecurityPage) and a "Security" card at the top of System Settings.
 * API: api/security.php. Browser side: wcnl-security.js on every portal.
 */
(function () {
  var API = "/api/security.php";
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function call(qs, body) {
    return fetch(API + "?" + qs, { method: body ? "POST" : "GET", headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) { var e = new Error(j.message || "Request failed (" + r.status + ")"); throw e; } return j; }); });
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "value") n.value = v; else if (k === "checked") n.checked = !!v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  var uid = 0; function id() { return "wsc" + (++uid); }
  function toggle(label, help, on, onchange) {
    var i = id(), cb = el("input", { type: "checkbox", id: i, checked: on, onchange: function () { onchange(cb.checked); } });
    return el("div", { class: "wsc-tg" }, [el("label", { class: "wsc-sw", for: i }, [cb, el("span", { class: "wsc-knob", "aria-hidden": "true" })]),
      el("label", { for: i, class: "wsc-tl" }, [el("strong", { text: label }), help ? el("small", { text: help }) : null])]);
  }
  function choice(name, opts, val, onchange) {
    return el("div", { class: "wsc-seg", role: "radiogroup" }, opts.map(function (o) {
      var i = id(), r = el("input", { type: "radio", name: name, id: i, value: o[0], checked: val === o[0], onchange: function () { if (r.checked) onchange(o[0]); } });
      return el("label", { for: i, class: "wsc-opt" }, [r, el("span", null, [el("strong", { text: o[1] }), o[2] ? el("small", { text: o[2] }) : null])]);
    }));
  }
  function field(label, input, hint) { return el("label", { class: "wsc-f" }, [el("span", { text: label }), input, hint ? el("small", { text: hint }) : null]); }
  function fdt(d) { if (!d) return ""; var x = new Date(String(d).replace(" ", "T")); return isNaN(x) ? d : x.toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
  var KINDS = { vpn_block: "VPN / proxy blocked", vpn_warn: "VPN / proxy noticed", login_fail: "Wrong password", login_locked: "Sign-in locked", login_ok: "Signed in", settings: "Settings changed" };

  function render(root) {
    root.innerHTML = "";
    var st = el("span", { class: "wa-status", role: "status" });
    root.appendChild(el("div", { class: "wsc-top" }, [el("div", null, [el("h1", { text: "Security" }),
      el("p", { class: "wa-muted", text: "Protect the admin panel and the websites: screenshots and copying, VPN, proxy and Tor connections, and sign-in attempts. Changes apply to everyone within a few minutes." })])]));
    var body = el("div", { class: "wsc-grid" }, [el("p", { class: "wa-muted", text: "Loading…" })]);
    root.appendChild(body);
    call("action=get").then(function (j) { draw(j.data); }).catch(function (e) { body.innerHTML = ""; body.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });

    function draw(D) {
      var S = JSON.parse(JSON.stringify(D.settings));
      body.innerHTML = "";
      // --- your connection
      var me = D.me || {};
      var meCard = el("section", { class: "wa-card wsc-me " + (me.flagged ? "bad" : "good") }, [
        el("h2", { text: "Your connection" }),
        el("p", { text: me.allowed ? "Your IP " + me.ip + " is on the allow list, so it is never blocked." : me.flagged ? "Your connection (" + me.ip + ") looks like a VPN, proxy or hosting network:" : "Your connection (" + (me.ip || "unknown") + ") looks normal. No VPN or proxy found." }),
        me.flagged ? el("ul", null, (me.reasons || []).map(function (r) { return el("li", { text: r }); })) : null,
        el("button", { type: "button", class: "wa-btn sm", text: "Check again", onclick: function () { call("action=test").then(function (j) { draw(j.data); }); } })]);
      body.appendChild(meCard);

      // --- screenshots
      body.appendChild(el("section", { class: "wa-card" }, [el("h2", { text: "Screenshots and copying" }),
        choice("wsc-shot", [["allow", "Allow screenshots", "Nothing changes."], ["deter", "Discourage screenshots", "The page blurs when someone switches apps or uses a capture tool, Print Screen hides it, printing and saving images are blocked."],
          ["strict", "Strict: blurred unless touched", "Everything above, and on phones the page stays blurred unless a finger is on the screen (a screenshot shows the blur). On computers it blurs when the mouse leaves the page."]], S.screenshots, function (v) { S.screenshots = v; dirty(); }),
        field("Where", (function () { var s = el("select", { class: "wsc-in", onchange: function () { S.shot_scope = s.value; dirty(); } }, [el("option", { value: "admin", text: "Admin panel only" }), el("option", { value: "all", text: "Admin panel and the public websites" })]); s.value = S.shot_scope; return s; })()),
        toggle("Watermark the admin panel", "Shows the signed-in person's name and the time faintly over every admin page, so a photo or screenshot shows who took it.", S.watermark, function (v) { S.watermark = v; dirty(); }),
        toggle("Stop copying on the public websites", "Visitors can't select and copy text or save images (form fields still work).", S.copy_protect, function (v) { S.copy_protect = v; dirty(); }),
        el("p", { class: "wsc-note", text: "Honest note: iPhones and Android phones never tell a website that a screenshot is being taken, so no website can detect or block one. Only Strict mode protects phone screenshots, by keeping the page blurred unless it is being touched. A photo of the screen from another phone can't be stopped; the watermark makes it traceable." })]));

      // --- VPN
      var scopeBox = el("div", { class: "wsc-sub" }, [
        toggle("Admin panel sign-in", "Checked when someone signs in to the admin panel.", S.vpn_scope.admin, function (v) { S.vpn_scope.admin = v; dirty(); }),
        toggle("Forms and payments", "Player registration, Join the league, and private payment and confirmation links.", S.vpn_scope.forms, function (v) { S.vpn_scope.forms = v; dirty(); }),
        toggle("The whole public website", "Main site and team portals show a “not available” screen. Search engines are not affected.", S.vpn_scope.site, function (v) { S.vpn_scope.site = v; dirty(); })]);
      var L = D.lists || {};
      function listLine(k, label, help) {
        var l = L[k] || {};
        return toggle(label, help + (l.count ? " " + l.count.toLocaleString() + " addresses, updated " + fdt(l.at) + "." : l.error ? " " + l.error + "." : " Not downloaded yet."), S.checks[k], function (v) { S.checks[k] = v; dirty(); });
      }
      var checks = el("div", { class: "wsc-sub" }, [
        toggle("Proxy headers", "Requests that say they came through a proxy.", S.checks.headers, function (v) { S.checks.headers = v; dirty(); }),
        toggle("Network name", "The network's name belongs to a hosting or VPN company (looked up by your server).", S.checks.rdns, function (v) { S.checks.rdns = v; dirty(); }),
        listLine("tor", "Tor exit nodes", "From the Tor Project's public list."),
        listLine("vpn_list", "Known VPN addresses", "Public list of commercial VPN networks."),
        listLine("datacenter", "Hosting and data-centre addresses", "Stricter: also catches many private VPNs and bots, but can block some office or school networks.")]);
      var allow = el("textarea", { class: "wsc-in", rows: "3", placeholder: "One IP or range per line, for example 197.232.10.5 or 41.90.0.0/16" }); allow.value = S.allow_ips || "";
      allow.addEventListener("input", function () { S.allow_ips = allow.value; dirty(); });
      var block = el("textarea", { class: "wsc-in", rows: "3", placeholder: "One IP or range per line" }); block.value = S.block_ips || "";
      block.addEventListener("input", function () { S.block_ips = block.value; dirty(); });
      var msg = el("textarea", { class: "wsc-in", rows: "2", maxlength: "400" }); msg.value = S.message || "";
      msg.addEventListener("input", function () { S.message = msg.value; dirty(); });
      var cf = el("select", { class: "wsc-in", onchange: function () { S.trust_proxy = cf.value; dirty(); } }, [el("option", { value: "none", text: "No, visitors reach the server directly" }), el("option", { value: "cloudflare", text: "Yes, Cloudflare" })]); cf.value = S.trust_proxy;
      var vpnDetails = el("div", { class: "wsc-more" }, [el("h3", { text: "Where to apply it" }), scopeBox, el("h3", { text: "How to spot them" }), checks,
        el("div", { class: "wsc-row" }, [el("button", { type: "button", class: "wa-btn sm", text: "Download the lists now", onclick: function (e) { var b = e.target; b.disabled = true; b.textContent = "Downloading…"; call("action=refresh", {}).then(function (j) { draw(j.data); say("Lists updated.", "ok"); }).catch(function (er) { b.disabled = false; b.textContent = "Download the lists now"; say(er.message, "err"); }); } }),
          el("small", { class: "wa-muted", text: "The server also refreshes them once a day (Automations > Security lists)." })]),
        el("div", { class: "wsc-g2" }, [field("Always allow", allow, "Your office, your own home, trusted partners. Always wins."), field("Always block", block, "Addresses that caused trouble.")]),
        field("Message people see", msg),
        field("Is the site behind Cloudflare?", cf, "Only choose Cloudflare if it really is, otherwise everyone looks like a proxy or nobody does.")]);
      var vpnCard = el("section", { class: "wa-card" }, [el("h2", { text: "VPN, proxy and Tor" }),
        el("p", { class: "wa-muted", text: "Everything is checked on your own server. Visitors' browsers never contact another service, and nothing is stored about normal visitors." }),
        choice("wsc-vpn", [["off", "Off", "No checks."], ["warn", "Warn only", "Show a notice and record it in the log."], ["block", "Block", "Stop them where you choose below."]], S.vpn_mode, function (v) { S.vpn_mode = v; vpnDetails.hidden = v === "off"; dirty(); }),
        vpnDetails]);
      vpnDetails.hidden = S.vpn_mode === "off";
      body.appendChild(vpnCard);

      // --- sign-in
      var mx = el("input", { type: "number", class: "wsc-in", min: "0", max: "50", value: String(S.login_max), oninput: function () { S.login_max = +mx.value; dirty(); } });
      var lk = el("input", { type: "number", class: "wsc-in", min: "1", max: "1440", value: String(S.login_lock), oninput: function () { S.login_lock = +lk.value; dirty(); } });
      var idl = el("select", { class: "wsc-in", onchange: function () { S.idle_minutes = +idl.value; dirty(); } }, [[0, "Never"], [15, "After 15 minutes"], [30, "After 30 minutes"], [60, "After 1 hour"], [120, "After 2 hours"], [480, "After 8 hours"]].map(function (o) { return el("option", { value: String(o[0]), text: o[1] }); }));
      idl.value = String(S.idle_minutes || 0); if (idl.value === "" ) idl.value = "0";
      var un = el("input", { type: "text", class: "wsc-in", placeholder: "Username" });
      body.appendChild(el("section", { class: "wa-card" }, [el("h2", { text: "Admin sign-in" }),
        el("div", { class: "wsc-g2" }, [field("Wrong passwords before a pause", mx, "0 turns it off."), field("Pause for (minutes)", lk)]),
        field("Sign out automatically when nobody uses the admin panel", idl, "A warning shows a minute before."),
        el("div", { class: "wsc-row" }, [un, el("button", { type: "button", class: "wa-btn sm", text: "Unlock this person now", onclick: function () { call("action=unlock", { login: un.value }).then(function (j) { say(j.message, "ok"); un.value = ""; }).catch(function (e) { say(e.message, "err"); }); } })]),
        el("p", { class: "wsc-note", text: "Also on: new-device emails and sign-in codes (Email Center > Automations)." })]));

      // --- log
      var logBox = el("div", { class: "wsc-log" }, [el("p", { class: "wa-muted", text: "Loading…" })]);
      var wk = D.week || {};
      body.appendChild(el("section", { class: "wa-card wsc-wide" }, [el("h2", { text: "Security log" }),
        el("div", { class: "wsc-stats" }, [["vpn_block", "Blocked (7 days)"], ["vpn_warn", "Noticed"], ["login_fail", "Wrong passwords"], ["login_locked", "Locks"]].map(function (x) { return el("div", null, [el("b", { text: String(wk[x[0]] || 0) }), el("span", { text: x[1] })]); })),
        logBox]));
      call("action=log").then(function (j) {
        logBox.innerHTML = "";
        if (!j.data.length) { logBox.appendChild(el("p", { class: "wa-muted", text: "Nothing yet." })); return; }
        logBox.appendChild(el("div", { class: "wsc-scroll" }, [el("table", null, [el("thead", null, [el("tr", null, ["When", "What", "IP", "Account", "Details"].map(function (h) { return el("th", { text: h }); }))]),
          el("tbody", null, j.data.slice(0, 100).map(function (r) { return el("tr", { class: "k-" + r.kind }, [el("td", { text: fdt(r.created_at) }), el("td", { text: KINDS[r.kind] || r.kind }), el("td", { text: r.ip || "" }), el("td", { text: r.login || "" }), el("td", { text: r.detail || "" })]); }))])]));
      }).catch(function (e) { logBox.innerHTML = ""; logBox.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });

      // --- save bar
      var bar = el("div", { class: "wsc-save" }, [el("span", { text: "You have unsaved changes" }), st,
        el("button", { type: "button", class: "wa-btn", text: "Undo", onclick: function () { draw(D); } }),
        el("button", { type: "button", class: "wa-btn wa-primary", text: "Save security settings", onclick: function (e) {
          var b = e.target; b.disabled = true;
          call("action=save", S).then(function (j) { try { sessionStorage.removeItem("wcnl:sec:admin"); } catch (x) {} draw(j.data); say(j.message + " Applying now…", "ok"); setTimeout(function () { location.reload(); }, 1200); }).catch(function (er) { b.disabled = false; say(er.message, "err"); });
        } })]);
      body.appendChild(bar);
      function dirty() { bar.classList.add("show"); }
    }
    function say(t, kind) {
      var n = document.getElementById("wsc-toast") || document.body.appendChild(el("div", { id: "wsc-toast", role: "status" }));
      n.textContent = t; n.className = "show " + (kind || ""); clearTimeout(n._t); n._t = setTimeout(function () { n.className = ""; }, 4200);
    }
  }

  var css = [
    ".wsc-top h1{font-size:26px;font-weight:800;margin:0 0 4px}.wsc-top p{margin:0 0 16px;max-width:780px}",
    ".wsc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,440px),1fr));gap:16px;align-items:start;padding-bottom:90px}.wsc-grid>*{min-width:0}.wsc-wide{grid-column:1/-1;width:100%;max-width:100%;min-width:0;overflow:hidden}.wsc-log{max-width:100%}",
    ".wsc-grid .wa-card{grid-template-columns:minmax(0,1fr);min-width:0;border:1px solid hsl(var(--border,214 32% 91%));border-top:3px solid #c9a227;border-radius:12px;padding:16px;background:hsl(var(--card,0 0% 100%))}",
    ".wsc-grid h2{font-size:17px;font-weight:700;margin:0 0 10px}.wsc-grid h3{font-size:14px;font-weight:700;margin:14px 0 6px;color:#0a1f44}html.dark .wsc-grid h3{color:#e8c95a}",
    ".wsc-me.good{border-top-color:#16a34a!important}.wsc-me.bad{border-top-color:#dc2626!important}.wsc-me ul{margin:4px 0 10px 18px;font-size:14px}.wsc-me p{margin:0 0 8px;font-size:14px}",
    ".wsc-seg{display:grid;gap:8px;margin-bottom:12px}.wsc-opt{display:flex;gap:10px;align-items:flex-start;border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px;padding:10px 12px;cursor:pointer}",
    ".wsc-opt:has(input:checked){border-color:#c9a227;background:rgba(201,162,39,.08)}.wsc-opt input{margin-top:3px;accent-color:#0a1f44}.wsc-opt span{display:grid;gap:2px}.wsc-opt small,.wsc-tl small,.wsc-f small{color:hsl(var(--muted-foreground,215 16% 47%));font-size:12.5px;line-height:1.4}",
    ".wsc-tg{display:flex;gap:12px;align-items:flex-start;padding:8px 0;border-bottom:1px dashed hsl(var(--border,214 32% 91%))}.wsc-tg:last-child{border-bottom:0}.wsc-tl{display:grid;gap:2px;cursor:pointer;min-width:0}.wsc-tl strong{font-size:14px}",
    ".wsc-sw{position:relative;flex:none;width:42px;height:24px;margin-top:1px;cursor:pointer}.wsc-sw input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}.wsc-knob{position:absolute;inset:0;border-radius:24px;background:#cbd5e1;transition:.2s}",
    ".wsc-knob::after{content:'';position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:.2s;box-shadow:0 1px 3px rgba(0,0,0,.3)}.wsc-sw input:checked+.wsc-knob{background:#0a1f44}.wsc-sw input:checked+.wsc-knob::after{transform:translateX(18px);background:#c9a227}",
    ".wsc-sw input:focus-visible+.wsc-knob{outline:2px solid #c9a227;outline-offset:2px}html.dark .wsc-sw input:checked+.wsc-knob{background:#c9a227}html.dark .wsc-sw input:checked+.wsc-knob::after{background:#0a1f44}",
    ".wsc-f{display:grid;gap:4px;margin:10px 0;font-size:13px;font-weight:600}.wsc-in{width:100%;min-width:0;border:1px solid hsl(var(--border,214 32% 91%));border-radius:8px;padding:8px 10px;font:inherit;font-weight:400;font-size:14px;background:hsl(var(--background,0 0% 100%));color:inherit}",
    ".wsc-g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:0 12px}.wsc-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}.wsc-row .wsc-in{flex:1 1 160px;width:auto}",
    ".wsc-note{font-size:13px;margin:12px 0 0;padding:10px 12px;border-radius:8px;background:rgba(201,162,39,.1);border-left:4px solid #c9a227}",
    ".wsc-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,120px),1fr));gap:8px;margin-bottom:12px}.wsc-stats div{border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px;padding:8px 10px;display:grid}.wsc-stats b{font-size:22px}.wsc-stats span{font-size:12px;color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".wsc-scroll{overflow:auto;max-height:420px}.wsc-log table{width:100%;border-collapse:collapse;font-size:13px}.wsc-log th,.wsc-log td{text-align:left;padding:6px 8px;border-bottom:1px solid hsl(var(--border,214 32% 91%));white-space:nowrap}.wsc-log td:last-child{white-space:normal;min-width:200px}",
    ".wsc-log tr.k-vpn_block td:nth-child(2),.wsc-log tr.k-login_locked td:nth-child(2){color:#dc2626;font-weight:600}",
    ".wsc-save{position:fixed;left:50%;bottom:16px;transform:translate(-50%,160%);transition:transform .25s;z-index:60;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;background:#0a1f44;color:#fff;border:2px solid #c9a227;border-radius:12px;padding:10px 14px;box-shadow:0 12px 30px rgba(0,0,0,.3);max-width:calc(100vw - 24px)}",
    ".wsc-save:not(.show){visibility:hidden}.wsc-save.show{transform:translate(-50%,0)}.wsc-save span{font-size:14px}.wsc-save .wa-btn{color:#fff;border-color:rgba(255,255,255,.35)}.wsc-save .wa-btn.wa-primary{background:#c9a227;color:#0a1f44;border-color:#c9a227}",
    "#wsc-toast{position:fixed;top:16px;left:50%;transform:translate(-50%,-150%);transition:transform .25s;z-index:2147483600;background:#0a1f44;color:#fff;border-left:5px solid #c9a227;border-radius:8px;padding:10px 16px;font-size:14px;max-width:min(560px,calc(100vw - 24px))}#wsc-toast.show{transform:translate(-50%,0)}#wsc-toast.err{border-left-color:#dc2626}",
    ".wsc-card-link{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;border:1px solid hsl(var(--border,214 32% 91%));border-left:5px solid #c9a227;border-radius:12px;padding:14px 16px;margin:0 0 16px;background:hsl(var(--card,0 0% 100%))}",
    ".wsc-card-link strong{font-size:16px}.wsc-card-link p{margin:2px 0 0;font-size:13px;color:hsl(var(--muted-foreground,215 16% 47%))}.wsc-card-link a{display:inline-flex;align-items:center;background:#0a1f44;color:#fff;border-radius:8px;padding:8px 16px;font-weight:700;font-size:14px}html.dark .wsc-card-link a{background:#c9a227;color:#0a1f44}"
  ].join("");
  function addCss() { if (!document.querySelector("style[data-wcnl=admin-security]")) { var s = document.createElement("style"); s.setAttribute("data-wcnl", "admin-security"); s.textContent = css; document.head.appendChild(s); } }

  var Comp = null;
  window.__wcnlAdminSecurityPage = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlSecurityPage() {
      var ref = React.useRef(null);
      React.useEffect(function () { if (window.__wcnlAdminBaseCss) window.__wcnlAdminBaseCss(); addCss(); render(ref.current); }, []);
      return J.jsx("div", { ref: ref, className: "wa-page", style: { maxWidth: 1240 } });
    };
    return Comp;
  };

  // "Security" card at the top of System Settings
  function base() { var m = location.pathname.match(/^(.*?)\/settings\/?$/); return m ? m[1] : null; }
  function inject() {
    var b = base(); if (b === null) return;
    var main = document.querySelector("main"); if (!main || main.querySelector(".wsc-card-link")) return;
    var wrap = main.firstElementChild; if (!wrap || !wrap.firstElementChild) return;
    addCss();
    var card = el("div", { class: "wsc-card-link" }, [el("div", null, [el("strong", { text: "Security" }), el("p", { text: "Screenshots, VPN and proxy blocking, sign-in protection and the security log." })]),
      el("a", { href: b + "/security", text: "Open Security", onclick: function (e) { if (window.__wcnlAdm && window.__wcnlAdm.go) { e.preventDefault(); window.__wcnlAdm.go("/security"); } } })]);
    wrap.insertBefore(card, wrap.firstElementChild.nextSibling);   // right under the page's own title row
  }
  var t = null;
  new MutationObserver(function () { if (t) return; t = setTimeout(function () { t = null; inject(); }, 150); }).observe(document.documentElement, { childList: true, subtree: true });
})();
