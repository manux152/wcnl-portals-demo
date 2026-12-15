/*!
 * WCNL admin: profile pictures for every admin-panel account (added 2026-12-15, Update 58).
 * - "Profile picture" in the account menu (top right) and a camera button on the sidebar avatar open a small
 *   window: upload or take a photo, polish it in the Photo Studio (crop, straighten, light, colour, filters,
 *   background removal), save, or remove it.
 * - Pictures replace the initials circles wherever an account's name is shown (header, sidebar, Users list,
 *   user details). Admins also get a camera button on other accounts in the Users list.
 * API: api/user_photos.php. Needs wcnl-photo-studio.js (WCNL.photoStudio, WCNL.readFile).
 */
(function () {
  if (window.__wcnlAdminProfile) return; window.__wcnlAdminProfile = 1;
  var W = (window.WCNL = window.WCNL || {});
  var API = "/api/user_photos.php";
  var S = { list: [], byName: {}, me: 0, admin: false, loaded: false };
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function meUser() { try { return JSON.parse(localStorage.getItem("admin_user") || "null") || {}; } catch (e) { return {}; } }
  function call(qs, body) {
    return fetch(API + "?" + qs, { method: body ? "POST" : "GET", headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) throw new Error(j.message || "Request failed (" + r.status + ")"); return j; }); });
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) { var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v); }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function svg(d, sz) {
    var NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", sz || 16); s.setAttribute("height", sz || 16); s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "2"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round"); s.setAttribute("aria-hidden", "true");
    p.setAttribute("d", d); s.appendChild(p); return s;
  }
  var CAM = "M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z";
  function norm(s) { return String(s || "").replace(/\s+/g, " ").trim().toLowerCase(); }
  function initialsOf(n) { return String(n || "").split(" ").filter(Boolean).map(function (w) { return w[0]; }).join("").toUpperCase(); }

  function load() {
    if (!token()) return Promise.resolve();
    return call("action=list").then(function (j) {
      S.list = j.data || []; S.me = j.me; S.admin = !!j.can_edit_others; S.loaded = true; S.byName = {};
      S.list.forEach(function (u) { if (u.name) S.byName[norm(u.name)] = u; });
      queue();
    }).catch(function () {});
  }
  function mine() { return S.list.filter(function (u) { return u.id === S.me; })[0] || { id: S.me, name: meUser().full_name || "", photo: "" }; }

  // ---------------------------------------------------------------- show pictures in place of initials
  function personFor(av) {
    var txt = (av.textContent || "").trim();
    if (!/^[A-Z]{1,3}$/.test(txt.replace(/\s/g, "").toUpperCase()) || txt.length > 4) return null;
    var box = av.parentElement, hops = 0;
    while (box && hops < 3) {
      var t = norm(box.textContent);
      for (var k in S.byName) {
        var u = S.byName[k];
        if (t.indexOf(k) >= 0 && initialsOf(u.name).indexOf(txt.toUpperCase().slice(0, 2)) === 0) return u;
      }
      // the sidebar/header show the signed-in account
      var me = meUser();
      if (me.full_name && t.indexOf(norm(me.full_name)) >= 0 && initialsOf(me.full_name).indexOf(txt.toUpperCase().slice(0, 2)) === 0) return mine();
      box = box.parentElement; hops++;
    }
    return null;
  }
  var t = null;
  function queue() { if (!t) t = setTimeout(scan, 120); }
  function scan() {
    t = null; if (!S.loaded) return;
    var root = document.getElementById("root"); if (!root) return;
    var cands = root.querySelectorAll(".rounded-full:not(img)");
    for (var i = 0; i < cands.length; i++) {
      var av = cands[i];
      if (av.closest(".wpf-skip,[data-wcnl-noavatar]") || av.querySelector("svg:not(.wpf-cam svg),img:not(.wpf-img)")) continue;
      var u = personFor(av);
      var img = av.querySelector(":scope > img.wpf-img");
      if (!u) { if (img) img.remove(); continue; }
      av.classList.add("wpf-av");
      if (u.photo) {
        if (!img) { img = el("img", { class: "wpf-img", alt: "" }); av.appendChild(img); }
        if (img.getAttribute("src") !== u.photo) img.setAttribute("src", u.photo);
      } else if (img) img.remove();
      var canEdit = u.id === S.me || S.admin;
      if (canEdit && av.offsetWidth >= 30 && !av.querySelector(":scope > .wpf-cam") && !av.closest("button,[role=menuitem],a")) {
        (function (user) {
          var b = el("span", { class: "wpf-cam", role: "button", tabindex: "0", title: user.id === S.me ? "Change your profile picture" : "Change " + user.name + "'s picture", "aria-label": "Change profile picture" }, [svg(CAM, 13)]);
          b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); openEditor(user); });
          b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openEditor(user); } });
          av.appendChild(b);
        })(u);
      }
    }
    addMenuItem();
  }

  // account menu (top right): add "Profile picture"
  function addMenuItem() {
    var menus = document.querySelectorAll("[role=menu]");
    for (var i = 0; i < menus.length; i++) {
      var m = menus[i], me = meUser();
      if (m.querySelector(".wpf-mi") || !/log out/i.test(m.textContent) || (me.email && m.textContent.indexOf(me.email) < 0 && me.full_name && m.textContent.indexOf(me.full_name) < 0)) continue;
      var items = m.querySelectorAll("[role=menuitem]"); if (!items.length) continue;
      var ref = items[0], mi = ref.cloneNode(false);
      mi.classList.add("wpf-mi"); mi.removeAttribute("data-highlighted"); mi.removeAttribute("id");
      mi.appendChild(svg(CAM, 16)); mi.appendChild(document.createTextNode(" Profile picture"));
      mi.style.gap = "8px"; mi.addEventListener("click", function (e) { e.preventDefault(); document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); setTimeout(function () { openEditor(mine()); }, 60); });
      mi.addEventListener("pointerenter", function () { mi.setAttribute("data-highlighted", ""); }); mi.addEventListener("pointerleave", function () { mi.removeAttribute("data-highlighted"); });
      ref.parentNode.insertBefore(mi, ref);
    }
  }

  // ---------------------------------------------------------------- editor window
  function shrink(dataUrl) {
    return new Promise(function (res) {
      var im = new Image(); im.onload = function () {
        var s = Math.min(1, 640 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas");
        c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
        var png = /^data:image\/png/.test(dataUrl), g = c.getContext("2d");
        if (!png) { g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); }
        g.drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL(png ? "image/png" : "image/jpeg", 0.9));
      }; im.onerror = function () { res(dataUrl); }; im.src = dataUrl;
    });
  }
  function openEditor(user) {
    css();
    var bg = el("div", { class: "wpf-bg", role: "dialog", "aria-modal": "true", "aria-label": "Profile picture" });
    function close() { bg.remove(); document.removeEventListener("keydown", esc, true); }
    function esc(e) { if (e.key === "Escape" && !document.querySelector(".wps")) { e.stopPropagation(); close(); } }
    var pv = el("div", { class: "wpf-pv" }), msg = el("div", { class: "wpf-msg", role: "status" });
    function drawPv() { pv.innerHTML = ""; if (user.photo) pv.appendChild(el("img", { src: user.photo, alt: "" })); else pv.appendChild(el("span", { text: initialsOf(user.name).slice(0, 2) || "?" })); rm.hidden = !user.photo; }
    function pick(capture) {
      var f = el("input", { type: "file", accept: "image/*", "data-wcnl-noedit": "1", style: "display:none" });
      if (capture) f.setAttribute("capture", "user");
      f.addEventListener("change", function () {
        var file = f.files && f.files[0]; f.remove(); if (!file) return;
        if (!W.photoStudio || !W.readFile) { msg.className = "wpf-msg err"; msg.textContent = "The photo editor did not load. Refresh the page and try again."; return; }
        W.readFile(file).then(function (u) { return W.photoStudio(u, { title: "Profile picture", aspect: 1, tab: "crop", colors: { primary: "#0a1f44", accent: "#c9a227" } }); })
          .then(function (out) { if (!out || typeof out !== "string") return; return shrink(out).then(save); });
      });
      document.body.appendChild(f); f.click();
    }
    function save(dataUrl) {
      msg.className = "wpf-msg"; msg.textContent = "Saving…";
      return call("action=save", { image: dataUrl, user_id: user.id }).then(function (j) { setPhoto(user.id, j.data.photo); user.photo = j.data.photo; drawPv(); msg.className = "wpf-msg ok"; msg.textContent = "Saved. Your new picture shows everywhere in the admin panel."; },
        function (e) { msg.className = "wpf-msg err"; msg.textContent = e.message; });
    }
    var rm = el("button", { type: "button", class: "wa-btn wpf-rm", text: "Remove picture", onclick: function () {
      call("action=remove", { user_id: user.id }).then(function () { setPhoto(user.id, ""); user.photo = ""; drawPv(); msg.className = "wpf-msg ok"; msg.textContent = "Picture removed."; }, function (e) { msg.className = "wpf-msg err"; msg.textContent = e.message; });
    } });
    var box = el("div", { class: "wpf-m" }, [
      el("div", { class: "wpf-h" }, [el("h3", { text: user.id === S.me ? "Your profile picture" : user.name + "'s picture" }), el("button", { type: "button", class: "wpf-x", "aria-label": "Close", text: "×", onclick: close })]),
      el("div", { class: "wpf-row" }, [pv, el("div", { class: "wpf-txt" }, [
        el("p", { text: "Use a clear, friendly photo of your face. After choosing it you can crop, straighten, fix the light and colour, add a filter or remove the background before saving." }),
        el("div", { class: "wpf-btns" }, [
          el("button", { type: "button", class: "wa-btn wa-primary", onclick: function () { pick(false); } }, [svg("M12 16V4M7 9l5-5 5 5M4 20h16", 16), " Upload photo"]),
          el("button", { type: "button", class: "wa-btn", onclick: function () { pick(true); } }, [svg(CAM, 16), " Take a photo"]),
          user.photo ? el("button", { type: "button", class: "wa-btn", onclick: function () {
            if (!W.photoStudio) return;
            W.photoStudio(user.photo, { title: "Profile picture", aspect: 1, tab: "adjust", colors: { primary: "#0a1f44", accent: "#c9a227" } }).then(function (out) { if (out && typeof out === "string") shrink(out).then(save); });
          } }, [svg("M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4", 16), " Edit current"]) : null,
          rm
        ])
      ])]),
      msg
    ]);
    bg.appendChild(box); bg.addEventListener("click", function (e) { if (e.target === bg) close(); });
    document.addEventListener("keydown", esc, true); document.body.appendChild(bg); drawPv();
  }
  function setPhoto(id, url) {
    S.list.forEach(function (u) { if (u.id === id) u.photo = url; });
    if (!S.list.some(function (u) { return u.id === id; })) { var me = meUser(); S.list.push({ id: id, name: me.full_name || "", photo: url }); S.byName[norm(me.full_name)] = S.list[S.list.length - 1]; }
    var imgs = document.querySelectorAll("img.wpf-img"); for (var i = 0; i < imgs.length; i++) imgs[i].remove();
    queue();
  }
  W.openProfilePicture = function () { openEditor(mine()); };

  var styled = false;
  function css() {
    if (styled) return; styled = true;
    var s = el("style", { "data-wcnl": "admin-profile" });
    s.textContent = [
      ".wpf-av{position:relative;overflow:visible}",
      ".wpf-av>img.wpf-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:9999px;background:#fff;box-shadow:0 0 0 1.5px rgba(201,162,39,.7)}",
      ".wpf-cam{position:absolute;right:-3px;bottom:-3px;width:20px;height:20px;border-radius:50%;background:#0a1f44;color:#e6c65a;border:1.5px solid #c9a227;display:flex;align-items:center;justify-content:center;cursor:pointer;opacity:0;transition:opacity .15s;z-index:2}",
      ".wpf-av:hover>.wpf-cam,.wpf-cam:focus-visible{opacity:1}@media (hover:none){.wpf-cam{opacity:.95}}",
      ".wpf-bg{position:fixed;inset:0;background:rgba(2,6,23,.55);z-index:1000;display:flex;align-items:center;justify-content:center;padding:16px}",
      ".wpf-m{background:hsl(var(--card,0 0% 100%));color:hsl(var(--foreground,222 47% 11%));border-radius:14px;width:min(560px,100%);max-height:calc(var(--wvh,1vh)*90);overflow:auto;padding:18px;border:1px solid #c9a227}",
      ".wpf-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.wpf-h h3{margin:0;font-size:19px;font-weight:700}.wpf-x{background:none;border:0;font-size:24px;cursor:pointer;color:inherit}",
      ".wpf-row{display:flex;gap:18px;align-items:center}.wpf-txt{min-width:0}.wpf-txt p{margin:0 0 12px;font-size:13.5px;line-height:1.5;color:hsl(var(--muted-foreground,215 16% 47%))}",
      ".wpf-pv{flex:none;width:112px;height:112px;border-radius:50%;overflow:hidden;border:3px solid #c9a227;background:linear-gradient(135deg,#0a1f44,#1d3d7a);color:#e6c65a;display:flex;align-items:center;justify-content:center;font-size:36px;font-weight:700}",
      ".wpf-pv img{width:100%;height:100%;object-fit:cover;background:#fff}",
      ".wpf-btns{display:flex;flex-wrap:wrap;gap:8px}.wpf-btns .wa-btn{display:inline-flex;align-items:center;gap:6px}.wpf-rm{color:#dc2626!important;border-color:#fca5a5!important}.wpf-rm[hidden]{display:none!important}",
      ".wpf-msg{margin-top:12px;font-size:13.5px}.wpf-msg.ok{color:#16a34a}.wpf-msg.err{color:#dc2626}",
      "@media (max-width:560px){.wpf-row{flex-direction:column;text-align:center}.wpf-btns{justify-content:center}}"
    ].join("\n");
    document.head.appendChild(s);
  }
  css();

  new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) { var n = ms[i].addedNodes[j]; if (n.nodeType === 1 && !(n.classList && (n.classList.contains("wpf-img") || n.classList.contains("wpf-cam")))) { queue(); return; } if (n.nodeType === 3) { queue(); return; } }
  }).observe(document.documentElement, { childList: true, subtree: true });
  // (re)load after sign-in
  var lastTok = "";
  setInterval(function () { var tk = token(); if (tk && tk !== lastTok) { lastTok = tk; load(); } }, 1500);
  if (token()) { lastTok = token(); load(); }
})();
