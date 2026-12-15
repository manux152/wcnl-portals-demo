/*!
 * WCNL admin: Team applications (added 2026-12-15, Update 63).
 * Invite teams by email (private link to the application form) or let them apply on the public "Join the league" page.
 * Contacts confirm their email; the league approves by hand or automatically; with a team fee they get a private
 * payment link. The team is added to Teams once accepted (and paid, when there is a fee).
 * API: api/team_applications.php. Uses the Player Registrations styles (wrg-*).
 */
(function () {
  var API = "/api/team_applications.php";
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
  function money(n) { return window.WCNL && WCNL.money ? WCNL.money(n) : "KSh " + Math.round(+n || 0).toLocaleString("en-KE"); }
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
  function initials(n) { return String(n || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join("").toUpperCase(); }
  var ST = { pending: ["Waiting", "amber"], approved: ["Accepted, awaiting payment", "amber"], active: ["In the league", "green"], rejected: ["Rejected", "red"] };
  var LINK = { scheduled: "Payment link will be emailed ", sent: "Payment link sent, works until ", used: "Payment link used ", expired: "Payment link expired ", revoked: "Payment link replaced ", failed: "Payment link email failed " };
  var INV = { scheduled: ["Waiting for email", "grey"], sent: ["Sent", "amber"], used: ["Applied", "green"], expired: ["Expired", "red"], revoked: ["Revoked", "grey"], failed: ["Email failed", "red"] };

  function render(root) {
    var S = { status: "pending", rows: [], meta: null };
    root.innerHTML = "";
    root.appendChild(el("div", { class: "wrg-top" }, [el("h1", { text: "Team applications" }),
      el("p", { class: "wa-muted", text: "Invite a club by email, or let clubs apply on the website's Join the league page. Contacts confirm their email, you approve (or let it happen automatically), and if there is a team fee they get a private payment link. The team appears in Teams once it is accepted and paid." })]));
    var setCard = el("section", { class: "wrg-card" }), invCard = el("section", { class: "wrg-card" });
    var tabs = el("div", { class: "wrg-tabs", role: "tablist" }), list = el("div", { class: "wrg-list" }, [el("p", { class: "wa-muted", text: "Loading…" })]);
    root.appendChild(setCard); root.appendChild(invCard); root.appendChild(tabs); root.appendChild(list);
    function section(card, title, badge, fill) {
      card.innerHTML = "";
      var body = el("div", { class: "wrg-sb", hidden: true });
      var head = el("button", { type: "button", class: "wrg-sh", "aria-expanded": "false", onclick: function () { var o = body.hidden; body.hidden = !o; head.setAttribute("aria-expanded", String(o)); } },
        [el("strong", { text: title }), badge, el("span", { class: "wrg-car", "aria-hidden": "true", text: "▾" })]);
      card.appendChild(head); card.appendChild(body); fill(body); return { head: head, body: body };
    }
    function drawSettings() {
      var s = S.meta.settings, cur = S.meta.currency || { code: "KES" };
      section(setCard, "Join the league settings", el("span", { class: "wrg-state " + (s.team_join_enabled ? "on" : "off"), text: s.team_join_enabled ? "Public form open" : "Invitation only" }), function (b) {
        var open = el("input", { type: "checkbox", checked: s.team_join_enabled });
        var fee = el("input", { type: "number", min: 0, step: 1, value: s.team_fee || 0, inputmode: "numeric" });
        var mode = el("select", { class: "wrg-in" }, [el("option", { value: "manual", text: "I approve each team" }), el("option", { value: "auto", text: "Approve automatically once the email is confirmed" })]); mode.value = s.team_approval;
        var ve = el("input", { type: "checkbox", checked: s.verify_email });
        var days = el("input", { type: "number", min: 1, max: 90, value: s.invite_days });
        var intro = el("textarea", { rows: 3, maxlength: 1200, placeholder: "e.g. We are taking new clubs for the 2027 season. Clubs need a home ground and at least 18 players." }); intro.value = s.team_join_intro || "";
        var m = el("span", { class: "wa-status" });
        b.appendChild(el("label", { class: "wrg-switch" }, [open, el("span", {}, [el("strong", { text: "Anyone can apply on the website" }), el("small", { text: "When off, only clubs you invite can apply. The page is never in the menu: share its address yourself." })])]));
        b.appendChild(el("div", { class: "wrg-grid" }, [field("Team registration fee (" + cur.code + ")", fee, "0 = free. With a fee, accepted teams get a private payment link."), field("Approval", mode), field("Invitations work for (days)", days)]));
        b.appendChild(el("label", { class: "wrg-switch" }, [ve, el("span", {}, [el("strong", { text: "Contacts must confirm their email" }), el("small", { text: "One application per email address. Invited clubs that apply from their invitation are already confirmed." })])]));
        b.appendChild(field("Message at the top of the form", intro));
        b.appendChild(el("p", { class: "wrg-link" }, ["Public form: ", el("a", { href: S.meta.join_url, target: "_blank", rel: "noopener", text: S.meta.join_url })]));
        b.appendChild(el("div", { class: "wrg-row" }, [el("button", { type: "button", class: "wa-btn wa-primary", text: "Save settings", onclick: function () {
          call("action=settings", { team_join_enabled: open.checked, team_fee: +fee.value || 0, team_approval: mode.value, verify_email: ve.checked, invite_days: +days.value || 14, team_join_intro: intro.value })
            .then(function (j) { S.meta.settings = j.data; drawSettings(); toast("Saved", "ok"); }, function (e) { m.textContent = e.message; m.className = "wa-status wa-err"; });
        } }), m, S.meta.mail_on ? null : el("small", { class: "wrg-warn", text: "Email Center is switched off, so confirmation, invitation and payment emails wait until it is on." })]));
      });
    }
    function drawInvites() {
      section(invCard, "Invite a team", el("span", { class: "wrg-b grey", text: "Private link by email" }), function (b) {
        var email = el("input", { type: "email", placeholder: "club.secretary@example.com", autocomplete: "off" });
        var team = el("input", { type: "text", maxlength: 80, placeholder: "e.g. Lakeside Rovers" });
        var name = el("input", { type: "text", maxlength: 80, placeholder: "e.g. Grace" });
        var msg = el("textarea", { rows: 2, maxlength: 800, placeholder: "Optional note in the email" });
        var m = el("span", { class: "wa-status" }), il = el("div", { class: "wta-inv" });
        b.appendChild(el("div", { class: "wrg-grid" }, [field("Email", email), field("Team name (optional)", team), field("Contact first name (optional)", name)]));
        b.appendChild(field("Message", msg));
        b.appendChild(el("div", { class: "wrg-row" }, [el("button", { type: "button", class: "wa-btn wa-primary", text: "Send invitation", onclick: function (e) {
          var btn = e.currentTarget; btn.disabled = true; m.textContent = "Sending…"; m.className = "wa-status";
          call("action=invite", { email: email.value, team: team.value, name: name.value, message: msg.value }).then(function (j) { btn.disabled = false; m.textContent = j.message; m.className = "wa-status wa-ok"; email.value = team.value = name.value = msg.value = ""; loadInv(); },
            function (er) { btn.disabled = false; m.textContent = er.message; m.className = "wa-status wa-err"; });
        } }), m]));
        b.appendChild(el("h4", { class: "wta-h4", text: "Invitations sent" })); b.appendChild(il);
        function loadInv() {
          call("action=invites").then(function (j) {
            il.innerHTML = "";
            if (!j.data.length) { il.appendChild(el("p", { class: "wa-muted", text: "No invitations yet." })); return; }
            j.data.forEach(function (v) {
              var st = INV[v.status] || [v.status, "grey"];
              il.appendChild(el("div", { class: "wta-irow" }, [el("div", { class: "wta-imain" }, [el("b", { text: v.team || v.email }), el("small", { text: v.email + (v.sent_at ? " · sent " + fdt(v.sent_at) : "") + (v.status === "sent" ? " · until " + fdt(v.expires_at) : "") + (v.opened_at ? " · opened" : "") })]),
                el("span", { class: "wrg-b " + st[1], text: st[0] }), v.demo_url ? el("a", { class: "wrg-demo wta-dl", href: v.demo_url, target: "_blank", rel: "noopener", text: "Open test link (demo)" }) : null,
                v.status === "sent" || v.status === "scheduled" ? el("button", { type: "button", class: "wrg-linkbtn wta-bad", text: "Revoke", onclick: function () { call("action=revoke_invite", { id: v.id }).then(function (r) { toast(r.message, "ok"); loadInv(); }, function (er) { toast(er.message, "err"); }); } }) : el("span")]));
            });
          }, function (e) { il.innerHTML = ""; il.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });
        }
        loadInv();
      });
    }
    function drawTabs() {
      var c = S.meta.counts; tabs.innerHTML = "";
      [["pending", "Waiting", c.pending], ["approved", "Awaiting payment", c.approved], ["active", "In the league", c.active], ["rejected", "Rejected", c.rejected], ["all", "All", c.pending + c.approved + c.active + c.rejected]].forEach(function (t) {
        tabs.appendChild(el("button", { type: "button", role: "tab", class: "wrg-tab", "aria-selected": String(S.status === t[0]), onclick: function () { S.status = t[0]; load(); } }, [t[1], el("span", { class: "wrg-tn", text: String(t[2] || 0) })]));
      });
    }
    function load() {
      call("action=list&status=" + S.status).then(function (j) {
        var first = !S.meta; S.meta = j.meta; S.rows = j.data;
        if (first) { drawSettings(); drawInvites(); }
        drawTabs(); draw();
      }, function (e) { list.innerHTML = ""; list.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });
    }
    function draw() {
      list.innerHTML = "";
      if (!S.rows.length) { list.appendChild(el("div", { class: "wrg-empty" }, [el("strong", { text: "Nothing here" }), el("span", { text: S.status === "pending" ? "New applications appear here." : "No teams in this list." })])); return; }
      S.rows.forEach(function (r) { list.appendChild(card(r)); });
    }
    function payBadge(p) {
      if (!p) return null;
      if (p.status === "paid") return el("span", { class: "wrg-b green", text: "Paid " + money(p.paid) });
      if (p.status === "waived") return el("span", { class: "wrg-b grey", text: "Fee waived" });
      return el("span", { class: "wrg-b red", text: (p.paid ? "Part paid " + money(p.paid) + " of " : "Unpaid ") + money(p.amount) });
    }
    function card(r) {
      var st = ST[r.status] || [r.status, "grey"];
      var logo = el("div", { class: "wta-logo" }, [r.logo ? el("img", { src: r.logo, alt: "" }) : el("span", { text: initials(r.team) })]);
      var acts = el("div", { class: "wrg-acts" });
      if (r.status === "pending") {
        acts.appendChild(el("button", { type: "button", class: "wa-btn wa-primary", text: "Approve", onclick: function () { decide(r, "approve"); } }));
        acts.appendChild(el("button", { type: "button", class: "wa-btn wrg-rej", text: "Reject", onclick: function () { decide(r, "reject"); } }));
        if (!r.email_verified && S.meta.settings.verify_email) acts.appendChild(el("button", { type: "button", class: "wa-btn", text: "Resend confirmation", onclick: function () { op("resend_verify", r); } }));
      }
      if (r.status === "approved") {
        acts.appendChild(el("button", { type: "button", class: "wa-btn", text: r.link ? "Send a new payment link" : "Send payment link", onclick: function () { op("paylink", r); } }));
        acts.appendChild(el("button", { type: "button", class: "wa-btn wrg-rej", text: "Withdraw", onclick: function () { decide(r, "reject"); } }));
      }
      if (r.status === "active" && r.team_id) acts.appendChild(el("a", { class: "wa-btn", href: "/teams", text: "Open Teams" }));
      var l = r.link, lk = null;
      if (l) { var d = l.status === "scheduled" ? l.send_at : l.status === "sent" || l.status === "expired" ? l.expires_at : l.used_at; lk = el("div", { class: "wrg-meta small wrg-lk s-" + l.status }, [(LINK[l.status] || l.status + " ") + (d ? fdt(d) : "") + (l.status === "sent" && l.opened_at ? " · opened" : "")]); }
      return el("article", { class: "wrg-item wta-item s-" + (r.status === "active" ? "approved" : r.status) }, [logo,
        el("div", { class: "wrg-main" }, [
          el("div", { class: "wrg-h" }, [el("strong", { class: "wrg-name", "data-wcnl-nologo": "1", text: r.team }), el("span", { class: "wrg-b " + st[1], text: st[0] }),
            r.email_verified ? el("span", { class: "wrg-b green", text: "Email confirmed" }) : (r.status === "pending" && S.meta.settings.verify_email ? el("span", { class: "wrg-b amber", text: "Email not confirmed" }) : null), payBadge(r.payment)]),
          el("div", { class: "wrg-meta" }, [r.town ? el("span", { text: r.town }) : null, r.home_ground ? el("span", { text: "Ground: " + r.home_ground }) : null, r.founded ? el("span", { text: "Founded " + r.founded }) : null, r.division_pref ? el("span", { text: "Wants: " + r.division_pref }) : null]),
          el("div", { class: "wrg-meta small" }, [el("span", { text: r.contact_name + (r.contact_role ? " (" + r.contact_role + ")" : "") }), el("a", { href: "mailto:" + r.email, text: r.email }), r.phone ? el("a", { href: "tel:" + r.phone, text: r.phone }) : null, el("span", { text: "Ref " + r.ref }), el("span", { text: (r.source === "invite" ? "Invited · " : "") + "Sent " + fdt(r.created_at) })]),
          r.message ? el("div", { class: "wrg-meta small wta-msg" }, ["“" + r.message + "”"]) : null,
          lk, l && l.demo_url ? el("div", { class: "wrg-meta small" }, [el("a", { class: "wrg-demo", href: l.demo_url, target: "_blank", rel: "noopener", text: "Open test payment link (demo only)" })]) : null,
          r.verify_demo_url ? el("div", { class: "wrg-meta small" }, [el("a", { class: "wrg-demo", href: r.verify_demo_url, target: "_blank", rel: "noopener", text: "Open test confirmation link (demo only)" })]) : null, r.note ? el("div", { class: "wrg-meta small" }, ["Note: " + r.note]) : null,
          r.reviewed_by ? el("div", { class: "wrg-meta small muted" }, ["Reviewed by " + r.reviewed_by + " · " + fdt(r.reviewed_at)]) : null]),
        acts]);
    }
    function op(a, r) { call("action=" + a, { id: r.id }).then(function (j) { toast(j.message, "ok"); load(); }, function (e) { toast(e.message, "err"); }); }
    function decide(r, action, force) {
      var fee = S.meta.settings.team_fee;
      var note = el("textarea", { rows: 3, maxlength: 400, placeholder: action === "approve" ? "Optional message in the welcome email" : "Reason (sent to the club)" });
      var body = el("div", { class: "wrg-dec" }, [
        el("p", { text: action === "approve" ? (fee > 0 ? r.team + " will be emailed a private link to pay the " + money(fee) + " team fee. The team is added to Teams once it is paid." : r.team + " will be added to Teams and sent a welcome email.") : r.team + "'s application will be closed and any payment link stops working." }),
        field(action === "approve" ? "Message (optional)" : "Reason", note)]);
      modal(action === "approve" ? "Accept " + r.team + "?" : (r.status === "approved" ? "Withdraw " : "Reject ") + r.team + "?", body, function (close) {
        var go = el("button", { type: "button", class: "wa-btn " + (action === "approve" ? "wa-primary" : "wrg-rej"), text: action === "approve" ? "Accept" : "Reject and email", onclick: function () {
          if (action === "reject" && note.value.trim().length < 3) { toast("Please give a reason", "err"); return; }
          go.disabled = true;
          call("action=" + action, { id: r.id, note: note.value.trim(), force: !!force }).then(function (j) { close(); toast(j.message, "ok"); load(); }, function (e) {
            go.disabled = false;
            if (e.code === "not_verified" || e.code === "name_taken") { close(); modal(e.code === "name_taken" ? "Name already in use" : "Email not confirmed", el("p", { text: e.message }), function (c2) { return [el("button", { type: "button", class: "wa-btn", text: "Cancel", onclick: c2 }), el("button", { type: "button", class: "wa-btn wa-primary", text: "Approve anyway", onclick: function () { c2(); decide(r, "approve", true); } })]; }); return; }
            toast(e.message, "err");
          });
        } });
        return [el("button", { type: "button", class: "wa-btn", text: "Cancel", onclick: close }), go];
      });
    }
    load();
  }

  var css = [
    ".wta-logo{width:56px;height:56px;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:#0a1f44;color:#c9a227;font-weight:800;font-size:18px;border:2px solid #c9a227}.wta-logo img{width:100%;height:100%;object-fit:contain;background:#fff}",
    ".wta-item{grid-template-columns:56px minmax(0,1fr) auto}.wta-msg{font-style:italic}.wta-h4{margin:14px 0 6px;font-size:14px}",
    ".wta-dl{font-size:12px}.wta-inv{display:grid;gap:6px}.wta-irow{display:grid;grid-template-columns:minmax(0,1fr) auto auto auto;gap:10px;align-items:center;padding:8px 12px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px}",
    ".wta-imain{display:grid;min-width:0}.wta-imain b,.wta-imain small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wta-imain small{color:hsl(var(--muted-foreground,215 16% 47%));font-size:12px}.wta-bad{color:#b91c1c!important}",
    ".wrg-b.grey{background:#f1f5f9;color:#334155}html.dark .wrg-b.grey{background:#1e293b;color:#cbd5e1}html.dark .wta-bad{color:#fca5a5!important}",
    "@media (max-width:640px){.wta-item{grid-template-columns:44px minmax(0,1fr)}.wta-logo{width:44px;height:44px;font-size:15px}.wta-irow{grid-template-columns:minmax(0,1fr) auto}.wta-irow>:last-child{grid-column:1/-1;justify-self:start}}"
  ].join("\n");
  var Comp = null;
  window.__wcnlAdminTeamAppsPage = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlTeamAppsPage() {
      var ref = React.useRef(null);
      React.useEffect(function () {
        if (window.__wcnlAdminBaseCss) window.__wcnlAdminBaseCss();
        if (window.__wcnlRegCss) window.__wcnlRegCss();
        if (!document.querySelector("style[data-wcnl=admin-teamapps]")) { var s = document.createElement("style"); s.setAttribute("data-wcnl", "admin-teamapps"); s.textContent = css; document.head.appendChild(s); }
        render(ref.current);
      }, []);
      return J.jsx("div", { ref: ref, className: "wa-page", style: { maxWidth: 1240 } });
    };
    return Comp;
  };
})();
