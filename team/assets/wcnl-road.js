/*!
 * WCNL Road to the Final (added 2026-12-13)
 * For round-robin competitions (one table, or several groups) it builds an interactive road to the final:
 *   - group tables with logos, qualification places and the chance to qualify,
 *   - a knockout bracket seeded from the tables (projected from the current table until the groups finish,
 *     then confirmed), filled in with knockout results as they are played,
 *   - hover or tap a team to light up its route, a match centre for every tie, and a title race.
 * Data: /api/road_to_final.php (teams + fixtures per competition) and site_extras key "road" (admin settings).
 * Mounted on the main site's /road-to-final page, as a teaser on /standings, and on every team portal home page.
 */
(function () {
  if (window.__wcnlRoad) return; window.__wcnlRoad = true;
  var W = (window.WCNL = window.WCNL || {});
  var cfgP = window.WNCL_CONFIG || {};
  var NAVY = "#0a1f44", GOLD = "#c9a227";
  var reduce = false; try { reduce = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  // ---------- helpers ----------
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k === "style" && typeof v === "object") { for (var s in v) n.style[s] = v[s]; }
      else if (k.slice(0, 2) === "on" && typeof v === "function") n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function svgEl(tag, attrs) { var n = document.createElementNS("http://www.w3.org/2000/svg", tag); for (var k in attrs) n.setAttribute(k, attrs[k]); return n; }
  function slugify(v) { return W.slugify ? W.slugify(v) : String(v || "").toLowerCase().trim().replace(/\s+/g, "-").replace(/[^\w\-]+/g, "").replace(/\-\-+/g, "-").replace(/^-+|-+$/g, ""); }
  function portalUrl(name) { return W.teamPortalUrl ? W.teamPortalUrl(name) : "https://team.westcnl.com/" + slugify(name); }
  function initials(n) { return String(n || "?").split(/\s+/).filter(Boolean).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase(); }
  function ord(n) { var s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  function pct(x) { return x >= 0.995 && x < 1 ? ">99%" : x > 0 && x < 0.005 ? "<1%" : Math.round(x * 100) + "%"; }
  function letter(i) { return String.fromCharCode(65 + i); }
  function fmtDate(d, t) {
    if (!d) return "Date to be confirmed";
    var x = new Date(d + "T12:00:00"); if (isNaN(x)) return d;
    return x.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }) + (t ? " · " + t : "");
  }
  function api(path) {
    var bases = cfgP.ROAD_API_BASES || ["/api", "/public-portal/api"], i = 0;
    function next() {
      if (i >= bases.length) return Promise.reject(new Error("API unavailable"));
      return fetch(bases[i++] + path, { headers: { Accept: "application/json" } }).then(function (r) {
        if (!r.ok) return next(); return r.json();
      }).then(function (j) { return j && j.success ? j.data : next(); }, function () { return next(); });
    }
    return next();
  }
  var dataP = null;
  function load() { return dataP || (dataP = api("/road_to_final.php").catch(function (e) { dataP = null; throw e; })); }
  function isDone(f) { return f.hs != null && f.as != null && /complet|finish|played|^ft$|full/i.test(f.status || "completed"); }

  // ---------- goal model ----------
  function poisson(l, k) { var p = Math.exp(-l); for (var i = 1; i <= k; i++) p *= l / i; return p; }
  function rating(r) { return r ? (r.points + 1.35 * 2) / (r.played + 2) + 0.12 * (r.gf - r.ga) / (r.played + 2) : 1.35; }
  function lambdas(sa, sb, homeAdv) {
    var d = sa - sb, h = homeAdv ? 1.1 : 1;
    return [Math.max(0.15, 1.3 * Math.exp(0.55 * d) * h), Math.max(0.15, 1.3 * Math.exp(-0.55 * d) / h)];
  }
  function probs(sa, sb, homeAdv) {
    var L = lambdas(sa, sb, homeAdv), w = 0, d = 0, l = 0;
    for (var i = 0; i <= 10; i++) for (var j = 0; j <= 10; j++) { var p = poisson(L[0], i) * poisson(L[1], j); if (i > j) w += p; else if (i === j) d += p; else l += p; }
    var t = w + d + l; return { w: w / t, d: d / t, l: l / t };
  }
  function advanceProb(sa, sb) { var p = probs(sa, sb, false); return p.w + p.d * (sa + 0.01) / (sa + sb + 0.02); }
  var seed = 1;
  function rnd() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  function pgoals(l) { var L = Math.exp(-l), k = 0, p = 1; do { k++; p *= rnd(); } while (p > L); return k - 1; }

  // ---------- structure ----------
  function blank(t) { return { id: t.id, team: t, played: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, points: 0, form: [] }; }
  function applyRes(rows, h, a, hs, as) {
    var R = [[rows[h], hs, as], [rows[a], as, hs]];
    R.forEach(function (x) { var r = x[0]; if (!r) return; r.played++; r.gf += x[1]; r.ga += x[2];
      if (x[1] > x[2]) { r.wins++; r.points += 3; r.form.push("W"); } else if (x[1] === x[2]) { r.draws++; r.points++; r.form.push("D"); } else { r.losses++; r.form.push("L"); } });
  }
  function rankRows(list) {
    return list.sort(function (a, b) {
      if ((a.played > 0) !== (b.played > 0)) return a.played > 0 ? -1 : 1;
      if (!a.played) return a.team.name.localeCompare(b.team.name);
      return b.points - a.points || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || b.wins - a.wins || a.team.name.localeCompare(b.team.name);
    });
  }
  /** Groups are the round-robin cliques of the fixture graph: a group match's two teams share most opponents, a knockout tie's don't. */
  function findGroups(comp) {
    var nb = {}, ids = comp.teams.map(function (t) { return t.id; });
    ids.forEach(function (id) { nb[id] = {}; });
    comp.fixtures.forEach(function (f) { if (nb[f.h] && nb[f.a] && f.h !== f.a) { nb[f.h][f.a] = 1; nb[f.a][f.h] = 1; } });
    var deg = function (id) { return Object.keys(nb[id]).length; };
    var keep = {}, parent = {};
    ids.forEach(function (id) { parent[id] = id; });
    function find(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
    comp.fixtures.forEach(function (f) {
      if (!nb[f.h] || !nb[f.a]) return;
      var common = 0; for (var k in nb[f.h]) if (nb[f.a][k] && +k !== f.a && +k !== f.h) common++;
      var need = Math.max(1, Math.ceil(0.5 * (Math.min(deg(f.h), deg(f.a)) - 1)));
      if (common >= need) { keep[f.id] = 1; parent[find(f.h)] = find(f.a); }
    });
    var comps = {};
    ids.forEach(function (id) { var r = find(id); (comps[r] = comps[r] || []).push(id); });
    var first = {};
    comp.fixtures.forEach(function (f) { if (keep[f.id]) { var r = find(f.h); if (first[r] == null) first[r] = f.id; } });
    var groups = Object.keys(comps).filter(function (r) { return comps[r].length >= 3 && first[r] != null; })
      .sort(function (a, b) { return first[a] - first[b]; }).map(function (r) { return comps[r]; });
    var gOf = {}; groups.forEach(function (g, i) { g.forEach(function (id) { gOf[id] = i; }); });
    // knockout ties can also be between two teams from the same group (a final, a single-table play-off):
    // a pair's extra meetings beyond the group's usual number (once, or home and away) and games after the first
    // cross-group tie are knockout games.
    var sorted = comp.fixtures.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id; });
    var pk = function (f) { return Math.min(f.h, f.a) + "-" + Math.max(f.h, f.a); }, cnt = {}, koStart = null;
    sorted.forEach(function (f) {
      if (keep[f.id] && gOf[f.h] != null && gOf[f.h] === gOf[f.a]) cnt[pk(f)] = (cnt[pk(f)] || 0) + 1;
      else if (gOf[f.h] != null && gOf[f.a] != null && gOf[f.h] !== gOf[f.a] && f.date && (koStart == null || f.date < koStart)) koStart = f.date;
    });
    var kOf = groups.map(function (g) {
      var hist = {};
      for (var i = 0; i < g.length; i++) for (var j = i + 1; j < g.length; j++) { var c = cnt[Math.min(g[i], g[j]) + "-" + Math.max(g[i], g[j])] || 0; if (c) hist[c] = (hist[c] || 0) + 1; }
      var best = 1, bn = -1; Object.keys(hist).forEach(function (c) { if (hist[c] > bn || (hist[c] === bn && +c < best)) { best = +c; bn = hist[c]; } });
      return best;
    });
    var seen = {}, isGroup = {};
    sorted.forEach(function (f) {
      if (!(keep[f.id] && gOf[f.h] != null && gOf[f.h] === gOf[f.a])) return;
      var k = pk(f); seen[k] = (seen[k] || 0) + 1;
      if (seen[k] <= kOf[gOf[f.h]] && !(koStart && f.date > koStart)) isGroup[f.id] = 1;
    });
    var groupFx = comp.fixtures.filter(function (f) { return isGroup[f.id]; });
    var koFx = comp.fixtures.filter(function (f) { return !isGroup[f.id]; });
    return { groups: groups, gOf: gOf, groupFx: groupFx, koFx: koFx };
  }

  function bracketOrder(n) { var o = [1]; while (o.length < n) { var m = o.length * 2 + 1, nx = []; o.forEach(function (s) { nx.push(s, m - s); }); o = nx; } return o; }
  var ROUND = ["Final", "Semi-finals", "Quarter-finals", "Round of 16", "Round of 32", "Round of 64"];
  function roundName(r, R) { return ROUND[R - 1 - r] || "Round " + (r + 1); }

  /** tables: array of ranked rows per group → bracket slots (first-round order) */
  function seedSlots(tables, opt) {
    var G = tables.length, slots = [];
    if (G === 1) {
      var top = Math.min(opt.top, tables[0].length); var B = 1; while (B * 2 <= top) B *= 2; if (B < 2) return [];
      bracketOrder(B).forEach(function (s) { var r = tables[0][s - 1]; slots.push({ row: r, g: 0, place: s, label: ord(s) + " place" }); });
      return slots;
    }
    var per = Math.max(1, Math.min(opt.per, Math.min.apply(null, tables.map(function (t) { return t.length; }))));
    var Q = G * per, B = 1; while (B < Q) B *= 2;
    var pow2 = (G & (G - 1)) === 0;
    var tag = function (g, p) { return { row: tables[g][p - 1], g: g, place: p, label: "Group " + letter(g) + " " + (p === 1 ? "winner" : p === 2 ? "runner-up" : ord(p)) }; };
    if (per === 2 && pow2 && B === Q) {
      var top2 = [], bot = [];
      for (var k = 0; k < G; k += 2) { top2.push(tag(k, 1), tag(k + 1, 2)); bot.push(tag(k + 1, 1), tag(k, 2)); }
      return top2.concat(bot);
    }
    if (per === 1 && pow2 && B === Q) { for (var k1 = 0; k1 < G; k1++) slots.push(tag(k1, 1)); return bracketOrder(B).map(function (s) { return slots[s - 1]; }); }
    // general case: seeds by place, then by points per game; spare spots go to the best of the next place ("best third-placed")
    var cand = [];
    for (var p = 1; p <= per + 1; p++) {
      var tier = [];
      for (var g = 0; g < G; g++) if (tables[g][p - 1]) tier.push(tag(g, p));
      tier.sort(function (a, b) { var A = a.row, Bb = b.row;
        return (Bb.points / Math.max(1, Bb.played)) - (A.points / Math.max(1, A.played)) || (Bb.gf - Bb.ga) - (A.gf - A.ga) || Bb.gf - A.gf; });
      if (p === per + 1) tier.forEach(function (t) { t.label = "Best " + ord(p) + "-placed (Group " + letter(t.g) + ")"; });
      cand = cand.concat(p <= per ? tier : tier.slice(0, B - Q));
    }
    cand = cand.slice(0, B);
    var out = bracketOrder(B).map(function (s) { return cand[s - 1]; });
    for (var i = 0; i < out.length; i += 2) {           // avoid two teams from the same group meeting first
      if (out[i] && out[i + 1] && out[i].g === out[i + 1].g) {
        for (var j = i + 2; j < out.length; j += 2) {
          if (out[j + 1] && out[j + 1].g !== out[i].g && out[j].g !== out[i + 1].g) { var t = out[i + 1]; out[i + 1] = out[j + 1]; out[j + 1] = t; break; }
        }
      }
    }
    return out;
  }

  function analyse(comp, conf) {
    var cc = (conf.competitions || {})[comp.id] || {}, mode = cc.mode || "auto";
    if (mode === "off") return null;
    var st = findGroups(comp);
    if (!st.groups.length) return null;
    var type = String(comp.type || "").toLowerCase();
    if (mode === "auto" && !(st.groups.length >= 2 || !/league/.test(type))) return null;
    var tById = {}; comp.teams.forEach(function (t) { tById[t.id] = t; });
    var opt = { per: cc.per_group || (st.groups.length >= 8 ? 1 : 2), top: cc.top || 4 };

    function tablesFrom(results) {
      return st.groups.map(function (g) {
        var rows = {}; g.forEach(function (id) { rows[id] = blank(tById[id]); });
        results.forEach(function (f) { if (rows[f.h] && rows[f.a]) applyRes(rows, f.h, f.a, f.hs, f.as); });
        return rankRows(g.map(function (id) { return rows[id]; }));
      });
    }
    var doneG = st.groupFx.filter(isDone), leftG = st.groupFx.filter(function (f) { return !isDone(f); });
    var tables = tablesFrom(doneG);
    var groupComplete = st.groups.map(function (g, i) { return !leftG.some(function (f) { return st.gOf[f.h] === i; }); });
    var allComplete = groupComplete.every(Boolean);

    // strength from every result in the competition
    var all = {}; comp.teams.forEach(function (t) { all[t.id] = blank(t); });
    comp.fixtures.filter(isDone).forEach(function (f) { applyRes(all, f.h, f.a, f.hs, f.as); });
    var S = {}; comp.teams.forEach(function (t) { S[t.id] = rating(all[t.id]); });

    function koTie(a, b) {
      var list = st.koFx.filter(function (f) { return (f.h === a && f.a === b) || (f.h === b && f.a === a); });
      if (!list.length) return null;
      var played = list.filter(isDone), ga = 0, gb = 0;
      played.forEach(function (f) { if (f.h === a) { ga += f.hs; gb += f.as; } else { ga += f.as; gb += f.hs; } });
      var pending = list.filter(function (f) { return !isDone(f); });
      var main = pending[0] || list[list.length - 1];
      return { fixture: main, legs: list, ga: ga, gb: gb, done: !pending.length && played.length > 0, winner: !pending.length && played.length && ga !== gb ? (ga > gb ? a : b) : null };
    }

    function build(tbls, complete, sim) {
      var slots = seedSlots(tbls, opt), B = slots.length;
      if (B < 2) return null;
      var R = Math.round(Math.log(B) / Math.LN2), rounds = [];
      var cur = slots.map(function (s) { return { id: s.row.id, proj: !complete[s.g], label: s.label, from: s }; });
      for (var r = 0; r < R; r++) {
        var ms = [], nxt = [];
        for (var i = 0; i < cur.length; i += 2) {
          var A = cur[i], Bt = cur[i + 1], m = { r: r, i: i / 2, a: A, b: Bt, tie: null, winner: null, proj: A.proj || Bt.proj };
          if (!sim) m.tie = koTie(A.id, Bt.id);
          var real = sim ? sim.tie(A.id, Bt.id) : m.tie;
          if (real && real.winner && !m.proj) { m.winner = real.winner; m.decided = true; }
          else if (sim) { m.winner = sim.play(A.id, Bt.id); }
          else { var pa = advanceProb(S[A.id], S[Bt.id]); m.pa = pa; m.winner = pa >= 0.5 ? A.id : Bt.id; m.projWin = true; }
          if (!sim && m.tie && m.tie.done && !m.tie.winner && !m.proj) m.level = true;
          ms.push(m);
          nxt.push({ id: m.winner, proj: m.proj || !m.decided, label: (r === R - 1 ? "Champion" : "Winner " + roundName(r, R).replace(/s$/, "") + " " + (i / 2 + 1)) });
        }
        rounds.push(ms); cur = nxt;
      }
      return { rounds: rounds, R: R, champion: cur[0], slots: slots };
    }

    var bracket = build(tables, groupComplete, null);
    if (!bracket) return null;

    // Monte Carlo odds
    var odds = {}; comp.teams.forEach(function (t) { odds[t.id] = { q: 0, f: 0, w: 0, rounds: [] }; });
    var N = cfgP.ROAD_SIMS || 1500; seed = comp.id * 7919 + comp.fixtures.length;
    var simApi = {
      tie: function (a, b) { var t = koTie(a, b); return t && t.winner ? t : null; },
      play: function (a, b) {
        var L = lambdas(S[a], S[b], false), x = pgoals(L[0]), y = pgoals(L[1]);
        return x > y ? a : y > x ? b : (rnd() < S[a] / (S[a] + S[b]) ? a : b);
      }
    };
    for (var n = 0; n < N; n++) {
      var res = doneG.slice();
      leftG.forEach(function (f) { var L = lambdas(S[f.h], S[f.a], true); res.push({ h: f.h, a: f.a, hs: pgoals(L[0]), as: pgoals(L[1]) }); });
      var b = build(tablesFrom(res), st.groups.map(function () { return true; }), simApi);
      if (!b) continue;
      b.rounds[0].forEach(function (m) { odds[m.a.id].q++; odds[m.b.id].q++; });
      var fin = b.rounds[b.R - 1][0]; odds[fin.a.id].f++; odds[fin.b.id].f++; odds[fin.winner].w++;
    }
    for (var id in odds) { odds[id].q /= N; odds[id].f /= N; odds[id].w /= N; }

    var played = comp.fixtures.filter(isDone).length;
    var stage = !allComplete ? "groups" : bracket.champion && !bracket.champion.proj ? "done" : "knockout";
    var title = cc.title || (conf.title || "Road to the Final");
    return { comp: comp, title: title, st: st, tables: tables, groupComplete: groupComplete, allComplete: allComplete, bracket: bracket, odds: odds,
      S: S, tById: tById, stage: stage, played: played, total: comp.fixtures.length, leftG: leftG, single: st.groups.length === 1, opt: opt };
  }

  // ---------- rendering ----------
  var TROPHY = '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="wrdg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4e3a1"/><stop offset=".5" stop-color="#c9a227"/><stop offset="1" stop-color="#8a6d12"/></linearGradient></defs><path fill="url(#wrdg)" d="M18 6h28v6h10v6c0 8-6 14-13 15-2 5-5 8-9 9v7h8v5H22v-5h8v-7c-4-1-7-4-9-9C14 32 8 26 8 18v-6h10zM14 18c0 4 2 8 5 9-1-3-1-6-1-9zm36 0h-4c0 3 0 6-1 9 3-1 5-5 5-9z"/><rect x="18" y="56" width="28" height="4" rx="2" fill="url(#wrdg)"/></svg>';

  function logo(t, size) {
    size = size || 28;
    var box = el("span", { class: "wrd-logo", style: { width: size + "px", height: size + "px", fontSize: Math.round(size * 0.38) + "px" } });
    if (t && t.logo) {
      var img = el("img", { src: t.logo, alt: "", loading: "lazy" });
      img.onerror = function () { box.textContent = initials(t.name); };
      box.appendChild(img);
    } else box.textContent = t ? initials(t.name) : "?";
    return box;
  }
  function teamLink(t, cls) {
    var a = el("a", { href: portalUrl(t.name), class: "wrd-name " + (cls || ""), title: "Open the " + t.name + " team portal", text: t.name });
    try { if (new URL(a.href, location.href).host !== location.host) { a.target = "_blank"; a.rel = "noopener noreferrer"; } } catch (e) {}
    a.addEventListener("click", function (e) { e.stopPropagation(); });
    return a;
  }

  function predBar(pw, pd, pl, A, B) {
    return el("div", { class: "wrd-pbar", role: "img", "aria-label": A + " " + pct(pw) + ", draw " + pct(pd) + ", " + B + " " + pct(pl) }, [
      el("span", { class: "w", style: { width: (pw * 100) + "%" }, text: pw > 0.12 ? pct(pw) : "" }),
      el("span", { class: "d", style: { width: (pd * 100) + "%" }, text: pd > 0.12 ? pct(pd) : "" }),
      el("span", { class: "l", style: { width: (pl * 100) + "%" }, text: pl > 0.12 ? pct(pl) : "" })]);
  }

  function openMatch(an, m) {
    var A = an.tById[m.a.id], B = an.tById[m.b.id], R = an.bracket.R;
    var close = function () { stop && stop(); ov.remove(); document.removeEventListener("keydown", esc); };
    var esc = function (e) { if (e.key === "Escape") close(); };
    var stop = null;
    var body = el("div", { class: "wrd-mc-body" });
    var ov = el("div", { class: "wrd-ov", onclick: function (e) { if (e.target === ov) close(); } }, [
      el("div", { class: "wrd-mc", role: "dialog", "aria-modal": "true", "aria-label": "Match centre" }, [
        el("button", { class: "wrd-x", type: "button", "aria-label": "Close", text: "×", onclick: close }),
        el("div", { class: "wrd-mc-round", text: an.comp.name + " · " + roundName(m.r, R) }),
        el("div", { class: "wrd-mc-teams" }, [
          el("div", { class: "wrd-mc-team" }, [logo(A, 56), teamLink(A), el("small", { text: m.a.label })]),
          el("div", { class: "wrd-mc-vs", text: m.tie && m.tie.legs.some(isDone) ? m.tie.ga + " – " + m.tie.gb : "v" }),
          el("div", { class: "wrd-mc-team" }, [logo(B, 56), teamLink(B), el("small", { text: m.b.label })])]),
        body])]);
    document.body.appendChild(ov); document.addEventListener("keydown", esc);
    ov.querySelector(".wrd-x").focus();
    if (m.proj) body.appendChild(el("p", { class: "wrd-mc-note", text: "Projected tie: these teams would meet if the tables finished as they stand now." }));
    var f = m.tie && m.tie.fixture;
    if (f && W.renderMatchExtras) {
      body.appendChild(el("p", { class: "wrd-mc-meta", text: fmtDate(f.date, f.time) + (f.venue ? " · " + f.venue : "") }));
      var box = el("div", { class: "wrd-mc-extras" }); body.appendChild(box);
      stop = W.renderMatchExtras(box, { id: f.id, date: f.date, time: f.time, status: f.status, venue: f.venue, homeTeam: { id: f.h, name: an.tById[f.h].name }, awayTeam: { id: f.a, name: an.tById[f.a].name },
        homeScore: isDone(f) ? f.hs : null, awayScore: isDone(f) ? f.as : null });
    } else {
      var p = probs(an.S[A.id], an.S[B.id], false), adv = advanceProb(an.S[A.id], an.S[B.id]);
      body.appendChild(el("div", { class: "wrd-mc-pred" }, [el("strong", { text: "Prediction (90 minutes)" }), predBar(p.w, p.d, p.l, A.name, B.name),
        el("div", { class: "wrd-pkey" }, [el("span", { text: A.name + " win" }), el("span", { text: "Draw" }), el("span", { text: B.name + " win" })]),
        el("p", { class: "wrd-mc-meta", text: "Chance to go through: " + A.name + " " + pct(adv) + " · " + B.name + " " + pct(1 - adv) })]));
      body.appendChild(el("p", { class: "wrd-mc-meta", text: "Date to be confirmed. The match clock and full match details appear here once the fixture is scheduled." }));
    }
    // each side's road so far
    var road = el("div", { class: "wrd-mc-road" });
    [A, B].forEach(function (t) {
      var cut = f && f.date ? f.date + (f.time || "") : null, me = m.tie ? m.tie.legs.map(function (l) { return l.id; }) : [];
      var list = an.comp.fixtures.filter(function (x) { return isDone(x) && (x.h === t.id || x.a === t.id) && me.indexOf(x.id) < 0 && (!cut || x.date + (x.time || "") < cut); });
      road.appendChild(el("div", {}, [el("strong", { text: t.name + "'s road so far" }),
        list.length ? el("ul", {}, list.map(function (x) {
          var home = x.h === t.id, us = home ? x.hs : x.as, th = home ? x.as : x.hs, opp = an.tById[home ? x.a : x.h];
          return el("li", { class: us > th ? "W" : us < th ? "L" : "D" }, [el("b", { text: us > th ? "W" : us < th ? "L" : "D" }), " " + us + "–" + th + " " + (home ? "v " : "at ") + opp.name]);
        })) : el("p", { class: "wrd-mc-meta", text: "No games played yet." })]));
    });
    body.appendChild(road);
  }

  function groupCard(an, gi, focusId) {
    var rows = an.tables[gi], per = an.single ? an.bracket.slots.length : an.opt.per;
    var slotIds = {}; an.bracket.slots.forEach(function (s) { slotIds[s.row.id] = s; });
    var head = el("div", { class: "wrd-gh" }, [el("span", { text: an.single ? "League table" : "Group " + letter(gi) }),
      el("span", { class: "wrd-gs", text: an.groupComplete[gi] ? "Final standings" : "Live table" })]);
    var tb = el("table", { class: "wrd-gt" }, [el("thead", {}, [el("tr", {}, ["#", "Team", "P", "GD", "Pts"].concat(an.showOdds ? ["Qualify"] : []).map(function (h, i) { return el("th", { text: h, class: i === 1 ? "l" : "" }); }))])]);
    var tbody = el("tbody"); tb.appendChild(tbody);
    rows.forEach(function (r, i) {
      var q = slotIds[r.id], o = an.odds[r.id];
      var tr = el("tr", { class: "wrd-row" + (q ? " q" : "") + (q && an.groupComplete[gi] ? " in" : ""), "data-team": r.id, tabindex: "0" }, [
        el("td", { class: "n", text: String(i + 1) }),
        el("td", { class: "l" }, [el("span", { class: "wrd-tc" }, [logo(r.team, 22), teamLink(r.team)])]),
        el("td", { text: String(r.played) }), el("td", { text: (r.gf - r.ga > 0 ? "+" : "") + (r.gf - r.ga) }), el("td", { class: "pts", text: String(r.points) })]
        .concat(an.showOdds ? [el("td", { class: "od" }, [el("span", { class: "wrd-mini" }, [el("i", { style: { width: Math.round(o.q * 100) + "%" } })]), el("small", { text: an.groupComplete[gi] ? (q ? "In" : "Out") : pct(o.q) })])] : []));
      tbody.appendChild(tr);
      if (i === per - 1 && i < rows.length - 1 && !an.single) tbody.appendChild(el("tr", { class: "wrd-cut", "aria-hidden": "true" }, [el("td", { colspan: an.showOdds ? 6 : 5 })]));
    });
    var left = an.leftG.filter(function (f) { return an.st.gOf[f.h] === gi; }).length;
    return el("div", { class: "wrd-group wrd-anim", style: { animationDelay: (gi * 70) + "ms" } }, [head, el("div", { class: "wrd-gscroll" }, [tb]),
      el("div", { class: "wrd-gf", text: left ? left + " group game" + (left > 1 ? "s" : "") + " left" : "Group finished" })]);
  }

  function matchCard(an, m) {
    var R = an.bracket.R;
    function side(s, other, isA) {
      var t = an.tById[s.id], won = m.winner === s.id && (m.decided || !m.proj && m.tie && m.tie.done), lost = m.decided && m.winner !== s.id;
      var score = m.tie && m.tie.legs.some(isDone) ? String(isA ? m.tie.ga : m.tie.gb) : m.pa != null ? pct(isA ? m.pa : 1 - m.pa) : "";
      return el("div", { class: "wrd-t" + (won ? " win" : "") + (lost ? " lose" : "") + (s.proj ? " proj" : ""), "data-team": s.id, title: s.label }, [
        logo(t, 24), el("span", { class: "wrd-tn" }, [teamLink(t), el("small", { text: s.proj ? s.label + " · projected" : s.label })]),
        el("b", { class: m.tie && m.tie.legs.some(isDone) ? "sc" : "pc", text: score })]);
    }
    var f = m.tie && m.tie.fixture, live = f && !isDone(f) && W.clockState ? (function () { try { var c = W.clockState({ date: f.date, time: f.time, status: f.status, homeScore: null, awayScore: null }, (W.extras && W.extras.match) || {}, new Date()); return c && c.kind === "live"; } catch (e) { return false; } })() : false;
    var foot = m.decided ? (m.tie.legs.length > 1 ? "Aggregate " + m.tie.ga + "–" + m.tie.gb : "Full time") : m.level ? "Level: winner to be confirmed" : f ? fmtDate(f.date, f.time) : m.proj ? "Projected tie" : "Date to be confirmed";
    var card = el("div", { class: "wrd-m wrd-anim" + (m.proj ? " proj" : "") + (live ? " live" : "") + (m.decided ? " done" : ""), style: { animationDelay: (200 + m.r * 160 + m.i * 40) + "ms" },
      "data-r": m.r, "data-i": m.i, "data-teams": m.a.id + "," + m.b.id }, [
      side(m.a, m.b, true), side(m.b, m.a, false),
      el("div", { class: "wrd-mf" }, [el("span", { text: (live ? "● LIVE · " : "") + foot }),
        el("button", { type: "button", class: "wrd-more", text: "Match centre", onclick: function (e) { e.stopPropagation(); openMatch(an, m); } })])]);
    return card;
  }

  function drawLines(root) {
    var br = root.querySelector(".wrd-bracket"), svg = root.querySelector(".wrd-lines");
    if (!br || !svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var box = br.getBoundingClientRect(); svg.setAttribute("width", br.scrollWidth); svg.setAttribute("height", br.scrollHeight);
    var get = function (r, i) { return br.querySelector('.wrd-m[data-r="' + r + '"][data-i="' + i + '"]'); };
    var cards = br.querySelectorAll(".wrd-m");
    cards.forEach(function (c) {
      var r = +c.getAttribute("data-r"), i = +c.getAttribute("data-i"), nx = get(r + 1, Math.floor(i / 2)) || (c.classList.contains("final") ? br.querySelector(".wrd-champ") : null);
      if (!nx) nx = br.querySelector('.wrd-m[data-r="' + (r + 1) + '"]') ? null : br.querySelector(".wrd-champ");
      if (!nx) return;
      var a = c.getBoundingClientRect(), b = nx.getBoundingClientRect();
      var x1 = a.right - box.left, y1 = a.top + a.height / 2 - box.top, x2 = b.left - box.left, y2 = b.top + b.height / 2 - box.top, mx = (x1 + x2) / 2;
      var d = "M" + x1 + " " + y1 + " C" + mx + " " + y1 + " " + mx + " " + y2 + " " + x2 + " " + y2;
      var w = c.getAttribute("data-winner") || "";
      var p = svgEl("path", { d: d, class: "wrd-line" + (c.classList.contains("proj") || c.getAttribute("data-wproj") === "1" ? " proj" : ""), "data-team": w });
      svg.appendChild(p);
      if (!reduce) { try { var L = p.getTotalLength(); p.style.strokeDasharray = c.classList.contains("proj") ? "" : L; if (!c.classList.contains("proj")) { p.style.strokeDashoffset = L; p.style.animation = "wrdDraw .9s " + (350 + r * 220) + "ms ease forwards"; } } catch (e) {} }
    });
  }

  function setFocus(root, id) {
    root.classList.toggle("focus", !!id);
    root.querySelectorAll("[data-team]").forEach(function (n) { n.classList.toggle("on", !!id && n.getAttribute("data-team") === String(id)); });
    root.querySelectorAll(".wrd-m").forEach(function (n) { n.classList.toggle("on", !!id && ("," + n.getAttribute("data-teams") + ",").indexOf("," + id + ",") >= 0); });
    var path = root.querySelector(".wrd-route");
    if (path) {
      var an = root.__an, t = id && an && an.tById[id];
      path.textContent = t ? routeText(an, +id) : "Hover or tap a team to light up its road to the final.";
    }
  }

  function routeText(an, id) {
    var t = an.tById[id], o = an.odds[id], b = an.bracket, R = b.R, gi = an.st.gOf[id];
    var pos = -1; if (gi != null) an.tables[gi].forEach(function (r, i) { if (r.id === id) pos = i; });
    var where = gi == null ? "" : an.single ? ord(pos + 1) + " in the table" : ord(pos + 1) + " in Group " + letter(gi);
    var path = [];
    for (var r = 0; r < R; r++) {
      var m = null; b.rounds[r].forEach(function (x) { if (x.a.id === id || x.b.id === id) m = x; });
      if (!m) break;
      var opp = an.tById[m.a.id === id ? m.b.id : m.a.id].name, nm = roundName(r, R);
      if (m.decided) { path.push((m.winner === id ? "beat " : "lost to ") + opp + " in the " + nm.toLowerCase()); if (m.winner !== id) break; }
      else path.push(nm.replace(/s$/, "") + " v " + opp + (m.proj ? " (projected)" : ""));
      if (!m.decided && m.winner !== id) break;
    }
    var champ = b.champion && b.champion.id === id && !b.champion.proj;
    if (champ) return "🏆 " + t.name + " won the " + an.comp.name + ": " + path.join(", ") + ".";
    var s = t.name + (where ? ", " + where : "");
    if (!path.length) return s + (an.allComplete ? ", did not reach the knockouts." : ". Outside the qualifying places for now" + (an.showOdds ? " (" + pct(o.q) + " chance to qualify)." : "."));
    s += ": " + path.join(" → ");
    if (an.showOdds && an.stage !== "done") s += ". Chance to reach the final " + pct(o.f) + ", to win it " + pct(o.w) + ".";
    return s;
  }

  function renderComp(host, an, opts) {
    host.innerHTML = "";
    var root = el("div", { class: "wrd-body" }); root.__an = an; host.appendChild(root);
    var stageTxt = an.stage === "groups" ? (an.single ? "League stage" : "Group stage") + " · " + an.played + " of " + an.total + " games played · bracket projected from the current tables"
      : an.stage === "knockout" ? "Knockout stage" : "Competition complete";
    root.appendChild(el("div", { class: "wrd-stage" }, [el("span", { class: "wrd-pill " + an.stage, text: an.stage === "groups" ? "Projected" : an.stage === "knockout" ? "Knockouts" : "Final whistle" }), el("span", { text: stageTxt })]));
    root.appendChild(el("p", { class: "wrd-route", "aria-live": "polite", text: "Hover or tap a team to light up its road to the final." }));

    root.appendChild(el("h3", { class: "wrd-h3", text: an.single ? "League stage" : "Group stage" }));
    var gw = el("div", { class: "wrd-groups" + (an.single ? " one" : "") });
    an.tables.forEach(function (_, i) { gw.appendChild(groupCard(an, i)); });
    root.appendChild(gw);

    root.appendChild(el("h3", { class: "wrd-h3", text: "Knockouts" }));
    var wrap = el("div", { class: "wrd-bwrap" }), br = el("div", { class: "wrd-bracket" }), svg = svgEl("svg", { class: "wrd-lines", "aria-hidden": "true" });
    br.appendChild(svg);
    var R = an.bracket.R, firstN = an.bracket.rounds[0].length;
    br.style.setProperty("--wrd-h", Math.max(1, firstN) * 128 + "px");
    an.bracket.rounds.forEach(function (ms, r) {
      var col = el("div", { class: "wrd-col" }, [el("div", { class: "wrd-ch", text: roundName(r, R) })]);
      var list = el("div", { class: "wrd-cl" });
      ms.forEach(function (m) {
        var c = matchCard(an, m); if (r === R - 1) c.classList.add("final");
        c.setAttribute("data-winner", m.winner || ""); c.setAttribute("data-wproj", m.decided ? "0" : "1");
        list.appendChild(c);
      });
      col.appendChild(list); br.appendChild(col);
    });
    var ch = an.bracket.champion, ct = ch && an.tById[ch.id];
    br.appendChild(el("div", { class: "wrd-col champ" }, [el("div", { class: "wrd-ch", text: ch && !ch.proj ? "Champions" : "Projected champions" }),
      el("div", { class: "wrd-cl" }, [el("div", { class: "wrd-champ wrd-anim" + (ch && !ch.proj ? " won" : ""), "data-team": ch ? ch.id : "", style: { animationDelay: (300 + R * 180) + "ms" } }, [
        el("div", { class: "wrd-trophy", html: TROPHY }), ct ? logo(ct, 44) : null, ct ? teamLink(ct) : el("span", { text: "To be decided" }),
        el("small", { text: ch && !ch.proj ? an.comp.name + " winners" : an.showOdds && ct ? pct(an.odds[ct.id].w) + " to lift the trophy" : "On current form" })])])]));
    wrap.appendChild(br); root.appendChild(wrap);

    if (an.showOdds && an.stage !== "done") {
      var race = Object.keys(an.odds).map(function (k) { return { id: +k, o: an.odds[k] }; }).filter(function (x) { return x.o.f > 0.004 || x.o.q > 0.004; })
        .sort(function (a, b) { return b.o.w - a.o.w || b.o.f - a.o.f || b.o.q - a.o.q; }).slice(0, 8);
      root.appendChild(el("h3", { class: "wrd-h3", text: "Title race" }));
      root.appendChild(el("div", { class: "wrd-race" }, race.map(function (x, i) {
        var t = an.tById[x.id];
        return el("div", { class: "wrd-rr wrd-anim", "data-team": x.id, style: { animationDelay: (i * 60) + "ms" } }, [logo(t, 26), el("div", { class: "wrd-rn" }, [teamLink(t),
          el("div", { class: "wrd-bars" }, [["Qualify", x.o.q, "q"], ["Final", x.o.f, "f"], ["Win", x.o.w, "w"]].map(function (b) {
            return el("div", { class: "wrd-bar " + b[2] }, [el("span", { text: b[0] }), el("i", {}, [el("em", { style: { width: (b[1] * 100) + "%" } })]), el("b", { text: pct(b[1]) })]); }))])]);
      })));
    }
    root.appendChild(el("p", { class: "wrd-key", text: (an.single ? "The top " + an.bracket.slots.length + " go through. " : "The top " + an.opt.per + " in each group go through" + (an.bracket.slots.length > an.tables.length * an.opt.per ? ", plus the best next-placed teams. " : ". ")) +
      "Solid lines are confirmed; dashed lines are projected from the current tables and team form" + (an.showOdds ? ". Chances come from playing out the remaining games 1,500 times" : "") + "." }));

    // interactions
    var pinned = opts.focus || null;
    root.addEventListener("mouseover", function (e) { var n = e.target.closest && e.target.closest("[data-team]"); if (n && n.getAttribute("data-team")) setFocus(root, n.getAttribute("data-team")); });
    root.addEventListener("mouseleave", function () { setFocus(root, pinned); });
    root.addEventListener("click", function (e) {
      var n = e.target.closest && e.target.closest("[data-team]"); if (!n || !n.getAttribute("data-team")) return;
      var id = n.getAttribute("data-team"); pinned = pinned === id ? null : id; setFocus(root, pinned);
    });
    root.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.matches && e.target.matches("tr[data-team]")) e.target.click(); });
    requestAnimationFrame(function () { drawLines(root); setFocus(root, pinned); });
    var ro; try { ro = new ResizeObserver(function () { drawLines(root); }); ro.observe(br); } catch (e) { window.addEventListener("resize", function () { drawLines(root); }); }
    setTimeout(function () { drawLines(root); }, 900);
  }

  /** Mount the whole thing into host. opts: { teamSlug, compact } */
  function mount(host, opts) {
    opts = opts || {};
    ensureCss();
    host.classList.add("wrd");
    host.innerHTML = '<div class="wrd-loading">Building the road to the final…</div>';
    return Promise.all([load(), W.extrasReady || Promise.resolve(null)]).then(function (r) {
      var data = r[0] || {}, conf = data.config || ((W.extras || {}).road) || {};
      if (conf.enabled === false) { host.innerHTML = ""; host.hidden = true; return []; }
      var list = (data.competitions || []).map(function (c) { try { var a = analyse(c, conf); if (a) a.showOdds = conf.show_odds !== false; return a; } catch (e) { console.warn("[WCNL road]", e); return null; } }).filter(Boolean);
      var teamId = null;
      if (opts.teamSlug) {
        list = list.filter(function (a) { return a.comp.teams.some(function (t) { if (t.slug === opts.teamSlug || slugify(t.name) === opts.teamSlug) { teamId = t.id; return true; } return false; }); });
      }
      if (!list.length) { host.innerHTML = ""; host.hidden = true; return []; }
      host.hidden = false; host.innerHTML = "";
      var want = +(new URLSearchParams(location.search).get("c") || 0);
      var cur = list.filter(function (a) { return a.comp.id === want; })[0] || list.filter(function (a) { return a.stage !== "done"; })[0] || list[0];
      var head = el("div", { class: "wrd-head" }, [el("div", { class: "wrd-trophy big", html: TROPHY }), el("div", {}, [
        el("div", { class: "wrd-kicker", text: opts.teamSlug ? "Your road" : "Interactive" }),
        el("h2", { class: "wrd-title", text: cur.title }), el("div", { class: "wrd-sub", text: cur.comp.name })])]);
      host.appendChild(head);
      var tabs = list.length > 1 ? el("div", { class: "wrd-tabs", role: "tablist" }) : null;
      var stageHost = el("div");
      function show(a) {
        cur = a; head.querySelector(".wrd-title").textContent = a.title; head.querySelector(".wrd-sub").textContent = a.comp.name;
        if (tabs) tabs.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-id") === String(a.comp.id) ? "true" : "false"); });
        renderComp(stageHost, a, { focus: teamId ? String(teamId) : null });
      }
      if (tabs) { list.forEach(function (a) { tabs.appendChild(el("button", { type: "button", role: "tab", "data-id": a.comp.id, text: a.comp.name, onclick: function () { show(a); } })); }); host.appendChild(tabs); }
      host.appendChild(stageHost); show(cur);
      return list;
    }).catch(function (e) { console.warn("[WCNL road]", e); host.innerHTML = ""; host.hidden = true; return []; });
  }
  W.road = { mount: mount, analyse: analyse, load: load };

  /** Standings teaser: projected finalists + link to the page */
  function teaser(host) {
    ensureCss();
    return Promise.all([load(), W.extrasReady || Promise.resolve(null)]).then(function (r) {
      var data = r[0] || {}, conf = data.config || {};
      if (conf.enabled === false) return;
      var list = (data.competitions || []).map(function (c) { try { return analyse(c, conf); } catch (e) { return null; } }).filter(Boolean);
      if (!list.length) return;
      host.innerHTML = "";
      list.slice(0, 3).forEach(function (a) {
        var fin = a.bracket.rounds[a.bracket.R - 1][0], ch = a.bracket.champion;
        var A = a.tById[fin.a.id], B = a.tById[fin.b.id];
        host.appendChild(el("a", { class: "wrd-teaser wrd-anim", href: (window.__WCNL_BASENAME || "").replace(/\/+$/, "") + "/road-to-final?c=" + a.comp.id,
          onclick: function (e) { if (e.metaKey || e.ctrlKey || !W.navigate) return; e.preventDefault(); W.navigate("/road-to-final?c=" + a.comp.id); } }, [
          el("div", { class: "wrd-trophy", html: TROPHY }),
          el("div", { class: "wrd-tz" }, [el("small", { text: (a.stage === "done" ? "Champions · " : a.stage === "groups" ? "Projected final · " : "Road to the Final · ") + a.comp.name }),
            a.stage === "done" ? el("strong", {}, [el("span", { class: "wrd-tt" }, [logo(a.tById[ch.id], 26), el("span", { text: a.tById[ch.id].name })])]) :
              el("strong", {}, [el("span", { class: "wrd-tt" }, [logo(A, 26), el("span", { text: A.name })]), el("span", { class: "wrd-v", text: "v" }), el("span", { class: "wrd-tt" }, [logo(B, 26), el("span", { text: B.name })])])]),
          el("span", { class: "wrd-go", text: "See the road →" })]));
      });
    }).catch(function () {});
  }

  // ---------- auto-mount on the right pages ----------
  function base() { return (window.__WCNL_BASENAME || "").replace(/\/+$/, ""); }
  function segs() { var p = location.pathname; if (base() && p.indexOf(base()) === 0) p = p.slice(base().length); return p.split("/").filter(Boolean); }
  function findMainSlot() {
    var mains = document.querySelectorAll("main"); var m = mains[mains.length - 1];
    if (m) return m;
    var f = document.querySelector("footer"); return f ? f.parentNode : null;
  }
  var lastKey = "";
  function tick() {
    var portal = cfgP.PORTAL || "main", s = segs(), key = location.pathname + location.search, kind = null, slug = null;
    if (portal === "team") { if (s.length === 1 && !/^(about|fixtures|gallery|news|squad|manage)$/.test(s[0])) { kind = "team"; slug = s[0]; } }
    else if (s[0] === "team" && s[2] === "portal" && s.length <= 3) { kind = "team"; slug = s[1]; }
    else if (s.length === 1 && s[0] === "standings") kind = "teaser";
    var existing = document.querySelector("[data-wrd-auto]");
    if (existing && (existing.getAttribute("data-wrd-key") !== key || !kind)) { existing.remove(); existing = null; }
    if (!kind || existing) return;
    var slot = findMainSlot(); if (!slot || !slot.children.length) return;
    if (kind === "teaser" && !slot.querySelector("table")) return;               // wait until the standings have loaded
    var host = el("section", { "data-wrd-auto": "1", "data-wrd-key": key, class: kind === "teaser" ? "wrd-teasers" : "wrd wrd-portal" });
    var inner = el("div", { class: "wrd-container" }); host.appendChild(inner);
    if (kind === "teaser") {
      var h1 = slot.querySelector("h1"), anchor = h1 && h1.parentNode !== slot ? h1.parentNode : slot.firstElementChild;   // just under the page title
      anchor.parentNode.insertBefore(host, anchor.nextSibling); host.style.margin = "0 0 12px"; inner.style.padding = "0"; teaser(inner);
    } else {
      var footerLike = slot.querySelector("footer"); slot.insertBefore(host, footerLike || null);
      mount(inner, { teamSlug: slug }).then(function (l) { if (!l.length) host.hidden = true; });
    }
    lastKey = key;
  }
  setInterval(tick, 800);
  (function () { var s = document.createElement("style"); s.setAttribute("data-wcnl", "road-nav"); s.textContent = 'a[href$="/road-to-final"]{white-space:nowrap}'; (document.head || document.documentElement).appendChild(s); })();

  /** /road-to-final page (main site route) */
  W.renderRoadPage = function (elm) {
    if (!elm) return;
    elm.innerHTML = "";
    var wrap = el("div", { class: "wrd-page" }, [el("div", { class: "wrd-container" })]);
    elm.appendChild(wrap);
    document.title = "Road to the Final · " + ((W.brand && W.brand().site_name) || "Western Conference");
    mount(wrap.firstChild, {}).then(function (l) {
      if (!l.length) wrap.firstChild.appendChild(el("div", { class: "wrd-empty" }, [el("div", { class: "wrd-trophy big", html: TROPHY }),
        el("h2", { text: "Road to the Final" }), el("p", { text: "No round-robin competitions with a final yet. When a group or round-robin competition has fixtures, its road to the final appears here automatically." })]));
    });
  };

  // ---------- styles ----------
  var styled = false;
  function ensureCss() {
    if (styled) return; styled = true;
    var c = [
      ".wrd{--n:" + NAVY + ";--g:" + GOLD + ";--g2:#f4e3a1;--win:#16a34a;--draw:#9ca3af;--lose:#dc2626;font-family:inherit;color:#0f172a}",
      ".wrd-portal,.wrd-page{padding:28px 0}.wrd-container{max-width:1200px;margin:0 auto;padding:0 16px}",
      ".wrd-loading{padding:24px;text-align:center;color:#64748b}",
      ".wrd-head{display:flex;gap:16px;align-items:center;background:radial-gradient(120% 140% at 0% 0%,#163a78 0,var(--n) 55%,#06142e 100%);color:#fff;border:2px solid var(--g);border-radius:16px;padding:18px 22px;position:relative;overflow:hidden}",
      ".wrd-head:after{content:'';position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,rgba(244,227,161,.18) 45%,transparent 60%);transform:translateX(-100%);animation:wrdShine 4.5s 1s infinite}",
      ".wrd-kicker{font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:var(--g2)}.wrd-title{margin:2px 0;font-size:26px;font-weight:800;color:#fff}.wrd-sub{color:#cbd5e1;font-size:14px}",
      ".wrd-trophy{width:34px;height:34px;flex:none;display:inline-block}.wrd-trophy svg{width:100%;height:100%;display:block}.wrd-trophy.big{width:56px;height:56px;filter:drop-shadow(0 4px 12px rgba(201,162,39,.55));animation:wrdFloat 3.5s ease-in-out infinite}",
      ".wrd-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 4px}.wrd-tabs button{border:1.5px solid var(--g);background:#fff;color:var(--n);border-radius:999px;padding:6px 14px;font-weight:600;cursor:pointer;font-size:13px}",
      ".wrd-tabs button[aria-selected=true]{background:var(--n);color:var(--g2)}",
      ".wrd-stage{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:14px 0 4px;color:#475569;font-size:13px}",
      ".wrd-pill{border-radius:999px;padding:3px 10px;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;background:#fef3c7;color:#92400e;border:1px solid #f59e0b}.wrd-pill.knockout{background:#dbeafe;color:#1e3a8a;border-color:#3b82f6}.wrd-pill.done{background:var(--n);color:var(--g2);border-color:var(--g)}",
      ".wrd-route{margin:8px 0 0;padding:10px 14px;border-left:4px solid var(--g);background:#fbf7e9;border-radius:8px;color:var(--n);font-size:14px;min-height:20px}",
      ".wrd-h3{margin:22px 0 10px;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:var(--n);display:flex;align-items:center;gap:10px}.wrd-h3:after{content:'';flex:1;height:2px;background:linear-gradient(90deg,var(--g),transparent)}",
      ".wrd-groups{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:14px}.wrd-groups.one{grid-template-columns:1fr}",
      ".wrd-group{background:#fff;border:1.5px solid #e5d9a8;border-radius:12px;overflow:hidden;box-shadow:0 2px 10px rgba(10,31,68,.06)}",
      ".wrd-gh{display:flex;justify-content:space-between;align-items:center;background:var(--n);color:#fff;padding:8px 12px;font-weight:700;border-bottom:3px solid var(--g)}.wrd-gs{font-size:11px;font-weight:500;color:var(--g2)}",
      ".wrd-gscroll{overflow-x:auto}.wrd-gt{width:100%;border-collapse:collapse;font-size:13px}.wrd-gt th{font-size:11px;color:#64748b;font-weight:600;padding:6px 6px;text-align:center}.wrd-gt th.l,.wrd-gt td.l{text-align:left}",
      ".wrd-gt td{padding:6px;text-align:center;border-top:1px solid #f1f5f9}.wrd-gt td.n{color:#64748b;width:22px}.wrd-gt td.pts{font-weight:800;color:var(--n)}",
      ".wrd-row{cursor:pointer;transition:background .2s,opacity .2s}.wrd-row:hover{background:#fbf7e9}.wrd-row.q td.n{box-shadow:inset 3px 0 0 var(--g)}.wrd-row.in td.n{box-shadow:inset 3px 0 0 var(--win)}",
      ".wrd-cut td{padding:0;height:0;border-top:2px dashed var(--g)}",
      ".wrd-tc{display:inline-flex;align-items:center;gap:8px;min-width:0}.wrd-name{color:inherit;text-decoration:none;font-weight:600}.wrd-name:hover{color:var(--g);text-decoration:none}",
      ".wrd-logo{border-radius:999px;overflow:hidden;flex:none;display:inline-flex;align-items:center;justify-content:center;background:#e8edf7;color:var(--n);font-weight:800;border:1.5px solid #fff;box-shadow:0 0 0 1.5px var(--g)}.wrd-logo img{width:100%;height:100%;object-fit:contain;background:#fff}",
      ".wrd-gt td.od{white-space:nowrap}.wrd-mini{display:inline-block;width:38px;height:6px;border-radius:9px;background:#eef2f7;vertical-align:middle;margin-right:5px;overflow:hidden}.wrd-mini i{display:block;height:100%;background:linear-gradient(90deg,var(--g),var(--win))}.wrd-gt small{font-size:11px;color:#475569}",
      ".wrd-gf{font-size:11px;color:#64748b;padding:6px 12px;border-top:1px solid #f1f5f9;background:#fafbfd}",
      ".wrd-bwrap{overflow-x:auto;padding-bottom:6px;-webkit-overflow-scrolling:touch;border-radius:14px;background:linear-gradient(180deg,#f8fafc,#eef2f9);border:1.5px solid #e5d9a8}",
      ".wrd-bracket{position:relative;display:flex;gap:46px;padding:14px 18px 18px;min-width:max-content}",
      ".wrd-lines{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}.wrd-line{fill:none;stroke:#94a3b8;stroke-width:2;transition:stroke .25s,stroke-width .25s,opacity .25s}.wrd-line.proj{stroke-dasharray:6 6}",
      ".wrd-col{display:flex;flex-direction:column;width:228px;position:relative;z-index:1}.wrd-col.champ{width:200px}",
      ".wrd-ch{font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--n);text-align:center;margin-bottom:10px;padding-bottom:6px;border-bottom:2px solid var(--g)}",
      ".wrd-cl{display:flex;flex-direction:column;justify-content:space-around;flex:1;min-height:var(--wrd-h);gap:12px}",
      ".wrd-m{background:#fff;border:1.5px solid #dbe2ee;border-radius:12px;box-shadow:0 2px 8px rgba(10,31,68,.08);overflow:hidden;transition:transform .2s,box-shadow .2s,opacity .25s,border-color .25s}",
      ".wrd-m:hover{transform:translateY(-2px);box-shadow:0 8px 20px rgba(10,31,68,.14)}.wrd-m.proj{border-style:dashed;background:#fdfdfb}.wrd-m.done{border-color:#c7d2e3}",
      ".wrd-m.live{border-color:var(--lose);box-shadow:0 0 0 3px rgba(220,38,38,.15)}.wrd-m.final{border:2px solid var(--g);box-shadow:0 6px 20px rgba(201,162,39,.25)}",
      ".wrd-t{display:flex;align-items:center;gap:8px;padding:7px 10px;cursor:pointer;transition:background .2s,opacity .2s}.wrd-t+.wrd-t{border-top:1px solid #f1f5f9}",
      ".wrd-tn{display:flex;flex-direction:column;min-width:0;flex:1}.wrd-tn .wrd-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13px}.wrd-tn small{font-size:10px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".wrd-t.proj .wrd-name{font-style:italic;color:#334155}.wrd-t b{font-size:15px;color:var(--n);min-width:22px;text-align:right}.wrd-t b.pc{font-size:11px;color:#64748b;font-weight:600}",
      ".wrd-t.win{background:linear-gradient(90deg,rgba(22,163,74,.10),transparent)}.wrd-t.win .wrd-name{font-weight:800}.wrd-t.win b{color:var(--win)}.wrd-t.lose{opacity:.55}",
      ".wrd-mf{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 10px;background:#f8fafc;border-top:1px solid #eef2f7;font-size:10.5px;color:#64748b}",
      ".wrd-more{border:1px solid var(--g);background:var(--n);color:var(--g2);border-radius:999px;font-size:10.5px;font-weight:700;padding:2px 9px;cursor:pointer}.wrd-more:hover{background:var(--g);color:var(--n)}",
      ".wrd-champ{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;padding:16px 12px;border-radius:16px;background:radial-gradient(100% 100% at 50% 0%,#163a78,var(--n));color:#fff;border:2px solid var(--g);box-shadow:0 10px 30px rgba(10,31,68,.3);cursor:pointer}",
      ".wrd-champ .wrd-trophy{width:64px;height:64px;filter:drop-shadow(0 4px 14px rgba(244,227,161,.6));animation:wrdFloat 3.5s ease-in-out infinite}.wrd-champ .wrd-name{color:var(--g2);font-size:15px}.wrd-champ small{color:#cbd5e1;font-size:11px}",
      ".wrd-champ.won{animation:wrdGlow 2.4s ease-in-out infinite}",
      ".wrd.focus [data-team]:not(.on),.wrd .focus [data-team]:not(.on){opacity:.32}.wrd-body.focus .wrd-m:not(.on){opacity:.45}.wrd-body.focus .wrd-line:not(.on){opacity:.25}",
      ".wrd-body.focus .wrd-t.on,.wrd-body.focus .wrd-row.on{background:linear-gradient(90deg,rgba(201,162,39,.22),rgba(201,162,39,.05))}",
      ".wrd-body.focus .wrd-m.on{border-color:var(--g);box-shadow:0 0 0 3px rgba(201,162,39,.35),0 8px 20px rgba(10,31,68,.15)}",
      ".wrd-line.on{stroke:var(--g)!important;stroke-width:4;opacity:1!important;filter:drop-shadow(0 0 4px rgba(201,162,39,.8))}",
      ".wrd-body.focus .wrd-champ.on{box-shadow:0 0 0 4px rgba(201,162,39,.55),0 10px 30px rgba(10,31,68,.35)}",
      ".wrd-race{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px}.wrd-rr{display:flex;gap:10px;align-items:center;background:#fff;border:1.5px solid #e5d9a8;border-radius:12px;padding:10px 12px;cursor:pointer;transition:opacity .2s}",
      ".wrd-rn{flex:1;min-width:0}.wrd-bars{display:grid;gap:3px;margin-top:4px}.wrd-bar{display:grid;grid-template-columns:46px 1fr 38px;align-items:center;gap:6px;font-size:11px;color:#64748b}",
      ".wrd-bar i{height:7px;border-radius:9px;background:#eef2f7;overflow:hidden;display:block}.wrd-bar em{display:block;height:100%;border-radius:9px;transform-origin:left;animation:wrdGrow 1s ease both}",
      ".wrd-bar.q em{background:#94a3b8}.wrd-bar.f em{background:#3b82f6}.wrd-bar.w em{background:linear-gradient(90deg,var(--g),#e8c547)}.wrd-bar b{text-align:right;color:var(--n)}",
      ".wrd-key{font-size:12px;color:#64748b;margin:14px 0 0}",
      ".wrd-anim{animation:wrdIn .55s cubic-bezier(.2,.8,.2,1) both}",
      ".wrd-ov{position:fixed;inset:0;background:rgba(6,20,46,.6);backdrop-filter:blur(3px);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;animation:wrdFade .2s both}",
      ".wrd-mc{position:relative;background:#fff;border:2px solid var(--g);border-radius:16px;max-width:560px;width:100%;max-height:calc(var(--wvh,1vh)*90);overflow:auto;box-shadow:0 30px 60px rgba(0,0,0,.35);animation:wrdIn .3s both;--n:" + NAVY + ";--g:" + GOLD + ";--g2:#f4e3a1;--win:#16a34a;--lose:#dc2626}",
      ".wrd-x{position:absolute;right:10px;top:8px;border:0;background:transparent;color:var(--g2);font-size:26px;cursor:pointer;line-height:1}",
      ".wrd-mc-round{background:var(--n);color:var(--g2);font-size:12px;letter-spacing:.1em;text-transform:uppercase;padding:12px 44px 12px 16px;border-bottom:3px solid var(--g)}",
      ".wrd-mc-teams{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center;padding:18px 16px 8px;text-align:center}.wrd-mc-team{display:flex;flex-direction:column;align-items:center;gap:6px}.wrd-mc-team small{font-size:11px;color:#64748b}",
      ".wrd-mc-vs{font-size:26px;font-weight:800;color:var(--n)}.wrd-mc-body{padding:4px 16px 16px}.wrd-mc-meta{font-size:12px;color:#64748b;margin:6px 0}.wrd-mc-note{font-size:12px;background:#fef3c7;color:#92400e;border-radius:8px;padding:8px 10px}",
      ".wrd-pbar{display:flex;height:22px;border-radius:999px;overflow:hidden;margin:8px 0 4px;font-size:11px;font-weight:700;color:#fff}.wrd-pbar span{display:flex;align-items:center;justify-content:center}.wrd-pbar .w{background:#16a34a}.wrd-pbar .d{background:#9ca3af}.wrd-pbar .l{background:#dc2626}",
      ".wrd-pkey{display:flex;justify-content:space-between;font-size:11px;color:#64748b}",
      ".wrd-mc-road{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}.wrd-mc-road strong{font-size:12px;color:var(--n)}.wrd-mc-road ul{list-style:none;padding:0;margin:6px 0 0;font-size:12px}.wrd-mc-road li{padding:3px 0;border-bottom:1px solid #f1f5f9}",
      ".wrd-mc-road li b{display:inline-block;width:18px;height:18px;border-radius:4px;color:#fff;text-align:center;font-size:11px;line-height:18px}.wrd-mc-road li.W b{background:#16a34a}.wrd-mc-road li.D b{background:#9ca3af}.wrd-mc-road li.L b{background:#dc2626}",
      ".wrd-teasers{--n:" + NAVY + ";--g:" + GOLD + ";--g2:#f4e3a1}.wrd-teasers .wrd-container{display:grid;gap:10px;margin:18px 0;max-width:none}.wrd-teaser{display:flex;align-items:center;gap:14px;padding:12px 18px;border-radius:14px;background:radial-gradient(120% 140% at 0% 0%,#163a78 0," + NAVY + " 60%);color:#fff;border:2px solid " + GOLD + ";text-decoration:none;box-shadow:0 6px 18px rgba(10,31,68,.18);transition:transform .2s}",
      ".wrd-teaser:hover{transform:translateY(-2px);text-decoration:none}.wrd-teaser .wrd-trophy{width:40px;height:40px}.wrd-tz{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}.wrd-tz small{color:#f4e3a1;font-size:11px;letter-spacing:.08em;text-transform:uppercase}",
      ".wrd-tz strong{display:flex;align-items:center;gap:6px 10px;flex-wrap:wrap;font-size:15px}.wrd-tt{display:inline-flex;align-items:center;gap:7px;min-width:0;max-width:100%}.wrd-tt>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wrd-v{color:#f4e3a1;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}",
      "@media (max-width:640px){.wrd-teaser{flex-direction:column;text-align:center;gap:8px;padding:14px 14px 12px}.wrd-teaser .wrd-trophy{width:34px;height:34px}.wrd-tz{align-items:center;width:100%}.wrd-tz small{line-height:1.5}.wrd-tz strong{flex-direction:column;justify-content:center;gap:4px;font-size:16px;width:100%}.wrd-go{font-size:12px}}",
      ".wrd-teaser .wrd-logo{box-shadow:0 0 0 1.5px " + GOLD + "}.wrd-go{font-weight:700;color:#f4e3a1;white-space:nowrap;font-size:13px}",
      ".wrd-empty{text-align:center;padding:40px 16px;color:#475569}.wrd-empty .wrd-trophy{margin:0 auto 10px}",
      "@media (max-width:640px){.wrd-title{font-size:20px}.wrd-col{width:200px}.wrd-bracket{gap:30px}.wrd-mc-road{grid-template-columns:1fr}.wrd-go{display:none}}",
      "@keyframes wrdIn{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:none}}@keyframes wrdFade{from{opacity:0}to{opacity:1}}",
      "@keyframes wrdDraw{to{stroke-dashoffset:0}}@keyframes wrdGrow{from{transform:scaleX(0)}to{transform:scaleX(1)}}",
      "@keyframes wrdFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}@keyframes wrdShine{0%{transform:translateX(-100%)}40%,100%{transform:translateX(100%)}}",
      "@keyframes wrdGlow{0%,100%{box-shadow:0 10px 30px rgba(10,31,68,.3),0 0 0 0 rgba(201,162,39,.5)}50%{box-shadow:0 10px 30px rgba(10,31,68,.3),0 0 0 10px rgba(201,162,39,0)}}",
      "@media (prefers-reduced-motion:reduce){.wrd *,.wrd-teaser,.wrd-mc,.wrd-ov{animation:none!important;transition:none!important}}"
    ].join("\n");
    var s = document.createElement("style"); s.setAttribute("data-wcnl", "road"); s.textContent = c; document.head.appendChild(s);
  }
})();
