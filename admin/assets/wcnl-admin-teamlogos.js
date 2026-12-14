/* WCNL admin: show the team logo (or initials badge) beside every team name in the admin panel.
 * Added 2026-12-14 (Update 55). Reads api/team_logos.php once, then watches the page and puts a small
 * badge before any text that is exactly a team name. It never moves or rewrites React's own text, it only
 * inserts a badge in front of it, so lists keep working. Opt out on any element with data-wcnl-nologo.
 * Logo images are filled by wcnl-team-links.js (any .wcnl-ta element with data-wcnl-team / data-logo). */
(function () {
  "use strict";
  if (window.__wcnlAdminTeamLogos) return;
  window.__wcnlAdminTeamLogos = true;

  var names = null;          // lowercased name -> {name, slug, logo}
  var timer = null;
  var SKIP_SEL = "select,option,textarea,input,script,style,noscript,svg,title,[contenteditable],[data-wcnl-nologo]," +
    "nav,aside,.wcnl-tl,.wcnl-ta,.rp-tm,.rp-body,.wcnl-team-link";
  var HAS_LOGO_SEL = ".wcnl-ta:not(.wcnl-ta-auto),img";

  function norm(s) { return String(s || "").replace(/\s+/g, " ").trim().toLowerCase(); }
  function slugify(s) {
    if (window.WCNL && typeof window.WCNL.slugify === "function") return window.WCNL.slugify(s);
    return String(s).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }
  function initials(n) {
    var w = String(n || "").replace(/\b(fc|f\.c\.|sc|afc)\b/gi, " ").split(/\s+/).filter(Boolean);
    return (w.length > 1 ? w[0].charAt(0) + w[1].charAt(0) : (w[0] || "?").slice(0, 2)).toUpperCase();
  }
  function logoUrl(u) {
    u = String(u || "").trim(); if (!u) return "";
    if (typeof window.__wcnlLogoUrl === "function") { try { return window.__wcnlLogoUrl(u) || u; } catch (e) {} }
    return u;
  }

  function load() {
    var bases = ["/api", "/public-portal/api"];
    (function next(i) {
      if (i >= bases.length) { names = {}; return; }
      fetch(bases[i] + "/team_logos.php", { headers: { Accept: "application/json" }, credentials: "same-origin" })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) {
          if (!j || !Array.isArray(j.data)) throw 0;
          names = {};
          j.data.forEach(function (t) {
            if (!t || !t.name || String(t.name).trim().length < 3) return;
            names[norm(t.name)] = { name: String(t.name).trim(), slug: t.slug || slugify(t.name), logo: logoUrl(t.logo) };
          });
          queue();
        })
        .catch(function () { next(i + 1); });
    })(0);
  }

  function prevEl(node) {
    var p = node.previousSibling;
    while (p && p.nodeType === 3 && !p.nodeValue.trim()) p = p.previousSibling;
    return p && p.nodeType === 1 ? p : null;
  }

  function badge(team, px) {
    var b = document.createElement("span");
    b.className = "wcnl-ta wcnl-ta-auto";
    b.setAttribute("aria-hidden", "true");
    b.setAttribute("data-wcnl-team", team.slug);
    b.setAttribute("data-ini", initials(team.name));
    b.setAttribute("data-logo", team.logo || "");
    b.setAttribute("data-auto-name", norm(team.name));
    b.style.width = px + "px"; b.style.height = px + "px";
    b.style.fontSize = Math.max(8, Math.round(px * 0.4)) + "px";
    return b;
  }

  function scan() {
    timer = null;
    if (!names) return;
    var root = document.getElementById("root") || document.body;
    if (!root) return;

    // 1) drop badges whose team name changed or went away
    var olds = root.querySelectorAll(".wcnl-ta-auto");
    for (var k = 0; k < olds.length; k++) {
      var o = olds[k], n = o.nextSibling;
      while (n && n.nodeType === 3 && !n.nodeValue.trim()) n = n.nextSibling;
      if (!n || n.nodeType !== 3 || norm(n.nodeValue) !== o.getAttribute("data-auto-name")) o.remove();
    }

    // 2) add badges before text that is exactly a team name
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), t, todo = [];
    while ((t = w.nextNode())) {
      var v = t.nodeValue;
      if (!v || v.length < 3 || v.length > 60) continue;
      var team = names[norm(v)];
      if (!team) continue;
      var p = t.parentElement;
      if (!p || p.closest(SKIP_SEL)) continue;
      var pe = prevEl(t);
      if (pe && pe.classList.contains("wcnl-ta-auto")) continue;
      var box = p.closest("td,th,li,button,label,[role=option],[role=menuitem]") || p;
      if (box.querySelector(HAS_LOGO_SEL)) continue;
      todo.push([t, p, team]);
    }
    for (var i = 0; i < todo.length; i++) {
      var tn = todo[i][0], par = todo[i][1], tm = todo[i][2];
      if (tn.parentNode !== par) continue;
      var cs = getComputedStyle(par);
      if ((cs.display === "flex" || cs.display === "inline-flex") && cs.flexDirection.indexOf("column") === 0) continue;
      var fs = parseFloat(cs.fontSize) || 14;
      var px = Math.round(Math.min(34, Math.max(18, fs * 1.45)));
      par.insertBefore(badge(tm, px), tn);
    }
  }

  function queue() { if (!timer) timer = setTimeout(scan, 120); }

  new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      if (m.type === "characterData") { queue(); return; }
      for (var j = 0; j < m.addedNodes.length; j++) {
        var a = m.addedNodes[j];
        if (a.nodeType === 3 || (a.nodeType === 1 && !a.classList.contains("wcnl-ta-auto") && a.tagName !== "IMG")) { queue(); return; }
      }
    }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });

  var css = ".data-table td>.flex:has(>.wcnl-ta){flex-wrap:nowrap}.data-table td>.flex>.wcnl-ta+div{min-width:0}" +
    ".wcnl-ta-auto{margin-right:.45em;cursor:default;vertical-align:middle;pointer-events:none}" +
    ".wcnl-ta-auto:hover{transform:none}";
  var st = document.createElement("style");
  st.setAttribute("data-wcnl", "admin-team-logos");
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load); else load();
})();
