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

  // ---------------------------------------------------------------- wording (admin > Player Registration > Page text)
  var TX = {
    nav_label: "Register", kicker: "Join the league", title: "Player Registration", subtitle: "Join your team for the new season. It takes about three minutes.",
    closes_label: "Closes", left_label: "left", fee_label: "Registration fee", step_team: "Your team", team_label: "Team you are registering with", team_placeholder: "Choose your team",
    team_search: "Search teams", step_about: "About you", first_name: "First name", last_name: "Last name", dob: "Date of birth", email: "Email address",
    email_hint: "We'll email you when you are accepted.", phone: "Phone", guardian_note: "Players under 18 need a parent or guardian to agree to this registration.",
    guardian_name: "Parent / guardian full name", guardian_phone: "Parent / guardian phone",
    guardian_consent: "I am the parent or guardian and I agree to this player being registered and their photo being shown on the website.",
    step_position: "Position and shirt number", position_label: "Position", number_label: "Shirt number", number_hint: "Choose your team to see which numbers are free.",
    step_photo: "Your photo", photo_text: "Take a clear photo of your face, looking at the camera, on a plain background. It will be shown with your name on the website and team pages.",
    photo_take: "Take a photo", photo_choose: "Choose from gallery", step_confirm: "Confirm",
    consent: "My details are correct, and I agree to my name, team, position, number and photo being shown on the website.",
    review_note: "Your registration is checked by the league office before you appear on the website. Your email, phone and date of birth are never shown publicly.",
    submit: "Submit registration", done_title: "Registration sent", done_text: "Thank you, {name}. Your registration with {team} has been received.", done_ref: "Your reference",
    done_verify: "Confirm your email.", done_verify_more: "We have sent you an email with a Confirm button. It works once and only for a few days, so open it soon (check your spam folder too).",
    done_paylink: "Pay the registration fee ({fee}) from your private link.", done_paylink_more: "When you are accepted, we email you a link that only works for you. Pay with {methods}. The link stops working once you have paid or after 48 hours, so pay soon after you get it.",
    done_pay: "Pay the registration fee: {fee}.", done_check: "The league office checks your details and payment.", done_accept: "When you are accepted, we email you and you appear on your team's page.",
    closed_title: "Player registration is closed", closed_text: "Registration is not open at the moment. Please check back later or contact your team manager.",
    deadline_text: "The registration deadline has passed. Please contact your team manager or the league office.", soon_title: "Registration opens soon",
    soon_text: "Come back when registration opens.", home_button: "Back to the home page"
  };
  function T(k) { return TX[k] != null ? TX[k] : k; }
  function fill(t, v) { return String(t).replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; }); }
  var ICON = {
    clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2", lock: "M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4", tag: "M3 12V4h8l10 10-8 8zM7.5 7.5h.01",
    camera: "M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5h.01",
    check: "M5 12.5l4.5 4.5L19 7.5", chevron: "M6 9l6 6 6-6", search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
    shield: "M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5z", user: "M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM3.5 21c.8-4.3 4.2-6.5 8.5-6.5s7.7 2.2 8.5 6.5"
  };
  function icon(n, sz) {
    var NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", sz || 18); s.setAttribute("height", sz || 18); s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "2"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "wpr-i");
    p.setAttribute("d", ICON[n] || ""); s.appendChild(p); return s;
  }
  function setNavLabel(t) {
    if (!t || t === "Register") return;
    var a = document.querySelectorAll('a[href$="' + PATH + '"]');
    for (var i = 0; i < a.length; i++) if (!a[i].closest(".wpr-page") && a[i].textContent !== t && a[i].children.length === 0) a[i].textContent = t;
  }

  // ---------------------------------------------------------------- nav link: only while open
  var navCss = el("style", { "data-wcnl": "player-reg-nav" });
  navCss.textContent = 'html:not(.wcnl-reg-open) a[href$="' + PATH + '"]{display:none!important}';
  (document.head || document.documentElement).appendChild(navCss);
  function setOpen(open) { document.documentElement.classList.toggle("wcnl-reg-open", !!open); }
  var status = null, navLabel = "", navT = null;
  function navFix() { if (navLabel && navLabel !== "Register") setNavLabel(navLabel); }
  new MutationObserver(function () { if (navLabel && navLabel !== "Register" && !navT) navT = setTimeout(function () { navT = null; navFix(); }, 80); }).observe(document.documentElement, { childList: true, subtree: true });
  function loadStatus(force) {
    if (!force) {
      try { var c = JSON.parse(sessionStorage.getItem("wcnl:regStatus") || "null"); if (c && Date.now() - c.t < 120000) { navLabel = c.d.nav_label || ""; setOpen(c.d.open && (!c.d.deadline_ts || c.d.deadline_ts > Date.now() / 1000)); return Promise.resolve(c.d); } } catch (e) {}
    }
    return req("/player_register.php?action=status").then(function (d) {
      status = d; if (d.texts) for (var k in d.texts) TX[k] = d.texts[k];
      if (d.currency && W.setCurrency) W.setCurrency(d.currency);
      navLabel = T("nav_label"); setOpen(d.open); navFix();
      try { sessionStorage.setItem("wcnl:regStatus", JSON.stringify({ t: Date.now(), d: { open: d.open, deadline_ts: d.deadline_ts, nav_label: navLabel } })); } catch (e) {}
      return d;
    });
  }
  loadStatus(false).catch(function () {});

  // ---------------------------------------------------------------- page
  W.renderPlayerRegPage = function (node) {
    if (!node) return;
    css();
    document.title = T("title") + " | " + siteName();
    node.innerHTML = "";
    var body = el("div", { class: "wpr-body" }, [el("div", { class: "wpr-load" }, [el("span", { class: "wpr-spin" }), "Loading registration…"])]);
    var sub = el("p", { text: T("subtitle") });
    var h1 = el("h1", { class: "text-4xl font-bold", text: T("title") });
    var head = el("div", {}, [h1, sub]);
    node.appendChild(el("div", { class: "wpr-page container mx-auto px-4 pt-24 pb-16" }, [head, body]));
    loadStatus(true).then(function (d) {
      body.innerHTML = "";
      h1.textContent = T("title"); sub.textContent = T("subtitle"); document.title = T("title") + " | " + siteName();
      setTimeout(function () { h1.setAttribute("data-kicker", T("kicker")); }, 60);
      if (!d.open) return closed(body, d);
      form(body, d);
    }).catch(function (e) { body.innerHTML = ""; body.appendChild(el("div", { class: "wpr-card wpr-err", text: e.message })); });
  };

  function closed(box, d) {
    var title = d.reason === "not_yet" ? T("soon_title") : T("closed_title");
    var msg = d.closed_message || (d.reason === "deadline" ? T("deadline_text") : d.reason === "not_yet" ? T("soon_text") : T("closed_text"));
    box.appendChild(el("div", { class: "wpr-card wpr-closed" }, [
      el("div", { class: "wpr-lock", "aria-hidden": "true" }, [icon(d.reason === "not_yet" ? "clock" : "lock", 30)]),
      el("h2", { text: title }),
      d.reason === "not_yet" && d.opens_ts ? el("p", { class: "wpr-when", text: "Opens " + fmtDate(d.opens_ts) }) : null,
      el("p", { text: msg }),
      el("a", { class: "wpr-btn", href: (window.__WCNL_BASENAME || "") + "/", text: T("home_button") })
    ]));
  }

  function form(box, d) {
    var KEY = "wcnl:regDraft", draft = {};
    try { draft = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}
    try { var qTeam = new URLSearchParams(location.search).get("team"); if (qTeam && /^\d+$/.test(qTeam)) draft.team_id = qTeam; } catch (e) {} // Update 81: ?team=<id> from the coach portal's "Add a player" link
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
      d.deadline_ts ? el("div", { class: "wpr-chip" }, [icon("clock", 16), T("closes_label") + " " + fmtDate(d.deadline_ts) + " · ", el("b", { text: left(d.deadline_ts, d.now_ts) + " " + T("left_label") })]) : null,
      d.fee ? el("div", { class: "wpr-chip gold" }, [icon("tag", 16), T("fee_label") + ": " + (W.money ? W.money(d.fee) : d.fee), W.moneyLocal && W.moneyLocal(d.fee) ? el("span", { class: "wpr-loc", text: "(" + W.moneyLocal(d.fee) + ")" }) : null]) : null,
      d.intro ? el("p", { class: "wpr-intro", text: d.intro }) : null
    ]);

    // 1 team: custom picker with logos and search
    var teamVal = draft.team_id && (d.teams || []).some(function (t) { return String(t.id) === String(draft.team_id) && !t.full; }) ? String(draft.team_id) : "";
    var pickBtn = el("button", { type: "button", id: "wpr-team_id", class: "wpr-pick", "aria-haspopup": "listbox", "aria-expanded": "false" });
    var tSearch = el("input", { type: "search", class: "wpr-tsearch", placeholder: T("team_search"), "aria-label": T("team_search"), autocomplete: "off", "data-wcnl-nosuggest": "1" });
    var tList = el("ul", { class: "wpr-tlist", role: "listbox", "aria-label": T("team_label") });
    var panel = el("div", { class: "wpr-panel", hidden: "" }, [el("div", { class: "wpr-tsw" }, [icon("search", 16), tSearch]), tList]);
    var picker = el("div", { class: "wpr-picker" }, [pickBtn, panel]);
    fields.team_id = { get value() { return teamVal; }, setAttribute: function (k, v) { pickBtn.setAttribute(k, v); } };
    function teamLogo(t, cls) {
      var b = el("span", { class: "wpr-tl " + (cls || ""), "aria-hidden": "true" });
      if (t.logo) { var im = el("img", { src: logoUrl(t.logo), alt: "", loading: "lazy" }); im.onerror = function () { im.remove(); b.textContent = ini(t.name); b.classList.remove("img"); }; b.classList.add("img"); b.appendChild(im); }
      else b.textContent = ini(t.name);
      return b;
    }
    function curTeam() { return (d.teams || []).filter(function (x) { return String(x.id) === teamVal; })[0]; }
    function drawBtn() {
      var t = curTeam(); pickBtn.innerHTML = "";
      pickBtn.appendChild(t ? teamLogo(t, "big") : el("span", { class: "wpr-tl big none", "aria-hidden": "true" }, [icon("shield", 20)]));
      pickBtn.appendChild(el("span", { class: "wpr-pv" + (t ? "" : " ph"), text: t ? t.name : T("team_placeholder") }));
      pickBtn.appendChild(el("span", { class: "wpr-chev", "aria-hidden": "true" }, [icon("chevron", 18)]));
    }
    var active = -1, shown = [];
    function drawList() {
      var q = tSearch.value.trim().toLowerCase(); tList.innerHTML = "";
      shown = (d.teams || []).filter(function (t) { return !q || t.name.toLowerCase().indexOf(q) >= 0; });
      if (!shown.length) { tList.appendChild(el("li", { class: "wpr-tnone", text: "No team matches “" + tSearch.value + "”" })); return; }
      shown.forEach(function (t, i) {
        var li = el("li", { role: "option", id: "wpr-opt-" + t.id, class: "wpr-opt" + (i === active ? " act" : "") + (t.full ? " full" : ""), "aria-selected": String(String(t.id) === teamVal), "aria-disabled": t.full ? "true" : null,
          onmousedown: function (e) { e.preventDefault(); }, onclick: function () { choose(t); } }, [teamLogo(t), el("span", { class: "wpr-on", text: t.name }), t.full ? el("small", { text: "Squad full" }) : null,
          String(t.id) === teamVal ? el("span", { class: "wpr-ok", "aria-hidden": "true" }, [icon("check", 16)]) : null]);
        tList.appendChild(li);
      });
    }
    function openP() { panel.hidden = false; pickBtn.setAttribute("aria-expanded", "true"); tSearch.value = ""; active = Math.max(0, (d.teams || []).map(function (t) { return String(t.id); }).indexOf(teamVal)); drawList(); setTimeout(function () { tSearch.focus(); var a = tList.querySelector(".act"); if (a) a.scrollIntoView({ block: "nearest" }); }, 10); document.addEventListener("mousedown", outside); }
    function closeP(focusBtn) { panel.hidden = true; pickBtn.setAttribute("aria-expanded", "false"); document.removeEventListener("mousedown", outside); if (focusBtn) pickBtn.focus(); }
    function outside(e) { if (!picker.contains(e.target)) closeP(false); }
    function choose(t) { if (t.full) return; teamVal = String(t.id); closeP(true); drawBtn(); err("team_id", ""); loadTaken(); save(); }
    pickBtn.addEventListener("click", function () { panel.hidden ? openP() : closeP(false); });
    pickBtn.addEventListener("keydown", function (e) { if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") { e.preventDefault(); openP(); } });
    tSearch.addEventListener("input", function () { active = 0; drawList(); });
    tSearch.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); active = Math.max(0, Math.min(shown.length - 1, active + (e.key === "ArrowDown" ? 1 : -1))); drawList(); var a = tList.querySelector(".act"); if (a) { a.scrollIntoView({ block: "nearest" }); tSearch.setAttribute("aria-activedescendant", a.id); } }
      else if (e.key === "Enter") { e.preventDefault(); if (shown[active]) choose(shown[active]); }
      else if (e.key === "Escape") { e.preventDefault(); closeP(true); }
      else if (e.key === "Tab") closeP(false);
    });
    drawBtn();
    var s1 = step(1, T("step_team"), [el("div", { class: "wpr-f" }, [el("label", { for: "wpr-team_id", text: T("team_label") }), picker, el("span", { class: "wpr-e", "data-err": "team_id", hidden: "" })])]);

    // 2 about you
    var today = new Date(); var maxD = today.toISOString().slice(0, 10);
    var dob = input("dob", { type: "date", max: maxD, min: "1950-01-01", required: "" });
    var gBox = el("div", { class: "wpr-guard", hidden: "" }, [
      el("p", { class: "wpr-note", text: T("guardian_note") }),
      el("div", { class: "wpr-grid" }, [
        field("guardian_name", T("guardian_name"), input("guardian_name", { type: "text", autocomplete: "off", maxlength: "40" })),
        field("guardian_phone", T("guardian_phone"), input("guardian_phone", { type: "tel", inputmode: "tel", maxlength: "20", placeholder: "07xx xxx xxx" }))
      ]),
      el("label", { class: "wpr-check" }, [input("guardian_consent", { type: "checkbox" }), el("span", { text: T("guardian_consent") })]),
      el("span", { class: "wpr-e", "data-err": "guardian_consent", hidden: "" })
    ]);
    var ageOut = el("small", { class: "wpr-hint" });
    function ageCheck() {
      var a = age(dob.value); ageOut.textContent = a != null && a >= 0 ? "Age: " + a : "";
      gBox.hidden = !(a != null && a < 18);
    }
    dob.addEventListener("input", ageCheck); dob.addEventListener("change", ageCheck);
    var s2 = step(2, T("step_about"), [
      el("div", { class: "wpr-grid" }, [
        field("first_name", T("first_name"), input("first_name", { type: "text", autocomplete: "given-name", maxlength: "40", required: "" })),
        field("last_name", T("last_name"), input("last_name", { type: "text", autocomplete: "family-name", maxlength: "40", required: "" })),
        el("div", { class: "wpr-f" }, [el("label", { for: "wpr-dob", text: T("dob") }), dob, ageOut, el("span", { class: "wpr-e", "data-err": "dob", hidden: "" })]),
        field("email", T("email"), input("email", { type: "email", autocomplete: "email", maxlength: "190", required: "", placeholder: "you@example.com" }), T("email_hint")),
        d.show_phone === false ? null : field("phone", T("phone") + (d.phone_required ? "" : " (optional)"), input("phone", { type: "tel", autocomplete: "tel", inputmode: "tel", maxlength: "20", placeholder: "07xx xxx xxx" }))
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
      if (!teamVal) { takenBox.appendChild(el("small", { class: "wpr-hint", text: T("number_hint") })); return; }
      var free = []; for (var i = 1; i <= 99 && free.length < 8; i++) if (taken.indexOf(i) < 0) free.push(i);
      takenBox.appendChild(el("small", { class: "wpr-hint", text: taken.length ? "Taken in this team: " + taken.join(", ") : "All numbers are free in this team." }));
      var fr = el("div", { class: "wpr-free" }, [el("small", { text: "Free:" })]);
      free.forEach(function (n) { fr.appendChild(el("button", { type: "button", class: "wpr-fn", text: String(n), onclick: function () { num.value = n; numCheck(); save(); } })); });
      takenBox.appendChild(fr);
    }
    function loadTaken() {
      taken = []; drawTaken(); if (!teamVal) return;
      req("/player_register.php?action=numbers&team_id=" + encodeURIComponent(teamVal)).then(function (t) { taken = t || []; drawTaken(); numCheck(); }).catch(function () {});
    }
    var s3 = step(3, T("step_position"), [
      el("div", { class: "wpr-f" }, [el("label", { text: T("position_label") }), posBtns, el("span", { class: "wpr-e", "data-err": "position", hidden: "" })]),
      el("div", { class: "wpr-f" }, [el("label", { for: "wpr-number", text: T("number_label") }), num, takenBox, el("span", { class: "wpr-e", "data-err": "number", hidden: "" })])
    ]);

    // 4 photo
    var prev = el("div", { class: "wpr-ph", "aria-live": "polite" }, [el("span", { class: "wpr-ph0", "aria-hidden": "true" }, [icon("user", 44)])]);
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
    var s4 = step(4, T("step_photo"), [
      el("div", { class: "wpr-phrow" }, [prev, el("div", { class: "wpr-phtxt" }, [
        el("p", { text: T("photo_text") }),
        el("div", { class: "wpr-btns" }, [
          el("button", { type: "button", class: "wpr-btn", onclick: function () { pick(true); } }, [icon("camera", 18), T("photo_take")]),
          el("button", { type: "button", class: "wpr-btn ghost", onclick: function () { pick(false); } }, [icon("image", 18), T("photo_choose")])
        ]),
        el("span", { class: "wpr-e", "data-err": "photo", hidden: "" })
      ])])
    ]);

    // 5 confirm
    var hp = el("input", { type: "text", name: "website", tabindex: "-1", autocomplete: "off", class: "wpr-hp", "aria-hidden": "true" });
    var sendBtn = el("button", { type: "submit", class: "wpr-btn big", text: T("submit") });
    var out = el("div", { class: "wpr-out", role: "status", "aria-live": "polite" });
    var s5 = step(5, T("step_confirm"), [
      el("label", { class: "wpr-check" }, [input("consent", { type: "checkbox" }), el("span", { text: T("consent") })]),
      el("span", { class: "wpr-e", "data-err": "consent", hidden: "" }),
      el("p", { class: "wpr-note", text: T("review_note") }),
      hp, sendBtn, out
    ]);

    var f = el("form", { class: "wpr-form", novalidate: "" }, [top, s1, s2, s3, s4, s5]);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      out.textContent = ""; out.className = "wpr-out";
      var a = age(dob.value), minor = a != null && a < 18;
      var body = { team_id: +teamVal || 0, first_name: fields.first_name.value.trim(), last_name: fields.last_name.value.trim(), dob: dob.value,
        email: fields.email.value.trim(), phone: fields.phone ? fields.phone.value.trim() : "", position: pos, number: +num.value || 0, photo: photo,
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
      if (d.show_phone !== false && d.phone_required && body.phone.replace(/\D/g, "").length < 7) errs.phone = "Enter your phone number";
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
        sendBtn.disabled = false; sendBtn.textContent = T("submit");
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
    ageCheck(); drawTaken(); if (teamVal) loadTaken();
  }

  function done(box, r, d) {
    box.innerHTML = "";
    var p = r.payment;
    box.appendChild(el("div", { class: "wpr-card wpr-done" }, [
      el("div", { class: "wpr-tick", "aria-hidden": "true" }, [icon("check", 34)]),
      el("h2", { text: T("done_title") }),
      el("p", { text: fill(T("done_text"), { name: r.name, team: r.team }) }),
      el("div", { class: "wpr-ref" }, [el("small", { text: T("done_ref") }), el("b", { text: r.ref })]),
      el("ol", { class: "wpr-next" }, [
        r.verify_email ? el("li", {}, [el("b", { text: T("done_verify") + " " }), T("done_verify_more")]) : null,
        p && p.online && p.online.length ? el("li", {}, [el("b", { text: fill(T("done_paylink"), { fee: (W.money ? W.money(p.amount) : p.amount_text) }) + " " }), fill(T("done_paylink_more"), { methods: p.online.join(", ") })]) :
        p ? el("li", {}, [el("b", { text: fill(T("done_pay"), { fee: (W.money ? W.money(p.amount) : p.amount_text) + (W.moneyLocal && W.moneyLocal(p.amount) ? " (" + W.moneyLocal(p.amount) + ")" : "") }) + " " }), p.instructions || "Your team manager or the league office will tell you how to pay.", " Use your reference ", el("b", { text: r.ref }), " when you pay."]) : null,
        el("li", { text: T("done_check") }),
        el("li", { text: T("done_accept") })
      ]),
      el("a", { class: "wpr-btn", href: (window.__WCNL_BASENAME || "") + "/", text: T("home_button") })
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
      ".wpr-i{flex:none;vertical-align:middle}.wpr-chip .wpr-i{margin-right:2px;opacity:.85}.wpr-loc{opacity:.8;font-weight:500;margin-left:4px}",
      ".wpr-picker{position:relative}",
      ".wpr-pick{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:6px 12px 6px 8px;border:1px solid #cbd5e1;border-radius:12px;background:#fff;color:#0f172a;cursor:pointer;text-align:left;font-size:16px}",
      ".wpr-pick:focus-visible,.wpr-pick[aria-expanded=true]{outline:2px solid #c9a227;outline-offset:1px;border-color:#c9a227}.wpr-pick[aria-invalid=true]{border-color:#dc2626;background:#fef2f2}",
      ".wpr-pv{flex:1;min-width:0;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wpr-pv.ph{font-weight:400;color:#64748b}.wpr-chev{display:flex;color:#64748b;transition:transform .2s}.wpr-pick[aria-expanded=true] .wpr-chev{transform:rotate(180deg)}",
      ".wpr-tl{flex:none;width:30px;height:30px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;overflow:hidden;font-size:11px;font-weight:700;letter-spacing:.02em;background:linear-gradient(135deg,#0a1f44,#1d3d7a);color:#e6c65a;box-shadow:0 0 0 1px rgba(201,162,39,.55)}",
      ".wpr-tl.img{background:#fff}.wpr-tl img{width:84%;height:84%;object-fit:contain}.wpr-tl.big{width:42px;height:42px;font-size:14px}.wpr-tl.none{background:#f1f5f9;color:#94a3b8;box-shadow:inset 0 0 0 1px #cbd5e1}",
      ".wpr-panel{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:40;background:#fff;border:1px solid #c9a227;border-radius:12px;box-shadow:0 18px 40px rgba(10,31,68,.18);overflow:hidden}.wpr-panel[hidden]{display:none}",
      ".wpr-tsw{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#64748b}.wpr-form .wpr-tsw input.wpr-tsearch{border:0;height:38px;padding:0;outline:none;background:transparent}",
      ".wpr-tlist{list-style:none;margin:0;padding:6px;max-height:min(340px,calc(var(--wvh,1vh)*50));overflow:auto}",
      ".wpr-opt{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;cursor:pointer;font-size:15px;color:#0f172a}.wpr-opt.act,.wpr-opt:hover{background:#f1f5f9}.wpr-opt[aria-selected=true]{font-weight:700}",
      ".wpr-on{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wpr-opt small{color:#b45309;font-size:12px}.wpr-opt.full{opacity:.5;cursor:not-allowed}.wpr-ok{display:flex;color:#16a34a}.wpr-tnone{padding:14px;color:#64748b;font-size:14px}",
      ".wpr-btn .wpr-i{margin-right:2px}",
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
      ".wpr-ph.on{border:2px solid #c9a227}.wpr-ph img{width:100%;height:100%;object-fit:cover}.wpr-ph0{display:flex;color:#94a3b8}",
      ".wpr-btns{display:flex;flex-wrap:wrap;gap:8px}",
      ".wpr-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:0 18px;border-radius:10px;border:1.5px solid #0a1f44;background:#0a1f44;color:#fff!important;font-weight:600;cursor:pointer;font-size:15px}",
      ".wpr-btn.ghost{background:transparent;color:#0a1f44!important}.wpr-btn.big{width:100%;min-height:52px;margin-top:14px;background:linear-gradient(135deg,#0a1f44,#1d3d7a);border-color:#c9a227;font-size:17px}",
      ".wpr-btn:disabled{opacity:.6;cursor:wait}",
      ".wpr-hp{position:absolute!important;left:-9999px!important;width:1px!important;height:1px!important;opacity:0}",
      ".wpr-out{margin-top:10px;font-size:14px;font-weight:500}.wpr-out.bad{color:#dc2626}",
      ".wpr-closed,.wpr-done{text-align:center;padding:clamp(24px,4vw,44px)}.wpr-closed h2,.wpr-done h2{margin:6px 0 8px;font-size:clamp(20px,2.2vw,26px);color:#0a1f44}",
      ".wpr-closed p,.wpr-done>p{color:#475569;max-width:52ch;margin:0 auto 14px;line-height:1.5}.wpr-lock{width:64px;height:64px;margin:0 auto;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#0a1f44;color:#e6c65a;border:2px solid #c9a227}.wpr-when{font-weight:700;color:#0a1f44!important}",
      ".wpr-tick{width:64px;height:64px;margin:0 auto;border-radius:50%;background:#16a34a;color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 6px rgba(22,163,74,.15)}",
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
      "html.dark .wpr-pick,html.dark .wpr-panel{background:#0b1220;border-color:#334155;color:#f1f5f9}html.dark .wpr-panel{border-color:#8a6d12}html.dark .wpr-opt{color:#e5e7eb}html.dark .wpr-opt.act,html.dark .wpr-opt:hover{background:#1e293b}html.dark .wpr-tsw{border-color:#1f2937}html.dark .wpr-tl.img{background:#f8fafc}html.dark .wpr-tl.none{background:#1e293b;box-shadow:inset 0 0 0 1px #334155}",
      "html.dark .wpr-btn.ghost{color:#e6c65a!important;border-color:#c9a227}html.dark .wpr-hint{color:#94a3b8}"
    ].join("\n");
    document.head.appendChild(s);
  }
})();
