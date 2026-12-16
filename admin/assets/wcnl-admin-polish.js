/*!
 * WCNL admin: polish + missing actions (added 2026-12-13)
 * - Add Fixture, Register Player and New Disciplinary Record forms (post to the existing APIs)
 * - CSV export for fixtures/results, players and users
 * - Player "View" and record "View"/"Review" detail windows
 * - Header search: jump to any admin section, team or player
 * - Season label in the header (from Public Portal settings "season")
 * Everything refreshes the admin lists automatically after saving (window.__wcnlQC = React Query client).
 */
(function () {
  if (window.__wcnlAdm) return;
  var API = "/api/";
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function call(path, body, method) {
    return fetch(API + path, {
      method: method || (body ? "POST" : "GET"),
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = {}; try { j = t ? JSON.parse(t) : {}; } catch (e) { j = {}; }
        if (!r.ok || j.success === false) throw new Error(j.message || j.error || "Request failed (" + r.status + ")");
        return j;
      });
    });
  }
  function list(path) { return call(path).then(function (j) { var d = j.data != null ? j.data : j; return Array.isArray(d) ? d : (d && Array.isArray(d.items) ? d.items : []); }).catch(function () { return []; }); }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k === "value") n.value = v; else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function refresh() { try { window.__wcnlQC && window.__wcnlQC.invalidateQueries(); } catch (e) {} }
  function go(path) {
    var b = String(window.__WCNL_BASENAME || "").replace(/\/+$/, "");
    try { history.pushState({}, "", b + path); window.dispatchEvent(new PopStateEvent("popstate", { state: {} })); window.scrollTo(0, 0); }
    catch (e) { location.href = b + path; }
  }

  /* ---------- styles ---------- */
  var css = [
    ".wap-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(10,20,40,.55);display:flex;align-items:flex-start;justify-content:center;padding:calc(var(--wvh,1vh)*6) 14px;overflow:auto;animation:wapf .15s ease}",
    "@keyframes wapf{from{opacity:0}to{opacity:1}}",
    ".wap-m{background:#fff;color:#0f172a;border-radius:14px;width:100%;max-width:560px;box-shadow:0 24px 60px rgba(0,0,0,.3);font-family:Roboto,system-ui,-apple-system,Segoe UI,Arial,sans-serif;border-top:4px solid #c9a227}",
    ".wap-h{display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid #e5e7eb}",
    ".wap-h h3{margin:0;font-size:18px;font-weight:600;color:#0a1f44}",
    ".wap-x{border:0;background:transparent;font-size:22px;line-height:1;cursor:pointer;color:#64748b;padding:4px 8px;border-radius:8px}.wap-x:hover{background:#f1f5f9}",
    ".wap-b{padding:18px 20px;display:grid;gap:14px}",
    ".wap-g2{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:520px){.wap-g2{grid-template-columns:1fr}}",
    ".wap-f label{display:block;font-size:13px;font-weight:500;margin-bottom:5px;color:#334155}",
    ".wap-f input,.wap-f select,.wap-f textarea{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:9px 11px;font-size:14px;background:#fff;color:inherit;font-family:inherit}",
    ".wap-f textarea{min-height:70px;resize:vertical}",
    ".wap-f input:focus,.wap-f select:focus,.wap-f textarea:focus{outline:none;border-color:#0a1f44;box-shadow:0 0 0 3px rgba(10,31,68,.15)}",
    ".wap-f small{display:block;color:#64748b;font-size:12px;margin-top:4px}",
    ".wap-req{color:#dc2626}",
    ".wap-err{background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;border-radius:8px;padding:9px 12px;font-size:13px}",
    ".wap-a{display:flex;justify-content:flex-end;gap:10px;padding:14px 20px;border-top:1px solid #e5e7eb;flex-wrap:wrap}",
    ".wap-btn{border:1px solid #cbd5e1;background:#fff;color:#0f172a;border-radius:8px;padding:9px 16px;font-size:14px;font-weight:500;cursor:pointer;font-family:inherit}",
    ".wap-btn:hover{background:#f8fafc}",
    ".wap-btn.p{background:#0a1f44;border-color:#0a1f44;color:#fff}.wap-btn.p:hover{background:#13306a}",
    ".wap-btn[disabled]{opacity:.6;cursor:default}",
    ".wap-dl{display:grid;grid-template-columns:minmax(110px,38%) 1fr;gap:8px 14px;font-size:14px;margin:0}",
    ".wap-dl dt{color:#64748b}.wap-dl dd{margin:0;font-weight:500;word-break:break-word}",
    ".wap-pp{display:flex;gap:14px;align-items:center}",
    ".wap-av{width:64px;height:64px;border-radius:50%;background:#0a1f44;color:#c9a227;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:22px;overflow:hidden;flex:none;border:2px solid #c9a227}",
    ".wap-av img{width:100%;height:100%;object-fit:cover}",
    ".wap-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}",
    ".wap-st{background:#f8fafc;border:1px solid #e5e7eb;border-radius:10px;padding:10px;text-align:center}.wap-st b{display:block;font-size:20px;color:#0a1f44}.wap-st span{font-size:12px;color:#64748b}",
    ".wap-link{color:#0a1f44;font-weight:600;text-decoration:none}",
    ".wap-toast{position:fixed;right:18px;bottom:18px;z-index:2147483001;background:#0a1f44;color:#fff;border-left:4px solid #c9a227;padding:12px 16px;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.25);font:500 14px Roboto,system-ui,sans-serif;max-width:360px;animation:wapf .2s ease}",
    ".wap-toast.err{background:#7f1d1d;border-left-color:#fca5a5}",
    ".wap-sr{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:60;background:#fff;color:#0f172a;border:1px solid #e5e7eb;border-radius:10px;box-shadow:0 14px 34px rgba(0,0,0,.18);max-height:360px;overflow:auto;padding:6px;min-width:260px;font-family:Roboto,system-ui,sans-serif}",
    ".wap-sr .grp{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#94a3b8;padding:8px 10px 4px}",
    ".wap-sr button{display:flex;width:100%;text-align:left;gap:8px;align-items:center;border:0;background:transparent;padding:8px 10px;border-radius:7px;font-size:14px;cursor:pointer;color:inherit}",
    ".wap-sr button small{color:#64748b;margin-left:auto;font-size:12px}",
    ".wap-sr button:hover,.wap-sr button.on{background:#eef2ff}",
    ".wap-sr .none{padding:12px;color:#64748b;font-size:13px}",
    "html.dark .wap-m,html.dark .wap-sr{background:#0f1a2e;color:#e2e8f0;border-color:#1e2a44}",
    "html.dark .wap-h,html.dark .wap-a{border-color:#1e2a44}html.dark .wap-h h3{color:#f1d77a}",
    "html.dark .wap-x:hover{background:#1e2a44}",
    "html.dark .wap-f label{color:#cbd5e1}html.dark .wap-f small,html.dark .wap-dl dt{color:#94a3b8}",
    "html.dark .wap-f input,html.dark .wap-f select,html.dark .wap-f textarea{background:#0b1424;border-color:#334155;color:#e2e8f0}",
    "html.dark .wap-btn{background:#0b1424;border-color:#334155;color:#e2e8f0}html.dark .wap-btn:hover{background:#16233d}",
    "html.dark .wap-btn.p{background:#c9a227;border-color:#c9a227;color:#0a1f44}",
    "html.dark .wap-st{background:#0b1424;border-color:#1e2a44}html.dark .wap-st b{color:#f1d77a}",
    "html.dark .wap-link{color:#f1d77a}",
    "html.dark .wap-sr button:hover,html.dark .wap-sr button.on{background:#1e2a44}",
    "html.dark .wap-err{background:#3b1111;border-color:#7f1d1d;color:#fecaca}"
  ].join("\n");
  function addCss() { if (document.querySelector("style[data-wcnl=admin-polish]")) return; var s = el("style", { "data-wcnl": "admin-polish" }); s.textContent = css; document.head.appendChild(s); }

  function toast(msg, err) {
    addCss();
    var t = el("div", { class: "wap-toast" + (err ? " err" : ""), role: "status", text: msg });
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, err ? 6000 : 3500);
  }

  /* ---------- modal ---------- */
  function modal(title, body, actions) {
    addCss();
    var prevFocus = document.activeElement;
    var ov = el("div", { class: "wap-ov", role: "dialog", "aria-modal": "true", "aria-label": title });
    function close() { ov.remove(); document.removeEventListener("keydown", onKey, true); try { prevFocus && prevFocus.focus(); } catch (e) {} }
    function onKey(e) { if (e.key === "Escape") { e.stopPropagation(); close(); } }
    var foot = el("div", { class: "wap-a" });
    (actions || [{ label: "Close" }]).forEach(function (a) {
      foot.appendChild(el("button", { type: "button", class: "wap-btn" + (a.primary ? " p" : ""), text: a.label, onclick: function (e) { if (a.onClick) a.onClick(e, close, e.currentTarget); else close(); } }));
    });
    var m = el("div", { class: "wap-m" }, [
      el("div", { class: "wap-h" }, [el("h3", { text: title }), el("button", { type: "button", class: "wap-x", "aria-label": "Close", text: "×", onclick: close })]),
      el("div", { class: "wap-b" }, [body]),
      foot
    ]);
    ov.appendChild(m);
    ov.addEventListener("mousedown", function (e) { if (e.target === ov) close(); });
    document.addEventListener("keydown", onKey, true);
    document.body.appendChild(ov);
    setTimeout(function () { var f = m.querySelector("input,select,textarea"); if (f) f.focus(); }, 30);
    return { close: close, root: m };
  }
  function field(label, input, opt) {
    opt = opt || {};
    return el("div", { class: "wap-f" }, [el("label", {}, [label, opt.req ? el("span", { class: "wap-req", text: " *" }) : null]), input, opt.hint ? el("small", { text: opt.hint }) : null]);
  }
  function select(name, items, ph, val) {
    var s = el("select", { name: name });
    if (ph != null) s.appendChild(el("option", { value: "", text: ph }));
    items.forEach(function (it) { var o = typeof it === "object" ? it : { value: it, label: it }; var op = el("option", { value: o.value, text: o.label }); if (val != null && String(val) === String(o.value)) op.selected = true; s.appendChild(op); });
    return s;
  }
  function busy(btn, on, txt) { if (!btn) return; if (on) { btn._t = btn.textContent; btn.textContent = txt || "Saving…"; btn.disabled = true; } else { btn.textContent = btn._t || btn.textContent; btn.disabled = false; } }
  function showErr(box, msg) { var e = box.querySelector(".wap-err"); if (!e) { e = el("div", { class: "wap-err", role: "alert" }); box.insertBefore(e, box.firstChild); } e.textContent = msg; }
  function loading() { return el("div", { class: "wap-f", text: "Loading…" }); }
  function teamName(t) { return t.name || t.team_name || ""; }
  function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }

  /* ---------- Add Fixture ---------- */
  function addFixture(compId) {
    var box = el("div", { style: "display:grid;gap:14px" }, [loading()]);
    var mm = modal("Add fixture", box, [
      { label: "Cancel" },
      { label: "Save fixture", primary: true, onClick: function (e, close, btn) {
        var f = function (n) { var x = box.querySelector("[name=" + n + "]"); return x ? x.value.trim() : ""; };
        var d = { homeTeam: f("home"), awayTeam: f("away"), date: f("date"), time: f("time") || "15:00", venue: f("venue"), division: f("division"), status: f("status") || "scheduled", competition_id: f("comp") ? +f("comp") : null };
        if (!d.homeTeam || !d.awayTeam) return showErr(box, "Choose both the home and away team.");
        if (d.homeTeam === d.awayTeam) return showErr(box, "A team can't play itself. Pick two different teams.");
        if (!d.date) return showErr(box, "Choose the match date.");
        busy(btn, true);
        call("fixtures.php", d).then(function () { close(); refresh(); toast("Fixture added: " + d.homeTeam + " vs " + d.awayTeam); })
          .catch(function (err) { busy(btn, false); showErr(box, "Couldn't save the fixture. " + err.message); });
      } }
    ]);
    Promise.all([list("competitions.php?action=list"), list("teams.php?action=list"), list("venues.php?action=list"), list("divisions.php")]).then(function (r) {
      var comps = r[0], teams = r[1], venues = r[2], divs = r[3];
      var tnames = teams.map(teamName).filter(Boolean).sort();
      var home = select("home", tnames, "Choose team…"), away = select("away", tnames, "Choose team…");
      var comp = select("comp", comps.map(function (c) { return { value: c.id, label: c.name }; }), "No competition (friendly)", compId);
      function fillTeams() {
        var id = comp.value; if (!id) { swap(tnames); return; }
        list("competitions.php?action=teams&id=" + id).then(function (ct) { var n = ct.map(teamName).filter(Boolean).sort(); swap(n.length ? n : tnames); });
      }
      function swap(names) { [home, away].forEach(function (s) { var v = s.value; s.innerHTML = ""; s.appendChild(el("option", { value: "", text: "Choose team…" })); names.forEach(function (n) { var o = el("option", { value: n, text: n }); if (n === v) o.selected = true; s.appendChild(o); }); }); }
      comp.addEventListener("change", fillTeams);
      box.innerHTML = "";
      box.appendChild(field("Competition", comp, { hint: "Teams list narrows to the teams in this competition." }));
      box.appendChild(el("div", { class: "wap-g2" }, [field("Home team", home, { req: 1 }), field("Away team", away, { req: 1 })]));
      box.appendChild(el("div", { class: "wap-g2" }, [field("Date", el("input", { type: "date", name: "date", value: today() }), { req: 1 }), field("Kick-off time", el("input", { type: "time", name: "time", value: "15:00" }))]));
      box.appendChild(el("div", { class: "wap-g2" }, [
        field("Venue", select("venue", venues.map(function (v) { return v.name; }).filter(Boolean), "Venue to be confirmed")),
        field("Division", select("division", divs.map(function (d) { return d.name; }).filter(Boolean), "None"))
      ]));
      box.appendChild(field("Status", select("status", [{ value: "scheduled", label: "Scheduled" }, { value: "pending", label: "Pending confirmation" }], null, "scheduled")));
      if (compId) fillTeams();
      var f0 = box.querySelector("select"); f0 && f0.focus();
    });
    return mm;
  }

  /* ---------- Register Player ---------- */
  function addPlayer() {
    var box = el("div", { style: "display:grid;gap:14px" }, [loading()]);
    modal("Register player", box, [
      { label: "Cancel" },
      { label: "Register player", primary: true, onClick: function (e, close, btn) {
        var f = function (n) { var x = box.querySelector("[name=" + n + "]"); return x ? x.value.trim() : ""; };
        var d = { name: (f("first") + " " + f("last")).trim(), team: f("team"), position: f("position"), age: f("age") ? +f("age") : null, nationality: f("nat"), status: f("status") || "pending" };
        if (!f("first") || !f("last")) return showErr(box, "Enter the player's first and last name.");
        if (!d.position) return showErr(box, "Choose the player's position.");
        if (d.age != null && (d.age < 5 || d.age > 70)) return showErr(box, "Age looks wrong. Enter an age between 5 and 70.");
        busy(btn, true);
        call("players.php", d).then(function () { close(); refresh(); toast(d.name + " registered" + (d.team ? " for " + d.team : "")); })
          .catch(function (err) { busy(btn, false); showErr(box, "Couldn't register the player. " + err.message); });
      } }
    ]);
    list("teams.php?action=list").then(function (teams) {
      box.innerHTML = "";
      box.appendChild(el("div", { class: "wap-g2" }, [field("First name", el("input", { name: "first", autocomplete: "off" }), { req: 1 }), field("Last name", el("input", { name: "last", autocomplete: "off" }), { req: 1 })]));
      box.appendChild(el("div", { class: "wap-g2" }, [
        field("Team", select("team", teams.map(teamName).filter(Boolean).sort(), "Unassigned")),
        field("Position", select("position", ["Goalkeeper", "Defender", "Midfielder", "Striker"], "Choose…"), { req: 1 })
      ]));
      box.appendChild(el("div", { class: "wap-g2" }, [field("Age", el("input", { name: "age", type: "number", min: "5", max: "70" })), field("Nationality", el("input", { name: "nat", value: "Kenyan" }))]));
      box.appendChild(field("Registration status", select("status", [{ value: "pending", label: "Pending (needs approval)" }, { value: "registered", label: "Registered" }], null, "pending")));
      box.querySelector("input").focus();
    });
  }

  /* ---------- New Disciplinary Record ---------- */
  function addDiscipline() {
    var box = el("div", { style: "display:grid;gap:14px" }, [loading()]);
    var players = [];
    modal("New disciplinary record", box, [
      { label: "Cancel" },
      { label: "Save record", primary: true, onClick: function (e, close, btn) {
        var f = function (n) { var x = box.querySelector("[name=" + n + "]"); return x ? x.value.trim() : ""; };
        var pid = f("player"), p = players.filter(function (x) { return String(x.id) === pid; })[0];
        if (!p) return showErr(box, "Choose the player.");
        if (!f("offense")) return showErr(box, "Choose the offence.");
        var st = f("stype"), amt = f("amount"), mt = f("matches");
        if (st === "match_ban" && !(+mt > 0)) return showErr(box, "Enter how many matches the ban lasts.");
        if (st === "fine" && !(+amt > 0)) return showErr(box, "Enter the fine amount in KSh.");
        var d = { player_id: p.id, player: p.name || ((p.first_name || "") + " " + (p.last_name || "")).trim(), offense: f("offense"), description: f("desc"), sanctionType: st,
          sanctionValue: st === "fine" ? amt : (st === "warning" ? "Warning" : ""), matchBanMatches: st === "match_ban" ? +mt : 0, status: f("status") || "active", issuedBy: f("by"), issuedByType: "admin", matchDate: f("mdate") };
        busy(btn, true);
        call("disciplinary.php", d).then(function () { close(); refresh(); toast("Disciplinary record saved for " + d.player); })
          .catch(function (err) { busy(btn, false); showErr(box, "Couldn't save the record. " + err.message); });
      } }
    ]);
    list("players.php?action=list").then(function (ps) {
      players = ps;
      var sorted = ps.slice().sort(function (a, b) { return String(a.name || a.first_name).localeCompare(String(b.name || b.first_name)); });
      var psel = select("player", sorted.map(function (p) { return { value: p.id, label: (p.name || (p.first_name + " " + p.last_name)) + (p.team_name ? " — " + p.team_name : "") }; }), "Choose player…");
      var find = el("input", { type: "search", placeholder: "Type to filter players…", autocomplete: "off" });
      find.addEventListener("input", function () { var q = find.value.toLowerCase(); [].forEach.call(psel.options, function (o, i) { if (i) o.hidden = q && o.textContent.toLowerCase().indexOf(q) < 0; }); });
      var stype = select("stype", [{ value: "match_ban", label: "Match ban" }, { value: "fine", label: "Fine" }, { value: "warning", label: "Warning" }], null, "match_ban");
      var mWrap = field("Matches banned", el("input", { name: "matches", type: "number", min: "1", value: "1" }));
      var aWrap = field("Fine amount (KSh)", el("input", { name: "amount", type: "number", min: "0", step: "50" }));
      function sync() { mWrap.style.display = stype.value === "match_ban" ? "" : "none"; aWrap.style.display = stype.value === "fine" ? "" : "none"; }
      stype.addEventListener("change", sync);
      box.innerHTML = "";
      box.appendChild(field("Player", el("div", { style: "display:grid;gap:6px" }, [find, psel]), { req: 1 }));
      box.appendChild(el("div", { class: "wap-g2" }, [
        field("Offence", select("offense", ["Red Card", "Second Yellow Card", "Yellow Card Accumulation", "Violent Conduct", "Serious Foul Play", "Dissent", "Abusive Language", "Unsporting Behaviour", "Other"], "Choose…"), { req: 1 }),
        field("Match date", el("input", { name: "mdate", type: "date", value: today() }))
      ]));
      box.appendChild(field("Details", el("textarea", { name: "desc", placeholder: "What happened (optional)" })));
      box.appendChild(el("div", { class: "wap-g2" }, [field("Sanction", stype), el("div", {}, [mWrap, aWrap])]));
      box.appendChild(el("div", { class: "wap-g2" }, [
        field("Status", select("status", [{ value: "active", label: "Active" }, { value: "pending", label: "Pending review" }, { value: "served", label: "Served" }], null, "active")),
        field("Issued by", el("input", { name: "by", placeholder: "e.g. League Disciplinary Committee" }))
      ]));
      sync(); find.focus();
    });
  }

  /* ---------- details / player view ---------- */
  var LABELS = { player: "Player", team: "Team", team_name: "Team", offense: "Offence", description: "Details", sanction: "Sanction", status: "Status", remainingMatches: "Matches left", matchDate: "Match date", match: "Match",
    issuedBy: "Issued by", type: "Type", title: "Title", submittedBy: "Submitted by", submitted_by: "Submitted by", date: "Date", created_at: "Submitted", documents: "Documents", details: "Details", name: "Name", position: "Position", age: "Age", nationality: "Nationality" };
  function nice(k) { return LABELS[k] || String(k).replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, function (c) { return c.toUpperCase(); }); }
  function details(title, obj) {
    var dl = el("dl", { class: "wap-dl" });
    Object.keys(obj || {}).forEach(function (k) {
      var v = obj[k];
      if (/^(id|.*_id|teamId|playerId)$/.test(k) || v == null || v === "" || typeof v === "function") return;
      if (Array.isArray(v)) v = v.map(function (x) { return typeof x === "object" ? JSON.stringify(x) : x; }).join(", ");
      else if (typeof v === "object") v = Object.keys(v).map(function (kk) { return nice(kk) + ": " + v[kk]; }).join(" · ");
      if (v === "") return;
      dl.appendChild(el("dt", { text: nice(k) })); dl.appendChild(el("dd", { text: String(v) }));
    });
    if (!dl.children.length) dl.appendChild(el("dd", { text: "No further details recorded." }));
    modal(title, dl);
  }
  function viewPlayer(p, group) {
    var W = window.WCNL || {};
    var name = p.name || ((p.first_name || "") + " " + (p.last_name || "")).trim();
    var ini = name.split(/\s+/).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase();
    var av = el("div", { class: "wap-av", text: ini });
    var body = el("div", { style: "display:grid;gap:16px" }, [
      el("div", { class: "wap-pp" }, [av, el("div", {}, [
        el("div", { style: "font-size:18px;font-weight:600", text: name }),
        el("div", { style: "color:#64748b;font-size:14px", text: [p.position, p.team_name || (group && group.name)].filter(Boolean).join(" · ") })
      ])]),
      el("div", { class: "wap-stats" }, [
        el("div", { class: "wap-st" }, [el("b", { text: String(p.goals || 0) }), el("span", { text: "Goals" })]),
        el("div", { class: "wap-st" }, [el("b", { text: String(p.appearances || 0) }), el("span", { text: "Appearances" })]),
        el("div", { class: "wap-st" }, [el("b", { text: p.age ? String(p.age) : "–" }), el("span", { text: "Age" })])
      ]),
      el("dl", { class: "wap-dl" }, [el("dt", { text: "Status" }), el("dd", { text: p.status_label || String(p.status || "–").replace(/^./, function (c) { return c.toUpperCase(); }) }), el("dt", { text: "Shirt number" }), el("dd", { text: p.number != null ? "#" + p.number : "–" }), el("dt", { text: "Joined" }), el("dd", { text: p.source === "website" ? "Signed up on the website" + (p.registration && p.registration.ref ? " (" + p.registration.ref + ")" : "") : "Added by the league office" }), el("dt", { text: "Nationality" }), el("dd", { text: p.nationality || "–" })])
    ]);
    list("player_profile.php?action=list").then(function (ps) {
      var m = ps.filter(function (x) { return String(x.id) === String(p.id); })[0];
      if (m && m.photo) { av.textContent = ""; av.appendChild(el("img", { src: m.photo, alt: "" })); }
    });
    var acts = [{ label: "Edit / move team", onClick: function (e, close) { close(); editPlayer(p); } }, { label: "Change photo", onClick: function (e, close) { close(); go("/player-photos"); } }];
    if (W.playerUrl) acts.push({ label: "Open public profile", primary: true, onClick: function (e, close) { window.open(W.playerUrl(p.id, name), "_blank", "noopener"); close(); } });
    else acts.push({ label: "Close", primary: true });
    modal("Player profile", body, acts);
  }

  /* ---------- Edit player / move to a team (Update 81) ----------
     Saves only the fields shown here (goals and appearances are kept). The player shows in that team's coach
     portal straight away, and on the main website + team portal when the status is Registered or Suspended. */
  function editPlayer(p) {
    var box = el("div", { style: "display:grid;gap:14px" }, [loading()]);
    var orig = { team_id: p.team_id || "", status: p.status || "pending" };
    modal("Edit player", box, [
      { label: "Cancel" },
      { label: "Save changes", primary: true, onClick: function (e, close, btn) {
        var f = function (n) { var x = box.querySelector("[name=" + n + "]"); return x ? x.value.trim() : ""; };
        if (!f("first") || !f("last")) return showErr(box, "Enter the player's first and last name.");
        if (!f("position")) return showErr(box, "Choose the player's position.");
        var num = f("number");
        if (num !== "" && !(+num >= 0 && +num <= 99)) return showErr(box, "Shirt number must be between 0 and 99.");
        var d = { id: p.id, first_name: f("first"), last_name: f("last"), team_id: f("team") ? +f("team") : null, position: f("position"), number: num === "" ? null : +num, status: f("status") };
        busy(btn, true);
        call("players.php", d, "PUT").then(function (j) {
          close(); refresh();
          var tn = box.__teams.filter(function (t) { return String(t.id) === String(d.team_id); })[0];
          var moved = String(d.team_id || "") !== String(orig.team_id || "");
          toast(d.first_name + " " + d.last_name + " saved" + (moved ? (tn ? ". Now in " + teamName(tn) + "'s squad and coach portal" : ". Now unassigned") : ""));
        }).catch(function (err) { busy(btn, false); showErr(box, "Couldn't save. " + err.message); });
      } }
    ]);
    list("teams.php?action=list").then(function (teams) {
      box.__teams = teams; box.innerHTML = "";
      var pos = ["Goalkeeper", "Defender", "Midfielder", "Striker"]; if (p.position && pos.indexOf(p.position) < 0) pos.push(p.position);
      box.appendChild(el("div", { class: "wap-g2" }, [field("First name", el("input", { name: "first", value: p.first_name || "", autocomplete: "off" }), { req: 1 }), field("Last name", el("input", { name: "last", value: p.last_name || "", autocomplete: "off" }), { req: 1 })]));
      var tsel = select("team", teams.slice().sort(function (a, b) { return teamName(a).localeCompare(teamName(b)); }).map(function (t) { return { value: t.id, label: teamName(t) }; }), "Unassigned", p.team_id);
      box.appendChild(el("div", { class: "wap-g2" }, [field("Team", tsel, { hint: "The player shows in this team's coach portal straight away." }), field("Position", select("position", pos, "Choose…", p.position), { req: 1 })]));
      box.appendChild(el("div", { class: "wap-g2" }, [
        field("Shirt number", el("input", { name: "number", type: "number", min: "0", max: "99", value: p.number != null ? p.number : "" })),
        field("Status", select("status", [{ value: "registered", label: "Registered (shown on the website)" }, { value: "pending", label: "Awaiting approval" }, { value: "suspended", label: "Suspended" }, { value: "inactive", label: "Inactive (left the team)" }], null, p.status || "pending"))
      ]));
      box.appendChild(el("p", { style: "margin:0;font-size:13px;color:#64748b;line-height:1.5", text: "Coach portal: everyone in the team is listed (Awaiting approval and Inactive are marked). Main website and team portal: Registered and Suspended players. For a move between clubs with a fee or loan, use the Transfers Desk instead." }));
    });
  }

  /* ---------- CSV export ---------- */
  function csv(rows, cols, file) {
    if (!rows.length) { toast("Nothing to export yet.", true); return; }
    var q = function (v) { v = v == null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var out = [cols.map(function (c) { return q(c[1]); }).join(",")].concat(rows.map(function (r) { return cols.map(function (c) { return q(typeof c[0] === "function" ? c[0](r) : r[c[0]]); }).join(","); })).join("\r\n");
    var blob = new Blob(["﻿" + out], { type: "text/csv;charset=utf-8" });
    var a = el("a", { href: URL.createObjectURL(blob), download: file + "-" + today() + ".csv" });
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast("Exported " + rows.length + " row" + (rows.length === 1 ? "" : "s") + " to " + a.download);
  }
  function pick(r, keys) { for (var i = 0; i < keys.length; i++) if (r[keys[i]] != null && r[keys[i]] !== "") return r[keys[i]]; return ""; }
  function exportFixtures(view, compId) {
    var type = view === "results" ? "results" : "fixtures";
    list("fixtures.php?action=list&type=" + type).then(function (rows) {
      if (compId) rows = rows.filter(function (r) { return String(pick(r, ["competition_id", "competitionId"])) === String(compId); });
      csv(rows, [[function (r) { return pick(r, ["date", "fixture_date"]); }, "Date"], [function (r) { return pick(r, ["time", "fixture_time"]); }, "Time"],
        [function (r) { return pick(r, ["homeTeam", "home_team", "home_team_name"]); }, "Home"], [function (r) { var h = pick(r, ["homeScore", "home_score"]), a = pick(r, ["awayScore", "away_score"]); return h !== "" && a !== "" ? h + "-" + a : ""; }, "Score"],
        [function (r) { return pick(r, ["awayTeam", "away_team", "away_team_name"]); }, "Away"], [function (r) { return pick(r, ["competition", "competition_name"]); }, "Competition"],
        [function (r) { return pick(r, ["venue", "venue_name"]); }, "Venue"], [function (r) { return pick(r, ["referee", "referee_name"]); }, "Referee"], ["status", "Status"]], type);
    });
  }
  function exportPlayers() {
    list("players.php?action=list").then(function (rows) {
      csv(rows, [[function (r) { return r.name || (r.first_name + " " + r.last_name); }, "Name"], ["team_name", "Team"], ["position", "Position"], ["age", "Age"], ["nationality", "Nationality"], ["status", "Status"], ["goals", "Goals"], ["appearances", "Appearances"]], "players");
    });
  }
  function exportUsers() {
    list("users.php?action=list").then(function (rows) {
      csv(rows, [[function (r) { return pick(r, ["full_name", "name"]); }, "Name"], ["username", "Username"], ["email", "Email"], [function (r) { return pick(r, ["access_role_name", "role_name", "role"]); }, "Role"], [function (r) { return pick(r, ["team_name"]); }, "Team"], ["status", "Status"], [function (r) { return pick(r, ["last_login", "lastLogin"]); }, "Last login"]], "users");
    });
  }

  /* ---------- header search ---------- */
  var SECTIONS = [["Dashboard", "/"], ["Competitions", "/competitions"], ["Divisions & Teams", "/teams"], ["Team Portals", "/team-portals"], ["Fixtures & Results", "/fixtures"], ["Goals & Assists", "/goals-assists"],
    ["Player Photos", "/player-photos"], ["Venues & Pitches", "/venues"], ["Players & Registrations", "/players"], ["Referees", "/referees"], ["Disciplinary", "/disciplinary"], ["Pending Approvals", "/approvals"],
    ["Users & Roles", "/users"], ["News", "/news"], ["Sponsors", "/sponsors"], ["Gallery", "/gallery"], ["Community", "/community"], ["Statistics", "/statistics"], ["Season Statistics", "/season-statistics"],
    ["Reports", "/reports"], ["Communications", "/communications"], ["Email Center", "/email-center"], ["Contact Submissions", "/contact-submissions"], ["Public Portal", "/portal"], ["Site & Assistant", "/site-assistant"], ["System Settings", "/settings"]];
  var idx = null;
  function index() {
    if (idx) return idx;
    idx = Promise.all([list("teams.php?action=list"), list("players.php?action=list")]).then(function (r) { return { teams: r[0], players: r[1] }; });
    return idx;
  }
  function attachSearch(inp) {
    if (inp.__wap) return; inp.__wap = 1;
    inp.setAttribute("aria-label", "Search the admin panel"); inp.setAttribute("placeholder", "Search pages, teams, players…"); inp.setAttribute("autocomplete", "off");
    var wrap = inp.parentElement; var box = null, items = [], on = -1;
    function close() { if (box) { box.remove(); box = null; } items = []; on = -1; }
    function choose(it) { close(); inp.value = ""; inp.blur(); it.run(); }
    function render(q) {
      addCss();
      q = q.trim().toLowerCase();
      if (!q) { close(); return; }
      index().then(function (d) {
        if (document.activeElement !== inp && !box) return;
        var res = [];
        SECTIONS.forEach(function (s) { if (s[0].toLowerCase().indexOf(q) >= 0) res.push({ g: "Pages", label: s[0], run: function () { go(s[1]); } }); });
        d.teams.forEach(function (t) { var n = teamName(t); if (n && n.toLowerCase().indexOf(q) >= 0) res.push({ g: "Teams", label: n, sub: t.division || t.division_name || "", run: function () { go("/teams"); setTimeout(function () { fillSearch(n); }, 600); } }); });
        d.players.forEach(function (p) { var n = p.name || ((p.first_name || "") + " " + (p.last_name || "")); if (n.toLowerCase().indexOf(q) >= 0) res.push({ g: "Players", label: n, sub: p.team_name || "", run: function () { viewPlayer(p); } }); });
        res = res.slice(0, 14);
        if (!box) { box = el("div", { class: "wap-sr", role: "listbox" }); wrap.style.position = "relative"; wrap.appendChild(box); }
        box.innerHTML = ""; items = res; on = res.length ? 0 : -1;
        if (!res.length) { box.appendChild(el("div", { class: "none", text: "No pages, teams or players match “" + q + "”." })); return; }
        var last = "";
        res.forEach(function (it, i) {
          if (it.g !== last) { box.appendChild(el("div", { class: "grp", text: it.g })); last = it.g; }
          var b = el("button", { type: "button", class: i === 0 ? "on" : "", role: "option" }, [el("span", { text: it.label }), it.sub ? el("small", { text: it.sub }) : null]);
          b.addEventListener("mousedown", function (e) { e.preventDefault(); choose(it); });
          box.appendChild(b); it.btn = b;
        });
      });
    }
    function fillSearch(n) { var s = document.querySelector('main input[placeholder*="Search" i]'); if (!s) return; var set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(s, n); s.dispatchEvent(new Event("input", { bubbles: true })); }
    inp.addEventListener("input", function () { render(inp.value); });
    inp.addEventListener("focus", function () { index(); if (inp.value) render(inp.value); });
    inp.addEventListener("blur", function () { setTimeout(close, 150); });
    inp.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { close(); inp.blur(); return; }
      if (!items.length) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); on = (on + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length; items.forEach(function (it, i) { it.btn.className = i === on ? "on" : ""; }); items[on].btn.scrollIntoView({ block: "nearest" }); }
      if (e.key === "Enter") { e.preventDefault(); choose(items[Math.max(0, on)]); }
    });
  }

  /* ---------- season label ---------- */
  function season() {
    call("public_portal.php?action=get_settings").then(function (j) {
      var s = j && j.data && j.data.season; if (!s) return;
      window.__wcnlSeason = String(s).replace("-", "/");
      paintSeason();
    }).catch(function () {});
  }
  function paintSeason() {
    if (!window.__wcnlSeason) return;
    [].forEach.call(document.querySelectorAll(".wcnl-season-label"), function (n) { var t = window.__wcnlSeason + (n.getAttribute("data-suffix") || ""); if (n.textContent !== t) n.textContent = t; });
  }

  function scan() {
    [].forEach.call(document.querySelectorAll('header input[type=text]'), function (i) { if (/search/i.test(i.getAttribute("placeholder") || "")) attachSearch(i); });
    paintSeason();
  }
  function boot() {
    addCss(); scan(); season();
    new MutationObserver(function () { clearTimeout(boot._t); boot._t = setTimeout(scan, 120); }).observe(document.body, { childList: true, subtree: true });
  }
  window.__wcnlAdm = { go: go, toast: toast, modal: modal, details: details, addFixture: addFixture, addPlayer: addPlayer, addDiscipline: addDiscipline, viewPlayer: viewPlayer,
    exportFixtures: exportFixtures, exportPlayers: exportPlayers, exportUsers: exportUsers, csv: csv };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
