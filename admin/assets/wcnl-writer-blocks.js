/*!
 * WCNL Writer: interactive blocks (added 2026-12-15, Update 61). Admin only; loaded after wcnl-writer.js.
 *  - W.writerBlocks: ready-made blocks (no emojis; the website turns them interactive).
 *  - W.blockStudio.pick(onInsert): gallery of ready-made blocks, "Create your own" and "My saved blocks".
 *  - W.blockStudio.build(type, data, onDone): builder for custom blocks (accordion, tabs, cards, timeline,
 *    steps, number counters, call to action, live matches / results / league table / top scorers).
 *  - Double-click a block in the writer to edit it in the builder.
 * Saved blocks live on the server (api/wcnl_editor.php blocks_list / blocks_save), shared by all editors.
 */
(function () {
  var W = (window.WCNL = window.WCNL || {});
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function api(action, body) {
    return fetch("/api/wcnl_editor.php?action=" + action, { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) throw new Error(j.message || "Request failed"); return j; }); });
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function txt(s) { return esc(s).replace(/\n/g, "<br>"); }

  // ------------------------------------------------------------------ block types
  var TYPES = {
    faq: { name: "Accordion (questions & answers)", desc: "Visitors tap a question to open its answer.", item: ["Question", "Answer"], sample: [["How does a club join the league?", "Contact the league office before the registration deadline."], ["When does the season start?", "The new season kicks off in February."]] },
    tabs: { name: "Tabs", desc: "Switch between short sections with tabs.", item: ["Tab name", "Text"], sample: [["Rules", "Every team plays each other twice."], ["Prizes", "The champions lift the trophy and win prize money."]] },
    cards: { name: "Cards", desc: "A grid of boxes, each with a title, text and an optional button.", item: ["Title", "Text"], link: true, cols: true, sample: [["Fair play", "Respect for opponents, officials and fans."], ["Grassroots", "A path for every player."], ["Community", "Clubs at the heart of their towns."]] },
    timeline: { name: "Timeline", desc: "Dates or milestones that slide in as visitors scroll.", item: ["Date or step", "What happened"], sample: [["2018", "The league is founded."], ["2026", "Four divisions and a cup."]] },
    steps: { name: "Numbered steps", desc: "A how-to list with big numbers.", item: ["Step", "Details"], sample: [["Register online", "Fill in the player registration form."], ["Pay the fee", "Pay by M-Pesa and keep the receipt."], ["Get approved", "You get an email when you're in."]] },
    counters: { name: "Number counters", desc: "Big numbers that count up when they come into view.", item: ["Number", "Label"], sample: [["62", "Clubs"], ["1,200", "Players"], ["4", "Divisions"]] },
    cta: { name: "Call to action", desc: "A bold banner with a heading, text and a button.", single: true },
    live_fixtures: { name: "Live: upcoming matches", desc: "The next matches, always up to date.", live: "fixtures", n: 5, div: true },
    live_results: { name: "Live: latest results", desc: "The most recent scores, always up to date.", live: "results", n: 5, div: true },
    live_table: { name: "Live: league table", desc: "Standings worked out from results, top rows of one division.", live: "table", n: 8, div: true },
    live_scorers: { name: "Live: top scorers", desc: "The leading goal scorers.", live: "scorers", n: 5 },
    live_stats: { name: "Live: league numbers", desc: "Clubs, players, matches played and goals.", live: "stats" },
    live_divisions: { name: "Live: divisions explorer", desc: "A tab for each division with its clubs.", live: "divisions" },
    live_teams: { name: "Live: club logo wall", desc: "Every club's logo, linking to its team portal.", live: "teams" },
    live_leaders: { name: "Live: season stars", desc: "Top scorer, top assists and MVP.", live: "leaders" }
  };
  var ACCENTS = [["navy", "#0a1f44"], ["gold", "#c9a227"], ["green", "#16a34a"], ["blue", "#2563eb"], ["red", "#dc2626"], ["purple", "#7c3aed"]];

  function toHTML(type, d) {
    var t = TYPES[type], acc = d.accent && d.accent !== "navy" ? ' data-accent="' + esc(d.accent) + '"' : "", head = d.heading ? "<h2>" + esc(d.heading) + "</h2>" : "";
    var items = (d.items || []).filter(function (x) { return (x[0] || "").trim() || (x[1] || "").trim(); });
    var out = "";
    if (t.live) {
      var lbl = t.name.replace(/^Live: /, ""), extra = (t.n ? ' data-n="' + (+d.n || t.n) + '"' : "") + (t.div && d.division ? ' data-division="' + esc(d.division) + '"' : "");
      out = '<div class="ww-auto ww-auto-' + t.live + '" data-ww-block="' + type + '"' + extra + acc + ' contenteditable="false"><p><strong>' + esc(lbl.charAt(0).toUpperCase() + lbl.slice(1)) + "</strong><br>" +
        esc(t.desc) + (t.n ? " Shows " + (+d.n || t.n) + "." : "") + (d.division ? " Division: " + esc(d.division) + "." : "") + "</p></div>";
    } else if (type === "faq") out = '<div class="ww-faq" data-ww-block="faq"' + acc + ">" + items.map(function (x) { return '<div class="ww-faq-item"><h4>' + esc(x[0]) + "</h4><p>" + txt(x[1]) + "</p></div>"; }).join("") + "</div>";
    else if (type === "tabs") out = '<div class="ww-tabs" data-ww-block="tabs"' + acc + ">" + items.map(function (x) { return '<div class="ww-tab"><h4>' + esc(x[0]) + "</h4><p>" + txt(x[1]) + "</p></div>"; }).join("") + "</div>";
    else if (type === "cards") out = '<div class="ww-cards" data-ww-block="cards"' + acc + (d.cols ? ' data-cols="' + (+d.cols) + '"' : "") + ">" + items.map(function (x) {
      return '<div class="ww-card"><h4>' + esc(x[0]) + "</h4><p>" + txt(x[1]) + "</p>" + (x[2] && x[3] ? '<p><a class="ww-btn" href="' + esc(x[3]) + '">' + esc(x[2]) + "</a></p>" : "") + "</div>"; }).join("") + "</div>";
    else if (type === "timeline") out = '<div class="ww-timeline" data-ww-block="timeline"' + acc + ">" + items.map(function (x) { return '<div class="ww-tl-item"><h4>' + esc(x[0]) + "</h4><p>" + txt(x[1]) + "</p></div>"; }).join("") + "</div>";
    else if (type === "steps") out = '<ol class="ww-steps" data-ww-block="steps"' + acc + ">" + items.map(function (x) { return "<li><h4>" + esc(x[0]) + "</h4><p>" + txt(x[1]) + "</p></li>"; }).join("") + "</ol>";
    else if (type === "counters") out = '<div class="ww-counters" data-ww-block="counters"' + acc + ">" + items.map(function (x) { return '<div class="ww-counter"><strong>' + esc(x[0]) + "</strong><span>" + esc(x[1]) + "</span></div>"; }).join("") + "</div>";
    else if (type === "cta") out = '<div class="ww-cta" data-ww-block="cta"' + acc + "><h3>" + esc(d.title || "") + "</h3><p>" + txt(d.text || "") + "</p>" + (d.btn && d.url ? '<p><a class="ww-btn" href="' + esc(d.url) + '">' + esc(d.btn) + "</a></p>" : "") + "</div>";
    return head + out + "<p><br></p>";
  }
  // Read a block back into builder data (for editing).
  function fromNode(n) {
    var type = n.getAttribute("data-ww-block");
    if (!type) {
      if (n.classList.contains("ww-faq")) type = "faq"; else if (n.classList.contains("ww-tabs")) type = "tabs"; else if (n.classList.contains("ww-cards")) type = "cards";
      else if (n.classList.contains("ww-timeline")) type = "timeline"; else if (n.classList.contains("ww-steps")) type = "steps"; else if (n.classList.contains("ww-counters")) type = "counters";
      else if (n.classList.contains("ww-cta")) type = "cta";
      else { var m = /ww-auto-(\w+)/.exec(n.className); if (m) for (var k in TYPES) if (TYPES[k].live === m[1]) type = k; }
    }
    if (!TYPES[type]) return null;
    var d = { accent: n.getAttribute("data-accent") || "navy", n: +n.getAttribute("data-n") || TYPES[type].n, division: n.getAttribute("data-division") || "", cols: +n.getAttribute("data-cols") || 0, items: [] };
    function t(q, x) { var e = x.querySelector(q); return e ? e.innerText.trim() : ""; }
    var sel = { faq: ".ww-faq-item", tabs: ".ww-tab", cards: ".ww-card", timeline: ".ww-tl-item", steps: "li", counters: ".ww-counter" }[type];
    if (sel) [].forEach.call(n.querySelectorAll(sel), function (x) {
      if (type === "counters") d.items.push([t("strong", x), t("span", x)]);
      else { var a = x.querySelector("a.ww-btn"); var ps = [].map.call(x.querySelectorAll("p"), function (p) { return p.querySelector("a.ww-btn") ? "" : p.innerText.trim(); }).filter(Boolean).join("\n");
        d.items.push([t("h4,h3", x), ps, a ? a.innerText.trim() : "", a ? a.getAttribute("href") : ""]); }
    });
    if (type === "cta") { d.title = t("h3,h2", n); var a2 = n.querySelector("a.ww-btn"); d.btn = a2 ? a2.innerText.trim() : ""; d.url = a2 ? a2.getAttribute("href") : ""; d.text = [].map.call(n.querySelectorAll("p"), function (p) { return p.querySelector("a") ? "" : p.innerText.trim(); }).filter(Boolean).join("\n"); }
    return { type: type, data: d };
  }

  // Ready-made blocks (the old menu, without emojis)
  W.writerBlocks = [
    { id: "stats", label: "Live league numbers", html: toHTML("live_stats", {}) },
    { id: "divisions", label: "Divisions explorer", html: toHTML("live_divisions", {}) },
    { id: "teams", label: "Club logo wall", html: toHTML("live_teams", {}) },
    { id: "leaders", label: "Season stars", html: toHTML("live_leaders", {}) },
    { id: "fixtures", label: "Upcoming matches", html: toHTML("live_fixtures", { n: 5 }) },
    { id: "results", label: "Latest results", html: toHTML("live_results", { n: 5 }) },
    { id: "table", label: "League table", html: toHTML("live_table", { n: 8 }) },
    { id: "scorers", label: "Top scorers", html: toHTML("live_scorers", { n: 5 }) },
    { id: "timeline", label: "Timeline", html: toHTML("timeline", { items: TYPES.timeline.sample }) },
    { id: "faq", label: "FAQ (questions & answers)", html: toHTML("faq", { items: TYPES.faq.sample }) },
    { id: "tabs", label: "Tabs", html: toHTML("tabs", { items: TYPES.tabs.sample }) },
    { id: "cards", label: "Value cards", html: toHTML("cards", { items: TYPES.cards.sample }) },
    { id: "steps", label: "Numbered steps", html: toHTML("steps", { items: TYPES.steps.sample }) },
    { id: "counters", label: "Number counters", html: toHTML("counters", { items: TYPES.counters.sample }) },
    { id: "cta", label: "Call to action", html: toHTML("cta", { title: "Join the league", text: "Clubs, players, referees, volunteers and sponsors: there is a place for you.", btn: "Contact the league", url: "/contact" }) }
  ];

  // ------------------------------------------------------------------ modal helper
  function modal(title, body, foot) {
    css();
    var back = el("div", { class: "wbk-back", role: "dialog", "aria-modal": "true", "aria-label": title });
    var box = el("div", { class: "wbk-box" }, [el("div", { class: "wbk-head" }, [el("h3", { text: title }), el("button", { type: "button", class: "wbk-x", "aria-label": "Close", text: "×", onclick: function () { close(); } })]), body, foot || null]);
    back.appendChild(box);
    function close() { back.remove(); document.removeEventListener("keydown", k, true); }
    function k(e) { if (e.key === "Escape") { e.stopPropagation(); close(); } }
    back.addEventListener("mousedown", function (e) { if (e.target === back) close(); });
    document.addEventListener("keydown", k, true); document.body.appendChild(back);
    return close;
  }
  var divisionsP = null;
  function divisions() {
    if (!divisionsP) divisionsP = fetch("/api/divisions.php", { headers: { Authorization: "Bearer " + token() } }).then(function (r) { return r.json(); })
      .then(function (j) { return (j.data || j.divisions || []).map(function (d) { return d.name; }).filter(Boolean); }).catch(function () { return []; });
    return divisionsP;
  }

  // ------------------------------------------------------------------ gallery
  function pick(onInsert) {
    var grid = el("div", { class: "wbk-gal" }), mine = el("div", { class: "wbk-gal" });
    var close;
    function card(title, desc, tag, onClick, extra) {
      return el("div", { class: "wbk-item" }, [el("button", { type: "button", class: "wbk-pick", onclick: onClick }, [el("span", { class: "wbk-tag" + (tag === "Live" ? " live" : ""), text: tag }), el("b", { text: title }), el("span", { text: desc })]), extra || null]);
    }
    Object.keys(TYPES).forEach(function (k) {
      var t = TYPES[k];
      grid.appendChild(card((function (x) { return x.charAt(0).toUpperCase() + x.slice(1); })(t.name.replace(/^Live: /, "")), t.desc, t.live ? "Live" : "Block", function () { close(); build(k, null, onInsert); }));
    });
    var body = el("div", { class: "wbk-body" }, [
      el("p", { class: "wbk-hint", text: "Pick a block to set it up and preview it. Live blocks update by themselves on the website. Double-click a block in the text later to change it." }),
      el("h4", { text: "My saved blocks" }), mine, el("h4", { text: "Create a block" }), grid]);
    close = modal("Insert an interactive block", body);
    mine.appendChild(el("p", { class: "wbk-hint", text: "Loading…" }));
    api("blocks_list").then(function (j) {
      mine.innerHTML = "";
      var list = j.data || [];
      if (!list.length) mine.appendChild(el("p", { class: "wbk-hint", text: "None yet. Build a block below and press “Save to my blocks” to reuse it." }));
      list.forEach(function (b) {
        mine.appendChild(card(b.name, "Saved by " + (b.by || "an editor"), "Saved", function () { close(); onInsert(b.html); },
          el("button", { type: "button", class: "wbk-del", title: "Delete saved block", "aria-label": "Delete saved block " + b.name, text: "Delete", onclick: function (e) {
            e.stopPropagation(); var btn = e.currentTarget; if (btn.dataset.sure !== "1") { btn.dataset.sure = "1"; btn.textContent = "Sure?"; return; }
            api("blocks_delete", { id: b.id }).then(function () { btn.parentNode.remove(); }); } })));
      });
    }).catch(function () { mine.innerHTML = ""; mine.appendChild(el("p", { class: "wbk-hint", text: "Saved blocks could not be loaded." })); });
  }

  // ------------------------------------------------------------------ builder
  function build(type, data, onDone) {
    var t = TYPES[type]; if (!t) return;
    var d = data ? JSON.parse(JSON.stringify(data)) : { accent: "navy", n: t.n, division: "", cols: 0, items: (t.sample || []).map(function (x) { return x.slice(); }), title: "Join the league", text: "Clubs, players, referees, volunteers and sponsors: there is a place for you.", btn: "Contact us", url: "/contact" };
    var form = el("div", { class: "wbk-form" }), preview = el("div", { class: "wbk-prev ww-doc" });
    function upd() { preview.innerHTML = toHTML(type, d); }
    function inp(label, val, on, attrs) { var i = el("input", Object.assign({ class: "wbk-in", value: val == null ? "" : String(val), "data-wcnl-nosuggest": "1" }, attrs || {})); i.addEventListener("input", function () { on(i.value); upd(); }); return el("label", { class: "wbk-f" }, [el("span", { text: label }), i]); }
    var head = inp("Heading above the block (optional)", d.heading || "", function (v) { d.heading = v; });
    form.appendChild(head);
    if (t.live) {
      if (t.n) form.appendChild(inp("How many to show", d.n || t.n, function (v) { d.n = Math.max(1, Math.min(30, parseInt(v, 10) || t.n)); }, { type: "number", min: "1", max: "30" }));
      if (t.div) {
        var ds = el("select", { class: "wbk-in" }, [el("option", { value: "", text: type === "live_table" ? "First division" : "All divisions" })]);
        divisions().then(function (L) { L.forEach(function (n) { var o = el("option", { value: n, text: n }); if (n === d.division) o.selected = true; ds.appendChild(o); }); });
        ds.addEventListener("change", function () { d.division = ds.value; upd(); });
        form.appendChild(el("label", { class: "wbk-f" }, [el("span", { text: "Division or competition" }), ds]));
      }
      form.appendChild(el("p", { class: "wbk-hint", text: "On the website this block fills itself with live data. In the editor it shows as a dashed box." }));
    } else if (t.single) {
      form.appendChild(inp("Heading", d.title, function (v) { d.title = v; }));
      var ta = el("textarea", { class: "wbk-in", rows: "3" }); ta.value = d.text || ""; ta.addEventListener("input", function () { d.text = ta.value; upd(); });
      form.appendChild(el("label", { class: "wbk-f" }, [el("span", { text: "Text" }), ta]));
      form.appendChild(el("div", { class: "wbk-two" }, [inp("Button text", d.btn, function (v) { d.btn = v; }), inp("Button link", d.url, function (v) { d.url = v; }, { placeholder: "/contact or https://…" })]));
    } else {
      var list = el("div", { class: "wbk-items" });
      function drawItems() {
        list.innerHTML = "";
        d.items.forEach(function (it, i) {
          var a = el("input", { class: "wbk-in", value: it[0] || "", placeholder: t.item[0], "aria-label": t.item[0] + " " + (i + 1), "data-wcnl-nosuggest": "1" });
          var b = type === "counters" ? el("input", { class: "wbk-in", value: it[1] || "", placeholder: t.item[1], "aria-label": t.item[1] + " " + (i + 1) }) : el("textarea", { class: "wbk-in", rows: "2", placeholder: t.item[1], "aria-label": t.item[1] + " " + (i + 1) });
          if (b.tagName === "TEXTAREA") b.value = it[1] || "";
          a.addEventListener("input", function () { it[0] = a.value; upd(); }); b.addEventListener("input", function () { it[1] = b.value; upd(); });
          var row = el("div", { class: "wbk-row" }, [el("span", { class: "wbk-n", text: String(i + 1) }), el("div", { class: "wbk-fields" }, [a, b,
            t.link ? el("div", { class: "wbk-two" }, [(function () { var x = el("input", { class: "wbk-in", value: it[2] || "", placeholder: "Button text (optional)" }); x.addEventListener("input", function () { it[2] = x.value; upd(); }); return x; })(),
              (function () { var x = el("input", { class: "wbk-in", value: it[3] || "", placeholder: "Button link" }); x.addEventListener("input", function () { it[3] = x.value; upd(); }); return x; })()]) : null]),
            el("div", { class: "wbk-ra" }, [
              el("button", { type: "button", class: "wbk-mini", title: "Move up", "aria-label": "Move up", text: "↑", disabled: i === 0 ? "disabled" : null, onclick: function () { d.items.splice(i - 1, 0, d.items.splice(i, 1)[0]); drawItems(); upd(); } }),
              el("button", { type: "button", class: "wbk-mini", title: "Move down", "aria-label": "Move down", text: "↓", disabled: i === d.items.length - 1 ? "disabled" : null, onclick: function () { d.items.splice(i + 1, 0, d.items.splice(i, 1)[0]); drawItems(); upd(); } }),
              el("button", { type: "button", class: "wbk-mini del", title: "Remove", "aria-label": "Remove item " + (i + 1), text: "×", onclick: function () { d.items.splice(i, 1); drawItems(); upd(); } })])]);
          list.appendChild(row);
        });
      }
      drawItems();
      form.appendChild(el("div", { class: "wbk-f" }, [el("span", { text: "Items" }), list,
        el("button", { type: "button", class: "wbk-btn", text: "+ Add item", onclick: function () { d.items.push(["", "", "", ""]); drawItems(); upd(); var ins = list.querySelectorAll("input"); if (ins.length) ins[ins.length - (t.link ? 3 : type === "counters" ? 2 : 1)].focus(); } })]));
      if (t.cols) {
        var cs = el("select", { class: "wbk-in" }, [["0", "Automatic"], ["2", "2 per row"], ["3", "3 per row"], ["4", "4 per row"]].map(function (o) { var x = el("option", { value: o[0], text: o[1] }); if (String(d.cols || 0) === o[0]) x.selected = true; return x; }));
        cs.addEventListener("change", function () { d.cols = +cs.value; upd(); });
        form.appendChild(el("label", { class: "wbk-f" }, [el("span", { text: "Columns" }), cs]));
      }
    }
    var sw = el("div", { class: "wbk-acc", role: "radiogroup", "aria-label": "Colour" }, ACCENTS.map(function (a) {
      var b = el("button", { type: "button", role: "radio", "aria-checked": String((d.accent || "navy") === a[0]), "aria-label": a[0], title: a[0], style: "background:" + a[1], class: (d.accent || "navy") === a[0] ? "on" : "",
        onclick: function () { d.accent = a[0]; [].forEach.call(sw.children, function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", String(x === b)); }); upd(); } });
      return b;
    }));
    form.appendChild(el("div", { class: "wbk-f" }, [el("span", { text: "Colour" }), sw]));
    upd();
    var name = el("input", { class: "wbk-in", placeholder: "Name for your saved block", value: (function (x) { return x.charAt(0).toUpperCase() + x.slice(1); })(t.name.replace(/^Live: /, "")), "data-wcnl-nosuggest": "1" });
    var msg = el("span", { class: "wbk-msg", "aria-live": "polite" });
    var close;
    var foot = el("div", { class: "wbk-foot" }, [
      el("div", { class: "wbk-save" }, [name, el("button", { type: "button", class: "wbk-btn", text: "Save to my blocks", onclick: function () {
        if (!name.value.trim()) { name.focus(); return; }
        api("blocks_save", { name: name.value.trim(), html: toHTML(type, d) }).then(function () { msg.textContent = "Saved. Find it under “My saved blocks”."; }).catch(function (e) { msg.textContent = e.message; });
      } }), msg]),
      el("span", { class: "sp" }),
      el("button", { type: "button", class: "wbk-btn", text: "Cancel", onclick: function () { close(); } }),
      el("button", { type: "button", class: "wbk-btn p", text: data ? "Update block" : "Insert block", onclick: function () { close(); onDone(toHTML(type, d)); } })
    ]);
    close = modal((data ? "Edit: " : "") + t.name, el("div", { class: "wbk-split" }, [form, el("div", { class: "wbk-pw" }, [el("span", { class: "wbk-lbl", text: "Preview in the editor" }), preview])]), foot);
  }

  W.blockStudio = { pick: pick, build: build, toHTML: toHTML, fromNode: fromNode, types: TYPES };
  // Double-click a block inside any writer to edit it.
  document.addEventListener("dblclick", function (e) {
    var doc = e.target.closest && e.target.closest(".ww-doc[contenteditable]"); if (!doc) return;
    var n = e.target.closest("[data-ww-block],.ww-faq,.ww-tabs,.ww-cards,.ww-timeline,.ww-steps,.ww-counters,.ww-cta,.ww-auto"); if (!n || !doc.contains(n)) return;
    var r = fromNode(n); if (!r) return;
    e.preventDefault();
    var prev = n.previousElementSibling; if (prev && prev.tagName === "H2" && n.getAttribute("data-ww-block")) r.data.heading = "";
    build(r.type, r.data, function (html) {
      var tpl = document.createElement("template"); tpl.innerHTML = W.sanitizeHTML ? W.sanitizeHTML(html) : html;
      var frag = tpl.content; [].slice.call(frag.childNodes).forEach(function (c) { if (c.nodeType === 1 && c.tagName === "P" && c.innerHTML === "<br>") c.remove(); });
      n.replaceWith(frag); doc.dispatchEvent(new Event("input", { bubbles: true }));
    });
  });

  var cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    var s = document.createElement("style"); s.setAttribute("data-wcnl", "writer-blocks");
    s.textContent = [
      ".wbk-back{position:fixed;inset:0;z-index:10000;background:rgba(2,6,23,.55);display:grid;place-items:center;padding:14px}",
      ".wbk-box{width:min(1000px,100%);max-height:calc(calc(var(--wvh,1vh)*100) - 28px);display:flex;flex-direction:column;background:hsl(var(--card,0 0% 100%));color:hsl(var(--foreground,222 47% 11%));border-radius:14px;border-top:4px solid #c9a227;box-shadow:0 20px 50px rgba(0,0,0,.3);overflow:hidden}",
      ".wbk-head{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid hsl(var(--border,214 32% 91%))}.wbk-head h3{margin:0;font-size:18px;font-weight:800}",
      ".wbk-x{border:0;background:none;font-size:26px;line-height:1;cursor:pointer;color:inherit;padding:0 4px}",
      ".wbk-body{padding:14px 18px;overflow:auto}.wbk-body h4{margin:12px 0 8px;font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#9a7b12;font-weight:800}",
      ".wbk-hint{margin:0 0 6px;font-size:13px;color:hsl(var(--muted-foreground,215 16% 47%))}",
      ".wbk-gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(220px,100%),1fr));gap:8px}.wbk-item{position:relative}",
      ".wbk-pick{width:100%;height:100%;text-align:left;display:grid;gap:4px;align-content:start;padding:12px;border-radius:10px;border:1px solid hsl(var(--border,214 32% 91%));background:transparent;color:inherit;font:inherit;cursor:pointer}",
      ".wbk-pick:hover,.wbk-pick:focus-visible{border-color:#c9a227;background:rgba(201,162,39,.08);outline:none}.wbk-pick b{font-size:14px}.wbk-pick span:last-child{font-size:12px;color:hsl(var(--muted-foreground,215 16% 47%))}",
      ".wbk-tag{justify-self:start;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;padding:2px 8px;border-radius:999px;background:rgba(10,31,68,.08);color:#0a1f44}.wbk-tag.live{background:rgba(22,163,74,.12);color:#15803d}",
      ".wbk-del{position:absolute;top:8px;right:8px;font-size:11px;border:1px solid #fca5a5;color:#b91c1c;background:hsl(var(--card,0 0% 100%));border-radius:6px;padding:2px 6px;cursor:pointer}",
      ".wbk-split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;padding:14px 18px;overflow:auto}",
      ".wbk-form{display:grid;gap:10px;align-content:start;min-width:0}.wbk-f{display:grid;gap:5px;font-size:13px;font-weight:600;min-width:0}",
      ".wbk-in{width:100%;box-sizing:border-box;padding:7px 9px;border:1px solid hsl(var(--input,214 32% 91%));border-radius:8px;background:#fff;color:#0f172a;font:inherit;font-size:14px;font-weight:400}textarea.wbk-in{resize:vertical}",
      ".wbk-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px}",
      ".wbk-items{display:grid;gap:8px}.wbk-row{display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:8px;align-items:start;padding:8px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px}",
      ".wbk-n{width:24px;height:24px;border-radius:50%;background:#0a1f44;color:#fff;display:grid;place-items:center;font-size:12px;font-weight:800}.wbk-fields{display:grid;gap:6px;min-width:0}",
      ".wbk-ra{display:grid;gap:4px}.wbk-mini{width:26px;height:26px;border-radius:6px;border:1px solid hsl(var(--border,214 32% 91%));background:transparent;color:inherit;cursor:pointer;font-size:14px;line-height:1}.wbk-mini:disabled{opacity:.35}.wbk-mini.del{color:#b91c1c}",
      ".wbk-btn{padding:7px 14px;border-radius:8px;border:1px solid hsl(var(--border,214 32% 91%));background:transparent;color:inherit;font:inherit;font-size:14px;font-weight:600;cursor:pointer;justify-self:start;white-space:nowrap}",
      ".wbk-btn.p{background:#0a1f44;color:#fff;border-color:#0a1f44}.wbk-btn:hover{border-color:#c9a227}",
      ".wbk-acc{display:flex;gap:8px}.wbk-acc button{width:26px;height:26px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #cbd5e1;cursor:pointer}.wbk-acc button.on{box-shadow:0 0 0 2px #0f172a}",
      ".wbk-pw{min-width:0;display:grid;gap:6px;align-content:start}.wbk-lbl{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:#9a7b12}",
      ".wbk-prev{border:1px dashed hsl(var(--border,214 32% 91%));border-radius:10px;padding:12px;min-height:120px;overflow:auto;max-height:calc(var(--wvh,1vh)*60)}",
      ".wbk-foot{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 18px;border-top:1px solid hsl(var(--border,214 32% 91%))}.wbk-foot .sp{flex:1}",
      ".wbk-save{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.wbk-save .wbk-in{width:220px}.wbk-msg{font-size:12px;color:#15803d}",
      "@media (max-width:760px){.wbk-split{grid-template-columns:minmax(0,1fr)}.wbk-save .wbk-in{width:100%}.wbk-foot .sp{display:none}}",
      "html.dark .wbk-in{background:#0f172a;color:#e2e8f0;border-color:#334155}html.dark .wbk-btn.p{background:#c9a227;color:#0a1f44;border-color:#c9a227}html.dark .wbk-tag{background:rgba(255,255,255,.1);color:#e2e8f0}",
      // editor look of the new blocks
      ".ww-doc .ww-tabs{margin:1em 0;border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px;overflow:hidden}.ww-doc .ww-tab{padding:10px 14px;border-top:1px solid hsl(var(--border,214 32% 91%))}.ww-doc .ww-tab:first-child{border-top:0}",
      ".ww-doc .ww-tab h4{margin:0 0 4px;display:inline-block;padding:2px 10px;border-radius:999px;background:#0a1f44;color:#fff;font-size:13px}",
      ".ww-doc .ww-steps{list-style:none;counter-reset:st;padding:0;margin:1em 0;display:grid;gap:8px}.ww-doc .ww-steps li{counter-increment:st;position:relative;padding:8px 10px 8px 48px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px}",
      ".ww-doc .ww-steps li:before{content:counter(st);position:absolute;left:10px;top:8px;width:28px;height:28px;border-radius:50%;background:#c9a227;color:#0a1f44;font-weight:800;display:grid;place-items:center}.ww-doc .ww-steps h4{margin:0}.ww-doc .ww-steps p{margin:2px 0 0}",
      ".ww-doc .ww-counters{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin:1em 0}.ww-doc .ww-counter{text-align:center;padding:12px;border-radius:10px;background:#0a1f44;color:#fff}",
      ".ww-doc .ww-counter strong{display:block;font-size:26px;color:#e9c84a}.ww-doc .ww-counter span{font-size:12px;opacity:.85}",
      ".ww-doc [data-accent=gold] .ww-counter,.ww-doc .ww-counters[data-accent=gold] .ww-counter{background:#c9a227;color:#0a1f44}.ww-doc .ww-counters[data-accent=gold] strong{color:#0a1f44}",
      ".ww-doc .ww-counters[data-accent=green] .ww-counter{background:#166534}.ww-doc .ww-counters[data-accent=blue] .ww-counter{background:#1d4ed8}.ww-doc .ww-counters[data-accent=red] .ww-counter{background:#b91c1c}.ww-doc .ww-counters[data-accent=purple] .ww-counter{background:#6d28d9}",
      ".ww-doc [data-ww-block]{cursor:pointer}.ww-doc [data-ww-block]:hover{outline:2px dashed #c9a227;outline-offset:3px}"
    ].join("\n");
    document.head.appendChild(s);
  }
  css();
})();
