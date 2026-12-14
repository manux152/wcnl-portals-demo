/*!
 * WCNL type-ahead for every search box (added 2026-12-14).
 * Any search/filter input on the page (type="search", or a placeholder starting with "Search"/"Filter"/"Find")
 * gets a suggestion list while the person types. Suggestions come from what that page lists
 * (team names, player names, fixtures, headlines, users…), remembered from when the box was
 * focused, so they stay available while the list filters itself. Picking one fills the box,
 * which runs the page's own search. Arrow keys + Enter pick, Esc closes.
 * Opt out on an input with data-wcnl-nosuggest. Search boxes with their own result panels
 * (main header search, team portal search, admin header search) opt out.
 */
(function () {
  if (window.__wcnlSuggest) return; window.__wcnlSuggest = 1;
  var SKIP_TAGS = /^(SCRIPT|STYLE|NOSCRIPT|SVG|OPTION|SELECT|TEXTAREA|INPUT|BUTTON|LABEL|TH|CODE|KBD|TIME)$/;
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function isSearch(inp) {
    if (!inp || inp.tagName !== "INPUT" || inp.hasAttribute("data-wcnl-nosuggest") || inp.readOnly || inp.disabled) return false;
    if (inp.closest(".wss, .wts-box, [data-wcnl-nosuggest]")) return false;
    if (/search the admin panel/i.test(inp.getAttribute("aria-label") || "")) return false;
    var t = (inp.getAttribute("type") || "text").toLowerCase();
    if (t === "search") return true;
    if (t !== "text" && t !== "") return false;
    return /^\s*(search|filter|find)\b/i.test(inp.getAttribute("placeholder") || "");
  }
  function scopeOf(inp) {
    return inp.closest('[role="dialog"]') || inp.closest(".wa-page") || document.querySelector("main") || document.body;
  }
  function visible(n) { return !!(n.offsetWidth || n.offsetHeight || n.getClientRects().length); }
  function collect(inp, pool) {
    var root = scopeOf(inp), seen = pool.seen;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
      acceptNode: function (n) {
        if (SKIP_TAGS.test(n.tagName) || n.classList.contains("wsg-box")) return NodeFilter.FILTER_REJECT;
        if (n.tagName === "HEADER" || n.tagName === "NAV" || n.tagName === "FOOTER" || n.getAttribute("aria-hidden") === "true") return root.contains(n) && n !== root && !n.contains(inp) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var n, count = 0;
    while ((n = walker.nextNode()) && count < 4000) {
      count++;
      // leaf-ish: only text children (inline marks allowed)
      var onlyText = true, ownText = false;
      for (var c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3 && /\S/.test(c.nodeValue)) ownText = true;
        else if (c.nodeType === 1 && !/^(B|STRONG|EM|I|MARK|U)$/.test(c.tagName)) { onlyText = false; break; }
      }
      if (!onlyText || !ownText || (n.parentElement && pool.leafParents.has(n.parentElement))) continue;
      var txt = (n.textContent || "").replace(/\s+/g, " ").trim();
      if (txt.length < 2 || txt.length > 70 || !/[a-z]/i.test(txt)) continue;
      if (/ · /.test(txt) && /\d/.test(txt)) continue;
      if (/^[\d\s:.,\-–/%+()]+$/.test(txt) || /^(edit|delete|view|save|cancel|close|more|show more|load more|actions?|status|yes|no)$/i.test(txt)) continue;
      if (!visible(n)) continue;
      if (n.children.length) pool.leafParents.add(n);
      var key = norm(txt);
      if (seen[key]) { seen[key].hits++; continue; }
      var item = { text: txt, n: key, hits: 1 };
      seen[key] = item; pool.items.push(item);
      if (pool.items.length > 1500) break;
    }
  }
  function rank(pool, q) {
    var nq = norm(q).trim(); if (!nq) return [];
    var toks = nq.split(/\s+/), out = [];
    pool.items.forEach(function (it) {
      if (it.n === nq) return;
      var s = 0;
      for (var i = 0; i < toks.length; i++) {
        var t = toks[i], p = it.n.indexOf(t);
        if (p < 0) return;
        s += p === 0 ? 50 : /[^a-z0-9]/.test(it.n.charAt(p - 1)) ? 30 : 10;
      }
      if (it.n.indexOf(nq) === 0) s += 30;
      out.push([s + Math.min(it.hits, 5) - it.text.length * 0.08, it]);
    });
    out.sort(function (a, b) { return b[0] - a[0]; });
    return out.slice(0, 8).map(function (x) { return x[1]; });
  }
  function markText(text, q) {
    var frag = document.createDocumentFragment(), low = norm(text), toks = norm(q).trim().split(/\s+/).filter(Boolean), rs = [];
    toks.forEach(function (t) { var i = -1; while ((i = low.indexOf(t, i + 1)) >= 0) { if (i === 0 || /[^a-z0-9]/.test(low.charAt(i - 1))) { rs.push([i, i + t.length]); break; } } if (!rs.length || rs[rs.length - 1][1] - rs[rs.length - 1][0] !== t.length) { var j = low.indexOf(t); if (j >= 0) rs.push([j, j + t.length]); } });
    rs.sort(function (a, b) { return a[0] - b[0]; });
    var pos = 0;
    rs.forEach(function (r) { if (r[0] < pos) return; frag.appendChild(document.createTextNode(text.slice(pos, r[0]))); var m = document.createElement("mark"); m.textContent = text.slice(r[0], r[1]); frag.appendChild(m); pos = r[1]; });
    frag.appendChild(document.createTextNode(text.slice(pos)));
    return frag;
  }
  var setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
  function fill(inp, v) { setter.call(inp, v); inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new Event("change", { bubbles: true })); }

  var cur = null; // {inp, pool, box, on, list}
  function close() { if (cur && cur.box) { cur.box.remove(); cur.box = null; } if (cur) { cur.list = []; cur.on = -1; cur.inp.setAttribute("aria-expanded", "false"); } }
  function place() {
    if (!cur || !cur.box) return;
    var r = cur.inp.getBoundingClientRect(), host = cur.box.parentNode, hr = host === document.body ? { left: 0, top: 0 } : host.getBoundingClientRect();
    var w = Math.max(r.width, 220), left = Math.min(r.left, window.innerWidth - w - 8);
    cur.box.style.left = (left - hr.left + (host === document.body ? 0 : host.scrollLeft)) + "px";
    cur.box.style.top = (r.bottom + 4 - hr.top + (host === document.body ? 0 : host.scrollTop)) + "px";
    cur.box.style.width = w + "px";
  }
  function draw() {
    if (!cur) return;
    var q = cur.inp.value;
    cur.list = rank(cur.pool, q);
    if (!cur.list.length || !q.trim()) { close(); return; }
    css();
    if (!cur.box) {
      var dlg = cur.inp.closest('[role="dialog"]');
      cur.box = document.createElement("div"); cur.box.className = "wsg-box"; cur.box.setAttribute("role", "listbox"); cur.box.id = "wsg-list";
      cur.box.style.position = dlg ? "absolute" : "fixed";
      (dlg || document.body).appendChild(cur.box);
      cur.inp.setAttribute("aria-controls", "wsg-list"); cur.inp.setAttribute("aria-autocomplete", "list");
    }
    cur.inp.setAttribute("aria-expanded", "true");
    cur.box.textContent = "";
    var head = document.createElement("div"); head.className = "wsg-h"; head.textContent = "Suggestions"; cur.box.appendChild(head);
    cur.list.forEach(function (it, i) {
      var b = document.createElement("div"); b.className = "wsg-it"; b.setAttribute("role", "option");
      var ic = document.createElement("span"); ic.className = "wsg-ic"; ic.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3"/></svg>';
      var t = document.createElement("span"); t.className = "wsg-t"; t.appendChild(markText(it.text, q));
      b.appendChild(ic); b.appendChild(t);
      b.addEventListener("mousedown", function (e) { e.preventDefault(); });
      b.addEventListener("click", function () { choose(i); });
      cur.box.appendChild(b);
    });
    cur.on = -1; place();
  }
  function setOn(i) {
    if (!cur || !cur.box || !cur.list.length) return;
    cur.on = (i + cur.list.length) % cur.list.length;
    var its = cur.box.querySelectorAll(".wsg-it");
    its.forEach(function (b, j) { b.classList.toggle("on", j === cur.on); b.setAttribute("aria-selected", j === cur.on ? "true" : "false"); });
    its[cur.on].scrollIntoView({ block: "nearest" });
  }
  function choose(i) { if (!cur || !cur.list[i]) return; var inp = cur.inp, v = cur.list[i].text; close(); fill(inp, v); inp.focus(); }

  var timer = null;
  document.addEventListener("focusin", function (e) {
    var inp = e.target; if (!isSearch(inp)) return;
    if (cur && cur.inp !== inp && !document.contains(cur.inp) && cur.inp.getAttribute("placeholder") === inp.getAttribute("placeholder")) cur.inp = inp;
    if (!cur || cur.inp !== inp) { close(); cur = { inp: inp, pool: { items: [], seen: {}, leafParents: new WeakSet() }, box: null, list: [], on: -1 }; inp.setAttribute("autocomplete", "off"); }
    collect(inp, cur.pool);
    if (inp.value) draw();
  });
  document.addEventListener("input", function (e) {
    if (!cur || e.target !== cur.inp) return;
    draw();
    clearTimeout(timer);
    timer = setTimeout(function () { if (cur && document.activeElement === cur.inp) { collect(cur.inp, cur.pool); draw(); } }, 350); // pick up results the page loads for this search
  });
  document.addEventListener("keydown", function (e) {
    if (!cur || e.target !== cur.inp || !cur.box) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setOn(cur.on + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setOn(cur.on - 1); }
    else if (e.key === "Enter" && cur.on >= 0) { e.preventDefault(); e.stopPropagation(); choose(cur.on); }
    else if (e.key === "Escape") { e.stopPropagation(); close(); }
  }, true);
  document.addEventListener("focusout", function (e) { if (cur && e.target === cur.inp) setTimeout(function () { if (cur && document.activeElement !== cur.inp) close(); }, 120); });
  window.addEventListener("resize", place); window.addEventListener("scroll", place, true);

  // Some list pages re-render while searching (loading state) and the box loses focus after one letter.
  // Put the cursor back in the same search box so people can keep typing.
  var lastType = 0;
  document.addEventListener("input", function (e) { if (cur && e.target === cur.inp) lastType = Date.now(); }, true);
  function refocus() {
    if (!cur || Date.now() - lastType > 2500) return;
    var a = document.activeElement;
    if (a && a !== document.body && a !== document.documentElement) return;
    var inp = cur.inp;
    if (!document.contains(inp)) {
      var ph = inp.getAttribute("placeholder"), cands = document.querySelectorAll("input"), found = null;
      for (var i = 0; i < cands.length; i++) if (cands[i].getAttribute("placeholder") === ph && isSearch(cands[i])) { found = cands[i]; break; }
      if (!found) return; cur.inp = found; inp = found;
    }
    if (inp.disabled || !visible(inp)) return;
    var v = inp.value.length; inp.focus({ preventScroll: true }); try { inp.setSelectionRange(v, v); } catch (e) {}
    draw();
  }
  new MutationObserver(function () { if (cur && Date.now() - lastType < 2500) setTimeout(refocus, 0); }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled"] });

  var styled = false;
  function css() {
    if (styled) return; styled = true;
    var s = document.createElement("style"); s.setAttribute("data-wcnl", "suggest");
    s.textContent = [
      ".wsg-box{z-index:2147483000;background:#fff;color:#0f172a;border:1px solid #e2e8f0;border-radius:12px;box-shadow:0 16px 40px rgba(10,31,68,.18);padding:6px;max-height:320px;overflow-y:auto;font-size:14px;text-align:left;animation:wsgIn .12s ease-out}",
      "@keyframes wsgIn{from{opacity:0;transform:translateY(-4px)}}",
      ".wsg-h{font-size:10px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#9a7b12;padding:4px 8px 6px}",
      ".wsg-it{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;cursor:pointer}",
      ".wsg-it:hover,.wsg-it.on{background:#f1f5f9}.wsg-it.on{box-shadow:inset 3px 0 0 #c9a227}",
      ".wsg-ic{color:#94a3b8;display:inline-flex;flex:none}.wsg-t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".wsg-box mark{background:rgba(201,162,39,.28);color:inherit;border-radius:3px;padding:0 1px;font-weight:700}",
      "html.dark .wsg-box{background:#0f172a;color:#e2e8f0;border-color:#334155;box-shadow:0 16px 40px rgba(0,0,0,.5)}",
      "html.dark .wsg-it:hover,html.dark .wsg-it.on{background:#1e293b}html.dark .wsg-h{color:#d4b24a}"
    ].join("\n");
    document.head.appendChild(s);
  }
})();
