/*!
 * WCNL season leaders (added 2026-12-13), home page "Season Statistics".
 * Four cards: Top Scorer, Top Assist and MVP (each with the player's photo, or initials), and Clean Sheets
 * (the team's logo). Data: /api/season_leaders.php. The MVP is chosen in the admin panel
 * (Site & Assistant → Season MVP); with none chosen, it is the player with the most goals + assists.
 * Needs wcnl-site.js (avatars, player links) and wcnl-team-links.js (team logos and links).
 */
(function () {
  var W = (window.WCNL = window.WCNL || {});
  var API = ["/api", "/public-portal/api"];
  function get(path) {
    var i = 0;
    return (function next() {
      if (i >= API.length) return Promise.reject(new Error("unavailable"));
      return fetch(API[i++] + path, { headers: { Accept: "application/json" } })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) { if (!j || !j.success) throw 0; return j.data; })
        .catch(function () { return next(); });
    })();
  }
  var cache = null;
  function load() { if (!cache) cache = get("/season_leaders.php").catch(function (e) { cache = null; throw e; }); return cache; }

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) { var v = attrs[k]; if (v == null || v === false) continue; if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else n.setAttribute(k, v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function playerName(p) {
    if (!p.id || !W.playerUrl) return el("span", { text: p.name });
    var a = el("a", { href: W.playerUrl(p.id, p.name), class: "wsl-name-a", text: p.name });
    var ext = !!(window.WNCL_CONFIG || {}).MAIN_SITE_BASE;
    if (!ext && W.navigate) a.addEventListener("click", function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); W.navigate("/player/" + p.id); });
    return a;
  }
  function teamLine(name, logo) {
    if (!name) return null;
    var href = W.teamPortalUrl ? W.teamPortalUrl(name) : null;
    return el("div", { class: "wsl-team" }, [W.teamAvatarEl ? W.teamAvatarEl(name, logo, 20) : null,
      href ? el("a", { href: href, class: "wsl-team-a", target: "_blank", rel: "noopener noreferrer", text: name }) : el("span", { text: name })]);
  }
  function card(kind, label, sub, face, name, team, big, unit, extra) {
    return el("div", { class: "wsl-card wsl-" + kind }, [
      el("div", { class: "wsl-top" }, [el("span", { class: "wsl-label", text: label }), sub ? el("span", { class: "wsl-sub", text: sub }) : null]),
      el("div", { class: "wsl-body" }, [el("div", { class: "wsl-face" }, [face]),
        el("div", { class: "wsl-info" }, [el("div", { class: "wsl-name" }, [name]), team])]),
      el("div", { class: "wsl-stat" }, [el("b", { text: String(big) }), el("span", { text: unit })]),
      extra || null]);
  }
  function empty(kind, label, msg) {
    return el("div", { class: "wsl-card wsl-" + kind + " wsl-empty" }, [el("div", { class: "wsl-top" }, [el("span", { class: "wsl-label", text: label })]), el("p", { class: "wsl-muted", text: msg })]);
  }
  function pcard(kind, label, sub, p, big, unit, extra) {
    var face = W.avatarEl ? W.avatarEl(p.name, p.id, p.photo, 72) : el("span", { text: "" });
    return card(kind, label, sub, face, playerName(p), teamLine(p.team, p.teamLogo), big, unit, extra);
  }
  function render(root, d, stats) {
    root.innerHTML = "";
    d = d || {};
    var ts = d.topScorer || (stats && stats.topScorer && stats.topScorer.goals > 0 ? { id: stats.topScorer.id, name: stats.topScorer.name, team: stats.topScorer.team, goals: stats.topScorer.goals } : null);
    var grid = el("div", { class: "wsl-grid" });
    grid.appendChild(ts ? pcard("scorer", "Top Scorer", "Golden Boot", ts, ts.goals, ts.goals === 1 ? "goal" : "goals") : empty("scorer", "Top Scorer", "No goals recorded yet."));
    var ta = d.topAssist;
    grid.appendChild(ta ? pcard("assist", "Top Assist", "Playmaker", ta, ta.assists, ta.assists === 1 ? "assist" : "assists") : empty("assist", "Top Assist", "No assists recorded yet."));
    var m = d.mvp;
    grid.appendChild(m ? pcard("mvp", d.mvpTitle || "MVP", m.auto ? "Most goal contributions" : "Player of the season", m, (m.goals || 0) + (m.assists || 0), "G+A",
      el("p", { class: "wsl-note", text: m.note ? "“" + m.note + "”" : (m.goals || 0) + " goals · " + (m.assists || 0) + " assists" })) : empty("mvp", d.mvpTitle || "MVP", "To be announced."));
    var cs = d.cleanSheets;
    if (cs) {
      var href = W.teamPortalUrl ? W.teamPortalUrl(cs.team) : null;
      grid.appendChild(card("clean", "Clean Sheets", "Best defence", W.teamAvatarEl ? W.teamAvatarEl(cs.team, cs.logo, 72) : el("span"),
        href ? el("a", { href: href, class: "wsl-name-a", target: "_blank", rel: "noopener noreferrer", text: cs.team }) : el("span", { text: cs.team }),
        el("div", { class: "wsl-team wsl-muted", text: "Matches without conceding" }), cs.count, cs.count === 1 ? "clean sheet" : "clean sheets"));
    } else grid.appendChild(empty("clean", "Clean Sheets", "No clean sheets yet."));
    root.appendChild(grid);
  }

  var css = [
    ".wsl-root{margin-top:32px}",
    ".wsl-cs-slot{display:inline-flex;width:40px;height:40px;align-items:center;justify-content:center}",
    ".wsl-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}@media(max-width:1024px){.wsl-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:560px){.wsl-grid{grid-template-columns:1fr}}",
    ".wsl-card{position:relative;display:flex;flex-direction:column;gap:14px;padding:18px;border-radius:6px;background:hsl(var(--card));border:1px solid hsl(var(--border));border-top:3px solid #c9a227;overflow:hidden;transition:transform .15s,box-shadow .15s}",
    ".wsl-card:hover{transform:translateY(-2px);box-shadow:0 10px 26px rgba(10,31,68,.12)}",
    ".wsl-mvp{background:linear-gradient(140deg,#0a1f44,#163a74);color:#fff;border-color:#0a1f44;border-top-color:#c9a227}",
    ".wsl-mvp::after{content:'★';position:absolute;right:-6px;top:-18px;font-size:110px;line-height:1;color:rgba(201,162,39,.13);pointer-events:none}",
    ".wsl-top{display:flex;align-items:baseline;justify-content:space-between;gap:8px}",
    ".wsl-label{font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#a8841a}.wsl-mvp .wsl-label{color:#e9c84a}",
    ".wsl-sub{font-size:12px;color:hsl(var(--muted-foreground));text-align:right}.wsl-mvp .wsl-sub{color:rgba(255,255,255,.7)}",
    ".wsl-body{display:flex;align-items:center;gap:14px;min-width:0}",
    ".wsl-face{flex:none}.wsl-face .wcnl-pa,.wsl-face .wcnl-ta{box-shadow:0 0 0 3px #c9a227}",
    ".wsl-info{min-width:0;display:grid;gap:4px}",
    ".wsl-name{font-size:18px;font-weight:700;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".wsl-name-a,.wsl-team-a{color:inherit;text-decoration:none}.wsl-name-a:hover{color:#a8841a}.wsl-mvp .wsl-name-a:hover{color:#e9c84a}",
    ".wsl-team{display:flex;align-items:center;gap:6px;font-size:13px;color:hsl(var(--muted-foreground));min-width:0}.wsl-team-a{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".wsl-mvp .wsl-team{color:rgba(255,255,255,.75)}",
    ".wsl-stat{display:flex;align-items:baseline;gap:6px;margin-top:auto}.wsl-stat b{font-size:34px;line-height:1;font-weight:800;color:#0a1f44}.wsl-stat span{font-size:13px;color:hsl(var(--muted-foreground))}",
    ".wsl-mvp .wsl-stat b{color:#e9c84a}.wsl-mvp .wsl-stat span{color:rgba(255,255,255,.75)}",
    ".wsl-note{margin:-6px 0 0;font-size:13px;font-style:italic;color:rgba(255,255,255,.85)}",
    ".wsl-muted{color:hsl(var(--muted-foreground));font-size:14px;margin:0}",
    "html.dark .wsl-stat b{color:#e9c84a}html.dark .wsl-card:not(.wsl-mvp){background:hsl(var(--card))}html.dark .wsl-label{color:#e9c84a}"
  ].join("\n");
  var Comp = null;
  window.__wcnlSeasonLeaders = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlSeasonLeaders(props) {
      var ref = React.useRef(null);
      React.useEffect(function () {
        if (!document.querySelector("style[data-wcnl=season]")) { var s = document.createElement("style"); s.setAttribute("data-wcnl", "season"); s.textContent = css; document.head.appendChild(s); }
        var alive = true;
        render(ref.current, null, props.stats);
        load().then(function (d) {
          if (alive && ref.current) render(ref.current, d, props.stats);
          var cs = d && d.cleanSheets;
          document.querySelectorAll(".wsl-cs-slot").forEach(function (slot) {
            slot.innerHTML = "";
            if (cs && W.teamAvatarEl) { slot.appendChild(W.teamAvatarEl(cs.team, cs.logo, 40)); slot.title = cs.team + ": most clean sheets (" + cs.count + ")"; }
          });
        }).catch(function () {});
        return function () { alive = false; };
      }, [props.stats && props.stats.topScorer && props.stats.topScorer.name]);
      return J.jsx("div", { ref: ref, className: "wsl-root" });
    };
    return Comp;
  };
})();
