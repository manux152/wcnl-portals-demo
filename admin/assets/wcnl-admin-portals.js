/*!
 * WCNL admin "Team Portals" page (added 2026-12-13).
 *  - Admins: every team, plus the "allow own colours" switch per team
 *  - Users whose custom role includes "Team Portal (own team)": only the team assigned to them;
 *    footer always, colours only when an admin has allowed it
 * Saved through api/portal_admin.php with the logged-in user's token.
 */
(function () {
  var API = "/api/portal_admin.php";
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function call(action, body) {
    return fetch(API + "?action=" + action, { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) throw new Error(j.message || "Request failed (" + r.status + ")"); return j.data; }); });
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v;
      else if (k === "value") n.value = v; else if (k === "checked") n.checked = !!v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function field(label, input, help) {
    var id = "wp-" + Math.random().toString(36).slice(2, 8); input.id = id;
    return el("div", { class: "wa-field" }, [el("label", { for: id, text: label }), input, help ? el("small", { text: help }) : null]);
  }
  function media(u) { return window.WCNL && WCNL.mediaUrl ? WCNL.mediaUrl(u) : u; }
  function portal(t) {
    var base = ((window.WNCL_CONFIG || {}).TEAM_PORTAL_BASE || "https://team.westcnl.com").replace(/\/+$/, "");
    return base + "/" + encodeURIComponent(t.slug);
  }
  var DEF = { primary: "#001f66", accent: "#ffd700", navBg: "#001433", navText: "#ffffff", footerBg: "#001433", footerText: "#ffffff", footerAccent: "#ffd700" };
  var LBL = { primary: "Main colour", accent: "Accent colour", navBg: "Menu bar", navText: "Menu text", footerBg: "Footer background", footerText: "Footer text", footerAccent: "Footer accent" };

  function render(root) {
    root.innerHTML = "";
    root.appendChild(el("div", { class: "wa-top" }, [el("h1", { text: "Team Portals" }),
      el("p", { class: "wa-muted wp-intro", text: "Edit each team portal's footer and colours, and choose which teams may use their own colours. To let a team manager edit their own team's portal, give their custom role the “Team Portal (own team)” permission in Users and assign their team." })]));
    var search = el("input", { type: "text", placeholder: "Search teams…", class: "wp-search" });
    var list = el("div", { class: "wp-list" }, [el("p", { class: "wa-muted", text: "Loading teams…" })]);
    root.appendChild(search); root.appendChild(list);
    call("teams").then(function (teams) {
      if (teams.length && !teams[0].can_grant) {
        var intro = root.querySelector(".wp-intro"); if (intro) intro.textContent = "Edit your team portal's footer, and its colours when the league admin has allowed it.";
        search.style.display = "none";
      }
      function draw() {
        var q = search.value.trim().toLowerCase();
        list.innerHTML = "";
        var shown = teams.filter(function (t) { return !q || t.name.toLowerCase().indexOf(q) >= 0; });
        if (!shown.length) list.appendChild(el("p", { class: "wa-muted", text: teams.length ? "No team matches your search." : "No teams yet." }));
        shown.forEach(function (t) { list.appendChild(teamCard(t)); });
        if (shown.length === 1 && !shown[0].can_grant) { var c = list.firstChild; if (c && c.__open) c.__open(); }
      }
      search.addEventListener("input", draw); draw();
    }).catch(function (e) {
      list.innerHTML = "";
      list.appendChild(el("div", { class: "wa-card wa-error" }, [el("strong", { text: "Couldn't load teams. " }), e.message,
        el("p", { class: "wa-muted", text: "Check that api/portal_admin.php and api/wcnl_portal_lib.php were uploaded, and that you're logged in as an admin." })]));
    });
  }

  function teamCard(t) {
    var open = false, body = el("div", { class: "wp-body", hidden: "" });
    var allow = el("input", { type: "checkbox", checked: !!t.allow_theme });
    var status = el("span", { class: "wa-status", role: "status" });
    var badge = el("span", { class: "wp-badge" + (t.allow_theme ? " on" : ""), text: t.allow_theme ? "Colours: team can edit" : "Colours: admin only" });
    allow.addEventListener("change", function () {
      status.textContent = "Saving…"; status.className = "wa-status";
      call("save_team", { team_id: t.id, allow_theme: allow.checked }).then(function (d) {
        t.allow_theme = d.allow_theme; badge.textContent = t.allow_theme ? "Colours: team can edit" : "Colours: admin only"; badge.className = "wp-badge" + (t.allow_theme ? " on" : "");
        status.textContent = t.allow_theme ? "Access granted." : "Access removed. The team's own colours are switched off."; status.className = "wa-status wa-ok";
      }).catch(function (e) { allow.checked = !allow.checked; status.textContent = e.message; status.className = "wa-status wa-err"; });
    });
    var logo = t.logo ? el("img", { src: media(t.logo), alt: "", class: "wp-logo" }) : el("span", { class: "wp-logo wp-ph", text: (t.name || "?").charAt(0) });
    var editBtn = el("button", { type: "button", class: "wa-btn", text: "Edit", onclick: function () { open = !open; if (open) { if (!body.firstChild) build(); body.removeAttribute("hidden"); editBtn.textContent = "Close"; } else { body.setAttribute("hidden", ""); editBtn.textContent = "Edit"; } } });
    var head = el("div", { class: "wp-head" }, [logo,
      el("div", { class: "wp-name" }, [el("strong", { text: t.name }), el("a", { href: portal(t), target: "_blank", rel: "noopener", text: portal(t).replace(/^https?:\/\//, "") })]),
      badge,
      t.can_grant ? el("label", { class: "wa-switch" }, [allow, el("span", { text: "Allow this team to set its own colours" })]) : null,
      editBtn
    ]);

    function build() {
      var th = Object.assign({}, DEF, t.theme || {});
      var ft = Object.assign({ enabled: false, image: "", title: "", motto: "", vision: "", layout: "left" }, t.footer || {});
      var inputs = {};
      var prev = el("div", { class: "wp-prev" });
      function paint() {
        prev.innerHTML = "";
        prev.appendChild(el("div", { class: "wp-pnav", style: "background:" + th.navBg + ";color:" + th.navText }, [el("b", { text: t.name }), el("span", { text: "Home · Fixtures · Squad" })]));
        prev.appendChild(el("div", { class: "wp-pmain" }, [el("span", { class: "wp-pbtn", style: "background:" + th.primary + ";color:#fff", text: "Button" }), el("span", { class: "wp-pbtn", style: "background:" + th.accent + ";color:#111", text: "Accent" })]));
        prev.appendChild(el("div", { class: "wp-pfoot", style: "background:" + th.footerBg + ";color:" + th.footerText + ";border-top:3px solid " + th.footerAccent }, [el("span", { text: ft.motto || "Footer" })]));
      }
      var grid = el("div", { class: "wp-colors" }, Object.keys(DEF).map(function (k) {
        var i = el("input", { type: "color", value: th[k] });
        i.addEventListener("input", function () { th[k] = i.value; paint(); });
        inputs[k] = i;
        return el("label", { class: "wp-color" }, [i, el("span", { text: LBL[k] })]);
      }));
      var fEn = el("input", { type: "checkbox", checked: !!ft.enabled });
      var fTitle = el("input", { type: "text", maxlength: "120", value: ft.title });
      var fMotto = el("input", { type: "text", maxlength: "200", value: ft.motto, oninput: function () { ft.motto = fMotto.value; paint(); } });
      var fVision = el("textarea", { rows: "3", maxlength: "1500" }); fVision.value = ft.vision;
      var fLayout = el("select", null, [["left", "Image on the left"], ["right", "Image on the right"], ["center", "Centred"]].map(function (o) { return el("option", { value: o[0], text: o[1], selected: ft.layout === o[0] ? "" : null }); }));
      var imgBox = el("div", { class: "wa-imgbox" }), msg = el("small", { class: "wa-muted" });
      function drawImg() { imgBox.innerHTML = ""; imgBox.appendChild(ft.image ? el("img", { src: media(ft.image), alt: "" }) : el("span", { class: "wa-muted", text: "No image" })); }
      drawImg();
      var file = el("input", { type: "file", accept: "image/*", "data-wcnl-noedit": "", style: "display:none" });
      file.addEventListener("change", function () { var f = file.files && file.files[0]; file.value = ""; if (!f) return;
        window.__wcnlAdminUpload(f, msg).then(function (u) { if (u) { ft.image = u; drawImg(); } }); });
      var st = el("span", { class: "wa-status", role: "status" });
      var save = el("button", { type: "button", class: "wa-btn wa-primary", text: "Save " + t.name, onclick: function () {
        save.disabled = true; st.textContent = "Saving…"; st.className = "wa-status";
        var footer = { enabled: fEn.checked, image: ft.image, title: fTitle.value.trim(), motto: fMotto.value.trim(), vision: fVision.value.trim(), layout: fLayout.value };
        var payload = { team_id: t.id, footer: footer }; if (t.can_grant || t.allow_theme) payload.theme = th;
        if (mvpState) payload.mvp = mvpState;
        payload.staff = staffRows.map(function (r) { return r.get(); }).filter(function (r) { return r.name; });
        call("save_team", payload).then(function (d) {
          t.theme = d.theme; t.footer = d.footer; t.mvp = d.mvp; t.staff = d.staff; st.textContent = "Saved." + (t.allow_theme || !t.can_grant ? "" : " Colours are stored but only shown once the team is allowed custom colours."); st.className = "wa-status wa-ok";
        }).catch(function (e) { st.textContent = e.message; st.className = "wa-status wa-err"; }).then(function () { save.disabled = false; });
      } });
      paint();
      var colourCol = (!t.can_grant && !t.allow_theme)
        ? el("div", { class: "wp-col" }, [el("h3", { text: "Colours" }), el("p", { class: "wp-lock", text: "Colour changes are turned off for this team. Ask the league admin to allow your team to set its own colours." })])
        : null;
      body.appendChild(el("div", { class: "wp-cols" }, [
        colourCol || el("div", { class: "wp-col" }, [el("h3", { text: "Colours" }),
          el("p", { class: "wa-muted", text: "Shown on the team portal only while “Allow this team to set its own colours” is on." }),
          grid, prev,
          el("button", { type: "button", class: "wa-btn wa-ghost", text: "Reset to league colours", onclick: function () { th = Object.assign({}, DEF); Object.keys(inputs).forEach(function (k) { inputs[k].value = th[k]; }); paint(); } })]),
        el("div", { class: "wp-col" }, [el("h3", { text: "Footer band" }),
          el("label", { class: "wa-switch" }, [fEn, el("span", { text: "Show the footer band on this team's portal" })]),
          el("div", { class: "wa-imgrow" }, [imgBox, el("div", { class: "wa-field" }, [
            el("div", { style: "display:flex;gap:8px;flex-wrap:wrap" }, [
              el("button", { type: "button", class: "wa-btn", text: "Upload image", onclick: function () { file.click(); } }),
              el("button", { type: "button", class: "wa-btn wa-danger", text: "Remove", onclick: function () { ft.image = ""; drawImg(); } })]), msg, file])]),
          field("Heading", fTitle), field("Motto", fMotto), field("Vision / mission", fVision), field("Layout", fLayout)])
      ]));
      // Club staff profiles (shown on the website team page and the team portal)
      var ROLES = ["Manager", "Head Coach", "Assistant Coach", "Goalkeeping Coach", "Fitness Coach", "Physio", "Team Doctor", "Kit Manager", "Team Captain", "Chairperson", "Secretary", "Treasurer", "Welfare Officer", "Media Officer"];
      var staffRows = [], staffList = el("div", { class: "wp-staff" });
      function staffRow(d) {
        d = Object.assign({ id: "", name: "", role: "Head Coach", photo: "", since: "", qualifications: "", bio: "", email: "", phone: "", show_contact: false }, d || {});
        var ph = el("button", { type: "button", class: "wp-sph", title: "Add or change photo", "aria-label": "Photo for " + (d.name || "staff member") });
        function drawPh() { ph.innerHTML = ""; if (d.photo) ph.appendChild(el("img", { src: media(d.photo), alt: "" })); else ph.appendChild(el("span", { text: (d.name || "?").split(/\s+/).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase() || "+" })); }
        var pmsg = el("small", { class: "wa-muted" }), pf = el("input", { type: "file", accept: "image/*", "data-wcnl-noedit": "", style: "display:none" });
        pf.addEventListener("change", function () { var f = pf.files && pf.files[0]; pf.value = ""; if (!f) return; window.__wcnlAdminUpload(f, pmsg).then(function (u) { if (u) { d.photo = u; drawPh(); } }); });
        ph.addEventListener("click", function () { pf.click(); });
        var nm = el("input", { type: "text", maxlength: "80", placeholder: "Full name", value: d.name, "data-wcnl-nosuggest": "1", oninput: function () { if (!d.photo) { d.name = nm.value; drawPh(); } } });
        var rl = el("input", { type: "text", maxlength: "60", value: d.role, list: "wp-roles", placeholder: "Role" });
        var since = el("input", { type: "text", maxlength: "40", value: d.since, placeholder: "e.g. 2021" });
        var quals = el("input", { type: "text", maxlength: "300", value: d.qualifications, placeholder: "e.g. CAF C licence, First aid" });
        var bio = el("textarea", { rows: "3", maxlength: "1500", placeholder: "Short profile: background, coaching style, achievements" }); bio.value = d.bio;
        var em = el("input", { type: "email", maxlength: "120", value: d.email, placeholder: "Email" }), tel = el("input", { type: "tel", maxlength: "40", value: d.phone, placeholder: "Phone" });
        var sc = el("input", { type: "checkbox", checked: !!d.show_contact });
        var row = el("div", { class: "wp-srow" });
        var api = { el: row, get: function () { return { id: d.id, name: nm.value.trim(), role: rl.value.trim(), photo: d.photo, since: since.value.trim(), qualifications: quals.value.trim(), bio: bio.value.trim(), email: em.value.trim(), phone: tel.value.trim(), show_contact: sc.checked }; } };
        function mv(k) { var i = staffRows.indexOf(api), j = i + k; if (j < 0 || j >= staffRows.length) return; staffRows.splice(i, 1); staffRows.splice(j, 0, api); drawStaff(); }
        drawPh();
        var phBtn = el("button", { type: "button", class: "wa-btn wa-ghost wp-smini", onclick: function () { if (d.photo) { d.photo = ""; drawPh(); } else pf.click(); } });
        var drawPh0 = drawPh; drawPh = function () { drawPh0(); phBtn.textContent = d.photo ? "Remove photo" : "Add photo"; }; drawPh();
        row.appendChild(el("div", { class: "wp-sleft" }, [ph, phBtn, pmsg, pf]));
        row.appendChild(el("div", { class: "wp-sform" }, [field("Name", nm), field("Role", rl), field("With the club since", since), field("Qualifications", quals),
          el("div", { class: "wp-sfull" }, [field("Profile", bio)]), field("Email", em), field("Phone", tel),
          el("label", { class: "wa-switch wp-sfull" }, [sc, el("span", { text: "Show email and phone on the website (off keeps them private)" })])]));
        row.appendChild(el("div", { class: "wp-sact" }, [
          el("button", { type: "button", class: "wa-btn wa-ghost wp-smini", text: "Up", title: "Move up", onclick: function () { mv(-1); } }),
          el("button", { type: "button", class: "wa-btn wa-ghost wp-smini", text: "Down", title: "Move down", onclick: function () { mv(1); } }),
          el("button", { type: "button", class: "wa-btn wa-danger wp-smini", text: "Remove", onclick: function () { staffRows.splice(staffRows.indexOf(api), 1); drawStaff(); } })]));
        return api;
      }
      function drawStaff() { staffList.innerHTML = ""; if (!staffRows.length) staffList.appendChild(el("p", { class: "wa-muted", text: "No staff profiles yet. Add the manager, coaches and other staff." })); staffRows.forEach(function (r) { staffList.appendChild(r.el); }); }
      (Array.isArray(t.staff) && t.staff.length ? t.staff : (t.manager ? [{ name: t.manager, role: "Manager" }] : [])).forEach(function (x) { staffRows.push(staffRow(x)); });
      drawStaff();
      if (!document.getElementById("wp-roles")) document.body.appendChild(el("datalist", { id: "wp-roles" }, ROLES.map(function (r) { return el("option", { value: r }); })));
      body.appendChild(el("div", { class: "wp-col wp-mvpcol" }, [el("h3", { text: "Club staff" }),
        el("p", { class: "wa-muted", text: "Profiles show under Club Staff on the team page of the website. Visitors tap a person to read their profile. Press Save to keep changes." }),
        staffList, el("div", {}, [el("button", { type: "button", class: "wa-btn", text: "＋ Add staff member", onclick: function () { if (staffRows.length >= 30) return; var r = staffRow({}); staffRows.push(r); drawStaff(); r.el.querySelector("input[type=text]").focus(); } })])]));
      // MVP picks (shown on the team portal next to top scorers and top assists)
      var mvpState = null, mvpBox = el("div", { class: "wp-mvp" }, [el("p", { class: "wa-muted", text: "Loading squad…" })]);
      body.appendChild(el("div", { class: "wp-col wp-mvpcol" }, [el("h3", { text: "MVP" }),
        el("p", { class: "wa-muted", text: "Pick the team's most valuable player for the whole season and for each competition. It shows on the team portal beside Top scorers and Top assists. Leave a competition on “No MVP yet” to hide it." }), mvpBox]));
      call("mvp_options&team_id=" + encodeURIComponent(t.id)).then(function (o) {
        mvpState = {}; var cur = (o.mvp && !Array.isArray(o.mvp)) ? o.mvp : {};
        mvpBox.innerHTML = "";
        if (!(o.players || []).length) { mvpBox.appendChild(el("p", { class: "wa-muted", text: "This team has no players yet. Add players to the squad first." })); return; }
        (o.competitions || []).forEach(function (c) {
          var pick = cur[c.key] || {}; if (pick.player_id) mvpState[c.key] = { player_id: +pick.player_id, note: pick.note || "" };
          var sel = el("select", null, [el("option", { value: "", text: "No MVP yet" })].concat(o.players.map(function (p) { return el("option", { value: p.id, text: p.name + (p.position ? " (" + p.position + ")" : ""), selected: +pick.player_id === p.id ? "" : null }); })));
          var note = el("input", { type: "text", maxlength: "200", placeholder: "Why? (optional, shown on the portal)", value: pick.note || "" });
          function upd() { if (sel.value) mvpState[c.key] = { player_id: +sel.value, note: note.value.trim() }; else delete mvpState[c.key]; note.disabled = !sel.value; }
          sel.addEventListener("change", upd); note.addEventListener("input", upd); note.disabled = !sel.value;
          mvpBox.appendChild(el("div", { class: "wp-mvprow" }, [el("strong", { text: c.name }), sel, note]));
        });
      }).catch(function (e) { mvpBox.innerHTML = ""; mvpBox.appendChild(el("p", { class: "wa-status wa-err", text: "Couldn't load the squad: " + e.message })); });
      if (window.WCNL && window.WCNL.adminPhotoGrid) {
        var phBox = el("div", {}), phOpen = false;
        var phBtn = el("button", { type: "button", class: "wa-btn wa-ghost", text: "Show player photos", onclick: function () {
          phOpen = !phOpen; phBtn.textContent = phOpen ? "Hide player photos" : "Show player photos";
          if (phOpen) window.WCNL.adminPhotoGrid(phBox, t.id); else phBox.innerHTML = "";
        } });
        body.appendChild(el("div", { class: "wp-col wp-mvpcol" }, [el("h3", { text: "Player photos" }),
          el("p", { class: "wa-muted", text: "Photos show to the left of player names on the website and team portal (Top scorers, Top assists, MVP, squad). Players without one show their initials. Photos save straight away." }), phBtn, phBox]));
      }
      body.appendChild(el("div", { class: "wa-actions" }, [save, st,
        el("a", { class: "wa-btn wa-ghost", href: portal(t), target: "_blank", rel: "noopener", text: "View team portal" })]));
    }
    var card = el("section", { class: "wa-card wp-card" }, [head, status, body]);
    card.__open = function () { if (!open) editBtn.click(); };
    return card;
  }

  var css = [
    ".wp-search{max-width:360px;padding:8px 10px;border:1px solid hsl(var(--input,214 32% 91%));border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:14px}",
    ".wp-list{display:grid;gap:12px}.wp-card{gap:10px}",
    ".wp-head{display:flex;align-items:center;gap:14px;flex-wrap:wrap}.wp-name{display:grid;flex:1;min-width:160px}.wp-name a{font-size:12px;color:#2563eb;word-break:break-all}",
    ".wp-logo{width:40px;height:40px;object-fit:contain;border-radius:8px;background:#f1f5f9}.wp-ph{display:flex;align-items:center;justify-content:center;font-weight:700;color:#64748b}",
    ".wp-badge{font-size:12px;padding:3px 10px;border-radius:999px;background:#f1f5f9;color:#475569}.wp-badge.on{background:#dcfce7;color:#166534}",
    ".wp-mvpcol{margin-top:18px;padding-top:14px;border-top:1px solid hsl(var(--border,214 32% 91%))}.wp-mvp{display:grid;gap:10px}.wp-mvprow{display:grid;grid-template-columns:minmax(160px,1fr) minmax(180px,1.2fr) minmax(200px,2fr);gap:10px;align-items:center}.wp-mvprow select,.wp-mvprow input{width:100%}@media(max-width:760px){.wp-mvprow{grid-template-columns:1fr}}",
    ".wp-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px}.wp-col{display:grid;gap:12px;align-content:start}",
    ".wp-colors{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}.wp-color{display:flex;align-items:center;gap:8px;font-size:13px}.wp-color input{width:36px;height:30px;border:0;padding:0;background:none;cursor:pointer}",
    ".wp-prev{border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px;overflow:hidden;font-size:13px}.wp-pnav{display:flex;justify-content:space-between;padding:10px 12px}",
    ".wp-lock{padding:10px 12px;border-radius:8px;background:#fef3c7;color:#92400e;font-size:14px;margin:0}.wp-pmain{padding:14px 12px;display:flex;gap:8px;background:#fff}.wp-pbtn{padding:5px 12px;border-radius:6px;font-weight:600}.wp-pfoot{padding:10px 12px}",
    ".wp-staff{display:grid;gap:12px}.wp-srow{display:grid;grid-template-columns:110px minmax(0,1fr) auto;gap:14px;padding:12px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:12px}",
    ".wp-sleft{display:grid;gap:6px;justify-items:center;align-content:start}.wp-sph{width:96px;height:96px;border-radius:50%;border:3px solid #c9a227;background:#0a1f44;color:#e9c84a;font-weight:800;font-size:28px;overflow:hidden;cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center}.wp-sph img{width:100%;height:100%;object-fit:cover}",
    ".wp-sform input,.wp-sform textarea{width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid hsl(var(--input,214 32% 91%));border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:14px}.wp-sform input[type=checkbox]{width:auto}",
    ".wp-sform{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 12px;min-width:0}.wp-sfull{grid-column:1/-1}.wp-sact{display:grid;gap:6px;align-content:start}.wp-smini{padding:4px 10px;font-size:12px}",
    "@media(max-width:700px){.wp-srow{grid-template-columns:minmax(0,1fr)}.wp-sform{grid-template-columns:minmax(0,1fr)}.wp-sact{display:flex;flex-wrap:wrap}}"
  ].join("");
  var Comp = null;
  window.__wcnlAdminPortalsPage = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlTeamPortalsPage() {
      var ref = React.useRef(null);
      React.useEffect(function () {
        if (window.__wcnlAdminBaseCss) window.__wcnlAdminBaseCss();
        if (!document.querySelector("style[data-wcnl=admin-portals]")) { var s = document.createElement("style"); s.setAttribute("data-wcnl", "admin-portals"); s.textContent = css; document.head.appendChild(s); }
        render(ref.current);
      }, []);
      return J.jsx("div", { ref: ref, className: "wa-page", style: { maxWidth: 1100 } });
    };
    return Comp;
  };
})();
