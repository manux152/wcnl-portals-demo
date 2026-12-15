/*
 * WCNL Email Center (admin, added 2026-12-13)
 *  - Email Center page: compose (one person or bulk), templates, automations, delivery log, settings
 *  - Sign-in helpers on every admin page: emailed verification codes and "Forgot password?"
 * Theme: navy & gold with the organisation logo. Talks to api/email_center.php and api/auth.php.
 */
(function () {
  "use strict";
  var NAVY = "#0a1f44", GOLD = "#c9a227";
  var API = (window.WNCL_CONFIG && window.WNCL_CONFIG.EMAIL_API) || "/api/email_center.php";
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function req(action, body, qs) {
    return fetch(API + "?action=" + action + (qs || ""), { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) { var e = new Error(j.message || "Request failed (" + r.status + ")"); e.data = j; throw e; } return j; }); });
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k === "value") n.value = v; else if (k === "checked") n.checked = !!v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c); });
    return n;
  }
  function field(label, input, help) {
    var id = "ec-" + Math.random().toString(36).slice(2, 8); input.id = input.id || id;
    return el("div", { class: "ec-field" }, [el("label", { for: input.id, text: label }), input, help ? el("small", { text: help }) : null]);
  }
  function status() { return el("span", { class: "ec-status", role: "status" }); }
  function say(st, msg, kind) { st.textContent = msg || ""; st.className = "ec-status" + (kind ? " ec-" + kind : ""); }
  var VARS = [["name", "Full name"], ["first_name", "First name"], ["email", "Email"], ["username", "Username"], ["team", "Team"], ["site_name", "Site name"], ["site_url", "Website link"], ["login_url", "Login link"], ["time", "Date & time"], ["year", "Year"]];
  var AUTO_VARS = [["code", "Code"], ["code_box", "Code box"], ["device", "Device"], ["ip", "IP address"], ["fixture", "Fixture"], ["date", "Match date"], ["kickoff", "Kick-off"], ["venue", "Venue"], ["score", "Score"]];

  // ------------------------------------------------------------ rich editor
  function editor(initial, onChange, withAutoVars) {
    if (window.WCNL && window.WCNL.Writer) {
      // 2026-12-13: full Word-style editor (WCNL.Writer) in email mode, with personalised fields and gold buttons
      var wr = null;
      var fsel = el("select", { class: "ww-sel", title: "Insert a personalised field", "aria-label": "Insert a personalised field", onchange: function () { if (fsel.value) wr.insertHTML("{{" + fsel.value + "}}"); fsel.value = ""; } },
        [el("option", { value: "", text: "+ Insert field" })].concat(VARS.concat(withAutoVars ? AUTO_VARS : []).map(function (v) { return el("option", { value: v[0], text: v[1] }); })));
      var gbtn = el("button", { type: "button", class: "ww-b ec-wgold", title: "Insert a gold button", text: "+ Button", onclick: function () { var t = prompt("Button text", "Visit the website"); if (!t) return; var u = prompt("Button link (https://…)", "{{site_url}}"); if (u) wr.insertHTML("<p>{{button:" + t.replace(/[|}]/g, "") + "|" + u + "}}</p>"); } });
      gbtn.addEventListener("mousedown", function (e) { e.preventDefault(); });
      wr = window.WCNL.Writer({ value: initial || "", mode: "email", minHeight: 300, label: "Email body", placeholder: "Write your email…", extraTools: [fsel, gbtn], onChange: function (h) { onChange && onChange(h); } });
      var holder = el("div", { class: "ec-editor ec-writer" }, [wr.el]);
      holder.getValue = function () { return wr.getHTML(); };
      holder.setValue = function (h) { wr.setHTML(h || ""); onChange && onChange(wr.getHTML()); };
      return holder;
    }
    var area = el("div", { class: "ec-rte", contenteditable: "true", spellcheck: "true" }); area.innerHTML = initial || "";
    var src = el("textarea", { class: "ec-src", rows: "14", spellcheck: "false" }); src.style.display = "none";
    var html = false;
    function val() { return html ? src.value : area.innerHTML; }
    function changed() { onChange && onChange(val()); }
    area.addEventListener("input", changed); src.addEventListener("input", changed);
    function cmd(c, v) { if (html) return; area.focus(); document.execCommand(c, false, v); changed(); }
    function insert(h) { if (html) { var s = src.selectionStart || src.value.length; src.value = src.value.slice(0, s) + h + src.value.slice(src.selectionEnd || s); changed(); return; } area.focus(); document.execCommand("insertHTML", false, h); changed(); }
    var vsel = el("select", { class: "ec-tsel", title: "Insert a personalised field", onchange: function () { if (vsel.value) insert("{{" + vsel.value + "}}"); vsel.value = ""; } },
      [el("option", { value: "", text: "+ Insert field" })].concat(VARS.concat(withAutoVars ? AUTO_VARS : []).map(function (v) { return el("option", { value: v[0], text: v[1] }); })));
    var bar = el("div", { class: "ec-bar" }, [
      el("button", { type: "button", title: "Bold", html: "<b>B</b>", onclick: function () { cmd("bold"); } }),
      el("button", { type: "button", title: "Italic", html: "<i>I</i>", onclick: function () { cmd("italic"); } }),
      el("button", { type: "button", title: "Heading", text: "H", onclick: function () { cmd("formatBlock", "h2"); } }),
      el("button", { type: "button", title: "Sub-heading", text: "h", onclick: function () { cmd("formatBlock", "h3"); } }),
      el("button", { type: "button", title: "Paragraph", text: "¶", onclick: function () { cmd("formatBlock", "p"); } }),
      el("button", { type: "button", title: "Bullet list", text: "•", onclick: function () { cmd("insertUnorderedList"); } }),
      el("button", { type: "button", title: "Numbered list", text: "1.", onclick: function () { cmd("insertOrderedList"); } }),
      el("button", { type: "button", title: "Link", text: "Link", onclick: function () { var u = prompt("Link address (https://…)"); if (u && /^(https?:|mailto:)/i.test(u)) cmd("createLink", u); } }),
      el("button", { type: "button", title: "Gold button", text: "Button", onclick: function () { var t = prompt("Button text", "Visit the website"); if (!t) return; var u = prompt("Button link (https://…)", "{{site_url}}"); if (u) insert("<p>{{button:" + t.replace(/[|}]/g, "") + "|" + u + "}}</p>"); } }),
      vsel,
      el("button", { type: "button", class: "ec-html", text: "HTML", title: "Edit the HTML", onclick: function () {
        html = !html;
        if (html) { src.value = area.innerHTML; src.style.display = ""; area.style.display = "none"; } else { area.innerHTML = src.value; src.style.display = "none"; area.style.display = ""; }
        this.classList.toggle("on", html);
      } })
    ]);
    var box = el("div", { class: "ec-editor" }, [bar, area, src]);
    box.getValue = val;
    box.setValue = function (h) { area.innerHTML = h || ""; src.value = h || ""; changed(); };
    return box;
  }

  function previewFrame() {
    var f = el("iframe", { class: "ec-preview", title: "Email preview", sandbox: "allow-same-origin" });
    var t = null, subj = el("div", { class: "ec-psubj" });
    var wrap = el("div", { class: "ec-pwrap" }, [el("div", { class: "ec-plabel", text: "Preview (sample data)" }), subj, f]);
    wrap.update = function (subject, body, bulk) {
      clearTimeout(t);
      t = setTimeout(function () {
        req("preview", { subject: subject, body: body, bulk: !!bulk }).then(function (j) { subj.textContent = "Subject: " + j.subject; f.srcdoc = j.html; }).catch(function (e) { subj.textContent = e.message; });
      }, 350);
    };
    return wrap;
  }

  // ------------------------------------------------------------ page
  var state = null;
  function load(root, tab) {
    root.innerHTML = ""; root.appendChild(el("p", { class: "ec-muted", text: "Loading Email Center…" }));
    req("overview").then(function (j) {
      state = j.data; draw(root, tab || "compose");
      if (state.settings && state.settings.enabled && !load.ran) { load.ran = true; req("run_scheduled", {}).catch(function () {}); } // reminders/results without cron
    }).catch(function (e) {
      root.innerHTML = "";
      root.appendChild(el("div", { class: "ec-card ec-error" }, [el("strong", { text: "Couldn't open the Email Center. " }), e.message,
        el("p", { class: "ec-muted", text: "Check that api/email_center.php and api/wcnl_mail_lib.php were uploaded and that you're signed in as an admin." })]));
    });
  }

  function draw(root, tab) {
    root.innerHTML = "";
    var b = state.brand || {}, set = state.settings || {};
    var logo = window.WCNL && WCNL.mediaUrl ? WCNL.mediaUrl(b.logo_url || "") : "";
    var st = state.stats || {};
    root.appendChild(el("div", { class: "ec-hero" }, [
      logo ? el("img", { src: logo, alt: "" }) : el("div", { class: "ec-mono", text: (b.short_name || "WC").slice(0, 3) }),
      el("div", null, [el("div", { class: "ec-org", text: b.site_name || "Western Conference" }), el("h1", { text: "Email Center" }),
        el("p", { text: "Send branded emails to one person or many, manage templates and automatic emails." })]),
      el("div", { class: "ec-kpis" }, [kpi(st.sent || 0, "Sent (30 days)"), kpi(st.failed || 0, "Failed"), kpi(state.queued || 0, "Queued")])
    ]));
    if (!set.enabled) root.appendChild(el("div", { class: "ec-warn" }, [el("strong", { text: "Email sending is off. " }),
      "Nothing is sent until you add your mail details and turn sending on in ", el("a", { href: "#", text: "Settings", onclick: function (e) { e.preventDefault(); draw(root, "settings"); } }), "."]));
    var tabs = [["compose", "Compose"], ["templates", "Templates"], ["automations", "Automations"], ["log", "Sent log"], ["settings", "Settings"]];
    root.appendChild(el("div", { class: "ec-tabs", role: "tablist" }, tabs.map(function (t) {
      return el("button", { type: "button", role: "tab", class: "ec-tab" + (t[0] === tab ? " on" : ""), "aria-selected": t[0] === tab ? "true" : "false", text: t[1], onclick: function () { draw(root, t[0]); } });
    })));
    var body = el("div", { class: "ec-body" }); root.appendChild(body);
    ({ compose: compose, templates: templates, automations: automations, log: logTab, settings: settings })[tab](body, root);
  }
  function kpi(n, l) { return el("div", { class: "ec-kpi" }, [el("b", { text: String(n) }), el("span", { text: l })]); }

  // ------------------------------------------------------------ template groups (Update 64)
  var TGROUPS = [
    ["Accounts and sign-in", ["account_created", "login_code", "new_device", "password_reset", "password_changed"]],
    ["Matches", ["fixture_reminder", "result_published", "fixture_changed", "fixture_postponed", "weekly_fixtures"]],
    ["Players and registration", ["player_registered", "email_check", "player_approved", "player_rejected", "registration_closing"]],
    ["Teams joining the league", ["team_invite", "team_received", "team_approved", "team_rejected"]],
    ["Payments", ["payment_link", "payment_received", "payment_reminder", "payment_overdue"]],
    ["Discipline", ["suspension_notice", "suspension_served", "fine_issued"]],
    ["Transfers and loans", ["transfer_confirmed", "transfer_window_open", "transfer_window_closed", "loan_ending"]],
    ["League office alerts", ["missing_results", "admin_payment", "admin_new_application", "admin_fixtures_ready"]]
  ];
  function tGroup(slug) { for (var i = 0; i < TGROUPS.length; i++) if (TGROUPS[i][1].indexOf(slug) >= 0) return TGROUPS[i][0]; return "Other automatic emails"; }
  /** [[group label, [templates]]...]: your templates first, then automatic ones by site area. */
  function groupedTemplates(tpls) {
    var out = [["Ready to send and your templates", tpls.filter(function (t) { return t.category !== "automation"; })]], by = {};
    tpls.forEach(function (t) { if (t.category === "automation") { var g = tGroup(t.slug); (by[g] = by[g] || []).push(t); } });
    TGROUPS.map(function (g) { return g[0]; }).concat(["Other automatic emails"]).forEach(function (g) {
      if (!by[g]) return;
      var order = (TGROUPS.filter(function (x) { return x[0] === g; })[0] || [0, []])[1];
      by[g].sort(function (a, b) { return order.indexOf(a.slug) - order.indexOf(b.slug); });
      out.push(["Automatic: " + g, by[g]]);
    });
    return out.filter(function (g) { return g[1].length; });
  }

  // ------------------------------------------------------------ compose
  function compose(box, root) {
    var tpls = state.templates || [];
    var tsel = el("select", null, [el("option", { value: "", text: "Blank message" })].concat(groupedTemplates(tpls).map(function (g) {
      return el("optgroup", { label: g[0] }, g[1].map(function (t) { return el("option", { value: t.slug, text: t.name }); }));
    })));
    var subject = el("input", { type: "text", maxlength: "255", placeholder: "Subject" });
    var pv = previewFrame();
    var mode = "bulk";
    var ed = editor("", function (v) { pv.update(subject.value, v, mode === "bulk"); });
    subject.addEventListener("input", function () { pv.update(subject.value, ed.getValue(), mode === "bulk"); });
    tsel.addEventListener("change", function () { var t = tpls.filter(function (x) { return x.slug === tsel.value; })[0]; subject.value = t ? t.subject : ""; ed.setValue(t ? t.body : ""); });

    // recipients
    var one = el("input", { type: "email", placeholder: "name@example.com" });
    var groups = [];
    function chk(val, label, count) { var c = el("input", { type: "checkbox", value: val }); groups.push(c); return el("label", { class: "ec-chk" }, [c, el("span", { text: label + (count != null ? " (" + count + ")" : "") })]); }
    var roles = state.roles || {}, total = Object.keys(roles).reduce(function (s, k) { return s + (+roles[k] || 0); }, 0);
    var roleNames = { admin: "Admins", team_manager: "Team managers", coach: "Coaches", official: "Officials / referees" };
    var teamSel = el("select", { multiple: true, size: "6", class: "ec-multi" }, (state.teams || []).map(function (t) { return el("option", { value: "team:" + t.id, text: t.name }); }));
    var extra = el("textarea", { rows: "3", placeholder: "Extra email addresses, separated by commas or new lines" });
    var count = el("span", { class: "ec-muted" });
    var bulkBox = el("div", { class: "ec-grid2" }, [
      el("div", null, [el("div", { class: "ec-sub", text: "Groups" }), chk("all_users", "All active users", total), chk("team_staff", "All team managers & coaches")]
        .concat(Object.keys(roles).map(function (r) { return chk("role:" + r, roleNames[r] || r.replace(/_/g, " "), roles[r]); }))
        .concat(state.player_emails ? [chk("players", "All players with an email")] : [])),
      el("div", null, [el("div", { class: "ec-sub", text: "Team staff (hold Ctrl / ⌘ to pick several)" }), teamSel, el("div", { class: "ec-sub", text: "Other addresses" }), extra])
    ]);
    var oneBox = el("div", null, [field("Recipient email", one)]); oneBox.style.display = "none";
    function spec() {
      if (mode === "one") return { emails: one.value };
      var g = groups.filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
      Array.prototype.forEach.call(teamSel.selectedOptions, function (o) { g.push(o.value); });
      return { groups: g, emails: extra.value };
    }
    var modeBtns = el("div", { class: "ec-seg" }, [["bulk", "Many people"], ["one", "One person"]].map(function (m) {
      return el("button", { type: "button", class: m[0] === mode ? "on" : "", text: m[1], onclick: function () {
        mode = m[0]; Array.prototype.forEach.call(modeBtns.children, function (x) { x.classList.toggle("on", x === this); }, this);
        bulkBox.style.display = mode === "bulk" ? "" : "none"; oneBox.style.display = mode === "one" ? "" : "none"; count.textContent = ""; sendBtn.textContent = "Send"; armed = false;
        pv.update(subject.value, ed.getValue(), mode === "bulk");
      } });
    }));
    var check = el("button", { type: "button", class: "ec-btn", text: "Check recipients", onclick: function () {
      req("recipients", spec()).then(function (j) { count.textContent = j.count + " recipient" + (j.count === 1 ? "" : "s") + (j.count ? ": " + j.sample.slice(0, 6).map(function (r) { return r.name || r.email; }).join(", ") + (j.count > 6 ? "…" : "") : ""); }).catch(function (e) { count.textContent = e.message; });
    } });
    var st = status(), bar = el("div", { class: "ec-progress" }, [el("i")]); bar.style.display = "none";
    var armed = false;
    var sendBtn = el("button", { type: "button", class: "ec-btn ec-gold", text: "Send", onclick: function () {
      var s = spec(); s.subject = subject.value; s.body = ed.getValue(); s.template = tsel.value || null;
      if (!s.subject.trim() || !s.body.replace(/<[^>]+>/g, "").trim()) return say(st, "Add a subject and a message.", "err");
      if (mode === "bulk" && !armed) {
        return req("recipients", s).then(function (j) {
          if (!j.count) return say(st, "No valid recipients selected.", "err");
          armed = true; sendBtn.textContent = "Confirm: send to " + j.count + " people"; say(st, "Click again to send.", "");
        }).catch(function (e) { say(st, e.message, "err"); });
      }
      sendBtn.disabled = true; say(st, "Sending…");
      req("send", s).then(function (j) {
        if (!j.batch_id) { say(st, j.message, "ok"); return; }
        bar.style.display = ""; var total = j.queued, sent = 0, failed = 0;
        (function step() {
          req("process", { batch_id: j.batch_id }).then(function (p) {
            sent += p.data.sent; failed += p.data.failed;
            bar.firstChild.style.width = Math.round(100 * (total - p.data.remaining) / total) + "%";
            say(st, "Sent " + sent + " of " + total + (failed ? " · " + failed + " failed" : ""), failed ? "err" : "ok");
            if (p.data.remaining > 0 && (p.data.sent + p.data.failed) > 0) setTimeout(step, 300);
            else { sendBtn.disabled = false; armed = false; sendBtn.textContent = "Send"; say(st, "Done. Sent " + sent + " of " + total + (failed ? ", " + failed + " failed (see Sent log)." : "."), failed ? "err" : "ok"); }
          }).catch(function (e) { sendBtn.disabled = false; say(st, e.message + " Remaining emails stay queued.", "err"); });
        })();
      }).catch(function (e) { say(st, e.message, "err"); }).then(function () { if (mode === "one") { sendBtn.disabled = false; } });
    } });
    var ecSend; box.appendChild(ecSend = el("div", { class: "ec-split" }, [
      el("section", { class: "ec-card" }, [
        el("h2", { text: "New email" }),
        field("Start from a template", tsel),
        el("div", { class: "ec-sub", text: "Send to" }), modeBtns, bulkBox, oneBox,
        el("div", { class: "ec-row" }, [check, count]),
        field("Subject", subject),
        el("div", { class: "ec-sub", text: "Message" }), ed,
        el("p", { class: "ec-muted", text: "Fields like {{first_name}} are filled in for each person. Bulk emails include an unsubscribe link automatically." }),
        el("div", { class: "ec-row" }, [sendBtn, st]), bar
      ]),
      el("section", { class: "ec-card" }, [pv])
    ]));
    if (window.WCNL && WCNL.splitPanes) WCNL.splitPanes(ecSend, { key: "email-send", def: 0.45, min: 280, max: 900, stack: 1000 });
    pv.update("", "", true);
  }

  // ------------------------------------------------------------ templates
  function templates(box, root) {
    var list = el("div", { class: "ec-tlist" }), form = el("section", { class: "ec-card" });
    function open(t) {
      form.innerHTML = "";
      t = t || { id: 0, name: "", subject: "", body: "<h2>Heading</h2><p>Hi {{first_name}},</p><p>Your message…</p>", category: "custom" };
      var name = el("input", { type: "text", maxlength: "120", value: t.name }), subject = el("input", { type: "text", maxlength: "255", value: t.subject });
      var pv = previewFrame(), ed = editor(t.body, function (v) { pv.update(subject.value, v); }, true);
      subject.addEventListener("input", function () { pv.update(subject.value, ed.getValue()); });
      var st = status();
      form.appendChild(el("h2", { text: t.id ? "Edit template" : "New template" }));
      if (t.category === "automation") form.appendChild(el("p", { class: "ec-muted", text: "This template is used by an automatic email. Keep {{code_box}} in code emails so the code is shown." }));
      var ecTpl = el("div", { class: "ec-split" }, [el("div", null, [field("Template name", name), field("Subject", subject), el("div", { class: "ec-sub", text: "Message" }), ed]), pv]); form.appendChild(ecTpl);
      if (window.WCNL && WCNL.splitPanes) WCNL.splitPanes(ecTpl, { key: "email-tpl", def: 0.45, min: 280, max: 900, stack: 1000 });
      form.appendChild(el("div", { class: "ec-row" }, [
        el("button", { type: "button", class: "ec-btn ec-gold", text: "Save template", onclick: function () {
          say(st, "Saving…");
          req("save_template", { id: t.id, name: name.value, subject: subject.value, body: ed.getValue() }).then(function (j) {
            say(st, "Saved.", "ok"); return req("overview").then(function (o) { state = o.data; t.id = j.id; t.name = name.value; drawList(); });
          }).catch(function (e) { say(st, e.message, "err"); });
        } }),
        +t.is_system ? el("button", { type: "button", class: "ec-btn", text: "Restore original", onclick: function () {
          req("reset_template", { slug: t.slug }).then(function () { return req("overview"); }).then(function (o) { state = o.data; var n = state.templates.filter(function (x) { return x.slug === t.slug; })[0]; drawList(); open(n); }).catch(function (e) { say(st, e.message, "err"); });
        } }) : null,
        t.id && !+t.is_system ? el("button", { type: "button", class: "ec-btn ec-danger", text: "Delete", onclick: function () {
          if (!confirm("Delete the template “" + t.name + "”?")) return;
          req("delete_template", { id: t.id }).then(function () { return req("overview"); }).then(function (o) { state = o.data; drawList(); form.innerHTML = ""; });
        } }) : null,
        st
      ]));
      pv.update(t.subject, t.body);
    }
    function drawList() {
      list.innerHTML = "";
      list.appendChild(el("button", { type: "button", class: "ec-btn ec-gold", text: "+ New template", onclick: function () { open(null); } }));
      groupedTemplates(state.templates || []).forEach(function (g) {
        var ts = g[1];
        list.appendChild(el("div", { class: "ec-sub", text: g[0] + " (" + ts.length + ")" }));
        ts.forEach(function (t) { list.appendChild(el("button", { type: "button", class: "ec-titem", onclick: function () { open(t); } }, [el("strong", { text: t.name }), el("span", { text: t.subject })])); });
      });
    }
    drawList();
    box.appendChild(el("div", { class: "ec-tpl" }, [el("section", { class: "ec-card" }, [list]), form]));
    open((state.templates || []).filter(function (t) { return t.category !== "automation"; })[0]);
  }

  // ------------------------------------------------------------ automations
  var AUTOS = [
    ["account_created", "New account: welcome + verification code", "When an admin creates a user or a team manager account, they get a welcome email with a 6-digit code. They enter it the first time they sign in, which confirms their email address."],
    ["email_verify", "Sign-in verification code", "The code email used when someone must confirm their email or a new device before signing in."],
    ["new_device", "New device sign-in", "When someone signs in from a browser or device we haven't seen before."],
    ["password_reset", "Forgot password code", "Adds “Forgot password?” to the admin sign-in page. A 6-digit code is emailed to reset the password."],
    ["password_changed", "Password changed notice", "Security notice after a password is changed or reset."],
    ["fixture_reminder", "Fixture reminders to team staff", "Reminds team managers and coaches before their team's matches."],
    ["result_published", "Result emails to team staff", "Sends the final score to both teams' managers and coaches once a result is entered."],
    ["player_registered", "Player registration received", "Sent to a player straight after they register on the website, with their reference number."],
    ["player_approved", "Player accepted", "Sent when the league office approves a player in Player Registration."],
    ["player_rejected", "Player not accepted", "Sent when the league office rejects a registration (includes the reason you type)."],
    ["email_check", "Confirm email address", "Sent to new players and team applicants with a one-time link to confirm their email. Needed before approval."],
    ["payment_link", "Secure payment link", "Sent after approval (straight away or after 1-3 business days, set in Payments) with a private payment link that works once and stops after the time you choose."],
    ["payment_received", "Payment received", "Receipt sent when an online or recorded payment clears a charge that had a payment link."],
    ["team_invite", "Team invitation", "Sent when you invite a team from Team Applications. The link opens a private application form."],
    ["team_received", "Team application received", "Sent when a team applies to join the league."],
    ["team_approved", "Team accepted", "Sent when a team is accepted (after payment if there is a team fee)."],
    ["team_rejected", "Team not accepted", "Sent when a team application is rejected (includes the reason you type)."],
    ["fixture_changed", "Fixture changed", "Emails both teams' managers and coaches when a match's date, kick-off time or venue changes, listing what changed."],
    ["fixture_postponed", "Match postponed or cancelled", "Emails both teams' staff when a match is marked postponed or cancelled."],
    ["weekly_fixtures", "Weekly fixtures for team staff", "Once a week, each team's managers and coaches get their matches for the next 7 days."],
    ["missing_results", "Missing results alert", "Once a day, admins get a list of matches that finished more than 3 hours ago without a score."],
    ["suspension_notice", "Suspension notice", "Emails the team's staff when a player gets a match ban (from cards or Disciplinary)."],
    ["suspension_served", "Suspension served", "Tells the team's staff when a banned player has served the ban and can play again."],
    ["fine_issued", "Fine issued", "Emails the team's staff when a fine is added to Payments, with the amount and due date."],
    ["payment_reminder", "Payment due soon", "Reminds whoever owes a charge a few days before it is due (team staff, or the player or club that applied)."],
    ["payment_overdue", "Payment overdue", "Sent once a week (up to 3 times) when a charge is past its due date and not fully paid."],
    ["admin_payment", "Payment received alert", "Tells admins each time an online payment (M-Pesa, MTN, Airtel or card) comes in."],
    ["admin_new_application", "New application alert", "Tells admins when a player registers or a team applies, with a link to review it."],
    ["admin_fixtures_ready", "Fixtures waiting for approval", "Tells admins when the Fixture Generator has made fixtures (now or on their release date) that need approving before they go on the website."],
    ["registration_closing", "Player registration closing soon", "Reminds every team's managers and coaches before the player registration deadline (set in Player Registration)."],
    ["transfer_confirmed", "Transfer confirmed", "Emails both clubs' staff when the league office confirms a transfer or loan in Transfers Desk."],
    ["transfer_window_open", "Transfer window open", "Tells every team's staff when the transfer window opens."],
    ["transfer_window_closed", "Transfer window closed", "Tells every team's staff when the transfer window closes."],
    ["loan_ending", "Loan ending soon", "Reminds both clubs before a player's loan ends."]
  ];
  var AUTO_TPL = { email_verify: "login_code" };
  function automations(box) {
    var set = state.settings, auto = JSON.parse(JSON.stringify(set.automations || {}));
    var tpls = state.templates || [], st = status();
    var card = el("section", { class: "ec-card" }, [el("h2", { text: "Automatic emails" }), el("p", { class: "ec-muted", text: "These go out by themselves when something happens. Turn each one on or off and pick its template." })]);
    var lastGroup = "";
    AUTOS.slice().sort(function (x, y) {
      var gi = function (a) { var g = tGroup(AUTO_TPL[a[0]] || a[0]); for (var i = 0; i < TGROUPS.length; i++) if (TGROUPS[i][0] === g) return i; return 99; };
      return gi(x) - gi(y) || AUTOS.indexOf(x) - AUTOS.indexOf(y);
    }).forEach(function (a) {
      var grp = tGroup(AUTO_TPL[a[0]] || a[0]);
      if (grp !== lastGroup) { lastGroup = grp; card.appendChild(el("h3", { class: "ec-agroup", text: grp })); }
      var cfg = auto[a[0]] || (auto[a[0]] = { enabled: false, template: a[0] });
      var on = el("input", { type: "checkbox", checked: cfg.enabled, onchange: function () { cfg.enabled = on.checked; } });
      var ts = el("select", { onchange: function () { cfg.template = ts.value; } }, tpls.map(function (t) { return el("option", { value: t.slug, text: t.name }); })); ts.value = cfg.template;
      var extra = null;
      if (a[0] === "new_device") {
        var m = el("select", { onchange: function () { cfg.mode = m.value; } }, [el("option", { value: "alert", text: "Allow sign-in and email an alert" }), el("option", { value: "code", text: "Require an emailed code before signing in" })]); m.value = cfg.mode || "alert";
        extra = field("What happens", m);
      }
      if (a[0] === "fixture_reminder") {
        var hb = el("input", { type: "number", min: "1", max: "168", value: String(cfg.hours_before || 24), oninput: function () { cfg.hours_before = +hb.value; } });
        extra = field("Hours before kick-off", hb);
      }
      if (cfg.days_before != null) {
        var db = el("input", { type: "number", min: "1", max: "60", value: String(cfg.days_before), oninput: function () { cfg.days_before = +db.value; } });
        extra = field("Days before", db);
      }
      if (a[0] === "weekly_fixtures") {
        var wd = el("select", { onchange: function () { cfg.weekday = +wd.value; } }, ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(function (d, i) { return el("option", { value: String(i + 1), text: d }); }));
        wd.value = String(cfg.weekday || 1); extra = field("Send on", wd);
      }
      card.appendChild(el("div", { class: "ec-auto" }, [
        el("label", { class: "ec-switch" }, [on, el("span", null, [el("strong", { text: a[1] }), el("small", { text: a[2] })])]),
        el("div", { class: "ec-auto-opts" }, [field("Template", ts), extra])
      ]));
    });
    card.appendChild(el("div", { class: "ec-cron" }, [el("strong", { text: "Scheduled emails (reminders, results, changes, alerts)" }),
      el("p", { class: "ec-muted", text: "They are checked whenever an admin opens this page. For reliable timing, add a cron job in your hosting panel that opens this link every 15 minutes:" }),
      el("code", { text: set.cron_url || "" }),
      el("button", { type: "button", class: "ec-btn", text: "Run now", onclick: function () { req("run_scheduled", {}).then(function (j) { say(st, "Sent " + j.data.reminders + " reminder(s), " + j.data.results + " result email(s) and " + (j.data.events || 0) + " other automatic email(s).", "ok"); }).catch(function (e) { say(st, e.message, "err"); }); } })]));
    card.appendChild(el("div", { class: "ec-row" }, [el("button", { type: "button", class: "ec-btn ec-gold", text: "Save automations", onclick: function () {
      var s = JSON.parse(JSON.stringify(set)); s.automations = auto; delete s.smtp_pass_set; delete s.cron_url;
      say(st, "Saving…"); req("save_settings", s).then(function (j) { state.settings = j.data; say(st, "Saved.", "ok"); }).catch(function (e) { say(st, e.message, "err"); });
    } }), st]));
    box.appendChild(card);
  }

  // ------------------------------------------------------------ log
  function logTab(box) {
    var q = el("input", { type: "search", placeholder: "Search email or subject" });
    var fs = el("select", null, [["", "All"], ["sent", "Sent"], ["failed", "Failed"], ["queued", "Queued"], ["skipped", "Skipped"], ["cancelled", "Cancelled"]].map(function (o) { return el("option", { value: o[0], text: o[1] }); }));
    var out = el("div", { class: "ec-scroll" }), pager = el("div", { class: "ec-row" }), page = 1;
    function run() {
      out.innerHTML = "<p class='ec-muted'>Loading…</p>";
      req("log", null, "&page=" + page + "&status=" + encodeURIComponent(fs.value) + "&q=" + encodeURIComponent(q.value)).then(function (j) {
        out.innerHTML = "";
        if (!j.data.length) { out.appendChild(el("p", { class: "ec-muted", text: "No emails yet." })); pager.innerHTML = ""; return; }
        out.appendChild(el("table", { class: "ec-table" }, [el("thead", null, [el("tr", null, ["When", "To", "Subject", "Type", "Status"].map(function (h) { return el("th", { text: h }); }))]),
          el("tbody", null, j.data.map(function (r) {
            return el("tr", null, [el("td", { text: (r.sent_at || r.created_at || "").slice(0, 16) }), el("td", { text: (r.to_name ? r.to_name + " · " : "") + r.to_email }), el("td", { text: r.subject }),
              el("td", { text: { single: "One person", bulk: "Bulk", auto: "Automatic", test: "Test" }[r.kind] || r.kind }),
              el("td", null, [el("span", { class: "ec-pill ec-" + r.status, text: r.status, title: r.error || "" }), r.error ? el("small", { class: "ec-err-t", text: " " + r.error }) : null])]);
          }))]));
        var pages = Math.ceil(j.total / 50); pager.innerHTML = "";
        pager.appendChild(el("span", { class: "ec-muted", text: j.total + " emails · page " + page + " of " + pages }));
        if (page > 1) pager.appendChild(el("button", { type: "button", class: "ec-btn", text: "‹ Newer", onclick: function () { page--; run(); } }));
        if (page < pages) pager.appendChild(el("button", { type: "button", class: "ec-btn", text: "Older ›", onclick: function () { page++; run(); } }));
        if (state.queued) pager.appendChild(el("button", { type: "button", class: "ec-btn ec-danger", text: "Cancel queued emails", onclick: function () { req("cancel", {}).then(function () { state.queued = 0; run(); }); } }));
      }).catch(function (e) { out.innerHTML = ""; out.appendChild(el("p", { class: "ec-status ec-err", text: e.message })); });
    }
    q.addEventListener("change", function () { page = 1; run(); }); fs.addEventListener("change", function () { page = 1; run(); });
    box.appendChild(el("section", { class: "ec-card" }, [el("h2", { text: "Sent log" }), el("div", { class: "ec-row" }, [q, fs]), out, pager]));
    run();
  }

  // ------------------------------------------------------------ settings
  function settings(box, root) {
    var s = state.settings, st = status();
    function inp(k, type, ph) { return el("input", { type: type || "text", value: s[k] != null ? String(s[k]) : "", placeholder: ph || "" }); }
    var enabled = el("input", { type: "checkbox", checked: s.enabled });
    var transport = el("select", null, [el("option", { value: "smtp", text: "SMTP server (recommended: Gmail, Zoho, cPanel mail…)" }), el("option", { value: "mail", text: "Hosting server's built-in mail (PHP mail)" })]); transport.value = s.transport;
    var fromName = inp("from_name", "text", "Western Conference"), fromEmail = inp("from_email", "email", "no-reply@westcnl.com"), reply = inp("reply_to", "email", "info@westcnl.com");
    var host = inp("smtp_host", "text", "mail.westcnl.com"), port = inp("smtp_port", "number"), secure = el("select", null, [["tls", "STARTTLS (port 587)"], ["ssl", "SSL (port 465)"], ["none", "None"]].map(function (o) { return el("option", { value: o[0], text: o[1] }); })); secure.value = s.smtp_secure;
    var user = inp("smtp_user", "text", "no-reply@westcnl.com"), pass = el("input", { type: "password", autocomplete: "new-password", placeholder: s.smtp_pass_set ? "•••••••• saved (type to replace)" : "Password or app password" });
    var clearPass = el("input", { type: "checkbox" });
    var site = inp("site_url", "url"), adminU = inp("admin_url", "url"), batch = inp("batch_size", "number"), footer = el("textarea", { rows: "2", maxlength: "500", placeholder: "e.g. Western Conference · P.O. Box 123, Kisumu · info@westcnl.com" }); footer.value = s.footer_text || "";
    var smtpBox = el("div", { class: "ec-grid2" }, [field("SMTP host", host), field("Port", port), field("Security", secure), field("Username", user),
      el("div", null, [field("Password", pass, "Stored in your database, never shown again."), s.smtp_pass_set ? el("label", { class: "ec-chk" }, [clearPass, el("span", { text: "Remove the saved password" })]) : null])]);
    function sync() { smtpBox.style.display = transport.value === "smtp" ? "" : "none"; }
    transport.addEventListener("change", sync); sync();
    var testTo = el("input", { type: "email", placeholder: "you@example.com" }), tst = status();
    box.appendChild(el("section", { class: "ec-card" }, [
      el("h2", { text: "Sending" }),
      el("label", { class: "ec-switch" }, [enabled, el("span", null, [el("strong", { text: "Turn on email sending" }), el("small", { text: "When off, nothing is sent (including automatic emails and sign-in codes)." })])]),
      field("How to send", transport), smtpBox,
      el("div", { class: "ec-grid2" }, [field("From name", fromName), field("From email", fromEmail, "Use an address on your own domain so emails don't land in spam."), field("Reply-to (optional)", reply), field("Emails per batch", batch, "Bulk emails are sent in small batches. 20 is safe for most hosts.")]),
      el("h2", { text: "Links & footer" }),
      el("div", { class: "ec-grid2" }, [field("Public website", site), field("Admin portal", adminU)]),
      field("Footer text", footer, "Shown at the bottom of every email, under the navy band. Add your address and contact details."),
      el("div", { class: "ec-row" }, [el("button", { type: "button", class: "ec-btn ec-gold", text: "Save settings", onclick: function () {
        var body = { enabled: enabled.checked, transport: transport.value, from_name: fromName.value, from_email: fromEmail.value, reply_to: reply.value, smtp_host: host.value, smtp_port: +port.value,
          smtp_secure: secure.value, smtp_user: user.value, smtp_pass: pass.value, smtp_pass_clear: clearPass.checked, site_url: site.value, admin_url: adminU.value, batch_size: +batch.value,
          footer_text: footer.value, automations: s.automations };
        say(st, "Saving…"); req("save_settings", body).then(function (j) { state.settings = j.data; pass.value = ""; say(st, "Saved.", "ok"); setTimeout(function () { draw(root, "settings"); }, 600); }).catch(function (e) { say(st, e.message, "err"); });
      } }), st]),
      el("h2", { text: "Send a test" }),
      el("div", { class: "ec-row" }, [testTo, el("button", { type: "button", class: "ec-btn", text: "Send test email", onclick: function () {
        say(tst, "Sending…"); req("test", { to: testTo.value }).then(function (j) { say(tst, j.message, "ok"); }).catch(function (e) { say(tst, e.message, "err"); });
      } }), tst]),
      el("p", { class: "ec-muted", text: "Save first, then send a test. The test works even while sending is turned off." })
    ]));
  }

  // ------------------------------------------------------------ styles
  var css = [
    ".ec-page{display:grid;gap:16px;color:#111827;font-family:Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif}.ec-page button,.ec-page input,.ec-page select,.ec-page textarea,.ec-modal,.ec-modal button,.ec-modal input{font-family:inherit}.ec-modal{font-family:Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif}",
    ".ec-hero{display:flex;align-items:center;gap:16px;background:" + NAVY + ";border:2px solid " + GOLD + ";border-bottom-width:4px;border-radius:12px;padding:18px 22px;color:#fff}",
    ".ec-hero img,.ec-mono{height:64px;width:64px;object-fit:contain;background:#fff;border:2px solid " + GOLD + ";border-radius:10px;padding:4px}",
    ".ec-mono{display:flex;align-items:center;justify-content:center;font-weight:800;color:" + NAVY + ";font-size:20px}",
    ".ec-org{color:" + GOLD + ";font-size:12px;font-weight:700;letter-spacing:.18em;text-transform:uppercase}.ec-hero h1{margin:2px 0;font-size:26px;font-weight:700;color:#fff}.ec-hero p{margin:0;color:#d6dbe6;font-size:14px}",
    ".ec-kpis{margin-left:auto;display:flex;gap:10px;flex-wrap:wrap}.ec-kpi{border:1px solid " + GOLD + ";border-radius:10px;padding:8px 14px;text-align:center;min-width:86px}.ec-kpi b{display:block;font-size:20px;color:" + GOLD + "}.ec-kpi span{font-size:11px;color:#d6dbe6}",
    ".ec-warn{background:#fdf6e0;border:1px solid " + GOLD + ";border-left:5px solid " + GOLD + ";border-radius:8px;padding:10px 14px;font-size:14px}.ec-warn a{color:" + NAVY + ";font-weight:700}",
    ".ec-tabs{display:flex;gap:4px;border-bottom:2px solid " + GOLD + ";flex-wrap:wrap}.ec-tab{background:none;border:0;padding:10px 16px;font-weight:600;color:" + NAVY + ";cursor:pointer;border-radius:8px 8px 0 0}",
    ".ec-tab.on{background:" + NAVY + ";color:" + GOLD + "}.ec-body{display:grid;gap:16px}",
    ".ec-card{background:#fff;border:2px solid " + GOLD + ";border-radius:12px;padding:18px;display:grid;gap:12px;align-content:start;min-width:0}",
    ".ec-card h2{font-size:17px;font-weight:700;margin:0;color:" + NAVY + ";padding-bottom:6px;border-bottom:1px solid #eadfb8}",
    ".ec-split{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:16px}.ec-tpl{display:grid;grid-template-columns:260px minmax(0,1fr);gap:16px}",
    "@media(max-width:1000px){.ec-split,.ec-tpl{grid-template-columns:1fr}.ec-kpis{margin-left:0}.ec-hero{flex-wrap:wrap}}",
    ".ec-grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}",
    ".ec-field{display:grid;gap:4px}.ec-field label{font-size:13px;font-weight:600;color:" + NAVY + "}.ec-field small{color:#6b7280;font-size:12px}",
    ".ec-page .ww select{width:auto;padding:0 6px;font-size:13px;line-height:normal;background:hsl(var(--background,0 0% 100%));color:inherit}.ec-page .ww-foot select{font-size:12px;padding:0 4px}.ec-page .ww-b.ec-wgold{width:auto;padding:0 10px;border:1px solid #c9a227;color:#8a6d10;font-weight:600;font-size:13px}html.dark .ec-page .ww-b.ec-wgold{color:#e8c95a}html.dark .ec-tab:not(.on){color:#cbd5e1}html.dark .ec-tab:not(.on):hover{color:#e8c95a}" +
    ".ec-page input[type=text],.ec-page input[type=email],.ec-page input[type=url],.ec-page input[type=number],.ec-page input[type=password],.ec-page input[type=search],.ec-page select,.ec-page textarea{width:100%;padding:8px 10px;border:1px solid #d8cfa8;border-radius:8px;background:#fff;color:#111827;font:inherit;font-size:14px}",
    ".ec-page input:focus,.ec-page select:focus,.ec-page textarea:focus,.ec-rte:focus{outline:2px solid " + GOLD + ";outline-offset:1px}",
    ".ec-sub{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:" + NAVY + ";margin-top:4px}",
    ".ec-chk{display:flex;gap:8px;align-items:center;font-size:14px;padding:3px 0}.ec-multi{min-height:120px}",
    ".ec-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.ec-row input{max-width:320px}",
    ".ec-btn{padding:8px 16px;border-radius:8px;border:1px solid " + NAVY + ";background:#fff;color:" + NAVY + ";font-weight:600;cursor:pointer;font-size:14px}.ec-btn:hover{background:#f3f5fa}",
    ".ec-gold{background:" + NAVY + ";color:" + GOLD + ";border:2px solid " + GOLD + "}.ec-gold:hover{background:#13306a}.ec-btn:disabled{opacity:.6;cursor:default}",
    ".ec-danger{border-color:#b91c1c;color:#b91c1c}",
    ".ec-seg{display:inline-flex;border:1px solid " + NAVY + ";border-radius:8px;overflow:hidden;width:max-content}.ec-seg button{border:0;background:#fff;padding:7px 14px;font-weight:600;color:" + NAVY + ";cursor:pointer}.ec-seg .on{background:" + NAVY + ";color:" + GOLD + "}",
    ".ec-editor{border:1px solid #d8cfa8;border-radius:8px;overflow:hidden}.ec-bar{display:flex;flex-wrap:wrap;gap:4px;padding:6px;background:" + NAVY + ";border-bottom:2px solid " + GOLD + "}",
    ".ec-bar button,.ec-bar select{background:transparent;color:#fff;border:1px solid rgba(201,162,39,.5);border-radius:6px;padding:4px 9px;font-size:13px;cursor:pointer;width:auto!important}",
    ".ec-bar select{background:" + NAVY + "!important;color:" + GOLD + "!important}.ec-bar .ec-html.on{background:" + GOLD + ";color:" + NAVY + "}",
    ".ec-rte{min-height:220px;padding:12px;font-size:15px;line-height:1.6;background:#fff}.ec-rte h2{font-size:20px;color:" + NAVY + ";margin:0 0 8px}.ec-rte h3{font-size:16px;color:" + NAVY + "}",
    ".ec-src{border:0!important;border-radius:0!important;font-family:Consolas,monospace!important;font-size:13px!important}",
    ".ec-pwrap{display:grid;gap:6px}.ec-plabel{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:" + NAVY + "}.ec-psubj{font-size:13px;color:#374151}",
    ".ec-preview{width:100%;height:620px;border:1px solid #d8cfa8;border-radius:8px;background:#eef1f6}",
    ".ec-tlist{display:grid;gap:6px}.ec-agroup{margin:18px 0 4px;padding-bottom:4px;border-bottom:2px solid " + GOLD + ";color:" + NAVY + ";font-size:15px;font-weight:700}html.dark .ec-agroup{color:#e8c95a}.ec-titem{display:grid;text-align:left;gap:2px;border:1px solid #eadfb8;border-left:4px solid " + GOLD + ";background:#fff;border-radius:8px;padding:8px 10px;cursor:pointer}",
    ".ec-titem:hover{background:#fbf7e9}.ec-titem span{font-size:12px;color:#6b7280;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".ec-auto{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:12px;padding:12px;border:1px solid #eadfb8;border-radius:10px}@media(max-width:800px){.ec-auto{grid-template-columns:1fr}}",
    ".ec-auto-opts{display:grid;gap:8px}.ec-switch{display:flex;gap:10px;align-items:flex-start}.ec-switch input{margin-top:4px;width:18px;height:18px;accent-color:" + NAVY + "}",
    ".ec-switch span{display:grid;gap:2px}.ec-switch small{color:#6b7280;font-size:13px}",
    ".ec-cron{display:grid;gap:6px;padding:12px;background:#fbf7e9;border:1px dashed " + GOLD + ";border-radius:10px}.ec-cron code{word-break:break-all;font-size:12px;background:#fff;padding:6px 8px;border-radius:6px;border:1px solid #eadfb8}.ec-cron .ec-btn{width:max-content}",
    ".ec-scroll{overflow:auto}.ec-table{width:100%;border-collapse:collapse;font-size:13px}.ec-table th{background:" + NAVY + ";color:" + GOLD + ";text-align:left;padding:8px;border:1px solid " + GOLD + "}",
    ".ec-table td{padding:7px 8px;border:1px solid #eadfb8;vertical-align:top}.ec-table tbody tr:nth-child(even) td{background:#fbf7e9}",
    ".ec-pill{display:inline-block;padding:1px 8px;border-radius:999px;font-size:12px;font-weight:700;text-transform:capitalize;background:#e5e7eb}.ec-pill.ec-sent{background:#dcfce7;color:#166534}.ec-pill.ec-failed{background:#fee2e2;color:#991b1b}.ec-pill.ec-queued,.ec-pill.ec-sending{background:#fef3c7;color:#92400e}",
    ".ec-err-t{color:#991b1b;font-size:12px}.ec-progress{height:8px;background:#eadfb8;border-radius:99px;overflow:hidden}.ec-progress i{display:block;height:100%;width:0;background:" + GOLD + ";transition:width .3s}",
    ".ec-status{font-size:14px}.ec-status.ec-ok{color:#166534}.ec-status.ec-err{color:#b91c1c}.ec-muted{color:#6b7280;font-size:13px;margin:0}.ec-error{border-color:#b91c1c}",
    // sign-in modal
    ".ec-modal-bg{position:fixed;inset:0;background:rgba(10,31,68,.55);display:flex;align-items:center;justify-content:center;z-index:2147483000;padding:16px}",
    ".ec-modal{background:#fff;border:2px solid " + GOLD + ";border-top:6px solid " + NAVY + ";border-radius:12px;max-width:400px;width:100%;padding:22px;display:grid;gap:12px;font-family:inherit;color:#111827;box-shadow:0 20px 50px rgba(0,0,0,.3)}",
    ".ec-modal h3{margin:0;color:" + NAVY + ";font-size:19px}.ec-modal p{margin:0;font-size:14px;color:#374151}",
    ".ec-modal input{width:100%;padding:10px 12px;border:1px solid #d8cfa8;border-radius:8px;font-size:15px}.ec-code{font-size:24px!important;letter-spacing:.4em;text-align:center;font-family:Consolas,monospace}",
    ".ec-modal .ec-row{justify-content:flex-end}.ec-link{background:none;border:0;color:" + NAVY + ";text-decoration:none;cursor:pointer;font-size:13px;padding:0}",
    ".ec-forgot{display:block;margin-top:8px;text-align:right;font-size:13px}"
  ].join("");
  var styled = false;
  function addCss() { if (styled) return; var s = document.createElement("style"); s.setAttribute("data-wcnl", "email-center"); s.textContent = css; document.head.appendChild(s); styled = true; }

  var Comp = null;
  window.__wcnlAdminEmailPage = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlEmailCenterPage() {
      var ref = React.useRef(null);
      React.useEffect(function () { addCss(); load(ref.current); }, []);
      return J.jsx("div", { ref: ref, className: "ec-page" });
    };
    return Comp;
  };

  // ------------------------------------------------------------ sign-in helpers (all admin pages)
  function deviceId() {
    try { var d = localStorage.getItem("wcnl:device"); if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2)).replace(/[^A-Za-z0-9-]/g, ""); localStorage.setItem("wcnl:device", d); } return d; } catch (e) { return ""; }
  }
  function modal(build) {
    addCss();
    var bg = el("div", { class: "ec-modal-bg" }), m = el("div", { class: "ec-modal", role: "dialog", "aria-modal": "true" });
    bg.appendChild(m); document.body.appendChild(bg);
    var close = function () { bg.remove(); };
    build(m, close);
    var f = m.querySelector("input"); if (f) setTimeout(function () { f.focus(); }, 30);
    return close;
  }
  function askCode(info) {
    return new Promise(function (resolve) {
      modal(function (m, close) {
        var code = el("input", { class: "ec-code", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "6", placeholder: "000000" });
        var msg = el("p", { text: info.message || "Enter the 6-digit code we emailed you." });
        var err = el("p", { class: "ec-status ec-err" });
        if (info.error) err.textContent = info.error;
        function done(v) { close(); resolve(v); }
        code.addEventListener("keydown", function (e) { if (e.key === "Enter") ok.click(); });
        var ok = el("button", { type: "button", class: "ec-btn ec-gold", text: "Verify", onclick: function () { var v = code.value.replace(/\D/g, ""); if (v.length !== 6) { err.textContent = "Enter all 6 digits."; return; } done({ code: v }); } });
        m.appendChild(el("h3", { text: info.purpose === "verify" ? "Confirm your email" : "Check your email" }));
        m.appendChild(msg); m.appendChild(code); m.appendChild(err);
        m.appendChild(el("div", { class: "ec-row" }, [el("button", { type: "button", class: "ec-link", text: "Send a new code", onclick: function () { done({ resend: true }); } }), el("span", { style: "flex:1" }),
          el("button", { type: "button", class: "ec-btn", text: "Cancel", onclick: function () { done(null); } }), ok]));
      });
    });
  }
  function forgot() {
    modal(function (m, close) {
      var login = el("input", { type: "text", placeholder: "Username or email", autocomplete: "username" });
      var st = el("p", { class: "ec-status" });
      function post(action, body) { return fetch("/api/auth.php?action=" + action, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(function (r) { return r.json(); }); }
      function step2() {
        m.innerHTML = "";
        var code = el("input", { class: "ec-code", inputmode: "numeric", maxlength: "6", placeholder: "000000", autocomplete: "one-time-code" });
        var p1 = el("input", { type: "password", placeholder: "New password (8+ characters)", autocomplete: "new-password" }), p2 = el("input", { type: "password", placeholder: "Repeat new password", autocomplete: "new-password" });
        var st2 = el("p", { class: "ec-status" });
        m.appendChild(el("h3", { text: "Enter your code" }));
        m.appendChild(el("p", { text: "If the account has an email address, we sent a 6-digit code. It expires in 15 minutes." }));
        [code, p1, p2, st2].forEach(function (x) { m.appendChild(x); });
        m.appendChild(el("div", { class: "ec-row" }, [el("button", { type: "button", class: "ec-btn", text: "Cancel", onclick: close }), el("button", { type: "button", class: "ec-btn ec-gold", text: "Reset password", onclick: function () {
          if (p1.value.length < 8) { say(st2, "Use at least 8 characters.", "err"); return; }
          if (p1.value !== p2.value) { say(st2, "The passwords don't match.", "err"); return; }
          post("reset-password", { login: login.value.trim(), code: code.value.replace(/\D/g, ""), new_password: p1.value }).then(function (j) {
            if (j.success) { m.innerHTML = ""; m.appendChild(el("h3", { text: "Password updated" })); m.appendChild(el("p", { text: j.message })); m.appendChild(el("div", { class: "ec-row" }, [el("button", { type: "button", class: "ec-btn ec-gold", text: "Back to sign in", onclick: close })])); }
            else say(st2, j.message || "That didn't work.", "err");
          }).catch(function () { say(st2, "Network error. Try again.", "err"); });
        } })]));
        code.focus();
      }
      m.appendChild(el("h3", { text: "Forgot your password?" }));
      m.appendChild(el("p", { text: "Enter your username or email and we'll email you a code to set a new password." }));
      m.appendChild(login); m.appendChild(st);
      m.appendChild(el("div", { class: "ec-row" }, [el("button", { type: "button", class: "ec-btn", text: "Cancel", onclick: close }), el("button", { type: "button", class: "ec-btn ec-gold", text: "Email me a code", onclick: function () {
        if (!login.value.trim()) { say(st, "Enter your username or email.", "err"); return; }
        say(st, "Sending…"); post("forgot-password", { login: login.value.trim() }).then(step2).catch(function () { say(st, "Network error. Try again.", "err"); });
      } })]));
    });
  }
  // "Forgot password?" link on the sign-in page
  function addForgotLink() {
    if (!/\/login\/?$/.test(location.pathname)) return;
    var pw = document.querySelector('input[type="password"]');
    if (!pw || document.querySelector(".ec-forgot")) return;
    addCss();
    var a = el("a", { href: "#", class: "ec-forgot", text: "Forgot password?", onclick: function (e) { e.preventDefault(); forgot(); } });
    var holder = pw.closest("div") || pw.parentNode; holder.parentNode.insertBefore(a, holder.nextSibling);
  }
  new MutationObserver(function () { addForgotLink(); }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", addForgotLink);

  // fetch wrapper: device id on sign-in calls + emailed code step
  var realFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || "";
    if (!/auth\.php\?action=login/.test(url) || !init || (init.method || "GET").toUpperCase() !== "POST") return realFetch(input, init);
    var dev = deviceId(), base = {};
    try { base = JSON.parse(init.body || "{}"); } catch (e) {}
    function attempt(extra) {
      var body = JSON.stringify(Object.assign({}, base, extra || {}));
      var headers = Object.assign({}, init.headers || {}, dev ? { "X-WCNL-Device": dev } : {});
      return realFetch(input, Object.assign({}, init, { body: body, headers: headers })).then(function (res) {
        return res.clone().json().catch(function () { return null; }).then(function (j) {
          if (!j || !j.needs_code) return res;
          var retry = !!(extra && extra.code);
          return askCode({ purpose: j.purpose, message: retry ? "Enter the 6-digit code we emailed you." : j.message, error: retry ? j.message : "" }).then(function (ans) {
            if (!ans) return new Response(JSON.stringify({ success: false, message: "Sign-in needs the emailed code." }), { status: 401, headers: { "Content-Type": "application/json" } });
            return attempt(ans);
          });
        });
      });
    }
    return attempt(null);
  };
})();
