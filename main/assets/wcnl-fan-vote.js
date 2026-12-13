/*!
 * WCNL Fan MVP voting (added 2026-12-13), main public site.
 *  - /fan-vote page: Player of the Month, Season Fan MVP, Player of the Match polls and the Hall of Fame.
 *    Pick a player, confirm, and the results bars race in (or appear when voting closes, as set in admin).
 *    Confetti, "your pick" ribbon, leader crown, share to WhatsApp or copy, fan streak badge.
 *  - Home page: a "Fan MVP" teaser under Season Statistics with the top nominees and a countdown.
 *  - Match cards: "Vote Player of the Match" button next to "See more" on finished matches.
 * Data: /api/fan_vote.php. One vote per fan per poll (a random id kept in this browser).
 * Needs wcnl-site.js (avatars, player links) and wcnl-team-links.js (team logos).
 */
(function () {
  var W = (window.WCNL = window.WCNL || {});
  var API = ["/api", "/public-portal/api"];
  var apiBase = null;
  function req(path, body) {
    var list = apiBase ? [apiBase] : API, i = 0;
    return (function next() {
      if (i >= list.length) return Promise.reject(new Error("Voting is unavailable right now. Please try again later."));
      var base = list[i++];
      return fetch(base + path, body ? { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body) } : { headers: { Accept: "application/json" } })
        .then(function (r) {
          return r.json().catch(function () { return null; }).then(function (j) {
            if (!j) throw { retry: true };
            apiBase = base;
            if (!r.ok || j.success === false) { var e = new Error(j.message || "Something went wrong"); e.data = j.data; e.status = r.status; throw e; }
            return j.data;
          });
        })
        .catch(function (e) { if (e && e.retry || e instanceof TypeError) return next(); throw e; });
    })();
  }
  function voter() {
    var k = "wcnl:voter", v = "";
    try { v = localStorage.getItem(k) || ""; } catch (e) {}
    if (v.length < 16) {
      var a = new Uint8Array(18); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 256; });
      v = Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
      try { localStorage.setItem(k, v); } catch (e) {}
    }
    return v;
  }
  function voted() { try { return JSON.parse(localStorage.getItem("wcnl:voted") || "[]"); } catch (e) { return []; } }
  function markVoted(key) { var v = voted(); if (v.indexOf(key) < 0) { v.push(key); try { localStorage.setItem("wcnl:voted", JSON.stringify(v.slice(-200))); } catch (e) {} } }

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k.slice(0, 2) === "on" && typeof v === "function") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function go(path) {
    var ext = !!(window.WNCL_CONFIG || {}).MAIN_SITE_BASE;
    if (W.navigate && !ext) W.navigate(path); else location.href = (window.__WCNL_BASENAME || "") + path;
  }
  function link(path, cls, kids) {
    var a = el("a", { href: (window.__WCNL_BASENAME || "") + path, class: cls }, kids);
    a.addEventListener("click", function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(path); });
    return a;
  }
  function avatar(p, size) { return W.avatarEl ? W.avatarEl(p.name, p.id, p.photo, size) : el("span", { class: "wfv-ini", style: "width:" + size + "px;height:" + size + "px", text: (p.name || "?").split(/\s+/).map(function (w) { return w[0]; }).join("").slice(0, 2) }); }
  function teamBadge(name, logo, size) { return W.teamAvatarEl ? W.teamAvatarEl(name, logo, size || 18) : null; }
  function playerLink(p) {
    if (!p.id || !W.playerUrl) return el("span", { text: p.name });
    var a = el("a", { href: W.playerUrl(p.id, p.name), class: "wfv-pname", text: p.name });
    a.addEventListener("click", function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey || (window.WNCL_CONFIG || {}).MAIN_SITE_BASE || !W.navigate) return; e.preventDefault(); W.navigate("/player/" + p.id); });
    return a;
  }
  function left(iso) {
    if (!iso) return null;
    var ms = new Date(iso).getTime() - Date.now(); if (!(ms > 0)) return null;
    var d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3);
    return { d: d, h: h, m: m, s: s, text: d ? d + "d " + h + "h " + m + "m" : h ? h + "h " + m + "m " + s + "s" : m + "m " + s + "s" };
  }
  function fmtDate(iso) { var d = new Date(iso); return isNaN(d) ? "" : d.toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
  function toast(msg, bad) {
    var t = el("div", { class: "wfv-toast" + (bad ? " bad" : ""), role: "status", text: msg }); document.body.appendChild(t);
    setTimeout(function () { t.classList.add("out"); setTimeout(function () { t.remove(); }, 400); }, 2600);
  }
  function confetti(from) {
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var r = from ? from.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    var cx = r.left + r.width / 2, cy = r.top + r.height / 3, cols = ["#c9a227", "#0a1f44", "#e9c84a", "#ffffff", "#16a34a", "#2563eb"];
    var box = el("div", { class: "wfv-confetti", "aria-hidden": "true" }); document.body.appendChild(box);
    for (var i = 0; i < 70; i++) {
      var p = el("i"), ang = Math.random() * Math.PI * 2, dist = 80 + Math.random() * 220;
      p.style.left = cx + "px"; p.style.top = cy + "px"; p.style.background = cols[i % cols.length];
      p.style.setProperty("--x", Math.cos(ang) * dist + "px"); p.style.setProperty("--y", (Math.sin(ang) * dist - 120) + "px");
      p.style.setProperty("--r", (Math.random() * 720 - 360) + "deg"); p.style.animationDelay = Math.random() * 0.15 + "s";
      if (i % 3 === 0) p.style.borderRadius = "50%";
      box.appendChild(p);
    }
    setTimeout(function () { box.remove(); }, 1800);
  }
  function share(round, p) {
    var site = (window.WNCL_CONFIG || {}).MAIN_SITE_BASE || location.origin + (window.__WCNL_BASENAME || "");
    var url = site.replace(/\/$/, "") + "/fan-vote" + (round.type === "match" ? "?match=" + round.fixtureId : "");
    var text = "I voted " + p.name + " (" + (p.team || "") + ") for " + round.title + (round.subtitle ? " – " + round.subtitle : "") + ". Cast your vote:";
    var wrap = el("div", { class: "wfv-share" }, [
      el("span", { class: "wfv-share-l", text: "Share your pick" }),
      el("a", { class: "wfv-sbtn wa", href: "https://wa.me/?text=" + encodeURIComponent(text + " " + url), target: "_blank", rel: "noopener noreferrer", text: "WhatsApp" }),
      el("a", { class: "wfv-sbtn x", href: "https://twitter.com/intent/tweet?text=" + encodeURIComponent(text) + "&url=" + encodeURIComponent(url), target: "_blank", rel: "noopener noreferrer", text: "X / Twitter" }),
      el("button", { type: "button", class: "wfv-sbtn", text: navigator.share ? "More…" : "Copy link", onclick: function () {
        if (navigator.share) navigator.share({ title: round.title, text: text, url: url }).catch(function () {});
        else (navigator.clipboard ? navigator.clipboard.writeText(text + " " + url) : Promise.reject()).then(function () { toast("Link copied."); }, function () { toast("Copy failed. " + url, true); });
      } })]);
    return wrap;
  }

  /* ---------------------------------------------------------------- ballot */
  function statChips(p, round) {
    var c = [];
    if (round.type === "match") {
      if (p.matchGoals) c.push(el("span", { class: "wfv-chip g", text: "⚽ " + p.matchGoals + (p.matchGoals > 1 ? " goals" : " goal") }));
      if (p.matchAssists) c.push(el("span", { class: "wfv-chip a", text: "🅰 " + p.matchAssists + (p.matchAssists > 1 ? " assists" : " assist") }));
      if (!c.length && p.position) c.push(el("span", { class: "wfv-chip", text: p.position }));
    } else if (round.type === "month" && p.periodGoals != null) {
      c.push(el("span", { class: "wfv-chip g", text: p.periodGoals + " G" }), el("span", { class: "wfv-chip a", text: p.periodAssists + " A" }), el("span", { class: "wfv-chip m", text: "this month" }));
    } else {
      c.push(el("span", { class: "wfv-chip g", text: (p.goals || 0) + " goals" }), el("span", { class: "wfv-chip a", text: (p.assists || 0) + " assists" }));
    }
    return el("div", { class: "wfv-chips" }, c);
  }
  function ballot(holder, round, opts) {
    opts = opts || {};
    holder.innerHTML = "";
    var noms = round.nominees || [];
    var pick = null, mine = round.myVote, show = round.showResults;
    var max = 0; noms.forEach(function (n) { if ((n.votes || 0) > max) max = n.votes; });
    var head = el("div", { class: "wfv-bhead" }, [
      el("div", null, [el("div", { class: "wfv-kicker", text: round.title }), el("h2", { class: "wfv-btitle", text: round.subtitle || "" }),
        el("p", { class: "wfv-bsub", text: round.basis === "season" && round.type === "month" ? "Shortlist based on season form (few match reports recorded this month)." :
          round.basis === "chosen" ? "Shortlist chosen by the league." : round.type === "match" ? "Every player from both squads. Goal scorers and assist makers are listed first." :
          round.type === "month" ? "Shortlist: the month's top goal scorers and assist makers." : "Shortlist: the season's top goal scorers and assist makers." })]),
      el("div", { class: "wfv-meta" }, [
        el("div", { class: "wfv-total" }, [el("b", { text: (round.total || 0).toLocaleString() }), el("span", { text: round.total === 1 ? " vote" : " votes" })]),
        round.open ? countdown(round.closesAt) : el("span", { class: "wfv-closed", text: "Voting closed" })])]);
    holder.appendChild(head);
    if (mine != null) {
      var mp = noms.filter(function (n) { return n.id === mine; })[0];
      holder.appendChild(el("div", { class: "wfv-thanks" }, [el("span", { class: "wfv-tick", text: "✓" }),
        el("div", null, [el("b", { text: "You voted" + (mp ? " for " + mp.name : "") + "." }),
          el("span", { text: show ? " Here's how the fans are voting." : " Results are revealed when voting closes" + (round.closesAt ? " on " + fmtDate(round.closesAt) : "") + "." })]),
        mp ? share(round, mp) : null]));
    } else if (!round.open) {
      holder.appendChild(el("div", { class: "wfv-thanks closed" }, [el("b", { text: "This poll has closed." })]));
    }
    var grid = el("div", { class: "wfv-grid" + (round.type === "match" ? " match" : "") });
    var confirm = el("div", { class: "wfv-confirm", hidden: "" });
    function cardFor(n, i) {
      var isMine = mine === n.id, lead = show && round.leader === n.id && (n.votes || 0) > 0;
      var btn = round.open && mine == null ? el("button", { type: "button", class: "wfv-vote", text: "Vote", "aria-pressed": "false" }) : null;
      var res = show ? el("div", { class: "wfv-res" }, [el("div", { class: "wfv-bar" }, [el("span", { style: "width:0%", "data-w": (max ? Math.max(2, 100 * (n.votes || 0) / max) : 0) + "%" })]),
        el("div", { class: "wfv-pct" }, [el("b", { text: (n.pct || 0) + "%" }), el("span", { text: (n.votes || 0) + (n.votes === 1 ? " vote" : " votes") })])]) : null;
      var c = el("article", { class: "wfv-card" + (isMine ? " mine" : "") + (lead ? " lead" : "") + (n.side ? " side-" + n.side : ""), style: "animation-delay:" + Math.min(i, 12) * 45 + "ms" }, [
        isMine ? el("span", { class: "wfv-ribbon", text: "Your pick" }) : null,
        lead ? el("span", { class: "wfv-crown", title: "Leading", text: "👑" }) : null,
        el("div", { class: "wfv-face" }, [avatar(n, 84), n.number != null && n.number !== "" ? el("span", { class: "wfv-num", text: String(n.number) }) : null]),
        el("div", { class: "wfv-name" }, [playerLink(n)]),
        el("div", { class: "wfv-team" }, [teamBadge(n.team, n.teamLogo, 18), el("span", { text: n.team || "" })]),
        statChips(n, round), res, btn]);
      if (btn) {
        var choose = function (e) {
          if (e && e.target && e.target.closest && e.target.closest("a")) return;
          pick = n; grid.querySelectorAll(".wfv-card").forEach(function (x) { x.classList.remove("picked"); var b = x.querySelector(".wfv-vote"); if (b) { b.textContent = "Vote"; b.setAttribute("aria-pressed", "false"); } });
          c.classList.add("picked"); btn.textContent = "Selected"; btn.setAttribute("aria-pressed", "true");
          confirm.hidden = false; confirm.innerHTML = "";
          var ok = el("button", { type: "button", class: "wfv-go", text: "Confirm vote" });
          confirm.appendChild(el("div", { class: "wfv-cin" }, [avatar(n, 40), el("div", null, [el("b", { text: "Vote " + n.name + "?" }), el("span", { text: "You can vote once in this poll." })]),
            el("button", { type: "button", class: "wfv-cancel", text: "Change", onclick: function () { confirm.hidden = true; c.classList.remove("picked"); btn.textContent = "Vote"; pick = null; } }), ok]));
          ok.addEventListener("click", function () {
            ok.disabled = true; ok.textContent = "Voting…";
            req("/fan_vote.php?action=vote", { round: round.key, player_id: n.id, voter: voter() }).then(function (r) {
              markVoted(round.key); confetti(c); toast("Vote counted. Thank you!");
              ballot(holder, r, opts); if (opts.onVoted) opts.onVoted(r);
            }).catch(function (e) {
              if (e.data && e.data.key) { markVoted(round.key); ballot(holder, e.data, opts); }
              toast(e.message, true); ok.disabled = false; ok.textContent = "Confirm vote";
            });
          });
          ok.focus();
        };
        btn.addEventListener("click", choose);
        c.addEventListener("click", function (e) { if (e.target === btn) return; choose(e); });
      }
      return c;
    }
    var list = show ? noms.slice().sort(function (a, b) { return (b.votes || 0) - (a.votes || 0); }) : noms;
    if (round.type === "match" && !show) {
      ["home", "away"].forEach(function (side) {
        var sq = list.filter(function (n) { return n.side === side; }); if (!sq.length) return;
        grid.appendChild(el("h3", { class: "wfv-side" }, [teamBadge(side === "home" ? round.home : round.away, side === "home" ? round.homeLogo : round.awayLogo, 24), el("span", { text: side === "home" ? round.home : round.away })]));
        sq.forEach(function (n, i) { grid.appendChild(cardFor(n, i)); });
      });
    } else list.forEach(function (n, i) { grid.appendChild(cardFor(n, i)); });
    if (!noms.length) grid.appendChild(el("p", { class: "wfv-empty", text: "No nominees yet. They appear once match results and goals are recorded." }));
    holder.appendChild(grid); holder.appendChild(confirm);
    requestAnimationFrame(function () { setTimeout(function () { holder.querySelectorAll(".wfv-bar span").forEach(function (s) { s.style.width = s.getAttribute("data-w"); }); }, 60); });
  }
  function countdown(iso) {
    var n = el("div", { class: "wfv-count" }), t = null;
    function tick() {
      if (!n.isConnected && t) { clearInterval(t); return; }
      var l = left(iso); n.innerHTML = "";
      if (!iso) { n.appendChild(el("span", { class: "wfv-open", text: "● Voting open" })); return; }
      if (!l) { n.appendChild(el("span", { class: "wfv-closed", text: "Voting closed" })); clearInterval(t); return; }
      n.appendChild(el("span", { class: "wfv-cl", text: "Closes in" }));
      [["d", l.d], ["h", l.h], ["m", l.m], ["s", l.s]].forEach(function (u) { if (u[0] === "d" && !l.d) return; n.appendChild(el("span", { class: "wfv-cu" }, [el("b", { text: String(u[1]).padStart(2, "0") }), el("i", { text: u[0] })])); });
    }
    tick(); t = setInterval(tick, 1000);
    return n;
  }

  /* ------------------------------------------------------------ match list */
  function matchCard(m, onOpen) {
    var done = m.myVote != null || voted().indexOf(m.key) >= 0;
    return el("article", { class: "wfv-mcard" }, [
      el("div", { class: "wfv-mteams" }, [
        el("div", { class: "wfv-mt" }, [teamBadge(m.home, m.homeLogo, 40), el("span", { text: m.home })]),
        el("div", { class: "wfv-msc", text: m.homeScore + " – " + m.awayScore }),
        el("div", { class: "wfv-mt" }, [teamBadge(m.away, m.awayLogo, 40), el("span", { text: m.away })])]),
      el("div", { class: "wfv-mmeta", text: [m.competition, m.date ? new Date(String(m.date).replace(" ", "T")).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : ""].filter(Boolean).join(" · ") }),
      (m.nominees || []).some(function (n) { return n.matchGoals || n.matchAssists; }) ? el("div", { class: "wfv-mstars" }, (m.nominees || []).filter(function (n) { return n.matchGoals || n.matchAssists; }).map(function (n) {
        return el("span", { class: "wfv-mstar" }, [avatar(n, 24), el("span", { text: n.name.split(" ").slice(-1)[0] + (n.matchGoals ? " ⚽" + (n.matchGoals > 1 ? "×" + n.matchGoals : "") : "") + (n.matchAssists ? " 🅰" : "") })]); })) : null,
      el("div", { class: "wfv-mfoot" }, [el("span", { class: "wfv-mtot", text: (m.total || 0) + " votes" }), countdown(m.closesAt),
        el("button", { type: "button", class: "wfv-go sm", text: done ? "See results" : "Vote now", onclick: function () { onOpen(m.fixtureId); } })])]);
  }

  /* ----------------------------------------------------------------- page */
  W.renderFanVotePage = function (node) {
    if (!node) return;
    ensureCss();
    try { var br = JSON.parse(localStorage.getItem("wcnl:brand") || "{}"); document.title = "Fan MVP Vote | " + (br.site_name || "Western Conference"); } catch (e) {}
    node.innerHTML = "";
    var qs = new URLSearchParams(location.search), wantMatch = +(qs.get("match") || 0);
    var hero = el("section", { class: "wfv-hero" });
    var tabs = el("div", { class: "wfv-tabs", role: "tablist", "aria-label": "Polls" });
    var body = el("div", { class: "wfv-body" }, [el("div", { class: "wfv-load" }, [el("span", { class: "wfv-spin" }), "Loading the polls…"])]);
    node.appendChild(el("div", { class: "wfv-page" }, [hero, el("div", { class: "wfv-wrap" }, [tabs, body])]));
    var data = null, cur = null;
    function heroFill() {
      hero.innerHTML = "";
      var s = data.settings || {}, n = voted().length, open = (data.rounds || []).concat(data.matches || []).filter(function (r) { return r.open; }).length;
      var month = (data.rounds || []).filter(function (r) { return r.type === "month"; })[0];
      hero.appendChild(el("div", { class: "wfv-hin" }, [
        el("div", { class: "wfv-stars", "aria-hidden": "true" }, [el("i"), el("i"), el("i"), el("i"), el("i")]),
        el("div", { class: "wfv-hkick", text: "Fan vote" }),
        el("h1", { class: "wfv-h1", text: s.title || "Fan MVP" }),
        el("p", { class: "wfv-hp", text: s.intro || "Your vote, your hero." }),
        el("div", { class: "wfv-hstats" }, [
          el("div", { class: "wfv-hs" }, [el("b", { text: String(open) }), el("span", { text: open === 1 ? "poll open" : "polls open" })]),
          month ? el("div", { class: "wfv-hs" }, [el("b", { text: (month.total || 0).toLocaleString() }), el("span", { text: "votes this month" })]) : null,
          el("div", { class: "wfv-hs badge" }, [el("b", { text: n >= 10 ? "🏆" : n >= 5 ? "🔥" : n >= 1 ? "⭐" : "👋" }),
            el("span", { text: n >= 10 ? "Super fan: " + n + " votes" : n >= 5 ? "On fire: " + n + " votes" : n ? "You've voted " + n + (n === 1 ? " time" : " times") : "Cast your first vote" })])])]));
    }
    function tabBtn(id, label, count) {
      var b = el("button", { type: "button", role: "tab", class: "wfv-tab", "aria-selected": String(cur === id), onclick: function () { show(id); } }, [label, count != null ? el("span", { class: "wfv-tn", text: String(count) }) : null]);
      return b;
    }
    function drawTabs() {
      tabs.innerHTML = "";
      (data.rounds || []).forEach(function (r) { tabs.appendChild(tabBtn(r.key, r.type === "month" ? "Player of the Month" : "Season MVP")); });
      if ((data.settings || {}).potm) tabs.appendChild(tabBtn("matches", "Player of the Match", (data.matches || []).length));
      tabs.appendChild(tabBtn("hall", "Hall of Fame"));
    }
    function openMatch(id) {
      cur = "matches"; drawTabs();
      body.innerHTML = ""; body.appendChild(el("div", { class: "wfv-load" }, [el("span", { class: "wfv-spin" }), "Loading the squads…"]));
      req("/fan_vote.php?action=match&id=" + id + "&voter=" + voter()).then(function (d) {
        body.innerHTML = "";
        body.appendChild(el("button", { type: "button", class: "wfv-back", text: "← All matches", onclick: function () { show("matches"); } }));
        var r = d.round;
        body.appendChild(el("div", { class: "wfv-mhero" }, [
          el("div", { class: "wfv-mt" }, [teamBadge(r.home, r.homeLogo, 56), el("span", { text: r.home })]),
          el("div", { class: "wfv-msc big", text: r.homeScore + " – " + r.awayScore }),
          el("div", { class: "wfv-mt" }, [teamBadge(r.away, r.awayLogo, 56), el("span", { text: r.away })])]));
        var h = el("div"); body.appendChild(h); ballot(h, r, { onVoted: function () { heroFill(); } });
      }).catch(function (e) { body.innerHTML = ""; body.appendChild(el("p", { class: "wfv-empty", text: e.message })); });
    }
    function show(id) {
      cur = id; drawTabs(); body.innerHTML = "";
      if (id === "matches") {
        var ms = data.matches || [];
        body.appendChild(el("p", { class: "wfv-intro", text: "Vote for the best player in each match. Polls open at full time and stay open until the next matchday." }));
        if (!ms.length) { body.appendChild(el("p", { class: "wfv-empty", text: "No Player of the Match polls are open right now. They open at full time." })); return; }
        body.appendChild(el("div", { class: "wfv-mgrid" }, ms.map(function (m) { return matchCard(m, openMatch); })));
        return;
      }
      if (id === "hall") {
        var hall = data.hall || [];
        if (!hall.length) { body.appendChild(el("p", { class: "wfv-empty", text: "The Hall of Fame fills up as monthly polls close. This month's winner will be the first!" })); return; }
        body.appendChild(el("div", { class: "wfv-hall" }, hall.map(function (h, i) {
          var p = h.winner;
          return el("article", { class: "wfv-frame", style: "animation-delay:" + i * 60 + "ms" }, [
            el("div", { class: "wfv-fk", text: h.subtitle }), el("div", { class: "wfv-face" }, [avatar(p, 96)]), el("span", { class: "wfv-medal", text: "🏅" }),
            el("div", { class: "wfv-name" }, [playerLink(p)]), el("div", { class: "wfv-team" }, [teamBadge(p.team, p.teamLogo, 18), el("span", { text: p.team })]),
            el("div", { class: "wfv-fv", text: h.pct + "% of " + h.total + " votes" })]);
        })));
        return;
      }
      var r = (data.rounds || []).filter(function (x) { return x.key === id; })[0];
      if (r) { var h = el("div"); body.appendChild(h); ballot(h, r, { onVoted: function (nr) { data.rounds = data.rounds.map(function (x) { return x.key === nr.key ? nr : x; }); heroFill(); } }); }
    }
    req("/fan_vote.php?action=current&voter=" + voter()).then(function (d) {
      data = d; heroFill();
      if (!d.settings || !d.settings.enabled) { tabs.innerHTML = ""; body.innerHTML = ""; body.appendChild(el("p", { class: "wfv-empty", text: "Fan voting is closed right now. Check back soon!" })); return; }
      (d.rounds || []).forEach(function (r) { if (r.myVote != null) markVoted(r.key); });
      if (wantMatch) openMatch(wantMatch); else show((d.rounds[0] || {}).key || "matches");
    }).catch(function (e) { body.innerHTML = ""; body.appendChild(el("p", { class: "wfv-empty", text: e.message })); });
  };

  /* -------------------------------------------------- home teaser + match button */
  function homeTeaser(holder) {
    req("/fan_vote.php?action=current&voter=" + voter()).then(function (d) {
      if (!d.settings || !d.settings.enabled) { holder.remove(); return; }
      var r = (d.rounds || []).filter(function (x) { return x.open; })[0];
      var open = (d.rounds || []).concat(d.matches || []).filter(function (x) { return x.open; }).length;
      if (!r && !open) { holder.remove(); return; }
      holder.innerHTML = "";
      var noms = r ? (r.nominees || []).slice(0, 5) : [];
      holder.appendChild(el("div", { class: "wfv-teaser" }, [
        el("div", { class: "wfv-tl" }, [el("div", { class: "wfv-kicker", text: "Fan vote · " + open + (open === 1 ? " poll open" : " polls open") }),
          el("h2", { class: "wfv-th", text: r ? r.title + (r.subtitle ? " · " + r.subtitle : "") : (d.settings.title || "Fan MVP") }),
          el("p", { class: "wfv-tp", text: r && r.myVote != null ? "Thanks for voting! See how the fans are voting and vote for Player of the Match." : (d.settings.intro || "Pick your hero.") }),
          r && r.open ? countdown(r.closesAt) : null]),
        el("div", { class: "wfv-tfaces" }, noms.map(function (n, i) { return el("div", { class: "wfv-tf", style: "z-index:" + (10 - i), title: n.name + " (" + n.team + ")" }, [avatar(n, 56)]); })),
        link("/fan-vote", "wfv-go", [r && r.myVote != null ? "See results" : "Vote now", el("span", { "aria-hidden": "true", text: " →" })])]));
    }).catch(function () { holder.remove(); });
  }
  W.fanVoteButton = function (f) {
    if (!f || !f.id || (W.matchStatus && W.matchStatus(f) !== "completed")) return null;
    ensureCss();
    return link("/fan-vote?match=" + f.id, "wfv-mbtn", ["⭐ Vote Player of the Match"]);
  };
  function onHome() { var p = location.pathname.replace(window.__WCNL_BASENAME || "", "").replace(/\/+$/, ""); return p === "" || p === "/index.html"; }
  var obs = new MutationObserver(function () {
    if (!onHome()) return;
    var anchor = document.querySelector(".wsl-root");
    if (!anchor || document.querySelector(".wfv-home")) return;
    ensureCss();
    var h = el("div", { class: "wfv-home" }); anchor.parentNode.insertBefore(h, anchor.nextSibling); homeTeaser(h);
  });
  if (document.body) obs.observe(document.body, { childList: true, subtree: true });
  else document.addEventListener("DOMContentLoaded", function () { obs.observe(document.body, { childList: true, subtree: true }); });

  /* ------------------------------------------------------------------ css */
  function ensureCss() {
    if (document.querySelector("style[data-wcnl=fanvote]")) return;
    var s = document.createElement("style"); s.setAttribute("data-wcnl", "fanvote"); s.textContent = css; document.head.appendChild(s);
  }
  var N = "#0a1f44", G = "#c9a227";
  var css = [
    ".wfv-page{padding-top:0}",
    ".wfv-hero{position:relative;overflow:hidden;background:radial-gradient(ellipse at 20% 0%,#1d3a7a 0%,transparent 55%),radial-gradient(ellipse at 90% 100%,rgba(201,162,39,.35) 0%,transparent 50%)," + N + ";color:#fff;border-bottom:4px solid " + G + "}",
    ".wfv-hin{max-width:1100px;margin:0 auto;padding:56px 20px 48px;text-align:center;position:relative}",
    ".wfv-stars i{position:absolute;width:10px;height:10px;background:" + G + ";clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%);opacity:.7;animation:wfvTw 3s ease-in-out infinite}",
    ".wfv-stars i:nth-child(1){left:8%;top:30%}.wfv-stars i:nth-child(2){left:22%;top:72%;animation-delay:.6s;width:14px;height:14px}.wfv-stars i:nth-child(3){right:12%;top:22%;animation-delay:1.2s;width:16px;height:16px}.wfv-stars i:nth-child(4){right:24%;top:76%;animation-delay:1.8s}.wfv-stars i:nth-child(5){left:50%;top:10%;animation-delay:2.4s;width:8px;height:8px}",
    "@keyframes wfvTw{0%,100%{transform:scale(.7) rotate(0);opacity:.35}50%{transform:scale(1.25) rotate(25deg);opacity:1}}",
    ".wfv-hkick,.wfv-kicker{font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:" + G + "}",
    ".wfv-h1{font-family:Oswald,'Bebas Neue',system-ui,sans-serif;font-size:clamp(38px,6vw,64px);line-height:1.05;margin:8px 0 10px;font-weight:700}",
    ".wfv-hp{max-width:620px;margin:0 auto;font-size:17px;color:rgba(255,255,255,.85)}",
    ".wfv-hstats{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:26px}",
    ".wfv-hs{display:flex;align-items:center;gap:10px;padding:10px 16px;border-radius:14px;background:rgba(255,255,255,.08);border:1px solid rgba(201,162,39,.45);backdrop-filter:blur(4px)}",
    ".wfv-hs b{font-size:22px;color:" + G + "}.wfv-hs span{font-size:13px;color:rgba(255,255,255,.85)}.wfv-hs.badge b{font-size:20px}",
    ".wfv-wrap{max-width:1180px;margin:0 auto;padding:26px 16px 60px}",
    ".wfv-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 22px}",
    ".wfv-tab{display:inline-flex;align-items:center;gap:8px;padding:10px 18px;border-radius:999px;border:1px solid #d6dbe4;background:#fff;color:#0f172a;font-weight:700;font-size:14px;cursor:pointer}",
    ".wfv-tab:hover{border-color:" + G + "}.wfv-tab[aria-selected=true]{background:" + N + ";border-color:" + N + ";color:#fff}",
    ".wfv-tn{min-width:22px;padding:1px 7px;border-radius:999px;background:#eef1f6;color:#475569;font-size:12px;text-align:center}.wfv-tab[aria-selected=true] .wfv-tn{background:" + G + ";color:" + N + "}",
    ".wfv-bhead{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:16px;margin-bottom:16px}",
    ".wfv-btitle{font-family:Oswald,system-ui,sans-serif;font-size:30px;margin:2px 0 4px;color:" + N + "}.wfv-bsub,.wfv-intro{margin:0;color:hsl(var(--muted-foreground));font-size:14px}.wfv-intro{margin-bottom:16px}",
    ".wfv-meta{display:flex;flex-direction:column;align-items:flex-end;gap:8px}.wfv-total b{font-size:26px;color:" + N + "}.wfv-total span{color:hsl(var(--muted-foreground))}",
    ".wfv-count{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap}.wfv-cl{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:hsl(var(--muted-foreground))}",
    ".wfv-cu{display:inline-flex;align-items:baseline;gap:2px;padding:4px 8px;border-radius:8px;background:" + N + ";color:#fff;font-variant-numeric:tabular-nums}.wfv-cu b{font-size:15px}.wfv-cu i{font-style:normal;font-size:11px;color:" + G + "}",
    ".wfv-open{color:#16a34a;font-weight:700;font-size:13px}.wfv-closed{color:#b91c1c;font-weight:700;font-size:13px}",
    ".wfv-thanks{display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:14px 16px;margin:0 0 18px;border-radius:14px;background:linear-gradient(90deg,rgba(201,162,39,.16),rgba(201,162,39,.04));border:1px solid rgba(201,162,39,.5)}",
    ".wfv-thanks.closed{background:#f1f5f9;border-color:#cbd5e1}.wfv-tick{width:30px;height:30px;border-radius:50%;background:#16a34a;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800}",
    ".wfv-thanks>div{flex:1;min-width:220px}.wfv-share{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.wfv-share-l{font-size:12px;font-weight:700;color:hsl(var(--muted-foreground));margin-right:2px}",
    ".wfv-sbtn{padding:6px 12px;border-radius:999px;border:1px solid #d6dbe4;background:#fff;color:#0f172a;font-size:13px;font-weight:600;cursor:pointer}.wfv-sbtn.wa{background:#16a34a;border-color:#16a34a;color:#fff}.wfv-sbtn.x{background:#0f172a;border-color:#0f172a;color:#fff}",
    ".wfv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:16px}.wfv-side{grid-column:1/-1;display:flex;align-items:center;gap:10px;margin:10px 0 0;font-size:18px;font-weight:800;color:" + N + "}",
    ".wfv-card{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:22px 14px 16px;border-radius:18px;background:hsl(var(--card,0 0% 100%));border:1px solid hsl(var(--border,214 32% 91%));box-shadow:0 1px 3px rgba(10,31,68,.06);cursor:pointer;transition:transform .18s,box-shadow .18s,border-color .18s;animation:wfvIn .45s both}",
    "@keyframes wfvIn{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}",
    ".wfv-card:hover{transform:translateY(-3px);box-shadow:0 12px 28px rgba(10,31,68,.14);border-color:" + G + "}",
    ".wfv-card.picked{border:2px solid " + G + ";box-shadow:0 0 0 4px rgba(201,162,39,.25),0 12px 28px rgba(10,31,68,.16);transform:translateY(-3px)}",
    ".wfv-card.mine{border:2px solid " + G + ";background:linear-gradient(180deg,rgba(201,162,39,.12),hsl(var(--card,0 0% 100%)) 55%)}",
    ".wfv-card.lead{box-shadow:0 0 0 2px " + N + ",0 10px 26px rgba(10,31,68,.18)}",
    ".wfv-ribbon{position:absolute;top:12px;left:-6px;background:" + G + ";color:" + N + ";font-size:11px;font-weight:800;padding:3px 10px;border-radius:0 6px 6px 0;text-transform:uppercase;letter-spacing:.05em}",
    ".wfv-crown{position:absolute;top:6px;right:10px;font-size:22px;animation:wfvBob 1.6s ease-in-out infinite}@keyframes wfvBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}",
    ".wfv-face{position:relative;display:inline-flex;padding:4px;border-radius:50%;background:conic-gradient(" + G + ",#f5e08a," + G + ",#8a6d10," + G + ")}.wfv-face>*{border:3px solid #fff;border-radius:50%}",
    ".wfv-num{position:absolute;right:-4px;bottom:0;min-width:26px;height:26px;padding:0 5px;border-radius:999px;background:" + N + ";color:" + G + ";font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;border:2px solid #fff!important}",
    ".wfv-ini{display:flex;align-items:center;justify-content:center;background:" + N + ";color:" + G + ";font-weight:800}",
    ".wfv-name{font-weight:800;font-size:16px;line-height:1.2}.wfv-pname{color:inherit}.wfv-pname:hover{color:" + G + "}",
    ".wfv-team{display:flex;align-items:center;justify-content:center;gap:6px;font-size:13px;color:hsl(var(--muted-foreground))}",
    ".wfv-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:5px}.wfv-chip{padding:2px 8px;border-radius:999px;background:#eef1f6;color:#334155;font-size:12px;font-weight:700}.wfv-chip.g{background:#dcfce7;color:#166534}.wfv-chip.a{background:#dbeafe;color:#1e40af}.wfv-chip.m{background:#fef3c7;color:#92400e}",
    ".wfv-vote{margin-top:auto;width:100%;padding:9px 14px;border-radius:12px;border:2px solid " + N + ";background:#fff;color:" + N + ";font-weight:800;cursor:pointer;transition:background .15s,color .15s}.wfv-vote:hover,.wfv-vote[aria-pressed=true]{background:" + N + ";color:#fff}",
    ".wfv-res{width:100%;margin-top:auto}.wfv-bar{height:10px;border-radius:999px;background:#eef1f6;overflow:hidden}.wfv-bar span{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg," + N + ",#2b4f9e);transition:width 1.1s cubic-bezier(.2,.8,.2,1)}.wfv-card.mine .wfv-bar span{background:linear-gradient(90deg,#8a6d10," + G + ")}",
    ".wfv-pct{display:flex;justify-content:space-between;align-items:baseline;margin-top:6px;font-size:12px;color:hsl(var(--muted-foreground))}.wfv-pct b{font-size:18px;color:" + N + "}",
    ".wfv-confirm{position:sticky;bottom:14px;z-index:30;margin-top:18px}.wfv-cin{display:flex;flex-wrap:wrap;align-items:center;gap:12px;max-width:640px;margin:0 auto;padding:12px 14px;border-radius:16px;background:" + N + ";color:#fff;box-shadow:0 14px 34px rgba(10,31,68,.35);border:2px solid " + G + ";animation:wfvIn .3s both}",
    ".wfv-cin>div{flex:1;min-width:160px;display:flex;flex-direction:column}.wfv-cin span{font-size:12px;color:rgba(255,255,255,.75)}",
    ".wfv-cancel{padding:8px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.4);background:transparent;color:#fff;font-weight:700;cursor:pointer}",
    ".wfv-go{display:inline-flex;align-items:center;gap:6px;padding:10px 20px;border-radius:12px;border:0;background:" + G + ";color:" + N + "!important;font-weight:800;cursor:pointer;box-shadow:0 4px 14px rgba(201,162,39,.35);transition:transform .15s}.wfv-go:hover{transform:translateY(-1px)}.wfv-go:disabled{opacity:.6}.wfv-go.sm{padding:8px 14px;font-size:13px}",
    ".wfv-mgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px}",
    ".wfv-mcard{display:flex;flex-direction:column;gap:12px;padding:18px;border-radius:18px;background:hsl(var(--card,0 0% 100%));border:1px solid hsl(var(--border,214 32% 91%));border-top:4px solid " + G + "}",
    ".wfv-mteams,.wfv-mhero{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px}.wfv-mt{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;font-weight:700;font-size:14px}",
    ".wfv-msc{font-size:26px;font-weight:900;color:" + N + ";white-space:nowrap}.wfv-msc.big{font-size:44px}.wfv-mhero{max-width:640px;margin:6px auto 22px;padding:18px;border-radius:18px;background:" + N + ";color:#fff}.wfv-mhero .wfv-msc{color:" + G + "}",
    ".wfv-mmeta{text-align:center;font-size:13px;color:hsl(var(--muted-foreground))}.wfv-mstars{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}.wfv-mstar{display:inline-flex;align-items:center;gap:6px;padding:3px 10px 3px 3px;border-radius:999px;background:#f1f5f9;font-size:12px;font-weight:700}",
    ".wfv-mfoot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-top:auto}.wfv-mtot{font-size:13px;font-weight:700;color:hsl(var(--muted-foreground))}.wfv-mfoot .wfv-cu{padding:2px 6px}.wfv-mfoot .wfv-cl{display:none}",
    ".wfv-back{margin-bottom:12px;padding:8px 14px;border-radius:10px;border:1px solid #d6dbe4;background:#fff;color:#0f172a;font-weight:700;cursor:pointer}",
    ".wfv-hall{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:18px}",
    ".wfv-frame{position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;padding:22px 16px;border-radius:18px;text-align:center;background:linear-gradient(160deg," + N + ",#16306b);color:#fff;border:3px solid " + G + ";animation:wfvIn .45s both}",
    ".wfv-frame .wfv-team{color:rgba(255,255,255,.8)}.wfv-fk{font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:" + G + "}.wfv-medal{font-size:28px;margin-top:-22px}.wfv-fv{font-size:13px;color:" + G + ";font-weight:700}.wfv-frame .wfv-pname{color:#fff}",
    ".wfv-empty{padding:40px 16px;text-align:center;color:hsl(var(--muted-foreground));border:1px dashed hsl(var(--border));border-radius:16px}",
    ".wfv-load{display:flex;align-items:center;justify-content:center;gap:10px;padding:40px;color:hsl(var(--muted-foreground))}.wfv-spin{width:18px;height:18px;border-radius:50%;border:3px solid #e2e8f0;border-top-color:" + G + ";animation:wfvSp .8s linear infinite}@keyframes wfvSp{to{transform:rotate(360deg)}}",
    "@media(max-width:640px){.wfv-toast{bottom:96px!important}}.wfv-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9999;padding:12px 18px;border-radius:12px;background:" + N + ";color:#fff;font-weight:700;border-left:4px solid " + G + ";box-shadow:0 12px 30px rgba(0,0,0,.25);transition:opacity .4s}.wfv-toast.bad{border-left-color:#dc2626}.wfv-toast.out{opacity:0}",
    ".wfv-confetti{position:fixed;inset:0;pointer-events:none;z-index:9998}.wfv-confetti i{position:fixed;width:9px;height:14px;border-radius:2px;animation:wfvCf 1.4s cubic-bezier(.2,.7,.3,1) forwards}",
    "@keyframes wfvCf{0%{transform:translate(0,0) rotate(0);opacity:1}70%{opacity:1}100%{transform:translate(var(--x),calc(var(--y) + 260px)) rotate(var(--r));opacity:0}}",
    /* home teaser */
    ".wfv-home{margin:28px 0 0}.wfv-teaser{display:flex;flex-wrap:wrap;align-items:center;gap:22px;padding:22px 24px;border-radius:20px;background:radial-gradient(ellipse at 100% 0%,rgba(201,162,39,.35),transparent 55%)," + N + ";color:#fff;border:2px solid " + G + ";box-shadow:0 14px 34px rgba(10,31,68,.22)}",
    ".wfv-tl{flex:1;min-width:240px;display:flex;flex-direction:column;gap:6px}.wfv-th{font-family:Oswald,system-ui,sans-serif;font-size:26px;margin:0;line-height:1.15}.wfv-tp{margin:0;color:rgba(255,255,255,.8);font-size:14px}",
    ".wfv-teaser .wfv-cl{color:rgba(255,255,255,.7)}.wfv-teaser .wfv-cu{background:rgba(255,255,255,.12)}",
    ".wfv-tfaces{display:flex}.wfv-tf{margin-left:-14px;border-radius:50%;border:3px solid " + G + ";background:" + N + ";transition:transform .2s}.wfv-tf:first-child{margin-left:0}.wfv-tf:hover{transform:translateY(-6px)}",
    ".wfv-mbtn{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;background:rgba(201,162,39,.14);border:1px solid rgba(201,162,39,.55);color:#7a5c00!important;font-weight:700;font-size:13px}.wfv-mbtn:hover{background:" + G + ";color:" + N + "!important}",
    "@media(max-width:640px){.wfv-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.wfv-card{padding:16px 8px 12px}.wfv-name{font-size:14px}.wfv-meta{align-items:flex-start}.wfv-msc.big{font-size:32px}.wfv-hin{padding:40px 16px 34px}.wfv-tfaces{order:3}.wfv-teaser .wfv-go{width:100%;justify-content:center}}",
    /* dark mode */
    "html.dark .wfv-tab,html.dark .wfv-back,html.dark .wfv-sbtn:not(.wa):not(.x){background:#111827;border-color:#334155;color:#e5e7eb}html.dark .wfv-tab[aria-selected=true]{background:" + G + ";border-color:" + G + ";color:" + N + "}",
    "html.dark .wfv-btitle,html.dark .wfv-total b,html.dark .wfv-pct b,html.dark .wfv-side,html.dark .wfv-msc{color:#e9c84a}html.dark .wfv-mhero .wfv-msc{color:" + G + "}",
    "html.dark .wfv-vote{background:transparent;border-color:" + G + ";color:" + G + "}html.dark .wfv-vote:hover,html.dark .wfv-vote[aria-pressed=true]{background:" + G + ";color:" + N + "}",
    "html.dark .wfv-chip{background:#1f2937;color:#cbd5e1}html.dark .wfv-chip.g{background:#14532d;color:#bbf7d0}html.dark .wfv-chip.a{background:#1e3a8a;color:#bfdbfe}html.dark .wfv-chip.m{background:#78350f;color:#fde68a}",
    "html.dark .wfv-bar{background:#1f2937}html.dark .wfv-bar span{background:linear-gradient(90deg,#3b5fae,#7aa2f7)}html.dark .wfv-face>*{border-color:#0f172a}html.dark .wfv-mstar{background:#1f2937}html.dark .wfv-thanks.closed{background:#1f2937;border-color:#334155}",
    "html.dark .wfv-mbtn{color:#e9c84a!important}html.dark .wfv-cu{background:#1e293b}"
  ].join("\n");
})();
