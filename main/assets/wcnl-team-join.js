/*!
 * WCNL public "Join the league" team application (added 2026-12-15, Update 63).
 * Route /join-the-league (mounted by the bundle via WCNL.renderTeamJoinPage). The page is not in any menu:
 * the league shares its address, or invites clubs with a private link (/secure-link/#i=...), which opens this
 * same form prefilled even while the public form is switched off. Data: /api/team_join.php.
 */
(function () {
  if (window.__wcnlTeamJoin) return; window.__wcnlTeamJoin = 1;
  var W = (window.WCNL = window.WCNL || {});
  var API = ["/api", "/public-portal/api"], apiBase = null;
  function req(path, body) {
    var list = apiBase ? [apiBase] : API, i = 0;
    return (function next() {
      if (i >= list.length) return Promise.reject(new Error("This form is unavailable right now. Please try again later."));
      var base = list[i++];
      return fetch(base + path, body ? { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body) } : { headers: { Accept: "application/json" } })
        .then(function (r) { return r.json().catch(function () { return null; }).then(function (j) {
          if (!j) throw { retry: true };
          apiBase = base;
          if (!r.ok || j.success === false) { var e = new Error(j.message || "Something went wrong"); e.errors = j.errors || {}; e.code = j.code; throw e; }
          return j.data; }); })
        .catch(function (e) { if (e && e.retry || e instanceof TypeError) return next(); throw e; });
    })();
  }
  W.tjReq = req;
  // footer link "Clubs: join the league" only while the public form is open (checked at most every 10 minutes)
  (function () {
    var st = document.createElement("style"); st.textContent = "html:not(.wcnl-tj-open) .wcnl-tj-foot,html:not(.wcnl-tj-open) header a[href$=\"/join-the-league\"],html:not(.wcnl-tj-open) nav a[href$=\"/join-the-league\"],html:not(.wcnl-tj-open) .wnm-panel a[href$=\"/join-the-league\"]{display:none!important}"; (document.head || document.documentElement).appendChild(st);
    function set(o) { document.documentElement.classList.toggle("wcnl-tj-open", !!o); }
    try { var c = JSON.parse(sessionStorage.getItem("wcnl:tj") || "null"); if (c && Date.now() - c.t < 600000) { set(c.o); return; } } catch (e) {}
    if (document.getElementById("wsl-root")) return;
    req("/team_join.php?action=status").then(function (d) { set(d.open); try { sessionStorage.setItem("wcnl:tj", JSON.stringify({ t: Date.now(), o: !!d.open })); } catch (e) {} }, function () {});
  })();
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v;
      else if (k.slice(0, 2) === "on" && typeof v === "function") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  var ICON = {
    shield: '<path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Z"/>',
    check: '<path d="m5 12.5 4.2 4.2L19 7"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 8"/>'
  };
  function icon(n, sz) { var s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", sz || 22); s.setAttribute("height", sz || 22); s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "1.8"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round"); s.setAttribute("aria-hidden", "true"); s.innerHTML = ICON[n] || ""; return s; }
  function money(n, txt) { return W.money ? W.money(n) : txt || String(n); }
  function shrink(file) {
    return new Promise(function (ok, bad) {
      if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return bad(new Error("Use a PNG, JPG or WebP picture."));
      var fr = new FileReader(); fr.onerror = function () { bad(new Error("Could not read the picture.")); };
      fr.onload = function () { var im = new Image(); im.onload = function () {
        var m = 512, sc = Math.min(1, m / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL("image/png")); }; im.onerror = function () { bad(new Error("That file is not a picture.")); }; im.src = fr.result; };
      fr.readAsDataURL(file);
    });
  }

  /** opts: { invite: {token, email, name, team, message} } */
  W.renderTeamJoinPage = function (node, opts) {
    opts = opts || {}; css();
    node.innerHTML = "";
    var inv = opts.invite || null;
    var page = el("div", { class: "wtj-page" + (opts.bare ? "" : " container mx-auto px-4 pt-24 pb-16") });
    var sub = inv ? "You have been invited to apply. Fill in your club's details below. This form is only for you." : "Apply to enter your team. It takes about five minutes.";
    // on the main site the title becomes the navy and gold page banner (wcnl-page-banner.js); the private page keeps a simple heading
    var head = opts.bare ? el("div", { class: "wtj-head" }, [el("span", { class: "wtj-kick", text: inv ? "Private invitation" : "Clubs" }), el("h1", { text: "Join the league" }), el("p", { text: sub })])
      : el("div", { class: "wtj-head" }, [el("h1", { class: "text-4xl font-bold", text: "Join the league" }), el("p", { text: sub })]);
    var box = el("div", { class: "wtj-box" }, [el("p", { class: "wtj-load", text: "Loading…" })]);
    page.appendChild(head); page.appendChild(box); node.appendChild(page);
    req("/team_join.php?action=status").then(function (st) {
      if (!st.open && !inv) return closed(box);
      form(box, st, inv);
    }, function (e) { box.innerHTML = ""; box.appendChild(el("p", { class: "wtj-err", text: e.message })); });
  };
  function closed(box) {
    box.innerHTML = "";
    box.appendChild(el("div", { class: "wtj-card wtj-done" }, [el("div", { class: "wtj-badge" }, [icon("lock", 30)]), el("h2", { text: "Applications are closed" }),
      el("p", { text: "The league is not taking new teams through the website right now. Contact the league office if you would like to join." }),
      el("a", { class: "wtj-btn", href: (window.__WCNL_BASENAME || "") + "/contact", text: "Contact the league" })]));
  }
  function form(box, st, inv) {
    box.innerHTML = "";
    var F = {}, errs = {};
    function inp(name, label, attrs, hint, full) {
      var i = attrs && attrs.tag === "textarea" ? el("textarea", Object.assign({ name: name, id: "wtj-" + name, rows: 3 }, attrs, { tag: null })) : attrs && attrs.tag === "select" ? attrs.node : el("input", Object.assign({ name: name, id: "wtj-" + name, type: "text" }, attrs || {}));
      if (attrs && attrs.tag === "select") { i.name = name; i.id = "wtj-" + name; }
      F[name] = i; var er = el("small", { class: "wtj-fe", id: "wtj-" + name + "-e" }); errs[name] = er; i.setAttribute("aria-describedby", "wtj-" + name + "-e");
      return el("div", { class: "wtj-f" + (full ? " full" : "") }, [el("label", { for: "wtj-" + name, text: label }), i, hint ? el("small", { class: "wtj-h", text: hint }) : null, er]);
    }
    var divSel = el("select", {}, [el("option", { value: "", text: "No preference" })].concat((st.divisions || []).map(function (d) { return el("option", { value: d, text: d }); })));
    var logoData = null, logoPrev = el("div", { class: "wtj-logo" }, [icon("image", 26)]);
    var file = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp", "data-wcnl-noedit": "1", class: "wtj-file", id: "wtj-logo" });
    var logoErr = el("small", { class: "wtj-fe" });
    file.addEventListener("change", function () { var f = file.files && file.files[0]; if (!f) return; logoErr.textContent = "";
      shrink(f).then(function (d) { logoData = d; logoPrev.innerHTML = ""; logoPrev.appendChild(el("img", { src: d, alt: "Team badge preview" })); }, function (e) { logoErr.textContent = e.message; }); });
    var consent = el("input", { type: "checkbox", id: "wtj-consent" }); errs.consent = el("small", { class: "wtj-fe" });
    var hp = el("input", { type: "text", name: "website", tabindex: "-1", autocomplete: "off", class: "wtj-hp", "aria-hidden": "true" });
    var msg = el("p", { class: "wtj-msg", role: "alert" });
    var send = el("button", { type: "submit", class: "wtj-btn", text: "Send application" });
    var intro = st.intro ? el("p", { class: "wtj-intro", text: st.intro }) : null;
    var feeNote = st.fee > 0 ? el("div", { class: "wtj-fee" }, [el("span", { text: "Team registration fee" }), el("b", { text: money(st.fee, st.fee_text) }), el("small", { text: "Only paid after your team is accepted, from a private link we email you." })]) : null;
    if (inv && inv.message) intro = el("p", { class: "wtj-intro", text: "“" + inv.message + "”" });
    var f = el("form", { class: "wtj-card", novalidate: true }, [intro, feeNote,
      el("h2", { text: "Your club" }),
      el("div", { class: "wtj-grid" }, [
        inp("team_name", "Team name", { maxlength: 80, autocomplete: "organization", required: true, value: inv && inv.team || "" }),
        inp("short_name", "Short name (optional)", { maxlength: 12, placeholder: "e.g. LRFC" }),
        inp("town", "Town or area", { maxlength: 80, required: true }),
        inp("home_ground", "Home ground (optional)", { maxlength: 120 }),
        inp("founded", "Year founded (optional)", { inputmode: "numeric", maxlength: 4, placeholder: "e.g. 2012" }),
        inp("division_pref", "Division you would like (optional)", { tag: "select", node: divSel })
      ]),
      el("div", { class: "wtj-logorow" }, [logoPrev, el("div", {}, [el("label", { for: "wtj-logo", class: "wtj-btn ghost", text: "Add team badge (optional)" }), file, el("small", { class: "wtj-h", text: "A square picture works best." }), logoErr])]),
      el("h2", { text: "Contact person" }),
      el("div", { class: "wtj-grid" }, [
        inp("contact_name", "Full name", { maxlength: 80, autocomplete: "name", required: true, value: inv && inv.name || "" }),
        inp("contact_role", "Role (optional)", { maxlength: 60, placeholder: "e.g. Secretary, Chairperson" }),
        inp("email", "Email", { type: "email", maxlength: 190, autocomplete: "email", required: true, value: inv && inv.email || "" }, st.verify_email && !inv ? "We email you a link to confirm this address. One application per email." : "One application per email."),
        inp("phone", "Phone", { type: "tel", maxlength: 30, autocomplete: "tel", inputmode: "tel", required: true })
      ]),
      inp("message", "Anything else we should know? (optional)", { tag: "textarea", maxlength: 1200 }, null, true),
      el("label", { class: "wtj-check" }, [consent, el("span", { text: "The details are correct and I am allowed to apply for this club. The league may contact me about this application." })]), errs.consent,
      hp, msg, send]);
    f.addEventListener("submit", function (e) {
      e.preventDefault(); Object.keys(errs).forEach(function (k) { errs[k].textContent = ""; if (F[k]) F[k].removeAttribute("aria-invalid"); }); msg.textContent = "";
      var b = { website: hp.value, consent: consent.checked, logo: logoData, invite_token: inv ? inv.token : "" };
      Object.keys(F).forEach(function (k) { b[k] = F[k].value; });
      send.disabled = true; send.textContent = "Sending…";
      req("/team_join.php?action=submit", b).then(function (r) { done(box, r, b); }, function (er) {
        send.disabled = false; send.textContent = "Send application"; msg.textContent = er.message;
        var first = null; Object.keys(er.errors || {}).forEach(function (k) { if (errs[k]) { errs[k].textContent = er.errors[k]; if (F[k]) { F[k].setAttribute("aria-invalid", "true"); first = first || F[k]; } } });
        if (first) first.focus();
      });
    });
    box.appendChild(f);
  }
  function done(box, r, b) {
    box.innerHTML = "";
    var steps = r.next === "verify" ? [["Confirm your email", "We have sent a Confirm button to " + b.email + ". It works once, so open it soon (check spam too)."], ["We review your application", "The league office checks your details and emails you."], r.fee_text ? ["Pay the team fee", "If you are accepted, we email you a private payment link for " + r.fee_text + "."] : null]
      : r.next === "approved" ? [[r.fee_text ? "Pay the team fee" : "Welcome to the league", r.fee_text ? "Your team has been accepted. Check your email for your private payment link (" + r.fee_text + ")." : "Your team has been accepted. Check your email for the next steps."]]
      : [["We review your application", "The league office checks your details and emails you."], r.fee_text ? ["Pay the team fee", "If you are accepted, we email you a private payment link for " + r.fee_text + "."] : null];
    box.appendChild(el("div", { class: "wtj-card wtj-done" }, [el("div", { class: "wtj-badge ok" }, [icon("check", 32)]), el("h2", { text: "Application sent" }),
      el("p", { text: "Thank you. We have received the application for " + r.team + "." }),
      el("div", { class: "wtj-ref" }, [el("small", { text: "Your reference" }), el("b", { text: r.ref })]),
      el("ol", { class: "wtj-steps" }, steps.filter(Boolean).map(function (s) { return el("li", {}, [el("b", { text: s[0] }), el("span", { text: s[1] })]); }))]));
    try { box.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {}
  }
  var styled = false;
  function css() {
    if (styled) return; styled = true;
    var s = el("style", { "data-wcnl": "team-join" });
    s.textContent = [
      ".wtj-page{max-width:860px;margin:0 auto}.wtj-head{margin-bottom:18px}.wtj-kick{display:inline-block;font-size:12px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#a8861c}",
      ".wtj-head h1{margin:4px 0 6px;font-size:clamp(26px,3.4vw,38px);font-weight:800;color:#0a1f44}.wtj-head p{margin:0;color:#475569;max-width:60ch}",
      ".wtj-card{background:#fff;border:1px solid #e2e8f0;border-top:4px solid #c9a227;border-radius:16px;padding:clamp(16px,3vw,28px);box-shadow:0 10px 30px rgba(10,31,68,.06);display:grid;gap:14px}",
      ".wtj-card h2{margin:6px 0 0;font-size:18px;color:#0a1f44}.wtj-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 16px}",
      ".wtj-f{display:grid;gap:5px;min-width:0}.wtj-f.full{grid-column:1/-1}.wtj-f label{font-weight:600;font-size:14px;color:#1e293b}",
      ".wtj-f input,.wtj-f select,.wtj-f textarea{width:100%;min-width:0;box-sizing:border-box;padding:11px 12px;border:1px solid #cbd5e1;border-radius:10px;font:inherit;font-size:15px;background:#fff;color:#0f172a}",
      ".wtj-f input:focus,.wtj-f select:focus,.wtj-f textarea:focus{outline:2px solid #c9a227;outline-offset:1px;border-color:#c9a227}.wtj-f [aria-invalid=true]{border-color:#dc2626}",
      ".wtj-h{color:#64748b;font-size:12.5px}.wtj-fe{color:#b91c1c;font-size:12.5px;min-height:0}.wtj-fe:empty{display:none}",
      ".wtj-logorow{display:flex;gap:14px;align-items:center}.wtj-logo{width:72px;height:72px;flex:none;border-radius:50%;display:grid;place-items:center;background:#f1f5f9;color:#94a3b8;border:2px dashed #cbd5e1;overflow:hidden}.wtj-logo img{width:100%;height:100%;object-fit:contain;background:#fff}",
      ".wtj-file{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}.wtj-logorow>div{display:grid;gap:4px;justify-items:start}",
      ".wtj-check{display:flex;gap:10px;align-items:flex-start;font-size:14px;color:#334155}.wtj-check input{width:20px;height:20px;flex:none;margin-top:1px;accent-color:#0a1f44}",
      ".wtj-hp{position:absolute;left:-9999px;width:1px;height:1px}.wtj-msg{margin:0;color:#b91c1c;font-weight:600}.wtj-msg:empty{display:none}",
      ".wtj-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:0 22px;border-radius:12px;border:0;background:#0a1f44;color:#fff;font:inherit;font-weight:700;font-size:15px;cursor:pointer;box-shadow:inset 0 -3px 0 #c9a227}",
      ".wtj-btn:disabled{opacity:.6;cursor:wait}.wtj-btn.ghost{background:transparent;color:#0a1f44;border:1px solid #0a1f44;box-shadow:none;min-height:40px;padding:0 14px;font-size:14px}",
      ".wtj-intro{margin:0;padding:12px 14px;border-radius:12px;background:#fffbeb;border:1px solid #f3e2a6;color:#78350f}",
      ".wtj-fee{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;align-items:baseline;padding:12px 14px;border-radius:12px;background:#0a1f44;color:#fff}.wtj-fee b{font-size:20px;color:#e6c65a;justify-self:end}.wtj-fee small{grid-column:1/-1;color:#cbd5e1}",
      ".wtj-done{text-align:center;justify-items:center}.wtj-done p{margin:0;color:#475569;max-width:52ch}.wtj-badge{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;background:#0a1f44;color:#e6c65a;border:2px solid #c9a227}.wtj-badge.ok{background:#166534;color:#fff;border-color:#86efac}",
      ".wtj-ref{display:grid;gap:2px;padding:10px 18px;border-radius:12px;border:1px dashed #c9a227}.wtj-ref small{color:#64748b}.wtj-ref b{font-size:20px;letter-spacing:.08em;color:#0a1f44}",
      ".wtj-steps{text-align:left;display:grid;gap:10px;margin:4px 0 0;padding-left:22px;max-width:520px}.wtj-steps li{padding-left:4px}.wtj-steps b{display:block;color:#0a1f44}.wtj-steps span{color:#475569;font-size:14px}",
      ".wtj-load,.wtj-err{padding:20px;text-align:center;color:#64748b}.wtj-err{color:#b91c1c}",
      "@media(max-width:640px){.wtj-grid{grid-template-columns:minmax(0,1fr)}.wtj-card{border-radius:14px}.wtj-btn{width:100%}.wtj-logorow .wtj-btn{width:auto}}",
      "html.dark .wtj-head h1,html.dark .wtj-card h2,html.dark .wtj-steps b,html.dark .wtj-ref b{color:#f1f5f9}html.dark .wtj-head p,html.dark .wtj-done p,html.dark .wtj-steps span{color:#cbd5e1}",
      "html.dark .wtj-card{background:#111827;border-color:#1f2937;border-top-color:#c9a227;box-shadow:none}html.dark .wtj-f label,html.dark .wtj-check{color:#e5e7eb}",
      "html.dark .wtj-f input,html.dark .wtj-f select,html.dark .wtj-f textarea{background:#0b1220;border-color:#334155;color:#f1f5f9}html.dark .wtj-logo{background:#0b1220;border-color:#334155}",
      "html.dark .wtj-btn.ghost{color:#e6c65a;border-color:#c9a227}html.dark .wtj-intro{background:rgba(201,162,39,.1);border-color:rgba(201,162,39,.35);color:#fde68a}html.dark .wtj-msg,html.dark .wtj-fe{color:#fca5a5}"
    ].join("\n");
    document.head.appendChild(s);
  }
})();
