/*!
 * WCNL admin extras (added 2026-12-13): "Site & Assistant" admin page.
 *  - Site name / short name (used across all portals; also updates the public portal League Name)
 *  - Site assistant: on/off, name, greeting, suggested questions, contact text, FAQ editor
 * Saved through api/site_extras.php with the logged-in admin's token.
 */
(function () {
  var API = "/api/site_extras.php";
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function call(method, body) {
    return fetch(API, { method: method, headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: body ? JSON.stringify(body) : undefined })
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
    var id = "wa-" + Math.random().toString(36).slice(2, 8); input.id = id;
    return el("div", { class: "wa-field" }, [el("label", { for: id, text: label }), input, help ? el("small", { text: help }) : null]);
  }

  function render(root) {
    root.innerHTML = "";
    root.appendChild(el("p", { class: "wa-muted", text: "Loading settings…" }));
    call("GET").then(function (d) { draw(root, d); }).catch(function (e) {
      root.innerHTML = "";
      root.appendChild(el("div", { class: "wa-card wa-error" }, [el("strong", { text: "Couldn't load settings. " }), e.message,
        el("p", { class: "wa-muted", text: "Check that api/site_extras.php and api/wcnl_extras_lib.php were uploaded, and that you're logged in as an admin." })]));
    });
  }

  function draw(root, d) {
    var b = d.branding || {}, a = d.assistant || {};
    var faqs = (a.faqs || []).map(function (f) { return { question: f.question, answer: f.answer, keywords: f.keywords || "" }; });
    root.innerHTML = "";

    // header
    root.appendChild(el("div", { class: "wa-top" }, [
      el("div", null, [el("h1", { text: "Site & Assistant" }), el("p", { class: "wa-muted", text: "Change the site name shown on every portal, manage the website assistant, the match clock, the footer and how media is displayed." })])
    ]));

    // branding
    var siteName = el("input", { type: "text", maxlength: "120", value: b.site_name || "" });
    var shortName = el("input", { type: "text", maxlength: "20", value: b.short_name || "" });
    var preview = el("p", { class: "wa-preview" });
    function upd() { preview.textContent = "Preview: “" + (siteName.value || "Western Conference") + "” · short form “" + (shortName.value || "WCNL") + "”"; }
    siteName.addEventListener("input", upd); shortName.addEventListener("input", upd); upd();
    root.appendChild(el("section", { class: "wa-card" }, [
      el("h2", { text: "Site name" }),
      field("Full name", siteName, "Shown in page titles, headers and footers. Also updates the public portal's League Name."),
      field("Short name / abbreviation", shortName, "Used where space is tight, e.g. badges and the admin header."),
      preview
    ]));

    // assistant
    var enabled = el("input", { type: "checkbox", checked: a.enabled !== false });
    var name = el("input", { type: "text", maxlength: "60", value: a.name || "" });
    var greeting = el("textarea", { rows: "2", maxlength: "500" }); greeting.value = a.greeting || "";
    var sugg = el("textarea", { rows: "4" }); sugg.value = (a.suggestions || []).join("\n");
    var contact = el("textarea", { rows: "2", maxlength: "500" }); contact.value = a.contact_text || "";
    var faqBox = el("div", { class: "wa-faqs" });

    function drawFaqs() {
      faqBox.innerHTML = "";
      if (!faqs.length) faqBox.appendChild(el("p", { class: "wa-muted", text: "No FAQs yet. Add common questions such as registration, fees, rules or contact details." }));
      faqs.forEach(function (f, i) {
        var q = el("input", { type: "text", maxlength: "300", value: f.question, placeholder: "Question, e.g. How do I register a team?", oninput: function () { f.question = q.value; } });
        var ans = el("textarea", { rows: "3", maxlength: "3000", placeholder: "Answer", oninput: function () { f.answer = ans.value; } }); ans.value = f.answer;
        var kw = el("input", { type: "text", maxlength: "300", value: f.keywords, placeholder: "Keywords, comma separated (optional): register, registration, sign up", oninput: function () { f.keywords = kw.value; } });
        faqBox.appendChild(el("div", { class: "wa-faq" }, [
          el("div", { class: "wa-faq-head" }, [el("strong", { text: "FAQ " + (i + 1) }), el("span", { class: "wa-faq-btns" }, [
            el("button", { type: "button", class: "wa-btn wa-ghost", text: "↑", title: "Move up", disabled: i === 0 ? "" : null, onclick: function () { faqs.splice(i - 1, 0, faqs.splice(i, 1)[0]); drawFaqs(); } }),
            el("button", { type: "button", class: "wa-btn wa-ghost", text: "↓", title: "Move down", disabled: i === faqs.length - 1 ? "" : null, onclick: function () { faqs.splice(i + 1, 0, faqs.splice(i, 1)[0]); drawFaqs(); } }),
            el("button", { type: "button", class: "wa-btn wa-danger", text: "Remove", onclick: function () { faqs.splice(i, 1); drawFaqs(); } })
          ])]),
          q, ans, kw
        ]));
      });
    }
    drawFaqs();

    root.appendChild(el("section", { class: "wa-card" }, [
      el("h2", { text: "Website assistant" }),
      el("p", { class: "wa-muted", text: "The assistant answers visitors' questions using the site's live data (teams, standings, fixtures, results, players, news) and the FAQs below. It doesn't use any paid AI service." }),
      el("label", { class: "wa-switch" }, [enabled, el("span", { text: "Show the assistant on the public website" })]),
      field("Assistant name", name),
      field("Greeting", greeting),
      field("Suggested questions (one per line, up to 8)", sugg),
      field("Fallback / contact message", contact, "Shown when the assistant can't find an answer."),
      el("h3", { text: "FAQs" }),
      faqBox,
      el("button", { type: "button", class: "wa-btn", text: "+ Add FAQ", onclick: function () { faqs.push({ question: "", answer: "", keywords: "" }); drawFaqs(); var last = faqBox.querySelector(".wa-faq:last-child input"); if (last) last.focus(); } })
    ]));

    // match clock
    var m = d.match || {};
    function num(v, def, min, max, step) { return el("input", { type: "number", min: String(min), max: String(max), step: String(step || 1), value: String(v != null ? v : def) }); }
    var mHalf = num(m.half_minutes, 45, 5, 60), mHalves = num(m.halves, 2, 1, 4), mBreak = num(m.break_minutes, 15, 0, 30),
        mCount = num(m.countdown_minutes, 30, 0, 180), mUtc = num(m.utc_offset, 3, -12, 14, 0.5);
    var mPred = el("input", { type: "checkbox", checked: m.show_predictions !== false });
    var mSum = el("p", { class: "wa-preview" });
    function mUpd() { var h = +mHalves.value || 2, l = +mHalf.value || 45, br = +mBreak.value || 0;
      mSum.textContent = "Match length: " + h + " × " + l + " min" + (h > 1 ? " with " + (h - 1) + " break" + (h > 2 ? "s" : "") + " of " + br + " min" : "") + " = " + (h * l + (h - 1) * br) + " min. Countdown starts " + (+mCount.value || 0) + " min before kick-off."; }
    [mHalf, mHalves, mBreak, mCount].forEach(function (i) { i.addEventListener("input", mUpd); }); mUpd();
    root.appendChild(el("section", { class: "wa-card" }, [
      el("h2", { text: "Match clock & predictions" }),
      el("p", { class: "wa-muted", text: "Controls the countdown and live match timer on the public Fixtures page." }),
      el("div", { class: "wa-grid" }, [
        field("Half length (minutes)", mHalf),
        field("Number of halves / periods", mHalves),
        field("Break between halves (minutes)", mBreak),
        field("Countdown starts before kick-off (minutes)", mCount),
        field("League time zone (UTC offset)", mUtc, "Fixture times are read in this time zone. Kenya (EAT) is +3.")
      ]),
      el("label", { class: "wa-switch" }, [mPred, el("span", { text: "Show win / draw / loss predictions on upcoming fixtures" })]),
      mSum
    ]));

    // footer band (main site)
    var ft = d.footer || {};
    var fEn = el("input", { type: "checkbox", checked: !!ft.enabled });
    var fImg = ft.image || "";
    var fTitle = el("input", { type: "text", maxlength: "120", value: ft.title || "", placeholder: "e.g. Western Conference" });
    var fMotto = el("input", { type: "text", maxlength: "200", value: ft.motto || "", placeholder: "Motto, e.g. One league, one community" });
    var fVision = el("textarea", { rows: "3", maxlength: "1500", placeholder: "Vision or mission statement" }); fVision.value = ft.vision || "";
    var fLayout = el("select", null, [["left", "Image on the left"], ["right", "Image on the right"], ["center", "Centred"]].map(function (o) { return el("option", { value: o[0], text: o[1], selected: (ft.layout || "left") === o[0] ? "" : null }); }));
    var fPrev = el("div", { class: "wa-imgbox" });
    function drawImg() { fPrev.innerHTML = ""; fPrev.appendChild(fImg ? el("img", { src: (window.WCNL && WCNL.mediaUrl ? WCNL.mediaUrl(fImg) : fImg), alt: "" }) : el("span", { class: "wa-muted", text: "No image" })); }
    drawImg();
    var fFile = el("input", { type: "file", accept: "image/*", "data-wcnl-noedit": "", style: "display:none" });
    var fMsg = el("small", { class: "wa-muted" });
    fFile.addEventListener("change", function () {
      var f = fFile.files && fFile.files[0]; fFile.value = ""; if (!f) return;
      window.__wcnlAdminUpload(f, fMsg).then(function (url) { if (url) { fImg = url; drawImg(); } });
    });
    root.appendChild(el("section", { class: "wa-card" }, [
      el("h2", { text: "Footer (main website)" }),
      el("p", { class: "wa-muted", text: "Adds a band at the top of the public site's footer with an image and your motto or vision. Team portals have their own footer (see Team Portals)." }),
      el("label", { class: "wa-switch" }, [fEn, el("span", { text: "Show this footer band on the public website" })]),
      el("div", { class: "wa-imgrow" }, [fPrev, el("div", { class: "wa-field" }, [
        el("div", { style: "display:flex;gap:8px;flex-wrap:wrap" }, [
          el("button", { type: "button", class: "wa-btn", text: fImg ? "Change image" : "Upload image", onclick: function () { fFile.click(); } }),
          el("button", { type: "button", class: "wa-btn wa-danger", text: "Remove image", onclick: function () { fImg = ""; drawImg(); } })
        ]), fMsg, fFile, el("small", { text: "You can crop, rotate and adjust the image before it's saved." })])]),
      el("div", { class: "wa-grid" }, [field("Heading", fTitle), field("Layout", fLayout)]),
      field("Motto", fMotto), field("Vision / mission", fVision)
    ]));

    // media display
    var md = d.media || {};
    var mFit = el("select", null, [["contain", "Show the whole image or video (recommended, no forced zoom)"], ["cover", "Fill the frame (crops the edges)"]].map(function (o) { return el("option", { value: o[0], text: o[1], selected: (md.fit || "contain") === o[0] ? "" : null }); }));
    var mBan = el("select", null, [["cover", "Fill the banner width"], ["contain", "Show the whole banner image"]].map(function (o) { return el("option", { value: o[0], text: o[1], selected: (md.banners || "cover") === o[0] ? "" : null }); }));
    var mZoom = el("input", { type: "checkbox", checked: !!md.hover_zoom });
    root.appendChild(el("section", { class: "wa-card" }, [
      el("h2", { text: "Media display" }),
      el("p", { class: "wa-muted", text: "How photos, logos and videos are shown on the public website and team portals." }),
      el("div", { class: "wa-grid" }, [field("Photos, cards and videos", mFit), field("Large page banners", mBan)]),
      el("label", { class: "wa-switch" }, [mZoom, el("span", { text: "Zoom images when the mouse hovers over a card" })])
    ]));

    // Road to the Final (round-robin competitions → interactive bracket)
    var rd = d.road || {}, rcomp = (rd.competitions && !Array.isArray(rd.competitions)) ? rd.competitions : {};
    var rEn = el("input", { type: "checkbox" }); rEn.checked = rd.enabled !== false;
    var rOdds = el("input", { type: "checkbox" }); rOdds.checked = rd.show_odds !== false;
    var rTitle = el("input", { type: "text", maxlength: "80", value: rd.title || "Road to the Final" });
    var rstate = {};
    var rbox = el("div", { class: "wa-zones" }, [el("p", { class: "wa-muted", text: "Loading competitions…" })]);
    root.appendChild(el("section", { class: "wa-card" }, [
      el("h2", { text: "Road to the Final" }),
      el("p", { class: "wa-muted", text: "Round-robin competitions get an interactive road to the final automatically: group tables, a bracket seeded from them (projected until the groups finish), knockout results, team routes and title odds. It shows on the Road to Final page, on Standings and on each team's portal. Groups are worked out from the fixtures (teams that play each other in a round robin form a group). Automatic shows it for competitions with two or more groups and for single-table round robins that are not leagues; switch a league on to add play-offs for its top teams." }),
      el("label", { class: "wa-switch" }, [rEn, el("span", { text: "Show the Road to the Final" })]),
      el("label", { class: "wa-switch" }, [rOdds, el("span", { text: "Show chances (qualify, reach the final, win), worked out by playing out the remaining games" })]),
      field("Heading", rTitle),
      rbox
    ]));
    fetch("/api/competitions.php?action=list", { headers: { Accept: "application/json", Authorization: "Bearer " + token() } })
      .then(function (r) { return r.json(); }).then(function (j) { return Array.isArray(j.data) ? j.data : []; }).catch(function () { return []; })
      .then(function (list) {
        rbox.innerHTML = "";
        if (!list.length) { rbox.appendChild(el("p", { class: "wa-muted", text: "No competitions yet." })); return; }
        list.forEach(function (c) {
          var cur = rcomp[c.id] || {}, st = rstate[c.id] = { mode: cur.mode || "auto", per_group: cur.per_group || 2, top: cur.top || 4, title: cur.title || "" };
          var mode = el("select", {}, [["auto", "Automatic"], ["on", "Always show"], ["off", "Hide"]].map(function (o) { var x = el("option", { value: o[0], text: o[1] }); if (o[0] === st.mode) x.selected = true; return x; }));
          var per = el("select", {}, [1, 2, 3, 4].map(function (n) { var x = el("option", { value: n, text: n + " per group" }); if (n === +st.per_group) x.selected = true; return x; }));
          var top = el("select", {}, [2, 4, 8, 16].map(function (n) { var x = el("option", { value: n, text: n === 2 ? "Top 2 (final only)" : "Top " + n }); if (n === +st.top) x.selected = true; return x; }));
          var ttl = el("input", { type: "text", maxlength: "80", placeholder: "Heading (optional)", value: st.title });
          mode.onchange = function () { st.mode = mode.value; }; per.onchange = function () { st.per_group = +per.value; }; top.onchange = function () { st.top = +top.value; }; ttl.oninput = function () { st.title = ttl.value; };
          rbox.appendChild(el("div", { class: "wa-zdiv" }, [
            el("div", { class: "wa-zhead" }, [el("strong", { text: c.name + (c.type ? " (" + c.type + ")" : "") }), el("label", { class: "wa-zn" }, ["Show", mode])]),
            el("div", { class: "wa-grid" }, [field("Through from each group", per), field("Single table: play-off for", top), field("Custom heading", ttl)])]));
        });
      });

    // league table zones (promotion / relegation colours)
    var zcfg = (d.zones && d.zones.divisions && !Array.isArray(d.zones.divisions)) ? d.zones.divisions : {};
    var zstate = {}; // name -> {custom, level, zones}
    var zbox = el("div", { class: "wa-zones" }, [el("p", { class: "wa-muted", text: "Loading divisions…" })]);
    root.appendChild(el("section", { class: "wa-card" }, [
      el("h2", { text: "League table zones" }),
      el("p", { class: "wa-muted", text: "Coloured bars on the standings for title, promotion, play-off and relegation places. Level 1 is the top league. Leave a division on Automatic to use the standard pattern: top league top 4 blue and bottom 3 red; lower leagues promotion green, play-offs amber and relegation red; the lowest league has no relegation." }),
      zbox
    ]));
    fetch("/api/divisions.php?action=list", { headers: { Accept: "application/json", Authorization: "Bearer " + token() } })
      .then(function (r) { return r.json(); }).then(function (j) { return (Array.isArray(j.data) ? j.data : []).map(function (x) { return x.name; }).filter(Boolean); })
      .catch(function () { return []; }).then(function (names) {
        Object.keys(zcfg).forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); });
        var auto = window.WCNL && WCNL.zoneDefaults ? WCNL.zoneDefaults(names) : {};
        names.forEach(function (n) { var c = zcfg[n]; zstate[n] = c ? { custom: true, level: c.level || 1, zones: (c.zones || []).map(function (z) { return Object.assign({}, z); }) } : { custom: false, level: (auto[n] || {}).level || 1, zones: ((auto[n] || {}).zones || []).map(function (z) { return Object.assign({}, z); }) }; });
        drawZones(names);
      });
    function drawZones(names) {
      zbox.innerHTML = "";
      if (!names.length) { zbox.appendChild(el("p", { class: "wa-muted", text: "No divisions found. Add divisions under Divisions & Teams first." })); return; }
      names.forEach(function (n) {
        var st = zstate[n], body = el("div", { class: "wa-zrows" });
        function rows() {
          body.innerHTML = "";
          if (!st.custom) {
            var zs = window.WCNL && WCNL.zoneAuto ? WCNL.zoneAuto(n, st.level) : st.zones;
            body.appendChild(el("div", { class: "wa-zchips" }, zs.map(function (z) { return el("span", { class: "wa-zchip" }, [el("i", { style: "background:" + z.color }), z.label + " · " + (z.from === "bottom" ? "bottom " : "top ") + z.count + (z.after ? " after " + z.after : "")]); })));
            return;
          }
          st.zones.forEach(function (z, i) {
            var lab = el("input", { type: "text", maxlength: "40", value: z.label, placeholder: "Label", oninput: function () { z.label = lab.value; } });
            var col = el("input", { type: "color", value: z.color || "#2563eb", oninput: function () { z.color = col.value; } });
            var from = el("select", { onchange: function () { z.from = from.value; } }, [el("option", { value: "top", text: "From the top", selected: z.from !== "bottom" ? "" : null }), el("option", { value: "bottom", text: "From the bottom", selected: z.from === "bottom" ? "" : null })]);
            var cnt = el("input", { type: "number", min: "0", max: "30", value: String(z.count || 0), title: "Number of places", oninput: function () { z.count = +cnt.value; } });
            var aft = el("input", { type: "number", min: "0", max: "30", value: z.after != null ? String(z.after) : "", placeholder: "skip", title: "Start after this many places (optional, e.g. play-offs after 2 promotion places)", oninput: function () { z.after = aft.value === "" ? null : +aft.value; } });
            body.appendChild(el("div", { class: "wa-zrow" }, [col, lab, from, el("label", { class: "wa-zn" }, ["Places", cnt]), el("label", { class: "wa-zn" }, ["After", aft]),
              el("button", { type: "button", class: "wa-btn wa-danger", text: "Remove", onclick: function () { st.zones.splice(i, 1); rows(); } })]));
          });
          body.appendChild(el("button", { type: "button", class: "wa-btn", text: "+ Add zone", onclick: function () { st.zones.push({ label: "Promotion", color: "#16a34a", from: "top", count: 2 }); rows(); } }));
        }
        var lvl = el("input", { type: "number", min: "1", max: "10", value: String(st.level), oninput: function () { st.level = +lvl.value || 1; rows(); } });
        var cus = el("input", { type: "checkbox", checked: st.custom, onchange: function () {
          st.custom = cus.checked;
          if (st.custom && !st.zones.length && window.WCNL && WCNL.zoneAuto) st.zones = WCNL.zoneAuto(n, st.level).map(function (z) { return Object.assign({}, z); });
          if (st.custom && window.WCNL && WCNL.zoneAuto && !zcfg[n]) st.zones = WCNL.zoneAuto(n, st.level).map(function (z) { return Object.assign({}, z); });
          rows(); } });
        zbox.appendChild(el("div", { class: "wa-zdiv" }, [
          el("div", { class: "wa-zhead" }, [el("strong", { text: n }), el("label", { class: "wa-zn" }, ["Level", lvl]), el("label", { class: "wa-switch" }, [cus, el("span", { text: "Customise zones" })])]),
          body]));
        rows();
      });
    }

    // Season MVP (home page Season Statistics)
    var mv = d.mvp || {};
    var mvTitle = el("input", { type: "text", maxlength: "40", value: mv.title || "MVP" });
    var mvSel = el("select", null, [el("option", { value: "0", text: "Automatic: most goals + assists" })]);
    var mvNote = el("input", { type: "text", maxlength: "200", placeholder: "Why? (optional, shown on the card)", value: mv.note || "" });
    root.appendChild(el("section", { class: "wa-card" }, [
      el("h2", { text: "Season MVP" }),
      el("p", { class: "wa-muted", text: "Shown on the home page under Season Statistics, beside Top Scorer, Top Assist and Clean Sheets, with the player's photo. Leave it on Automatic to show the player with the most goals plus assists." }),
      el("div", { class: "wa-grid" }, [field("Card title", mvTitle), field("Player", mvSel), field("Note", mvNote)])
    ]));
    fetch("/api/players.php?action=list", { headers: { Accept: "application/json", Authorization: "Bearer " + token() } })
      .then(function (r) { return r.json(); }).then(function (j) { return Array.isArray(j.data) ? j.data : []; }).catch(function () { return []; })
      .then(function (list) {
        list.map(function (p) { return { id: +p.id, name: ((p.first_name || "") + " " + (p.last_name || "")).trim() || p.name || "", team: p.team_name || p.team || "" }; })
          .filter(function (p) { return p.id && p.name; })
          .sort(function (a, b) { return a.name.localeCompare(b.name); })
          .forEach(function (p) { var o = el("option", { value: p.id, text: p.name + (p.team ? " (" + p.team + ")" : "") }); if (p.id === +(mv.player_id || 0)) o.selected = true; mvSel.appendChild(o); });
      });
    var status = el("span", { class: "wa-status", role: "status" });
    var save = el("button", { type: "button", class: "wa-btn wa-primary", text: "Save changes", onclick: function () {
      var body = {
        branding: { site_name: siteName.value.trim(), short_name: shortName.value.trim() },
        assistant: { enabled: enabled.checked, name: name.value.trim(), greeting: greeting.value.trim(),
          suggestions: sugg.value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 8),
          contact_text: contact.value.trim(),
          faqs: faqs.filter(function (f) { return f.question.trim() && f.answer.trim(); }) },
        match: { half_minutes: +mHalf.value, halves: +mHalves.value, break_minutes: +mBreak.value, countdown_minutes: +mCount.value,
          utc_offset: +mUtc.value, show_predictions: mPred.checked },
        footer: { enabled: fEn.checked, image: fImg, title: fTitle.value.trim(), motto: fMotto.value.trim(), vision: fVision.value.trim(), layout: fLayout.value },
        media: { fit: mFit.value, banners: mBan.value, hover_zoom: mZoom.checked },
        mvp: { player_id: +mvSel.value || 0, title: mvTitle.value.trim(), note: mvNote.value.trim() },
        road: { enabled: rEn.checked, show_odds: rOdds.checked, title: rTitle.value.trim(), competitions: (function () { var o = {}; Object.keys(rstate).forEach(function (k) { var st = rstate[k];
          if (st.mode !== "auto" || +st.per_group !== 2 || +st.top !== 4 || (st.title || "").trim()) o[k] = { mode: st.mode, per_group: +st.per_group, top: +st.top, title: (st.title || "").trim() }; }); return o; })() },
        zones: { divisions: (function () { var o = {}; Object.keys(zstate).forEach(function (n) { var st = zstate[n];
          if (st.custom) o[n] = { level: st.level, zones: st.zones.filter(function (z) { return (z.label || "").trim() && (+z.count || 0) > 0; }) };
          else if (st.level !== ((window.WCNL && WCNL.zoneDefaults ? WCNL.zoneDefaults([n])[n] : {}).level || 1)) o[n] = { level: st.level, zones: window.WCNL && WCNL.zoneAuto ? WCNL.zoneAuto(n, st.level) : [] };
        }); return o; })() }
      };
      var dropped = faqs.length - body.assistant.faqs.length;
      save.disabled = true; status.textContent = "Saving…"; status.className = "wa-status";
      call("PUT", body).then(function (res) {
        status.textContent = "Saved." + (dropped ? " " + dropped + " empty FAQ" + (dropped > 1 ? "s were" : " was") + " skipped." : "");
        status.className = "wa-status wa-ok";
        try { localStorage.setItem("wcnl:brand", JSON.stringify(res.branding || body.branding)); } catch (e) {}
        if (window.WCNL && WCNL.setZoneConfig) WCNL.setZoneConfig(res.zones || body.zones);
        faqs = (res.assistant && res.assistant.faqs || body.assistant.faqs).map(function (f) { return { question: f.question, answer: f.answer, keywords: f.keywords || "" }; });
        drawFaqs();
      }).catch(function (e) { status.textContent = e.message; status.className = "wa-status wa-err"; })
        .then(function () { save.disabled = false; });
    } });
    root.appendChild(el("div", { class: "wa-actions" }, [save, status]));
  }

  var css = [
    ".wa-page{display:grid;gap:20px;max-width:900px;font-family:Inter,ui-sans-serif,system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif}",
    ".wa-top h1{font-size:28px;font-weight:700;margin:0}.wa-muted{color:#6b7280;margin:4px 0 0;font-size:14px}",
    ".wa-card{background:hsl(var(--card,0 0% 100%));border:1px solid hsl(var(--border,214 32% 91%));border-radius:12px;padding:20px;display:grid;gap:14px}",
    ".wa-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}",
    ".wa-card h2{font-size:18px;font-weight:600;margin:0}.wa-card h3{font-size:15px;font-weight:600;margin:8px 0 0}",
    ".wa-field{display:grid;gap:6px}.wa-field label{font-size:14px;font-weight:500}.wa-field small{color:#6b7280;font-size:12px}",
    ".wa-page input[type=text],.wa-page input[type=number],.wa-page textarea{width:100%;padding:8px 10px;border:1px solid hsl(var(--input,214 32% 91%));border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:14px}",
    ".wa-switch{display:flex;align-items:center;gap:10px;font-size:14px;cursor:pointer}.wa-switch input{width:18px;height:18px}",
    ".wa-preview{margin:0;padding:10px 12px;background:rgba(65,105,225,.08);border-radius:8px;font-size:14px}",
    ".wa-faqs{display:grid;gap:12px}.wa-faq{display:grid;gap:8px;padding:12px;border:1px dashed hsl(var(--border,214 32% 91%));border-radius:10px}",
    ".wa-faq-head{display:flex;justify-content:space-between;align-items:center}.wa-faq-btns{display:flex;gap:6px}",
    ".wa-btn{padding:7px 14px;border-radius:8px;border:1px solid hsl(var(--border,214 32% 91%));background:transparent;color:inherit;font-size:14px;font-weight:500;cursor:pointer;justify-self:start}",
    ".wa-btn[disabled]{opacity:.4;cursor:not-allowed}.wa-ghost{padding:4px 9px}",
    ".wa-primary{background:hsl(var(--primary,222 100% 20%));border-color:transparent;color:hsl(var(--primary-foreground,0 0% 100%))}",
    ".wa-danger{color:#dc2626;border-color:#fecaca;padding:4px 10px}",
    ".wa-actions{display:flex;align-items:center;gap:12px;position:sticky;bottom:0;padding:12px 0;background:hsl(var(--background,0 0% 100%))}",
    ".wa-imgrow{display:flex;gap:16px;align-items:center;flex-wrap:wrap}.wa-imgbox{width:180px;height:110px;border:1px dashed hsl(var(--border,214 32% 91%));border-radius:10px;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#f8fafc}.wa-imgbox img{max-width:100%;max-height:100%;object-fit:contain}",
    ".wa-page select{width:100%;padding:8px 10px;border:1px solid hsl(var(--input,214 32% 91%));border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:14px}",
    ".wa-zones{display:grid;gap:12px}.wa-zdiv{border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px;padding:12px;display:grid;gap:10px}.wa-zhead{display:flex;gap:16px;align-items:center;flex-wrap:wrap}.wa-zhead strong{flex:1;min-width:160px}",
    ".wa-zrows{display:grid;gap:8px}.wa-zrow{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.wa-zrow input[type=text]{flex:1;min-width:140px;width:auto}.wa-zrow select{width:auto}.wa-zrow input[type=color]{width:36px;height:32px;border:0;padding:0;background:none}",
    ".wa-zn{display:inline-flex;align-items:center;gap:6px;font-size:13px}.wa-page .wa-zn input[type=number]{width:70px}.wa-zchips{display:flex;gap:8px;flex-wrap:wrap}.wa-zchip{display:inline-flex;align-items:center;gap:6px;font-size:13px;padding:4px 10px;border-radius:999px;background:#f1f5f9}.wa-zchip i{width:10px;height:10px;border-radius:3px;display:inline-block}",
    ".wa-status{font-size:14px}.wa-ok{color:#16a34a}.wa-err{color:#dc2626}.wa-error{border-color:#fecaca}"
  ].join("");

  /** Opens the image editor (if loaded), then uploads the result through api/portal_admin.php. Resolves the stored URL or null. */
  window.__wcnlAdminUpload = function (file, msgEl) {
    var say = function (t) { if (msgEl) msgEl.textContent = t; };
    var edit = window.WCNL && WCNL.editImage ? WCNL.editImage(file) : Promise.resolve(file);
    return edit.then(function (f) {
      if (!f) { say("Upload cancelled."); return null; }
      if (f.size > 4 * 1024 * 1024) { say("That image is over 4 MB. Use the editor's resize option or pick a smaller one."); return null; }
      say("Uploading…");
      return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; r.readAsDataURL(f); })
        .then(function (dataUrl) { return fetch("/api/portal_admin.php?action=upload", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: JSON.stringify({ image: dataUrl }) }); })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.success) throw new Error(j.message || "Upload failed (" + r.status + ")"); return j; }); })
        .then(function (j) { say("Image uploaded. Remember to save."); return j.url; })
        .catch(function (e) { say(e.message); return null; });
    });
  };
  var styled = false;

  window.__wcnlAdminBaseCss = function () { if (!styled) { var s = document.createElement("style"); s.setAttribute("data-wcnl", "admin-extras"); s.textContent = css; document.head.appendChild(s); styled = true; } };
  var Comp = null;
  /** Called from the patched admin bundle: returns a React component for the page body. */
  window.__wcnlAdminSitePage = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlSiteAssistantPage() {
      var ref = React.useRef(null);
      React.useEffect(function () {
        window.__wcnlAdminBaseCss();
        render(ref.current);
      }, []);
      return J.jsx("div", { ref: ref, className: "wa-page" });
    };
    return Comp;
  };
})();

