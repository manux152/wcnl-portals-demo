/*!
 * WCNL public "Player Registration" page (added 2026-12-14, Update 56).
 * Route /player-registration (mounted by the bundle via WCNL.renderPlayerRegPage).
 * A player picks a team, enters name, date of birth and email, picks a position and shirt number and takes a
 * photo. Under-18s also give a parent or guardian. Data: /api/player_register.php.
 * The nav link (and the page) are only shown while registration is open: the admin switch, opening time and
 * deadline are set in admin > Player Registration.
 */
(function () {
  if (window.__wcnlPlayerReg) return; window.__wcnlPlayerReg = 1;
  var W = (window.WCNL = window.WCNL || {});
  var API = ["/api", "/public-portal/api"], apiBase = null;
  var PATH = "/player-registration";
  var POS = { Goalkeeper: ["GK", "Goalkeeper"], Defender: ["DF", "Defender"], Midfielder: ["MF", "Midfielder"], Forward: ["FW", "Forward"] };

  function req(path, body) {
    var list = apiBase ? [apiBase] : API, i = 0;
    return (function next() {
      if (i >= list.length) return Promise.reject(new Error("Registration is unavailable right now. Please try again later."));
      var base = list[i++];
      return fetch(base + path, body ? { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body) } : { headers: { Accept: "application/json" } })
        .then(function (r) {
          return r.json().catch(function () { return null; }).then(function (j) {
            if (!j) throw { retry: true };
            apiBase = base;
            if (!r.ok || j.success === false) { var e = new Error(j.message || "Something went wrong"); e.errors = j.errors || {}; e.code = j.code; e.status = r.status; throw e; }
            return j.data;
          });
        })
        .catch(function (e) { if (e && e.retry || e instanceof TypeError) return next(); throw e; });
    })();
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v;
      else if (k.slice(0, 2) === "on" && typeof v === "function") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function siteName() { try { return (W.brand && W.brand().site_name) || "Western Conference"; } catch (e) { return "Western Conference"; } }
  function logoUrl(u) { if (!u) return ""; try { return window.__wcnlLogoUrl ? (window.__wcnlLogoUrl(u) || u) : u; } catch (e) { return u; } }
  function ini(n) { var w = String(n || "").replace(/\b(fc|sc|afc)\b/gi, " ").split(/\s+/).filter(Boolean); return (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || "?").slice(0, 2)).toUpperCase(); }
  function fmtDate(ts) {
    try { return new Date(ts * 1000).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }); }
    catch (e) { return new Date(ts * 1000).toString(); }
  }
  function left(ts, now) {
    var s = Math.max(0, ts - now), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    return d > 0 ? d + (d === 1 ? " day " : " days ") + h + "h" : h > 0 ? h + "h " + m + "m" : m + " min";
  }
  function age(dob) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob || ""); if (!m) return null;
    var t = new Date(), a = t.getFullYear() - +m[1];
    if (t.getMonth() + 1 < +m[2] || (t.getMonth() + 1 === +m[2] && t.getDate() < +m[3])) a--;
    return a;
  }

  // ---------------------------------------------------------------- nav link: only while open
  var navCss = el("style", { "data-wcnl": "player-reg-nav" });
  navCss.textContent = 'html:not(.wcnl-reg-open) a[href$="' + PATH + '"]{display:none!important}';
  (document.head || document.documentElement).appendChild(navCss);
  function setOpen(open) { document.documentElement.classList.toggle("wcnl-reg-open", !!open); }
  var status = null;
  function loadStatus(force) {
    if (!force) {
      try { var c = JSON.parse(sessionStorage.getItem("wcnl:regStatus") || "null"); if (c && Date.now() - c.t < 120000) { setOpen(c.d.open && (!c.d.deadline_ts || c.d.deadline_ts > Date.now() / 1000)); return Promise.resolve(c.d); } } catch (e) {}
    }
    return req("/player_register.php?action=status").then(function (d) {
      status = d; setOpen(d.open);
      try { sessionStorage.setItem("wcnl:regStatus", JSON.stringify({ t: Date.now(), d: { open: d.open, deadline_ts: d.deadline_ts } })); } catch (e) {}
      return d;
    });
  }
  loadStatus(false).catch(function () {});

  // ---------------------------------------------------------------- page
  W.renderPlayerRegPage = function (node) {
    if (!node) return;
    css();
    document.title = "Player Registration | " + siteName();
    node.innerHTML = "";
    var body = el("div", { class: "wpr-body" }, [el("div", { class: "wpr-load" }, [el("span", { class: "wpr-spin" }), "Loading registration…"])]);
    var sub = el("p", { text: "Join your team for the new season. It takes about three minutes." });
    var head = el("div", {}, [el("h1", { class: "text-4xl font-bold", text: "Player Registration" }), sub]);
    node.appendChild(el("div", { class: "wpr-page container mx-auto px-4 pt-24 pb-16" }, [head, body]));
    loadStatus(true).then(function (d) {
      body.innerHTML = "";
      if (!d.open) return closed(body, d);
      form(body, d);
    }).catch(function (e) { body.innerHTML = ""; body.appendChild(el("div", { class: "wpr-card wpr-err", text: e.message })); });
  };

  function closed(box, d) {
    var title = d.reason === "not_yet" ? "Registration opens soon" : "Player registration is closed";
    var msg = d.closed_message || (d.reason === "deadline" ? "The registration deadline has passed. Please contact your team manager or the league office."
      : d.reason === "not_yet" ? "Come back when registration opens." : "Registration is not open at the moment. Please check back later or contact your team manager.");
    box.appendChild(el("div", { class: "wpr-card wpr-closed" }, [
      el("div", { class: "wpr-lock", "aria-hidden": "true", text: d.reason === "not_yet" ? "⏳" : "🔒" }),
      el("h2", { text: title }),
      d.reason === "not_yet" && d.opens_ts ? el("p", { class: "wpr-when", text: "Opens " + fmtDate(d.opens_ts) }) : null,
      el("p", { text: msg }),
      el("a", { class: "wpr-btn", href: (window.__WCNL_BASENAME || "") + "/", text: "Back to the home page" })
    ]));
  }

  function form(box, d) {
    var KEY = "wcnl:regDraft", draft = {};
    try { draft = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}
    var photo = "", taken = [], fields = {};
    function save() {
      var o = {}; ["team_id", "first_name", "last_name", "dob", "email", "phone", "position", "number", "guardian_name", "guardian_phone"].forEach(function (k) { if (fields[k]) o[k] = fields[k].value; });
      o.position = pos; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
    }
    function err(k, msg) {
      var f = box.querySelector('[data-err="' + k + '"]'); if (f) { f.textContent = msg || ""; f.hidden = !msg; }
      var inp = fields[k]; if (inp && inp.setAttribute) inp.setAttribute("aria-invalid", msg ? "true" : "false");
    }
    function input(k, attrs) {
      var i = el("input", Object.assign({ id: "wpr-" + k, name: k, oninput: function () { err(k, ""); save(); } }, attrs));
      if (draft[k] != null && attrs.type !== "checkbox") i.value = draft[k];
      fields[k] = i; return i;
    }
    function field(k, label, ctl, hint) {
      return el("div", { class: "wpr-f" }, [el("label", { for: "wpr-" + k, text: label }), ctl, hint ? el("small", { class: "wpr-hint", text: hint }) : null, el("span", { class: "wpr-e", "data-err": k, hidden: "" })]);
    }
    function step(n, title, kids) { return el("section", { class: "wpr-card wpr-step" }, [el("h2", {}, [el("span", { class: "wpr-n", text: String(n) }), title])].concat(kids)); }

    // intro / deadline chip
    var top = el("div", { class: "wpr-top" }, [
      d.deadline_ts ? el("div", { class: "wpr-chip" }, ["⏰ Closes " + fmtDate(d.deadline_ts) + " · ", el("b", { text: left(d.deadline_ts, d.now_ts) + " left" })]) : null,
      d.fee ? el("div", { class: "wpr-chip gold", text: "Registration fee: KSh " + Number(d.fee).toLocaleString() }) : null,
      d.intro ? el("p", { class: "wpr-intro", text: d.intro }) : null
    ]);

    // 1 team
    var teamSel = el("select", { id: "wpr-team_id", name: "team_id", onchange: function () { err("team_id", ""); teamPreview(); loadTaken(); save(); } },
      [el("option", { value: "", text: "Choose your team…" })].concat((d.teams || []).map(function (t) { return el("option", { value: String(t.id), text: t.name + (t.full ? " (squad full)" : ""), disabled: t.full ? "" : null }); })));
    fields.team_id = teamSel; if (draft.team_id) teamSel.value = draft.team_id;
    var badge = el("span", { class: "wpr-tlogo", "aria-hidden": "true" });
    function teamPreview() {
      var t = (d.teams || []).filter(function (x) { return String(x.id) === teamSel.value; })[0];
      badge.innerHTML = ""; badge.className = "wpr-tlogo" + (t ? " on" : "");
      if (!t) return;
      if (t.logo) { var im = el("img", { src: logoUrl(t.logo), alt: "" }); im.onerror = function () { im.remove(); badge.textContent = ini(t.name); }; badge.appendChild(im); }
      else badge.textContent = ini(t.name);
    }
    var s1 = step(1, "Your team", [field("team_id", "Team you are registering with", el("div", { class: "wpr-teamrow" }, [badge, teamSel]))]);

    // 2 about you
    var today = new Date(); var maxD = today.toISOString().slice(0, 10);
    var dob = input("dob", { type: "date", max: maxD, min: "1950-01-01", required: "" });
    var gBox = el("div", { class: "wpr-guard", hidden: "" }, [
      el("p", { class: "wpr-note", text: "Players under 18 need a parent or guardian to agree to this registration." }),
      el("div", { class: "wpr-grid" }, [
        field("guardian_name", "Parent / guardian full name", input("guardian_name", { type: "text", autocomplete: "off", maxlength: "40" })),
        field("guardian_phone", "Parent / guardian phone", input("guardian_phone", { type: "tel", inputmode: "tel", maxlength: "20", placeholder: "07xx xxx xxx" }))
      ]),
      el("label", { class: "wpr-check" }, [input("guardian_consent", { type: "checkbox" }), el("span", { text: "I am the parent or guardian and I agree to this player being registered and their photo being shown on the website." })]),
      el("span", { class: "wpr-e", "data-err": "guardian_consent", hidden: "" })
    ]);
    var ageOut = el("small", { class: "wpr-hint" });
    function ageCheck() {
      var a = age(dob.value); ageOut.textContent = a != null && a >= 0 ? "Age: " + a : "";
      gBox.hidden = !(a != null && a < 18);
    }
    dob.addEventListener("input", ageCheck); dob.addEventListener("change", ageCheck);
    var s2 = step(2, "About you", [
      el("div", { class: "wpr-grid" }, [
        field("first_name", "First name", input("first_name", { type: "text", autocomplete: "given-name", maxlength: "40", required: "" })),
        field("last_name", "Last name", input("last_name", { type: "text", autocomplete: "family-name", maxlength: "40", required: "" })),
        el("div", { class: "wpr-f" }, [el("label", { for: "wpr-dob", text: "Date of birth" }), dob, ageOut, el("span", { class: "wpr-e", "data-err": "dob", hidden: "" })]),
        field("email", "Email address", input("email", { type: "email", autocomplete: "email", maxlength: "190", required: "", placeholder: "you@example.com" }), "We'll email you when you are accepted."),
        field("phone", "Phone (optional)", input("phone", { type: "tel", autocomplete: "tel", inputmode: "tel", maxlength: "20", placeholder: "07xx xxx xxx" }))
      ]), gBox]);

    // 3 position + number
    var pos = draft.position && POS[draft.position] ? draft.position : "";
    var posBtns = el("div", { class: "wpr-pos", role: "radiogroup", "aria-label": "Position" });
    (d.positions || Object.keys(POS)).forEach(function (p) {
      var b = el("button", { type: "button", role: "radio", class: "wpr-pb", "aria-checked": String(pos === p), onclick: function () {
        pos = p; err("position", ""); [].forEach.call(posBtns.children, function (x) { x.setAttribute("aria-checked", String(x === b)); }); save(); fields.number.focus();
      } }, [el("b", { text: (POS[p] || [p.slice(0, 2).toUpperCase()])[0] }), el("span", { text: p })]);
      posBtns.appendChild(b);
    });
    fields.position = { value: "", setAttribute: function () {} };
    var num = input("number", { type: "number", min: "1", max: "99", inputmode: "numeric", placeholder: "e.g. 10", class: "wpr-num" });
    var takenBox = el("div", { class: "wpr-taken" });
    function numCheck() {
      var n = +num.value;
      if (num.value && taken.indexOf(n) >= 0) err("number", "Number " + n + " is already taken in this team. Pick another.");
      else if (num.value && (n < 1 || n > 99 || n % 1)) err("number", "Pick a number from 1 to 99.");
      else err("number", "");
    }
    num.addEventListener("input", numCheck);
    function drawTaken() {
      takenBox.innerHTML = "";
      if (!teamSel.value) { takenBox.appendChild(el("small", { class: "wpr-hint", text: "Choose your team to see which numbers are free." })); return; }
      var free = []; for (var i = 1; i <= 99 && free.length < 8; i++) if (taken.indexOf(i) < 0) free.push(i);
      takenBox.appendChild(el("small", { class: "wpr-hint", text: taken.length ? "Taken in this team: " + taken.join(", ") : "All numbers are free in this team." }));
      var fr = el("div", { class: "wpr-free" }, [el("small", { text: "Free:" })]);
      free.forEach(function (n) { fr.appendChild(el("button", { type: "button", class: "wpr-fn", text: String(n), onclick: function () { num.value = n; numCheck(); save(); } })); });
      takenBox.appendChild(fr);
    }
    function loadTaken() {
      taken = []; drawTaken(); if (!teamSel.value) return;
      req("/player_register.php?action=numbers&team_id=" + encodeURIComponent(teamSel.value)).then(function (t) { taken = t || []; drawTaken(); numCheck(); }).catch(function () {});
    }
    var s3 = step(3, "Position and shirt number", [
      el("div", { class: "wpr-f" }, [el("label", { text: "Position" }), posBtns, el("span", { class: "wpr-e", "data-err": "position", hidden: "" })]),
      el("div", { class: "wpr-f" }, [el("label", { for: "wpr-number", text: "Shirt number" }), num, takenBox, el("span", { class: "wpr-e", "data-err": "number", hidden: "" })])
    ]);

    // 4 photo
    var prev = el("div", { class: "wpr-ph", "aria-live": "polite" }, [el("span", { class: "wpr-ph0", "aria-hidden": "true", text: "📷" })]);
    function pick(capture) {
      var f = el("input", { type: "file", accept: "image/*", "data-wcnl-noedit": "1", style: "display:none" });
      if (capture) f.setAttribute("capture", "user");
      f.addEventListener("change", function () { if (f.files && f.files[0]) loadPhoto(f.files[0]); f.remove(); });
      document.body.appendChild(f); f.click();
    }
    function loadPhoto(file) {
      if (!/^image\//.test(file.type)) { err("photo", "That file is not a picture."); return; }
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        // portrait crop 4:5, max 800px tall, JPEG
        var w = img.naturalWidth, h = img.naturalHeight, tw = Math.min(w, h * 0.8), th = tw / 0.8;
        var sx = (w - tw) / 2, sy = Math.max(0, (h - th) / 3);
        var oh = Math.min(800, Math.round(th)), ow = Math.round(oh * 0.8);
        var c = document.createElement("canvas"); c.width = ow; c.height = oh;
        var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, ow, oh); g.drawImage(img, sx, sy, tw, th, 0, 0, ow, oh);
        photo = c.toDataURL("image/jpeg", 0.86); URL.revokeObjectURL(url);
        prev.innerHTML = ""; prev.classList.add("on"); prev.appendChild(el("img", { src: photo, alt: "Your photo" }));
        err("photo", "");
      };
      img.onerror = function () { err("photo", "That picture could not be opened. Try another one."); URL.revokeObjectURL(url); };
      img.src = url;
    }
    var s4 = step(4, "Your photo", [
      el("div", { class: "wpr-phrow" }, [prev, el("div", { class: "wpr-phtxt" }, [
        el("p", { text: "Take a clear photo of your face, looking at the camera, on a plain background. It will be shown with your name on the website and team pages." }),
        el("div", { class: "wpr-btns" }, [
          el("button", { type: "button", class: "wpr-btn", onclick: function () { pick(true); }, text: "📸 Take a photo" }),
          el("button", { type: "button", class: "wpr-btn ghost", onclick: function () { pick(false); }, text: "Choose from gallery" })
        ]),
        el("span", { class: "wpr-e", "data-err": "photo", hidden: "" })
      ])])
    ]);

    // 5 confirm
    var hp = el("input", { type: "text", name: "website", tabindex: "-1", autocomplete: "off", class: "wpr-hp", "aria-hidden": "true" });
    var sendBtn = el("button", { type: "submit", class: "wpr-btn big", text: "Submit registration" });
    var out = el("div", { class: "wpr-out", role: "status", "aria-live": "polite" });
    var s5 = step(5, "Confirm", [
      el("label", { class: "wpr-check" }, [input("consent", { type: "checkbox" }), el("span", { text: "My details are correct, and I agree to my name, team, position, number and photo being shown on the " + siteName() + " website." })]),
      el("span", { class: "wpr-e", "data-err": "consent", hidden: "" }),
      el("p", { class: "wpr-note", text: "Your registration is checked by the league office" + (d.fee ? " (including the registration fee)" : "") + " before you appear on the website. Your email, phone and date of birth are never shown publicly." }),
      hp, sendBtn, out
    ]);

    var f = el("form", { class: "wpr-form", novalidate: "" }, [top, s1, s2, s3, s4, s5]);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      out.textContent = ""; out.className = "wpr-out";
      var a = age(dob.value), minor = a != null && a < 18;
      var body = { team_id: +teamSel.value || 0, first_name: fields.first_name.value.trim(), last_name: fields.last_name.value.trim(), dob: dob.value,
        email: fields.email.value.trim(), phone: fields.phone.value.trim(), position: pos, number: +num.value || 0, photo: photo,
        guardian_name: minor ? fields.guardian_name.value.trim() : "", guardian_phone: minor ? fields.guardian_phone.value.trim() : "",
        guardian_consent: minor ? fields.guardian_consent.checked : false, consent: fields.consent.checked, website: hp.value };
      var errs = {};
      if (!body.team_id) errs.team_id = "Choose your team";
      if (body.first_name.length < 2) errs.first_name = "Enter your first name";
      if (body.last_name.length < 2) errs.last_name = "Enter your last name";
      if (a == null || a < 4 || a > 70) errs.dob = "Enter your date of birth";
      else if (d.min_age && a < d.min_age) errs.dob = "Players must be at least " + d.min_age + " years old";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) errs.email = "Enter a valid email address";
      if (!pos) errs.position = "Choose your position";
      if (!(body.number >= 1 && body.number <= 99)) errs.number = "Enter a shirt number from 1 to 99";
      else if (taken.indexOf(body.number) >= 0) errs.number = "Number " + body.number + " is already taken in this team";
      if (minor) {
        if (body.guardian_name.length < 3) errs.guardian_name = "A parent or guardian must give their name";
        if (body.guardian_phone.replace(/\D/g, "").length < 7) errs.guardian_phone = "Enter a parent or guardian phone number";
        if (!body.guardian_consent) errs.guardian_consent = "A parent or guardian must agree";
      }
      if (!photo) errs.photo = "Take or upload a photo of yourself";
      if (!body.consent) errs.consent = "Please tick to confirm";
      if (show(errs)) return;
      sendBtn.disabled = true; sendBtn.textContent = "Sending…";
      req("/player_register.php", body).then(function (r) {
        try { localStorage.removeItem(KEY); sessionStorage.removeItem("wcnl:regStatus"); } catch (e) {}
        done(box, r, d);
      }).catch(function (e) {
        sendBtn.disabled = false; sendBtn.textContent = "Submit registration";
        if (e.errors && show(e.errors)) return;
        out.className = "wpr-out bad"; out.textContent = e.message;
        if (e.code === "closed") setTimeout(function () { W.renderPlayerRegPage(box.closest(".wpr-page").parentNode); }, 2500);
      });
    });
    function show(errs) {
      var keys = Object.keys(errs); keys.forEach(function (k) { err(k, errs[k]); });
      if (!keys.length) return false;
      var first = box.querySelector('[data-err="' + keys[0] + '"]');
      var tgt = first && first.closest(".wpr-f, .wpr-step"); if (tgt) tgt.scrollIntoView({ behavior: "smooth", block: "center" });
      out.className = "wpr-out bad"; out.textContent = keys.length === 1 ? errs[keys[0]] : "Please fix the " + keys.length + " highlighted items.";
      return true;
    }
    box.appendChild(f);
    teamPreview(); ageCheck(); drawTaken(); if (teamSel.value) loadTaken();
  }

  function done(box, r, d) {
    box.innerHTML = "";
    var p = r.payment;
    box.appendChild(el("div", { class: "wpr-card wpr-done" }, [
      el("div", { class: "wpr-tick", "aria-hidden": "true", text: "✓" }),
      el("h2", { text: "Registration sent!" }),
      el("p", { text: "Thank you, " + r.name + ". Your registration with " + r.team + " has been received." }),
      el("div", { class: "wpr-ref" }, [el("small", { text: "Your reference" }), el("b", { text: r.ref })]),
      el("ol", { class: "wpr-next" }, [
        p ? el("li", {}, [el("b", { text: "Pay the registration fee: KSh " + Number(p.amount).toLocaleString() + ". " }), p.instructions || "Your team manager or the league office will tell you how to pay.", " Use your reference ", el("b", { text: r.ref }), " when you pay."]) : null,
        el("li", { text: "The league office checks your details" + (p ? " and payment" : "") + "." }),
        el("li", { text: "When you are accepted, we email you and you appear on your team's page." })
      ]),
      el("a", { class: "wpr-btn", href: (window.__WCNL_BASENAME || "") + "/", text: "Back to the home page" })
    ]));
    try { window.scrollTo({ top: Math.max(0, box.getBoundingClientRect().top + window.pageYOffset - 110), behavior: "smooth" }); } catch (e) {}
  }

  var styled = false;
  function css() {
    if (styled) return; styled = true;
    var s = el("style", { "data-wcnl": "player-reg" });
    s.textContent = [
      ".wpr-page{max-width:880px}.wpr-body{display:block}",
      ".wpr-load{display:flex;gap:10px;align-items:center;justify-content:center;padding:40px;color:#64748b}",
      ".wpr-spin{width:18px;height:18px;border:2px solid #c9a227;border-right-color:transparent;border-radius:50%;animation:wprs 1s linear infinite}@keyframes wprs{to{transform:rotate(360deg)}}",
      ".wpr-card{background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:clamp(16px,2.4vw,26px);margin:0 0 16px;box-shadow:0 4px 16px rgba(10,31,68,.06);min-width:0}",
      ".wpr-step>h2{display:flex;align-items:center;gap:10px;margin:0 0 14px;font-size:clamp(17px,1.6vw,20px);font-weight:700;color:#0a1f44}",
      ".wpr-n{flex:none;width:28px;height:28px;border-radius:50%;background:#0a1f44;color:#e6c65a;display:inline-flex;align-items:center;justify-content:center;font-size:14px;border:1.5px solid #c9a227}",
      ".wpr-top{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}.wpr-intro{flex-basis:100%;margin:4px 0 0;color:#475569;line-height:1.5}",
      ".wpr-chip{display:inline-flex;align-items:center;gap:4px;padding:6px 12px;border-radius:999px;background:#eef2ff;color:#0a1f44;font-size:13px;border:1px solid #c7d2fe}.wpr-chip.gold{background:#fdf6dc;border-color:#e9d48a;color:#6b5200}",
      ".wpr-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 16px}",
      ".wpr-f{display:flex;flex-direction:column;gap:5px;min-width:0;margin-bottom:12px}.wpr-grid .wpr-f{margin-bottom:0}",
      ".wpr-f>label{font-weight:600;font-size:14px;color:#0f172a}",
      ".wpr-form input:not([type=checkbox]),.wpr-form select{width:100%;min-width:0;height:44px;padding:0 12px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;color:#0f172a;font-size:16px}",
      ".wpr-form input:focus,.wpr-form select:focus{outline:2px solid #c9a227;outline-offset:1px;border-color:#c9a227}",
      ".wpr-form [aria-invalid=true]{border-color:#dc2626!important;background:#fef2f2!important}",
      ".wpr-hint{color:#64748b;font-size:12.5px}.wpr-e{color:#dc2626;font-size:13px;font-weight:500}.wpr-e[hidden]{display:none}",
      ".wpr-teamrow{display:flex;gap:10px;align-items:center}.wpr-teamrow select{flex:1}",
      ".wpr-tlogo{flex:none;width:44px;height:44px;border-radius:50%;background:#f1f5f9;border:1px dashed #cbd5e1;display:inline-flex;align-items:center;justify-content:center;font-weight:700;color:#e6c65a;overflow:hidden;font-size:15px}",
      ".wpr-tlogo.on{background:linear-gradient(135deg,#0a1f44,#1d3d7a);border:1.5px solid #c9a227}.wpr-tlogo.on:has(img){background:#fff}.wpr-tlogo img{width:84%;height:84%;object-fit:contain}",
      ".wpr-guard{margin-top:14px;padding:14px;border-radius:12px;background:#fffbeb;border:1px solid #f3dd8f}.wpr-guard[hidden]{display:none}",
      ".wpr-note{color:#475569;font-size:13.5px;line-height:1.5;margin:0 0 10px}",
      ".wpr-check{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.45;color:#0f172a;margin:10px 0 4px;cursor:pointer}.wpr-check input{flex:none;width:20px;height:20px;margin-top:1px;accent-color:#0a1f44}",
      ".wpr-pos{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}",
      ".wpr-pb{display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 6px;border-radius:12px;border:1.5px solid #e2e8f0;background:#f8fafc;color:#0f172a;cursor:pointer;font-size:13.5px;min-width:0}",
      ".wpr-pb b{font-size:18px;color:#0a1f44}.wpr-pb[aria-checked=true]{background:#0a1f44;border-color:#c9a227;color:#fff;box-shadow:0 0 0 2px rgba(201,162,39,.35)}.wpr-pb[aria-checked=true] b{color:#e6c65a}",
      ".wpr-num{max-width:140px;font-size:20px!important;font-weight:700;text-align:center}",
      ".wpr-taken{display:flex;flex-direction:column;gap:6px}.wpr-free{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.wpr-free small{color:#64748b;font-size:12.5px}",
      ".wpr-fn{min-width:36px;height:32px;padding:0 8px;border-radius:8px;border:1px solid #c9a227;background:#fffbea;color:#6b5200;font-weight:700;cursor:pointer}",
      ".wpr-phrow{display:flex;gap:18px;align-items:center}.wpr-phtxt{min-width:0}.wpr-phtxt p{margin:0 0 10px;color:#475569;font-size:14px;line-height:1.5}",
      ".wpr-ph{flex:none;width:128px;height:160px;border-radius:14px;border:2px dashed #cbd5e1;background:#f8fafc;display:flex;align-items:center;justify-content:center;overflow:hidden}",
      ".wpr-ph.on{border:2px solid #c9a227}.wpr-ph img{width:100%;height:100%;object-fit:cover}.wpr-ph0{font-size:34px;opacity:.6}",
      ".wpr-btns{display:flex;flex-wrap:wrap;gap:8px}",
      ".wpr-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:0 18px;border-radius:10px;border:1.5px solid #0a1f44;background:#0a1f44;color:#fff!important;font-weight:600;cursor:pointer;font-size:15px}",
      ".wpr-btn.ghost{background:transparent;color:#0a1f44!important}.wpr-btn.big{width:100%;min-height:52px;margin-top:14px;background:linear-gradient(135deg,#0a1f44,#1d3d7a);border-color:#c9a227;font-size:17px}",
      ".wpr-btn:disabled{opacity:.6;cursor:wait}",
      ".wpr-hp{position:absolute!important;left:-9999px!important;width:1px!important;height:1px!important;opacity:0}",
      ".wpr-out{margin-top:10px;font-size:14px;font-weight:500}.wpr-out.bad{color:#dc2626}",
      ".wpr-closed,.wpr-done{text-align:center;padding:clamp(24px,4vw,44px)}.wpr-closed h2,.wpr-done h2{margin:6px 0 8px;font-size:clamp(20px,2.2vw,26px);color:#0a1f44}",
      ".wpr-closed p,.wpr-done>p{color:#475569;max-width:52ch;margin:0 auto 14px;line-height:1.5}.wpr-lock{font-size:42px}.wpr-when{font-weight:700;color:#0a1f44!important}",
      ".wpr-tick{width:64px;height:64px;margin:0 auto;border-radius:50%;background:#16a34a;color:#fff;font-size:34px;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 6px rgba(22,163,74,.15)}",
      ".wpr-ref{display:inline-flex;flex-direction:column;padding:10px 22px;border:2px solid #c9a227;border-radius:12px;background:#fffbea;margin:4px 0 16px}.wpr-ref small{color:#6b5200;font-size:12px;text-transform:uppercase;letter-spacing:.12em}.wpr-ref b{font-size:24px;letter-spacing:.08em;color:#0a1f44}",
      ".wpr-next{text-align:left;max-width:520px;margin:0 auto 18px;padding-left:20px;color:#334155;line-height:1.55;font-size:14.5px}.wpr-next li{margin:0 0 6px}",
      ".wpr-err{color:#dc2626}",
      "@media (max-width:640px){.wpr-grid{grid-template-columns:minmax(0,1fr)}.wpr-pos{grid-template-columns:repeat(2,minmax(0,1fr))}.wpr-phrow{flex-direction:column;align-items:stretch;text-align:center}.wpr-ph{margin:0 auto}.wpr-btns{justify-content:center}.wpr-btns .wpr-btn{flex:1 1 140px}.wpr-card{border-radius:14px}}",
      "html.dark .wpr-card{background:#111827;border-color:#1f2937;box-shadow:none}html.dark .wpr-step>h2,html.dark .wpr-closed h2,html.dark .wpr-done h2,html.dark .wpr-when{color:#f1f5f9!important}",
      "html.dark .wpr-f>label,html.dark .wpr-check{color:#e5e7eb}html.dark .wpr-note,html.dark .wpr-intro,html.dark .wpr-phtxt p,html.dark .wpr-closed p,html.dark .wpr-done>p,html.dark .wpr-next{color:#cbd5e1}",
      "html.dark .wpr-form input:not([type=checkbox]),html.dark .wpr-form select{background:#0b1220;border-color:#334155;color:#f1f5f9}",
      "html.dark .wpr-form [aria-invalid=true]{background:#2a1215!important}html.dark .wpr-e,html.dark .wpr-out.bad{color:#f87171}",
      "html.dark .wpr-pb{background:#0b1220;border-color:#334155;color:#e5e7eb}html.dark .wpr-pb b{color:#e6c65a}html.dark .wpr-pb[aria-checked=true]{background:#1e3a6e}",
      "html.dark .wpr-guard{background:#2a230b;border-color:#6b5200}html.dark .wpr-ph,html.dark .wpr-tlogo:not(.on){background:#0b1220;border-color:#334155}",
      "html.dark .wpr-chip{background:#172554;border-color:#1e3a8a;color:#dbeafe}html.dark .wpr-chip.gold,html.dark .wpr-ref,html.dark .wpr-fn{background:#2a230b;border-color:#8a6d12;color:#f4e3a1}html.dark .wpr-ref b{color:#f4e3a1}",
      "html.dark .wpr-btn.ghost{color:#e6c65a!important;border-color:#c9a227}html.dark .wpr-hint{color:#94a3b8}"
    ].join("\n");
    document.head.appendChild(s);
  }
})();
