/*!
 * WCNL admin: Payments (added 2026-12-14). Registration fees, fines and other charges in KSh.
 * Track what each team (or player) owes, record cash / M-Pesa / bank payments, bill every team at once,
 * and optionally send an M-Pesa payment prompt (STK push) when switched on with keys in Payment settings.
 * API: api/payments.php. Fines from Disciplinary arrive automatically (Automations → Fines to Payments).
 */
(function () {
  var API = "/api/payments.php";
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function call(qs, body) {
    return fetch(API + "?" + qs, { method: body ? "POST" : "GET", headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) throw new Error(j.message || "Request failed (" + r.status + ")"); return j; }); });
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function ksh(n) { return window.WCNL && WCNL.money ? WCNL.money(n) : "KSh " + Math.round(+n || 0).toLocaleString("en-KE"); }
  function fdate(d) { if (!d) return ""; var x = new Date(String(d).slice(0, 10) + "T12:00:00"); return isNaN(x) ? d : x.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); }
  function today() { var t = new Date(); return t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + "-" + ("0" + t.getDate()).slice(-2); }
  var KIND = { registration: "Registration fee", fine: "Fine", other: "Other charge" };
  var STATUS = { unpaid: "Unpaid", part: "Part paid", paid: "Paid", waived: "Waived" };
  var METHOD = { cash: "Cash", mpesa: "M-Pesa", mtn: "MTN MoMo", airtel: "Airtel Money", stripe: "Card (Stripe)", bank: "Bank", other: "Other" };
  function toast(t, kind) {
    var n = document.getElementById("wpy-toast") || document.body.appendChild(el("div", { id: "wpy-toast", role: "status" }));
    n.textContent = t; n.className = "show" + (kind ? " " + kind : ""); clearTimeout(n._t); n._t = setTimeout(function () { n.className = ""; }, 2800);
  }
  function modal(title, body, actions) {
    var bg = el("div", { class: "wpy-bg", role: "dialog", "aria-modal": "true", "aria-label": title });
    function close() { bg.remove(); document.removeEventListener("keydown", esc); }
    function esc(e) { if (e.key === "Escape") close(); }
    var box = el("div", { class: "wpy-modal" }, [el("div", { class: "wpy-mh" }, [el("h3", { text: title }), el("button", { type: "button", class: "wpy-x", "aria-label": "Close", text: "×", onclick: close })]), body,
      el("div", { class: "wpy-ma" }, actions(close))]);
    bg.appendChild(box); bg.addEventListener("click", function (e) { if (e.target === bg) close(); });
    document.addEventListener("keydown", esc); document.body.appendChild(bg);
    var f = box.querySelector("input,select,textarea"); if (f) setTimeout(function () { f.focus(); }, 30);
    return close;
  }
  function field(label, input, hint) { return el("label", { class: "wpy-f" }, [el("span", { text: label }), input, hint ? el("small", { text: hint }) : null]); }

  function render(root) {
    var S = { meta: null, rows: [], totals: {}, f: { status: "open", kind: "", team: "", q: "" } };
    root.innerHTML = "";
    var intro = el("p", { class: "wa-muted wpy-intro", text: "Registration fees, fines and other charges. Record payments and see who still owes what." });
    /* Intro written for this league and this device: league currency, the visitor's own currency and time zone, and only the payment methods that are switched on. */
    function introText() {
      var W = window.WCNL || {}, c = W.currency ? W.currency() : { code: "KES", symbol: "KSh", name: "Kenyan shilling" };
      var tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
      var mine = W.visitorCurrency ? W.visitorCurrency() : "", online = (S.meta && S.meta.online) || [];
      var list = function (a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; };
      var name = c.name ? c.name + (/s$/.test(c.name) ? "" : "s") : c.code;
      var t = "Registration fees, fines and other charges are billed in " + name + " (" + c.symbol + ")";
      t += mine && mine !== c.code && c.rates && c.rates[mine] ? ", with an approximate " + mine + " amount for this device. " : ". ";
      t += "Record cash and bank payments" + (online.length ? ", or let people pay online with " + list(online) : "") + ", and see who still owes what. ";
      if (!online.length) t += "No online payment method is switched on yet (Online payments). ";
      t += "Fines given in Disciplinary are added here automatically." + (tz ? " Dates are shown in your time zone (" + tz.replace(/_/g, " ") + ")." : "");
      intro.textContent = t;
    }
    window.addEventListener("wcnl:currency", function () { if (intro.isConnected) introText(); });
    root.appendChild(el("div", { class: "wpy-top" }, [el("div", {}, [el("h1", { text: "Payments" }),
      intro])]));
    var tiles = el("div", { class: "wpy-tiles" }), bar = el("div", { class: "wpy-bar" }), list = el("div", { class: "wpy-list" }, [el("p", { class: "wa-muted", text: "Loading…" })]);
    root.appendChild(tiles); root.appendChild(bar); root.appendChild(list);

    call("action=meta").then(function (j) { S.meta = j.data; introText(); buildBar(); load(); if (/[?&]currency=1/.test(location.search) && window.WCNL && WCNL.openCurrencyEditor) WCNL.openCurrencyEditor(function () { load(); }); }, function (e) { list.innerHTML = ""; list.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });

    function buildBar() {
      var q = el("input", { type: "search", class: "wpy-in", placeholder: "Search team, player or charge…", "aria-label": "Search payments" });
      var st = el("select", { class: "wpy-in", "aria-label": "Status" }, [["open", "Still owed"], ["", "All"], ["paid", "Paid"], ["waived", "Waived"]].map(function (o) { return el("option", { value: o[0], text: o[1] }); }));
      var kd = el("select", { class: "wpy-in", "aria-label": "Type" }, [el("option", { value: "", text: "All types" })].concat(Object.keys(KIND).map(function (k) { return el("option", { value: k, text: KIND[k] + "s" }); })));
      var tm = el("select", { class: "wpy-in", "aria-label": "Team" }, [el("option", { value: "", text: "All teams" })].concat(S.meta.teams.map(function (t) { return el("option", { value: t.id, text: t.name }); })));
      var tq; q.addEventListener("input", function () { clearTimeout(tq); tq = setTimeout(function () { S.f.q = q.value.trim(); load(); }, 250); });
      st.onchange = function () { S.f.status = st.value; load(); }; kd.onchange = function () { S.f.kind = kd.value; load(); }; tm.onchange = function () { S.f.team = tm.value; load(); };
      if (S.meta.ownTeam) tm.style.display = "none";
      var acts = el("div", { class: "wpy-acts" }, S.meta.manage ? [
        el("button", { type: "button", class: "wa-btn wa-primary", text: "+ New charge", onclick: function () { chargeForm(null); } }),
        el("button", { type: "button", class: "wa-btn", text: "Bill registration fees", onclick: billForm }),
        el("button", { type: "button", class: "wa-btn", text: "Export CSV", onclick: exportCsv }),
        el("button", { type: "button", class: "wa-btn", text: "Online payments", onclick: onlineForm }), el("button", { type: "button", class: "wa-btn", text: "Payment links", onclick: linksModal }),
        el("button", { type: "button", class: "wa-btn", text: "Payment settings", onclick: settingsForm }), el("button", { type: "button", class: "wa-btn", text: "Currency", onclick: function () { if (window.WCNL && WCNL.openCurrencyEditor) WCNL.openCurrencyEditor(function () { load(); }); } })] : [el("button", { type: "button", class: "wa-btn", text: "Export CSV", onclick: exportCsv })]);
      bar.appendChild(el("div", { class: "wpy-filters" }, [q, st, kd, tm])); bar.appendChild(acts);
    }
    function load() {
      var qs = "action=list&status=" + S.f.status + "&kind=" + S.f.kind + "&team_id=" + S.f.team + "&q=" + encodeURIComponent(S.f.q);
      call(qs).then(function (j) { S.rows = j.data.rows; S.totals = j.data.totals; draw(); }, function (e) { list.innerHTML = ""; list.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });
    }
    function draw() {
      var t = S.totals;
      tiles.innerHTML = "";
      [["Still owed", ksh(t.outstanding), "due"], ["Collected", ksh(t.collected), "ok"], ["Open charges", String(t.open_items || 0), ""], ["Overdue", String(t.overdue || 0), t.overdue ? "bad" : ""]].forEach(function (x) {
        tiles.appendChild(el("div", { class: "wpy-tile " + x[2] }, [el("span", { text: x[0] }), el("b", { text: x[1] })]));
      });
      list.innerHTML = "";
      if (!S.rows.length) { list.appendChild(el("div", { class: "wpy-empty" }, [el("b", { text: S.f.status === "open" ? "Nothing is owed right now." : "No charges found." }),
        el("span", { text: S.meta.manage ? "Use “Bill registration fees” to charge every team, or “+ New charge” for a single fine or fee." : "" })])); return; }
      list.appendChild(el("div", { class: "wpy-row wpy-th" }, ["Who", "Charge", "Amount", "Paid", "Balance", "Due", "Status"].map(function (h) { return el("span", { text: h }); })));
      S.rows.forEach(function (r) {
        var who = el("div", { class: "wpy-who" }, [el("b", { text: r.team || "—" }), r.player ? el("small", { text: r.player }) : null]);
        list.appendChild(el("button", { type: "button", class: "wpy-row" + (r.overdue ? " overdue" : ""), onclick: function () { details(r); } }, [
          who, el("div", { class: "wpy-ch" }, [el("span", { class: "wpy-kind k-" + r.kind, text: KIND[r.kind] || r.kind }), el("span", { text: r.title })]),
          el("span", { class: "num", "data-l": "Amount", text: ksh(r.amount) }), el("span", { class: "num", "data-l": "Paid", text: ksh(r.paid) }),
          el("span", { class: "num strong", "data-l": "Balance", text: ksh(r.balance) }), el("span", { class: "wpy-due", "data-l": "Due", text: r.due_date ? fdate(r.due_date) + (r.overdue ? " · overdue" : "") : "—" }),
          el("span", { class: "wpy-st s-" + r.status, text: STATUS[r.status] || r.status })]));
      });
    }
    function exportCsv() {
      var rows = [["Team", "Player", "Type", "Charge", "Amount (KSh)", "Paid (KSh)", "Balance (KSh)", "Due", "Status"]].concat(S.rows.map(function (r) {
        return [r.team, r.player, KIND[r.kind] || r.kind, r.title, r.amount, r.paid, r.balance, r.due_date || "", STATUS[r.status] || r.status]; }));
      var csv = rows.map(function (r) { return r.map(function (c) { c = String(c == null ? "" : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(","); }).join("\n");
      var a = el("a", { href: URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" })), download: "wcnl-payments-" + today() + ".csv" }); document.body.appendChild(a); a.click(); a.remove();
    }

    function chargeForm(r) {
      var kind = el("select", {}, Object.keys(KIND).map(function (k) { return el("option", { value: k, text: KIND[k] }); })); kind.value = r ? r.kind : "fine";
      var team = el("select", {}, [el("option", { value: "", text: "Choose a team" })].concat(S.meta.teams.map(function (t) { return el("option", { value: t.id, text: t.name }); }))); team.value = r && r.team_id ? r.team_id : "";
      var title = el("input", { type: "text", maxlength: 160, value: r ? r.title : "", placeholder: "e.g. Late registration fine" });
      var amount = el("input", { type: "number", min: 1, step: 1, value: r ? r.amount : "", placeholder: "2000", inputmode: "numeric" });
      var due = el("input", { type: "date", value: r && r.due_date ? r.due_date : "" });
      var note = el("textarea", { rows: 2, maxlength: 400 }); note.value = r ? r.note : "";
      var msg = el("span", { class: "wa-status" });
      modal(r ? "Edit charge" : "New charge", el("div", { class: "wpy-form" }, [el("div", { class: "wpy-g2" }, [field("Type", kind), field("Team", team)]), field("Charge", title),
        el("div", { class: "wpy-g2" }, [field("Amount (KSh)", amount), field("Due date", due, "Optional")]), field("Note", note, "Only staff see this"), msg]), function (close) {
        return [el("button", { type: "button", class: "wa-btn", text: "Cancel", onclick: close }), el("button", { type: "button", class: "wa-btn wa-primary", text: "Save charge", onclick: function () {
          msg.textContent = "Saving…"; msg.className = "wa-status";
          call("action=charge", { id: r ? r.id : 0, kind: kind.value, team_id: +team.value || 0, player_id: r ? r.player_id : 0, title: title.value, amount: +amount.value, due_date: due.value, note: note.value })
            .then(function () { close(); toast("Charge saved", "ok"); load(); }, function (e) { msg.textContent = e.message; msg.className = "wa-status wa-err"; });
        } })];
      });
    }
    function billForm() {
      var yr = new Date().getFullYear() + (new Date().getMonth() >= 9 ? 1 : 0);
      var title = el("input", { type: "text", maxlength: 160, value: "Registration " + yr });
      var amount = el("input", { type: "number", min: 1, step: 1, value: S.meta.settings.registration_fee || "", placeholder: "15000", inputmode: "numeric" });
      var due = el("input", { type: "date" });
      var box = el("div", { class: "wpy-teams" }, S.meta.teams.map(function (t) { var c = el("input", { type: "checkbox", value: t.id, checked: true }); return el("label", {}, [c, el("span", { text: t.name })]); }));
      var all = el("input", { type: "checkbox", checked: true }); all.onchange = function () { box.querySelectorAll("input").forEach(function (c) { c.checked = all.checked; }); };
      var msg = el("span", { class: "wa-status" });
      modal("Bill registration fees", el("div", { class: "wpy-form" }, [el("p", { class: "wa-muted", text: "Creates one registration charge for each team you tick. Teams already billed with the same name are skipped, so it is safe to run again." }),
        field("Name", title), el("div", { class: "wpy-g2" }, [field("Amount per team (KSh)", amount), field("Due date", due, "Optional")]),
        el("label", { class: "wa-switch" }, [all, el("span", { text: "All teams (" + S.meta.teams.length + ")" })]), box, msg]), function (close) {
        return [el("button", { type: "button", class: "wa-btn", text: "Cancel", onclick: close }), el("button", { type: "button", class: "wa-btn wa-primary", text: "Create charges", onclick: function () {
          var ids = [].map.call(box.querySelectorAll("input:checked"), function (c) { return +c.value; });
          if (!ids.length) { msg.textContent = "Tick at least one team."; msg.className = "wa-status wa-err"; return; }
          msg.textContent = "Creating…"; msg.className = "wa-status";
          call("action=bill", { title: title.value, amount: +amount.value, due_date: due.value, team_ids: ids }).then(function (j) { close(); toast(j.message, "ok"); load(); }, function (e) { msg.textContent = e.message; msg.className = "wa-status wa-err"; });
        } })];
      });
    }
    function details(r) {
      var body = el("div", { class: "wpy-form" }, [el("p", { class: "wa-muted", text: "Loading…" })]);
      var closeFn = modal(r.title, body, function (close) { return [el("button", { type: "button", class: "wa-btn", text: "Close", onclick: close })]; });
      call("action=history&id=" + r.id).then(function (j) {
        var c = j.data.charge; body.innerHTML = "";
        body.appendChild(el("div", { class: "wpy-sum" }, [
          el("div", {}, [el("span", { text: KIND[c.kind] }), el("b", { text: c.team + (c.player ? " · " + c.player : "") })]),
          el("div", {}, [el("span", { text: "Amount" }), el("b", { text: ksh(c.amount) })]), el("div", {}, [el("span", { text: "Paid" }), el("b", { text: ksh(c.paid) })]),
          el("div", {}, [el("span", { text: "Balance" }), el("b", { class: c.balance ? "due" : "ok", text: ksh(c.balance) })]),
          el("div", {}, [el("span", { text: "Status" }), el("b", { text: STATUS[c.status] + (c.due_date ? " · due " + fdate(c.due_date) : "") })])]));
        if (c.note) body.appendChild(el("p", { class: "wa-muted", text: c.note }));
        body.appendChild(el("h4", { text: "Payments received" }));
        body.appendChild(j.data.tx.length ? el("ul", { class: "wpy-tx" }, j.data.tx.map(function (x) {
          return el("li", { class: "t-" + x.state }, [el("b", { text: ksh(x.amount) }), el("span", { text: METHOD[x.method] + (x.reference ? " · " + x.reference : "") + " · " + fdate(x.paid_on || x.at) + (x.state === "pending" ? " · waiting for PIN" : x.state === "failed" ? " · not completed" : "") + (x.who ? " · by " + x.who : "") }),
            S.meta.manage ? el("button", { type: "button", class: "wpy-link", text: "Remove", onclick: function () { call("action=undo", { tx_id: x.id }).then(function () { toast("Payment removed"); closeFn(); load(); details(r); }, function (e) { toast(e.message, "err"); }); } }) : null]);
        })) : el("p", { class: "wa-muted", text: "Nothing received yet." }));
        if (!S.meta.manage) return;
        if (c.status !== "paid" && c.status !== "waived") {
          var amt = el("input", { type: "number", min: 1, step: 1, value: c.balance, inputmode: "numeric" });
          var meth = el("select", {}, Object.keys(METHOD).map(function (k) { return el("option", { value: k, text: METHOD[k] }); })); meth.value = "mpesa";
          var ref = el("input", { type: "text", maxlength: 80, placeholder: "M-Pesa code, e.g. QFT4ABC123" });
          var on = el("input", { type: "date", value: today() });
          meth.onchange = function () { ref.placeholder = meth.value === "mpesa" ? "M-Pesa code, e.g. QFT4ABC123" : meth.value === "bank" ? "Bank slip number" : "Receipt number (optional)"; };
          var msg = el("span", { class: "wa-status" });
          body.appendChild(el("h4", { text: "Record a payment" }));
          body.appendChild(el("div", { class: "wpy-g4" }, [field("Amount (KSh)", amt), field("Method", meth), field("Reference", ref), field("Date", on)]));
          body.appendChild(el("div", { class: "wpy-row-acts" }, [el("button", { type: "button", class: "wa-btn wa-primary", text: "Record payment", onclick: function () {
            msg.textContent = "Saving…"; msg.className = "wa-status";
            call("action=pay", { payment_id: c.id, amount: +amt.value, method: meth.value, reference: ref.value, paid_on: on.value }).then(function () { toast("Payment recorded", "ok"); closeFn(); load(); }, function (e) { msg.textContent = e.message; msg.className = "wa-status wa-err"; });
          } }), msg]));
          var mp = S.meta.settings.mpesa || {};
          if (mp.enabled) {
            var phone = el("input", { type: "tel", placeholder: "0712 345 678", inputmode: "tel" }), m2 = el("span", { class: "wa-status" });
            body.appendChild(el("h4", { text: "Ask for payment by M-Pesa" }));
            body.appendChild(el("p", { class: "wa-muted", text: "Sends a payment prompt to the phone for " + ksh(c.balance) + ". It is recorded automatically once the payer enters their PIN." + (mp.env === "sandbox" ? " (Test mode: no real money moves.)" : "") }));
            body.appendChild(el("div", { class: "wpy-row-acts" }, [phone, el("button", { type: "button", class: "wa-btn", text: "Send M-Pesa prompt", onclick: function () {
              m2.textContent = "Sending…"; m2.className = "wa-status";
              call("action=stk", { payment_id: c.id, phone: phone.value }).then(function (j2) { m2.textContent = j2.message; m2.className = "wa-status wa-ok"; }, function (e) { m2.textContent = e.message; m2.className = "wa-status wa-err"; });
            } }), m2]));
          }
        }
        body.appendChild(el("div", { class: "wpy-danger" }, [
          el("button", { type: "button", class: "wa-btn", text: "Edit charge", onclick: function () { closeFn(); chargeForm(c); } }),
          el("button", { type: "button", class: "wa-btn", text: c.status === "waived" ? "Restore charge" : "Waive charge", onclick: function () {
            call("action=waive", { id: c.id, waive: c.status !== "waived" }).then(function (j2) { toast(j2.message, "ok"); closeFn(); load(); }, function (e) { toast(e.message, "err"); }); } }),
          el("button", { type: "button", class: "wa-btn wa-danger", text: "Delete", onclick: function (e) {
            var b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "Click again to delete"; return; }
            call("action=delete", { id: c.id }).then(function () { toast("Charge deleted"); closeFn(); load(); }, function (er) { toast(er.message, "err"); }); } })]));
      }, function (e) { body.innerHTML = ""; body.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });
    }
    function settingsForm() {
      var s = S.meta.settings, m = s.mpesa || {};
      var fee = el("input", { type: "number", min: 0, step: 1, value: s.registration_fee || "", placeholder: "15000", inputmode: "numeric" });
      var ins = el("textarea", { rows: 3, maxlength: 600, placeholder: "e.g. Pay to Paybill 123456, account = your team name." }); ins.value = s.instructions || "";
      var msg = el("span", { class: "wa-status" });
      modal("Payment settings", el("div", { class: "wpy-form" }, [
        field("Default registration fee (KSh)", fee, "Pre-filled when you bill teams"), field("How to pay (shown to staff with each charge)", ins),
        el("p", { class: "wa-muted", text: "MTN MoMo, Airtel Money, M-Pesa and card (Stripe) keys are set in Online payments." }),
        el("button", { type: "button", class: "wa-btn", text: "Open Online payments", onclick: function () { onlineForm(); } }), msg]), function (close) {
        return [el("button", { type: "button", class: "wa-btn", text: "Cancel", onclick: close }), el("button", { type: "button", class: "wa-btn wa-primary", text: "Save settings", onclick: function () {
          msg.textContent = "Saving…"; msg.className = "wa-status";
          call("action=settings", { registration_fee: +fee.value || 0, instructions: ins.value })
            .then(function (j) { S.meta.settings = j.data; close(); toast("Payment settings saved", "ok"); }, function (e) { msg.textContent = e.message; msg.className = "wa-status wa-err"; });
        } })];
      });
    }

    // ---- Update 63: online payment providers (keys never come back to the browser) and private payment links
    var GW = {
      mtn: { name: "MTN MoMo (Uganda)", keys: [["subscription_key", "Primary key (Ocp-Apim-Subscription-Key)", "Collections product key from momodeveloper.mtn.com"], ["api_user", "API user", "The API user id (a UUID)"], ["api_key", "API key", "Made for that API user"]],
        help: "Lets payers approve a prompt on their MTN Mobile Money phone. Get the keys from momodeveloper.mtn.com (Collections). Sandbox only works with the test currency EUR; live Uganda uses UGX and target mtnuganda once MTN approves your account." },
      airtel: { name: "Airtel Money", keys: [["client_id", "Client ID", "From developers.airtel.africa (your app)"], ["client_secret", "Client secret", ""]],
        help: "Sends an Airtel Money PIN prompt to the payer's phone. Create an app at developers.airtel.africa with the Collection API, then use the test (UAT) keys first. Live keys come after Airtel approves the app." },
      mpesa: { name: "M-Pesa (Safaricom)", keys: [["consumer_key", "Consumer key", "From developer.safaricom.co.ke (Daraja)"], ["consumer_secret", "Consumer secret", ""], ["passkey", "Passkey", "Lipa na M-Pesa Online passkey"]],
        help: "Sends an M-Pesa STK push (PIN prompt). Use the Daraja sandbox keys and shortcode 174379 to test. Live needs your own Paybill or Till with Lipa na M-Pesa Online switched on by Safaricom." },
      stripe: { name: "Card (Stripe)", keys: [["secret_key", "Secret key", "sk_test_… to test, sk_live_… for real payments"], ["webhook_secret", "Webhook signing secret", "whsec_… from the webhook you add in Stripe"]],
        help: "Opens Stripe's secure card page (Visa, Mastercard, Apple Pay, Google Pay where available). Card numbers never touch this website. Test keys (sk_test_) move no real money." }
    };
    function copyBtn(txt) { return el("button", { type: "button", class: "wa-btn wpy-copy", text: "Copy", onclick: function (e) { var b = e.currentTarget; try { navigator.clipboard.writeText(txt); b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1500); } catch (x) {} } }); }
    function onlineForm() {
      var body = el("div", { class: "wpy-form" }, [el("p", { class: "wa-muted", text: "Loading…" })]);
      var tabs = el("div", { class: "wpy-gtabs", role: "tablist" }), pane = el("div", { class: "wpy-gpane" });
      modal("Online payments", el("div", { class: "wpy-form" }, [el("p", { class: "wa-muted", text: "Payers use these on their private payment link. Keys are saved in the league database, never in code, and are never shown again after saving. Try each one in test mode before going live." }), tabs, pane]), function (close) { return [el("button", { type: "button", class: "wa-btn", text: "Close", onclick: close })]; });
      call("action=gateways").then(function (j) {
        var D = j.data, cur = "mtn";
        function tabsDraw() {
          tabs.innerHTML = "";
          Object.keys(GW).forEach(function (k) { var p = D.providers[k];
            tabs.appendChild(el("button", { type: "button", role: "tab", "aria-selected": String(k === cur), class: "wpy-gtab" + (k === cur ? " on" : ""), onclick: function () { cur = k; tabsDraw(); paneDraw(); } },
              [el("span", { text: GW[k].name }), el("i", { class: "wpy-dot " + (p.ready ? (p.env === "live" ? "live" : "test") : "off"), title: p.ready ? (p.env === "live" ? "Live" : "Test mode") : "Off" })])); });
        }
        function paneDraw() {
          var k = cur, p = D.providers[k], g = GW[k], ins = {};
          pane.innerHTML = "";
          var en = el("input", { type: "checkbox", checked: p.enabled });
          var env = el("select", {}, [el("option", { value: "sandbox", text: "Test (sandbox)" }), el("option", { value: "live", text: "Live (real money)" })]); env.value = p.env;
          var currency = el("input", { type: "text", maxlength: 3, value: p.currency, style: "text-transform:uppercase" });
          var rate = el("input", { type: "number", min: "0", step: "any", value: p.rate });
          var lc = (S.meta.currency && S.meta.currency.code) || (window.WCNL && WCNL.currency && WCNL.currency().code) || "KES";
          var rateHint = el("small", {}); function rh() { rateHint.textContent = "1 " + lc + " (league amount) = " + (rate.value || 1) + " " + (currency.value || p.currency).toUpperCase() + ". Leave 1 when the payer pays in the league currency."; } rate.oninput = rh; currency.oninput = rh; rh();
          var status = el("p", { class: "wpy-gstate " + (p.ready ? "ok" : "off"), text: p.ready ? (p.env === "live" ? "On, live: real payments." : "On, test mode: no real money moves.") : (p.enabled ? "Switched on but some keys are missing." : "Off. Payers will not see this option.") });
          var keys = g.keys.map(function (kk) { var i = el("input", { type: "password", autocomplete: "new-password", spellcheck: "false", placeholder: p["has_" + kk[0]] ? "Saved (leave blank to keep)" : (kk[2] || "") }); ins[kk[0]] = i; return field(kk[1], i, p["has_" + kk[0]] ? "A key is saved." : kk[2]); });
          var extra = [];
          if (k === "mtn") { ins.target = el("input", { type: "text", value: p.target, placeholder: "sandbox or mtnuganda" }); extra.push(field("Target environment", ins.target, "sandbox while testing, mtnuganda when live")); }
          if (k === "airtel") { ins.country = el("select", {}, ["UG", "KE", "TZ", "RW", "ZM", "MW", "CD", "NG", "CG", "GA", "TD", "NE", "MG", "SC"].map(function (c) { return el("option", { value: c, text: c }); })); ins.country.value = p.country; extra.push(field("Country", ins.country, "Where your Airtel Money account is")); }
          if (k === "mpesa") { ins.shortcode = el("input", { type: "text", inputmode: "numeric", value: p.shortcode, placeholder: "174379" }); ins.type = el("select", {}, [el("option", { value: "paybill", text: "Paybill" }), el("option", { value: "till", text: "Till (Buy Goods)" })]); ins.type.value = p.type;
            ins.account = el("input", { type: "text", maxlength: 12, value: p.account }); extra.push(el("div", { class: "wpy-g2" }, [field("Shortcode", ins.shortcode), field("Type", ins.type)]), field("Account prefix", ins.account, "The charge number is added, e.g. WCNL12")); }
          if (k === "stripe") { ins.publishable_key = el("input", { type: "text", value: p.publishable_key, placeholder: "pk_test_… (optional)" }); extra.push(field("Publishable key", ins.publishable_key, "Optional. Test or live mode follows the secret key.")); }
          var cb = D.callbacks[k];
          var cbBox = el("div", { class: "wpy-cb" }, [el("span", { text: k === "stripe" ? "Webhook URL (add it in Stripe > Developers > Webhooks, events checkout.session.*)" : k === "mtn" ? "Callback URL (sent with each live payment, nothing to paste)" : k === "airtel" ? "Callback URL (paste in your Airtel app settings)" : "Callback URL (sent with each prompt, nothing to paste)" }), el("code", { text: cb }), copyBtn(cb)]);
          var clear = el("input", { type: "checkbox" }), msg = el("span", { class: "wa-status" });
          var warn = [];
          if (!D.curl) warn.push("This server has no PHP cURL, so online payments can't start.");
          if (!/^https:/.test(cb)) warn.push("Providers only send results to https:// addresses. The live website must use https.");
          pane.appendChild(el("div", { class: "wpy-form" }, [el("p", { class: "wa-muted", text: g.help }), status, warn.length ? el("p", { class: "wpy-warn", text: warn.join(" ") }) : null,
            el("label", { class: "wa-switch" }, [en, el("span", { text: "Offer " + g.name + " on payment links" })]),
            k === "stripe" ? null : field("Mode", env), el("div", { class: "wpy-g2" }, keys.slice(0, 2)), keys.length > 2 ? keys[2] : null].concat(extra).concat([
            k === "mpesa" ? field("Exchange rate (M-Pesa charges in KES)", rate) : el("div", { class: "wpy-g2" }, [field("Currency charged", currency), field("Exchange rate", rate)]), rateHint,
            cbBox, el("label", { class: "wa-switch" }, [clear, el("span", { text: "Remove the saved " + g.name + " keys" })]),
            el("div", { class: "wpy-row-acts" }, [el("button", { type: "button", class: "wa-btn wa-primary", text: "Save " + g.name, onclick: function () {
              var body2 = { provider: k, enabled: en.checked, env: env.value, currency: currency.value, rate: +rate.value || 1, clear_keys: clear.checked };
              Object.keys(ins).forEach(function (f) { body2[f] = ins[f].value; });
              msg.textContent = "Saving…"; msg.className = "wa-status";
              call("action=gateways", body2).then(function (j2) { D.providers[k] = j2.data; toast(j2.message, "ok"); tabsDraw(); paneDraw(); }, function (e) { msg.textContent = e.message; msg.className = "wa-status wa-err"; });
            } }), msg])])));
        }
        tabsDraw(); paneDraw();
      }, function (e) { pane.innerHTML = ""; pane.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });
    }
    var LST = { scheduled: ["Waiting to send", ""], sent: ["Sent, not used", "s-part"], used: ["Used", "s-paid"], revoked: ["Revoked", ""], expired: ["Expired", "s-unpaid"], failed: ["Email failed", "s-unpaid"] };
    function when(d) { if (!d) return ""; var x = new Date(String(d).replace(" ", "T")); return isNaN(x) ? d : x.toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
    function linksModal() {
      var box = el("div", { class: "wpy-form" }, [el("p", { class: "wa-muted", text: "Loading…" })]);
      var closeFn = modal("Private payment links", box, function (close) { return [el("button", { type: "button", class: "wa-btn", text: "Close", onclick: close })]; });
      function draw() {
        call("action=links").then(function (j) {
          var st = j.meta.settings; box.innerHTML = "";
          var delay = el("select", {}, [["now", "Straight after approval"], ["1bd", "1 business day later"], ["2bd", "2 business days later"], ["3bd", "3 business days later"]].map(function (o) { return el("option", { value: o[0], text: o[1] }); })); delay.value = st.link_delay;
          var hrs = el("input", { type: "number", min: 1, max: 720, value: st.link_hours }), m = el("span", { class: "wa-status" });
          box.appendChild(el("p", { class: "wa-muted", text: "Each approved player or team gets their own link by email. A link works for one payment only, stops working once paid, and is revoked automatically after the time below. Sending a new link cancels the old one. Links are not shown anywhere on the website, and this page never shows the links themselves." }));
          box.appendChild(el("div", { class: "wpy-g2" }, [field("Send the payment email", delay, "Business days skip Saturday and Sunday"), field("Link stops working after (hours)", hrs)]));
          box.appendChild(el("div", { class: "wpy-row-acts" }, [el("button", { type: "button", class: "wa-btn wa-primary", text: "Save", onclick: function () {
            call("action=links", { op: "settings", link_delay: delay.value, link_hours: +hrs.value || 48 }).then(function () { m.textContent = "Saved"; m.className = "wa-status wa-ok"; }, function (e) { m.textContent = e.message; m.className = "wa-status wa-err"; }); } }), m]));
          box.appendChild(el("h4", { text: "Recent links" }));
          if (!j.data.length) { box.appendChild(el("p", { class: "wpy-empty", text: "No payment links yet. They are made when you approve a player or team that has a fee." })); return; }
          box.appendChild(el("ul", { class: "wpy-links" }, j.data.map(function (l) {
            var s = LST[l.status] || [l.status, ""];
            var acts = [];
            if (l.status === "scheduled") acts.push(el("button", { type: "button", class: "wpy-link2", text: "Send now", onclick: function () { op("send_now", l.id); } }));
            if (l.status === "scheduled" || l.status === "sent") acts.push(el("button", { type: "button", class: "wpy-link2 bad", text: "Revoke", onclick: function () { op("revoke", l.id); } }));
            if (l.pay_status !== "paid" && l.pay_status !== "waived" && l.status !== "scheduled") acts.push(el("button", { type: "button", class: "wpy-link2", text: "Send a new link", onclick: function () { op("resend", l.id); } }));
            return el("li", {}, [el("div", { class: "wpy-lmain" }, [el("b", { text: l.name || l.email }), el("small", { text: l.email + " · " + (l.title || "") + (l.amount != null ? " · " + ksh(Math.max(0, l.amount - l.paid)) + " owed" : "") })]),
              el("span", { class: "wpy-st " + s[1], text: s[0] }),
              el("small", { class: "wpy-lwhen", text: l.status === "scheduled" ? "Sends " + when(l.send_at) : l.status === "sent" ? "Expires " + when(l.expires_at) + (l.opened_at ? " · opened" : "") : l.used_at ? when(l.used_at) : (l.last_error || "") }),
              el("span", { class: "wpy-lacts" }, acts), l.demo_url ? el("a", { class: "wpy-demo", href: l.demo_url, target: "_blank", rel: "noopener", text: "Open test link (demo only)" }) : null]);
          })));
        }, function (e) { box.innerHTML = ""; box.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });
      }
      function op(o, id) { call("action=links", { op: o, id: id }).then(function (j) { toast(j.message, "ok"); draw(); }, function (e) { toast(e.message, "err"); }); }
      draw();
    }
  }

  var css = [
    ".wpy-top h1{font-size:28px;font-weight:700;margin:0 0 4px}.wpy-top p{max-width:780px;margin:0 0 14px}",
    ".wpy-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:14px}",
    ".wpy-tile{border:1px solid hsl(var(--border,214 32% 91%));border-radius:14px;padding:14px 16px;background:hsl(var(--card,0 0% 100%));display:grid;gap:4px;border-left:4px solid #c9a227}",
    ".wpy-tile span{font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:hsl(var(--muted-foreground,215 16% 47%))}.wpy-tile b{font-size:22px;font-weight:800;color:#0a1f44}",
    ".wpy-tile.ok{border-left-color:#16a34a}.wpy-tile.due{border-left-color:#0a1f44}.wpy-tile.bad{border-left-color:#dc2626}.wpy-tile.bad b{color:#dc2626}",
    "html.dark .wpy-tile b{color:#f1f5f9}html.dark .wpy-tile.bad b{color:#f87171}",
    ".wpy-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:12px}.wpy-filters,.wpy-acts{display:flex;flex-wrap:wrap;gap:8px;align-items:center;min-width:0}",
    ".wpy-in,.wpy-f input,.wpy-f select,.wpy-f textarea,.wpy-row-acts input{padding:8px 10px;border:1px solid hsl(var(--input,214 32% 91%));border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:14px;min-width:0}",
    ".wpy-in{min-width:150px}.wa-page .wpy-filters .wpy-in{width:auto;flex:0 1 180px}.wa-page .wpy-filters .wpy-in[type=search]{min-width:240px;flex:1 1 260px}.wpy-kind{display:block}.wpy-in option,.wpy-f select option{color:#111;background:#fff}",
    ".wpy-list{display:grid;gap:6px}",
    ".wpy-row{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1.8fr) 110px 110px 110px 130px 96px;gap:10px;align-items:center;text-align:left;width:100%;padding:11px 14px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:12px;background:hsl(var(--card,0 0% 100%));color:inherit;font:inherit;font-size:14px;cursor:pointer}",
    "button.wpy-row:hover{border-color:#c9a227}.wpy-row.overdue{border-left:4px solid #dc2626}",
    ".wpy-th{background:transparent;border:0;cursor:default;padding:0 14px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".wpy-who{display:grid;min-width:0}.wpy-who b,.wpy-ch span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wpy-who small{color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".wpy-ch{display:grid;gap:2px;min-width:0}.wpy-kind{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#0a1f44}.wpy-kind.k-fine{color:#b91c1c}.wpy-kind.k-registration{color:#1d4ed8}",
    "html.dark .wpy-kind{color:#cbd5e1}html.dark .wpy-kind.k-fine{color:#fca5a5}html.dark .wpy-kind.k-registration{color:#93c5fd}",
    ".wpy-row .num{font-variant-numeric:tabular-nums}.wpy-row .strong{font-weight:700}.wpy-due{font-size:13px}.overdue .wpy-due{color:#dc2626;font-weight:600}",
    ".wpy-st{justify-self:start;font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px;background:#f1f5f9;color:#334155}.s-unpaid{background:#fee2e2;color:#991b1b}.s-part{background:#fef3c7;color:#92400e}.s-paid{background:#dcfce7;color:#166534}",
    "html.dark .wpy-st{background:#1e293b;color:#cbd5e1}html.dark .s-unpaid{background:rgba(220,38,38,.18);color:#fca5a5}html.dark .s-part{background:rgba(245,158,11,.16);color:#fcd34d}html.dark .s-paid{background:rgba(22,163,74,.18);color:#86efac}",
    ".wpy-empty{display:grid;gap:4px;padding:28px;text-align:center;border:1px dashed hsl(var(--border,214 32% 91%));border-radius:14px}.wpy-empty span{color:hsl(var(--muted-foreground,215 16% 47%));font-size:14px}",
    ".wpy-bg{position:fixed;inset:0;z-index:1000;background:rgba(8,12,24,.55);display:flex;align-items:flex-start;justify-content:center;padding:calc(var(--wvh,1vh)*5) 12px;overflow:auto}",
    ".wpy-modal{width:min(640px,100%);background:hsl(var(--card,0 0% 100%));color:hsl(var(--card-foreground,222 47% 11%));border-radius:16px;border-top:4px solid #c9a227;box-shadow:0 30px 70px rgba(0,0,0,.35);padding:18px 20px;display:grid;gap:12px}",
    ".wpy-mh{display:flex;align-items:center;gap:10px}.wpy-mh h3{margin:0;font-size:18px;font-weight:700;flex:1;min-width:0}.wpy-x{border:0;background:none;color:inherit;font-size:24px;line-height:1;cursor:pointer;opacity:.6}",
    ".wpy-ma{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap}.wpy-form{display:grid;gap:10px}.wpy-form h4{margin:8px 0 0;font-size:14px;font-weight:700}",
    ".wpy-f{display:grid;gap:4px;font-size:13px;font-weight:600;min-width:0}.wpy-f small{font-weight:400;color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".wpy-g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.wpy-g4{display:grid;grid-template-columns:110px 110px minmax(0,1fr) 140px;gap:8px}",
    ".wpy-teams{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:4px 12px;max-height:220px;overflow:auto;padding:8px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px;font-size:13px}.wpy-teams label{display:flex;gap:6px;align-items:center;min-width:0}",
    ".wpy-sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px;padding:12px;border-radius:12px;background:rgba(10,31,68,.05)}.wpy-sum div{display:grid;gap:2px;min-width:0}.wpy-sum span{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:hsl(var(--muted-foreground,215 16% 47%))}.wpy-sum b.due{color:#b91c1c}.wpy-sum b.ok{color:#15803d}",
    "html.dark .wpy-sum{background:rgba(255,255,255,.05)}",
    ".wpy-tx{list-style:none;margin:0;padding:0;display:grid;gap:6px}.wpy-tx li{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:13px;padding:8px 10px;border-radius:8px;border:1px solid hsl(var(--border,214 32% 91%))}.wpy-tx li.t-pending{border-style:dashed}.wpy-tx li.t-failed{opacity:.6}",
    ".wpy-link{margin-left:auto;border:0;background:none;color:#b91c1c;font:inherit;font-size:12px;cursor:pointer}",
    ".wpy-row-acts{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.wpy-danger{display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid hsl(var(--border,214 32% 91%));padding-top:12px;margin-top:4px}",
    ".wpy-warn{margin:0;padding:8px 10px;border-radius:8px;background:#fef3c7;color:#78350f;font-size:13px}html.dark .wpy-warn{background:rgba(245,158,11,.14);color:#fcd34d}",
    "#wpy-toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,20px);opacity:0;pointer-events:none;background:#0a1f44;color:#fff;padding:10px 16px;border-radius:10px;font-size:14px;z-index:1100;transition:.2s;border-left:4px solid #c9a227}#wpy-toast.show{opacity:1;transform:translate(-50%,0)}#wpy-toast.err{background:#991b1b}",
    "@media(max-width:1100px){.wpy-row{grid-template-columns:minmax(0,1fr) minmax(0,1.4fr) 100px 100px 96px}.wpy-row>:nth-child(4),.wpy-row>:nth-child(6){display:none}}",
    "@media(max-width:700px){.wpy-tiles{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.wpy-tile{padding:10px 12px}.wpy-tile b{font-size:17px}",
    "  .wpy-filters,.wpy-acts{width:100%}.wa-page .wpy-filters .wpy-in{flex:1 1 140px;min-width:0}.wa-page .wpy-filters .wpy-in[type=search]{flex:1 1 100%;min-width:0}.wpy-acts .wa-btn{flex:1 1 auto}",
    "  .wpy-th{display:none}.wpy-row{grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;padding:10px 12px}.wpy-row>*{display:block!important}.wpy-row .wpy-who{grid-column:1}.wpy-row .wpy-st{grid-column:2;grid-row:1}",
    "  .wpy-row .wpy-ch{grid-column:1/-1}.wpy-row .num,.wpy-row .wpy-due{font-size:12.5px;color:hsl(var(--muted-foreground,215 16% 47%))}.wpy-row .num::before,.wpy-row .wpy-due::before{content:attr(data-l) ': '}.wpy-row .strong{color:inherit}",
    "  .wpy-g2,.wpy-g4{grid-template-columns:minmax(0,1fr)}.wpy-modal{padding:14px}}",
    ".wpy-gtabs{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px}.wpy-gtab{display:flex;align-items:center;gap:8px;white-space:nowrap;padding:8px 12px;border-radius:999px;border:1px solid hsl(var(--border,214 32% 91%));background:transparent;color:inherit;font:inherit;font-size:13px;font-weight:600;cursor:pointer}",
    ".wpy-gtab.on{background:#0a1f44;color:#fff;border-color:#0a1f44}.wpy-dot{width:8px;height:8px;border-radius:50%;background:#94a3b8;display:inline-block}.wpy-dot.test{background:#f59e0b}.wpy-dot.live{background:#16a34a}",
    "html.dark .wpy-gtab.on{background:#c9a227;color:#0a1f44;border-color:#c9a227}",
    ".wpy-gstate{margin:0;padding:8px 10px;border-radius:8px;font-size:13px;font-weight:600;background:#f1f5f9;color:#334155}.wpy-gstate.ok{background:#dcfce7;color:#166534}html.dark .wpy-gstate{background:#1e293b;color:#cbd5e1}html.dark .wpy-gstate.ok{background:rgba(22,163,74,.18);color:#86efac}",
    ".wpy-cb{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 8px;align-items:center;padding:10px;border-radius:10px;background:rgba(10,31,68,.05);font-size:12.5px}.wpy-cb span{grid-column:1/-1;font-weight:600}.wpy-cb code{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}html.dark .wpy-cb{background:rgba(255,255,255,.05)}",
    ".wpy-links{list-style:none;margin:0;padding:0;display:grid;gap:6px;max-height:calc(var(--wvh,1vh)*50);overflow:auto}.wpy-links li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;align-items:center;padding:10px 12px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px}",
    ".wpy-lmain{display:grid;min-width:0}.wpy-lmain b,.wpy-lmain small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wpy-lmain small,.wpy-lwhen{color:hsl(var(--muted-foreground,215 16% 47%));font-size:12px}.wpy-lacts{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap}",
    ".wpy-demo{grid-column:1/-1;font-size:12px;font-weight:700;color:#a8861c}",
    ".wpy-link2{border:0;background:none;color:#1d4ed8;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;padding:0}.wpy-link2.bad{color:#b91c1c}html.dark .wpy-link2{color:#93c5fd}html.dark .wpy-link2.bad{color:#fca5a5}"
  ].join("\n");
  var Comp = null;
  window.__wcnlAdminPaymentsPage = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlPaymentsPage() {
      var ref = React.useRef(null);
      React.useEffect(function () {
        if (window.__wcnlAdminBaseCss) window.__wcnlAdminBaseCss();
        if (!document.querySelector("style[data-wcnl=admin-payments]")) { var s = document.createElement("style"); s.setAttribute("data-wcnl", "admin-payments"); s.textContent = css; document.head.appendChild(s); }
        render(ref.current);
      }, []);
      return J.jsx("div", { ref: ref, className: "wa-page", style: { maxWidth: 1240 } });
    };
    return Comp;
  };
})();
