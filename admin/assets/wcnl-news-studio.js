/*!
 * WCNL News Studio + Pages & About (added 2026-12-13). Admin pages built on WCNL.Writer.
 *   /news   -> window.__wcnlNewsStudioPage(React, jsx)
 *   /pages  -> window.__wcnlPagesStudioPage(React, jsx)
 * Drafts, autosave (this device + server drafts), revision history with compare/restore, scheduling,
 * categories, tags, SEO (snippet preview + checks), readability, preview on desktop/tablet/mobile.
 * API: /api/wcnl_editor.php
 */
(function () {
  "use strict";
  var W = (window.WCNL = window.WCNL || {});
  var API = "/api/wcnl_editor.php";
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function me() { try { return JSON.parse(localStorage.getItem("admin_user") || "null") || {}; } catch (e) { return {}; } }
  function call(qs, body) {
    return fetch(API + "?" + qs, { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.text().then(function (t) { var j = {}; try { j = t ? JSON.parse(t) : {}; } catch (e) {} if (!r.ok || j.success === false) throw new Error(j.message || "Request failed (" + r.status + ")"); return j; }); });
  }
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
  function mainBase() { var c = window.WNCL_CONFIG || {}; return c.MAIN_SITE_BASE != null ? String(c.MAIN_SITE_BASE).replace(/\/+$/, "") : ""; }
  function parseDate(s) { if (!s) return null; var d = new Date(String(s).replace(" ", "T")); return isNaN(d) ? null : d; }
  function fmtDate(s, withTime) { var d = parseDate(s); if (!d) return ""; return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) + (withTime ? ", " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : ""); }
  function ago(s) { var d = parseDate(s); if (!d) return ""; var m = Math.round((Date.now() - d) / 60000); if (m < 1) return "just now"; if (m < 60) return m + " min ago"; var h = Math.round(m / 60); if (h < 24) return h + " h ago"; var dd = Math.round(h / 24); return dd < 8 ? dd + " day" + (dd > 1 ? "s" : "") + " ago" : fmtDate(s); }
  function localInput(d) { d = d || new Date(); var p = function (n) { return String(n).padStart(2, "0"); }; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":" + p(d.getMinutes()); }
  function textOf(html) { var d = document.createElement("div"); d.innerHTML = html || ""; return (d.innerText || d.textContent || "").trim(); }
  function slugify(s) { return String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120); }

  /* ------------------------------------------------------------------ css */
  var CSS = [
    ".ws{font-family:Roboto,system-ui,-apple-system,'Segoe UI',Arial,sans-serif;color:hsl(var(--foreground,222 47% 11%))}",
    ".ws-top{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:16px}",
    ".ws-top h2{margin:0;font-size:20px;font-weight:600}.ws-top p{margin:2px 0 0;color:hsl(var(--muted-foreground,215 16% 47%));font-size:14px}",
    ".ws-btn{display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 15px;border-radius:9px;border:1px solid hsl(var(--border,214 32% 91%));background:hsl(var(--background,0 0% 100%));color:inherit;font-family:inherit;font-size:14px;font-weight:500;cursor:pointer;white-space:nowrap}",
    ".ws-btn:hover{background:hsl(var(--muted,210 40% 96%))}.ws-btn.p{background:#0a1f44;border-color:#0a1f44;color:#fff}.ws-btn.p:hover{background:#13306a}.ws-btn.g{background:#c9a227;border-color:#c9a227;color:#0a1f44;font-weight:700}",
    ".ws-btn.d{color:#b91c1c}.ws-btn:disabled{opacity:.55;cursor:default}.ws-btn.sm{height:30px;padding:0 10px;font-size:13px}",
    ".ws-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:14px}",
    ".ws-in,.ws-tools input,.ws-tools select{height:38px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:9px;padding:0 11px;background:hsl(var(--background,0 0% 100%));color:inherit;font-family:inherit;font-size:14px}",
    ".ws-chip{height:32px;padding:0 12px;border-radius:999px;border:1px solid hsl(var(--border,214 32% 91%));background:transparent;color:inherit;cursor:pointer;font-family:inherit;font-size:13px;font-weight:500}.ws-chip.on{background:#0a1f44;color:#fff;border-color:#0a1f44}",
    ".ws-list{display:grid;gap:10px}",
    ".ws-card{display:grid;grid-template-columns:120px 1fr auto;gap:14px;align-items:center;padding:12px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:12px;background:hsl(var(--card,0 0% 100%));transition:border-color .15s,box-shadow .15s}",
    ".ws-card:hover{border-color:#c9a227;box-shadow:0 4px 16px rgba(10,31,68,.08)}",
    ".ws-thumb{width:120px;height:78px;border-radius:9px;background:linear-gradient(135deg,#0a1f44,#1e3a8a);overflow:hidden;display:flex;align-items:center;justify-content:center;color:#c9a227;font-weight:700;font-size:22px}.ws-thumb img{width:100%;height:100%;object-fit:cover}",
    ".ws-card h3{margin:0 0 4px;font-size:16px;font-weight:600;cursor:pointer}.ws-card h3:hover{color:#1d4ed8}.ws-ex{margin:0 0 6px;font-size:13.5px;color:hsl(var(--muted-foreground,215 16% 47%));display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}",
    ".ws-meta{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;font-size:12.5px;color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".ws-pill{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 9px;border-radius:999px;font-size:12px;font-weight:600}",
    ".ws-published{background:#dcfce7;color:#166534}.ws-draft{background:#f1f5f9;color:#475569}.ws-scheduled{background:#dbeafe;color:#1e40af}.ws-feat{background:#fef3c7;color:#92400e}",
    ".ws-tag{background:hsl(var(--muted,210 40% 96%));padding:1px 8px;border-radius:6px}",
    ".ws-acts{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}",
    "@media(max-width:760px){.ws-card{grid-template-columns:72px 1fr}.ws-thumb{width:72px;height:56px}.ws-acts{grid-column:1/-1;justify-content:flex-start}}",
    ".ws-empty{text-align:center;padding:50px 20px;border:2px dashed hsl(var(--border,214 32% 91%));border-radius:14px;color:hsl(var(--muted-foreground,215 16% 47%))}.ws-empty b{display:block;font-size:17px;color:hsl(var(--foreground,222 47% 11%));margin-bottom:6px}",
    /* editor layout */
    ".ws-ebar{position:sticky;top:0;z-index:20;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 0;margin:-6px 0 10px;background:hsl(var(--background,0 0% 100%));border-bottom:1px solid hsl(var(--border,214 32% 91%))}",
    ".ws-ebar .sp{flex:1}.ws-status{font-size:13px;color:hsl(var(--muted-foreground,215 16% 47%))}.ws-status.dirty{color:#b45309}.ws-status.ok{color:#15803d}.ws-status.err{color:#b91c1c}",
    ".ws-grid{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:18px;align-items:start}@media(max-width:1100px){.ws-grid{grid-template-columns:1fr}}",
    ".ws-hint{margin:8px 2px 0;font-size:12.5px;color:hsl(var(--muted-foreground,215 16% 47%))}.ws-blocks{max-width:190px!important;font-weight:600}",
    ".ws-title{width:100%;border:0;border-bottom:2px solid transparent;background:transparent;color:inherit;font-family:inherit;font-size:30px;font-weight:700;line-height:1.25;padding:6px 2px;outline:none}.ws-title:focus{border-bottom-color:#c9a227}@media (max-width:640px){.ws-title{font-size:22px}}",
    ".ws-ex-in{width:100%;box-sizing:border-box;border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px;background:hsl(var(--card,0 0% 100%));color:inherit;font-family:inherit;font-size:16px;line-height:1.5;padding:10px 12px;resize:vertical;min-height:64px;margin:8px 0 12px}",
    ".ws-count{font-size:12px;color:hsl(var(--muted-foreground,215 16% 47%));text-align:right;margin:-8px 0 8px}.ws-count.warn{color:#b45309}",
    ".ws-side{display:grid;gap:12px;padding-bottom:10px;min-width:0}@media(max-width:1100px){.ws-side{position:static;max-height:none}}",
    ".ws-panel{border:1px solid hsl(var(--border,214 32% 91%));border-radius:12px;background:hsl(var(--card,0 0% 100%));overflow:hidden}",
    ".ws-panel>summary{list-style:none;cursor:pointer;padding:11px 14px;font-weight:600;font-size:14px;display:flex;justify-content:space-between;align-items:center;border-left:3px solid #c9a227}.ws-panel>summary::-webkit-details-marker{display:none}",
    ".ws-panel>summary:after{content:'▾';color:hsl(var(--muted-foreground,215 16% 47%))}.ws-panel:not([open])>summary:after{content:'▸'}",
    ".ws-pb{padding:4px 14px 14px;display:grid;gap:10px;font-size:13.5px}.ws-pb label{display:grid;gap:4px;font-weight:500}.ws-pb small{color:hsl(var(--muted-foreground,215 16% 47%));font-weight:400}",
    ".ws-pb input[type=text],.ws-pb input[type=url],.ws-pb input[type=datetime-local],.ws-pb select,.ws-pb textarea{width:100%;box-sizing:border-box;border:1px solid hsl(var(--border,214 32% 91%));border-radius:8px;padding:7px 9px;background:hsl(var(--background,0 0% 100%));color:inherit;font-family:inherit;font-size:13.5px}",
    ".ws-radio{display:grid;gap:6px}.ws-radio label{display:flex;gap:8px;align-items:flex-start;font-weight:500;cursor:pointer;padding:7px 9px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:8px}.ws-radio label.on{border-color:#0a1f44;background:rgba(10,31,68,.05)}",
    ".ws-radio small{display:block}",
    ".ws-img{border-radius:9px;overflow:hidden;background:hsl(var(--muted,210 40% 96%));aspect-ratio:16/9;display:flex;align-items:center;justify-content:center;color:hsl(var(--muted-foreground,215 16% 47%));font-size:13px}.ws-img img{width:100%;height:100%;object-fit:cover}",
    ".ws-row{display:flex;gap:6px;flex-wrap:wrap}",
    ".ws-tags{display:flex;flex-wrap:wrap;gap:6px;padding:6px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:8px;min-height:38px;align-items:center;background:hsl(var(--background,0 0% 100%))}",
    ".ws-tags span{display:inline-flex;gap:4px;align-items:center;background:#0a1f44;color:#fff;border-radius:999px;padding:2px 4px 2px 10px;font-size:12.5px}.ws-tags span button{border:0;background:transparent;color:#c9a227;cursor:pointer;font-size:14px;line-height:1;padding:0 4px}",
    ".ws-tags input{border:0!important;outline:none;flex:1;min-width:90px;padding:4px!important;background:transparent!important}",
    ".ws-sugg{display:flex;flex-wrap:wrap;gap:4px}.ws-sugg button{border:1px dashed hsl(var(--border,214 32% 91%));background:transparent;color:inherit;border-radius:999px;padding:2px 9px;font-size:12px;cursor:pointer}",
    ".ws-serp{border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px;padding:10px 12px;background:#fff;color:#202124;font-family:Arial,sans-serif}.ws-serp .u{font-size:12px;color:#4d5156}.ws-serp .t{font-size:17px;color:#1a0dab;line-height:1.3;margin:3px 0}.ws-serp .d{font-size:13px;color:#4d5156;line-height:1.45}",
    ".ws-score{height:8px;border-radius:99px;background:hsl(var(--muted,210 40% 96%));overflow:hidden}.ws-score i{display:block;height:100%;border-radius:99px}",
    ".ws-checks{display:grid;gap:4px;font-size:12.5px;margin:0;padding:0;list-style:none}.ws-checks li{display:flex;gap:6px}.ws-checks .ok:before{content:'●';color:#16a34a}.ws-checks .no:before{content:'●';color:#f59e0b}",
    ".ws-stats{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ws-stats div{background:hsl(var(--muted,210 40% 96%));border-radius:8px;padding:8px}.ws-stats b{display:block;font-size:17px}.ws-stats span{font-size:12px;color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".ws-revs{display:grid;gap:4px;max-height:260px;overflow:auto}.ws-revs button{display:grid;grid-template-columns:1fr auto;gap:2px 8px;text-align:left;border:1px solid transparent;background:transparent;color:inherit;border-radius:8px;padding:7px 8px;cursor:pointer;font:inherit}",
    ".ws-revs button:hover{border-color:hsl(var(--border,214 32% 91%));background:hsl(var(--muted,210 40% 96%))}.ws-revs small{grid-column:1/-1;color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".ws-banner{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 12px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;color:#78350f;margin-bottom:12px;font-size:14px}.ws-banner .sp{flex:1}",
    /* modal */
    ".ws-ov{position:fixed;inset:0;z-index:2147483300;background:rgba(10,20,40,.6);display:flex;align-items:flex-start;justify-content:center;padding:calc(var(--wvh,1vh)*4) 12px;overflow:auto}",
    ".ws-m{background:hsl(var(--card,0 0% 100%));color:hsl(var(--foreground,222 47% 11%));border-radius:14px;width:100%;max-width:560px;box-shadow:0 24px 60px rgba(0,0,0,.35);border-top:4px solid #c9a227;overflow:hidden}",
    ".ws-m.wide{max-width:1120px}.ws-mh{display:flex;align-items:center;gap:10px;padding:13px 18px;border-bottom:1px solid hsl(var(--border,214 32% 91%))}.ws-mh h3{margin:0;font-size:17px;flex:1}",
    ".ws-mb{padding:16px 18px;max-height:calc(var(--wvh,1vh)*72);overflow:auto}.ws-mf{display:flex;justify-content:flex-end;gap:8px;padding:12px 18px;border-top:1px solid hsl(var(--border,214 32% 91%));flex-wrap:wrap}",
    ".ws-x{border:0;background:transparent;font-size:22px;cursor:pointer;color:inherit;padding:2px 8px;border-radius:8px}",
    ".ws-dev{display:flex;gap:4px}.ws-frame{margin:0 auto;transition:max-width .25s;border:1px solid hsl(var(--border,214 32% 91%));border-radius:12px;overflow:hidden;background:#fff;color:#0f172a}",
    ".ws-art{padding:28px 30px}.ws-art .cat{display:inline-block;background:#c9a227;color:#0a1f44;font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:.05em;padding:3px 9px;border-radius:5px}",
    ".ws-art h1{font-size:2.1em;line-height:1.2;margin:.4em 0 .3em;color:#0a1f44}.ws-art .by{color:#64748b;font-size:14px;margin-bottom:16px}.ws-art .lead{font-size:1.2em;color:#475569;margin:0 0 18px}",
    ".ws-art .hero{width:100%;border-radius:10px;margin-bottom:20px;max-height:430px;object-fit:cover}",
    ".ws-diff{font-size:14.5px;line-height:1.7;white-space:pre-wrap}.ws-diff ins{background:#dcfce7;color:#14532d;text-decoration:none}.ws-diff del{background:#fee2e2;color:#7f1d1d}",
    ".ws-social{border:1px solid #dadde1;border-radius:10px;overflow:hidden;max-width:500px;background:#fff;color:#1c1e21;font-family:Helvetica,Arial,sans-serif}.ws-social img,.ws-social .ph{width:100%;aspect-ratio:1.91/1;object-fit:cover;background:#0a1f44;display:block}",
    ".ws-social div{padding:10px 12px;background:#f0f2f5}.ws-social .h{font-size:12px;color:#606770;text-transform:uppercase}.ws-social .t{font-weight:600;font-size:16px;margin:3px 0}.ws-social .d{font-size:14px;color:#606770}",
    ".ws-cat-row{display:grid;grid-template-columns:1fr auto;gap:6px;margin-bottom:6px}",
    ".ws-toast{position:fixed;right:18px;bottom:18px;z-index:2147483400;background:#0a1f44;color:#fff;border-left:4px solid #c9a227;padding:12px 16px;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.25);font:500 14px Roboto,system-ui,sans-serif;max-width:380px}.ws-toast.err{background:#7f1d1d;border-left-color:#fca5a5}",
    "html.dark .ws-published{background:#052e16;color:#86efac}html.dark .ws-draft{background:#1e293b;color:#cbd5e1}html.dark .ws-scheduled{background:#172554;color:#93c5fd}html.dark .ws-feat{background:#422006;color:#fcd34d}",
    "html.dark .ws-btn.p{background:#c9a227;border-color:#c9a227;color:#0a1f44}html.dark .ws-chip.on{background:#c9a227;border-color:#c9a227;color:#0a1f44}html.dark .ws-banner{background:#2a1a05;border-color:#78350f;color:#fde68a}",
    "html.dark .ws-radio label.on{border-color:#c9a227;background:rgba(201,162,39,.08)}html.dark .ws-tags span{background:#c9a227;color:#0a1f44}html.dark .ws-tags span button{color:#0a1f44}"
  ].join("\n");
  function addCss() { if (W.writerCss) W.writerCss(); if (document.querySelector("style[data-wcnl=studio]")) return; var s = el("style", { "data-wcnl": "studio" }); s.textContent = CSS; document.head.appendChild(s); }
  function toast(msg, err) { var t = el("div", { class: "ws-toast" + (err ? " err" : ""), role: "status", text: msg }); document.body.appendChild(t); setTimeout(function () { t.remove(); }, err ? 6000 : 3500); }
  function modal(title, body, actions, wide) {
    var ov = el("div", { class: "ws-ov", role: "dialog", "aria-modal": "true", "aria-label": title });
    function close() { ov.remove(); document.removeEventListener("keydown", key, true); }
    function key(e) { if (e.key === "Escape") { e.stopPropagation(); close(); } }
    var foot = el("div", { class: "ws-mf" });
    (actions || [{ label: "Close" }]).forEach(function (a) { foot.appendChild(el("button", { type: "button", class: "ws-btn" + (a.cls ? " " + a.cls : ""), text: a.label, onclick: function (e) { if (a.onClick) a.onClick(close, e.currentTarget); else close(); } })); });
    var head = el("div", { class: "ws-mh" }, [el("h3", { text: title })]);
    ov.appendChild(el("div", { class: "ws-m" + (wide ? " wide" : "") }, [head, el("div", { class: "ws-mb" }, [body]), foot]));
    head.appendChild(el("button", { type: "button", class: "ws-x", "aria-label": "Close", text: "×", onclick: close }));
    ov.addEventListener("mousedown", function (e) { if (e.target === ov) close(); });
    document.addEventListener("keydown", key, true); document.body.appendChild(ov);
    return { close: close, head: head };
  }
  function confirmBox(title, msg, okLabel, cb) { modal(title, el("p", { text: msg, style: "margin:0;font-size:15px" }), [{ label: "Cancel" }, { label: okLabel, cls: "p", onClick: function (close) { close(); cb(); } }]); }

  /* ------------------------------------------------------------- analysis */
  function syllables(w) { w = w.toLowerCase().replace(/[^a-z]/g, ""); if (w.length <= 3) return 1; w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, ""); var m = w.match(/[aeiouy]{1,2}/g); return m ? m.length : 1; }
  function readability(text) {
    var words = (text.match(/[A-Za-zÀ-ɏ'’-]+/g) || []), sents = text.split(/[.!?]+[\s\n]+|\n{2,}/).filter(function (s) { return /\w/.test(s); });
    var syl = words.reduce(function (a, w) { return a + syllables(w); }, 0), wc = words.length || 1, sc = sents.length || 1;
    var flesch = Math.round(206.835 - 1.015 * (wc / sc) - 84.6 * (syl / wc));
    return { words: words.length, sentences: sents.length, avg: Math.round(wc / sc * 10) / 10, flesch: Math.max(0, Math.min(100, flesch)),
      label: flesch >= 70 ? "Easy to read" : flesch >= 55 ? "Fairly easy" : flesch >= 40 ? "A bit difficult" : "Difficult — shorten sentences" };
  }
  function blockText(html) { var d = document.createElement("div"); d.innerHTML = String(html || "").replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|h[1-6]|li|blockquote|pre|tr|div|figcaption)>/gi, "$&\n").replace(/<\/t[dh]>/gi, "$& "); return (d.textContent || "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim(); }
  function diffWords(a, b) {
    var A = a.split(/(\s+)/), B = b.split(/(\s+)/);
    if (A.length * B.length > 4e6) return "<p>These versions are too long to compare word by word.</p>";
    var n = A.length, m = B.length, dp = []; for (var i = 0; i <= n; i++) { dp[i] = new Uint32Array(m + 1); }
    for (i = n - 1; i >= 0; i--) for (var j = m - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    var out = "", x = 0, y = 0; while (x < n && y < m) { if (A[x] === B[y]) { out += esc(A[x]); x++; y++; } else if (dp[x + 1][y] >= dp[x][y + 1]) { out += "<del>" + esc(A[x]) + "</del>"; x++; } else { out += "<ins>" + esc(B[y]) + "</ins>"; y++; } }
    while (x < n) out += "<del>" + esc(A[x++]) + "</del>"; while (y < m) out += "<ins>" + esc(B[y++]) + "</ins>";
    return out;
  }

  /* ------------------------------------------------------------ image picker */
  function pickImage(cb) {
    var inp = el("input", { type: "file", accept: "image/jpeg,image/png,image/webp,image/gif", style: "display:none" });
    inp.addEventListener("change", function () { var f = inp.files && inp.files[0]; inp.remove(); if (!f) return; toast("Uploading image…"); W.uploadEditorImage(f).then(function (u) { cb(u); toast("Image uploaded."); }).catch(function (e) { toast(e.message, true); }); });
    document.body.appendChild(inp); inp.click();
  }

  /* ============================================================ STUDIO */
  function Studio(root, kind) {
    addCss();
    var isNews = kind === "news", ENT = isNews ? "news" : "page";
    var items = [], cats = [], filter = { q: "", state: "all", cat: "" };
    root.innerHTML = ""; root.className = "ws";
    var wrap = el("div"); root.appendChild(wrap);

    function load() { return call(isNews ? "action=news_list" : "action=pages_list").then(function (j) { items = j.data || []; }); }
    function loadCats() { return isNews ? call("action=categories").then(function (j) { cats = j.data || []; }).catch(function () { cats = [{ value: "news", label: "News" }]; }) : Promise.resolve(); }
    function catLabel(v) { var c = cats.filter(function (x) { return x.value === v; })[0]; return c ? c.label : (v || "News").replace(/-/g, " ").replace(/^./, function (c) { return c.toUpperCase(); }); }
    function publicUrl(it) { var b = mainBase(); if (isNews) return b + "/news/" + it.id; return b + (it.slug === "about" ? "/about" : "/page/" + it.slug); }
    function pill(state) { return el("span", { class: "ws-pill ws-" + state, text: state === "published" ? "Published" : state === "scheduled" ? "Scheduled" : "Draft" }); }

    /* ---------------- list ---------------- */
    function showList() {
      if (window.__wcnlStudioDirty) window.__wcnlStudioDirty = false;
      wrap.innerHTML = "";
      wrap.appendChild(el("div", { class: "ws-top" }, [
        el("div", {}, [el("h2", { text: isNews ? "News Studio" : "Pages & About" }), el("p", { text: isNews ? "Write, schedule and publish news for the website." : "Edit the About page and create extra pages (rules, history, partners…)." })]),
        el("div", { class: "ws-row" }, [isNews ? el("button", { type: "button", class: "ws-btn", text: "Categories", onclick: manageCats }) : null,
          !isNews && !items.some(function (p) { return p.slug === "about"; }) ? el("button", { type: "button", class: "ws-btn", text: "Create About page", onclick: function () { openEditor(aboutTemplate()); } }) : null,
          el("button", { type: "button", class: "ws-btn p", text: isNews ? "+ New article" : "+ New page", onclick: function () { openEditor(null); } })])
      ]));
      var counts = { all: items.length, published: 0, scheduled: 0, draft: 0 }; items.forEach(function (i) { counts[i.state] = (counts[i.state] || 0) + 1; });
      var q = el("input", { type: "search", placeholder: isNews ? "Search articles, tags…" : "Search pages…", value: filter.q, "aria-label": "Search", style: "flex:1;min-width:200px" });
      q.addEventListener("input", function () { filter.q = q.value; renderCards(); });
      var tools = el("div", { class: "ws-tools" }, [q]);
      [["all", "All"], ["published", "Published"]].concat(isNews ? [["scheduled", "Scheduled"]] : []).concat([["draft", "Drafts"]]).forEach(function (s) {
        tools.appendChild(el("button", { type: "button", class: "ws-chip" + (filter.state === s[0] ? " on" : ""), text: s[1] + " (" + (counts[s[0]] || 0) + ")", onclick: function () { filter.state = s[0]; showList(); } }));
      });
      if (isNews) { var cs = el("select", { "aria-label": "Category" }, [el("option", { value: "", text: "All categories" })].concat(cats.map(function (c) { return el("option", { value: c.value, text: c.label }); }))); cs.value = filter.cat; cs.addEventListener("change", function () { filter.cat = cs.value; renderCards(); }); tools.appendChild(cs); }
      wrap.appendChild(tools);
      var list = el("div", { class: "ws-list" }); wrap.appendChild(list);
      function renderCards() {
        list.innerHTML = "";
        var qq = filter.q.trim().toLowerCase();
        var rows = items.filter(function (i) { return (filter.state === "all" || i.state === filter.state) && (!filter.cat || i.category === filter.cat) && (!qq || (i.title + " " + (i.excerpt || "") + " " + (i.tags || []).join(" ") + " " + (i.slug || "")).toLowerCase().indexOf(qq) >= 0); });
        if (!rows.length) { list.appendChild(el("div", { class: "ws-empty" }, [el("b", { text: items.length ? "Nothing matches" : (isNews ? "No articles yet" : "No pages yet") }), el("span", { text: items.length ? "Try a different search or filter." : (isNews ? "Click “New article” to write your first story." : "Create the About page or a new page to get started.") })])); return; }
        rows.forEach(function (it) {
          var th = el("div", { class: "ws-thumb", text: (it.title || "?").charAt(0).toUpperCase() });
          if (it.image_url) { th.textContent = ""; var im = el("img", { src: it.image_url, alt: "", loading: "lazy" }); im.onerror = function () { im.remove(); th.textContent = (it.title || "?").charAt(0); }; th.appendChild(im); }
          var meta = el("div", { class: "ws-meta" }, [pill(it.state), it.featured ? el("span", { class: "ws-pill ws-feat", text: "★ Featured" }) : null,
            isNews ? el("span", { text: catLabel(it.category) }) : el("span", { text: it.slug === "about" ? "/about" : "/page/" + it.slug }),
            el("span", { text: it.state === "scheduled" ? "Goes live " + fmtDate(it.published_at, true) : it.state === "published" ? "Published " + fmtDate(it.published_at || it.created_at) : "Edited " + ago(it.updated_at || it.created_at) }),
            el("span", { text: (it.words || 0).toLocaleString() + " words · " + Math.max(1, Math.round((it.words || 0) / 200)) + " min" }), it.author ? el("span", { text: "By " + it.author }) : null]);
          (it.tags || []).slice(0, 4).forEach(function (t) { meta.appendChild(el("span", { class: "ws-tag", text: "#" + t })); });
          var h = el("h3", { text: it.title || "(untitled)", onclick: function () { openEditor(it); } });
          list.appendChild(el("div", { class: "ws-card" }, [th, el("div", {}, [h, it.excerpt ? el("p", { class: "ws-ex", text: it.excerpt }) : null, meta]),
            el("div", { class: "ws-acts" }, [el("button", { type: "button", class: "ws-btn sm p", text: "Edit", onclick: function () { openEditor(it); } }),
              el("button", { type: "button", class: "ws-btn sm", text: "Preview", onclick: function () { preview(it); } }),
              it.state === "published" ? el("button", { type: "button", class: "ws-btn sm", text: "View on site", onclick: function () { window.open(publicUrl(it), "_blank", "noopener"); } }) : null,
              isNews ? el("button", { type: "button", class: "ws-btn sm", text: "Duplicate", onclick: function () { call("action=news_duplicate", { id: it.id }).then(function () { toast("Copy saved as a draft."); return load(); }).then(showList).catch(function (e) { toast(e.message, true); }); } }) : null,
              el("button", { type: "button", class: "ws-btn sm d", text: "Delete", onclick: function () { confirmBox(isNews ? "Delete article?" : "Delete page?", "“" + it.title + "” will be removed from the website. This can't be undone.", "Delete", function () {
                call(isNews ? "action=news_delete" : "action=page_delete", { id: it.id }).then(function () { toast("Deleted."); return load(); }).then(showList).catch(function (e) { toast(e.message, true); }); }); } })])]));
        });
      }
      renderCards();
    }

    function aboutTemplate() {
      var B = {}; (W.writerBlocks || []).forEach(function (b) { B[b.id] = b.html; });
      return { id: 0, slug: "about", state: "draft", title: "About the Western Conference", excerpt: "Who we are, what we stand for and how the league works.", seo: {},
        content: "<h2>Who we are</h2><p>The Western Conference brings together clubs from across the region in a four-tier league pyramid, from the Premier Division to Division Three, with promotion and relegation every season.</p>" +
          (B.stats || "") +
          "<div class=\"ww-callout ww-gold\"><p><strong>Our mission:</strong> grow football in the west, from grassroots to the top flight, with fair play at the heart of every match.</p></div>" +
          "<h2>What we stand for</h2>" + (B.cards || "") +
          "<h2>Our story</h2>" + (B.timeline || "") +
          "<h2>The league pyramid</h2><p>Finish in the top places to go up, avoid the bottom places to stay up. Pick a division to see its clubs.</p>" + (B.divisions || "") +
          "<h2>Season stars</h2>" + (B.leaders || "") +
          "<h2>Our clubs</h2>" + (B.teams || "") +
          "<h2>Questions</h2>" + (B.faq || "") + (B.cta || "") };
    }

    /* ---------------- categories ---------------- */
    function manageCats() {
      var box = el("div"), rows = cats.map(function (c) { return { value: c.value, label: c.label }; });
      function draw() {
        box.innerHTML = "";
        box.appendChild(el("p", { class: "ws-ex", style: "-webkit-line-clamp:3;margin-bottom:10px", text: "Categories group articles on the website. Renaming keeps existing articles in the category." }));
        rows.forEach(function (r, i) {
          var inp = el("input", { type: "text", class: "ws-in", value: r.label, "aria-label": "Category name" }); inp.addEventListener("input", function () { r.label = inp.value; });
          box.appendChild(el("div", { class: "ws-cat-row" }, [inp, el("button", { type: "button", class: "ws-btn d", text: "Remove", onclick: function () { rows.splice(i, 1); draw(); } })]));
        });
        box.appendChild(el("button", { type: "button", class: "ws-btn", text: "+ Add category", onclick: function () { rows.push({ value: "", label: "" }); draw(); box.querySelector(".ws-cat-row:last-of-type input").focus(); } }));
      }
      draw();
      modal("News categories", box, [{ label: "Cancel" }, { label: "Save categories", cls: "p", onClick: function (close) {
        call("action=categories_save", { list: rows.filter(function (r) { return r.label.trim(); }) }).then(function (j) { cats = j.data; close(); toast("Categories saved."); showList(); }).catch(function (e) { toast(e.message, true); }); } }]);
    }

    /* ---------------- preview ---------------- */
    function articleHTML(d) {
      var words = textOf(d.content).split(/\s+/).filter(Boolean).length, mins = Math.max(1, Math.round(words / 200));
      return '<article class="ws-art">' + (isNews ? '<span class="cat">' + esc(catLabel(d.category)) + "</span>" : "") + "<h1>" + esc(d.title || "Untitled") + "</h1>" +
        '<div class="by">' + (isNews ? (d.author ? "By " + esc(d.author) + " · " : "") + esc(fmtDate(d.published_at || new Date().toISOString()) || "Today") + " · " : "") + mins + " min read</div>" +
        (d.excerpt ? '<p class="lead">' + esc(d.excerpt) + "</p>" : "") + (isNews && d.image_url ? '<img class="hero" src="' + esc(d.image_url) + '" alt="">' : "") +
        '<div class="ww-prose">' + (d.content || "<p><em>No content yet.</em></p>") + "</div>" +
        ((d.tags && d.tags.length) ? '<p style="margin-top:20px">' + d.tags.map(function (t) { return '<span class="ws-tag">#' + esc(t) + "</span>"; }).join(" ") + "</p>" : "") + "</article>";
    }
    function preview(d) {
      var frame = el("div", { class: "ws-frame", style: "max-width:1000px", html: articleHTML(d) });
      var seo = d.seo || {}, url = publicUrl({ id: d.id || "new", slug: d.slug || slugify(d.title) });
      var serp = el("div", { class: "ws-serp", html: '<div class="u">' + esc(url.replace(/^https?:\/\//, "")) + '</div><div class="t">' + esc(seo.title || d.title || "") + '</div><div class="d">' + esc(seo.description || d.excerpt || textOf(d.content).slice(0, 155)) + "</div>" });
      var social = el("div", { class: "ws-social", html: (d.image_url ? '<img src="' + esc(d.image_url) + '" alt="">' : '<div class="ph"></div>') + '<div><div class="h">' + esc((mainBase() || location.host).replace(/^https?:\/\//, "")) + '</div><div class="t">' + esc(seo.title || d.title || "") + '</div><div class="d">' + esc((seo.description || d.excerpt || "").slice(0, 110)) + "</div></div>" });
      var extra = el("div", { style: "display:none;gap:18px;grid-template-columns:1fr 1fr" }, [el("div", {}, [el("h4", { text: "Google search result", style: "margin:0 0 8px" }), serp]), el("div", {}, [el("h4", { text: "Shared on Facebook / WhatsApp", style: "margin:0 0 8px" }), social])]);
      var body = el("div", {}, [frame, extra]);
      var m = modal("Preview" + (d.state === "published" ? "" : " (not live yet)"), body, [{ label: "Close" }], true);
      var dev = el("div", { class: "ws-dev" }); m.head.insertBefore(dev, m.head.lastChild);
      [["Desktop", "1000px"], ["Tablet", "768px"], ["Mobile", "390px"], ["Search & social", "x"]].forEach(function (o, i) {
        dev.appendChild(el("button", { type: "button", class: "ws-chip" + (i ? "" : " on"), text: o[0], onclick: function (e) { [].forEach.call(dev.children, function (b) { b.classList.remove("on"); }); e.currentTarget.classList.add("on");
          if (o[1] === "x") { frame.style.display = "none"; extra.style.display = "grid"; } else { extra.style.display = "none"; frame.style.display = ""; frame.style.maxWidth = o[1]; } } }));
      });
    }

    /* ---------------- editor ---------------- */
    function openEditor(item) {
      var d = item ? JSON.parse(JSON.stringify(item)) : { id: 0, title: "", excerpt: "", content: "", image_url: "", category: (cats[0] && cats[0].value) || "news", author: me().full_name || "", state: "draft", tags: [], seo: {}, featured: false, slug: "" };
      if (!d.seo || Array.isArray(d.seo)) d.seo = {};
      var key = "wcnl:draft:" + ENT + ":" + (d.id || "new"), dirty = false, saving = false, lastServer = null, autoTimer = null, localTimer = null;
      wrap.innerHTML = "";
      var status = el("span", { class: "ws-status", role: "status" });
      function setStatus(t, k) { status.textContent = t; status.className = "ws-status" + (k ? " " + k : ""); if (writer) writer.setStatus(t, k === "ok" ? "ok" : k === "err" ? "err" : ""); }
      var pubBtn = el("button", { type: "button", class: "ws-btn g" }), draftBtn = el("button", { type: "button", class: "ws-btn", text: "Save draft" });
      var statePill = el("span");
      function labels() { statePill.innerHTML = ""; statePill.appendChild(pill(d.state));
        var target = choice();
        pubBtn.textContent = target === "scheduled" ? (d.state === "scheduled" ? "Update schedule" : "Schedule") : target === "draft" ? (d.state === "draft" ? "Save" : "Move to drafts") : (d.state === "published" ? "Update" : "Publish");
        draftBtn.style.display = target === "draft" || d.state === "published" || d.state === "scheduled" ? "none" : ""; }
      var back = el("button", { type: "button", class: "ws-btn", text: "← All " + (isNews ? "articles" : "pages"), onclick: function () {
        if (dirty) confirmBox("Leave without saving?", "Your latest changes are kept on this device and will be offered next time you open this " + (isNews ? "article" : "page") + ".", "Leave", function () { stop(); load().then(showList); });
        else { stop(); load().then(showList); } } });
      wrap.appendChild(el("div", { class: "ws-ebar" }, [back, statePill, status, el("span", { class: "sp" }), el("button", { type: "button", class: "ws-btn", text: "Preview", onclick: function () { preview(collect()); } }), draftBtn, pubBtn]));

      var banner = el("div"); wrap.appendChild(banner);
      var title = el("input", { class: "ws-title", type: "text", placeholder: isNews ? "Headline" : "Page title", value: d.title, "aria-label": "Title", maxlength: "255" });
      var titleCount = el("div", { class: "ws-count" });
      var ex = el("textarea", { class: "ws-ex-in", placeholder: isNews ? "Standfirst: one or two sentences that sum up the story (shown under the headline and in lists)" : "Short summary (shown in page lists and search results)", "aria-label": "Summary", maxlength: "600" }); ex.value = d.excerpt || "";
      var exCount = el("div", { class: "ws-count" });
      var writer = W.Writer({ value: d.content, mode: isNews ? "article" : "page", minHeight: 460, label: isNews ? "Article text" : "Page content", placeholder: isNews ? "Write your story… Tip: type ## and a space for a heading, paste a YouTube link to embed a video." : "Write the page…",
        extraTools: [(function () {
          var bt = el("button", { type: "button", class: "ww-sel ws-blocks", title: "Insert an interactive block", "aria-label": "Insert an interactive block", text: "＋ Interactive block" });
          bt.addEventListener("click", function () {
            if (W.blockStudio) W.blockStudio.pick(function (h) { if (writer) { writer.insertHTML(h); touch(); } });
            else { var b = (W.writerBlocks || [])[0]; if (b && writer) { writer.insertHTML(b.html); touch(); } } });
          return bt; })()],
        onChange: function () { touch(); }, onSave: function () { save(choice()); } });
      var main = el("div", {}, [title, titleCount, ex, exCount, writer.el,
        el("p", { class: "ws-hint", text: "Tip: “＋ Interactive block” adds accordions, tabs, cards, timelines, steps, counters, buttons or live league blocks (fixtures, results, table, top scorers, stats). Build your own and save it for later. Double-click a block in the text to change it." })]);

      /* side panels */
      function panel(name, open, kids) { var p = el("details", { class: "ws-panel" }, [el("summary", { text: name }), el("div", { class: "ws-pb" }, kids)]); if (open) p.open = true; return p; }
      // publish
      var stateName = "wsstate" + Date.now(), radios = {};
      var when = el("input", { type: "datetime-local", value: localInput(parseDate(d.state === "scheduled" ? d.published_at : null) || new Date(Date.now() + 3600e3)), min: localInput(new Date()) });
      var whenWrap = el("label", {}, ["Go live on", when, el("small", { text: "League time. The article appears on the website automatically." })]);
      function radio(v, t, sub) { var r = el("input", { type: "radio", name: stateName, value: v }); radios[v] = r; var l = el("label", {}, [r, el("span", {}, [t, el("small", { text: sub })])]); r.addEventListener("change", function () { syncRadio(); touch(); }); return l; }
      var rgroup = el("div", { class: "ws-radio" }, [radio("draft", "Draft", "Only admins can see it."), radio("published", isNews ? "Published" : "Published", "Live on the website now.")].concat(isNews ? [radio("scheduled", "Scheduled", "Publish automatically later.")] : []));
      (radios[d.state] || radios.draft).checked = true;
      function choice() { for (var k in radios) if (radios[k].checked) return k; return "draft"; }
      function syncRadio() { [].forEach.call(rgroup.children, function (l) { l.classList.toggle("on", l.querySelector("input").checked); }); whenWrap.style.display = choice() === "scheduled" ? "" : "none"; labels(); }
      when.addEventListener("change", touch);
      var author = el("input", { type: "text", value: d.author || "", placeholder: "Author name" }); author.addEventListener("input", touch);
      var feat = el("input", { type: "checkbox" }); feat.checked = !!d.featured; feat.addEventListener("change", touch);
      var slugIn = el("input", { type: "text", value: d.slug || "", placeholder: "page-address" }); slugIn.addEventListener("input", function () { slugIn.value = slugify(slugIn.value).replace(/-$/, ""); touch(); renderSeo(); });
      var savedInfo = el("small");
      var pubPanel = panel("Publish", true, [rgroup, whenWrap,
        isNews ? el("label", {}, ["Author", author]) : el("label", {}, ["Page address", slugIn, el("small", { text: d.slug === "about" ? "This is the website's About page (/about)." : "Shown at /page/<address>. Leave empty to use the title." })]),
        isNews ? el("label", { style: "display:flex;gap:8px;align-items:center;font-weight:500" }, [feat, "Feature this article (pin to top of news)"]) : null, savedInfo]);
      // image
      var imgBox = el("div", { class: "ws-img" }), imgUrl = el("input", { type: "url", placeholder: "or paste an image link", value: d.image_url || "" });
      function drawImg() { imgBox.innerHTML = ""; if (imgUrl.value) { var im = el("img", { src: imgUrl.value, alt: "" }); im.onerror = function () { imgBox.textContent = "Image can't be loaded"; }; imgBox.appendChild(im); } else imgBox.textContent = "No featured image"; }
      imgUrl.addEventListener("change", function () { drawImg(); touch(); renderSeo(); });
      var imgPanel = isNews ? panel("Featured image", true, [imgBox, el("div", { class: "ws-row" }, [el("button", { type: "button", class: "ws-btn sm p", text: "Upload…", onclick: function () { pickImage(function (u) { imgUrl.value = u; drawImg(); touch(); renderSeo(); }); } }),
        el("button", { type: "button", class: "ws-btn sm", text: "Remove", onclick: function () { imgUrl.value = ""; drawImg(); touch(); renderSeo(); } })]), imgUrl, el("small", { text: "Best size 1600 × 900. Shown at the top of the article and when shared." })]) : null;
      drawImg();
      // category & tags
      var catSel = el("select", {}, cats.map(function (c) { return el("option", { value: c.value, text: c.label }); }));
      if (d.category && !cats.some(function (c) { return c.value === d.category; })) catSel.appendChild(el("option", { value: d.category, text: catLabel(d.category) }));
      catSel.value = d.category || (cats[0] && cats[0].value) || "news"; catSel.addEventListener("change", touch);
      var tags = (d.tags || []).slice(), tagBox = el("div", { class: "ws-tags" }), tagIn = el("input", { type: "text", placeholder: "Add tag…", "aria-label": "Add tag" }), sugg = el("div", { class: "ws-sugg" });
      var allTags = {}; items.forEach(function (i) { (i.tags || []).forEach(function (t) { allTags[t] = (allTags[t] || 0) + 1; }); });
      function drawTags() { tagBox.innerHTML = ""; tags.forEach(function (t, i) { tagBox.appendChild(el("span", {}, ["#" + t, el("button", { type: "button", "aria-label": "Remove tag " + t, text: "×", onclick: function () { tags.splice(i, 1); drawTags(); touch(); } })])); }); tagBox.appendChild(tagIn);
        sugg.innerHTML = ""; Object.keys(allTags).filter(function (t) { return tags.indexOf(t) < 0; }).sort(function (a, b) { return allTags[b] - allTags[a]; }).slice(0, 8).forEach(function (t) { sugg.appendChild(el("button", { type: "button", text: "+ " + t, onclick: function () { addTag(t); } })); }); }
      function addTag(t) { t = String(t || "").replace(/^#/, "").trim().slice(0, 40); if (!t || tags.some(function (x) { return x.toLowerCase() === t.toLowerCase(); }) || tags.length >= 20) return; tags.push(t); drawTags(); touch(); tagIn.focus(); }
      tagIn.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag(tagIn.value); tagIn.value = ""; } else if (e.key === "Backspace" && !tagIn.value && tags.length) { tags.pop(); drawTags(); touch(); } });
      tagIn.addEventListener("blur", function () { if (tagIn.value.trim()) { addTag(tagIn.value); tagIn.value = ""; } });
      drawTags();
      var orgPanel = isNews ? panel("Category & tags", true, [el("label", {}, ["Category", catSel]), el("div", { class: "ws-row" }, [el("button", { type: "button", class: "ws-btn sm", text: "Manage categories", onclick: manageCats })]),
        el("label", {}, ["Tags", tagBox, el("small", { text: "Teams, players, competitions… Press Enter after each tag." })]), sugg]) : null;
      // SEO
      var seoTitle = el("input", { type: "text", value: d.seo.title || "", maxlength: "120" }), seoDesc = el("textarea", { rows: "3", maxlength: "320" }); seoDesc.value = d.seo.description || "";
      var seoSlug = el("input", { type: "text", value: d.seo.slug || "" }), seoKey = el("input", { type: "text", value: d.seo.keyword || "", placeholder: "e.g. Rapudo Saints" });
      var serp = el("div", { class: "ws-serp" }), scoreBar = el("div", { class: "ws-score" }, [el("i")]), checks = el("ul", { class: "ws-checks" }), stCount = el("small"), sdCount = el("small");
      [seoTitle, seoDesc, seoSlug, seoKey].forEach(function (x) { x.addEventListener("input", function () { touch(); renderSeo(); }); });
      var seoPanel = panel("SEO & sharing", false, [serp, el("label", {}, ["Search title", seoTitle, stCount]), el("label", {}, ["Meta description", seoDesc, sdCount]),
        isNews ? el("label", {}, ["Link name (slug)", seoSlug, el("small", { text: "Optional friendly name for the link." })]) : null, el("label", {}, ["Focus keyword", seoKey]), el("div", {}, [el("strong", { text: "SEO score", style: "font-size:13px" }), scoreBar]), checks]);
      function renderSeo() {
        var c = collect(), t = c.seo.title || c.title || "Untitled", desc = c.seo.description || c.excerpt || textOf(c.content).slice(0, 155);
        var url = (mainBase() || location.origin).replace(/^https?:\/\//, "") + (isNews ? " › news › " + (c.seo.slug || slugify(c.title) || "article") : c.slug === "about" ? " › about" : " › page › " + (c.slug || slugify(c.title)));
        serp.innerHTML = '<div class="u">' + esc(url) + '</div><div class="t">' + esc(t.length > 62 ? t.slice(0, 60) + "…" : t) + '</div><div class="d">' + esc(desc.length > 160 ? desc.slice(0, 157) + "…" : desc) + "</div>";
        stCount.textContent = (c.seo.title || c.title).length + " / 60 characters"; stCount.style.color = (c.seo.title || c.title).length > 60 ? "#b45309" : "";
        sdCount.textContent = desc.length + " / 160 characters"; sdCount.style.color = desc.length > 160 || desc.length < 70 ? "#b45309" : "";
        var kw = (c.seo.keyword || "").toLowerCase(), body = textOf(c.content), first = body.slice(0, 400).toLowerCase(), w = body.split(/\s+/).filter(Boolean).length;
        var tmp = document.createElement("div"); tmp.innerHTML = c.content;
        var list = [[t.length >= 30 && t.length <= 60, "Title is 30–60 characters"], [desc.length >= 70 && desc.length <= 160, "Description is 70–160 characters"],
          [w >= (isNews ? 300 : 150), "At least " + (isNews ? 300 : 150) + " words (" + w + ")"], [!!tmp.querySelector("h2,h3"), "Uses sub-headings"],
          [!!tmp.querySelector("a[href]"), "Links to other pages"], [!isNews || !!c.image_url, "Has a featured image"],
          [![].some.call(tmp.querySelectorAll("img"), function (i) { return !i.alt; }), "All images have alt text"]];
        if (kw) list = list.concat([[t.toLowerCase().indexOf(kw) >= 0, "Keyword in title"], [first.indexOf(kw) >= 0, "Keyword in the first paragraph"], [desc.toLowerCase().indexOf(kw) >= 0, "Keyword in description"]]);
        else list.push([false, "Set a focus keyword"]);
        var ok = list.filter(function (x) { return x[0]; }).length, pct = Math.round(ok / list.length * 100);
        scoreBar.firstChild.style.width = pct + "%"; scoreBar.firstChild.style.background = pct >= 80 ? "#16a34a" : pct >= 50 ? "#f59e0b" : "#dc2626";
        checks.innerHTML = ""; list.forEach(function (x) { checks.appendChild(el("li", { class: x[0] ? "ok" : "no", text: x[1] })); });
        renderRead();
      }
      // readability
      var readBox = el("div", { class: "ws-stats" });
      var readPanel = panel("Readability", false, [readBox]);
      function renderRead() { var r = readability(textOf(writer.getHTML())), st = writer.stats();
        readBox.innerHTML = ""; [[st.words.toLocaleString(), "Words"], [st.minutes + " min", "Reading time"], [r.avg || 0, "Words per sentence"], [r.flesch, r.label]].forEach(function (x) { readBox.appendChild(el("div", {}, [el("b", { text: String(x[0]) }), el("span", { text: x[1] })])); }); }
      // revisions
      var revList = el("div", { class: "ws-revs" }, [el("small", { text: "Save once to start the history." })]);
      var revPanel = panel("Revision history", false, [revList, el("small", { text: "Every save keeps a version. Autosaved drafts are marked." })]);
      revPanel.addEventListener("toggle", function () { if (revPanel.open) loadRevs(); });
      function loadRevs() {
        if (!d.id) return; revList.innerHTML = "<small>Loading…</small>";
        call("action=revisions&entity=" + ENT + "&id=" + d.id).then(function (j) {
          revList.innerHTML = ""; if (!j.data.length) { revList.appendChild(el("small", { text: "No saved versions yet." })); return; }
          j.data.forEach(function (r, i) { revList.appendChild(el("button", { type: "button", onclick: function () { openRev(r.id); } }, [el("span", { text: fmtDate(r.created_at, true) + (i === 0 ? " (latest)" : "") }), el("span", { text: (r.words || 0) + " words" }),
            el("small", { text: (r.author || "Admin") + (r.autosave == 1 ? " · autosave" : "") + (r.note ? " · " + r.note : "") })])); });
        }).catch(function (e) { revList.innerHTML = ""; revList.appendChild(el("small", { text: e.message })); });
      }
      function openRev(rid) {
        call("action=revision_get&rid=" + rid).then(function (j) {
          var r = j.data, view = el("div", { class: "ww-prose", html: "<h2>" + esc(r.title) + "</h2>" + (W.sanitizeHTML ? W.sanitizeHTML(r.content) : "") });
          var diff = el("div", { class: "ws-diff", style: "display:none;white-space:pre-wrap", html: diffWords(blockText(r.content), blockText(writer.getHTML())) });
          var tabs = el("div", { class: "ws-row", style: "margin-bottom:12px" }, [el("button", { type: "button", class: "ws-chip on", text: "This version", onclick: function (e) { view.style.display = ""; diff.style.display = "none"; tabs.children[0].classList.add("on"); tabs.children[1].classList.remove("on"); } }),
            el("button", { type: "button", class: "ws-chip", text: "Compare with current", onclick: function () { view.style.display = "none"; diff.style.display = ""; tabs.children[1].classList.add("on"); tabs.children[0].classList.remove("on"); } }),
            el("span", { class: "ws-status", text: "Green = added since, red = removed since this version." })]);
          modal("Version from " + fmtDate(r.created_at, true) + " by " + (r.author || "Admin"), el("div", {}, [tabs, view, diff]), [{ label: "Close" }, { label: "Restore this version", cls: "p", onClick: function (close) {
            title.value = r.title || title.value; writer.setHTML(r.content || ""); var m = r.meta || {};
            if (m.excerpt != null) ex.value = m.excerpt; if (isNews && m.image_url != null) { imgUrl.value = m.image_url; drawImg(); } if (m.tags) { tags = m.tags.slice(); drawTags(); }
            if (m.seo) { seoTitle.value = m.seo.title || ""; seoDesc.value = m.seo.description || ""; seoSlug.value = m.seo.slug || ""; seoKey.value = m.seo.keyword || ""; }
            close(); touch(); renderSeo(); toast("Version restored. Save to keep it."); } }], true);
        }).catch(function (e) { toast(e.message, true); });
      }
      var side = el("div", { class: "ws-side" }, [pubPanel, imgPanel, orgPanel, seoPanel, readPanel, revPanel]);
      var wsGrid = el("div", { class: "ws-grid" }, [main, side]); wrap.appendChild(wsGrid);
      if (W.splitPanes) W.splitPanes(wsGrid, { key: isNews ? "news" : "pages", def: 330, min: 260, max: 640, stack: 1100 });

      function counts() { var tl = title.value.length; titleCount.textContent = tl + " characters" + (tl > 90 ? " · long headline" : ""); titleCount.className = "ws-count" + (tl > 90 ? " warn" : "");
        var el2 = ex.value.length; exCount.textContent = el2 + " / 300 characters"; exCount.className = "ws-count" + (el2 > 300 ? " warn" : ""); }
      title.addEventListener("input", function () { counts(); touch(); renderSeo(); }); ex.addEventListener("input", function () { counts(); touch(); renderSeo(); });
      counts(); syncRadio(); renderSeo();

      function collect() {
        var pa = choice() === "scheduled" ? when.value.replace("T", " ") + ":00" : null;
        return { id: d.id || 0, title: title.value.trim(), excerpt: ex.value.trim(), content: writer.getHTML(), image_url: isNews ? imgUrl.value.trim() : "", category: isNews ? catSel.value : "", author: isNews ? author.value.trim() : "",
          state: choice(), publish_at: pa, published_at: pa || d.published_at, tags: tags.slice(), featured: isNews && feat.checked, slug: isNews ? "" : (slugIn.value || (d.slug === "about" ? "about" : slugify(title.value))),
          seo: { title: seoTitle.value.trim(), description: seoDesc.value.trim(), slug: seoSlug.value.trim(), keyword: seoKey.value.trim() } };
      }
      function snapshot() { var c = collect(); delete c.publish_at; return JSON.stringify(c); }
      lastServer = snapshot();
      function touch() {
        var now = snapshot(); dirty = now !== lastServer; window.__wcnlStudioDirty = dirty;
        if (dirty && !saving) setStatus("Unsaved changes", "dirty"); else if (!dirty && !saving) setStatus(d.id ? "All changes saved" : "Not saved yet", d.id ? "ok" : "");
        clearTimeout(localTimer); localTimer = setTimeout(function () { try { if (dirty) localStorage.setItem(key, JSON.stringify({ t: Date.now(), d: collect() })); else localStorage.removeItem(key); } catch (e) {} }, 800);
        clearTimeout(autoTimer); if (dirty) autoTimer = setTimeout(autosave, 45000);
        renderReadSoon();
      }
      var rt = null; function renderReadSoon() { clearTimeout(rt); rt = setTimeout(renderSeo, 600); }
      function autosave() {
        // server autosave only for drafts (never changes a live article); live items keep a copy on this device
        if (!dirty || saving) return;
        if (d.state !== "draft" || choice() !== "draft") { setStatus("Unsaved changes · copy kept on this device", "dirty"); return; }
        if (!title.value.trim()) return;
        save("draft", true);
      }
      function save(target, auto) {
        var c = collect(); c.state = target || c.state; c.autosave = !!auto;
        if (!c.title) { if (!auto) { toast("Give it a title first.", true); title.focus(); } return; }
        if (c.state === "scheduled" && (!c.publish_at || parseDate(c.publish_at) <= new Date())) { toast("Choose a future date and time for scheduling.", true); when.focus(); return; }
        if (!auto && c.state === "published" && d.state !== "published" && !c.content) { toast("Write something before publishing.", true); writer.focus(); return; }
        saving = true; setStatus(auto ? "Autosaving…" : "Saving…"); pubBtn.disabled = draftBtn.disabled = true;
        call(isNews ? "action=news_save" : "action=page_save", c).then(function (j) {
          var wasNew = !d.id; var oldKey = key;
          d = j.data; if (!d.seo || Array.isArray(d.seo)) d.seo = {};
          key = "wcnl:draft:" + ENT + ":" + d.id; try { localStorage.removeItem(oldKey); localStorage.removeItem(key); } catch (e) {}
          (radios[d.state] || radios.draft).checked = true; syncRadio();
          if (!isNews) slugIn.value = d.slug;
          lastServer = snapshot(); dirty = false; window.__wcnlStudioDirty = false;
          var tm = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
          setStatus((auto ? "Draft autosaved " : "Saved ") + tm, "ok"); savedInfo.textContent = "Last saved " + tm + (d.state === "published" ? " · live on the website" : d.state === "scheduled" ? " · goes live " + fmtDate(d.published_at, true) : "");
          if (!auto) toast(d.state === "published" ? (isNews ? "Article is live on the website." : "Page is live on the website.") : d.state === "scheduled" ? "Scheduled for " + fmtDate(d.published_at, true) + "." : "Draft saved.");
          if (revPanel.open) loadRevs();
          var idx = items.findIndex(function (i) { return i.id === d.id; }); if (idx >= 0) items[idx] = d; else items.unshift(d);
          if (wasNew) { /* keep editing the new item */ }
        }).catch(function (e) { setStatus("Couldn't save: " + e.message, "err"); if (!auto) toast(e.message, true); })
          .then(function () { saving = false; pubBtn.disabled = draftBtn.disabled = false; });
      }
      pubBtn.addEventListener("click", function () { var t = choice(); if (t === "published" && d.state !== "published") confirmBox(isNews ? "Publish this article?" : "Publish this page?", "It will appear on the website straight away.", "Publish now", function () { save("published"); }); else save(t); });
      draftBtn.addEventListener("click", function () { save("draft"); });
      function onUnload(e) { if (dirty) { e.preventDefault(); e.returnValue = ""; } }
      window.addEventListener("beforeunload", onUnload);
      var alive = setInterval(function () { if (!document.body.contains(wrap)) stop(); }, 2000);
      function stop() { clearTimeout(autoTimer); clearTimeout(localTimer); clearInterval(alive); window.removeEventListener("beforeunload", onUnload); window.__wcnlStudioDirty = false; if (writer.isFull()) document.body.classList.remove("ww-noscroll"); }

      // restore an unsaved local copy?
      try {
        var lc = JSON.parse(localStorage.getItem(key) || "null");
        if (lc && lc.d && JSON.stringify(lc.d.content) !== JSON.stringify(d.content || "") || (lc && lc.d && lc.d.title !== d.title)) {
          banner.appendChild(el("div", { class: "ws-banner" }, [el("span", { text: "You have unsaved changes from " + fmtDate(new Date(lc.t).toISOString(), true) + " on this device." }), el("span", { class: "sp" }),
            el("button", { type: "button", class: "ws-btn sm p", text: "Restore them", onclick: function () { var x = lc.d; title.value = x.title || ""; ex.value = x.excerpt || ""; writer.setHTML(x.content || "");
              if (isNews) { imgUrl.value = x.image_url || ""; drawImg(); author.value = x.author || ""; tags = (x.tags || []).slice(); drawTags(); if (x.category) catSel.value = x.category; feat.checked = !!x.featured; } else if (x.slug) slugIn.value = x.slug;
              var s = x.seo || {}; seoTitle.value = s.title || ""; seoDesc.value = s.description || ""; seoSlug.value = s.slug || ""; seoKey.value = s.keyword || ""; counts(); touch(); renderSeo(); banner.innerHTML = ""; toast("Changes restored."); } }),
            el("button", { type: "button", class: "ws-btn sm", text: "Discard", onclick: function () { try { localStorage.removeItem(key); } catch (e) {} banner.innerHTML = ""; } })]));
        }
      } catch (e) {}
      setStatus(d.id ? "All changes saved" : "Not saved yet", d.id ? "ok" : "");
      if (d.id && d.updated_at) savedInfo.textContent = "Last saved " + fmtDate(d.updated_at, true);
      if (!d.id) title.focus();
      window.scrollTo(0, 0);
    }

    wrap.appendChild(el("div", { class: "ws-empty" }, [el("b", { text: "Loading…" })]));
    Promise.all([load(), loadCats()]).then(showList).catch(function (e) { wrap.innerHTML = ""; wrap.appendChild(el("div", { class: "ws-empty" }, [el("b", { text: "Couldn't load" }), el("span", { text: e.message })])); });
  }

  function pageFactory(kind) {
    var Comp = null;
    return function (React, J) {
      if (Comp) return Comp;
      Comp = function WcnlStudio() {
        var ref = React.useRef(null);
        React.useEffect(function () { Studio(ref.current, kind); }, []);
        return J.jsx("div", { ref: ref, style: { maxWidth: 1400 } });
      };
      return Comp;
    };
  }
  window.__wcnlNewsStudioPage = pageFactory("news");
  window.__wcnlPagesStudioPage = pageFactory("page");
  W.openStudio = Studio;
})();
