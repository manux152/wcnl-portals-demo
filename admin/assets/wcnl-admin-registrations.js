/*!
 * WCNL admin: Player Registration (added 2026-12-14, Update 56).
 * Settings for the public /player-registration page (open switch, opening time, deadline, fee, minimum age,
 * squad limit, texts) and the list of online applications to approve or reject. Approving makes the player
 * "registered" (shown on the website) and emails them; rejecting removes the waiting player and emails the reason.
 * API: api/player_registrations.php. Fees create a "Registration fee" charge in Payments.
 */
(function () {
  var API = "/api/player_registrations.php";
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function call(qs, body) {
    return fetch(API + "?" + qs, { method: body ? "POST" : "GET", headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) { var e = new Error(j.message || "Request failed (" + r.status + ")"); e.code = j.code; throw e; } return j; }); });
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function ksh(n) { return window.WCNL && WCNL.money ? WCNL.money(n) : "KSh " + Math.round(+n || 0).toLocaleString("en-KE"); }
  function fdate(d) { if (!d) return ""; var x = new Date(String(d).replace(" ", "T")); return isNaN(x) ? d : x.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); }
  function fdt(d) { if (!d) return ""; var x = new Date(String(d).replace(" ", "T")); return isNaN(x) ? d : x.toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
  function toast(t, kind) {
    var n = document.getElementById("wrg-toast") || document.body.appendChild(el("div", { id: "wrg-toast", role: "status" }));
    n.textContent = t; n.className = "show" + (kind ? " " + kind : ""); clearTimeout(n._t); n._t = setTimeout(function () { n.className = ""; }, 3600);
  }
  function modal(title, body, actions) {
    var bg = el("div", { class: "wrg-bg", role: "dialog", "aria-modal": "true", "aria-label": title });
    function close() { bg.remove(); document.removeEventListener("keydown", esc); }
    function esc(e) { if (e.key === "Escape") close(); }
    var box = el("div", { class: "wrg-modal" }, [el("div", { class: "wrg-mh" }, [el("h3", { text: title }), el("button", { type: "button", class: "wrg-x", "aria-label": "Close", text: "×", onclick: close })]), body,
      el("div", { class: "wrg-ma" }, actions(close))]);
    bg.appendChild(box); bg.addEventListener("click", function (e) { if (e.target === bg) close(); });
    document.addEventListener("keydown", esc); document.body.appendChild(bg);
    var f = box.querySelector("textarea,input"); if (f) setTimeout(function () { f.focus(); }, 30);
    return close;
  }
  function field(label, input, hint) { return el("label", { class: "wrg-f" }, [el("span", { text: label }), input, hint ? el("small", { text: hint }) : null]); }
  function siteUrl() { try { var c = window.WNCL_CONFIG || {}; return (c.MAIN_SITE_BASE || "https://westcnl.com").replace(/\/+$/, ""); } catch (e) { return "https://westcnl.com"; } }
  var REASON = { off: "Closed (switched off)", not_yet: "Not open yet", deadline: "Closed: deadline passed" };

  function render(root) {
    var S = { f: { status: "pending", team: "", q: "" }, rows: [], meta: null, set: null };
    root.innerHTML = "";
    root.appendChild(el("div", { class: "wrg-top" }, [el("div", {}, [el("h1", { text: "Player Registration" }),
      el("p", { class: "wa-muted", text: "Players register themselves on the website: team, name, date of birth, email, position, shirt number and a photo. New players stay hidden until you approve them here. Approving sends them an “you’ve been accepted” email." })])]));
    var setCard = el("section", { class: "wrg-card wrg-set" }, [el("p", { class: "wa-muted", text: "Loading settings…" })]);
    var tabs = el("div", { class: "wrg-tabs", role: "tablist" }), bar = el("div", { class: "wrg-bar" }), list = el("div", { class: "wrg-list" });
    root.appendChild(setCard); root.appendChild(tabs); root.appendChild(bar); root.appendChild(list);

    call("action=settings").then(function (j) { S.set = j.data; drawSettings(); }, function (e) { setCard.innerHTML = ""; setCard.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });
    buildBar(); load();

    function drawSettings() {
      var d = S.set, s = d.settings, can = d.can_edit;
      setCard.innerHTML = "";
      var state = el("span", { class: "wrg-state " + (d.open ? "on" : "off"), text: d.open ? "Open: the page is live" : (REASON[d.reason] || "Closed") });
      var head = el("button", { type: "button", class: "wrg-sh", "aria-expanded": "false" }, [el("strong", { text: "Registration settings" }), state, el("span", { class: "wrg-car", "aria-hidden": "true", text: "▾" })]);
      var body = el("div", { class: "wrg-sb", hidden: true });
      head.addEventListener("click", function () { var o = body.hidden; body.hidden = !o; head.setAttribute("aria-expanded", String(o)); });
      var en = el("input", { type: "checkbox" }); en.checked = !!s.enabled;
      var op = el("input", { type: "datetime-local", value: s.opens_at || "" });
      var dl = el("input", { type: "datetime-local", value: s.deadline || "" });
      var fee = el("input", { type: "number", min: "0", step: "any", value: String(s.fee || 0) });
      var cur = d.currency || { code: "KES", symbol: "KSh" };
      var showPh = el("input", { type: "checkbox" }); showPh.checked = s.show_phone !== false;
      var reqPh = el("input", { type: "checkbox" }); reqPh.checked = !!s.phone_required;
      var posIn = el("input", { type: "text", maxlength: "200", value: (s.positions || []).join(", "), placeholder: "Goalkeeper, Defender, Midfielder, Forward" });
      var TD = d.text_defaults || {}, texts = {}, tbox = el("div", { class: "wrg-texts" });
      Object.keys(TD).forEach(function (k) {
        var def = TD[k][1], long = def.length > 70;
        var i = el(long ? "textarea" : "input", long ? { rows: "2", maxlength: "600", placeholder: def } : { type: "text", maxlength: "600", placeholder: def });
        i.value = (s.texts || {})[k] || ""; texts[k] = i;
        var reset = el("button", { type: "button", class: "wrg-reset", text: "Default", title: "Use the default wording", onclick: function () { i.value = ""; } });
        tbox.appendChild(el("label", { class: "wrg-f wrg-tf" }, [el("span", {}, [TD[k][0], reset]), i]));
      });
      var tHead = el("button", { type: "button", class: "wrg-sh wrg-sub", "aria-expanded": "false" }, [el("strong", { text: "Page text" }), el("small", { class: "wa-muted", text: "Every heading, label, button and message on the public page. Empty = default wording." }), el("span", { class: "wrg-car", "aria-hidden": "true", text: "▾" })]);
      tbox.hidden = true; tHead.addEventListener("click", function () { var o = tbox.hidden; tbox.hidden = !o; tHead.setAttribute("aria-expanded", String(o)); });
      var ma = el("input", { type: "number", min: "0", max: "60", value: String(s.min_age || 0) });
      var mx = el("input", { type: "number", min: "0", max: "200", value: String(s.max_squad || 0) });
      var intro = el("textarea", { rows: "3", maxlength: "1200", placeholder: "e.g. Registration for the 2027 season. Bring your ID to your first match." }); intro.value = s.intro || "";
      var cm = el("textarea", { rows: "2", maxlength: "600", placeholder: "Shown when registration is closed (optional)" }); cm.value = s.closed_message || "";
      var link = siteUrl() + "/player-registration";
      body.appendChild(el("label", { class: "wrg-switch" }, [en, el("span", {}, [el("strong", { text: "Registration is open" }), el("small", { text: "Shows “Register” in the website menu and opens the page. It closes by itself at the deadline." })])]));
      body.appendChild(el("div", { class: "wrg-grid" }, [
        field("Opens (optional)", op, "Leave empty to open straight away."),
        field("Deadline", dl, "After this the page and menu link are hidden. League time (UTC" + (d.utc_offset >= 0 ? "+" : "") + d.utc_offset + ")."),
        el("label", { class: "wrg-f" }, [el("span", { text: "Registration fee (" + cur.code + ")" }), fee, el("small", {}, ["0 = free. Adds a charge in Payments for each player. Currency: " + cur.symbol + " (" + cur.code + ") ",
          el("button", { type: "button", class: "wrg-linkbtn", text: "Change currency", onclick: function (e) { e.preventDefault(); if (window.WCNL && WCNL.openCurrencyEditor) WCNL.openCurrencyEditor(function (c) { S.set.currency = c; drawSettings(); setCard.querySelector(".wrg-sb").hidden = false; }); } })])]),
        field("Positions", posIn, "Comma separated, shown as buttons (up to 8)."),
        field("Minimum age", ma, "0 = no minimum. Under-18s always need a parent or guardian."),
        field("Squad limit per team", mx, "0 = no limit. Counts registered + waiting players.")
      ]));
      body.appendChild(el("div", { class: "wrg-row" }, [el("label", { class: "wrg-switch" }, [showPh, el("span", {}, [el("strong", { text: "Ask for a phone number" })])]),
        el("label", { class: "wrg-switch" }, [reqPh, el("span", {}, [el("strong", { text: "Phone number is required" })])])]));
      body.appendChild(field("Message at the top of the page", intro));
      body.appendChild(field("Message when closed", cm));
      body.appendChild(el("div", { class: "wrg-card wrg-inner" }, [tHead, tbox]));
      body.appendChild(secureBox(d));
      body.appendChild(el("p", { class: "wrg-link" }, ["Public page: ", el("a", { href: link, target: "_blank", rel: "noopener", text: link })]));
      var save = el("button", { type: "button", class: "wa-btn wa-primary", text: "Save settings", disabled: !can, onclick: function () {
        if (dl.value && op.value && dl.value <= op.value) { toast("The deadline must be after the opening time", "err"); return; }
        save.disabled = true;
        call("action=settings", { enabled: en.checked, opens_at: op.value, deadline: dl.value, fee: +fee.value || 0, min_age: +ma.value || 0, max_squad: +mx.value || 0, intro: intro.value, closed_message: cm.value,
          show_phone: showPh.checked, phone_required: showPh.checked && reqPh.checked, positions: posIn.value.split(",").map(function (x) { return x.trim(); }).filter(Boolean),
          texts: (function () { var o = {}; Object.keys(texts).forEach(function (k) { if (texts[k].value.trim()) o[k] = texts[k].value.trim(); }); return o; })() })
          .then(function (j) { S.set.settings = j.data.settings; S.set.open = j.data.open; S.set.reason = j.data.reason; drawSettings(); toast("Saved. Registration is " + (j.data.open ? "open" : "closed") + ".", "ok"); },
                function (e) { save.disabled = false; toast(e.message, "err"); });
      } });
      body.appendChild(el("div", { class: "wrg-row" }, [save, can ? null : el("small", { class: "wa-muted", text: "Only the league office can change these settings." })]));
      setCard.appendChild(head); setCard.appendChild(body);
    }

    function buildBar() {
      var q = el("input", { type: "search", class: "wrg-in", placeholder: "Search name, email or reference…", "aria-label": "Search applications" });
      var tq; q.addEventListener("input", function () { clearTimeout(tq); tq = setTimeout(function () { S.f.q = q.value.trim().toLowerCase(); draw(); }, 200); });
      var tm = el("select", { class: "wrg-in", "aria-label": "Team", onchange: function () { S.f.team = tm.value; draw(); } }, [el("option", { value: "", text: "All teams" })]);
      S.teamSel = tm;
      bar.appendChild(q); bar.appendChild(tm);
    }
    function drawTabs() {
      tabs.innerHTML = "";
      var c = (S.meta && S.meta.counts) || {};
      [["pending", "Waiting", c.pending], ["approved", "Approved", c.approved], ["rejected", "Rejected", c.rejected], ["all", "All", (c.pending || 0) + (c.approved || 0) + (c.rejected || 0)]].forEach(function (t) {
        tabs.appendChild(el("button", { type: "button", role: "tab", class: "wrg-tab", "aria-selected": String(S.f.status === t[0]), onclick: function () { S.f.status = t[0]; load(); } },
          [t[1], el("span", { class: "wrg-tn", text: String(t[2] || 0) })]));
      });
    }
    function load() {
      drawTabs();
      list.innerHTML = ""; list.appendChild(el("p", { class: "wa-muted", text: "Loading…" }));
      call("action=list&status=" + S.f.status).then(function (j) {
        S.rows = j.data || []; S.meta = j.meta || {};
        var teams = {}; S.rows.forEach(function (r) { teams[r.team_id] = r.team; });
        var cur = S.teamSel.value; S.teamSel.innerHTML = ""; S.teamSel.appendChild(el("option", { value: "", text: "All teams" }));
        Object.keys(teams).sort(function (a, b) { return teams[a].localeCompare(teams[b]); }).forEach(function (id) { S.teamSel.appendChild(el("option", { value: id, text: teams[id] })); });
        S.teamSel.value = teams[cur] ? cur : ""; S.f.team = S.teamSel.value;
        drawTabs(); draw();
      }, function (e) { list.innerHTML = ""; list.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });
    }
    function draw() {
      list.innerHTML = "";
      if (S.meta && !S.meta.mail_on) list.appendChild(el("div", { class: "wrg-warn" }, ["Emails are switched off, so players won't get the accepted email. Turn on sending in ", el("a", { href: "/email-center", text: "Email Center" }), "."]));
      var rows = S.rows.filter(function (r) {
        if (S.f.team && String(r.team_id) !== S.f.team) return false;
        if (S.f.q && (r.name + " " + r.email + " " + r.ref + " " + r.team).toLowerCase().indexOf(S.f.q) < 0) return false;
        return true;
      });
      if (!rows.length) { list.appendChild(el("div", { class: "wrg-empty" }, [el("strong", { text: S.f.status === "pending" ? "No one is waiting for approval." : "Nothing here yet." }), el("span", { text: "New registrations from the website appear here." })])); return; }
      rows.forEach(function (r) { list.appendChild(card(r)); });
    }
    // ---- Update 63: email confirmation, approval mode and private payment links
    function secureBox(d) {
      var sc = d.secure || {}, can = d.can_edit;
      var ve = el("input", { type: "checkbox", checked: sc.verify_email !== false, disabled: !can });
      var mode = el("select", { class: "wrg-in", disabled: !can }, [el("option", { value: "manual", text: "I approve each player" }), el("option", { value: "auto", text: "Approve automatically once the email is confirmed" })]); mode.value = sc.player_approval || "manual";
      var pub = el("input", { type: "checkbox", checked: sc.publish_after_payment !== false, disabled: !can });
      var m = el("span", { class: "wa-status" });
      return el("div", { class: "wrg-card wrg-inner wrg-sec" }, [
        el("strong", { text: "Sign-up checks and payment" }),
        el("label", { class: "wrg-switch" }, [ve, el("span", {}, [el("strong", { text: "Players must confirm their email" }), el("small", { text: "They get a one-time link that works for " + (sc.verify_hours || 72) + " hours. Each email can only be used for one registration." })])]),
        field("Approval", mode, "Automatic approval still checks the shirt number and squad limit. Anything that fails waits for you."),
        el("label", { class: "wrg-switch" }, [pub, el("span", {}, [el("strong", { text: "Show approved players on the website only after they pay" }), el("small", { text: "When there is a fee, approval emails a private payment link (timing and expiry are in Payments > Payment links)." })])]),
        can ? el("div", { class: "wrg-row" }, [el("button", { type: "button", class: "wa-btn", text: "Save sign-up checks", onclick: function () {
          call("action=secure", { verify_email: ve.checked, player_approval: mode.value, publish_after_payment: pub.checked }).then(function (j) { S.set.secure = j.data; if (S.meta) S.meta.secure = j.data; m.textContent = "Saved"; m.className = "wa-status wa-ok"; draw && S.rows && draw(); }, function (e) { m.textContent = e.message; m.className = "wa-status wa-err"; });
        } }), m]) : null]);
    }
    var LINK = { scheduled: "Payment link will be emailed ", sent: "Payment link sent, works until ", used: "Payment link used ", expired: "Payment link expired ", revoked: "Payment link replaced ", failed: "Payment link email failed " };
    function linkLine(l) {
      if (!l) return null;
      var t = LINK[l.status] || ("Payment link: " + l.status + " ");
      var d = l.status === "scheduled" ? l.send_at : l.status === "sent" ? l.expires_at : l.status === "used" ? l.used_at : l.status === "expired" ? l.expires_at : "";
      return el("div", { class: "wrg-meta small wrg-lk s-" + l.status }, [t + (d ? fdt(d) : "") + (l.status === "sent" && l.opened_at ? " · opened" : "") + (l.last_error && l.status === "scheduled" ? " · " + l.last_error : ""), l.demo_url ? el("a", { class: "wrg-demo", href: l.demo_url, target: "_blank", rel: "noopener", text: "Open test payment link (demo only)" }) : null]);
    }
    function verBadge(r) {
      var sc = (S.meta && S.meta.secure) || {};
      if (r.email_verified) return el("span", { class: "wrg-b green", text: "Email confirmed" });
      if (sc.verify_email === false || r.status !== "pending") return null;
      return el("span", { class: "wrg-b amber", text: "Email not confirmed" });
    }
    function payBadge(p) {
      if (!p) return el("span", { class: "wrg-b grey", text: "No fee" });
      if (p.status === "paid") return el("span", { class: "wrg-b green", text: "Paid " + ksh(p.paid) });
      if (p.status === "waived") return el("span", { class: "wrg-b grey", text: "Fee waived" });
      if (p.status === "part") return el("span", { class: "wrg-b amber", text: "Part paid " + ksh(p.paid) + " of " + ksh(p.amount) });
      return el("span", { class: "wrg-b red", text: "Unpaid " + ksh(p.amount) });
    }
    function card(r) {
      var st = { pending: ["Waiting", "amber"], approved: ["Approved", "green"], rejected: ["Rejected", "red"] }[r.status] || [r.status, "grey"];
      var img = el("img", { src: r.photo, alt: "Photo of " + r.name, loading: "lazy" });
      var ph = el("button", { type: "button", class: "wrg-ph", title: "View photo", onclick: function () { modal(r.name, el("div", { class: "wrg-big" }, [el("img", { src: r.photo, alt: "" })]), function (c) { return [el("button", { type: "button", class: "wa-btn", text: "Close", onclick: c })]; }); } }, [img]);
      var can = S.meta && S.meta.can_edit;
      var acts = el("div", { class: "wrg-acts" });
      if (can && r.status === "pending") {
        acts.appendChild(el("button", { type: "button", class: "wa-btn wa-primary", text: "Approve", onclick: function () { decide(r, "approve"); } }));
        acts.appendChild(el("button", { type: "button", class: "wa-btn wrg-rej", text: "Reject", onclick: function () { decide(r, "reject"); } }));
        if (!r.email_verified && S.meta.secure && S.meta.secure.verify_email !== false) acts.appendChild(el("button", { type: "button", class: "wa-btn", text: "Resend confirmation", onclick: function () {
          call("action=resend_verify", { id: r.id }).then(function (j) { toast(j.message, "ok"); }, function (e) { toast(e.message, "err"); }); } }));
      } else if (can && r.status !== "pending") {
        acts.appendChild(el("button", { type: "button", class: "wa-btn", text: "Resend email", onclick: function () {
          call("action=resend", { id: r.id }).then(function (j) { replace(r, j.data); toast(j.email === "sent" ? "Email sent" : "Email not sent: " + j.email, j.email === "sent" ? "ok" : "err"); }, function (e) { toast(e.message, "err"); });
        } }));
      }
      if (can && r.status === "approved" && r.payment && (r.payment.status === "unpaid" || r.payment.status === "part")) acts.appendChild(el("button", { type: "button", class: "wa-btn", text: r.link ? "Send a new payment link" : "Send payment link", onclick: function () {
        call("action=paylink", { id: r.id }).then(function (j) { replace(r, j.data); toast(j.message, "ok"); }, function (e) { toast(e.message, "err"); }); } }));
      if (r.payment) acts.appendChild(el("a", { class: "wa-btn", href: "/payments", text: "Payments" }));
      return el("article", { class: "wrg-item s-" + r.status }, [
        ph,
        el("div", { class: "wrg-main" }, [
          el("div", { class: "wrg-h" }, [el("strong", { class: "wrg-name", text: r.name }), el("span", { class: "wrg-b " + st[1], text: st[0] }), verBadge(r), payBadge(r.payment)]),
          el("div", { class: "wrg-meta" }, [el("span", { class: "wrg-team" }, [r.team]), el("span", { text: r.position + " · #" + r.number }), el("span", { text: "Age " + (r.age != null ? r.age : "?") + " (" + fdate(r.dob) + ")" })]),
          el("div", { class: "wrg-meta small" }, [el("a", { href: "mailto:" + r.email, text: r.email }), r.phone ? el("span", { text: r.phone }) : null, el("span", { text: "Ref " + r.ref }), el("span", { text: "Sent " + fdt(r.created_at) })]),
          r.guardian_name ? el("div", { class: "wrg-meta small guard" }, ["Parent / guardian: " + r.guardian_name + (r.guardian_phone ? " · " + r.guardian_phone : "")]) : null,
          r.note ? el("div", { class: "wrg-meta small" }, ["Note: " + r.note]) : null,
          linkLine(r.link), r.verify_demo_url ? el("div", { class: "wrg-meta small" }, [el("a", { class: "wrg-demo", href: r.verify_demo_url, target: "_blank", rel: "noopener", text: "Open test confirmation link (demo only)" })]) : null,
          r.email_status ? el("div", { class: "wrg-meta small muted" }, [r.email_status]) : null,
          r.reviewed_by ? el("div", { class: "wrg-meta small muted" }, [(r.status === "approved" ? "Approved" : "Reviewed") + " by " + r.reviewed_by + " · " + fdt(r.reviewed_at)]) : null
        ]),
        acts
      ]);
    }
    function replace(r, nr) { var i = S.rows.indexOf(r); if (i >= 0) S.rows[i] = nr; draw(); }
    function decide(r, action, force) {
      var unpaid = r.payment && (r.payment.status === "unpaid" || r.payment.status === "part");
      var note = el("textarea", { rows: "3", maxlength: "400", placeholder: action === "approve" ? "Optional message in the email, e.g. Welcome! Collect your kit on Saturday." : "Reason (sent to the player), e.g. Already registered with another team." });
      var body = el("div", { class: "wrg-dec" }, [
        el("p", { text: action === "approve" ? r.name + " will be added to " + r.team + " as #" + r.number + " (" + r.position + ") and shown on the website." : r.name + "'s waiting player record will be removed." }),
        action === "approve" && unpaid ? el("div", { class: "wrg-warn" }, ["The registration fee is not paid yet (" + ksh(r.payment.paid) + " of " + ksh(r.payment.amount) + "). Approving emails " + r.name.split(" ")[0] + " a private payment link" + ((S.meta.secure || {}).publish_after_payment !== false ? ", and they appear on the website once it is paid." : ".")]) : null,
        action === "approve" && !r.email_verified && (S.meta.secure || {}).verify_email !== false ? el("div", { class: "wrg-warn" }, ["This player has not confirmed their email yet."]) : null,
        field(action === "approve" ? "Message to the player (optional)" : "Reason", note)
      ]);
      modal(action === "approve" ? "Approve " + r.name + "?" : "Reject " + r.name + "?", body, function (close) {
        var go = el("button", { type: "button", class: "wa-btn " + (action === "approve" ? "wa-primary" : "wrg-rej"), text: action === "approve" ? "Approve and email" : "Reject and email", onclick: function () {
          if (action === "reject" && note.value.trim().length < 3) { toast("Please give a reason", "err"); return; }
          go.disabled = true;
          call("action=" + action, { id: r.id, note: note.value.trim(), force: !!force }).then(function (j) {
            close(); toast(action === "approve" ? (j.message || "Approved") : "Rejected. " + (j.email === "sent" ? "Email sent." : "Email not sent: " + j.email), action === "approve" || j.email === "sent" ? "ok" : "");
            if (S.f.status === "pending") { S.rows = S.rows.filter(function (x) { return x !== r; }); S.meta.counts.pending--; S.meta.counts[j.data.status]++; drawTabs(); draw(); } else replace(r, j.data);
          }, function (e) {
            go.disabled = false;
            if (e.code === "not_verified") { close(); modal("Email not confirmed", el("p", { text: e.message }), function (c2) { return [el("button", { type: "button", class: "wa-btn", text: "Cancel", onclick: c2 }), el("button", { type: "button", class: "wa-btn wa-primary", text: "Approve anyway", onclick: function () { c2(); decide(r, "approve", true); } })]; }); return; }
            if (e.code === "number_taken") { close(); modal("Shirt number in use", el("p", { text: e.message }), function (c2) { return [el("button", { type: "button", class: "wa-btn", text: "Cancel", onclick: c2 }), el("button", { type: "button", class: "wa-btn wa-primary", text: "Approve anyway", onclick: function () { c2(); decide(r, "approve", true); } })]; }); return; }
            toast(e.message, "err");
          });
        } });
        return [el("button", { type: "button", class: "wa-btn", text: "Cancel", onclick: close }), go];
      });
    }
  }

  var css63 = ".wrg-demo{font-weight:700;color:#a8861c!important}.wrg-sec{display:grid;gap:10px}.wrg-lk.s-sent{color:#92400e}.wrg-lk.s-used{color:#166534}.wrg-lk.s-expired,.wrg-lk.s-failed{color:#b91c1c}html.dark .wrg-lk.s-sent{color:#fcd34d}html.dark .wrg-lk.s-used{color:#86efac}html.dark .wrg-lk.s-expired{color:#fca5a5}";
  var css = [
    ".wrg-top h1{font-size:26px;font-weight:700;margin:0 0 4px}.wrg-top p{margin:0 0 16px;max-width:80ch}",
    ".wrg-card{background:hsl(var(--card,0 0% 100%));border:1px solid hsl(var(--border,214 32% 91%));border-radius:14px;margin-bottom:16px;overflow:hidden}",
    ".wrg-sh{display:flex;align-items:center;gap:12px;width:100%;padding:14px 18px;background:none;border:0;cursor:pointer;text-align:left;color:inherit;font-size:15px}",
    ".wrg-car{margin-left:auto;transition:transform .2s}.wrg-sh[aria-expanded=true] .wrg-car{transform:rotate(180deg)}",
    ".wrg-state{font-size:12.5px;font-weight:600;padding:3px 10px;border-radius:999px}.wrg-state.on{background:#dcfce7;color:#166534}.wrg-state.off{background:#fee2e2;color:#991b1b}",
    ".wrg-sb{padding:4px 18px 18px;border-top:1px solid hsl(var(--border,214 32% 91%))}.wrg-sb[hidden]{display:none}",
    ".wrg-switch{display:flex;gap:12px;align-items:flex-start;margin:14px 0;cursor:pointer}.wrg-switch input{width:20px;height:20px;flex:none;margin-top:2px}.wrg-switch small{display:block;color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".wrg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px 16px;margin-bottom:12px}",
    ".wrg-f{display:flex;flex-direction:column;gap:4px;margin-bottom:10px;min-width:0}.wrg-f>span{font-weight:600;font-size:13.5px}.wrg-f small{color:hsl(var(--muted-foreground,215 16% 47%));font-size:12px}",
    ".wa-page .wrg-f input,.wa-page .wrg-f textarea{width:100%;min-width:0}.wrg-f textarea{padding:8px 10px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:8px;background:hsl(var(--background,0 0% 100%));color:inherit;font:inherit}",
    ".wrg-inner{margin:6px 0 12px;border-radius:10px}.wrg-sub{flex-wrap:wrap}.wrg-sub small{flex-basis:100%;order:3;font-size:12.5px}.wrg-texts{padding:4px 16px 12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:4px 16px}.wrg-texts[hidden]{display:none}",
    ".wrg-tf>span{display:flex;justify-content:space-between;gap:8px;align-items:center}.wrg-reset{background:none;border:0;color:#1d4ed8;font-size:12px;cursor:pointer;padding:0}",
    ".wrg-linkbtn{background:none;border:0;padding:0;color:#1d4ed8;font-size:12px;cursor:pointer;font-weight:600}html.dark .wrg-linkbtn,html.dark .wrg-reset{color:#93c5fd}",
    ".wa-page .wrg-f input[type=text]{height:40px;padding:0 10px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:8px;background:hsl(var(--background,0 0% 100%));color:inherit}",
    ".wrg-link{font-size:13px;word-break:break-all}.wrg-link a{color:#1d4ed8}.wrg-row{display:flex;gap:12px;align-items:center;flex-wrap:wrap}",
    ".wrg-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 12px}.wrg-tab{display:inline-flex;gap:6px;align-items:center;padding:8px 14px;border-radius:999px;border:1px solid hsl(var(--border,214 32% 91%));background:hsl(var(--card,0 0% 100%));cursor:pointer;font-weight:600;font-size:14px;color:inherit}",
    ".wrg-tab[aria-selected=true]{background:#0a1f44;color:#fff;border-color:#c9a227}.wrg-tn{font-size:12px;padding:1px 7px;border-radius:999px;background:rgba(201,162,39,.2)}",
    ".wrg-bar{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px}.wa-page .wrg-bar .wrg-in{width:auto;flex:1 1 200px;min-width:0;max-width:340px}",
    ".wa-page .wrg-f input:not([type=checkbox]){height:40px;padding:0 10px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:8px;background:hsl(var(--background,0 0% 100%));color:inherit}",
    ".wrg-in{height:40px;padding:0 12px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:8px;background:hsl(var(--background,0 0% 100%));color:inherit;font-size:14px}",
    ".wrg-list{display:flex;flex-direction:column;gap:10px}",
    ".wrg-item{display:grid;grid-template-columns:72px minmax(0,1fr) auto;gap:14px;align-items:center;padding:12px 14px;background:hsl(var(--card,0 0% 100%));border:1px solid hsl(var(--border,214 32% 91%));border-left:4px solid #d97706;border-radius:12px}",
    ".wrg-item.s-approved{border-left-color:#16a34a}.wrg-item.s-rejected{border-left-color:#dc2626;opacity:.85}",
    ".wrg-ph{width:72px;height:90px;padding:0;border-radius:10px;overflow:hidden;border:1px solid #e5d9a8;background:#f1f5f9;cursor:zoom-in}.wrg-ph img{width:100%;height:100%;object-fit:cover}",
    ".wrg-h{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:4px}.wrg-name{font-size:16px}",
    ".wrg-b{font-size:12px;font-weight:600;padding:2px 9px;border-radius:999px;white-space:nowrap}.wrg-b.green{background:#dcfce7;color:#166534}.wrg-b.amber{background:#fef3c7;color:#92400e}.wrg-b.red{background:#fee2e2;color:#991b1b}.wrg-b.grey{background:#f1f5f9;color:#475569}",
    ".wrg-meta{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:14px;color:inherit}.wrg-meta.small{font-size:12.5px;color:hsl(var(--muted-foreground,215 16% 47%))}.wrg-meta.muted{font-style:italic}.wrg-meta a{color:#1d4ed8}.wrg-meta.guard{color:#92400e}",
    ".wrg-team{font-weight:600}",
    ".wrg-acts{display:flex;flex-direction:column;gap:6px;align-items:stretch}.wrg-rej{border-color:#dc2626!important;color:#dc2626!important;background:transparent!important}",
    ".wrg-empty{display:flex;flex-direction:column;gap:4px;align-items:center;padding:30px;border:1px dashed hsl(var(--border,214 32% 91%));border-radius:12px;color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".wrg-warn{padding:10px 14px;border-radius:10px;background:#fef3c7;color:#92400e;font-size:13.5px;border:1px solid #fcd34d}.wrg-warn a{color:inherit;font-weight:700}",
    ".wrg-bg{position:fixed;inset:0;background:rgba(2,6,23,.55);z-index:1000;display:flex;align-items:center;justify-content:center;padding:16px}",
    ".wrg-modal{background:hsl(var(--card,0 0% 100%));color:inherit;border-radius:14px;width:min(520px,100%);max-height:calc(var(--wvh,1vh)*90);overflow:auto;padding:18px;border:1px solid #c9a227}",
    ".wrg-mh{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}.wrg-mh h3{margin:0;font-size:18px}.wrg-x{background:none;border:0;font-size:24px;cursor:pointer;color:inherit}",
    ".wrg-ma{display:flex;justify-content:flex-end;gap:8px;margin-top:14px;flex-wrap:wrap}.wrg-dec p{margin:0 0 10px}.wrg-dec .wrg-warn{margin-bottom:10px}",
    ".wrg-big img{display:block;max-width:100%;max-height:calc(var(--wvh,1vh)*70);margin:0 auto;border-radius:10px}",
    "#wrg-toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,30px);opacity:0;background:#0a1f44;color:#fff;padding:10px 18px;border-radius:10px;z-index:1100;transition:.25s;pointer-events:none;border:1px solid #c9a227;max-width:90vw}",
    "#wrg-toast.show{opacity:1;transform:translate(-50%,0)}#wrg-toast.err{background:#991b1b}#wrg-toast.ok{background:#166534}",
    "@media (max-width:640px){.wrg-item{grid-template-columns:60px minmax(0,1fr);gap:10px}.wrg-ph{width:60px;height:75px}.wrg-acts{grid-column:1/-1;flex-direction:row;flex-wrap:wrap}.wrg-acts>*{flex:1 1 120px}.wa-page .wrg-bar .wrg-in{max-width:none}.wrg-sh{flex-wrap:wrap;row-gap:6px}}",
    "html.dark .wrg-state.on,html.dark .wrg-b.green{background:#14532d;color:#bbf7d0}html.dark .wrg-state.off,html.dark .wrg-b.red{background:#450a0a;color:#fecaca}html.dark .wrg-b.amber,html.dark .wrg-warn{background:#422006;color:#fde68a;border-color:#78350f}html.dark .wrg-b.grey{background:#1f2937;color:#cbd5e1}",
    "html.dark .wrg-meta a,html.dark .wrg-link a{color:#93c5fd}html.dark .wrg-meta.guard{color:#fcd34d}html.dark .wrg-ph{background:#0b1220;border-color:#6b5200}html.dark .wrg-tab[aria-selected=true]{background:#1e3a6e}"
  ].join("\n");

  var Comp = null;
  window.__wcnlRegCss = function () { if (!document.querySelector("style[data-wcnl=admin-reg]")) { var s = document.createElement("style"); s.setAttribute("data-wcnl", "admin-reg"); s.textContent = css + "\n" + css63; document.head.appendChild(s); } };
  window.__wcnlAdminRegPage = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlPlayerRegPage() {
      var ref = React.useRef(null);
      React.useEffect(function () {
        if (window.__wcnlAdminBaseCss) window.__wcnlAdminBaseCss();
        window.__wcnlRegCss();
        render(ref.current);
      }, []);
      return J.jsx("div", { ref: ref, className: "wa-page", style: { maxWidth: 1240 } });
    };
    return Comp;
  };
})();
