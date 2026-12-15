/*!
 * WCNL Writer (added 2026-12-13): a Word-style rich text editor for the admin panel.
 * Used by News Studio, Pages & About, and the Email Center.
 *
 *   var w = WCNL.Writer({ value: html, onChange: fn(html), onSave: fn(), mode: "article"|"page"|"email",
 *                         placeholder: "Start writing…", extraTools: [element, …], minHeight: 360 });
 *   container.appendChild(w.el);  w.getHTML(); w.setHTML(html); w.stats(); w.focus(); w.insertHTML(html)
 *
 * Features: paragraph styles, bold/italic/underline/strike, sub/superscript, text colour and highlight,
 * alignment, bullet/numbered/check lists, indent, links, images (upload, paste, drag & drop; size, align,
 * caption, alt text), video embeds (YouTube, Vimeo, MP4), tables (rows/columns/header), quotes, code,
 * callout boxes, buttons, dividers, special characters, find & replace, clean paste from Word/Google Docs,
 * HTML source view, focus mode, undo/redo history, markdown shortcuts, word/character count and reading
 * time, browser spellcheck with language choice, keyboard shortcuts (press the ? button for the list).
 */
(function () {
  "use strict";
  var W = (window.WCNL = window.WCNL || {});
  if (W.Writer) return;

  /* ---------------------------------------------------------------- helpers */
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k === "value") n.value = v; else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  var I = {}; // icons (inline SVG, 24px grid, stroke)
  function svg(p) { return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; }
  I.undo = svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>');
  I.redo = svg('<path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>');
  I.bold = svg('<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7z"/><path d="M7 12h7a3.5 3.5 0 0 1 0 7H7z"/>');
  I.italic = svg('<path d="M19 4h-9M14 20H5M15 4 9 20"/>');
  I.underline = svg('<path d="M6 4v6a6 6 0 0 0 12 0V4"/><path d="M4 20h16"/>');
  I.strike = svg('<path d="M16 4H9a3 3 0 0 0-2.8 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><path d="M4 12h16"/>');
  I.sub = svg('<path d="m4 5 8 8M12 5l-8 8"/><path d="M20 19h-4c0-1.5.4-2 1.5-2.5S20 15.5 20 14.5a1.5 1.5 0 0 0-3-.5"/>');
  I.sup = svg('<path d="m4 19 8-8M12 19l-8-8"/><path d="M20 12h-4c0-1.5.4-2 1.5-2.5S20 8.5 20 7.5a1.5 1.5 0 0 0-3-.5"/>');
  I.color = svg('<path d="M5 18 11 4h2l6 14"/><path d="M8 12h8"/>');
  I.mark = svg('<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>');
  I.left = svg('<path d="M21 6H3M15 12H3M17 18H3"/>');
  I.center = svg('<path d="M21 6H3M17 12H7M19 18H5"/>');
  I.right = svg('<path d="M21 6H3M21 12H9M21 18H7"/>');
  I.justify = svg('<path d="M3 6h18M3 12h18M3 18h18"/>');
  I.ul = svg('<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>');
  I.ol = svg('<path d="M10 6h11M10 12h11M10 18h11"/><path d="M4 6h1v4M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>');
  I.check = svg('<rect x="3" y="5" width="6" height="6" rx="1"/><path d="m3 17 2 2 4-4"/><path d="M13 6h8M13 12h8M13 18h8"/>');
  I.outdent = svg('<path d="M21 6H11M21 12H11M21 18H11"/><path d="m7 8-4 4 4 4"/>');
  I.indent = svg('<path d="M21 6H11M21 12H11M21 18H11"/><path d="m3 8 4 4-4 4"/>');
  I.link = svg('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>');
  I.image = svg('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>');
  I.video = svg('<rect x="2" y="5" width="15" height="14" rx="2"/><path d="m22 8-5 4 5 4z"/>');
  I.table = svg('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>');
  I.quote = svg('<path d="M3 21c3 0 7-1 7-8V5H3v7h4c0 3-2 5-4 5z"/><path d="M14 21c3 0 7-1 7-8V5h-7v7h4c0 3-2 5-4 5z"/>');
  I.code = svg('<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>');
  I.hr = svg('<path d="M3 12h18"/>');
  I.callout = svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 8v4M12 16h.01"/>');
  I.button = svg('<rect x="3" y="8" width="18" height="8" rx="4"/><path d="M8 12h8"/>');
  I.omega = svg('<path d="M3 20h4.5a.5.5 0 0 0 .5-.5v-.3a8 8 0 1 1 8 0v.3a.5.5 0 0 0 .5.5H21"/>');
  I.clear = svg('<path d="M4 7V4h16v3M5 20h6M13 4 8 20"/><path d="m15 15 5 5M20 15l-5 5"/>');
  I.find = svg('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>');
  I.source = svg('<path d="m10 9-3 3 3 3M14 15l3-3-3-3"/><rect x="3" y="3" width="18" height="18" rx="2"/>');
  I.focus = svg('<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>');
  I.help = svg('<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>');
  I.trash = svg('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>');

  /* ---------------------------------------------------------------- sanitizer */
  var ALLOWED = { P: 1, BR: 1, H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1, STRONG: 1, B: 1, EM: 1, I: 1, U: 1, S: 1, STRIKE: 1, DEL: 1, INS: 1, SUB: 1, SUP: 1, MARK: 1, SMALL: 1,
    BLOCKQUOTE: 1, PRE: 1, CODE: 1, UL: 1, OL: 1, LI: 1, A: 1, IMG: 1, FIGURE: 1, FIGCAPTION: 1, TABLE: 1, THEAD: 1, TBODY: 1, TFOOT: 1, TR: 1, TH: 1, TD: 1, CAPTION: 1, COLGROUP: 1, COL: 1,
    HR: 1, SPAN: 1, DIV: 1, IFRAME: 1, VIDEO: 1, SOURCE: 1 };
  var DROP = { SCRIPT: 1, STYLE: 1, META: 1, LINK: 1, OBJECT: 1, EMBED: 1, FORM: 1, INPUT: 1, BUTTON: 1, SELECT: 1, TEXTAREA: 1, NOSCRIPT: 1, TITLE: 1, HEAD: 1, SVG: 1, MATH: 1, XML: 1 };
  var ATTRS = { href: 1, target: 1, rel: 1, src: 1, alt: 1, title: 1, width: 1, height: 1, colspan: 1, rowspan: 1, style: 1, class: 1, "data-checked": 1, controls: 1, allowfullscreen: 1, frameborder: 1, allow: 1, loading: 1, poster: 1, type: 1, contenteditable: 1, start: 1, "data-ww-block": 1, "data-n": 1, "data-division": 1, "data-accent": 1, "data-cols": 1, "data-ww-live": 1 };
  var STYLES = /^(color|background-color|text-align|width|max-width|float|margin|margin-left|margin-right|padding-left|font-size|vertical-align|text-decoration|font-weight|font-style)$/;
  var SAFE_IFRAME = /^https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com|player\.vimeo\.com)\//i;
  function safeUrl(u) { u = String(u || "").trim(); if (/^(javascript|vbscript|data:(?!image\/(png|jpe?g|gif|webp);))/i.test(u.replace(/\s+/g, ""))) return ""; return u; }
  function sanitize(html, opts) {
    opts = opts || {};
    var tpl = document.createElement("template"); tpl.innerHTML = String(html || "");
    (function walk(node) {
      var kids = Array.prototype.slice.call(node.childNodes);
      kids.forEach(function (c) {
        if (c.nodeType === 8) { c.remove(); return; } // comments (Word conditional comments)
        if (c.nodeType !== 1) return;
        var tag = c.tagName.toUpperCase();
        if (DROP[tag] || /:/.test(c.tagName)) { if (/:/.test(c.tagName) && !DROP[tag]) { unwrap(c); return walk(node); } c.remove(); return; }
        if (tag === "FONT") { var sp = document.createElement("span"); if (c.getAttribute("color")) sp.style.color = c.getAttribute("color"); while (c.firstChild) sp.appendChild(c.firstChild); c.replaceWith(sp); c = sp; tag = "SPAN"; }
        if (!ALLOWED[tag]) { walk(c); unwrap(c); return; }
        if (tag === "IFRAME" && (opts.email || !SAFE_IFRAME.test(c.getAttribute("src") || ""))) { c.remove(); return; }
        if (tag === "VIDEO" && opts.email) { c.remove(); return; }
        Array.prototype.slice.call(c.attributes).forEach(function (a) {
          var n = a.name.toLowerCase();
          if (!ATTRS[n] || /^on/.test(n)) { c.removeAttribute(a.name); return; }
          if (n === "href" || n === "src" || n === "poster") { var u = safeUrl(a.value); if (!u) c.removeAttribute(a.name); else c.setAttribute(a.name, u); }
          if (n === "class") { var cl = a.value.split(/\s+/).filter(function (x) { return /^ww-/.test(x); }).join(" "); if (cl) c.setAttribute("class", cl); else c.removeAttribute("class"); }
          if (n === "style") {
            var keep = []; a.value.split(";").forEach(function (d) { var p = d.split(":"); if (p.length < 2) return; var k = p[0].trim().toLowerCase(), v = p.slice(1).join(":").trim();
              if (STYLES.test(k) && !/expression|url\(|javascript/i.test(v) && !/mso-/i.test(k)) keep.push(k + ":" + v); });
            if (keep.length) c.setAttribute("style", keep.join(";")); else c.removeAttribute("style");
          }
          if (n === "contenteditable" && !(c.classList && (c.classList.contains("ww-video") || c.classList.contains("ww-auto")))) c.removeAttribute(a.name);
        });
        if (tag === "A") { if (c.getAttribute("target") === "_blank") c.setAttribute("rel", "noopener noreferrer"); }
        if (tag === "SPAN" && !c.attributes.length) { walk(c); unwrap(c); return; }
        walk(c);
      });
    })(tpl.content);
    function unwrap(n) { var p = n.parentNode; if (!p) return; while (n.firstChild) p.insertBefore(n.firstChild, n); p.removeChild(n); }
    var out = tpl.innerHTML.replace(/(<p>(\s|&nbsp;|<br>)*<\/p>\s*){3,}/g, "<p><br></p>");
    return out.trim();
  }
  W.sanitizeHTML = sanitize;
  /* Interactive blocks for pages (About etc.). "ww-auto" blocks are filled with live data on the website;
     the others are normal editable content that the website turns interactive (timeline, FAQ accordion, cards). */
  function autoBlock(kind, icon, title, text) { return '<div class="ww-auto ww-auto-' + kind + '" contenteditable="false"><p><strong>' + icon + " " + title + "</strong><br>" + text + "</p></div><p><br></p>"; }
  W.writerBlocks = [
    { id: "stats", label: "Live league numbers", html: autoBlock("stats", "📊", "Live league numbers", "Clubs, players, matches played and goals, counted up live on the website.") },
    { id: "divisions", label: "Divisions explorer", html: autoBlock("divisions", "🏆", "Divisions explorer", "A tab for each division with its clubs and logos, linking to each team portal.") },
    { id: "teams", label: "Club logo wall", html: autoBlock("teams", "🛡️", "Club logo wall", "Every club's logo, linking to its team portal.") },
    { id: "leaders", label: "Season stars", html: autoBlock("leaders", "⭐", "Season stars", "Top scorer, top assists and MVP, with a link to the Fan Vote.") },
    { id: "timeline", label: "Timeline", html: '<div class="ww-timeline"><div class="ww-tl-item"><h4>2018</h4><p>The league is founded with 12 clubs from across the west.</p></div><div class="ww-tl-item"><h4>2021</h4><p>Division One and Division Two are added, with promotion and relegation.</p></div><div class="ww-tl-item"><h4>2026</h4><p>Four divisions, a cup competition and a new home for fans online.</p></div></div><p><br></p>' },
    { id: "faq", label: "FAQ (questions & answers)", html: '<div class="ww-faq"><div class="ww-faq-item"><h4>How does a club join the league?</h4><p>Contact the league office before the registration deadline. New clubs start in the lowest division.</p></div><div class="ww-faq-item"><h4>How are promotion and relegation decided?</h4><p>By final league position. Each division\'s zones are shown on the Standings page.</p></div><div class="ww-faq-item"><h4>How can I become a referee?</h4><p>Send us your details through the contact page and we will invite you to the next training day.</p></div></div><p><br></p>' },
    { id: "cards", label: "Value cards", html: '<div class="ww-cards"><div class="ww-card"><h4>⚽ Fair play</h4><p>Respect for opponents, officials and fans in every match.</p></div><div class="ww-card"><h4>🌱 Grassroots</h4><p>A path for every player, from the local pitch to the top flight.</p></div><div class="ww-card"><h4>🤝 Community</h4><p>Clubs at the heart of their towns, bringing people together.</p></div></div><p><br></p>' },
    { id: "cta", label: "Call to action", html: '<div class="ww-cta"><h3>Join the league</h3><p>Clubs, players, referees, volunteers and sponsors: there is a place for you.</p><p><a class="ww-btn" href="/contact">Contact the league</a></p></div><p><br></p>' }
  ];

  function fromWord(html) {
    // Microsoft Word / Google Docs clean-up before the general sanitizer
    return String(html || "")
      .replace(/<!--\[if[\s\S]*?<!\[endif\]-->/gi, "")
      .replace(/<o:p>[\s\S]*?<\/o:p>/gi, "")
      .replace(/<b style="font-weight:normal;"[^>]*>([\s\S]*?)<\/b>/gi, "$1")       // Google Docs wrapper
      .replace(/<span[^>]*font-weight:\s*(700|bold)[^>]*>([\s\S]*?)<\/span>/gi, "<strong>$2</strong>")
      .replace(/<span[^>]*font-style:\s*italic[^>]*>([\s\S]*?)<\/span>/gi, "<em>$1</em>")
      .replace(/class="?Mso[a-zA-Z]+"?/g, "");
  }

  /* ---------------------------------------------------------------- video */
  function videoEmbed(url) {
    url = String(url || "").trim(); var m;
    if ((m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i))) return '<div class="ww-video" contenteditable="false"><iframe src="https://www.youtube-nocookie.com/embed/' + m[1] + '" title="YouTube video" frameborder="0" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div><p><br></p>';
    if ((m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i))) return '<div class="ww-video" contenteditable="false"><iframe src="https://player.vimeo.com/video/' + m[1] + '" title="Vimeo video" frameborder="0" allow="fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe></div><p><br></p>';
    if (/^https?:\/\/.+\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) return '<div class="ww-video" contenteditable="false"><video src="' + esc(url) + '" controls></video></div><p><br></p>';
    return null;
  }
  W.videoEmbed = videoEmbed;

  /* ---------------------------------------------------------------- resizable panes (Update 61)
     W.splitPanes(grid, {key, def, min, max, stack}) : grid has two children [main, side]. Adds a handle
     between them that can be dragged left/right (or moved with the arrow keys) to give the writer more room,
     double-click to reset, and a button to hide/show the side column. Width is remembered per key. */
  W.splitPanes = function (grid, o) {
    o = o || {}; if (!grid || grid.__wsp || grid.children.length < 2) return;
    grid.__wsp = true; injectSplitCss();
    var key = "wcnl:split:" + (o.key || "x"), min = o.min || 220, max = o.max || 720, stack = o.stack || 1100;
    var main = grid.children[0], side = grid.children[1];
    var saved = null; try { saved = JSON.parse(localStorage.getItem(key) || "null"); } catch (e) {}
    var w = saved && saved.w ? saved.w : null, hidden = !!(saved && saved.hidden);
    function defW() { var d = o.def || 330; return d < 1 ? Math.round(grid.clientWidth * d) : d; }
    var h = document.createElement("div"); h.className = "wsp-h"; h.setAttribute("role", "separator"); h.setAttribute("aria-orientation", "vertical");
    h.setAttribute("aria-label", "Drag to resize. Double-click to reset."); h.tabIndex = 0; h.title = "Drag left or right to resize · double-click to reset";
    h.innerHTML = '<span class="wsp-grip" aria-hidden="true"></span><button type="button" class="wsp-tg" aria-label="Hide side panel" title="Hide side panel"></button>';
    var tg = h.querySelector(".wsp-tg");
    grid.insertBefore(h, side); grid.classList.add("wsp");
    function save() { try { localStorage.setItem(key, JSON.stringify({ w: w, hidden: hidden })); } catch (e) {} }
    function apply() {
      var narrow = window.innerWidth <= stack;
      grid.classList.toggle("wsp-stacked", narrow); grid.classList.toggle("wsp-hidden", hidden && !narrow);
      if (narrow) { grid.style.gridTemplateColumns = ""; return; }
      var cw = grid.clientWidth, sw = Math.max(min, Math.min(max, w || defW(), cw - 360));
      grid.style.gridTemplateColumns = hidden ? "minmax(0,1fr) 22px 0px" : "minmax(0,1fr) 22px " + sw + "px";
      side.style.display = hidden ? "none" : "";
      h.setAttribute("aria-valuenow", String(Math.round(sw)));
      tg.setAttribute("aria-label", hidden ? "Show side panel" : "Hide side panel"); tg.title = tg.getAttribute("aria-label");
      tg.classList.toggle("open", hidden);
    }
    var drag = null;
    h.addEventListener("pointerdown", function (e) {
      if (e.target === tg || window.innerWidth <= stack) return;
      if (hidden) { hidden = false; }
      drag = { x: e.clientX, w: side.getBoundingClientRect().width || defW() }; h.setPointerCapture(e.pointerId); grid.classList.add("wsp-drag"); e.preventDefault();
    });
    h.addEventListener("pointermove", function (e) { if (!drag) return; w = Math.round(drag.w - (e.clientX - drag.x)); if (w < min - 80) { hidden = true; w = drag.w; } else { hidden = false; w = Math.max(min, Math.min(max, w)); } apply(); });
    function end() { if (!drag) return; drag = null; grid.classList.remove("wsp-drag"); save(); }
    h.addEventListener("pointerup", end); h.addEventListener("pointercancel", end);
    h.addEventListener("dblclick", function (e) { if (e.target === tg) return; w = null; hidden = false; save(); apply(); });
    h.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return; e.preventDefault();
      w = Math.max(min, Math.min(max, (w || defW()) + (e.key === "ArrowLeft" ? 40 : -40))); hidden = false; save(); apply();
    });
    tg.addEventListener("click", function () { hidden = !hidden; save(); apply(); });
    window.addEventListener("resize", apply);
    apply(); setTimeout(apply, 60);
    return { apply: apply };
  };
  var splitCss = false;
  function injectSplitCss() {
    if (splitCss) return; splitCss = true;
    var s = document.createElement("style"); s.setAttribute("data-wcnl", "split-panes");
    s.textContent = [
      ".wsp{display:grid!important;column-gap:0!important;align-items:start}.wsp>:first-child{min-width:0}.wsp>:last-child{min-width:0}",
      ".wsp-h{position:sticky;top:90px;align-self:stretch;min-height:120px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;cursor:col-resize;touch-action:none;outline:none;border-radius:8px}",
      ".wsp-h:before{content:'';position:absolute;top:0;bottom:0;left:50%;width:2px;transform:translateX(-50%);background:hsl(var(--border,214 32% 91%));border-radius:2px;transition:background .15s}",
      ".wsp-h:hover:before,.wsp-h:focus-visible:before,.wsp-drag .wsp-h:before{background:#c9a227;width:3px}",
      ".wsp-grip{position:relative;margin-top:40px;width:14px;height:44px;border-radius:7px;background:hsl(var(--card,0 0% 100%));border:1px solid hsl(var(--border,214 32% 91%));box-shadow:0 1px 3px rgba(0,0,0,.08)}",
      ".wsp-grip:after{content:'';position:absolute;inset:12px 4px;background:repeating-linear-gradient(90deg,#94a3b8 0 1.5px,transparent 1.5px 4px)}",
      ".wsp-h:hover .wsp-grip,.wsp-h:focus-visible .wsp-grip{border-color:#c9a227}",
      ".wsp-tg{position:relative;margin-top:8px;width:20px;height:20px;border-radius:50%;border:1px solid hsl(var(--border,214 32% 91%));background:hsl(var(--card,0 0% 100%));cursor:pointer;padding:0}",
      ".wsp-tg:after{content:'';position:absolute;left:6px;top:5px;width:6px;height:6px;border-right:2px solid #64748b;border-top:2px solid #64748b;transform:rotate(45deg)}",
      ".wsp-tg.open:after{left:7px;transform:rotate(-135deg)}.wsp-tg:hover{border-color:#c9a227}",
      ".wsp-drag{user-select:none;cursor:col-resize}.wsp-drag iframe{pointer-events:none}",
      ".wsp-stacked{grid-template-columns:minmax(0,1fr)!important;row-gap:16px}.wsp-stacked>.wsp-h{display:none}.wsp-stacked>:last-child{display:block!important}",
      "html.dark .wsp-grip,html.dark .wsp-tg{background:#0f172a;border-color:#334155}"
    ].join("\n");
    document.head.appendChild(s);
  }

  /* ---------------------------------------------------------------- upload */
  function readUrl(file) { return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = function () { rej(new Error("Couldn't read the file")); }; fr.readAsDataURL(file); }); }
  function uploadImage(file) {
    if (!/^image\/(jpeg|png|webp|gif)$/i.test(file.type || "")) return Promise.reject(new Error("Use a JPG, PNG, WebP or GIF image."));
    return readUrl(file).then(function (data) {
      return fetch("/api/wcnl_editor.php?action=upload", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: JSON.stringify({ image: data }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.success) throw new Error(j.message || "Upload failed"); return j.data.url; }); });
    });
  }
  W.uploadEditorImage = uploadImage;

  /* ---------------------------------------------------------------- styles */
  var CSS = [
    ".ww{border:1px solid hsl(var(--border,214 32% 91%));border-radius:12px;background:hsl(var(--card,0 0% 100%));color:hsl(var(--foreground,222 47% 11%));display:flex;flex-direction:column;position:relative;font-family:Roboto,system-ui,-apple-system,'Segoe UI',Arial,sans-serif}",
    ".ww-bar{display:flex;flex-wrap:wrap;gap:2px;align-items:center;padding:6px 8px;border-bottom:1px solid hsl(var(--border,214 32% 91%));background:hsl(var(--muted,210 40% 96%) / .55);border-radius:12px 12px 0 0;position:sticky;top:0;z-index:5}",
    ".ww-g{display:flex;gap:1px;align-items:center;padding-right:6px;margin-right:4px;border-right:1px solid hsl(var(--border,214 32% 91%))}.ww-g:last-child{border-right:0}",
    ".ww-b{display:inline-flex;align-items:center;justify-content:center;min-width:32px;height:32px;padding:0 6px;border:0;border-radius:7px;background:transparent;color:inherit;cursor:pointer;font-family:inherit;font-size:13px;font-weight:500;line-height:1;gap:4px}",
    ".ww-b:hover{background:hsl(var(--muted,210 40% 96%))}.ww-b.on{background:#0a1f44;color:#fff}.ww-b:disabled{opacity:.4;cursor:default}",
    ".ww-b:focus-visible,.ww-sel:focus-visible{outline:2px solid #c9a227;outline-offset:1px}",
    ".ww-sel{height:32px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:7px;background:hsl(var(--background,0 0% 100%));color:inherit;font-family:inherit;font-size:13px;padding:0 6px;max-width:150px}",
    ".ww-sw{display:block;height:3px;width:16px;border-radius:2px;margin-top:-4px}",
    ".ww-scroll{overflow:auto;flex:1;background:hsl(var(--muted,210 40% 96%) / .35)}",
    ".ww-page{max-width:820px;margin:0 auto;padding:22px 16px}",
    ".ww-doc{min-height:var(--ww-min,360px);outline:none;background:hsl(var(--card,0 0% 100%));border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px;padding:34px 40px;box-shadow:0 1px 3px rgba(0,0,0,.06);font-size:16.5px;line-height:1.7;word-wrap:break-word}",
    "@media(max-width:640px){.ww-doc{padding:18px 16px}.ww-page{padding:10px 6px}}",
    ".ww-doc:empty:before{content:attr(data-ph);color:hsl(var(--muted-foreground,215 16% 47%));pointer-events:none}",
    ".ww-src{width:100%;min-height:var(--ww-min,360px);border:0;padding:16px;font:13px/1.55 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;background:#0b1220;color:#e2e8f0;resize:vertical;box-sizing:border-box}",
    ".ww-foot{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;padding:6px 12px;border-top:1px solid hsl(var(--border,214 32% 91%));font-size:12.5px;color:hsl(var(--muted-foreground,215 16% 47%));border-radius:0 0 12px 12px}",
    ".ww-foot .sp{flex:1}.ww-foot select{height:26px;font-size:12px}.ww-foot label{display:inline-flex;gap:5px;align-items:center;cursor:pointer}",
    /* content styles (also used by previews) */
    ".ww-doc h1,.ww-prose h1{font-size:2em;margin:.6em 0 .3em;line-height:1.2}.ww-doc h2,.ww-prose h2{font-size:1.55em;margin:1.1em 0 .4em;line-height:1.25;color:#0a1f44}.ww-doc h3,.ww-prose h3{font-size:1.25em;margin:1em 0 .35em}.ww-doc h4,.ww-prose h4{font-size:1.05em;margin:1em 0 .3em;text-transform:uppercase;letter-spacing:.04em}",
    ".ww-doc p,.ww-prose p{margin:0 0 .9em}.ww-doc a,.ww-prose a{color:#1d4ed8;text-decoration:none;font-weight:500}",
    ".ww-doc blockquote,.ww-prose blockquote{margin:1.2em 0;padding:.4em 1.1em;border-left:4px solid #c9a227;background:rgba(201,162,39,.08);border-radius:0 8px 8px 0;font-style:italic}",
    ".ww-doc pre,.ww-prose pre{background:#0b1220;color:#e2e8f0;padding:12px 14px;border-radius:8px;overflow:auto;font-size:.88em}.ww-doc code,.ww-prose code{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.9em}",
    ".ww-doc ul,.ww-doc ol,.ww-prose ul,.ww-prose ol{padding-left:1.6em;margin:0 0 .9em}.ww-doc li,.ww-prose li{margin:.2em 0}",
    "ul.ww-check{list-style:none;padding-left:.3em}ul.ww-check li{position:relative;padding-left:1.8em}ul.ww-check li:before{content:'';position:absolute;left:0;top:.3em;width:1.05em;height:1.05em;border:2px solid #94a3b8;border-radius:4px;box-sizing:border-box;cursor:pointer}",
    "ul.ww-check li[data-checked=true]{color:#64748b;text-decoration:line-through}ul.ww-check li[data-checked=true]:before{background:#16a34a;border-color:#16a34a;box-shadow:inset 0 0 0 2px #fff}",
    ".ww-doc hr,.ww-prose hr{border:0;height:2px;background:linear-gradient(90deg,transparent,#c9a227,transparent);margin:1.6em 0}",
    ".ww-doc table,.ww-prose table{border-collapse:collapse;width:100%;margin:1em 0;font-size:.95em}.ww-doc th,.ww-doc td,.ww-prose th,.ww-prose td{border:1px solid #cbd5e1;padding:7px 10px;text-align:left;vertical-align:top;min-width:40px}",
    ".ww-doc th,.ww-prose th{background:#0a1f44;color:#fff;font-weight:600}.ww-doc tbody tr:nth-child(even) td,.ww-prose tbody tr:nth-child(even) td{background:rgba(148,163,184,.1)}",
    ".ww-doc td.ww-cur,.ww-doc th.ww-cur{outline:2px solid #c9a227;outline-offset:-2px}",
    ".ww-doc figure,.ww-prose figure{margin:1.2em auto;display:table;max-width:100%}.ww-doc figure img,.ww-prose figure img{max-width:100%;height:auto;border-radius:8px;display:block}",
    ".ww-doc img,.ww-prose img{max-width:100%;height:auto}.ww-doc figcaption,.ww-prose figcaption{display:table-caption;caption-side:bottom;font-size:.85em;color:#64748b;text-align:center;padding-top:6px}",
    "figure.ww-w-s{width:30%}figure.ww-w-m{width:55%}figure.ww-w-l{width:80%}figure.ww-w-f{width:100%}",
    "figure.ww-left{float:left;margin:.3em 1.2em .8em 0}figure.ww-right{float:right;margin:.3em 0 .8em 1.2em}figure.ww-center{margin-left:auto;margin-right:auto;float:none}",
    "@media(max-width:640px){figure.ww-left,figure.ww-right{float:none;width:100%!important;margin:1em 0}}",
    ".ww-doc figure.ww-sel-img img{outline:3px solid #c9a227;outline-offset:2px}",
    ".ww-video{position:relative;padding-top:56.25%;margin:1.2em 0;border-radius:10px;overflow:hidden;background:#000}.ww-video iframe,.ww-video video{position:absolute;inset:0;width:100%;height:100%;border:0}",
    ".ww-doc .ww-video:after{content:'Video · click to select, Delete to remove';position:absolute;left:8px;top:8px;background:rgba(0,0,0,.6);color:#fff;font-size:11px;padding:3px 7px;border-radius:5px;pointer-events:none}",
    ".ww-doc .ww-video.ww-sel-img{outline:3px solid #c9a227}",
    ".ww-doc .ww-auto{margin:1em 0;padding:14px 16px;border:2px dashed #c9a227;border-radius:12px;background:rgba(201,162,39,.08);cursor:pointer;user-select:none}.ww-doc .ww-auto p{margin:0}.ww-doc .ww-auto.ww-sel-img{outline:3px solid #c9a227;border-style:solid}",
    ".ww-doc .ww-timeline{margin:1em 0;padding-left:18px;border-left:3px solid #c9a227}.ww-doc .ww-tl-item{margin:0 0 12px}.ww-doc .ww-tl-item h4{margin:0;color:#c9a227}",
    ".ww-doc .ww-faq{margin:1em 0;border:1px solid hsl(var(--border,214 32% 91%));border-radius:12px;padding:4px 14px}.ww-doc .ww-faq-item{padding:8px 0;border-bottom:1px dashed hsl(var(--border,214 32% 91%))}.ww-doc .ww-faq-item:last-child{border:0}.ww-doc .ww-faq-item h4{margin:0 0 4px}.ww-doc .ww-faq-item p{margin:0}",
    ".ww-doc .ww-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:1em 0}.ww-doc .ww-card{padding:12px;border:1px solid hsl(var(--border,214 32% 91%));border-top:3px solid #c9a227;border-radius:10px}.ww-doc .ww-card h4{margin:0 0 4px}.ww-doc .ww-card p{margin:0}",
    ".ww-doc .ww-cta{margin:1em 0;padding:16px 18px;border-radius:12px;background:#0a1f44;color:#fff}.ww-doc .ww-cta h3{margin:0 0 4px;color:#e9c84a}.ww-doc .ww-cta p{margin:0 0 6px}",
    ".ww-callout{border-radius:10px;padding:.8em 1.1em;margin:1.1em 0;border:1px solid;border-left-width:5px}.ww-callout p:last-child{margin-bottom:0}",
    ".ww-info{background:#eff6ff;border-color:#bfdbfe;border-left-color:#2563eb;color:#1e3a8a}.ww-success{background:#f0fdf4;border-color:#bbf7d0;border-left-color:#16a34a;color:#14532d}",
    ".ww-warning{background:#fffbeb;border-color:#fde68a;border-left-color:#d97706;color:#78350f}.ww-gold{background:#0a1f44;border-color:#0a1f44;border-left-color:#c9a227;color:#fff}",
    "a.ww-btn,.ww-prose a.ww-btn{display:inline-block;background:#c9a227;color:#0a1f44!important;font-weight:700;padding:.6em 1.3em;border-radius:999px;border:0!important}",
    "mark{background:#fef08a;padding:0 .1em;border-radius:2px}",
    /* popovers & dialogs */
    ".ww-pop{position:fixed;z-index:2147483200;background:hsl(var(--popover,0 0% 100%));color:hsl(var(--popover-foreground,222 47% 11%));border:1px solid hsl(var(--border,214 32% 91%));border-radius:12px;box-shadow:0 16px 40px rgba(0,0,0,.2);padding:10px;min-width:220px;max-width:min(360px,94vw);font-size:13.5px}",
    ".ww-pop h4{margin:0 0 8px;font-size:13px;font-weight:600}.ww-pop input[type=text],.ww-pop input[type=url],.ww-pop textarea{width:100%;box-sizing:border-box;border:1px solid hsl(var(--border,214 32% 91%));border-radius:7px;padding:7px 9px;margin:0 0 8px;font:inherit;background:hsl(var(--background,0 0% 100%));color:inherit}",
    ".ww-pop .row{display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap}.ww-pop .pb{border:1px solid hsl(var(--border,214 32% 91%));background:hsl(var(--background,0 0% 100%));color:inherit;border-radius:7px;padding:6px 11px;cursor:pointer;font:inherit}",
    ".ww-pop .pb.p{background:#0a1f44;color:#fff;border-color:#0a1f44}.ww-pop .hint{font-size:12px;color:hsl(var(--muted-foreground,215 16% 47%));margin:0 0 8px}",
    ".ww-sws{display:grid;grid-template-columns:repeat(8,22px);gap:5px}.ww-sws button{width:22px;height:22px;border-radius:5px;border:1px solid rgba(0,0,0,.15);cursor:pointer;padding:0}",
    ".ww-grid{display:grid;grid-template-columns:repeat(8,18px);gap:3px}.ww-grid span{width:18px;height:18px;border:1px solid #cbd5e1;border-radius:3px}.ww-grid span.on{background:#c9a227;border-color:#a8861b}",
    ".ww-chars{display:grid;grid-template-columns:repeat(10,1fr);gap:3px}.ww-chars button{border:1px solid hsl(var(--border,214 32% 91%));background:transparent;color:inherit;border-radius:5px;height:28px;cursor:pointer;font-size:15px}",
    ".ww-chars button:hover,.ww-menu button:hover{background:hsl(var(--muted,210 40% 96%))}",
    ".ww-menu{display:grid;gap:2px}.ww-menu button{text-align:left;border:0;background:transparent;color:inherit;padding:7px 9px;border-radius:7px;cursor:pointer;font:inherit;display:flex;gap:8px;align-items:center}",
    ".ww-ctx{display:none;flex-wrap:wrap;gap:4px;align-items:center;padding:5px 8px;border-bottom:1px solid hsl(var(--border,214 32% 91%));background:rgba(201,162,39,.12);font-size:12.5px}.ww-ctx.on{display:flex}",
    ".ww-ctx b{margin-right:4px}.ww-ctx button{border:1px solid hsl(var(--border,214 32% 91%));background:hsl(var(--background,0 0% 100%));color:inherit;border-radius:6px;padding:4px 8px;font:inherit;cursor:pointer}.ww-ctx button.on{background:#0a1f44;color:#fff}",
    ".ww-find{display:none;gap:6px;align-items:center;flex-wrap:wrap;padding:6px 8px;border-bottom:1px solid hsl(var(--border,214 32% 91%));font-size:13px}.ww-find.on{display:flex}",
    ".ww-find input[type=checkbox]{height:auto;min-width:0;width:auto;padding:0;accent-color:#0a1f44}.ww-find label{display:inline-flex;gap:5px;align-items:center;white-space:nowrap}.ww-find input:not([type=checkbox]){height:30px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:7px;padding:0 8px;background:hsl(var(--background,0 0% 100%));color:inherit;font:inherit;min-width:150px}",
    ".ww-find button{height:30px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:7px;padding:0 10px;background:hsl(var(--background,0 0% 100%));color:inherit;cursor:pointer;font:inherit}",
    ".ww.ww-full{position:fixed;inset:0;z-index:2147483100;border-radius:0;border:0}.ww.ww-full .ww-bar{border-radius:0}.ww.ww-full .ww-page{max-width:860px;padding-top:40px}",
    "body.ww-noscroll{overflow:hidden}",
    ".ww-drop{outline:3px dashed #c9a227;outline-offset:-8px}",
    ".ww-toast{position:absolute;right:12px;bottom:44px;background:#0a1f44;color:#fff;padding:8px 12px;border-radius:8px;font-size:13px;z-index:6;box-shadow:0 8px 20px rgba(0,0,0,.25)}.ww-toast.err{background:#991b1b}",
    ".ww-keys{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;font-size:13px}.ww-keys kbd{font:12px ui-monospace,Menlo,monospace;background:hsl(var(--muted,210 40% 96%));border:1px solid hsl(var(--border,214 32% 91%));border-radius:5px;padding:1px 6px;white-space:nowrap}",
    /* dark */
    "html.dark .ww-doc{background:#0f172a;border-color:#1e293b;box-shadow:none}html.dark .ww-scroll{background:#0b1120}html.dark .ww-doc h2,html.dark .ww-prose h2{color:#f1d77a}",
    "html.dark .ww-doc a,html.dark .ww-prose a{color:#93c5fd}html.dark .ww-doc th,html.dark .ww-prose th{background:#1e3a8a}",
    "html.dark .ww-doc th,html.dark .ww-doc td,html.dark .ww-prose th,html.dark .ww-prose td{border-color:#334155}html.dark .ww-b.on{background:#c9a227;color:#0a1f44}",
    "html.dark .ww-info{background:#0c1a33;border-color:#1e3a8a;color:#bfdbfe}html.dark .ww-success{background:#052e16;border-color:#14532d;color:#bbf7d0}html.dark .ww-warning{background:#2a1a05;border-color:#78350f;color:#fde68a}",
    "html.dark mark{background:#854d0e;color:#fef9c3}html.dark .ww-pop .pb.p{background:#c9a227;color:#0a1f44;border-color:#c9a227}"
  ].join("\n");
  function addCss() { if (document.querySelector("style[data-wcnl=writer]")) return; var s = el("style", { "data-wcnl": "writer" }); s.textContent = CSS; document.head.appendChild(s); }
  W.writerCss = function () { addCss(); };

  /* ---------------------------------------------------------------- popover */
  var openPop = null;
  function closePop() { if (openPop) { openPop.remove(); openPop = null; document.removeEventListener("mousedown", outside, true); document.removeEventListener("keydown", popKey, true); } }
  function outside(e) { if (openPop && !openPop.contains(e.target) && !(openPop.__anchor && openPop.__anchor.contains(e.target))) closePop(); }
  function popKey(e) { if (e.key === "Escape" && openPop) { e.stopPropagation(); closePop(); } }
  function pop(anchor, content) {
    closePop(); addCss();
    var p = el("div", { class: "ww-pop", role: "dialog" }, [content]); p.__anchor = anchor;
    document.body.appendChild(p);
    var r = anchor.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    var left = Math.max(8, Math.min(r.left, innerWidth - w - 8)), top = r.bottom + 6; if (top + h > innerHeight - 8) top = Math.max(8, r.top - h - 6);
    p.style.left = left + "px"; p.style.top = top + "px";
    openPop = p;
    setTimeout(function () { document.addEventListener("mousedown", outside, true); document.addEventListener("keydown", popKey, true); var f = p.querySelector("input,textarea"); if (f) f.focus(); }, 0);
    return p;
  }

  var COLORS = ["#000000", "#334155", "#64748b", "#94a3b8", "#cbd5e1", "#ffffff", "#0a1f44", "#c9a227",
    "#b91c1c", "#ea580c", "#d97706", "#65a30d", "#16a34a", "#0891b2", "#2563eb", "#7c3aed", "#fee2e2", "#ffedd5", "#fef3c7", "#ecfccb", "#dcfce7", "#cffafe", "#dbeafe", "#ede9fe"];
  var HIGHLIGHTS = ["#fef08a", "#bbf7d0", "#bfdbfe", "#fbcfe8", "#fed7aa", "#e9d5ff", "#fecaca", "transparent"];
  var CHARS = "€ £ $ ¥ © ® ™ ° ± × ÷ ≈ ≠ ≤ ≥ ½ ¼ ¾ ² ³ µ § ¶ • … – — « » ‘ ’ “ ” ← → ↑ ↓ ✓ ✗ ★ ☆ ⚽ 🏆 🥇 🥈 🥉 🔥 👏 💪 🎉 📣 📅 🏟 ⏱ 🟨 🟥 🇰🇪".split(" ");

  /* ================================================================= Writer */
  W.Writer = function (opts) {
    opts = opts || {}; addCss();
    var mode = opts.mode || "article", email = mode === "email";
    var root = el("div", { class: "ww", "data-mode": mode });
    root.style.setProperty("--ww-min", (opts.minHeight || 380) + "px");
    var doc = el("div", { class: "ww-doc", contenteditable: "true", spellcheck: "true", lang: "en-GB", role: "textbox", "aria-multiline": "true", "aria-label": opts.label || "Document", "data-ph": opts.placeholder || "Start writing…" });
    var src = el("textarea", { class: "ww-src", spellcheck: "false", "aria-label": "HTML source" }); src.style.display = "none";
    var ctx = el("div", { class: "ww-ctx" }), findBar = el("div", { class: "ww-find" });
    var foot = el("div", { class: "ww-foot" });
    var page = el("div", { class: "ww-page" }, [doc]);
    var scroller = el("div", { class: "ww-scroll" }, [page, src]);
    var sourceMode = false, savedRange = null, history = [], hpos = -1, htimer = null, lastHTML = "";

    function toast(msg, err) { var t = el("div", { class: "ww-toast" + (err ? " err" : ""), text: msg }); root.appendChild(t); setTimeout(function () { t.remove(); }, 3200); }

    /* --- selection helpers --- */
    function saveSel() { var s = window.getSelection(); if (s.rangeCount && doc.contains(s.getRangeAt(0).commonAncestorContainer)) savedRange = s.getRangeAt(0).cloneRange(); }
    function restoreSel() { doc.focus(); if (savedRange) { var s = window.getSelection(); s.removeAllRanges(); s.addRange(savedRange); } }
    function curBlock() { var s = window.getSelection(); if (!s.rangeCount) return null; var n = s.anchorNode; while (n && n !== doc) { if (n.nodeType === 1 && /^(P|H[1-6]|LI|BLOCKQUOTE|PRE|DIV|TD|TH|FIGCAPTION)$/.test(n.tagName)) return n; n = n.parentNode; } return null; }
    function closest(sel) { var s = window.getSelection(); if (!s.rangeCount) return null; var n = s.anchorNode; n = n && (n.nodeType === 1 ? n : n.parentElement); var c = n && n.closest ? n.closest(sel) : null; return c && doc.contains(c) ? c : null; }
    function exec(c, v) { if (sourceMode) return; restoreSel(); try { document.execCommand("styleWithCSS", false, c === "foreColor" || c === "hiliteColor"); } catch (e) {} document.execCommand(c, false, v == null ? null : v); try { document.execCommand("styleWithCSS", false, false); } catch (e) {} changed(true); refresh(); }
    function insertHTML(h) { if (sourceMode) { var p = src.selectionStart || src.value.length; src.value = src.value.slice(0, p) + h + src.value.slice(src.selectionEnd || p); changed(true); return; } restoreSel(); if (/data-ww-block=|class="ww-(auto|faq|tabs|cards|timeline|steps|counters|cta)\b/.test(h) && placeBlock(h)) { changed(true); return; } document.execCommand("insertHTML", false, h); saveSel(); changed(true); }
    // Interactive blocks are put in as whole nodes after the paragraph holding the caret (Chrome breaks
    // contenteditable=false boxes when they go through execCommand), never inside another block.
    function placeBlock(h) {
      var s = window.getSelection(), at = null;
      if (s.rangeCount && doc.contains(s.getRangeAt(0).startContainer)) { at = s.getRangeAt(0).startContainer; if (at === doc) at = doc.childNodes[s.getRangeAt(0).startOffset] || null; }
      while (at && at.parentNode && at.parentNode !== doc) at = at.parentNode;
      if (at && at.parentNode !== doc) at = null;
      var t = document.createElement("template"); t.innerHTML = h; var nodes = [].slice.call(t.content.childNodes);
      if (!nodes.length) return false;
      if (at && at.nodeType === 1 && at.tagName === "P" && !at.textContent.trim() && !at.querySelector("img,iframe,video")) { at.replaceWith(t.content); }
      else if (at) at.after(t.content); else doc.appendChild(t.content);
      var last = nodes[nodes.length - 1]; if (!last.tagName || last.tagName !== "P") { last = document.createElement("p"); last.innerHTML = "<br>"; nodes[nodes.length - 1].after(last); }
      doc.focus(); var r = document.createRange(); r.setStart(last, 0); r.collapse(true); s.removeAllRanges(); s.addRange(r); savedRange = r.cloneRange();
      return true;
    }

    /* --- history (own undo stack, survives table/image edits) --- */
    function caretOffset() { var s = window.getSelection(); if (!s.rangeCount || !doc.contains(s.anchorNode)) return -1; var r = document.createRange(); r.selectNodeContents(doc); r.setEnd(s.anchorNode, s.anchorOffset); return r.toString().length; }
    function setCaret(off) { if (off < 0) return; var w = document.createTreeWalker(doc, NodeFilter.SHOW_TEXT), n, c = 0; while ((n = w.nextNode())) { if (c + n.length >= off) { var r = document.createRange(); r.setStart(n, off - c); r.collapse(true); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); return; } c += n.length; } }
    function snap(now) { clearTimeout(htimer); var f = function () { var h = doc.innerHTML; if (history[hpos] && history[hpos].h === h) return; history = history.slice(0, hpos + 1); history.push({ h: h, c: caretOffset() }); if (history.length > 200) history.shift(); hpos = history.length - 1; updUndo(); }; if (now) f(); else htimer = setTimeout(f, 450); }
    function undo() { snap(true); if (hpos <= 0) return; hpos--; doc.innerHTML = history[hpos].h; setCaret(history[hpos].c); emit(); updUndo(); }
    function redo() { if (hpos >= history.length - 1) return; hpos++; doc.innerHTML = history[hpos].h; setCaret(history[hpos].c); emit(); updUndo(); }
    function updUndo() { if (B.undo) B.undo.disabled = hpos <= 0; if (B.redo) B.redo.disabled = hpos >= history.length - 1; }

    /* --- change & stats --- */
    var statsEl = el("span"), saveSlot = el("span", { class: "ww-saved" });
    function emit() { var h = getHTML(); if (h === lastHTML) return; lastHTML = h; stats(); if (opts.onChange) opts.onChange(h); }
    function changed(now) { snap(now); emit(); }
    function textOf() { return (sourceMode ? (function () { var d = document.createElement("div"); d.innerHTML = src.value; return d.innerText || d.textContent; })() : doc.innerText || "").replace(/​/g, ""); }
    function stats() {
      var t = textOf(), words = (t.match(/[\p{L}\p{N}'’-]+/gu) || []).length, chars = t.replace(/\s+/g, " ").trim().length;
      var mins = Math.max(1, Math.round(words / 200)), paras = doc.querySelectorAll("p,li,h2,h3,h4,blockquote").length;
      statsEl.textContent = words.toLocaleString() + " words · " + chars.toLocaleString() + " characters · " + (words ? mins + " min read" : "0 min read") + (email ? "" : " · " + paras + " blocks");
      return { words: words, chars: chars, minutes: words ? mins : 0, text: t };
    }

    /* --- toolbar --- */
    var B = {};
    function btn(key, title, fn, label) {
      var b = el("button", { type: "button", class: "ww-b", title: title, "aria-label": title, html: (I[key] || "") + (label ? "<span>" + esc(label) + "</span>" : "") });
      b.addEventListener("mousedown", function (e) { e.preventDefault(); saveSel(); });
      b.addEventListener("click", function (e) { fn(e, b); });
      B[key] = b; return b;
    }
    function grp(items) { return el("div", { class: "ww-g" }, items); }
    var styleSel = el("select", { class: "ww-sel", title: "Paragraph style", "aria-label": "Paragraph style" }, [
      ["p", "Normal text"], ["h2", "Heading 1"], ["h3", "Heading 2"], ["h4", "Heading 3"], ["blockquote", "Quote"], ["pre", "Code block"], ["small", "Small print"]].map(function (o) { return el("option", { value: o[0], text: o[1] }); }));
    styleSel.addEventListener("mousedown", saveSel);
    styleSel.addEventListener("change", function () { var v = styleSel.value; if (v === "small") { exec("formatBlock", "p"); var b = curBlock(); if (b) b.innerHTML = "<small>" + b.innerHTML + "</small>"; changed(true); } else exec("formatBlock", v); doc.focus(); });
    var sizeSel = el("select", { class: "ww-sel", title: "Text size", "aria-label": "Text size" }, [["", "Size"], ["2", "Small"], ["3", "Normal"], ["4", "Large"], ["5", "Larger"], ["6", "Huge"]].map(function (o) { return el("option", { value: o[0], text: o[1] }); }));
    sizeSel.addEventListener("mousedown", saveSel);
    sizeSel.addEventListener("change", function () { if (!sizeSel.value) return; exec("fontSize", sizeSel.value); var map = { 2: ".85em", 3: "1em", 4: "1.2em", 5: "1.45em", 6: "1.8em" };
      [].forEach.call(doc.querySelectorAll("font[size]"), function (f) { var sp = document.createElement("span"); sp.style.fontSize = map[f.getAttribute("size")] || "1em"; while (f.firstChild) sp.appendChild(f.firstChild); f.replaceWith(sp); }); sizeSel.value = ""; changed(true); });

    var colorSw = el("span", { class: "ww-sw", style: "background:#b91c1c" }), markSw = el("span", { class: "ww-sw", style: "background:#fef08a" });
    function swatches(list, cb) { return el("div", { class: "ww-sws" }, list.map(function (c) { return el("button", { type: "button", title: c === "transparent" ? "No highlight" : c, style: "background:" + (c === "transparent" ? "linear-gradient(135deg,#fff 45%,#ef4444 47%,#ef4444 53%,#fff 55%)" : c), onclick: function () { closePop(); cb(c); } }); })); }
    var bColor = btn("color", "Text colour", function (e, b) { pop(b, el("div", {}, [el("h4", { text: "Text colour" }), swatches(COLORS, function (c) { colorSw.style.background = c; exec("foreColor", c); }), el("div", { class: "row", style: "margin-top:8px" }, [el("button", { type: "button", class: "pb", text: "Automatic", onclick: function () { closePop(); exec("removeFormat"); } })])])); });
    bColor.appendChild(colorSw); bColor.style.flexDirection = "column";
    var bMark = btn("mark", "Highlight", function (e, b) { pop(b, el("div", {}, [el("h4", { text: "Highlight" }), swatches(HIGHLIGHTS, function (c) { if (c !== "transparent") markSw.style.background = c; exec("hiliteColor", c); })])); });
    bMark.appendChild(markSw); bMark.style.flexDirection = "column";

    function linkDialog(b) {
      var a = closest("a"), sel = window.getSelection(), txt = a ? a.textContent : (sel.rangeCount ? sel.toString() : "");
      var url = el("input", { type: "url", placeholder: "https://… or mailto:…", value: a ? a.getAttribute("href") : "" });
      var label = el("input", { type: "text", placeholder: "Text to show", value: txt });
      var nt = el("input", { type: "checkbox" }); nt.checked = a ? a.getAttribute("target") === "_blank" : !email;
      var asBtn = el("input", { type: "checkbox" }); asBtn.checked = !!(a && a.classList.contains("ww-btn"));
      function apply() {
        var u = url.value.trim(); if (!u) return; if (!/^(https?:|mailto:|tel:|\/|#|\{\{)/i.test(u)) u = "https://" + u;
        closePop(); restoreSel();
        var t = label.value.trim() || u, attrs = ' href="' + esc(u) + '"' + (nt.checked ? ' target="_blank" rel="noopener noreferrer"' : "") + (asBtn.checked ? ' class="ww-btn"' : "");
        if (a) { a.setAttribute("href", u); a.textContent = t; if (nt.checked) { a.target = "_blank"; a.rel = "noopener noreferrer"; } else { a.removeAttribute("target"); a.removeAttribute("rel"); } a.classList.toggle("ww-btn", asBtn.checked); changed(true); }
        else insertHTML("<a" + attrs + ">" + esc(t) + "</a>" + (asBtn.checked ? "&nbsp;" : ""));
      }
      url.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); apply(); } });
      pop(b, el("div", {}, [el("h4", { text: a ? "Edit link" : "Insert link" }), url, label,
        el("label", { style: "display:flex;gap:6px;align-items:center;margin:0 0 6px" }, [nt, "Open in a new tab"]),
        el("label", { style: "display:flex;gap:6px;align-items:center;margin:0 0 10px" }, [asBtn, "Show as a gold button"]),
        el("div", { class: "row" }, [a ? el("button", { type: "button", class: "pb", text: "Remove link", onclick: function () { closePop(); var p = a.parentNode; while (a.firstChild) p.insertBefore(a.firstChild, a); a.remove(); changed(true); } }) : null,
          el("button", { type: "button", class: "pb p", text: a ? "Update" : "Insert", onclick: apply })])]));
    }

    var fileIn = el("input", { type: "file", accept: "image/jpeg,image/png,image/webp,image/gif", style: "display:none" });
    fileIn.addEventListener("change", function () { var f = fileIn.files && fileIn.files[0]; fileIn.value = ""; if (f) placeImage(f); });
    function placeImage(file, alt) {
      restoreSel(); var id = "wwup" + Date.now();
      insertHTML('<figure class="ww-img ww-center ww-w-l" id="' + id + '"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="Uploading…" style="min-height:80px;background:#e2e8f0"><figcaption>Uploading image…</figcaption></figure><p><br></p>');
      (opts.uploadImage || uploadImage)(file).then(function (url) {
        var f = doc.querySelector("#" + id); if (!f) return; f.removeAttribute("id");
        var im = f.querySelector("img"); im.src = url; im.removeAttribute("style"); im.alt = alt || (file.name || "").replace(/\.[a-z]+$/i, "").replace(/[-_]+/g, " ");
        var cap = f.querySelector("figcaption"); if (cap) cap.remove(); changed(true); toast("Image added. Click it to resize, align or add a caption.");
      }).catch(function (e) { var f = doc.querySelector("#" + id); if (f) f.remove(); changed(true); toast(e.message, true); });
    }
    function imageDialog(b) {
      var url = el("input", { type: "url", placeholder: "Or paste an image link https://…" }), alt = el("input", { type: "text", placeholder: "Describe the image (alt text, helps SEO & screen readers)" });
      pop(b, el("div", {}, [el("h4", { text: "Insert image" }),
        el("p", { class: "hint", text: "Upload a photo (you can crop and adjust it first), drag one into the page, or paste it." }),
        el("div", { class: "row", style: "justify-content:flex-start;margin-bottom:10px" }, [el("button", { type: "button", class: "pb p", text: "Upload from computer…", onclick: function () { closePop(); fileIn.click(); } })]),
        url, alt, el("div", { class: "row" }, [el("button", { type: "button", class: "pb", text: "Insert link", onclick: function () { var u = safeUrl(url.value.trim()); if (!/^https?:\/\/|^\//.test(u)) { url.focus(); return; } closePop(); insertHTML('<figure class="ww-img ww-center ww-w-l"><img src="' + esc(u) + '" alt="' + esc(alt.value) + '"></figure><p><br></p>'); } })])]));
    }
    function videoDialog(b) {
      var url = el("input", { type: "url", placeholder: "YouTube, Vimeo or .mp4 link" });
      function go() { var h = videoEmbed(url.value); if (!h) { url.style.borderColor = "#dc2626"; url.focus(); return; } closePop(); insertHTML(h); toast("Video embedded."); }
      url.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); go(); } });
      pop(b, el("div", {}, [el("h4", { text: "Embed video" }), el("p", { class: "hint", text: "Paste a YouTube or Vimeo link (match highlights, interviews) or a direct .mp4 link." }), url, el("div", { class: "row" }, [el("button", { type: "button", class: "pb p", text: "Embed", onclick: go })])]));
    }
    function tableDialog(b) {
      var grid = el("div", { class: "ww-grid" }), lab = el("div", { class: "hint", text: "Choose size", style: "margin-top:6px" }), cells = [];
      for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) (function (r, c) { var s = el("span"); s.addEventListener("mouseenter", function () { cells.forEach(function (x) { x.el.classList.toggle("on", x.r <= r && x.c <= c); }); lab.textContent = (c + 1) + " × " + (r + 1) + " table"; });
        s.addEventListener("click", function () { closePop(); insertTable(r + 1, c + 1); }); cells.push({ el: s, r: r, c: c }); grid.appendChild(s); })(r, c);
      pop(b, el("div", {}, [el("h4", { text: "Insert table" }), grid, lab, el("p", { class: "hint", text: "The first row is a header row. Click a cell for row and column tools." })]));
    }
    function insertTable(rows, cols) {
      var h = '<table class="ww-table"><thead><tr>'; for (var c = 0; c < cols; c++) h += "<th>Heading " + (c + 1) + "</th>"; h += "</tr></thead><tbody>";
      for (var r = 0; r < Math.max(1, rows - 1); r++) { h += "<tr>"; for (c = 0; c < cols; c++) h += "<td><br></td>"; h += "</tr>"; }
      insertHTML(h + "</tbody></table><p><br></p>");
    }
    function calloutMenu(b) {
      function ins(kind) { closePop(); var bl = curBlock(), t = bl && !/^(TD|TH|LI)$/.test(bl.tagName) ? bl.innerHTML : "Write your note here."; if (bl && bl !== doc && !/^(TD|TH|LI)$/.test(bl.tagName)) { var d = el("div", { class: "ww-callout ww-" + kind }); d.innerHTML = "<p>" + t + "</p>"; bl.replaceWith(d); changed(true); } else insertHTML('<div class="ww-callout ww-' + kind + '"><p>' + t + "</p></div><p><br></p>"); }
      pop(b, el("div", { class: "ww-menu" }, [el("h4", { text: "Callout box" }),
        el("button", { type: "button", onclick: function () { ins("info"); } }, ["ℹ️ Information (blue)"]),
        el("button", { type: "button", onclick: function () { ins("success"); } }, ["✅ Good news (green)"]),
        el("button", { type: "button", onclick: function () { ins("warning"); } }, ["⚠️ Important (amber)"]),
        el("button", { type: "button", onclick: function () { ins("gold"); } }, ["🏆 League highlight (navy & gold)"])]));
    }
    function charsDialog(b) { pop(b, el("div", {}, [el("h4", { text: "Special characters & emoji" }), el("div", { class: "ww-chars" }, CHARS.map(function (ch) { return el("button", { type: "button", text: ch, title: ch, onclick: function () { insertHTML(ch); } }); }))])); }
    function helpDialog(b) {
      var k = [["Ctrl+B / I / U", "Bold / italic / underline"], ["Ctrl+K", "Insert or edit link"], ["Ctrl+Z / Ctrl+Y", "Undo / redo"], ["Ctrl+Alt+1 / 2 / 3", "Heading 1 / 2 / 3"], ["Ctrl+Alt+0", "Normal text"],
        ["Ctrl+Shift+7 / 8", "Numbered / bullet list"], ["Ctrl+F", "Find & replace"], ["Ctrl+S", "Save"], ["Ctrl+Shift+F", "Focus mode"], ["Tab / Shift+Tab", "Indent list or move between table cells"],
        ["# / ## / ### + space", "Headings"], ["- or * + space", "Bullet list"], ["1. + space", "Numbered list"], ["> + space", "Quote"], ["[] + space", "Checklist"], ["--- + Enter", "Divider line"]];
      pop(b, el("div", {}, [el("h4", { text: "Keyboard shortcuts" }), el("div", { class: "ww-keys" }, [].concat.apply([], k.map(function (x) { return [el("kbd", { text: x[0] }), el("span", { text: x[1] })]; })))]));
    }
    function toggleCheck() {
      var ul = closest("ul.ww-check"); if (ul) { exec("insertUnorderedList"); return; }
      exec("insertUnorderedList"); var u = closest("ul"); if (u) { u.className = "ww-check"; [].forEach.call(u.children, function (li) { if (!li.hasAttribute("data-checked")) li.setAttribute("data-checked", "false"); }); } changed(true);
    }
    function toggleSource() {
      if (!sourceMode) { src.value = pretty(getHTML()); src.style.display = ""; page.style.display = "none"; }
      else { doc.innerHTML = sanitize(src.value, { email: email }); src.style.display = "none"; page.style.display = ""; snap(true); }
      sourceMode = !sourceMode; B.source.classList.toggle("on", sourceMode);
      [].forEach.call(bar.querySelectorAll(".ww-b,.ww-sel"), function (x) { if (x !== B.source && x !== B.focus && x !== B.help) x.disabled = sourceMode; });
      emit();
    }
    function pretty(h) { return h.replace(/(<\/(p|h[1-6]|ul|ol|table|figure|blockquote|pre|div|tr)>)/g, "$1\n").replace(/(<(ul|ol|table|thead|tbody|tr)[^>]*>)/g, "$1\n").replace(/\n{2,}/g, "\n").trim(); }
    function toggleFull() { var on = !root.classList.contains("ww-full"); root.classList.toggle("ww-full", on); document.body.classList.toggle("ww-noscroll", on); B.focus.classList.toggle("on", on); B.focus.title = on ? "Exit focus mode (Esc)" : "Focus mode"; doc.focus(); }

    var bar = el("div", { class: "ww-bar", role: "toolbar", "aria-label": "Formatting" }, [
      grp([btn("undo", "Undo (Ctrl+Z)", undo), btn("redo", "Redo (Ctrl+Y)", redo)]),
      grp([styleSel, email ? null : sizeSel]),
      grp([btn("bold", "Bold (Ctrl+B)", function () { exec("bold"); }), btn("italic", "Italic (Ctrl+I)", function () { exec("italic"); }), btn("underline", "Underline (Ctrl+U)", function () { exec("underline"); }), btn("strike", "Strikethrough", function () { exec("strikeThrough"); }),
        email ? null : btn("sub", "Subscript", function () { exec("subscript"); }), email ? null : btn("sup", "Superscript", function () { exec("superscript"); }), bColor, bMark]),
      grp([btn("left", "Align left", function () { exec("justifyLeft"); }), btn("center", "Centre", function () { exec("justifyCenter"); }), btn("right", "Align right", function () { exec("justifyRight"); }), btn("justify", "Justify", function () { exec("justifyFull"); })]),
      grp([btn("ul", "Bullet list", function () { exec("insertUnorderedList"); }), btn("ol", "Numbered list", function () { exec("insertOrderedList"); }), email ? null : btn("check", "Checklist", toggleCheck),
        btn("outdent", "Decrease indent", function () { exec("outdent"); }), btn("indent", "Increase indent", function () { exec("indent"); })]),
      grp([btn("link", "Link (Ctrl+K)", function (e, b) { linkDialog(b); }), btn("image", "Image", function (e, b) { imageDialog(b); }), email ? null : btn("video", "Video", function (e, b) { videoDialog(b); }),
        btn("table", "Table", function (e, b) { tableDialog(b); }), btn("quote", "Quote", function () { exec("formatBlock", "blockquote"); }), email ? null : btn("code", "Code", function () { exec("formatBlock", "pre"); }),
        btn("callout", "Callout box", function (e, b) { calloutMenu(b); }), btn("hr", "Divider line", function () { insertHTML("<hr><p><br></p>"); }), btn("omega", "Special characters & emoji", function (e, b) { charsDialog(b); })]),
      (opts.extraTools && opts.extraTools.length) ? grp(opts.extraTools) : null,
      grp([btn("clear", "Clear formatting", function () { exec("removeFormat"); exec("formatBlock", "p"); }), btn("find", "Find & replace (Ctrl+F)", function () { showFind(); }), btn("source", "HTML source", toggleSource),
        btn("focus", "Focus mode", toggleFull), btn("help", "Keyboard shortcuts", function (e, b) { helpDialog(b); })])
    ]);
    [].forEach.call(bar.querySelectorAll(".ww-g"), function (g) { if (!g.children.length) g.remove(); });

    /* --- find & replace --- */
    var fIn = el("input", { type: "search", placeholder: "Find", "aria-label": "Find" }), rIn = el("input", { type: "text", placeholder: "Replace with", "aria-label": "Replace with" });
    var fCase = el("input", { type: "checkbox", title: "Match case" }), fCount = el("span", { style: "color:hsl(var(--muted-foreground,215 16% 47%))" });
    function rx() { var q = fIn.value; if (!q) return null; return new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), fCase.checked ? "g" : "gi"); }
    function matches() { var r = rx(), out = []; if (!r) return out; var w = document.createTreeWalker(doc, NodeFilter.SHOW_TEXT), n, m; while ((n = w.nextNode())) { r.lastIndex = 0; while ((m = r.exec(n.data))) { out.push({ n: n, i: m.index, l: m[0].length }); if (!m[0].length) break; } } return out; }
    var fIdx = -1;
    function count() { var m = matches(); fCount.textContent = fIn.value ? (m.length ? m.length + " found" : "No matches") : ""; return m; }
    function findNext(back) { var m = count(); if (!m.length) return; fIdx = (fIdx + (back ? -1 : 1) + m.length) % m.length; var x = m[fIdx], r = document.createRange(); r.setStart(x.n, x.i); r.setEnd(x.n, x.i + x.l); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); savedRange = r.cloneRange(); var rect = r.getBoundingClientRect(); if (rect.top < 80 || rect.bottom > innerHeight - 40) x.n.parentElement.scrollIntoView({ block: "center" }); fCount.textContent = (fIdx + 1) + " of " + m.length; }
    function replaceOne() { var s = window.getSelection(), r = rx(); if (!r) return; if (s.rangeCount && doc.contains(s.anchorNode) && new RegExp("^" + r.source + "$", r.flags.replace("g", "")).test(s.toString())) { document.execCommand("insertText", false, rIn.value); changed(true); } findNext(); }
    function replaceAll() { var r = rx(); if (!r) return; var w = document.createTreeWalker(doc, NodeFilter.SHOW_TEXT), n, list = [], total = 0; while ((n = w.nextNode())) list.push(n); list.forEach(function (t) { var c = (t.data.match(r) || []).length; if (c) { total += c; t.data = t.data.replace(r, rIn.value); } }); changed(true); count(); toast(total ? "Replaced " + total + " time" + (total > 1 ? "s" : "") + "." : "Nothing to replace."); }
    fIn.addEventListener("input", function () { fIdx = -1; count(); });
    fIn.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); findNext(e.shiftKey); } if (e.key === "Escape") hideFind(); });
    rIn.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); replaceOne(); } if (e.key === "Escape") hideFind(); });
    findBar.appendChild(el("strong", { text: "Find" })); findBar.appendChild(fIn); findBar.appendChild(el("button", { type: "button", text: "↑", title: "Previous", onclick: function () { findNext(true); } })); findBar.appendChild(el("button", { type: "button", text: "↓", title: "Next", onclick: function () { findNext(); } }));
    findBar.appendChild(rIn); findBar.appendChild(el("button", { type: "button", text: "Replace", onclick: replaceOne })); findBar.appendChild(el("button", { type: "button", text: "Replace all", onclick: replaceAll }));
    findBar.appendChild(el("label", { style: "display:inline-flex;gap:4px;align-items:center" }, [fCase, "Match case"])); findBar.appendChild(fCount);
    findBar.appendChild(el("button", { type: "button", text: "Close", onclick: hideFind }));
    function showFind() { findBar.classList.add("on"); var s = window.getSelection(); if (s.rangeCount && s.toString() && s.toString().length < 60) fIn.value = s.toString(); fIn.focus(); fIn.select(); count(); }
    function hideFind() { findBar.classList.remove("on"); doc.focus(); }

    /* --- contextual tools: tables & images --- */
    var selImg = null;
    function ctxButton(label, fn, on) { var b = el("button", { type: "button", class: on ? "on" : "", text: label }); b.addEventListener("mousedown", function (e) { e.preventDefault(); }); b.addEventListener("click", function () { fn(); changed(true); refreshCtx(); }); return b; }
    function cellIndex(td) { return Array.prototype.indexOf.call(td.parentNode.children, td); }
    function refreshCtx() {
      [].forEach.call(doc.querySelectorAll(".ww-cur"), function (x) { x.classList.remove("ww-cur"); });
      ctx.innerHTML = ""; ctx.classList.remove("on");
      if (selImg && doc.contains(selImg)) {
        var fig = selImg, isAuto = fig.classList.contains("ww-auto"), isVid = isAuto || fig.classList.contains("ww-video"), img = fig.querySelector("img");
        ctx.appendChild(el("b", { text: isAuto ? "Live block (filled in on the website)" : isVid ? "Video" : "Image" }));
        if (!isVid) {
          [["S", "ww-w-s"], ["M", "ww-w-m"], ["L", "ww-w-l"], ["Full", "ww-w-f"]].forEach(function (z) { ctx.appendChild(ctxButton(z[0], function () { fig.classList.remove("ww-w-s", "ww-w-m", "ww-w-l", "ww-w-f"); fig.classList.add(z[1]); }, fig.classList.contains(z[1]))); });
          ctx.appendChild(el("span", { text: " · " }));
          [["Left", "ww-left"], ["Centre", "ww-center"], ["Right", "ww-right"]].forEach(function (z) { ctx.appendChild(ctxButton(z[0], function () { fig.classList.remove("ww-left", "ww-center", "ww-right"); fig.classList.add(z[1]); }, fig.classList.contains(z[1]))); });
          ctx.appendChild(el("span", { text: " · " }));
          ctx.appendChild(ctxButton(fig.querySelector("figcaption") ? "Remove caption" : "Add caption", function () { var c = fig.querySelector("figcaption"); if (c) c.remove(); else { c = el("figcaption", { text: "Caption" }); fig.appendChild(c); var r = document.createRange(); r.selectNodeContents(c); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); } }));
          ctx.appendChild(ctxButton("Alt text", function () { var a = prompt("Describe this image for screen readers and search engines:", img ? img.alt : ""); if (a != null && img) img.alt = a; }));
          ctx.appendChild(ctxButton("Replace", function () { var keep = fig; fileIn.onchangeOnce = true; fileIn.click(); fileIn.addEventListener("change", function once() { fileIn.removeEventListener("change", once); keep.remove(); }, { once: true }); }));
        }
        ctx.appendChild(ctxButton("Delete", function () { var n = fig.nextSibling; fig.remove(); selImg = null; if (n) { var r = document.createRange(); r.setStart(n, 0); r.collapse(true); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); } }));
        ctx.classList.add("on"); return;
      }
      var td = closest("td,th"); if (!td) return;
      td.classList.add("ww-cur");
      var tr = td.parentNode, table = td.closest("table"), ci = cellIndex(td);
      function newRow(after) { var nr = document.createElement("tr"); for (var i = 0; i < tr.children.length; i++) nr.appendChild(el("td", { html: "<br>" })); if (tr.parentNode.tagName === "THEAD") { var tb = table.tBodies[0] || table.appendChild(document.createElement("tbody")); tb.insertBefore(nr, tb.firstChild); } else tr.parentNode.insertBefore(nr, after ? tr.nextSibling : tr); }
      function newCol(after) { [].forEach.call(table.rows, function (r) { var ref = r.children[ci], c = el(ref && ref.tagName === "TH" ? "th" : "td", { html: "<br>" }); r.insertBefore(c, after ? (ref ? ref.nextSibling : null) : ref); }); }
      ctx.appendChild(el("b", { text: "Table" }));
      ctx.appendChild(ctxButton("+ Row above", function () { newRow(false); })); ctx.appendChild(ctxButton("+ Row below", function () { newRow(true); }));
      ctx.appendChild(ctxButton("+ Column left", function () { newCol(false); })); ctx.appendChild(ctxButton("+ Column right", function () { newCol(true); }));
      ctx.appendChild(ctxButton("− Row", function () { if (table.rows.length <= 1) { table.remove(); return; } tr.remove(); }));
      ctx.appendChild(ctxButton("− Column", function () { if (tr.children.length <= 1) { table.remove(); return; } [].forEach.call(table.rows, function (r) { if (r.children[ci]) r.children[ci].remove(); }); }));
      ctx.appendChild(ctxButton(table.tHead ? "Remove header row" : "Add header row", function () {
        if (table.tHead) { var h = table.tHead.rows[0]; var nr = document.createElement("tr"); [].forEach.call(h.children, function (c) { var d = document.createElement("td"); d.innerHTML = c.innerHTML; nr.appendChild(d); }); (table.tBodies[0] || table).insertBefore(nr, (table.tBodies[0] || table).firstChild); table.tHead.remove(); }
        else { var first = table.rows[0], th = table.createTHead(), r = document.createElement("tr"); [].forEach.call(first.children, function (c) { var d = document.createElement("th"); d.innerHTML = c.innerHTML; r.appendChild(d); }); th.appendChild(r); first.remove(); } }));
      ctx.appendChild(ctxButton("Delete table", function () { var n = table.nextSibling; table.remove(); if (n) setCaret(-1); }));
      ctx.classList.add("on");
    }
    function refresh() {
      if (sourceMode) return;
      var map = { bold: "bold", italic: "italic", underline: "underline", strike: "strikeThrough", sub: "subscript", sup: "superscript", ul: "insertUnorderedList", ol: "insertOrderedList", left: "justifyLeft", center: "justifyCenter", right: "justifyRight", justify: "justifyFull" };
      for (var k in map) if (B[k]) { var on = false; try { on = document.queryCommandState(map[k]); } catch (e) {} B[k].classList.toggle("on", !!on); }
      if (B.check) B.check.classList.toggle("on", !!closest("ul.ww-check")); if (B.ul && closest("ul.ww-check")) B.ul.classList.remove("on");
      if (B.link) B.link.classList.toggle("on", !!closest("a"));
      var b = curBlock(), t = b ? b.tagName.toLowerCase() : "p"; if (t === "li" || t === "td" || t === "th" || t === "div" || t === "figcaption") t = "p";
      if (styleSel.querySelector('option[value="' + t + '"]')) styleSel.value = t;
      refreshCtx();
    }

    /* --- events --- */
    doc.addEventListener("input", function () { changed(); });
    doc.addEventListener("keyup", refresh); doc.addEventListener("mouseup", function () { setTimeout(refresh, 0); });
    doc.addEventListener("focus", function () { if (!doc.innerHTML.trim()) { doc.innerHTML = "<p><br></p>"; setCaret(0); } });
    doc.addEventListener("blur", function () { saveSel(); if (doc.innerHTML === "<p><br></p>") doc.innerHTML = ""; });
    doc.addEventListener("click", function (e) {
      var li = e.target.closest && e.target.closest("ul.ww-check > li");
      if (li && e.offsetX < 22) { li.setAttribute("data-checked", li.getAttribute("data-checked") === "true" ? "false" : "true"); changed(true); e.preventDefault(); return; }
      var fig = e.target.closest && (e.target.closest("figure") || e.target.closest(".ww-video") || e.target.closest(".ww-auto"));
      [].forEach.call(doc.querySelectorAll(".ww-sel-img"), function (x) { x.classList.remove("ww-sel-img"); });
      selImg = null;
      if (fig && (e.target.tagName === "IMG" || fig.classList.contains("ww-video") || fig.classList.contains("ww-auto"))) { selImg = fig; fig.classList.add("ww-sel-img"); }
      refreshCtx();
    });
    doc.addEventListener("keydown", function (e) {
      var k = e.key, mod = e.ctrlKey || e.metaKey;
      if (selImg && (k === "Delete" || k === "Backspace")) { e.preventDefault(); selImg.remove(); selImg = null; changed(true); refreshCtx(); return; }
      if (mod && !e.shiftKey && k.toLowerCase() === "z") { e.preventDefault(); undo(); return; }
      if (mod && (k.toLowerCase() === "y" || (e.shiftKey && k.toLowerCase() === "z"))) { e.preventDefault(); redo(); return; }
      if (mod && k.toLowerCase() === "k") { e.preventDefault(); saveSel(); linkDialog(B.link); return; }
      if (mod && !e.shiftKey && k.toLowerCase() === "f") { e.preventDefault(); showFind(); return; }
      if (mod && k.toLowerCase() === "h") { e.preventDefault(); showFind(); rIn.focus(); return; }
      if (mod && k.toLowerCase() === "s") { e.preventDefault(); if (opts.onSave) opts.onSave(); return; }
      if (mod && e.shiftKey && k.toLowerCase() === "f") { e.preventDefault(); toggleFull(); return; }
      if (mod && e.altKey && /^[0-3]$/.test(k)) { e.preventDefault(); saveSel(); exec("formatBlock", k === "0" ? "p" : "h" + (+k + 1)); return; }
      if (mod && e.shiftKey && (k === "&" || k === "7")) { e.preventDefault(); saveSel(); exec("insertOrderedList"); return; }
      if (mod && e.shiftKey && (k === "*" || k === "8")) { e.preventDefault(); saveSel(); exec("insertUnorderedList"); return; }
      if (k === "Escape" && root.classList.contains("ww-full")) { toggleFull(); return; }
      if (k === "Tab") {
        var td = closest("td,th");
        if (td) { e.preventDefault(); var cells = [].slice.call(td.closest("table").querySelectorAll("td,th")), i = cells.indexOf(td) + (e.shiftKey ? -1 : 1);
          if (i >= cells.length) { var tr = td.parentNode, nr = document.createElement("tr"); for (var j = 0; j < tr.children.length; j++) nr.appendChild(el("td", { html: "<br>" })); (tr.parentNode.tagName === "THEAD" ? (td.closest("table").tBodies[0]) : tr.parentNode).appendChild(nr); cells = [].slice.call(td.closest("table").querySelectorAll("td,th")); changed(true); }
          var t = cells[Math.max(0, i)]; var r = document.createRange(); r.selectNodeContents(t); r.collapse(false); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); refresh(); return; }
        if (closest("li")) { e.preventDefault(); document.execCommand(e.shiftKey ? "outdent" : "indent"); changed(true); return; }
      }
      if (k === " " && !mod) {
        var b = curBlock(); if (!b || /^(LI|TD|TH|PRE)$/.test(b.tagName)) return;
        var s = window.getSelection(), txt = b.textContent.slice(0, caretOffsetIn(b, s));
        var rules = [[/^#$/, "h2"], [/^##$/, "h3"], [/^###$/, "h4"], [/^>$/, "blockquote"], [/^[-*]$/, "ul"], [/^1[.)]$/, "ol"], [/^\[\s?\]$/, "check"]];
        for (var q = 0; q < rules.length; q++) if (rules[q][0].test(txt)) {
          e.preventDefault(); b.textContent = b.textContent.slice(txt.length); if (!b.textContent) b.innerHTML = "<br>";
          var r2 = document.createRange(); r2.setStart(b, 0); r2.collapse(true); s.removeAllRanges(); s.addRange(r2); savedRange = r2.cloneRange();
          var v = rules[q][1]; if (v === "ul") exec("insertUnorderedList"); else if (v === "ol") exec("insertOrderedList"); else if (v === "check") toggleCheck(); else exec("formatBlock", v);
          return;
        }
      }
      if (k === "Enter" && !e.shiftKey) { var b2 = curBlock(); if (b2 && b2.tagName === "P" && /^-{3,}$/.test(b2.textContent.trim())) { e.preventDefault(); var hr = document.createElement("hr"), np = el("p", { html: "<br>" }); b2.replaceWith(hr); hr.after(np); var r3 = document.createRange(); r3.setStart(np, 0); r3.collapse(true); window.getSelection().removeAllRanges(); window.getSelection().addRange(r3); changed(true); } }
    });
    function caretOffsetIn(block, s) { if (!s.rangeCount) return 0; var r = document.createRange(); r.selectNodeContents(block); r.setEnd(s.anchorNode, s.anchorOffset); return r.toString().length; }
    doc.addEventListener("paste", function (e) {
      var cd = e.clipboardData; if (!cd) return;
      var files = [].filter.call(cd.files || [], function (f) { return /^image\//.test(f.type); });
      if (files.length) { e.preventDefault(); saveSel(); var f0 = files[0]; (W.editImage ? W.editImage(f0) : Promise.resolve(f0)).then(function (f) { if (f) placeImage(f); }); return; }
      var html = cd.getData("text/html"), text = cd.getData("text/plain");
      e.preventDefault(); saveSel();
      if (html) { insertHTML(sanitize(fromWord(html), { email: email })); toast("Pasted with formatting cleaned up."); return; }
      if (text) {
        var v = /^\s*https?:\/\/\S+\s*$/.test(text) ? videoEmbed(text.trim()) : null;
        if (v && !email) { insertHTML(v); return; }
        if (/^\s*https?:\/\/\S+\s*$/.test(text)) { var u = text.trim(); insertHTML('<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(u) + "</a>"); return; }
        insertHTML(text.split(/\r?\n\r?\n/).map(function (p) { return "<p>" + esc(p).replace(/\r?\n/g, "<br>") + "</p>"; }).join(""));
      }
    });
    doc.addEventListener("dragover", function (e) { if (e.dataTransfer && [].some.call(e.dataTransfer.types || [], function (t) { return t === "Files"; })) { e.preventDefault(); doc.classList.add("ww-drop"); } });
    doc.addEventListener("dragleave", function () { doc.classList.remove("ww-drop"); });
    doc.addEventListener("drop", function (e) {
      doc.classList.remove("ww-drop");
      var f = e.dataTransfer && [].filter.call(e.dataTransfer.files || [], function (x) { return /^image\/(jpeg|png|webp|gif)$/.test(x.type); })[0];
      if (!f) return; e.preventDefault();
      var r = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null; if (r) { var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); }
      saveSel(); placeImage(f);
    });
    src.addEventListener("input", function () { emit(); });
    document.addEventListener("selectionchange", function () { if (document.activeElement === doc) saveSel(); });

    /* --- footer: stats, spellcheck, language --- */
    var spell = el("input", { type: "checkbox" }); spell.checked = true;
    spell.addEventListener("change", function () { doc.setAttribute("spellcheck", spell.checked ? "true" : "false"); doc.blur(); doc.focus(); });
    var lang = el("select", { class: "ww-sel", "aria-label": "Spelling language" }, [["en-GB", "English (UK)"], ["en-US", "English (US)"], ["sw", "Kiswahili"], ["fr", "Français"]].map(function (o) { return el("option", { value: o[0], text: o[1] }); }));
    lang.addEventListener("change", function () { doc.setAttribute("lang", lang.value); });
    foot.appendChild(statsEl); foot.appendChild(el("span", { class: "sp" })); foot.appendChild(saveSlot);
    foot.appendChild(el("label", { title: "Underline spelling mistakes (uses your browser's dictionary; right-click a word for suggestions)" }, [spell, "Spellcheck"])); foot.appendChild(lang);

    root.appendChild(bar); root.appendChild(ctx); root.appendChild(findBar); root.appendChild(scroller); root.appendChild(foot); root.appendChild(fileIn);

    /* --- api --- */
    function getHTML() {
      if (sourceMode) return sanitize(src.value, { email: email });
      var c = doc.cloneNode(true);
      [].forEach.call(c.querySelectorAll(".ww-cur,.ww-sel-img,.ww-drop"), function (x) { x.classList.remove("ww-cur", "ww-sel-img", "ww-drop"); if (!x.className) x.removeAttribute("class"); });
      var h = sanitize(c.innerHTML, { email: email }); return h === "<p><br></p>" ? "" : h;
    }
    function setHTML(h, keepHistory) { doc.innerHTML = sanitize(h || "", { email: email }); if (sourceMode) src.value = pretty(getHTML()); lastHTML = getHTML(); if (!keepHistory) { history = []; hpos = -1; } snap(true); stats(); }
    setHTML(opts.value || "");
    return {
      el: root, doc: doc, getHTML: getHTML, setHTML: function (h) { setHTML(h, true); emit(); }, load: function (h) { setHTML(h); }, stats: stats, focus: function () { doc.focus(); },
      insertHTML: function (h) { insertHTML(h); }, setStatus: function (t, kind) { saveSlot.textContent = t || ""; saveSlot.style.color = kind === "err" ? "#dc2626" : kind === "ok" ? "#16a34a" : ""; },
      toast: toast, isFull: function () { return root.classList.contains("ww-full"); }
    };
  };
})();
