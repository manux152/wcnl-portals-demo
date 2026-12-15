/*!
 * WCNL admin: AI Settings (added 2026-12-15, Update 59). Route /ai-settings (section "settings").
 * One place to set up AI: a Free tier slot (Google Gemini / Groq / OpenRouter free models) and a Paid slot
 * (OpenAI / Anthropic Claude / Gemini paid / any OpenAI-compatible server), which one is used
 * (off, free only, paid only, free then paid, paid then free), daily limits, which features may use AI
 * (admin writing tools, coach portal, website assistant), test buttons, model lists and usage.
 * API: api/ai_settings.php. Keys are saved on the server and never shown again (only masked).
 */
(function () {
  var API = "/api/ai_settings.php";
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function call(qs, body) {
    return fetch(API + "?" + qs, { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) { var e = new Error(j.message || "Request failed (" + r.status + ")"); e.data = j; throw e; } return j; }); });
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function toast(t, kind) {
    var n = document.getElementById("wai-toast") || document.body.appendChild(el("div", { id: "wai-toast", role: "status" }));
    n.textContent = t; n.className = "show" + (kind ? " " + kind : ""); clearTimeout(n._t); n._t = setTimeout(function () { n.className = ""; }, 3000);
  }
  function sw(on, label, onchange) {
    var i = el("input", { type: "checkbox", role: "switch", "aria-label": label }); i.checked = !!on;
    i.addEventListener("change", function () { onchange(i.checked); });
    return el("label", { class: "wai-sw" }, [i, el("span", { class: "tr" })]);
  }
  var ICON = {
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>',
    gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v9H5v-9M7.5 8a2.5 2.5 0 010-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 010 5"/></svg>',
    card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>'
  };
  var MODES = [
    ["off", "Off", "No AI is used anywhere."],
    ["free", "Free only", "Uses the free tier. When its daily limit is reached, AI stops until tomorrow."],
    ["paid", "Paid only", "Uses the paid provider for everything."],
    ["free_then_paid", "Free first, paid as backup", "Recommended: free tier first; the paid provider only when free fails or hits its limit."],
    ["paid_then_free", "Paid first, free as backup", "Best quality first; the free tier keeps things working if the paid key fails."]
  ];

  var D = null, S = null, keys = { free: null, paid: null }, root = null, dirty = false;
  function prov(k) { for (var i = 0; i < D.providers.length; i++) if (D.providers[i].key === k) return D.providers[i]; return null; }

  function load() {
    root.innerHTML = ""; root.appendChild(el("p", { class: "wa-muted", text: "Loading…" }));
    call("action=get").then(function (j) { D = j.data; S = JSON.parse(JSON.stringify(D.settings)); keys = { free: null, paid: null }; dirty = false; draw(); })
      .catch(function (e) { root.innerHTML = ""; root.appendChild(el("p", { class: "wai-err", text: e.message })); });
  }
  function body() {
    var b = { mode: S.mode, features: S.features, limits: S.limits, free: S.free, paid: S.paid, max_tokens: S.max_tokens, assistant_note: S.assistant_note };
    if (keys.free !== null) b.key_free = keys.free;
    if (keys.paid !== null) b.key_paid = keys.paid;
    return b;
  }
  function save(quiet) {
    return call("action=save", body()).then(function (j) {
      D.settings = j.data; S = JSON.parse(JSON.stringify(j.data)); keys = { free: null, paid: null }; dirty = false;
      if (!quiet) toast("AI settings saved"); draw(); return j;
    }).catch(function (e) { toast(e.message, "err"); throw e; });
  }
  function mark() { dirty = true; var b = root.querySelector(".wai-savebar"); if (b) b.classList.add("show"); }

  function top() {
    var on = S.mode !== "off";
    var mode = MODES.filter(function (m) { return m[0] === S.mode; })[0] || MODES[0];
    var head = el("div", { class: "wai-hero" + (on ? "" : " off") }, [
      el("span", { class: "wai-hico", html: ICON.spark }),
      el("div", { class: "wai-htx" }, [el("h1", { text: "AI Settings" }),
        el("p", { text: "Set up AI once and every AI feature uses it: the free tier, a paid provider, or both with automatic backup." })]),
      el("span", { class: "wai-pill" + (on ? " on" : ""), text: on ? "On: " + mode[1] : "AI is off" })
    ]);
    var seg = el("div", { class: "wai-modes", role: "radiogroup", "aria-label": "Which AI to use" }, MODES.map(function (m) {
      var b = el("button", { type: "button", role: "radio", "aria-checked": String(S.mode === m[0]), class: "wai-mode" + (S.mode === m[0] ? " sel" : "") + (m[0] === "free_then_paid" ? " rec" : ""),
        onclick: function () { S.mode = m[0]; mark(); draw(); } }, [el("b", { text: m[1] }), el("span", { text: m[2] })]);
      return b;
    }));
    var warn = null;
    if (on) {
      var need = S.mode === "free" ? ["free"] : S.mode === "paid" ? ["paid"] : ["free", "paid"];
      var missing = need.filter(function (s) { return !S.has_key[s] && !keys[s]; });
      if (missing.length) warn = el("p", { class: "wai-warn", text: "Add an API key for the " + missing.map(function (s) { return s === "free" ? "Free tier" : "Paid"; }).join(" and ") + " below, or AI requests will fail." });
    }
    return el("div", {}, [head, el("section", { class: "wai-card" }, [el("h2", { text: "Which AI to use" }), seg, warn])]);
  }

  function slotCard(slot) {
    var c = S[slot], p = prov(c.provider) || D.providers[0], free = slot === "free";
    var opts = D.providers.filter(function (x) { return free ? x.tier !== "paid" : true; });
    var sel = el("select", { class: "wai-in", "aria-label": (free ? "Free" : "Paid") + " provider" }, opts.map(function (x) {
      var o = el("option", { value: x.key, text: x.name }); if (x.key === c.provider) o.selected = true; return o; }));
    sel.addEventListener("change", function () { c.provider = sel.value; var np = prov(sel.value); c.model = np.default_model; c.base_url = ""; keys[slot] = keys[slot] === null ? null : keys[slot]; mark(); draw(); });

    var saved = slot === "free" ? S.key_free : S.key_paid;
    var keyIn = el("input", { class: "wai-in mono", type: "password", autocomplete: "off", spellcheck: "false", "data-wcnl-nosuggest": "1",
      placeholder: saved ? "Saved (" + saved + "). Type to replace" : "Paste your API key", "aria-label": (free ? "Free" : "Paid") + " API key" });
    if (keys[slot]) keyIn.value = keys[slot];
    keyIn.addEventListener("input", function () { keys[slot] = keyIn.value.trim() || null; mark(); });
    var showBtn = el("button", { type: "button", class: "wa-btn sm", text: "Show", onclick: function () { keyIn.type = keyIn.type === "password" ? "text" : "password"; showBtn.textContent = keyIn.type === "password" ? "Show" : "Hide"; } });
    var keyRow = el("div", { class: "wai-row" }, [keyIn, showBtn,
      saved ? el("button", { type: "button", class: "wa-btn sm danger", text: "Remove key", onclick: function () { if (!confirmSoft("Remove the saved " + (free ? "free" : "paid") + " key?")) return; keys[slot] = ""; save(); } }) : null]);

    var dl = el("datalist", { id: "wai-models-" + slot }, (p.models || []).map(function (m) { return el("option", { value: m }); }));
    var modelIn = el("input", { class: "wai-in mono", list: "wai-models-" + slot, value: c.model || "", "aria-label": "Model", "data-wcnl-nosuggest": "1", placeholder: p.default_model || "model name" });
    modelIn.addEventListener("input", function () { c.model = modelIn.value.trim(); mark(); });
    var loadBtn = el("button", { type: "button", class: "wa-btn sm", text: "Load models", title: "Ask the provider which models this key can use", onclick: function () {
      withSaved(loadBtn, "Loading…", function () { return call("action=models", { slot: slot }).then(function (j) {
        dl.innerHTML = ""; j.models.forEach(function (m) { dl.appendChild(el("option", { value: m })); });
        toast(j.models.length + " models found. Click the model box to pick one.");
        modelIn.focus();
      }); });
    } });

    var baseRow = c.provider === "custom" ? el("label", { class: "wai-f" }, [el("span", { text: "Server address (OpenAI-compatible, https)" }),
      (function () { var i = el("input", { class: "wai-in mono", value: c.base_url || "", placeholder: "https://example.com/v1", "data-wcnl-nosuggest": "1" });
        i.addEventListener("input", function () { c.base_url = i.value.trim(); mark(); }); return i; })()]) : null;

    var limIn = el("input", { class: "wai-in sm", type: "number", min: "0", max: "100000", value: String(S.limits[slot + "_daily"]), "aria-label": "Daily limit" });
    limIn.addEventListener("input", function () { S.limits[slot + "_daily"] = parseInt(limIn.value, 10) || 0; mark(); });
    var used = (D.usage.today || {})[slot] || 0;

    var tr = testRes[slot] || {}, result = el("div", { class: "wai-result" + (tr.cls ? " " + tr.cls : ""), "aria-live": "polite", text: tr.text || "" });
    var testBtn = el("button", { type: "button", class: "wa-btn wa-primary", text: "Save and test", onclick: function () {
      setRes(slot, "", "");
      withSaved(testBtn, "Testing…", function () { return call("action=test", { slot: slot }).then(function (j) {
        setRes(slot, "ok", "Connected to " + (prov(j.provider) || {}).name + " (" + j.model + ") in " + (j.ms / 1000).toFixed(1) + "s. Reply: “" + j.reply + "”");
      }).catch(function (e) { setRes(slot, "err", e.message); }); });
    } });

    var note = free
      ? "Free keys cost nothing but have limits per minute and per day set by the provider. On free plans the provider may use prompts to improve its products, so don't send private information."
      : "Charged by the provider for each use (usually a fraction of a cent per answer). Set a spending limit in the provider's billing page too; the daily limit here stops surprise bills.";
    return el("section", { class: "wai-card wai-slot " + slot }, [
      el("div", { class: "wai-sh" }, [el("span", { class: "wai-sico", html: free ? ICON.gift : ICON.card }),
        el("div", {}, [el("h2", { text: free ? "Free tier" : "Paid" }), el("p", { class: "wai-sub", text: free ? "No card needed. Good for everyday use." : "Better quality and higher limits. Pay as you go." })]),
        el("span", { class: "wai-tag " + slot, text: S.has_key[slot] ? "Key saved" : "No key yet" })]),
      el("label", { class: "wai-f" }, [el("span", { text: "Provider" }), sel]),
      p.key_url ? el("p", { class: "wai-help" }, ["Get a key: ", el("a", { href: p.key_url, target: "_blank", rel: "noopener", text: p.key_url.replace(/^https:\/\//, "").split("/")[0] })]) : null,
      el("div", { class: "wai-f" }, [el("span", { html: ICON.lock + " API key" }), keyRow]),
      baseRow,
      el("div", { class: "wai-f" }, [el("span", { text: "Model" }), el("div", { class: "wai-row" }, [modelIn, loadBtn]), dl]),
      el("div", { class: "wai-f" }, [el("span", { text: "Daily limit (requests)" }), el("div", { class: "wai-row" }, [limIn, el("small", { class: "wai-used", text: used + " used today" + (S.limits[slot + "_daily"] ? "" : " · 0 = never use") })])]),
      el("p", { class: "wai-note", text: note }),
      el("div", { class: "wai-acts" }, [testBtn]), result
    ]);
  }
  var testRes = { free: null, paid: null }, tryRes = null;
  function setRes(slot, cls, text) {   // the page may have been redrawn by a save, so write to the live element
    testRes[slot] = { cls: cls, text: text }; if (cls) refreshUsage();
    var n = root && root.querySelector(".wai-slot." + slot + " .wai-result"); if (n) { n.className = "wai-result" + (cls ? " " + cls : ""); n.textContent = text; }
  }
  function refreshUsage() {
    call("action=get").then(function (j) { D.usage = j.data.usage; var o = root.querySelector(".wai-usage"); if (o) o.parentNode.replaceChild(usageCard(), o); }).catch(function () {});
  }
  function confirmSoft(msg) { return window.confirm ? window.confirm(msg) : true; }
  function withSaved(btn, busy, fn) {
    var t = btn.textContent; btn.disabled = true; btn.textContent = busy;
    var go = dirty ? save(true) : Promise.resolve();
    return go.then(fn).catch(function (e) { if (e && e.message) toast(e.message, "err"); })
      .then(function () { var b2 = document.body.contains(btn) ? btn : null; if (b2) { b2.disabled = false; b2.textContent = t; } });
  }

  function featureCard() {
    var list = el("ul", { class: "wai-feats" }, D.features.map(function (f) {
      var li = el("li", {}, [el("div", {}, [el("b", { text: f.name }), el("span", { text: f.description })]),
        sw(S.features[f.key], f.name, function (v) { S.features[f.key] = v; mark(); draw(); })]);
      return li;
    }));
    var extra = null;
    if (S.features.assistant) {
      var vh = el("input", { class: "wai-in sm", type: "number", min: "1", max: "200", value: String(S.limits.visitor_hourly), "aria-label": "Questions per visitor per hour" });
      vh.addEventListener("input", function () { S.limits.visitor_hourly = parseInt(vh.value, 10) || 10; mark(); });
      var ta = el("textarea", { class: "wai-in", rows: "3", maxlength: "1500", placeholder: "Optional, e.g. Always answer in English and Swahili. Registration questions go to the Register page.", "data-wcnl-nosuggest": "1" });
      ta.value = S.assistant_note || ""; ta.addEventListener("input", function () { S.assistant_note = ta.value; mark(); });
      extra = el("div", { class: "wai-asst" }, [
        el("p", { class: "wai-help", text: "The assistant still answers from the league data first (free). Only questions it can't answer go to the AI, together with a short summary of tables, fixtures, results, top scorers, news and your FAQ." }),
        el("label", { class: "wai-f inline" }, [el("span", { text: "Questions per visitor per hour" }), vh]),
        el("label", { class: "wai-f" }, [el("span", { text: "Extra instructions for the assistant" }), ta])]);
    }
    return el("section", { class: "wai-card" }, [el("h2", { text: "Where AI is used" }), list, extra]);
  }

  function usageCard() {
    var u = D.usage, t = u.today || {};
    var days = {}; (u.week || []).forEach(function (r) { var d = days[r.day] = days[r.day] || { free: 0, paid: 0 }; d[r.slot] = (d[r.slot] || 0) + (+r.ok || 0); });
    var keysD = []; for (var i = 6; i >= 0; i--) { var dt = new Date(Date.now() - i * 864e5); keysD.push(dt.toISOString().slice(0, 10)); }
    var mx = 1; keysD.forEach(function (k) { var d = days[k] || {}; mx = Math.max(mx, (d.free || 0) + (d.paid || 0)); });
    var bars = el("div", { class: "wai-bars", role: "img", "aria-label": "Requests in the last 7 days" }, keysD.map(function (k) {
      var d = days[k] || {}, f = d.free || 0, p = d.paid || 0;
      return el("div", { class: "wai-bar", title: k + ": " + f + " free, " + p + " paid" }, [
        el("div", { class: "stk" }, [el("i", { class: "p", style: "height:" + (p / mx * 100) + "%" }), el("i", { class: "f", style: "height:" + (f / mx * 100) + "%" })]),
        el("small", { text: new Date(k + "T12:00:00").toLocaleDateString(undefined, { weekday: "short" }) })]);
    }));
    var errs = (u.recent_errors || []).length ? el("details", { class: "wai-errs" }, [el("summary", { text: "Recent problems (" + u.recent_errors.length + ")" }),
      el("ul", {}, u.recent_errors.map(function (e) { return el("li", {}, [el("b", { text: (e.slot === "paid" ? "Paid" : "Free") + " · " + e.feature + " · " }), e.error || "Failed", el("small", { text: " " + e.created_at })]); }))]) : null;
    return el("section", { class: "wai-card wai-usage" }, [el("h2", { text: "Usage" }),
      el("div", { class: "wai-stats" }, [
        el("div", {}, [el("b", { text: String(t.free || 0) }), el("span", { text: "free today" })]),
        el("div", {}, [el("b", { text: String(t.paid || 0) }), el("span", { text: "paid today" })]),
        el("div", {}, [el("b", { text: String(t.failed || 0) }), el("span", { text: "failed today" })])]),
      bars, el("p", { class: "wai-legend" }, [el("i", { class: "f" }), " Free  ", el("i", { class: "p" }), " Paid"]), errs]);
  }

  var tryPrompt = "", tryKind = "article";
  function tryCard() {
    var ta = el("textarea", { class: "wai-in wai-try", rows: "3", placeholder: "e.g. Riverside beat Lakeside 2-1 on Saturday with a late winner. Write a short match report.", "data-wcnl-nosuggest": "1" });
    ta.value = tryPrompt; ta.addEventListener("input", function () { tryPrompt = ta.value; });
    var kind = el("select", { class: "wai-in sm", "aria-label": "What to write" }, [["article", "Article"], ["title", "Headline"], ["excerpt", "Summary"], ["improve", "Improve my text"]].map(function (k) { return el("option", { value: k[0], text: k[1] }); }));
    kind.value = tryKind; kind.addEventListener("change", function () { tryKind = kind.value; });
    var out = el("div", { class: "wai-out" + (tryRes ? " " + tryRes.cls : ""), "aria-live": "polite", text: tryRes ? tryRes.text : "" });
    function setOut(cls, text) { tryRes = { cls: cls, text: text }; if (cls) refreshUsage(); var n = root.querySelector(".wai-out") || out; n.className = "wai-out " + cls; n.textContent = text; }
    var go = el("button", { type: "button", class: "wa-btn wa-primary", text: "Write it", onclick: function () {
      if (!ta.value.trim()) { ta.focus(); return; }
      setOut("", ""); tryPrompt = ta.value; tryKind = kind.value;
      withSaved(go, "Writing…", function () { return call("action=generate", { prompt: tryPrompt, kind: tryKind }).then(function (j) {
        setOut("ok", j.text + "\n(" + (j.slot === "paid" ? "paid" : "free") + " AI)");
      }).catch(function (e) { setOut("err", e.message); }); });
    } });
    return el("section", { class: "wai-card" }, [el("h2", { text: "Try it" }), el("p", { class: "wai-help", text: "Uses the same settings as the admin writing tools." }),
      ta, el("div", { class: "wai-row" }, [kind, go]), out]);
  }

  function draw() {
    var y = window.scrollY; root.innerHTML = "";
    root.appendChild(top());
    root.appendChild(el("div", { class: "wai-grid" }, [slotCard("free"), slotCard("paid")]));
    root.appendChild(el("div", { class: "wai-grid" }, [featureCard(), el("div", {}, [usageCard(), tryCard()])]));
    root.appendChild(el("p", { class: "wai-help wai-sec", html: ICON.lock + " Keys are stored on your server only. They are never shown again, never sent to visitors and never included in the website code." }));
    var bar = el("div", { class: "wai-savebar" + (dirty ? " show" : "") }, [el("span", { text: "You have unsaved changes" }),
      el("button", { type: "button", class: "wa-btn", text: "Undo", onclick: function () { load(); } }),
      el("button", { type: "button", class: "wa-btn wa-primary", text: "Save", onclick: function () { save(); } })]);
    root.appendChild(bar);
    window.scrollTo(0, y);
  }

  var cssDone = false;
  function addCss() {
    if (cssDone) return; cssDone = true;
    var s = document.createElement("style"); s.setAttribute("data-wcnl", "admin-ai");
    s.textContent = [
      ".wai-hero{display:flex;align-items:center;gap:14px;background:linear-gradient(120deg,#0a1f44,#16336b);color:#fff;border:1px solid #c9a227;border-radius:16px;padding:18px;margin-bottom:14px}",
      ".wai-hero.off{background:linear-gradient(120deg,#334155,#475569)}.wai-hico{width:46px;height:46px;flex:none;border-radius:12px;background:rgba(201,162,39,.18);color:#f4e3a1;display:grid;place-items:center}.wai-hico svg{width:26px;height:26px}",
      ".wai-htx{flex:1;min-width:0}.wai-hero h1{margin:0;font-size:24px;font-weight:800}.wai-hero p{margin:2px 0 0;color:#cbd5e1;font-size:14px}",
      ".wai-pill{flex:none;font-size:12px;font-weight:800;padding:5px 12px;border-radius:999px;background:rgba(255,255,255,.14);color:#e2e8f0}.wai-pill.on{background:#c9a227;color:#0a1f44}",
      ".wai-card{border:1px solid hsl(var(--border,214 32% 91%));border-radius:14px;padding:16px;background:hsl(var(--card,0 0% 100%));margin-bottom:14px;min-width:0}",
      ".wai-card h2{margin:0 0 10px;font-size:17px;font-weight:800}",
      ".wai-modes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(190px,100%),1fr));gap:8px}",
      ".wai-mode{position:relative;text-align:left;display:grid;gap:3px;padding:10px 12px;border-radius:10px;border:1.5px solid hsl(var(--border,214 32% 91%));background:transparent;color:inherit;font:inherit;cursor:pointer}",
      ".wai-mode b{font-size:14px}.wai-mode span{font-size:12px;color:#64748b;line-height:1.35}.wai-mode.sel{border-color:#c9a227;background:rgba(201,162,39,.1);box-shadow:inset 0 0 0 1px #c9a227}",
      ".wai-mode.rec:after{content:'Recommended';position:absolute;top:-8px;right:8px;font-size:10px;font-weight:800;background:#16a34a;color:#fff;border-radius:999px;padding:1px 7px}",
      ".wai-mode:focus-visible{outline:2px solid #c9a227;outline-offset:2px}",
      ".wai-warn{margin:10px 0 0;padding:8px 12px;border-radius:8px;background:#fffbeb;border:1px solid #f59e0b;color:#92400e;font-size:13px}",
      ".wai-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}",
      ".wai-slot{border-top:4px solid #16a34a}.wai-slot.paid{border-top-color:#c9a227}",
      ".wai-sh{display:flex;align-items:center;gap:10px;margin-bottom:12px}.wai-sh h2{margin:0}.wai-sh>div{flex:1;min-width:0}.wai-sub{margin:0;font-size:13px;color:#64748b}",
      ".wai-sico{width:38px;height:38px;flex:none;border-radius:10px;display:grid;place-items:center;background:rgba(22,163,74,.12);color:#16a34a}.wai-slot.paid .wai-sico{background:rgba(201,162,39,.15);color:#9a7b12}.wai-sico svg{width:22px;height:22px}",
      ".wai-tag{flex:none;font-size:11px;font-weight:800;border-radius:999px;padding:3px 9px;background:rgba(100,116,139,.12);color:#64748b}",
      ".wai-f{display:grid;gap:5px;margin-bottom:10px;font-size:13px;font-weight:600;min-width:0}.wai-f>span{display:flex;align-items:center;gap:5px}.wai-f>span svg{width:14px;height:14px}",
      ".wai-f.inline{grid-template-columns:minmax(0,1fr) 90px;align-items:center}",
      ".wai-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;min-width:0}.wai-row .wai-in.mono{flex:1 1 180px;min-width:0}",
      ".wai-in{padding:8px 10px;border:1px solid hsl(var(--input,214 32% 91%));border-radius:8px;background:#fff;color:#0f172a;font:inherit;font-size:14px;font-weight:400;width:100%;box-sizing:border-box}",
      ".wai-in.sm{width:auto;max-width:130px;font-size:13px;padding:6px 8px}.wai-in.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px}textarea.wai-in{resize:vertical;min-height:70px;margin-bottom:8px}",
      ".wai-help{margin:-4px 0 10px;font-size:12px;color:#64748b}.wai-help a{color:#0a1f44;font-weight:700}.wai-used{color:#64748b}",
      ".wai-note{font-size:12px;color:#475569;background:rgba(100,116,139,.08);border-radius:8px;padding:8px 10px;margin:4px 0 10px;line-height:1.45}",
      ".wai-acts{display:flex;gap:8px}.wai-result,.wai-out{font-size:13px;margin-top:8px;line-height:1.5;white-space:pre-wrap;word-break:break-word}.wai-result:empty,.wai-out:empty{display:none}",
      ".wai-result.ok,.wai-out.ok{background:#f0fdf4;border:1px solid #86efac;color:#166534;border-radius:8px;padding:8px 10px}.wai-out.ok{color:inherit;background:rgba(22,163,74,.06)}.wai-out small{color:#64748b}",
      ".wai-result.err,.wai-out.err,.wai-err{background:#fef2f2;border:1px solid #fca5a5;color:#b91c1c;border-radius:8px;padding:8px 10px}",
      ".wa-page .wa-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:7px 14px;border-radius:8px;border:1px solid hsl(var(--border,214 32% 91%));background:transparent;color:inherit;font:inherit;font-size:14px;font-weight:600;cursor:pointer}",
      ".wa-page .wa-btn.wa-primary{background:#0a1f44;color:#fff;border-color:#0a1f44}.wa-page .wa-btn.sm{padding:5px 10px;font-size:12px}.wa-page .wa-btn.danger{color:#b91c1c;border-color:#fca5a5}.wa-page .wa-btn:disabled{opacity:.6;cursor:wait}",
      ".wai-feats{list-style:none;margin:0;padding:0;display:grid;gap:12px}.wai-feats li{display:flex;justify-content:space-between;align-items:center;gap:12px}.wai-feats b{display:block;font-size:14px}.wai-feats span{font-size:12px;color:#64748b;line-height:1.4}",
      ".wai-asst{margin-top:14px;padding-top:12px;border-top:1px dashed hsl(var(--border,214 32% 91%))}",
      ".wai-sw{position:relative;display:inline-block;width:44px;height:24px;flex:none;cursor:pointer}.wai-sw input{position:absolute;opacity:0;width:100%;height:100%;margin:0;cursor:pointer}",
      ".wai-sw .tr{position:absolute;inset:0;border-radius:999px;background:#cbd5e1;transition:background .2s}.wai-sw .tr:after{content:'';position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .2s}",
      ".wai-sw input:checked+.tr{background:#16a34a}.wai-sw input:checked+.tr:after{transform:translateX(20px)}.wai-sw input:focus-visible+.tr{outline:2px solid #c9a227;outline-offset:2px}",
      ".wai-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:12px}.wai-stats div{border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px;padding:8px 10px}.wai-stats b{display:block;font-size:22px;font-weight:800}.wai-stats span{font-size:12px;color:#64748b}",
      ".wai-bars{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;height:96px;align-items:end}.wai-bar{display:grid;grid-template-rows:1fr auto;height:100%;text-align:center;gap:3px}",
      ".wai-bar .stk{display:flex;flex-direction:column-reverse;justify-content:flex-start;background:rgba(100,116,139,.08);border-radius:6px;overflow:hidden}.wai-bar i{display:block}.wai-bar small{font-size:11px;color:#64748b}",
      "i.f{background:#16a34a}i.p{background:#c9a227}.wai-legend{font-size:12px;color:#64748b;margin:6px 0 0}.wai-legend i{display:inline-block;width:10px;height:10px;border-radius:3px;vertical-align:-1px;margin-left:6px}",
      ".wai-errs{margin-top:10px;font-size:13px}.wai-errs summary{cursor:pointer;font-weight:700;color:#b91c1c}.wai-errs ul{margin:6px 0 0;padding-left:18px;display:grid;gap:4px}.wai-errs small{color:#64748b}",
      ".wai-sec{display:flex;align-items:center;gap:6px;margin:4px 0 70px}.wai-sec svg{width:14px;height:14px;flex:none}",
      ".wai-savebar{position:fixed;left:50%;bottom:16px;transform:translate(-50%,150%);display:flex;align-items:center;gap:10px;background:#0a1f44;color:#fff;border:1px solid #c9a227;border-radius:12px;padding:8px 10px 8px 16px;box-shadow:0 10px 30px rgba(0,0,0,.25);z-index:60;transition:transform .2s;max-width:calc(100vw - 24px)}",
      ".wai-savebar.show{transform:translate(-50%,0)}.wai-savebar span{font-size:14px}.wai-savebar .wa-btn{color:#fff;border-color:rgba(255,255,255,.3)}.wai-savebar .wa-btn.wa-primary{background:#c9a227;color:#0a1f44;border-color:#c9a227}",
      "#wai-toast{position:fixed;left:50%;bottom:76px;transform:translateX(-50%) translateY(20px);background:#0a1f44;color:#fff;padding:10px 16px;border-radius:10px;font-size:14px;opacity:0;pointer-events:none;transition:.2s;z-index:9999;border-left:4px solid #16a34a;max-width:calc(100vw - 32px)}",
      "#wai-toast.show{opacity:1;transform:translateX(-50%)}#wai-toast.err{border-left-color:#ef4444}",
      "@media (max-width:900px){.wai-grid{grid-template-columns:minmax(0,1fr)}}",
      "@media (max-width:640px){.wai-hero{flex-wrap:wrap;padding:14px}.wai-htx{flex:1 1 calc(100% - 64px)}.wai-hero p{font-size:13px}.wai-hero h1{font-size:20px}.wai-pill{order:3}.wai-savebar span{display:none}.wai-f.inline{grid-template-columns:minmax(0,1fr) 80px}}",
      "html.dark .wai-in{background:#0f172a;color:#e2e8f0;border-color:#334155}html.dark .wai-mode span,html.dark .wai-feats span,html.dark .wai-sub,html.dark .wai-help{color:#94a3b8}",
      "html.dark .wai-note{color:#cbd5e1;background:rgba(148,163,184,.1)}html.dark .wai-help a{color:#f4e3a1}html.dark .wai-warn{background:#422006;color:#fcd34d;border-color:#b45309}",
      "html.dark .wai-result.ok{background:#052e16;color:#86efac;border-color:#166534}html.dark .wai-result.err,html.dark .wai-out.err,html.dark .wai-err{background:#450a0a;color:#fca5a5;border-color:#7f1d1d}",
      "html.dark .wa-page .wa-btn.wa-primary{background:#c9a227;color:#0a1f44;border-color:#c9a227}"
    ].join("\n");
    document.head.appendChild(s);
  }

  var Comp = null;
  window.__wcnlAdminAiPage = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlAiSettings() {
      var ref = React.useRef(null);
      React.useEffect(function () { addCss(); root = ref.current; load(); }, []);
      return J.jsx("div", { ref: ref, className: "wa-page", style: { maxWidth: 1200 } });
    };
    return Comp;
  };
})();
