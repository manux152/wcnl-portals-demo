/*!
 * WCNL admin: Page Visibility (added 2026-12-13)
 * Choose which main-website pages the public can see. Hidden pages disappear from the menu and footer,
 * links to them become plain text and their address shows a "not available" message (wcnl-visibility.js on the main site).
 * Saved in site_extras "visibility" through /api/site_extras.php (admins only).
 */
(function () {
  var API = "/api/site_extras.php", ED = "/api/wcnl_editor.php";
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function req(url, body) {
    return fetch(url, { method: body ? "PUT" : "GET", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) throw new Error(j.message || "Request failed (" + r.status + ")"); return j; }); });
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k === "value") n.value = v; else if (k === "checked") n.checked = !!v; else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }

  // Every public page of the main website. "paths" are hidden together.
  var GROUPS = [
    { title: "Main menu pages", items: [
      { name: "About", paths: ["/about"], note: "League story, numbers and FAQ" },
      { name: "Fixtures & Results", paths: ["/fixtures"] },
      { name: "Standings", paths: ["/standings"] },
      { name: "Road to the Final", paths: ["/road-to-final"], note: "Also removes the bracket teasers on other pages" },
      { name: "Teams list", paths: ["/teams"] },
      { name: "News", paths: ["/news"], note: "The list and every article" },
      { name: "Highlights", paths: ["/highlights"] },
      { name: "Fan Vote", paths: ["/fan-vote"], note: "Also removes the home banner and match vote buttons" },
      { name: "Community", paths: ["/community"] },
      { name: "Gallery", paths: ["/gallery"] },
      { name: "Contact", paths: ["/contact"] }]},
    { title: "More pages", items: [
      { name: "Statistics", paths: ["/statistics", "/stats"] },
      { name: "Squad", paths: ["/squad"] },
      { name: "Staff", paths: ["/staff"] },
      { name: "Venue", paths: ["/venue"] },
      { name: "Portfolio & projects", paths: ["/portfolio", "/project/*"] },
      { name: "Pages list", paths: ["/pages"] }]},
    { title: "Team and player pages", items: [
      { name: "Team pages", paths: ["/team/*"], note: "Every team's page and portal on the main site. Team names stay, but aren't links." },
      { name: "Player pages", paths: ["/player/*"], note: "Player profiles. Player names stay, but aren't links." }]},
    { title: "Legal", items: [
      { name: "Privacy Policy", paths: ["/privacy"] },
      { name: "Terms of Service", paths: ["/terms"] },
      { name: "Cookie Policy", paths: ["/cookies"] },
      { name: "Accessibility", paths: ["/accessibility"] }]}
  ];

  var EYE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
  var EYE_OFF = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>';

  function render(root) {
    root.innerHTML = "";
    var hidden = {}, saved = "", vis = {}, groups = GROUPS.slice(), q = "";
    var status = el("span", { class: "wpa-status" });
    var count = el("span", { class: "wpa-count" });
    var search = el("input", { type: "search", class: "wa-input wpa-search", placeholder: "Search pages…", oninput: function () { q = search.value.trim().toLowerCase(); draw(); } });
    var titleIn = el("input", { type: "text", class: "wa-input", maxlength: "80", oninput: dirty });
    var msgIn = el("textarea", { class: "wa-input", rows: "3", maxlength: "400", oninput: dirty });
    var list = el("div", { class: "wpa-list" }, [el("p", { class: "wa-muted", text: "Loading…" })]);
    // Win / draw / loss prediction bar on match cards, per match status (main site and team portals)
    var PRED = [
      { key: "upcoming", name: "Upcoming matches", note: "Prediction before kick-off" },
      { key: "live", name: "Live matches", note: "Prediction while the match is being played, including half-time" },
      { key: "completed", name: "Completed matches", note: "\u201cPre-match prediction\u201d shown with the final score" }];
    var pred = { upcoming: true, live: true, completed: true };
    var predBox = el("div", { class: "wpa-list" });
    function drawPred() {
      predBox.innerHTML = "";
      PRED.forEach(function (it) {
        var on = pred[it.key] !== false;
        var cb = el("input", { type: "checkbox", checked: on, "aria-label": "Show predictions on " + it.name.toLowerCase(), onchange: function () { pred[it.key] = cb.checked; drawPred(); dirty(); } });
        predBox.appendChild(el("div", { class: "wpa-row" + (on ? "" : " off") }, [
          el("span", { class: "wpa-ico", html: on ? EYE : EYE_OFF }),
          el("div", { class: "wpa-txt" }, [el("strong", { text: it.name }), el("span", { class: "wa-muted", text: it.note })]),
          el("span", { class: "wpa-badge" + (on ? "" : " off"), text: on ? "Visible" : "Hidden" }),
          el("label", { class: "wpa-tg" }, [cb, el("span")])]));
      });
    }
    var SRCH = [
      { key: "header", name: "Header search button", note: "The magnifying-glass button at the top of every page of the main website (and its / and Ctrl+K shortcuts)" },
      { key: "news", name: "News page search box", note: "The search box on the News page (stories and the Transfer Centre tab)" }];
    var srch = { header: true, news: true };
    var srchBox = el("div", { class: "wpa-list" });
    function drawSrch() {
      srchBox.innerHTML = "";
      SRCH.forEach(function (it) {
        var on = srch[it.key] !== false;
        var cb = el("input", { type: "checkbox", checked: on, "aria-label": (on ? "Hide " : "Show ") + it.name.toLowerCase(), onchange: function () { srch[it.key] = cb.checked; drawSrch(); dirty(); } });
        srchBox.appendChild(el("div", { class: "wpa-row" + (on ? "" : " off") }, [
          el("span", { class: "wpa-ico", html: on ? EYE : EYE_OFF }),
          el("div", { class: "wpa-txt" }, [el("strong", { text: it.name }), el("span", { class: "wa-muted", text: it.note })]),
          el("span", { class: "wpa-badge" + (on ? "" : " off"), text: on ? "On" : "Off" }),
          el("label", { class: "wpa-tg" }, [cb, el("span")])]));
      });
    }
    var saveBtn = el("button", { type: "button", class: "wa-btn wa-primary", text: "Save changes", onclick: save });
    var undoBtn = el("button", { type: "button", class: "wa-btn", text: "Undo changes", onclick: function () { apply(JSON.parse(saved)); draw(); dirty(); } });

    root.appendChild(el("p", { class: "wa-muted", text: "Hide any page of the main website from the public. A hidden page disappears from the menu and the footer, links to it elsewhere turn into plain text, and anyone who opens its address sees the message below instead. The home page is always visible. Nothing is deleted, so you can show a page again at any time." }));
    root.appendChild(el("div", { class: "wpa-bar" }, [count, el("div", { class: "wpa-bar-r" }, [search,
      el("button", { type: "button", class: "wa-btn", text: "Show all", onclick: function () { hidden = {}; pred = { upcoming: true, live: true, completed: true }; srch = { header: true, news: true }; draw(); drawPred(); drawSrch(); dirty(); } })])]));
    root.appendChild(el("section", { class: "wa-card" }, [list]));
    root.appendChild(el("section", { class: "wa-card", id: "match-predictions" }, [
      el("div", { class: "wpa-sh" }, [el("h2", { text: "Match predictions" }),
        el("button", { type: "button", class: "wa-btn", text: "Hide all predictions", onclick: function () { PRED.forEach(function (p) { pred[p.key] = false; }); drawPred(); dirty(); } })]),
      el("p", { class: "wa-muted", text: "Choose when the win / draw / loss prediction bar shows on match cards. This applies on the main website and every team portal." }),
      predBox]));
    root.appendChild(el("section", { class: "wa-card", id: "search-switches" }, [
      el("div", { class: "wpa-sh" }, [el("h2", { text: "Search on the public website" })]),
      el("p", { class: "wa-muted", text: "Turn each search on or off for visitors. Admin searches are not affected." }),
      srchBox]));
    root.appendChild(el("section", { class: "wa-card" }, [el("h2", { text: "Message on hidden pages" }),
      el("label", { class: "wa-field" }, [el("span", { text: "Title" }), titleIn]),
      el("label", { class: "wa-field" }, [el("span", { text: "Message" }), msgIn, el("small", { class: "wa-muted", text: "Shown with a “Go to the home page” button." })])]));
    root.appendChild(el("div", { class: "wpa-save" }, [status, undoBtn, saveBtn]));

    function state() {
      var h = []; groups.forEach(function (g) { g.items.forEach(function (it) { if (hidden[it.name + "|" + it.paths.join(",")]) h = h.concat(it.paths); }); });
      (vis.hidden || []).forEach(function (p) { if (!known(p) && h.indexOf(p) < 0) h.push(p); });   // keep paths this page doesn't list
      return { hidden: h, title: titleIn.value.trim(), message: msgIn.value.trim(), predictions: { upcoming: pred.upcoming !== false, live: pred.live !== false, completed: pred.completed !== false }, search: { header: srch.header !== false, news: srch.news !== false } };
    }
    function known(p) { return groups.some(function (g) { return g.items.some(function (it) { return it.paths.indexOf(p) >= 0; }); }); }
    function apply(v) {
      vis = v || { hidden: [] }; hidden = {};
      groups.forEach(function (g) { g.items.forEach(function (it) { if (it.paths.every(function (p) { return (vis.hidden || []).indexOf(p) >= 0; })) hidden[it.name + "|" + it.paths.join(",")] = 1; }); });
      titleIn.value = vis.title || "This page isn't available"; msgIn.value = vis.message || "";
      var pv = vis.predictions || {}; pred = { upcoming: pv.upcoming !== false, live: pv.live !== false, completed: pv.completed !== false }; drawPred(); var sv = vis.search || {}; srch = { header: sv.header !== false, news: sv.news !== false }; drawSrch();
    }
    function dirty() {
      var cur = JSON.stringify(state()), ch = cur !== saved;
      saveBtn.disabled = !ch; undoBtn.style.display = ch ? "" : "none";
      status.className = "wpa-status"; status.textContent = ch ? "Unsaved changes" : "";
      var n = 0, tot = 0; groups.forEach(function (g) { g.items.forEach(function (it) { tot++; if (hidden[it.name + "|" + it.paths.join(",")]) n++; }); });
      count.innerHTML = ""; count.appendChild(el("strong", { text: n ? n + " of " + tot + " pages hidden" : "All " + tot + " pages are visible" }));
    }
    function draw() {
      list.innerHTML = "";
      var shown = 0;
      groups.forEach(function (g) {
        var items = g.items.filter(function (it) { return !q || (it.name + " " + it.paths.join(" ") + " " + (it.note || "")).toLowerCase().indexOf(q) >= 0; });
        if (!items.length) return;
        list.appendChild(el("h3", { class: "wpa-h3", text: g.title }));
        items.forEach(function (it) {
          shown++;
          var key = it.name + "|" + it.paths.join(","), off = !!hidden[key];
          var cb = el("input", { type: "checkbox", checked: !off, "aria-label": "Show " + it.name + " to the public", onchange: function () { if (cb.checked) delete hidden[key]; else hidden[key] = 1; draw(); dirty(); } });
          list.appendChild(el("div", { class: "wpa-row" + (off ? " off" : "") }, [
            el("span", { class: "wpa-ico", html: off ? EYE_OFF : EYE }),
            el("div", { class: "wpa-txt" }, [el("strong", { text: it.name }),
              el("span", { class: "wa-muted", text: it.paths.map(function (p) { return p.replace("/*", "/…"); }).join(" · ") + (it.note ? " — " + it.note : "") })]),
            el("span", { class: "wpa-badge" + (off ? " off" : ""), text: off ? "Hidden" : "Visible" }),
            el("label", { class: "wpa-tg" }, [cb, el("span")])]));
        });
      });
      if (!shown) list.appendChild(el("p", { class: "wa-muted", text: "No pages match “" + q + "”." }));
    }
    function save() {
      var v = state(); saveBtn.disabled = true; status.className = "wpa-status"; status.textContent = "Saving…";
      req(API, { visibility: v }).then(function (j) {
        var nv = (j.data && j.data.visibility) || v; apply(nv); saved = JSON.stringify(state()); draw(); dirty();
        status.className = "wpa-status ok"; status.textContent = "Saved. The website updates within a minute.";
        if (window.__wcnlAdm && window.__wcnlAdm.toast) window.__wcnlAdm.toast("Page visibility saved");
      }).catch(function (e) { saveBtn.disabled = false; status.className = "wpa-status err"; status.textContent = e.message; });
    }

    var pagesP = req(ED + "?action=pages_list").then(function (j) {
      var items = (j.data || []).filter(function (p) { return p.slug && p.slug !== "about"; }).map(function (p) {
        return { name: p.title || p.slug, paths: ["/page/" + String(p.slug).toLowerCase()], note: p.status && p.status !== "published" ? "Not published yet" : "" };
      });
      if (items.length) groups.splice(2, 0, { title: "Your custom pages", items: items });
    }).catch(function () {});
    Promise.all([req(API), pagesP]).then(function (r) {
      apply((r[0].data && r[0].data.visibility) || { hidden: [] });
      saved = JSON.stringify(state()); draw(); dirty();
    }).catch(function (e) { list.innerHTML = ""; list.appendChild(el("p", { class: "wa-status wa-err", text: e.message + " (only admins can change page visibility)" })); saveBtn.disabled = true; });
  }

  var css = [
    ".wpa-bar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin:14px 0}",
    ".wpa-bar-r{display:flex;gap:8px;align-items:center}.wpa-search{min-width:220px}",
    ".wpa-search{padding:8px 12px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:8px;background:hsl(var(--background,0 0% 100%));color:inherit;font:inherit;font-size:14px}",
    ".wpa-count strong{display:inline-block;padding:6px 12px;border-radius:999px;background:#0a1f44;color:#fff;font-size:13px}",
    ".wpa-sh{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.wpa-sh h2{margin:0}",
    ".wpa-h3{margin:18px 0 6px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#64748b}.wpa-h3:first-child{margin-top:0}",
    ".wpa-row{display:grid;grid-template-columns:36px 1fr auto auto;align-items:center;gap:12px;padding:10px 4px;border-top:1px solid hsl(var(--border,214 32% 91%))}",
    ".wpa-ico{width:34px;height:34px;border-radius:10px;background:#eef1f6;color:#0a1f44;display:flex;align-items:center;justify-content:center}",
    ".wpa-row.off .wpa-ico{background:#fef2f2;color:#b91c1c}.wpa-row.off .wpa-txt strong{color:#64748b}",
    ".wpa-txt{display:flex;flex-direction:column;min-width:0}.wpa-txt .wa-muted{font-size:12.5px}",
    ".wpa-badge{font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px;background:#ecfdf5;color:#047857}.wpa-badge.off{background:#fef2f2;color:#b91c1c}",
    ".wpa-tg{position:relative;width:44px;height:24px;flex:none;cursor:pointer}.wpa-tg input{position:absolute;opacity:0;width:100%;height:100%;margin:0;cursor:pointer}",
    ".wpa-tg span{position:absolute;inset:0;border-radius:999px;background:#cbd5e1;transition:background .15s;pointer-events:none}",
    ".wpa-tg span:after{content:'';position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .15s}",
    ".wpa-tg input:checked+span{background:#0a1f44}.wpa-tg input:checked+span:after{transform:translateX(20px);background:#c9a227}",
    ".wpa-tg input:focus-visible+span{outline:2px solid #c9a227;outline-offset:2px}",
    ".wpa-save{position:sticky;bottom:0;display:flex;justify-content:flex-end;align-items:center;gap:10px;padding:12px 0;background:hsl(var(--background,0 0% 100%));border-top:1px solid hsl(var(--border,214 32% 91%));z-index:2}",
    ".wpa-status{font-size:13px;color:#b45309;margin-right:auto}.wpa-status.ok{color:#047857}.wpa-status.err{color:#b91c1c}",
    "html.dark .wpa-ico{background:#1f2937;color:#e2e8f0}html.dark .wpa-row.off .wpa-ico{background:#3b1414;color:#fca5a5}",
    "html.dark .wpa-badge{background:#064e3b;color:#a7f3d0}html.dark .wpa-badge.off{background:#3b1414;color:#fca5a5}html.dark .wpa-count strong{background:#c9a227;color:#0a1f44}",
    "html.dark .wpa-tg span{background:#475569}html.dark .wpa-tg input:checked+span{background:#7aa2f7}",
    "@media(max-width:640px){.wpa-row{grid-template-columns:32px 1fr auto}.wpa-badge{display:none}.wpa-bar-r{width:100%}.wpa-search{flex:1;min-width:0}}"
  ].join("\n");
  var Comp = null;
  window.__wcnlAdminVisibilityPage = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlPageVisibility() {
      var ref = React.useRef(null);
      React.useEffect(function () {
        if (window.__wcnlAdminBaseCss) window.__wcnlAdminBaseCss();
        if (!document.querySelector("style[data-wcnl=admin-visibility]")) { var s = document.createElement("style"); s.setAttribute("data-wcnl", "admin-visibility"); s.textContent = css; document.head.appendChild(s); }
        render(ref.current);
      }, []);
      return J.jsx("div", { ref: ref, className: "wa-page", style: { maxWidth: 900 } });
    };
    return Comp;
  };
})();
