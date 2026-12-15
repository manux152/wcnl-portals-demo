/*!
 * WCNL admin: Photo Albums (added 2026-12-13)
 * Build printable team photo albums from a professional template:
 *   cover (organisation, album title, team crest, competition name + type, season), squad pages (player photo,
 *   name, position and the player's permanent system ID number), photo pages (hero / 2 / 3 / 4 / 6 layouts with
 *   captions) and a back cover. Three styles (Classic, Modern, Minimal) and team colours.
 * Every picture goes through the Photo Studio (wcnl-photo-studio.js): crop, rotate, adjust, filters,
 * background removal and replacement.
 * Print or save as PDF (A4) from the browser.
 * API: /api/photo_albums.php (admins, "Players" or "Public Portal" roles: every team; "Team Portal" managers: own team).
 */
(function () {
  var W = (window.WCNL = window.WCNL || {});
  var API = "/api/photo_albums.php";
  var PW = 794, PH = 1123;   // A4 at 96 dpi
  var TYPES = ["League", "Cup", "Knockout", "Tournament", "Super Cup", "Friendly", "Youth League", "Women's League", "Other"];
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function call(qs, body) {
    return fetch(API + "?" + qs, { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) throw new Error(j.message || "Request failed (" + r.status + ")"); return j.data; }); });
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k === "value") n.value = v; else if (k === "checked") n.checked = !!v; else if (k === "style" && typeof v === "object") { for (var s in v) n.style.setProperty(s, v[s]); }
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function initials(n) { return String(n || "?").split(/\s+/).filter(Boolean).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase(); }
  function when(s) { if (!s) return ""; var d = new Date(String(s).replace(" ", "T")); return isNaN(d) ? s : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); }
  function fmtId(u) { u = String(u || ""); return u.length === 8 ? u.slice(0, 4) + " " + u.slice(4) : u; }
  function crest(url, name, cls) {
    return el("div", { class: "wpa-crest " + (cls || "") }, [url ? el("img", { src: url, alt: "", onerror: function () { this.remove(); } }) : null, el("span", { text: initials(name) })]);
  }

  var S = { meta: null, players: [], album: null, dirty: false, root: null, view: "list" };
  function team() { var t = (S.meta.teams || []).filter(function (x) { return x.id === +S.album.team_id; })[0]; return t || { name: "", logo: "" }; }
  function comp() { return (S.meta.competitions || []).filter(function (x) { return x.id === +S.album.competition_id; })[0] || null; }
  function pmap() { var m = {}; S.players.forEach(function (p) { m[p.id] = p; }); return m; }
  function photoOf(p) { return (S.album.photos && S.album.photos[p.id]) || p.photo || ""; }
  function colors() { return { primary: S.album.theme.primary || "#0a1f44", accent: S.album.theme.accent || "#c9a227" }; }
  function squadIds() {
    var sq = S.album.pages.filter(function (p) { return p.type === "squad"; })[0];
    var ids = sq && sq.players && sq.players.length ? sq.players : S.players.map(function (p) { return p.id; });
    var m = pmap(); return ids.filter(function (id) { return m[id]; });
  }
  function newAlbum(teamId) {
    var c = (S.meta.competitions || [])[0];
    return { id: 0, title: "Official Squad Album", team_id: teamId || ((S.meta.teams || [])[0] || {}).id || 0, competition_id: c ? c.id : null,
      competition_type: c ? normType(c.type) : "League", season: c && c.season ? c.season : String(new Date().getFullYear()),
      theme: { primary: "#0a1f44", accent: "#c9a227", style: "classic", subtitle: "", showIds: true }, photos: {},
      pages: [{ type: "cover", title: "" }, { type: "squad", title: "The Squad", per: 9, players: [] }, { type: "photos", title: "Match Day", layout: "grid4", items: [] }, { type: "back", title: "", text: "" }], status: "draft" };
  }
  function normType(t) { t = String(t || "").toLowerCase(); for (var i = 0; i < TYPES.length; i++) if (TYPES[i].toLowerCase() === t) return TYPES[i]; return t ? t.charAt(0).toUpperCase() + t.slice(1) : "League"; }

  // ------------------------------------------------------------------ template (A4 pages)
  function pageFrame(kind, num, total, kids) {
    var th = S.album.theme, c = colors();
    return el("div", { class: "wpa-pg wpa-" + kind + " wpa-s-" + (th.style || "classic"), style: { "--p": c.primary, "--a": c.accent, "--pd": W.shade ? W.shade(c.primary, -0.45) : c.primary } }, kids.concat([
      kind === "cover" || kind === "back" ? null : el("div", { class: "wpa-foot" }, [
        el("span", { text: [S.meta.org.name, compLine(), S.album.season].filter(Boolean).join("  ·  ") }),
        el("b", { text: num + " / " + total })])
    ]));
  }
  function compLine() { var c = comp(); return [c ? c.name : "", S.album.competition_type ? "(" + S.album.competition_type + ")" : ""].filter(Boolean).join(" "); }
  function header(title) {
    var t = team(), org = S.meta.org;
    return el("div", { class: "wpa-head" }, [
      el("div", { class: "wpa-head-l" }, [crest(t.logo, t.name, "wpa-crest-s"), el("div", {}, [el("small", { text: t.name }), el("h2", { text: title || "" })])]),
      el("div", { class: "wpa-head-r" }, [el("div", {}, [el("strong", { text: org.name }), el("small", { text: compLine() })]), crest(org.logo, org.short || org.name, "wpa-crest-s wpa-org")])
    ]);
  }
  function coverPage(pg, n, total) {
    var t = team(), org = S.meta.org, c = comp(), th = S.album.theme;
    return pageFrame("cover", n, total, [
      pg.image ? el("div", { class: "wpa-cv-img", style: { "background-image": "url(\"" + pg.image + "\")" } }) : null,
      el("div", { class: "wpa-cv-pat" }),
      el("div", { class: "wpa-cv-top" }, [crest(org.logo, org.short || org.name, "wpa-org"), el("div", {}, [el("strong", { text: org.name }), el("small", { text: "Official Photo Album" })])]),
      el("div", { class: "wpa-cv-mid" }, [
        crest(t.logo, t.name, "wpa-crest-xl"),
        el("h1", { text: t.name || "Team" }),
        el("p", { class: "wpa-cv-title", text: S.album.title }),
        el("div", { class: "wpa-cv-chips" }, [c ? el("span", { text: c.name }) : null, S.album.competition_type ? el("span", { class: "wpa-gold", text: S.album.competition_type }) : null, S.album.season ? el("span", { text: "Season " + S.album.season }) : null])
      ]),
      el("div", { class: "wpa-cv-bot" }, [th.subtitle ? el("p", { text: th.subtitle }) : null, el("i")])
    ]);
  }
  function playerCard(p) {
    var ph = photoOf(p), cut = /#cut$/.test(ph);
    return el("div", { class: "wpa-card" }, [
      el("div", { class: "wpa-ph" + (cut ? " wpa-cut" : "") }, [
        el("span", { class: "wpa-wm", text: p.shirt || initials(p.name) }),
        ph ? el("img", { src: ph, alt: "", onerror: function () { this.remove(); } }) : el("span", { class: "wpa-ini", text: initials(p.name) }),
        p.shirt ? el("b", { class: "wpa-no", text: p.shirt }) : null
      ]),
      el("div", { class: "wpa-nm" }, [el("strong", { text: p.name }), el("span", { text: p.position || "Player" }),
        S.album.theme.showIds !== false && p.uid ? el("em", {}, [el("small", { text: "ID No." }), " " + fmtId(p.uid)]) : null])
    ]);
  }
  function squadPages(pg) {
    var m = pmap(), ids = (pg.players && pg.players.length ? pg.players : S.players.map(function (p) { return p.id; })).filter(function (id) { return m[id]; });
    var per = pg.per || 9, out = [];
    for (var i = 0; i < Math.max(1, ids.length); i += per) out.push(ids.slice(i, i + per));
    return out.map(function (chunk, k) {
      return function (n, total) {
        return pageFrame("squad", n, total, [header((pg.title || "The Squad") + (out.length > 1 ? "  " + (k + 1) + "/" + out.length : "")),
          el("div", { class: "wpa-grid wpa-g" + per }, chunk.length ? chunk.map(function (id) { return playerCard(m[id]); }) : [el("p", { class: "wpa-empty", text: "No players in this team yet." })])]);
      };
    });
  }
  var SLOTS = { hero: 1, two: 2, three: 3, grid4: 4, grid6: 6 };
  function photosPage(pg) {
    return function (n, total) {
      var items = pg.items || [], cnt = SLOTS[pg.layout] || 4, figs = [];
      for (var i = 0; i < cnt; i++) {
        var it = items[i] || {};
        figs.push(el("figure", { class: "wpa-fig" }, [it.url ? el("img", { src: it.url, alt: "" }) : el("span", { class: "wpa-ph-empty", text: "Photo " + (i + 1) }), it.caption ? el("figcaption", { text: it.caption }) : null]));
      }
      return pageFrame("photos", n, total, [header(pg.title || "Gallery"), el("div", { class: "wpa-pgrid wpa-l-" + (pg.layout || "grid4") }, figs)]);
    };
  }
  function backPage(pg) {
    var org = S.meta.org, t = team();
    return pageFrame("back", 0, 0, [el("div", { class: "wpa-cv-pat" }),
      el("div", { class: "wpa-bk" }, [crest(org.logo, org.short || org.name, "wpa-crest-xl wpa-org"), el("h2", { text: org.name }),
        pg.text ? el("p", { text: pg.text }) : el("p", { text: t.name + " · " + [comp() ? comp().name : "", S.album.season].filter(Boolean).join(" · ") }),
        el("small", { text: "Produced by " + org.name + " · " + new Date().toLocaleDateString(undefined, { month: "long", year: "numeric" }) })])]);
  }
  function buildPages() {
    var makers = [];
    S.album.pages.forEach(function (pg) {
      if (pg.type === "cover") makers.push(function (n, t) { return coverPage(pg, n, t); });
      else if (pg.type === "squad") makers = makers.concat(squadPages(pg));
      else if (pg.type === "photos") makers.push(photosPage(pg));
      else if (pg.type === "back") makers.push(function () { return backPage(pg); });
    });
    return makers.map(function (f, i) { return f(i + 1, makers.length); });
  }

  // ------------------------------------------------------------------ pictures through the studio
  function studio(src, title, aspect) {
    var go = src ? Promise.resolve(src) : W.pickImage();
    return go.then(function (u) { if (!u) return null; return W.photoStudio(u, { title: title, aspect: aspect, colors: colors(), tab: aspect ? "crop" : "adjust" }); })
      .then(function (out) { if (!out) return null; toast("Saving picture…"); var cut = /^data:image\/png/.test(out); return call("action=upload", { image: out }).then(function (d) { toast("Picture saved", "ok"); return d.url + (cut ? "#cut" : ""); }); })
      .catch(function (e) { toast(e.message, "err"); return null; });
  }
  var toastT = 0;
  function toast(t, kind) {
    var n = document.getElementById("wpa-toast") || document.body.appendChild(el("div", { id: "wpa-toast", role: "status" }));
    n.textContent = t; n.className = "show" + (kind ? " " + kind : ""); clearTimeout(toastT); toastT = setTimeout(function () { n.className = ""; }, 2600);
  }

  // ------------------------------------------------------------------ list view
  function renderList() {
    var root = S.root; root.innerHTML = "";
    var teamSel = el("select", { class: "wpa-in", "aria-label": "Team" }, [el("option", { value: "", text: "All teams" })].concat((S.meta.teams || []).map(function (t) { return el("option", { value: t.id, text: t.name }); })));
    if (S.meta.ownTeam) { teamSel.value = S.meta.ownTeam; teamSel.disabled = true; }
    var grid = el("div", { class: "wpa-list" }, [el("p", { class: "wa-muted", text: "Loading albums…" })]);
    root.appendChild(el("div", { class: "wpa-top" }, [
      el("div", {}, [el("h1", { text: "Photo Albums" }), el("p", { class: "wa-muted", text: "Design official team photo albums: cover, squad cards with each player's position and system ID number, match-day photo pages and a back cover. Edit every picture in the Photo Studio, then print or save as PDF." })]),
      el("div", { class: "wpa-tbar" }, [teamSel, el("button", { type: "button", class: "wa-btn wa-primary", text: "+ New album", onclick: function () { open(newAlbum(+teamSel.value || 0)); } })])
    ]));
    root.appendChild(grid);
    function load() {
      call("action=list" + (teamSel.value ? "&team_id=" + teamSel.value : "")).then(function (list) {
        grid.innerHTML = "";
        if (!list.length) { grid.appendChild(el("div", { class: "wpa-emptybox" }, [el("strong", { text: "No albums yet" }), el("p", { text: "Start one with “New album”. The template fills in the team, players, positions and ID numbers for you." })])); return; }
        list.forEach(function (a) {
          var t = (S.meta.teams || []).filter(function (x) { return x.id === a.team_id; })[0] || { name: a.team_name, logo: "" };
          var c = (S.meta.competitions || []).filter(function (x) { return x.id === a.competition_id; })[0];
          grid.appendChild(el("article", { class: "wpa-item" }, [
            el("div", { class: "wpa-mini", style: { "--p": a.theme.primary, "--a": a.theme.accent } }, [crest(t.logo, t.name, "wpa-crest-m"), el("strong", { text: t.name }), el("small", { text: a.title })]),
            el("div", { class: "wpa-item-b" }, [
              el("h3", { text: a.title }),
              el("p", { text: [t.name, c ? c.name : "", a.competition_type].filter(Boolean).join(" · ") }),
              el("p", { class: "wa-muted", text: (a.page_count || 0) + " sections · updated " + when(a.updated_at) }),
              el("span", { class: "wpa-badge " + (a.status === "final" ? "fin" : ""), text: a.status === "final" ? "Final" : "Draft" }),
              el("div", { class: "wpa-item-acts" }, [
                el("button", { type: "button", class: "wa-btn wa-primary", text: "Open", onclick: function () { call("action=get&id=" + a.id).then(open, function (e) { toast(e.message, "err"); }); } }),
                el("button", { type: "button", class: "wa-btn wa-danger", text: "Delete", onclick: function () { if (!confirm("Delete the album “" + a.title + "”? This can't be undone.")) return; call("action=delete", { id: a.id }).then(function () { toast("Album deleted", "ok"); load(); }, function (e) { toast(e.message, "err"); }); } })])
            ])]));
        });
      }, function (e) { grid.innerHTML = ""; grid.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });
    }
    teamSel.addEventListener("change", load); load();
  }

  // ------------------------------------------------------------------ editor
  function open(album) {
    S.album = JSON.parse(JSON.stringify(album)); S.album.photos = S.album.photos || {}; S.album.theme = S.album.theme || {}; S.dirty = false;
    loadPlayers().then(renderEditor);
  }
  function loadPlayers() {
    if (!S.album.team_id) { S.players = []; return Promise.resolve(); }
    return call("action=players&team_id=" + S.album.team_id).then(function (l) { S.players = l; }, function (e) { S.players = []; toast(e.message, "err"); });
  }
  var preview = null, side = null, saveBtn = null, tab = "details";
  function changed(redrawSide) { S.dirty = true; if (saveBtn) saveBtn.textContent = "Save*"; drawPreview(); if (redrawSide) drawSide(); }
  function renderEditor() {
    var root = S.root; root.innerHTML = "";
    saveBtn = el("button", { type: "button", class: "wa-btn wa-primary", text: "Save", onclick: function () { save(); } });
    var fin = el("button", { type: "button", class: "wa-btn", text: S.album.status === "final" ? "Mark as draft" : "Mark as final", onclick: function () { S.album.status = S.album.status === "final" ? "draft" : "final"; save().then(function () { fin.textContent = S.album.status === "final" ? "Mark as draft" : "Mark as final"; }); } });
    root.appendChild(el("div", { class: "wpa-etop" }, [
      el("button", { type: "button", class: "wa-btn", text: "← All albums", onclick: function () { if (S.dirty && !confirm("Leave without saving your changes?")) return; S.album = null; renderList(); } }),
      el("h1", { text: S.album.id ? S.album.title : "New album" }),
      el("div", { class: "wpa-tbar" }, [fin, el("button", { type: "button", class: "wa-btn", text: "Print / Save PDF", onclick: printAlbum }), saveBtn])
    ]));
    side = el("div", { class: "wpa-side" }); preview = el("div", { class: "wpa-preview", "aria-label": "Album preview" });
    root.appendChild(el("div", { class: "wpa-ed" }, [side, preview]));
    drawSide(); drawPreview();
  }
  function save() {
    if (!S.album.title.trim()) { toast("Give the album a title", "err"); return Promise.resolve(); }
    saveBtn.disabled = true;
    return call("action=save", S.album).then(function (a) { S.album.id = a.id; S.album.updated_at = a.updated_at; S.dirty = false; saveBtn.textContent = "Save"; toast("Album saved", "ok"); var h = S.root.querySelector(".wpa-etop h1"); if (h) h.textContent = S.album.title; })
      .catch(function (e) { toast(e.message, "err"); }).then(function () { saveBtn.disabled = false; });
  }
  function drawSide() {
    side.innerHTML = "";
    var tabs = el("div", { class: "wpa-tabs", role: "tablist" });
    [["details", "Details"], ["players", "Players"], ["pages", "Pages"]].forEach(function (t) {
      tabs.appendChild(el("button", { type: "button", role: "tab", "aria-selected": tab === t[0] ? "true" : "false", text: t[1], onclick: function () { tab = t[0]; drawSide(); } }));
    });
    side.appendChild(tabs);
    var body = el("div", { class: "wpa-sb" }); side.appendChild(body);
    ({ details: sideDetails, players: sidePlayers, pages: sidePages })[tab](body);
  }
  function fld(label, input, hint) { return el("label", { class: "wpa-f" }, [el("span", { text: label }), input, hint ? el("small", { text: hint }) : null]); }
  function sideDetails(b) {
    var a = S.album, th = a.theme;
    var title = el("input", { type: "text", value: a.title, maxlength: 160 }); title.addEventListener("input", function () { a.title = title.value; changed(); });
    var tm = el("select", {}, (S.meta.teams || []).map(function (t) { return el("option", { value: t.id, text: t.name }); })); tm.value = a.team_id;
    if (S.meta.ownTeam) tm.disabled = true;
    tm.addEventListener("change", function () { a.team_id = +tm.value; a.photos = {}; a.pages.forEach(function (p) { if (p.type === "squad") p.players = []; }); loadPlayers().then(function () { changed(true); }); });
    var cp = el("select", {}, [el("option", { value: "", text: "— No specific competition —" })].concat((S.meta.competitions || []).map(function (c) { return el("option", { value: c.id, text: c.name + (c.type ? " (" + normType(c.type) + ")" : "") }); })));
    cp.value = a.competition_id || "";
    var ty = el("select", {}, TYPES.map(function (t) { return el("option", { value: t, text: t }); }));
    if (a.competition_type && TYPES.indexOf(a.competition_type) < 0) ty.appendChild(el("option", { value: a.competition_type, text: a.competition_type }));
    ty.value = a.competition_type || "League";
    cp.addEventListener("change", function () { a.competition_id = +cp.value || null; var c = comp(); if (c) { a.competition_type = normType(c.type); ty.value = a.competition_type; if (c.season) { a.season = c.season; se.value = c.season; } } changed(); });
    ty.addEventListener("change", function () { a.competition_type = ty.value; changed(); });
    var se = el("input", { type: "text", value: a.season || "", maxlength: 30 }); se.addEventListener("input", function () { a.season = se.value; changed(); });
    var sub = el("input", { type: "text", value: th.subtitle || "", maxlength: 160, placeholder: "e.g. Champions 2026 · Pride of the West" }); sub.addEventListener("input", function () { th.subtitle = sub.value; changed(); });
    var styles = el("div", { class: "wpa-chips" });
    [["classic", "Classic"], ["modern", "Modern"], ["minimal", "Minimal"]].forEach(function (s) {
      styles.appendChild(el("button", { type: "button", class: "wpa-chip" + ((th.style || "classic") === s[0] ? " on" : ""), text: s[1], onclick: function () { th.style = s[0]; [].forEach.call(styles.children, function (x) { x.classList.remove("on"); }); this.classList.add("on"); changed(); } }));
    });
    var pc = el("input", { type: "color", value: th.primary || "#0a1f44" }), ac = el("input", { type: "color", value: th.accent || "#c9a227" });
    pc.addEventListener("input", function () { th.primary = pc.value; changed(); }); ac.addEventListener("input", function () { th.accent = ac.value; changed(); });
    var ids = el("input", { type: "checkbox", checked: th.showIds !== false }); ids.addEventListener("change", function () { th.showIds = ids.checked; changed(); });
    [fld("Album title", title), fld("Team the photos belong to", tm), fld("Competition", cp), fld("Type of competition", ty, "Filled in from the competition; change it if needed."),
     fld("Season", se), fld("Cover tagline (optional)", sub),
     el("div", { class: "wpa-f" }, [el("span", { text: "Template style" }), styles]),
     el("div", { class: "wpa-f" }, [el("span", { text: "Colours" }), el("div", { class: "wpa-cols" }, [el("label", {}, [pc, " Main"]), el("label", {}, [ac, " Accent"]),
       el("button", { type: "button", class: "wpa-link", text: "League colours", onclick: function () { th.primary = "#0a1f44"; th.accent = "#c9a227"; pc.value = th.primary; ac.value = th.accent; changed(); } })])]),
     el("label", { class: "wpa-ck" }, [ids, el("span", { text: "Show player ID numbers on squad cards" })]),
     el("p", { class: "wpa-note", text: "The organisation name and logo come from Settings (Site & Assistant and Public Portal)." })
    ].forEach(function (n) { b.appendChild(n); });
  }
  function sidePlayers(b) {
    var a = S.album;
    if (!S.players.length) { b.appendChild(el("p", { class: "wa-muted", text: "This team has no players yet. Add players first, then build the squad pages." })); return; }
    var prof = el("input", { type: "checkbox" });
    b.appendChild(el("p", { class: "wpa-note", html: "Each player's <b>ID number</b> is issued once by the system. It is numbers only, never changes and is never given to anyone else." }));
    b.appendChild(el("label", { class: "wpa-ck" }, [prof, el("span", { text: "Also use edited photos as the player's profile photo on the website" })]));
    var inc = squadIds(), set = {}; inc.forEach(function (id) { set[id] = 1; });
    var count = el("p", { class: "wpa-count" });
    function syncCount() { count.textContent = Object.keys(set).length + " of " + S.players.length + " players on the squad pages"; }
    syncCount(); b.appendChild(count);
    function setInc() {
      var ids = S.players.filter(function (p) { return set[p.id]; }).map(function (p) { return p.id; });
      var all = ids.length === S.players.length;
      a.pages.forEach(function (p) { if (p.type === "squad") p.players = all ? [] : ids; });
      syncCount(); changed();
    }
    b.appendChild(el("div", { class: "wpa-chips" }, [
      el("button", { type: "button", class: "wpa-chip", text: "Select all", onclick: function () { S.players.forEach(function (p) { set[p.id] = 1; }); setInc(); drawSide(); } }),
      el("button", { type: "button", class: "wpa-chip", text: "Clear", onclick: function () { set = {}; setInc(); drawSide(); } })]));
    S.players.forEach(function (p) {
      var ph = photoOf(p), ck = el("input", { type: "checkbox", checked: !!set[p.id], "aria-label": "Include " + p.name });
      ck.addEventListener("change", function () { if (ck.checked) set[p.id] = 1; else delete set[p.id]; setInc(); });
      function edit(src) {
        studio(src, p.name + " · " + (p.position || "Player"), src ? 0 : 3 / 4).then(function (url) {
          if (!url) return; a.photos[p.id] = url; changed(true);
          if (prof.checked) call("action=set_profile", { player_id: p.id, url: url.replace(/#cut$/, "") }).then(function () { p.photo = url.replace(/#cut$/, ""); toast("Profile photo updated too", "ok"); }, function (e) { toast(e.message, "err"); });
        });
      }
      b.appendChild(el("div", { class: "wpa-pl" }, [ck,
        el("div", { class: "wpa-pl-ph" }, [ph ? el("img", { src: ph, alt: "" }) : el("span", { text: initials(p.name) })]),
        el("div", { class: "wpa-pl-i" }, [el("strong", { text: p.name }), el("span", { text: (p.position || "Player") + (p.shirt ? " · #" + p.shirt : "") }),
          el("code", { title: "Issued by the system. It can't be edited or reused.", text: "ID No. " + fmtId(p.uid) })]),
        el("div", { class: "wpa-pl-a" }, [
          el("button", { type: "button", class: "wpa-mini-btn", text: ph ? "Edit" : "Add", title: ph ? "Open this photo in the Photo Studio" : "Upload a photo", onclick: function () { edit(ph); } }),
          ph ? el("button", { type: "button", class: "wpa-mini-btn", text: "New", title: "Upload a different photo", onclick: function () { edit(null); } }) : null,
          a.photos[p.id] ? el("button", { type: "button", class: "wpa-mini-btn wpa-x", text: "Reset", title: "Use the profile photo again", onclick: function () { delete a.photos[p.id]; changed(true); } }) : null])
      ]));
    });
  }
  var LAYOUTS = [["hero", "1 large"], ["two", "2 photos"], ["three", "3 photos"], ["grid4", "4 grid"], ["grid6", "6 grid"]];
  function sidePages(b) {
    var a = S.album, NAMES = { cover: "Cover", squad: "Squad cards", photos: "Photo page", back: "Back cover" };
    a.pages.forEach(function (pg, i) {
      var box = el("div", { class: "wpa-pgc" });
      box.appendChild(el("div", { class: "wpa-pgc-h" }, [el("strong", { text: (i + 1) + ". " + NAMES[pg.type] }), el("div", {}, [
        el("button", { type: "button", class: "wpa-mini-btn", text: "↑", title: "Move up", disabled: i === 0 ? "disabled" : null, onclick: function () { a.pages.splice(i - 1, 0, a.pages.splice(i, 1)[0]); changed(true); } }),
        el("button", { type: "button", class: "wpa-mini-btn", text: "↓", title: "Move down", disabled: i === a.pages.length - 1 ? "disabled" : null, onclick: function () { a.pages.splice(i + 1, 0, a.pages.splice(i, 1)[0]); changed(true); } }),
        el("button", { type: "button", class: "wpa-mini-btn wpa-x", text: "✕", title: "Remove", onclick: function () { if (!confirm("Remove this section?")) return; a.pages.splice(i, 1); changed(true); } })])]));
      if (pg.type !== "cover" && pg.type !== "back") {
        var ti = el("input", { type: "text", value: pg.title || "", maxlength: 120, placeholder: "Section title" }); ti.addEventListener("input", function () { pg.title = ti.value; changed(); });
        box.appendChild(ti);
      }
      if (pg.type === "squad") {
        var per = el("select", {}, [4, 6, 9, 12].map(function (n) { return el("option", { value: n, text: n + " players per page" }); })); per.value = pg.per || 9;
        per.addEventListener("change", function () { pg.per = +per.value; changed(); }); box.appendChild(per);
        box.appendChild(el("small", { class: "wa-muted", text: "Pick players and edit their photos on the Players tab. Extra pages are added automatically." }));
      }
      if (pg.type === "cover") {
        box.appendChild(el("div", { class: "wpa-slot" }, [pg.image ? el("img", { src: pg.image, alt: "" }) : el("span", { text: "None", title: "No cover photo: the crest design is used" }),
          el("div", {}, [el("button", { type: "button", class: "wpa-mini-btn", text: pg.image ? "Edit" : "Add photo", onclick: function () { studio(pg.image || null, "Cover photo").then(function (u) { if (u) { pg.image = u; changed(true); } }); } }),
            pg.image ? el("button", { type: "button", class: "wpa-mini-btn wpa-x", text: "Remove", onclick: function () { pg.image = ""; changed(true); } }) : null])]));
      }
      if (pg.type === "back") {
        var tx = el("textarea", { rows: 3, maxlength: 600, placeholder: "A short message for the back cover (optional)" }); tx.value = pg.text || "";
        tx.addEventListener("input", function () { pg.text = tx.value; changed(); }); box.appendChild(tx);
      }
      if (pg.type === "photos") {
        var lay = el("div", { class: "wpa-chips" });
        LAYOUTS.forEach(function (l) { lay.appendChild(el("button", { type: "button", class: "wpa-chip" + ((pg.layout || "grid4") === l[0] ? " on" : ""), text: l[1], onclick: function () { pg.layout = l[0]; changed(true); } })); });
        box.appendChild(lay);
        pg.items = pg.items || [];
        for (var k = 0; k < (SLOTS[pg.layout || "grid4"]); k++) (function (k) {
          var it = pg.items[k] || (pg.items[k] = { url: "", caption: "" });
          var cap = el("input", { type: "text", value: it.caption || "", maxlength: 160, placeholder: "Caption" }); cap.addEventListener("input", function () { it.caption = cap.value; changed(); });
          box.appendChild(el("div", { class: "wpa-slot" }, [it.url ? el("img", { src: it.url, alt: "" }) : el("span", { text: "Photo " + (k + 1) }),
            el("div", {}, [el("button", { type: "button", class: "wpa-mini-btn", text: it.url ? "Edit" : "Add", onclick: function () { studio(it.url || null, (pg.title || "Photo page") + " · photo " + (k + 1)).then(function (u) { if (u) { it.url = u; changed(true); } }); } }),
              it.url ? el("button", { type: "button", class: "wpa-mini-btn wpa-x", text: "Remove", onclick: function () { it.url = ""; changed(true); } }) : null]), cap]));
        })(k);
      }
      b.appendChild(box);
    });
    var has = function (t) { return a.pages.some(function (p) { return p.type === t; }); };
    b.appendChild(el("div", { class: "wpa-chips wpa-add" }, [
      !has("cover") ? el("button", { type: "button", class: "wpa-chip", text: "+ Cover", onclick: function () { a.pages.unshift({ type: "cover", title: "" }); changed(true); } }) : null,
      el("button", { type: "button", class: "wpa-chip", text: "+ Squad cards", onclick: function () { a.pages.splice(has("back") ? a.pages.length - 1 : a.pages.length, 0, { type: "squad", title: "The Squad", per: 9, players: (a.pages.filter(function (p) { return p.type === "squad"; })[0] || {}).players || [] }); changed(true); } }),
      el("button", { type: "button", class: "wpa-chip", text: "+ Photo page", onclick: function () { a.pages.splice(has("back") ? a.pages.length - 1 : a.pages.length, 0, { type: "photos", title: "Gallery", layout: "grid4", items: [] }); changed(true); } }),
      !has("back") ? el("button", { type: "button", class: "wpa-chip", text: "+ Back cover", onclick: function () { a.pages.push({ type: "back", title: "", text: "" }); changed(true); } }) : null]));
  }
  var prevT = 0;
  function drawPreview() {
    clearTimeout(prevT);
    prevT = setTimeout(function () {
      if (!preview) return;
      var pages = buildPages(), w = Math.min(preview.clientWidth - 8, 620), k = Math.max(0.2, w / PW);
      preview.innerHTML = "";
      preview.appendChild(el("p", { class: "wpa-pcount", text: pages.length + " pages · A4" }));
      pages.forEach(function (p, i) {
        var sh = el("div", { class: "wpa-sheet", style: { width: PW * k + "px", height: PH * k + "px" } }, [p]);
        p.style.transform = "scale(" + k + ")"; preview.appendChild(sh);
      });
    }, 60);
  }
  function printAlbum() {
    var old = document.getElementById("wpa-print"); if (old) old.remove();
    var box = el("div", { id: "wpa-print" }, buildPages());
    document.body.appendChild(box);
    var imgs = [].slice.call(box.querySelectorAll("img"));
    toast("Preparing " + box.children.length + " pages…");
    Promise.race([Promise.all(imgs.map(function (i) { return i.complete ? 0 : new Promise(function (r) { i.onload = i.onerror = r; }); })), new Promise(function (r) { setTimeout(r, 6000); })]).then(function () {
      document.documentElement.classList.add("wpa-printing");
      var done = function () { document.documentElement.classList.remove("wpa-printing"); box.remove(); window.removeEventListener("afterprint", done); };
      window.addEventListener("afterprint", done);
      window.print();
      setTimeout(function () { if (!window.matchMedia || !window.matchMedia("print").matches) done(); }, 1500);
    });
  }

  // ------------------------------------------------------------------ page
  function render(root) {
    S.root = root; root.innerHTML = "";
    root.appendChild(el("p", { class: "wa-muted", text: "Loading…" }));
    call("action=meta").then(function (m) { S.meta = m; S.meta.org = m.org || { name: "Western Conference", logo: "" }; renderList(); },
      function (e) { root.innerHTML = ""; root.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });
  }
  window.addEventListener("resize", function () { if (S.album && preview) drawPreview(); });

  var css = [
    ".wpa-top{display:flex;justify-content:space-between;gap:16px;align-items:flex-end;flex-wrap:wrap}.wpa-top h1,.wpa-etop h1{font-size:28px;font-weight:700;margin:0}.wpa-top>div:first-child{max-width:640px}",
    ".wpa-tbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.wpa-in{padding:8px 10px;border:1px solid hsl(var(--input,214 32% 91%));border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:14px;min-width:200px}.wpa-in option,.wpa-side option{color:#111;background:#fff}",
    ".wpa-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr));gap:14px}",
    ".wpa-item{border:1px solid hsl(var(--border,214 32% 91%));border-radius:14px;overflow:hidden;background:hsl(var(--card,0 0% 100%));display:grid;grid-template-columns:120px minmax(0,1fr)}",
    ".wpa-mini{background:linear-gradient(160deg,var(--p),#050d1f);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:14px 8px;text-align:center;border-right:4px solid var(--a)}",
    ".wpa-mini strong{font-size:12px;text-transform:uppercase;letter-spacing:.06em}.wpa-mini small{font-size:10px;color:var(--a)}",
    ".wpa-item-b{padding:14px;display:grid;gap:4px;align-content:start;min-width:0}.wpa-item-b h3{margin:0;font-size:16px;font-weight:700}.wpa-item-b p{margin:0;font-size:13px}",
    ".wpa-item-acts{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}.wpa-badge{justify-self:start;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:#fef3c7;color:#92400e}.wpa-badge.fin{background:#dcfce7;color:#166534}",
    ".wpa-emptybox{border:2px dashed hsl(var(--border,214 32% 91%));border-radius:14px;padding:30px;text-align:center;grid-column:1/-1}.wpa-emptybox p{margin:6px 0 0;color:#6b7280;font-size:14px}",
    ".wpa-etop{display:flex;gap:12px;align-items:center;flex-wrap:wrap;justify-content:space-between}.wpa-etop h1{font-size:22px;flex:1;min-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".wpa-ed{display:grid;grid-template-columns:minmax(0,370px) minmax(0,1fr);gap:18px;align-items:start}",
    ".wpa-side{border:1px solid hsl(var(--border,214 32% 91%));border-radius:14px;background:hsl(var(--card,0 0% 100%));position:sticky;top:76px;max-height:calc(calc(var(--wvh,1vh)*100) - 96px);display:flex;flex-direction:column;min-width:0}",
    ".wpa-tabs{display:grid;grid-template-columns:repeat(3,1fr);border-bottom:1px solid hsl(var(--border,214 32% 91%))}.wpa-tabs button{background:none;border:0;padding:12px 4px;font:inherit;font-size:14px;font-weight:600;color:#6b7280;cursor:pointer;border-bottom:2px solid transparent}",
    ".wpa-tabs button[aria-selected=true]{color:inherit;border-color:#c9a227}",
    ".wpa-sb{overflow:auto;padding:14px;display:grid;gap:12px;align-content:start}",
    ".wpa-f{display:grid;gap:5px;font-size:13px;font-weight:600}.wpa-f small{font-weight:400;color:#6b7280}",
    ".wpa-side input[type=text],.wpa-side select,.wpa-side textarea{width:100%;padding:8px 10px;border:1px solid hsl(var(--input,214 32% 91%));border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:14px;font-weight:400;box-sizing:border-box}",
    ".wpa-chips{display:flex;flex-wrap:wrap;gap:6px}.wpa-chip{border:1px solid hsl(var(--border,214 32% 91%));background:transparent;color:inherit;border-radius:999px;padding:6px 12px;font:inherit;font-size:13px;cursor:pointer}",
    ".wpa-chip.on{background:#0a1f44;border-color:#0a1f44;color:#fff}html.dark .wpa-chip.on{background:#c9a227;border-color:#c9a227;color:#0a1f44}",
    ".wpa-cols{display:flex;gap:14px;align-items:center;flex-wrap:wrap;font-weight:400}.wpa-cols label{display:flex;gap:6px;align-items:center}.wpa-cols input{width:34px;height:28px;border:0;padding:0;background:none}",
    ".wpa-link{background:none;border:0;color:#2563eb;font:inherit;font-size:13px;cursor:pointer;padding:0}html.dark .wpa-link{color:#93c5fd}",
    ".wpa-ck{display:flex;gap:8px;align-items:flex-start;font-size:13px}.wpa-ck input{margin-top:2px;width:16px;height:16px;accent-color:#c9a227}",
    ".wpa-note{margin:0;font-size:12px;color:#6b7280;background:rgba(201,162,39,.1);border-left:3px solid #c9a227;padding:8px 10px;border-radius:6px}html.dark .wpa-note{color:#d1d5db}",
    ".wpa-count{margin:0;font-size:13px;font-weight:600}",
    ".wpa-pl{display:grid;grid-template-columns:auto 44px minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid hsl(var(--border,214 32% 91%))}",
    ".wpa-pl input{width:16px;height:16px;accent-color:#c9a227}.wpa-pl-ph{width:44px;height:44px;border-radius:10px;overflow:hidden;background:linear-gradient(135deg,#0a1f44,#1d3d7a);color:#c9a227;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px}",
    ".wpa-pl-ph img{width:100%;height:100%;object-fit:cover;background:repeating-conic-gradient(#eef2f7 0 25%,#fff 0 50%) 0 0/10px 10px}",
    ".wpa-pl-i{display:grid;gap:1px;min-width:0;font-size:13px}.wpa-pl-i strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wpa-pl-i span{color:#6b7280;font-size:12px}",
    ".wpa-pl-i code{font-size:11px;color:#0a1f44;background:rgba(201,162,39,.18);border-radius:4px;padding:1px 5px;justify-self:start;font-variant-numeric:tabular-nums}html.dark .wpa-pl-i code{color:#fde68a}",
    ".wpa-pl-a{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}",
    ".wpa-mini-btn{border:1px solid hsl(var(--border,214 32% 91%));background:transparent;color:inherit;border-radius:6px;padding:4px 8px;font:inherit;font-size:12px;cursor:pointer}.wpa-mini-btn[disabled]{opacity:.35;cursor:default}.wpa-x{color:#b91c1c}html.dark .wpa-x{color:#fca5a5}",
    ".wpa-pgc{border:1px solid hsl(var(--border,214 32% 91%));border-radius:10px;padding:10px;display:grid;gap:8px}.wpa-pgc-h{display:flex;justify-content:space-between;align-items:center;gap:8px}.wpa-pgc-h>div{display:flex;gap:4px}",
    ".wpa-slot{display:grid;grid-template-columns:60px minmax(0,1fr);gap:4px 10px;align-items:center;font-size:12px;color:#6b7280}.wpa-slot>img,.wpa-slot>span{width:60px;height:44px;object-fit:cover;border-radius:6px;background:rgba(127,127,127,.12);display:flex;align-items:center;justify-content:center;text-align:center;font-size:10px;grid-row:span 2}",
    ".wpa-slot>div{display:flex;gap:4px;flex-wrap:wrap}.wpa-add{padding-top:4px}",
    ".wpa-preview{display:grid;justify-items:center;gap:18px;padding:16px;border-radius:14px;background:repeating-linear-gradient(45deg,rgba(127,127,127,.06) 0 12px,transparent 12px 24px),hsl(var(--muted,210 40% 96%));min-width:0}",
    ".wpa-pcount{margin:0;font-size:12px;color:#6b7280;justify-self:start}",
    ".wpa-sheet{position:relative;overflow:hidden;box-shadow:0 10px 30px rgba(15,23,42,.25);border-radius:3px;background:#fff;flex:none}",
    ".wpa-sheet>.wpa-pg{position:absolute;left:0;top:0;transform-origin:0 0}",
    "#wpa-toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,20px);background:#0a1f44;color:#fff;padding:10px 16px;border-radius:10px;font-size:14px;opacity:0;pointer-events:none;transition:.25s;z-index:2147483600;border-left:4px solid #c9a227}",
    "#wpa-toast.show{opacity:1;transform:translate(-50%,0)}#wpa-toast.err{border-color:#ef4444}#wpa-toast.ok{border-color:#22c55e}",
    "@media (max-width:980px){.wpa-ed{grid-template-columns:minmax(0,1fr)}.wpa-side{position:static;max-height:none}}",
    "@media (max-width:640px){.wpa-item{grid-template-columns:1fr}.wpa-mini{flex-direction:row;border-right:0;border-bottom:4px solid var(--a)}.wpa-pl{grid-template-columns:auto 40px minmax(0,1fr)}.wpa-pl-a{grid-column:2/-1;justify-content:flex-start}}",
    // ---- the album template (A4 pages)
    ".wpa-pg{width:" + PW + "px;height:" + PH + "px;position:relative;overflow:hidden;background:#fff;color:#0f172a;font-family:Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}",
    ".wpa-pg *{box-sizing:border-box}.wpa-pg h1,.wpa-pg h2{font-family:Oswald,'Bebas Neue','Arial Narrow',Impact,sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.02em;margin:0}",
    ".wpa-crest{position:relative;border-radius:50%;background:linear-gradient(135deg,var(--p),var(--pd));color:var(--a);display:flex;align-items:center;justify-content:center;font-weight:800;overflow:hidden;flex:none;box-shadow:0 0 0 3px var(--a)}",
    ".wpa-crest img{position:absolute;inset:8%;width:84%;height:84%;object-fit:contain;background:#fff;border-radius:50%}.wpa-crest img+span{display:none}",
    ".wpa-crest-s{width:56px;height:56px;font-size:18px}.wpa-crest-m{width:58px;height:58px;font-size:18px;--p:#0a1f44;--pd:#06142c;--a:#c9a227}.wpa-crest-xl{width:230px;height:230px;font-size:72px;box-shadow:0 0 0 6px var(--a),0 25px 60px rgba(0,0,0,.45)}",
    ".wpa-mini .wpa-crest{--pd:#050d1f}",
    // cover
    ".wpa-cover,.wpa-back{background:radial-gradient(circle at 50% 38%,var(--p),var(--pd) 75%);color:#fff;display:flex;flex-direction:column;align-items:center}",
    ".wpa-cv-img{position:absolute;inset:0;background-size:cover;background-position:center}.wpa-cv-img::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(5,13,31,.55),rgba(5,13,31,.35) 40%,rgba(5,13,31,.92))}",
    ".wpa-cv-pat{position:absolute;inset:0;background:repeating-linear-gradient(-55deg,transparent 0 46px,rgba(255,255,255,.035) 46px 92px);pointer-events:none}",
    ".wpa-cv-pat::before{content:'';position:absolute;left:-10%;right:-10%;top:-120px;height:260px;background:var(--a);transform:rotate(-8deg);opacity:.95}.wpa-cv-pat::after{content:'';position:absolute;left:-10%;right:-10%;bottom:-150px;height:240px;background:var(--a);transform:rotate(-8deg);opacity:.95}",
    ".wpa-cv-top{position:relative;margin-top:170px;display:flex;align-items:center;gap:14px}.wpa-cv-top .wpa-crest{width:64px;height:64px;font-size:20px}",
    ".wpa-cv-top strong{display:block;font-size:22px;letter-spacing:.14em;text-transform:uppercase}.wpa-cv-top small{display:block;font-size:13px;letter-spacing:.32em;text-transform:uppercase;color:var(--a)}",
    ".wpa-cv-mid{position:relative;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;text-align:center;padding:0 60px}",
    ".wpa-cv-mid h1{font-size:76px;line-height:1;text-shadow:0 6px 24px rgba(0,0,0,.4)}.wpa-cv-title{margin:0;font-size:22px;letter-spacing:.28em;text-transform:uppercase;color:var(--a);font-weight:700}",
    ".wpa-cv-chips{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}.wpa-cv-chips span{border:1px solid rgba(255,255,255,.4);border-radius:999px;padding:7px 16px;font-size:14px;font-weight:600;letter-spacing:.04em;background:rgba(0,0,0,.18)}",
    ".wpa-cv-chips .wpa-gold{background:var(--a);border-color:var(--a);color:var(--p);text-transform:uppercase;letter-spacing:.12em}",
    ".wpa-cv-bot{position:relative;margin-bottom:150px;text-align:center}.wpa-cv-bot p{margin:0 0 10px;font-size:16px;font-style:italic;color:#e2e8f0}.wpa-cv-bot i{display:block;width:120px;height:4px;margin:0 auto;background:var(--a);border-radius:4px}",
    // inner pages
    ".wpa-head{display:flex;justify-content:space-between;align-items:center;gap:20px;padding:30px 44px 24px;background:linear-gradient(120deg,var(--p),var(--pd));color:#fff;border-bottom:6px solid var(--a)}",
    ".wpa-head-l,.wpa-head-r{display:flex;align-items:center;gap:14px;min-width:0}.wpa-head-r{text-align:right}",
    ".wpa-head small{display:block;font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--a);font-weight:700}.wpa-head h2{font-size:34px;line-height:1.05}",
    ".wpa-head-r strong{display:block;font-size:14px;letter-spacing:.1em;text-transform:uppercase}.wpa-head-r small{letter-spacing:.06em;text-transform:none;font-weight:600}",
    ".wpa-foot{position:absolute;left:0;right:0;bottom:0;height:46px;padding:0 44px;display:flex;align-items:center;justify-content:space-between;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#64748b;border-top:3px solid var(--a)}",
    ".wpa-foot b{color:var(--p)}",
    ".wpa-grid{position:absolute;left:44px;right:44px;top:150px;bottom:70px;display:grid;gap:18px}",
    ".wpa-g4{grid-template-columns:repeat(2,1fr);grid-template-rows:repeat(2,1fr)}.wpa-g6{grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(2,1fr)}.wpa-g9{grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr)}.wpa-g12{grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(3,1fr);gap:14px}",
    ".wpa-card{display:flex;flex-direction:column;border-radius:12px;overflow:hidden;background:#fff;box-shadow:0 6px 18px rgba(15,23,42,.14);border:1px solid #e2e8f0;min-height:0}",
    ".wpa-ph{position:relative;flex:1;min-height:0;background:linear-gradient(160deg,var(--p),var(--pd));overflow:hidden}",
    ".wpa-ph::before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(-55deg,transparent 0 16px,rgba(255,255,255,.05) 16px 32px)}",
    ".wpa-ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 20%}.wpa-cut img{object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 8px 14px rgba(0,0,0,.45))}",
    ".wpa-wm{position:absolute;right:-6px;top:-14px;font-family:Oswald,'Bebas Neue','Arial Narrow',Impact,sans-serif;font-weight:700;font-size:110px;line-height:1;color:rgba(255,255,255,.1)}",
    ".wpa-ini{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:44px;font-weight:800;color:var(--a)}",
    ".wpa-no{position:absolute;left:10px;top:10px;min-width:30px;height:30px;border-radius:8px;background:var(--a);color:var(--p);font-weight:800;font-size:15px;display:flex;align-items:center;justify-content:center;padding:0 6px;z-index:1}",
    ".wpa-nm{padding:9px 12px 10px;border-top:4px solid var(--a);display:grid;gap:1px;background:#fff}",
    ".wpa-nm strong{font-size:15px;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#0f172a}.wpa-nm span{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.12em;color:var(--p)}",
    ".wpa-nm em{font-style:normal;font-size:11px;color:#475569;font-variant-numeric:tabular-nums;letter-spacing:.06em}.wpa-nm em small{font-size:9px;text-transform:uppercase;letter-spacing:.14em;color:#94a3b8}",
    ".wpa-g12 .wpa-nm strong{font-size:13px}.wpa-g12 .wpa-wm{font-size:80px}.wpa-g4 .wpa-nm strong{font-size:19px}.wpa-g4 .wpa-wm{font-size:160px}",
    ".wpa-empty{grid-column:1/-1;text-align:center;color:#64748b;align-self:center}",
    ".wpa-pgrid{position:absolute;left:44px;right:44px;top:150px;bottom:70px;display:grid;gap:16px}",
    ".wpa-l-hero{grid-template-columns:1fr}.wpa-l-two{grid-template-rows:repeat(2,1fr)}.wpa-l-three{grid-template-columns:repeat(2,1fr);grid-template-rows:1.3fr 1fr}.wpa-l-three .wpa-fig:first-child{grid-column:1/-1}",
    ".wpa-l-grid4{grid-template-columns:repeat(2,1fr);grid-template-rows:repeat(2,1fr)}.wpa-l-grid6{grid-template-columns:repeat(2,1fr);grid-template-rows:repeat(3,1fr)}",
    ".wpa-fig{position:relative;margin:0;border-radius:12px;overflow:hidden;background:#e2e8f0;min-height:0;box-shadow:0 6px 18px rgba(15,23,42,.14)}.wpa-fig img{width:100%;height:100%;object-fit:cover;display:block}",
    ".wpa-fig figcaption{position:absolute;left:0;right:0;bottom:0;padding:22px 14px 10px;background:linear-gradient(transparent,rgba(5,13,31,.85));color:#fff;font-size:14px;font-weight:600;border-bottom:4px solid var(--a)}",
    ".wpa-ph-empty{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#94a3b8;font-size:14px;border:2px dashed #cbd5e1;border-radius:12px}",
    ".wpa-bk{position:relative;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;text-align:center;padding:0 90px}.wpa-bk .wpa-crest-xl{width:170px;height:170px;font-size:52px}",
    ".wpa-bk h2{font-size:44px}.wpa-bk p{margin:0;font-size:16px;line-height:1.6;color:#e2e8f0}.wpa-bk small{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--a)}",
    // styles
    ".wpa-s-modern.wpa-squad,.wpa-s-modern.wpa-photos{background:linear-gradient(180deg,#0b1220,#111a2e);color:#e2e8f0}.wpa-s-modern .wpa-card{background:#0f172a;border-color:rgba(255,255,255,.08)}",
    ".wpa-s-modern .wpa-nm{background:#0f172a}.wpa-s-modern .wpa-nm strong{color:#fff}.wpa-s-modern .wpa-nm span{color:var(--a)}.wpa-s-modern .wpa-nm em{color:#cbd5e1}.wpa-s-modern .wpa-foot{color:#94a3b8}.wpa-s-modern .wpa-foot b{color:var(--a)}",
    ".wpa-s-modern .wpa-head{background:transparent;border-bottom:2px solid var(--a)}.wpa-s-modern .wpa-card{border-radius:18px}",
    ".wpa-s-minimal .wpa-head{background:#fff;color:#0f172a;border-bottom:2px solid #0f172a}.wpa-s-minimal .wpa-head small{color:var(--p)}.wpa-s-minimal .wpa-card{box-shadow:none;border-radius:4px}.wpa-s-minimal .wpa-ph{background:#f1f5f9}",
    ".wpa-s-minimal .wpa-ph::before{display:none}.wpa-s-minimal .wpa-wm{color:rgba(15,23,42,.06)}.wpa-s-minimal .wpa-ini{color:#94a3b8}.wpa-s-minimal .wpa-nm{border-top:2px solid #0f172a}.wpa-s-minimal .wpa-fig{box-shadow:none;border-radius:4px}",
    ".wpa-s-minimal.wpa-cover,.wpa-s-minimal.wpa-back{background:#fff;color:#0f172a}.wpa-s-minimal .wpa-cv-pat::before,.wpa-s-minimal .wpa-cv-pat::after{opacity:.12}.wpa-s-minimal .wpa-cv-chips span{border-color:#cbd5e1;background:#fff}.wpa-s-minimal .wpa-cv-bot p,.wpa-s-minimal .wpa-bk p{color:#475569}",
    ".wpa-s-minimal .wpa-cv-mid h1{text-shadow:none;color:var(--p)}",
    // print
    "#wpa-print{display:none}",
    "@media print{@page{size:A4 portrait;margin:0}html.wpa-printing body>*:not(#wpa-print){display:none!important}html.wpa-printing #wpa-print{display:block}html.wpa-printing body{margin:0;background:#fff}",
    "#wpa-print .wpa-ph-empty{display:none}#wpa-print .wpa-fig:has(.wpa-ph-empty){visibility:hidden}#wpa-print .wpa-pg{transform:none!important;page-break-after:always;break-after:page;width:210mm;height:297mm}#wpa-print .wpa-pg>*{zoom:1}}"
  ].join("\n");
  var styled = false;
  function addCss() { if (styled) return; styled = true; if (window.__wcnlAdminBaseCss) window.__wcnlAdminBaseCss(); var s = document.createElement("style"); s.id = "wcnl-albums-css"; s.textContent = css; document.head.appendChild(s); }

  var Comp = null;
  window.__wcnlAdminAlbumsPage = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlPhotoAlbumsPage() {
      var ref = React.useRef(null);
      React.useEffect(function () { addCss(); render(ref.current); return function () { S.root = null; preview = null; }; }, []);
      return J.jsx("div", { ref: ref, className: "wa-page", style: { maxWidth: 1400 } });
    };
    return Comp;
  };
})();
