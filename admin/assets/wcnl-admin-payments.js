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
  var METHOD = { cash: "Cash", mpesa: "M-Pesa", bank: "Bank", other: "Other" };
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
    root.appendChild(el("div", { class: "wpy-top" }, [el("div", {}, [el("h1", { text: "Payments" }),
      el("p", { class: "wa-muted", text: "Registration fees, fines and other charges in Kenyan shillings. Record cash, M-Pesa and bank payments, and see who still owes what. Fines given in Disciplinary are added here automatically." })])]));
    var tiles = el("div", { class: "wpy-tiles" }), bar = el("div", { class: "wpy-bar" }), list = el("div", { class: "wpy-list" }, [el("p", { class: "wa-muted", text: "Loading…" })]);
    root.appendChild(tiles); root.appendChild(bar); root.appendChild(list);

    call("action=meta").then(function (j) { S.meta = j.data; buildBar(); load(); if (/[?&]currency=1/.test(location.search) && window.WCNL && WCNL.openCurrencyEditor) WCNL.openCurrencyEditor(function () { load(); }); }, function (e) { list.innerHTML = ""; list.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });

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
      var en = el("input", { type: "checkbox", checked: !!m.enabled });
      var env = el("select", {}, [el("option", { value: "sandbox", text: "Test (sandbox)" }), el("option", { value: "live", text: "Live" })]); env.value = m.env || "sandbox";
      var type = el("select", {}, [el("option", { value: "paybill", text: "Paybill" }), el("option", { value: "till", text: "Till (Buy Goods)" })]); type.value = m.type || "paybill";
      var code = el("input", { type: "text", inputmode: "numeric", value: m.shortcode || "", placeholder: "e.g. 174379" });
      var acc = el("input", { type: "text", maxlength: 12, value: m.account || "WCNL" });
      var ck = el("input", { type: "password", autocomplete: "off", placeholder: m.has_key ? "Saved (leave blank to keep)" : "From the Daraja portal" });
      var cs = el("input", { type: "password", autocomplete: "off", placeholder: m.has_key ? "Saved (leave blank to keep)" : "From the Daraja portal" });
      var pk = el("input", { type: "password", autocomplete: "off", placeholder: m.has_passkey ? "Saved (leave blank to keep)" : "Lipa na M-Pesa passkey" });
      var clear = el("input", { type: "checkbox" });
      var msg = el("span", { class: "wa-status" });
      var warn = [];
      if (!S.meta.curl) warn.push("This server has no PHP cURL, so M-Pesa prompts can't be sent (manual recording still works).");
      if (!S.meta.callback_https) warn.push("M-Pesa only sends results to an https:// address. The live admin site must use https.");
      modal("Payment settings", el("div", { class: "wpy-form" }, [
        field("Default registration fee (KSh)", fee, "Pre-filled when you bill teams"), field("How to pay (shown to staff with each charge)", ins),
        el("h4", { text: "M-Pesa payment prompts (optional)" }),
        el("p", { class: "wa-muted", text: "Uses Safaricom's Daraja STK push. Get the keys from developer.safaricom.co.ke. Keys are stored in the league database, never in code, and are never shown again after saving." }),
        warn.length ? el("p", { class: "wpy-warn", text: warn.join(" ") }) : null,
        el("label", { class: "wa-switch" }, [en, el("span", { text: "Turn on M-Pesa payment prompts" })]),
        el("div", { class: "wpy-g2" }, [field("Mode", env), field("Type", type)]), el("div", { class: "wpy-g2" }, [field("Shortcode", code), field("Account prefix", acc, "Charge number is added, e.g. WCNL12")]),
        el("div", { class: "wpy-g2" }, [field("Consumer key", ck), field("Consumer secret", cs)]), field("Passkey", pk),
        el("label", { class: "wa-switch" }, [clear, el("span", { text: "Remove the saved M-Pesa keys" })]), msg]), function (close) {
        return [el("button", { type: "button", class: "wa-btn", text: "Cancel", onclick: close }), el("button", { type: "button", class: "wa-btn wa-primary", text: "Save settings", onclick: function () {
          msg.textContent = "Saving…"; msg.className = "wa-status";
          call("action=settings", { registration_fee: +fee.value || 0, instructions: ins.value, mpesa: { enabled: en.checked, env: env.value, type: type.value, shortcode: code.value, account: acc.value,
            consumer_key: ck.value, consumer_secret: cs.value, passkey: pk.value, clear_keys: clear.checked } })
            .then(function (j) { S.meta.settings = j.data; close(); toast("Payment settings saved", "ok"); }, function (e) { msg.textContent = e.message; msg.className = "wa-status wa-err"; });
        } })];
      });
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
    ".wpy-bg{position:fixed;inset:0;z-index:1000;background:rgba(8,12,24,.55);display:flex;align-items:flex-start;justify-content:center;padding:5vh 12px;overflow:auto}",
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
    "  .wpy-g2,.wpy-g4{grid-template-columns:minmax(0,1fr)}.wpy-modal{padding:14px}}"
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
