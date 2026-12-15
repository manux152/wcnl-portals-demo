/*!
 * WCNL private link page /secure-link/ (added 2026-12-15, Update 63). Not linked anywhere on the site and not indexed.
 * Opens from emails only:  #v=<token> confirm email · #p=<token> pay a fee · #i=<token> team invitation · ?cs=<id> back from Stripe.
 * The token is removed from the address bar straight away and kept only for this browser tab (sessionStorage).
 * Data: /api/secure_link.php (tokens are sent in the request body, never in URLs).
 */
(function () {
  var root = document.getElementById("wsl-root"); if (!root) return;
  var W = (window.WCNL = window.WCNL || {});
  var API = ["/api", "/public-portal/api"], apiBase = null, SK = "wcnl:sl";
  var HOME = (window.__WCNL_BASENAME || "").replace(/\/+$/, "") + "/";
  function req(body, path) {
    var list = apiBase ? [apiBase] : API, i = 0;
    return (function next() {
      if (i >= list.length) return Promise.reject(new Error("We could not reach the league website. Check your connection and try again."));
      var base = list[i++];
      return fetch(base + (path || "/secure_link.php"), { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: body ? JSON.stringify(body) : undefined, cache: "no-store", credentials: "omit" })
        .then(function (r) { return r.json().catch(function () { return null; }).then(function (j) {
          if (!j) throw { retry: true };
          apiBase = base;
          if (!r.ok || j.success === false) { var e = new Error(j.message || "Something went wrong"); e.code = j.code; e.status = r.status; throw e; }
          return j; }); })
        .catch(function (e) { if (e && e.retry || e instanceof TypeError) return next(); throw e; });
    })();
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v;
      else if (k.slice(0, 2) === "on" && typeof v === "function") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  var ICON = {
    check: '<path d="m5 12.5 4.2 4.2L19 7"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>'
  };
  function icon(n, sz) { var s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", sz || 22); s.setAttribute("height", sz || 22); s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "1.9"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round"); s.setAttribute("aria-hidden", "true"); s.innerHTML = ICON[n] || ""; return s; }

  // ---- read the link, then hide it from the address bar (and from history / screenshots of the URL)
  var kind = null, token = "", cs = "";
  var m = /^#(v|p|i)=([0-9a-f]{32,128})$/i.exec(location.hash || "");
  var q = new URLSearchParams(location.search);
  if (m) { kind = m[1]; token = m[2].toLowerCase(); }
  else if (q.get("cs")) { kind = "s"; cs = q.get("cs"); }
  else { try { var sv = JSON.parse(sessionStorage.getItem(SK) || "null"); if (sv && sv.k && sv.t) { kind = sv.k; token = sv.t; } } catch (e) {} }
  if (kind && kind !== "s" && token) { try { sessionStorage.setItem(SK, JSON.stringify({ k: kind, t: token })); } catch (e) {} }
  try { history.replaceState(null, "", location.pathname); } catch (e) {}
  // another email link opened in this same tab: start again with that link
  window.addEventListener("hashchange", function () { if (/^#(v|p|i)=/.test(location.hash)) location.reload(); });

  var brand = { site_name: "", short_name: "" };
  try { var cb = JSON.parse(localStorage.getItem("wcnl:brand") || "null"); if (cb && cb.site_name) brand = cb; } catch (e) {}
  var nameEl = el("span", { class: "wsl-name", text: brand.site_name || "League" }), crest = el("span", { class: "wsl-crest", text: initials(brand.short_name || brand.site_name || "WC") });
  function initials(n) { return String(n).replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).filter(Boolean).slice(0, 3).map(function (w) { return w[0]; }).join("").toUpperCase().slice(0, 3) || "WC"; }
  req(null, "/site_extras.php").then(function (j) { var b = j.data && j.data.branding; if (b && b.site_name) { brand = b; nameEl.textContent = b.site_name; crest.textContent = initials(b.short_name || b.site_name); document.title = "Secure page · " + b.site_name; } }, function () {});

  css();
  var main = el("main", { class: "wsl-main" });
  root.innerHTML = "";
  root.appendChild(el("div", { class: "wsl-wrap" }, [el("header", { class: "wsl-top" }, [el("a", { class: "wsl-brand", href: HOME }, [crest, nameEl]), el("span", { class: "wsl-safe" }, [icon("lock", 15), "Private page"])]), main,
    el("footer", { class: "wsl-foot", text: "This page only opens from a personal email link. Do not share your link." })]));

  function card(kids, cls) { main.innerHTML = ""; var c = el("section", { class: "wsl-card " + (cls || "") }, kids); main.appendChild(c); return c; }
  function msgCard(ic, cls, title, text, extra) { return card([el("div", { class: "wsl-badge " + cls }, [icon(ic, 30)]), el("h1", { text: title }), el("p", { text: text }), extra || null, el("a", { class: "wsl-btn ghost", href: HOME, text: "Go to the website" })], "center"); }
  function loading(t) { card([el("div", { class: "wsl-spin", "aria-hidden": "true" }), el("p", { class: "wsl-muted", text: t || "Checking your link…" })], "center"); }
  function forget() { try { sessionStorage.removeItem(SK); } catch (e) {} }

  if (!kind) { msgCard("lock", "", "This page needs a link", "Open the link from your email. If it has expired, ask the league office to send a new one."); return; }

  if (kind === "v") {
    loading("Confirming your email…");
    req({ action: "verify", token: token }).then(function (j) { forget(); msgCard("check", "ok", "Email confirmed", j.message); },
      function (e) { forget(); msgCard("x", "bad", "We could not confirm your email", e.message); });
    return;
  }
  if (kind === "i") {
    loading("Opening your invitation…");
    req({ action: "invite", token: token }).then(function (j) {
      main.innerHTML = ""; var host = el("div", { class: "wsl-inv" }); main.appendChild(host);
      if (!W.renderTeamJoinPage) { msgCard("x", "bad", "Something is missing", "Please try again in a moment."); return; }
      W.renderTeamJoinPage(host, { bare: true, invite: { token: token, email: j.data.email, name: j.data.name, team: j.data.team, message: j.data.message } });
      var mo = new MutationObserver(function () { if (host.querySelector(".wtj-done")) { forget(); mo.disconnect(); } }); mo.observe(host, { childList: true, subtree: true });
    }, function (e) { forget(); msgCard("x", "bad", "This invitation is not valid", e.message); });
    return;
  }
  if (kind === "s") {
    if (cs === "cancel") { msgCard("card", "", "Card payment cancelled", "Nothing was charged. Use the link in your email to try again while it is still valid."); return; }
    loading("Checking your card payment…");
    (function poll(n) {
      req({ action: "stripe_return", cs: cs }).then(function (j) {
        var st = j.data.state;
        if (st === "ok") { forget(); msgCard("check", "ok", "Payment received", "Thank you. Your payment for " + j.data.title + " is complete. A receipt is on its way to your email."); }
        else if (st === "failed") msgCard("x", "bad", "Payment not completed", "Your card was not charged. Use the link in your email to try again while it is still valid.");
        else if (n < 8) setTimeout(function () { poll(n + 1); }, 2500);
        else msgCard("clock", "", "Payment is being processed", "Your bank is still confirming the payment. We email you a receipt as soon as it goes through.");
      }, function (e) { msgCard("x", "bad", "We could not check the payment", e.message); });
    })(0);
    return;
  }

  // ---- pay
  loading("Opening your payment page…");
  req({ action: "pay_info", token: token }).then(function (j) { payView(j.data); }, function (e) {
    forget();
    msgCard(e.code === "used" ? "check" : "clock", e.code === "used" ? "ok" : "bad", e.code === "used" ? "Nothing to pay" : "This payment link no longer works", e.message);
  });

  var LOOK = { mtn: ["MTN MoMo", "wsl-mtn", "phone"], airtel: ["Airtel Money", "wsl-air", "phone"], mpesa: ["M-Pesa", "wsl-mp", "phone"], stripe: ["Card", "wsl-card-p", "card"] };
  function provAmount(d, p) {
    var v = d.amount * (p.rate || 1);
    if (p.id === "mpesa") return "KES " + Math.ceil(v).toLocaleString();
    if (p.id === "stripe") return p.currency + " " + (["UGX", "RWF", "JPY", "XAF", "XOF", "BIF"].indexOf(p.currency) >= 0 ? Math.round(v).toLocaleString() : v.toFixed(2));
    return p.currency + " " + Math.ceil(v).toLocaleString();
  }
  function payView(d) {
    var exp = d.expires_at ? new Date(d.expires_at) : null;
    var left = el("span", { class: "wsl-left" });
    function tick() { if (!exp) return; var ms = exp - Date.now(); if (ms <= 0) { left.textContent = "This link has expired"; return; } var h = Math.floor(ms / 3600000), mi = Math.floor(ms % 3600000 / 60000); left.textContent = "Link works for " + (h ? h + " h " : "") + mi + " min more"; }
    tick(); var ti = setInterval(tick, 30000);
    var provs = d.providers || [];
    var sel = provs.length === 1 ? provs[0].id : null;
    var list = el("div", { class: "wsl-provs", role: "radiogroup", "aria-label": "Payment method" });
    var phone = el("input", { type: "tel", inputmode: "tel", autocomplete: "tel", id: "wsl-phone", placeholder: "e.g. 0772 123 456" });
    var phoneRow = el("div", { class: "wsl-f", hidden: true }, [el("label", { for: "wsl-phone", text: "Mobile money number" }), phone, el("small", { class: "wsl-muted", text: "The number that will approve the payment. You get a prompt on that phone." })]);
    var msg = el("p", { class: "wsl-msg", role: "alert" });
    var btn = el("button", { type: "button", class: "wsl-btn", text: "Pay " + d.amount_text, disabled: !sel });
    function drawProvs() {
      list.innerHTML = "";
      provs.forEach(function (p) {
        var L = LOOK[p.id] || [p.label, "", "card"];
        list.appendChild(el("button", { type: "button", role: "radio", "aria-checked": String(sel === p.id), class: "wsl-prov " + L[1] + (sel === p.id ? " on" : ""), onclick: function () { sel = p.id; drawProvs(); } }, [
          el("span", { class: "wsl-pi" }, [icon(L[2], 20)]), el("span", { class: "wsl-pt" }, [el("b", { text: L[0] }), el("small", { text: provAmount(d, p) + (p.test ? " · test mode" : "") })]), el("span", { class: "wsl-radio", "aria-hidden": "true" })]));
      });
      var p = provs.filter(function (x) { return x.id === sel; })[0];
      phoneRow.hidden = !(p && p.needs_phone); btn.disabled = !p;
      if (p) btn.textContent = p.id === "stripe" ? "Continue to card payment" : "Send payment prompt";
    }
    drawProvs();
    btn.addEventListener("click", function () {
      var p = provs.filter(function (x) { return x.id === sel; })[0]; if (!p) return;
      msg.textContent = ""; btn.disabled = true; btn.textContent = p.id === "stripe" ? "Opening secure card page…" : "Sending prompt…";
      req({ action: "pay_start", token: token, provider: p.id, phone: phone.value }).then(function (j) {
        if (j.data.redirect) { location.href = j.data.redirect; return; }
        clearInterval(ti); waitView(d, p, j.data);
      }, function (e) { btn.disabled = false; drawProvs(); msg.textContent = e.message; if (e.code) { clearInterval(ti); forget(); msgCard("clock", "bad", "This payment link no longer works", e.message); } });
    });
    var first = (d.name || "").trim();
    card([
      el("p", { class: "wsl-hi", text: first ? "Hello " + first + "," : "Hello," }),
      el("h1", { text: d.title }),
      el("div", { class: "wsl-amt" }, [el("small", { text: "Amount to pay" }), el("b", { text: d.amount_text }), el("small", { text: "Reference " + d.reference })]),
      exp ? el("p", { class: "wsl-exp" }, [icon("clock", 16), left]) : null,
      provs.length ? el("h2", { text: "Choose how to pay" }) : null,
      provs.length ? list : el("p", { class: "wsl-warn", text: "Online payment is not switched on yet. Please contact the league office to pay, and quote reference " + d.reference + "." }),
      phoneRow, msg, provs.length ? btn : null,
      el("p", { class: "wsl-muted small", text: "This link is only for you. It stops working after you pay." })]);
  }
  function waitView(d, p, start) {
    var status = el("p", { class: "wsl-muted", text: start.message });
    card([el("div", { class: "wsl-badge pulse" }, [icon("phone", 30)]), el("h1", { text: "Check your phone" }), status, el("div", { class: "wsl-spin", "aria-hidden": "true" }),
      el("p", { class: "wsl-muted small", text: "Keep this page open. It updates by itself when the payment goes through." })], "center");
    var n = 0;
    (function poll() {
      n++;
      req({ action: "pay_status", token: token, tx: start.tx }).then(function (j) {
        var st = j.data.state;
        if (st === "ok") { forget(); msgCard("check", "ok", "Payment received", "Thank you. " + d.amount_text + " for " + d.title + " has been paid. A receipt is on its way to your email."); return; }
        if (st === "failed") { card([el("div", { class: "wsl-badge bad" }, [icon("x", 30)]), el("h1", { text: "Payment not completed" }), el("p", { text: "The prompt was declined, cancelled or timed out. No money was taken." }),
          el("button", { type: "button", class: "wsl-btn", text: "Try again", onclick: function () { loading(); req({ action: "pay_info", token: token }).then(function (k) { payView(k.data); }, function (e) { msgCard("x", "bad", "This payment link no longer works", e.message); }); } })], "center"); return; }
        if (n > 40) { status.textContent = "Still waiting. If you approved the payment, it will show here shortly; you can also close this page and wait for the receipt email."; }
        setTimeout(poll, n < 12 ? 4000 : 8000);
      }, function () { setTimeout(poll, 8000); });
    })();
  }

  function css() {
    var s = el("style", { "data-wcnl": "secure-link" });
    s.textContent = [
      ".wsl-wrap{min-height:calc(var(--wvh,1vh)*100);display:flex;flex-direction:column;align-items:center;padding:0 14px 24px;box-sizing:border-box}",
      ".wsl-top{width:100%;max-width:720px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:16px 2px}",
      ".wsl-brand{display:flex;align-items:center;gap:10px;color:#0a1f44;text-decoration:none;font-weight:800;min-width:0}.wsl-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".wsl-crest{width:38px;height:38px;flex:none;border-radius:50%;display:grid;place-items:center;background:#0a1f44;color:#e6c65a;border:2px solid #c9a227;font-size:12px;letter-spacing:.04em}",
      ".wsl-safe{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:#166534;background:#dcfce7;padding:5px 10px;border-radius:999px;white-space:nowrap}",
      ".wsl-main{width:100%;max-width:720px;flex:1}.wsl-card{background:#fff;border:1px solid #e2e8f0;border-top:4px solid #c9a227;border-radius:18px;padding:clamp(18px,4vw,32px);box-shadow:0 12px 36px rgba(10,31,68,.08);display:grid;gap:14px;max-width:560px;margin:0 auto}",
      ".wsl-card.center{text-align:center;justify-items:center}.wsl-card h1{margin:0;font-size:clamp(21px,3vw,27px);color:#0a1f44;line-height:1.25}.wsl-card h2{margin:6px 0 0;font-size:15px;color:#0a1f44}.wsl-card p{margin:0;line-height:1.5}",
      ".wsl-hi{color:#475569}.wsl-muted{color:#64748b}.wsl-muted.small,.small{font-size:13px}",
      ".wsl-badge{width:68px;height:68px;border-radius:50%;display:grid;place-items:center;background:#0a1f44;color:#e6c65a;border:2px solid #c9a227}.wsl-badge.ok{background:#166534;color:#fff;border-color:#86efac}.wsl-badge.bad{background:#7f1d1d;color:#fff;border-color:#fca5a5}",
      ".wsl-badge.pulse{animation:wslp 1.6s ease-in-out infinite}@keyframes wslp{50%{transform:scale(1.06);box-shadow:0 0 0 10px rgba(201,162,39,.15)}}",
      ".wsl-amt{display:grid;gap:2px;padding:14px 16px;border-radius:14px;background:#0a1f44;color:#fff}.wsl-amt b{font-size:clamp(26px,5vw,34px);color:#e6c65a;letter-spacing:.01em}.wsl-amt small{color:#cbd5e1}",
      ".wsl-exp{display:flex;align-items:center;gap:6px;color:#92400e;font-size:13.5px;font-weight:600}",
      ".wsl-provs{display:grid;gap:8px}.wsl-prov{display:grid;grid-template-columns:40px minmax(0,1fr) 22px;gap:12px;align-items:center;width:100%;text-align:left;padding:12px 14px;border-radius:14px;border:2px solid #e2e8f0;background:#fff;color:inherit;font:inherit;cursor:pointer}",
      ".wsl-prov:hover{border-color:#c9a227}.wsl-prov.on{border-color:#0a1f44;box-shadow:0 0 0 3px rgba(201,162,39,.35)}.wsl-pt{display:grid;min-width:0}.wsl-pt small{color:#64748b}",
      ".wsl-pi{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;color:#fff;background:#0a1f44}.wsl-mtn .wsl-pi{background:#ffcb05;color:#111}.wsl-air .wsl-pi{background:#e4002b}.wsl-mp .wsl-pi{background:#00a650}.wsl-card-p .wsl-pi{background:#635bff}",
      ".wsl-radio{width:20px;height:20px;border-radius:50%;border:2px solid #94a3b8}.wsl-prov.on .wsl-radio{border:6px solid #0a1f44}",
      ".wsl-f{display:grid;gap:5px}.wsl-f[hidden]{display:none}.wsl-f label{font-weight:700;font-size:14px}.wsl-f input{padding:13px 14px;border:1px solid #cbd5e1;border-radius:12px;font:inherit;font-size:17px;background:#fff;color:#0f172a;min-width:0}",
      ".wsl-f input:focus{outline:2px solid #c9a227;outline-offset:1px}",
      ".wsl-btn{display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:0 22px;border-radius:14px;border:0;background:#0a1f44;color:#fff;font:inherit;font-weight:800;font-size:16px;cursor:pointer;box-shadow:inset 0 -3px 0 #c9a227;text-decoration:none;width:100%;box-sizing:border-box}",
      ".wsl-btn:disabled{opacity:.55;cursor:not-allowed}.wsl-btn.ghost{background:transparent;color:#0a1f44;border:1px solid #cbd5e1;box-shadow:none;min-height:44px;font-weight:700;width:auto}",
      ".wsl-msg{color:#b91c1c;font-weight:600}.wsl-msg:empty{display:none}.wsl-warn{padding:12px 14px;border-radius:12px;background:#fef3c7;color:#78350f}",
      ".wsl-spin{width:34px;height:34px;border-radius:50%;border:3px solid #e2e8f0;border-top-color:#c9a227;animation:wsls 1s linear infinite}@keyframes wsls{to{transform:rotate(360deg)}}",
      ".wsl-foot{max-width:560px;text-align:center;font-size:12px;color:#64748b;margin-top:18px}.wsl-inv{max-width:860px;margin:0 auto}",
      "@media(prefers-reduced-motion:reduce){.wsl-spin,.wsl-badge.pulse{animation:none}}",
      "html.dark .wsl-brand,html.dark .wsl-card h1,html.dark .wsl-card h2{color:#f1f5f9}html.dark .wsl-card,html.dark .wsl-prov{background:#111827;border-color:#1f2937}html.dark .wsl-card{border-top-color:#c9a227}",
      "html.dark .wsl-hi,html.dark .wsl-muted,html.dark .wsl-pt small,html.dark .wsl-foot{color:#94a3b8}html.dark .wsl-prov.on{border-color:#c9a227}html.dark .wsl-prov.on .wsl-radio{border-color:#c9a227}",
      "html.dark .wsl-f input{background:#0b1220;border-color:#334155;color:#f1f5f9}html.dark .wsl-btn.ghost{color:#e6c65a;border-color:#c9a227}html.dark .wsl-exp{color:#fcd34d}html.dark .wsl-safe{background:rgba(22,163,74,.18);color:#86efac}html.dark .wsl-msg{color:#fca5a5}"
    ].join("\n");
    document.head.appendChild(s);
  }
})();
