/*!
 * WCNL admin: Player photos (added 2026-12-13)
 * Upload a profile photo for each player. Photos show to the left of player names everywhere on
 * the public site and team portals (Top scorers, Top assists, MVP, squads, Top Performers…).
 * Players without a photo show their initials. Images go through the site's image editor (crop/zoom)
 * and are stored in the shared database (wcnl_media).
 * API: /api/player_photos.php (admins and "Players" roles: all teams; "Team Portal" managers: own team).
 * Also used inside the Team Portals editor: WCNL.adminPhotoGrid(container, teamId).
 */
(function () {
  var W = (window.WCNL = window.WCNL || {});
  var API = "/api/player_photos.php";
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function call(qs, body) {
    return fetch(API + "?" + qs, { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) throw new Error(j.message || "Request failed (" + r.status + ")"); return j; }); });
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v;
      else if (k === "value") n.value = v; else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function initials(n) { return String(n || "?").split(/\s+/).filter(Boolean).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase(); }
  function readUrl(file) {
    return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = function () { rej(new Error("Couldn't read the file")); }; fr.readAsDataURL(file); });
  }
  function addCss() {
    if (window.__wcnlAdminBaseCss) window.__wcnlAdminBaseCss();
    if (document.querySelector("style[data-wcnl=admin-photos]")) return;
    var s = document.createElement("style"); s.setAttribute("data-wcnl", "admin-photos"); s.textContent = css; document.head.appendChild(s);
  }

  function face(p) {
    var box = el("span", { class: "wph-face", "data-ini": initials(p.name) });
    if (p.photo) { var img = el("img", { src: p.photo, alt: "", "data-wcnl-fallback": "1" }); img.onerror = function () { img.remove(); }; box.appendChild(img); }
    return box;
  }
  function tile(p) {
    var st = el("span", { class: "wph-st" });
    var holder = el("div", { class: "wph-fh" }, [face(p)]);
    var input = el("input", { type: "file", accept: "image/jpeg,image/png,image/webp,image/gif", hidden: "" });
    var rm = el("button", { type: "button", class: "wph-link", text: "Remove", hidden: p.photo ? null : "" });
    function refresh() { holder.innerHTML = ""; holder.appendChild(face(p)); if (p.photo) rm.removeAttribute("hidden"); else rm.setAttribute("hidden", ""); }
    input.addEventListener("change", function () {
      var f = input.files && input.files[0]; if (!f) return;
      st.textContent = "Uploading…"; st.className = "wph-st";
      readUrl(f).then(function (url) { return call("action=save", { player_id: p.id, image: url }); })
        .then(function (j) { p.photo = j.data.photo; refresh(); st.textContent = "Saved"; st.className = "wph-st ok"; })
        .catch(function (e) { st.textContent = e.message; st.className = "wph-st err"; })
        .then(function () { input.value = ""; });
    });
    rm.addEventListener("click", function () {
      st.textContent = "Removing…";
      call("action=remove", { player_id: p.id }).then(function () { p.photo = ""; refresh(); st.textContent = "Removed"; st.className = "wph-st ok"; })
        .catch(function (e) { st.textContent = e.message; st.className = "wph-st err"; });
    });
    return el("div", { class: "wph-tile" }, [holder,
      el("div", { class: "wph-info" }, [el("strong", { text: p.name }), el("span", { class: "wa-muted", text: p.position || "" }),
        el("div", { class: "wph-acts" }, [el("button", { type: "button", class: "wa-btn wph-up", text: p.photo ? "Change photo" : "Upload photo", onclick: function () { input.click(); } }), rm]), st]),
      input]);
  }
  function grid(box, teamId, q) {
    box.innerHTML = ""; box.appendChild(el("p", { class: "wa-muted", text: "Loading players…" }));
    return call("action=list&team_id=" + encodeURIComponent(teamId) + (q ? "&q=" + encodeURIComponent(q) : "")).then(function (j) {
      box.innerHTML = "";
      var list = j.data || [];
      if (!list.length) { box.appendChild(el("p", { class: "wa-muted", text: q ? "No players match that name." : "This team has no players yet." })); return; }
      var have = list.filter(function (p) { return p.photo; }).length;
      box.appendChild(el("p", { class: "wph-count", text: have + " of " + list.length + " players have a photo" }));
      var g = el("div", { class: "wph-grid" }); list.forEach(function (p) { g.appendChild(tile(p)); }); box.appendChild(g);
    }).catch(function (e) { box.innerHTML = ""; box.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });
  }
  W.adminPhotoGrid = function (box, teamId) { addCss(); return grid(box, teamId, ""); };

  function render(root) {
    root.innerHTML = "";
    var team = el("select", { class: "wg-in wph-in" });
    var q = el("input", { type: "search", class: "wg-in wph-in", placeholder: "Search a player…" });
    var box = el("div", {}, [el("p", { class: "wa-muted", text: "Loading teams…" })]);
    root.appendChild(el("p", { class: "wa-muted", text: "Add a profile photo for each player. It shows to the left of their name across the website and team portals: Top scorers, Top assists, MVP, squads and Top Performers. Players without a photo show their initials. Square, face-centred photos look best. Every photo opens in the Photo Studio first, where you can crop, adjust, add a filter or remove the background." }));
    root.appendChild(el("div", { class: "wph-bar" }, [team, q]));
    root.appendChild(box);
    var t = null;
    function load() { if (team.value) grid(box, team.value, q.value.trim()); }
    call("action=teams").then(function (j) {
      (j.data || []).forEach(function (x) { team.appendChild(el("option", { value: x.id, text: x.name })); });
      if (j.ownTeam) team.disabled = true;
      if (!(j.data || []).length) { box.innerHTML = ""; box.appendChild(el("p", { class: "wa-muted", text: "No teams yet." })); return; }
      load();
    }).catch(function (e) { box.innerHTML = ""; box.appendChild(el("p", { class: "wa-status wa-err", text: e.message })); });
    team.addEventListener("change", load);
    q.addEventListener("input", function () { clearTimeout(t); t = setTimeout(load, 300); });
  }

  var css = [
    ".wph-bar{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0}",
    ".wph-in{padding:8px 10px;border:1px solid hsl(var(--input,214 32% 91%));border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:14px;min-width:220px}",
    ".wph-in option{color:#111;background:#fff}",
    ".wph-count{font-size:13px;font-weight:600;margin:4px 0 10px;color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".wph-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}",
    ".wph-tile{display:flex;gap:12px;align-items:center;padding:12px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:12px;background:hsl(var(--card,0 0% 100%))}",
    ".wph-face{width:64px;height:64px;border-radius:999px;overflow:hidden;flex:none;position:relative;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#0a1f44,#1d3d7a);color:#c9a227;font-weight:700;font-size:22px;box-shadow:0 0 0 2px rgba(201,162,39,.55)}",
    ".wph-face::before{content:attr(data-ini)}.wph-face img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#fff}",
    ".wph-info{display:grid;gap:2px;min-width:0}.wph-info strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".wph-acts{display:flex;gap:10px;align-items:center;margin-top:4px}.wph-up{padding:5px 10px;font-size:13px}",
    ".wph-link{background:none;border:0;padding:0;font:inherit;font-size:13px;color:#b91c1c;cursor:pointer}html.dark .wph-link{color:#fca5a5}",
    ".wph-st{font-size:12px;color:hsl(var(--muted-foreground,215 16% 47%))}.wph-st.ok{color:#15803d}.wph-st.err{color:#b91c1c}html.dark .wph-st.ok{color:#86efac}html.dark .wph-st.err{color:#fca5a5}"
  ].join("\n");

  var Comp = null;
  window.__wcnlAdminPhotosPage = function (React, J) {
    if (Comp) return Comp;
    Comp = function WcnlPlayerPhotosPage() {
      var ref = React.useRef(null);
      React.useEffect(function () { addCss(); render(ref.current); }, []);
      return J.jsx("div", { ref: ref, className: "wa-page", style: { maxWidth: 1100 } });
    };
    return Comp;
  };
})();