/*!
 * WCNL admin Reports page (added 2026-12-13). Fixes the dashboard "Generate Report" link (/reports).
 * Builds reports from the admin API: league table (calculated from results), results, upcoming
 * fixtures, teams, players, disciplinary and a season summary. CSV download + print/PDF.
 */
(function () {
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function get(path) {
    return fetch("/api/" + path, { headers: { Accept: "application/json", Authorization: "Bearer " + token() } })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) throw new Error(j.message || "HTTP " + r.status); return Array.isArray(j.data) ? j.data : (j.data || []); }); });
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "value") n.value = v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c); });
    return n;
  }
  var nm = function (x) { return x && typeof x === "object" ? x.name : x; };
  var done = function (f) { return f.homeScore != null && f.awayScore != null && (f.status === "completed" || f.status === "played" || f.status === "finished"); };
  function inRange(d, from, to) { return (!from || d >= from) && (!to || d <= to); }

  function table(results) {
    var t = {};
    function row(name, div) { var k = div + "|" + name; return t[k] || (t[k] = { Division: div || "League", Team: name, P: 0, W: 0, D: 0, L: 0, GF: 0, GA: 0, GD: 0, Pts: 0 }); }
    results.forEach(function (f) {
      var h = row(nm(f.homeTeam), f.division), a = row(nm(f.awayTeam), f.division);
      h.P++; a.P++; h.GF += f.homeScore; h.GA += f.awayScore; a.GF += f.awayScore; a.GA += f.homeScore;
      if (f.homeScore > f.awayScore) { h.W++; a.L++; h.Pts += 3; } else if (f.homeScore < f.awayScore) { a.W++; h.L++; a.Pts += 3; } else { h.D++; a.D++; h.Pts++; a.Pts++; }
    });
    var rows = Object.keys(t).map(function (k) { var r = t[k]; r.GD = r.GF - r.GA; return r; });
    rows.sort(function (a, b) { return a.Division.localeCompare(b.Division) || b.Pts - a.Pts || b.GD - a.GD || b.GF - a.GF || b.W - a.W || a.Team.localeCompare(b.Team); });
    var pos = {}; rows.forEach(function (r) { pos[r.Division] = (pos[r.Division] || 0) + 1; r.Pos = pos[r.Division]; });
    return rows.map(function (r) { return { Division: r.Division, Pos: r.Pos, Team: r.Team, P: r.P, W: r.W, D: r.D, L: r.L, GF: r.GF, GA: r.GA, GD: (r.GD > 0 ? "+" : "") + r.GD, Pts: r.Pts }; });
  }

  var REPORTS = {
    table: { label: "League table", build: function (o) { return get("fixtures.php?action=list").then(function (fx) { return table(fx.filter(function (f) { return done(f) && inRange(f.date, o.from, o.to) && (!o.division || f.division === o.division); })); }); } },
    results: { label: "Results", build: function (o) { return get("fixtures.php?action=list").then(function (fx) { return fx.filter(function (f) { return done(f) && inRange(f.date, o.from, o.to) && (!o.division || f.division === o.division); })
      .sort(function (a, b) { return a.date < b.date ? 1 : -1; })
      .map(function (f) { return { Date: f.date, Home: nm(f.homeTeam), Score: f.homeScore + " - " + f.awayScore, Away: nm(f.awayTeam), Division: f.division || "", Venue: f.venue || "", Referee: f.referee || "" }; }); }); } },
    fixtures: { label: "Upcoming fixtures", build: function (o) { var today = new Date().toISOString().slice(0, 10); return get("fixtures.php?action=list").then(function (fx) { return fx.filter(function (f) { return !done(f) && f.date >= today && inRange(f.date, o.from, o.to) && (!o.division || f.division === o.division); })
      .sort(function (a, b) { return (a.date + a.time) > (b.date + b.time) ? 1 : -1; })
      .map(function (f) { return { Date: f.date, Time: f.time || "", Home: nm(f.homeTeam), Away: nm(f.awayTeam), Division: f.division || "", Venue: f.venue || "", Referee: f.referee || "" }; }); }); } },
    teams: { label: "Teams", build: function (o) { return get("teams.php?action=list").then(function (ts) { return ts.filter(function (t) { return !o.division || t.division === o.division; })
      .map(function (t) { return { Team: t.name, Division: t.division || "", Manager: t.manager || "", "Home venue": t.homeVenue || "", Founded: t.founded || "", Status: t.status || "" }; }); }); } },
    players: { label: "Players", build: function (o) { return get("players.php?action=list").then(function (ps) { return ps.map(function (p) { return { Player: p.name || (p.first_name + " " + p.last_name), Team: p.team_name || p.team || "", Position: p.position || "", Age: p.age || "", Nationality: p.nationality || "", Status: p.status || "" }; })
      .sort(function (a, b) { return a.Team.localeCompare(b.Team) || a.Player.localeCompare(b.Player); }); }); } },
    discipline: { label: "Disciplinary records", build: function (o) { return get("disciplinary.php?action=list").then(function (ds) { return ds.map(function (d) { return { Player: d.player || "", Team: d.team || "", Offence: d.offense || "", Date: d.matchDate || "", Match: d.match || "", Sanction: d.sanction || "", Status: d.status || "", "Matches left": d.remainingMatches != null ? d.remainingMatches : "" }; }); }); } },
    summary: { label: "Season summary", build: function (o) {
      return Promise.all([get("fixtures.php?action=list"), get("teams.php?action=list").catch(function () { return []; }), get("players.php?action=list").catch(function () { return []; })]).then(function (r) {
        var fx = r[0].filter(function (f) { return inRange(f.date, o.from, o.to) && (!o.division || f.division === o.division); });
        var res = fx.filter(done), goals = res.reduce(function (s, f) { return s + f.homeScore + f.awayScore; }, 0);
        var homeW = res.filter(function (f) { return f.homeScore > f.awayScore; }).length, awayW = res.filter(function (f) { return f.homeScore < f.awayScore; }).length;
        var big = res.slice().sort(function (a, b) { return Math.abs(b.homeScore - b.awayScore) - Math.abs(a.homeScore - a.awayScore); })[0];
        var tb = table(res), att = tb.slice().sort(function (a, b) { return b.GF - a.GF; })[0], def = tb.filter(function (t) { return t.P; }).sort(function (a, b) { return a.GA - b.GA; })[0];
        var leaders = {}; tb.forEach(function (t) { if (t.Pos === 1) leaders[t.Division] = t.Team + " (" + t.Pts + " pts)"; });
        var rows = [
          { Measure: "Teams", Value: r[1].length }, { Measure: "Registered players", Value: r[2].length },
          { Measure: "Matches played", Value: res.length }, { Measure: "Matches still to play", Value: fx.length - res.length },
          { Measure: "Total goals", Value: goals }, { Measure: "Goals per match", Value: res.length ? (goals / res.length).toFixed(2) : "0" },
          { Measure: "Home wins / draws / away wins", Value: homeW + " / " + (res.length - homeW - awayW) + " / " + awayW },
          { Measure: "Biggest win", Value: big ? nm(big.homeTeam) + " " + big.homeScore + "-" + big.awayScore + " " + nm(big.awayTeam) + " (" + big.date + ")" : "-" },
          { Measure: "Best attack", Value: att ? att.Team + " (" + att.GF + " goals)" : "-" }, { Measure: "Best defence", Value: def ? def.Team + " (" + def.GA + " conceded)" : "-" }
        ];
        Object.keys(leaders).forEach(function (d) { rows.push({ Measure: "Leader: " + d, Value: leaders[d] }); });
        return rows;
      });
    } }
  };

  function csv(rows) {
    if (!rows.length) return "";
    var cols = Object.keys(rows[0]);
    var esc = function (v) { v = v == null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return [cols.map(esc).join(",")].concat(rows.map(function (r) { return cols.map(function (c) { return esc(r[c]); }).join(","); })).join("\r\n");
  }

  // ---- navy & gold branded report layout (logo + watermark), shared by screen and print
  var NAVY = "#0a1f44", GOLD = "#c9a227", brandP = null;
  function mediaUrl(e) {
    if (!e) return "";
    if (/^(https?:|data:|blob:)/.test(e)) return e;
    if (e.indexOf("serve_media.php") >= 0) { var n = e.charAt(0) === "/" ? e : "/" + e; return n.indexOf("source=admin") < 0 ? n + (n.indexOf("?") >= 0 ? "&" : "?") + "source=admin" : n; }
    var m = e.match(/(?:^|\/)(?:public\/)?media\/([^\/]+)\/([^\/?#]+)$/);
    if (m) return "/api/serve_media.php?file=" + encodeURIComponent(m[2]) + "&section=" + encodeURIComponent(m[1]) + "&source=admin";
    if (e.indexOf("/") < 0) return "/api/serve_media.php?file=" + encodeURIComponent(e) + "&section=general&source=admin";
    return e.charAt(0) === "/" ? e : "/" + e;
  }
  function brand() {
    if (!brandP) brandP = fetch(((window.WNCL_CONFIG || {}).EXTRAS_API) || "/api/site_extras.php?public=1").then(function (r) { return r.json(); })
      .then(function (j) { var b = (j && j.data && j.data.branding) || {}; return { name: b.site_name || "Western Conference", logo: mediaUrl(b.logo_url || "") }; })
      .catch(function () { return { name: (window.WCNL && WCNL.brand && WCNL.brand().site_name) || "Western Conference", logo: "" }; });
    return brandP;
  }
  window.WCNL = window.WCNL || {}; window.WCNL.reportBrand = brand; window.WCNL.mediaUrl = mediaUrl;
  function h(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var RP_CSS = ".rp{position:relative;border:3px solid " + GOLD + ";background:#fff;color:#1f2937;overflow:hidden;font-family:Arial,Helvetica,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}" +
    ".rp-wm{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:0}" +
    ".rp-wm img{width:min(55%,420px);opacity:.09}.rp-wm span{position:absolute;transform:rotate(-30deg);font-size:clamp(28px,7vw,90px);font-weight:800;letter-spacing:.3em;color:" + NAVY + ";opacity:.05;white-space:nowrap;text-transform:uppercase}" +
    ".rp-head{position:relative;z-index:1;background:" + NAVY + ";color:#fff;display:flex;align-items:center;gap:16px;padding:18px 22px;border-bottom:4px solid " + GOLD + "}" +
    ".rp-head img{height:64px;width:auto;max-width:140px;object-fit:contain;background:#fff;border:2px solid " + GOLD + ";border-radius:8px;padding:4px}" +
    ".rp-org{color:" + GOLD + ";font-size:13px;font-weight:700;letter-spacing:.18em;text-transform:uppercase}.rp-head h1{margin:2px 0 0;font-size:24px;color:#fff;font-weight:700}" +
    ".rp-meta{margin-left:auto;text-align:right;font-size:12px;color:#d6dbe6;line-height:1.6}" +
    ".rp-body{position:relative;z-index:1;padding:18px 22px;overflow:auto}" +
    ".rp-body table{width:100%;border-collapse:collapse;font-size:13px;background:transparent}" +
    ".rp-body th{background:" + NAVY + ";color:" + GOLD + ";text-align:left;padding:8px;border:1px solid " + GOLD + ";font-weight:700;white-space:nowrap}" +
    ".rp-body td{padding:7px 8px;border:1px solid #e5d9a8;white-space:nowrap}.rp-body tbody tr:nth-child(even) td{background:rgba(251,247,233,.55)}" +
    ".rp-tm{display:inline-flex;align-items:center;gap:8px;vertical-align:middle}.rp-body img.rp-tl{width:22px;height:22px;object-fit:contain;border-radius:50%;background:#fff;border:1px solid #e5d9a8;flex:none}" +
    ".rp-ti{width:22px;height:22px;border-radius:50%;background:" + NAVY + ";color:" + GOLD + ";font-style:normal;font-size:9px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex:none;letter-spacing:.02em}" +
    ".rp-foot{position:relative;z-index:1;background:" + NAVY + ";color:#d6dbe6;font-size:11px;padding:10px 22px;border-top:3px solid " + GOLD + ";display:flex;justify-content:space-between}.rp-foot b{color:" + GOLD + "}";
  // team logos beside team names in report tables (added 2026-12-14); initials when a team has no logo
  var logosP = null, TEAM_COLS = { Team: 1, Home: 1, Away: 1 };
  function teamLogos() {
    if (!logosP) logosP = get("team_logos.php").then(function (ls) { var m = {}; (ls || []).forEach(function (t) { if (t && t.name) m[String(t.name).toLowerCase().trim()] = mediaUrl(t.logo || ""); }); return m; }).catch(function () { return {}; });
    return logosP;
  }
  function teamCell(name, logos) {
    var n = String(name == null ? "" : name); if (!n) return "";
    var u = (logos || {})[n.toLowerCase().trim()];
    var ini = n.replace(/\b(fc|sc|united|city)\b/gi, "").trim().split(/\s+/).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase() || n.charAt(0).toUpperCase();
    return '<span class="rp-tm">' + (u ? '<img class="rp-tl" src="' + h(u) + '" alt="">' : '<i class="rp-ti">' + h(ini) + "</i>") + "<span>" + h(n) + "</span></span>";
  }
  function reportMarkup(b, title, metaLines, rows, logos) {
    var img = b.logo ? '<img src="' + h(b.logo) + '" alt="">' : "";
    var cols = rows.length ? Object.keys(rows[0]) : [];
    var table = rows.length ? "<table><thead><tr>" + cols.map(function (c) { return "<th>" + h(c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr>" + cols.map(function (c) { return "<td>" + (TEAM_COLS[c] && logos ? teamCell(r[c], logos) : h(r[c])) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>" : "<p>No data for this report and filter.</p>";
    return '<div class="rp"><div class="rp-wm">' + img + "<span>" + h(b.name) + "</span></div>" +
      '<div class="rp-head">' + img + '<div><div class="rp-org">' + h(b.name) + "</div><h1>" + h(title) + '</h1></div><div class="rp-meta">' +
      ["Generated " + new Date().toLocaleString()].concat(metaLines).map(h).join("<br>") + "</div></div>" +
      '<div class="rp-body">' + table + '</div><div class="rp-foot"><span><b>' + h(b.name) + "</b> · Official report</span><span>Page generated from the admin portal</span></div></div>";
  }
  function printReport(title, html) {
    var f = document.createElement("iframe"); f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
    document.body.appendChild(f);
    var d = f.contentWindow.document;
    d.open(); d.write("<!DOCTYPE html><html><head><meta charset='utf-8'><title>" + h(title) + "</title><style>@page{margin:10mm}body{margin:0}" + RP_CSS +
      ".rp-wm{position:fixed}.rp-body{overflow:visible}.rp-body td,.rp-body th{white-space:normal}thead{display:table-header-group}tr{page-break-inside:avoid}</style></head><body>" + html + "</body></html>"); d.close();
    var go = function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) {} setTimeout(function () { f.remove(); }, 1500); };
    var imgs = d.images, left = imgs.length; if (!left) setTimeout(go, 100);
    for (var i = 0; i < imgs.length; i++) { imgs[i].onload = imgs[i].onerror = function () { if (--left === 0) go(); }; }
    setTimeout(function () { if (left > 0) { left = -1; go(); } }, 3000);
  }

  // Season year shown in report titles: the year(s) of the chosen date range, otherwise the current year.
  function seasonYear(from, to) {
    var a = from ? +from.slice(0, 4) : 0, b = to ? +to.slice(0, 4) : 0, now = new Date().getFullYear();
    if (a && b) return a === b ? String(a) : a + "\u2013" + b;
    return String(a || b || now);
  }

  function render(root) {
    root.innerHTML = "";
    var type = el("select", null, Object.keys(REPORTS).map(function (k) { return el("option", { value: k, text: REPORTS[k].label }); }));
    var from = el("input", { type: "date" }), to = el("input", { type: "date" });
    var div = el("select", null, [el("option", { value: "", text: "All divisions" })]);
    get("divisions.php?action=list").then(function (ds) { ds.forEach(function (d) { div.appendChild(el("option", { value: d.name, text: d.name })); }); }).catch(function () {});
    var out = el("div", { class: "wr-out" }), meta = el("p", { class: "wa-muted" });
    var last = [], lastHtml = "", lastTitle = "";
    function lab(t, c) { return el("label", { class: "wr-f" }, [el("span", { text: t }), c]); }
    function run() {
      out.innerHTML = ""; out.appendChild(el("p", { class: "wa-muted", text: "Building report…" }));
      var R = REPORTS[type.value];
      Promise.all([R.build({ from: from.value, to: to.value, division: div.value }), brand(), teamLogos()]).then(function (res) {
        var rows = res[0], b = res[1], logos = res[2];
        var title = R.label + " " + seasonYear(from.value, to.value);
        last = rows; lastTitle = title;
        var metaLines = [rows.length + " row" + (rows.length === 1 ? "" : "s")];
        if (from.value || to.value) metaLines.push((from.value || "Start") + " to " + (to.value || "today"));
        if (div.value) metaLines.push(div.value);
        lastHtml = reportMarkup(b, title, metaLines, rows, logos);
        out.innerHTML = lastHtml;
      }).catch(function (e) { out.innerHTML = ""; out.appendChild(el("p", { class: "wa-status wa-err", text: "Couldn't build the report: " + e.message })); });
    }
    root.appendChild(el("div", { class: "wa-top" }, [el("h1", { text: "Reports" }), el("p", { class: "wa-muted", text: "Generate league reports with the organisation's logo and colours, then download them as CSV (Excel) or print / save as PDF." })]));
    root.appendChild(el("section", { class: "wa-card wr-controls" }, [
      el("div", { class: "wr-row" }, [lab("Report", type), lab("Division", div), lab("From", from), lab("To", to)]),
      el("div", { class: "wr-row" }, [
        el("button", { type: "button", class: "wa-btn wa-primary", text: "Generate", onclick: run }),
        el("button", { type: "button", class: "wa-btn", text: "Download CSV", onclick: function () {
          if (!last.length) return;
          var a = el("a", { href: URL.createObjectURL(new Blob(["﻿" + csv(last)], { type: "text/csv;charset=utf-8" })), download: "wcnl-" + type.value + "-" + seasonYear(from.value, to.value) + "-" + new Date().toISOString().slice(0, 10) + ".csv" });
          document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
        } }),
        el("button", { type: "button", class: "wa-btn", text: "Print / PDF", onclick: function () { if (lastHtml) printReport(lastTitle, lastHtml); } })
      ])
    ]));
    root.appendChild(el("section", { class: "wr-print" }, [out]));
    type.addEventListener("change", run); div.addEventListener("change", run);
    run();
  }

  var css = [
    ".wr-row{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end}.wr-f{display:grid;gap:4px;font-size:13px;font-weight:500}",
    ".wr-f select,.wr-f input{padding:7px 10px;border:1px solid hsl(var(--input,214 32% 91%));border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:14px;min-width:160px}",
    ".wr-title{font-size:18px;font-weight:600;margin:0}.wr-scroll{overflow:auto}",
    ".wr-table{width:100%;border-collapse:collapse;font-size:14px}.wr-table th{text-align:left;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#6b7280;border-bottom:2px solid #e5e7eb;padding:8px}",
    ".wr-table td{padding:8px;border-bottom:1px solid #f1f5f9;white-space:nowrap}.wr-table tbody tr:nth-child(even){background:rgba(0,0,0,.02)}",
    ".wr-print{border-radius:6px;overflow:hidden}"
  ].join("") + RP_CSS;
  var styled = false, Comp = null;
  window.__wcnlAdminReportsPage = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlReportsPage() {
      var ref = React.useRef(null);
      React.useEffect(function () {
        if (window.__wcnlAdminBaseCss) window.__wcnlAdminBaseCss();
        if (!styled) { var s = document.createElement("style"); s.textContent = css; document.head.appendChild(s); styled = true; }
        render(ref.current);
      }, []);
      return J.jsx("div", { ref: ref, className: "wa-page" });
    };
    return Comp;
  };
})();
