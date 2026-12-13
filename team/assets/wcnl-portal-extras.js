/*
 * WCNL public portal extras (added 2026-12-13): main site and team portals.
 *  - Media display: whole images and videos (no forced crop or zoom), set in admin
 *  - Footer feature: an image with a title, motto and vision above the site footer
 *  - Team portals: team colours (when the league admin allows it) and a "Team login" page
 *    at /<team>/manage where managers and coaches edit their footer and colours
 * Set window.WNCL_CONFIG.PORTAL = "main" or "team".
 */
(function () {
  "use strict";
  var W = window.WCNL = window.WCNL || {};
  var C = window.WNCL_CONFIG || {};
  var PORTAL = C.PORTAL || "main";
  var API = C.PORTAL_API || "/api";
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "value") n.value = v; else if (k === "checked") n.checked = !!v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function addStyle(id, text) { var s = document.getElementById(id); if (!s) { s = el("style", { id: id }); document.head.appendChild(s); } s.textContent = text; }
  function base() { return (window.__WCNL_BASENAME || "").replace(/\/$/, ""); }
  function teamSlug() { var p = location.pathname.slice(base().length).split("/").filter(Boolean); return p[0] || ""; }
  function mediaUrl(u) { if (!u) return ""; if (/^(https?:|data:|blob:)/.test(u)) return u; return u.charAt(0) === "/" ? u : "/" + u; }

  // ------------------------------------------------------------ media display
  function applyMedia(m) {
    m = m || {}; var fit = m.fit !== "cover", banners = m.banners === "contain", zoom = !!m.hover_zoom;
    var css = "";
    if (fit) css += "img.object-cover:not(.rounded-full):not(.absolute),video.object-cover:not(.absolute){object-fit:contain!important;background-color:rgba(15,23,42,.06)}" +
      ".wcnl-lightbox img,.wcnl-lightbox video{object-fit:contain!important}";
    if (fit && banners) css += "img.object-cover.absolute:not(.rounded-full),video.object-cover.absolute{object-fit:contain!important;background-color:rgba(15,23,42,.6)}";
    if (!zoom) css += "img,video{--tw-scale-x:1!important;--tw-scale-y:1!important}";
    addStyle("wcnl-media-fit", css);
  }

  // ------------------------------------------------------------ footer feature
  var FCSS = ".wcnl-ff{padding:2.5rem 1.5rem;border-bottom:1px solid rgba(255,255,255,.12)}.wcnl-ff-in{max-width:80rem;margin:0 auto;display:grid;gap:1.75rem;align-items:center;grid-template-columns:minmax(0,320px) 1fr}" +
    ".wcnl-ff.right .wcnl-ff-in{grid-template-columns:1fr minmax(0,320px)}.wcnl-ff.right .wcnl-ff-img{order:2}.wcnl-ff.center .wcnl-ff-in{grid-template-columns:1fr;text-align:center;justify-items:center}" +
    ".wcnl-ff.noimg .wcnl-ff-in{grid-template-columns:1fr}@media(max-width:760px){.wcnl-ff-in,.wcnl-ff.right .wcnl-ff-in{grid-template-columns:1fr}.wcnl-ff.right .wcnl-ff-img{order:0}}" +
    ".wcnl-ff-img img{display:block;width:100%;height:auto;max-height:260px;object-fit:contain;border-radius:12px}" +
    ".wcnl-ff h3{margin:0 0 .35rem;font-size:1.5rem;font-weight:700;letter-spacing:.02em}.wcnl-ff-motto{font-size:1.15rem;font-style:italic;margin:0 0 .6rem;opacity:.95}" +
    ".wcnl-ff-motto::before{content:'“'}.wcnl-ff-motto::after{content:'”'}.wcnl-ff-vision{margin:0;line-height:1.65;opacity:.85;white-space:pre-line;max-width:60rem}" +
    ".wcnl-ff-accent{display:inline-block;width:48px;height:3px;border-radius:2px;margin-bottom:.75rem}.wcnl-ff-login{display:inline-block;margin-top:.9rem;font-size:.8rem;opacity:.75;text-decoration:underline;color:inherit}";
  function footerNode(f, accent, loginLink) {
    var has = f && f.enabled && (f.image || f.title || f.motto || f.vision);
    if (!has && !loginLink) return null;
    var n = el("section", { class: "wcnl-ff " + ((f && f.layout) || "left") + (f && f.image ? "" : " noimg"), "data-wcnl-ff": "1" });
    var text = el("div", null, has ? [el("span", { class: "wcnl-ff-accent", style: "background:" + (accent || "#FFD700") }),
      f.title ? el("h3", { text: f.title }) : null, f.motto ? el("p", { class: "wcnl-ff-motto", text: f.motto }) : null,
      f.vision ? el("p", { class: "wcnl-ff-vision", text: f.vision }) : null] : []);
    if (loginLink) text.appendChild(el("a", { class: "wcnl-ff-login", href: loginLink, text: "Team login" }));
    n.appendChild(el("div", { class: "wcnl-ff-in" }, [has && f.image ? el("div", { class: "wcnl-ff-img" }, [el("img", { src: mediaUrl(f.image), alt: f.title || "", loading: "lazy" })]) : null, text]));
    if (!has) n.style.padding = ".5rem 1.5rem";
    return n;
  }
  function mountFooter(makeNode) {
    addStyle("wcnl-ff-css", FCSS);
    var current = null, key = "";
    function place() {
      var ft = document.querySelector("footer");
      if (!ft) return;
      if (current && current.parentNode === ft && ft.firstChild === current) return;
      var n = makeNode(); if (!n) return;
      current = n; ft.insertBefore(n, ft.firstChild);
    }
    new MutationObserver(function () { place(); }).observe(document.body, { childList: true, subtree: true });
    place();
    return function refresh() { if (current) current.remove(); current = null; place(); };
  }

  // ------------------------------------------------------------ team colours
  function hexToHsl(h) {
    h = (h || "").replace("#", ""); if (h.length !== 6) return null;
    var r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, s = 0, hh = 0;
    if (mx !== mn) { var d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
      hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh /= 6; }
    return { h: Math.round(hh * 360), s: Math.round(s * 100), l: Math.round(l * 100), lum: 0.2126 * r + 0.7152 * g + 0.0722 * b };
  }
  function hsl(o, dl) { return o.h + " " + o.s + "% " + Math.max(0, Math.min(100, o.l + (dl || 0))) + "%"; }
  function applyTheme(t) {
    t = t || {}; var css = "";
    var p = hexToHsl(t.primary), a = hexToHsl(t.accent);
    if (p) css += "--primary:" + hsl(p) + ";--team-primary:" + hsl(p) + ";--ring:" + hsl(p) + ";--primary-foreground:" + (p.lum > .6 ? "222 47% 11%" : "0 0% 100%") + ";" +
      "--gradient-hero:linear-gradient(135deg,hsl(" + hsl(p) + ") 0%,hsl(" + hsl(p, 10) + ") 100%);--shadow-card:0 4px 20px -4px hsl(" + hsl(p) + " / .15);";
    if (a) css += "--accent:" + hsl(a) + ";--team-accent:" + hsl(a) + ";--team-accent-dark:" + hsl(a, -8) + ";--accent-foreground:" + (a.lum > .55 ? "222 100% 15%" : "0 0% 100%") + ";" +
      "--gradient-accent:linear-gradient(135deg,hsl(" + hsl(a) + ") 0%,hsl(" + hsl(a, -8) + ") 100%);";
    addStyle("wcnl-team-theme", css ? ":root{" + css + "}" : "");
  }

  // ------------------------------------------------------------ main site
  function initMain() {
    var ready = W.extrasReady || Promise.resolve();
    ready.then(function () {
      var ex = W.extras || {};
      applyMedia(ex.media);
      if (ex.footer && ex.footer.enabled) mountFooter(function () { return footerNode(ex.footer, "#FFD700"); });
    });
  }

  // ------------------------------------------------------------ team portal
  var teamData = null;
  function initTeam() {
    applyMedia({ fit: "contain" });
    var slug = teamSlug();
    if (!slug) return;
    if (/\/manage\/?$/.test(location.pathname)) { manage(slug); }
    fetch(API + "/team_manage.php?action=public&slug=" + encodeURIComponent(slug)).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.success) return;
      teamData = j.data;
      applyMedia(j.data.media); applyTheme(j.data.theme);
      var login = base() + "/" + slug + "/manage";
      mountFooter(function () { return footerNode(teamData.footer, (teamData.theme && teamData.theme.footerAccent) || "hsl(var(--accent))", login); });
    }).catch(function () {});
  }

  // team manager page --------------------------------------------------------
  var MCSS = ".tm-bg{position:fixed;inset:0;z-index:2147483000;background:hsl(var(--background,220 20% 97%));overflow:auto;font-family:'DM Sans',system-ui,sans-serif;color:hsl(var(--foreground,222 47% 11%))}" +
    ".tm-top{background:hsl(var(--primary));color:hsl(var(--primary-foreground));padding:1rem 1.5rem;display:flex;align-items:center;gap:1rem}.tm-top h1{margin:0;font-size:1.25rem;flex:1}" +
    ".tm-top a,.tm-top button{color:inherit;background:transparent;border:1px solid currentColor;border-radius:999px;padding:.35rem .9rem;font-size:.85rem;cursor:pointer;text-decoration:none}" +
    ".tm-wrap{max-width:1000px;margin:0 auto;padding:1.5rem;display:grid;gap:1.25rem}.tm-card{background:hsl(var(--card,0 0% 100%));border-radius:.9rem;padding:1.25rem;box-shadow:0 4px 20px -4px rgba(0,0,0,.12);display:grid;gap:.9rem}" +
    ".tm-card h2{margin:0;font-size:1.1rem}.tm-muted{color:hsl(var(--muted-foreground,220 9% 46%));font-size:.88rem;margin:0}" +
    ".tm-f{display:grid;gap:.3rem}.tm-f label{font-weight:600;font-size:.85rem}.tm-f input,.tm-f textarea,.tm-f select{padding:.55rem .7rem;border:1px solid hsl(var(--border,220 13% 91%));border-radius:.5rem;font:inherit;background:#fff;color:#111}" +
    ".tm-row{display:flex;gap:.6rem;align-items:center;flex-wrap:wrap}.tm-btn{padding:.55rem 1.1rem;border-radius:.5rem;border:1px solid hsl(var(--border,220 13% 91%));background:#fff;color:#111;font-weight:600;cursor:pointer}" +
    ".tm-pri{background:hsl(var(--primary));color:hsl(var(--primary-foreground));border-color:transparent}.tm-ok{color:#15803d}.tm-err{color:#b91c1c}" +
    ".tm-colors{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:.8rem}.tm-color{display:flex;align-items:center;gap:.5rem;font-size:.85rem}.tm-color input[type=color]{width:42px;height:34px;border:1px solid #ccc;border-radius:6px;padding:2px;background:#fff}" +
    ".tm-presets{display:flex;gap:.5rem;flex-wrap:wrap}.tm-preset{display:flex;border-radius:999px;overflow:hidden;border:1px solid #ddd;cursor:pointer;padding:0;background:none}.tm-preset i{width:22px;height:22px;display:block}" +
    ".tm-prev{border-radius:.75rem;overflow:hidden;border:1px solid #ddd}.tm-prev-nav{padding:.7rem 1rem;font-weight:700;display:flex;justify-content:space-between}.tm-prev-body{padding:1rem;background:#f7f8fa;display:flex;gap:.6rem;align-items:center}" +
    ".tm-prev-btn{padding:.4rem .9rem;border-radius:.4rem;font-weight:700;font-size:.85rem}.tm-prev-foot{padding:.7rem 1rem;font-size:.85rem}" +
    ".tm-img{max-width:260px;max-height:160px;object-fit:contain;border-radius:.5rem;border:1px solid #ddd;background:#f3f4f6}" +
    ".tm-lock{padding:.8rem 1rem;border-radius:.6rem;background:#fef3c7;color:#92400e;font-size:.9rem}";
  function manage(slug) {
    addStyle("wcnl-tm-css", MCSS);
    var bg = el("div", { class: "tm-bg" }); document.body.appendChild(bg);
    var back = base() + "/" + slug;
    var tok = null; try { tok = sessionStorage.getItem("wcnl:tm:" + slug); } catch (e) {}
    function call(action, body) {
      return fetch(API + "/team_manage.php?action=" + action, { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", Authorization: "Bearer " + (tok || "") }, body: body ? JSON.stringify(body) : undefined })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.success) { var e = new Error(j.message || "Error " + r.status); e.status = r.status; throw e; } return j; }); });
    }
    function top(title, extra) { return el("div", { class: "tm-top" }, [el("h1", { text: title }), extra, el("a", { href: back, text: "Back to site" })]); }
    function login(msg) {
      bg.innerHTML = "";
      var u = el("input", { type: "text", autocomplete: "username" }), p = el("input", { type: "password", autocomplete: "current-password" }), st = el("p", { class: "tm-err", text: msg || "" });
      var go = el("button", { type: "submit", class: "tm-btn tm-pri", text: "Sign in" });
      var form = el("form", { class: "tm-card" }, [el("h2", { text: "Team login" }), el("p", { class: "tm-muted", text: "For this team's managers and coaches. Use the same username and password as the team/coach portal." }),
        el("div", { class: "tm-f" }, [el("label", { text: "Username or email" }), u]), el("div", { class: "tm-f" }, [el("label", { text: "Password" }), p]), st, el("div", { class: "tm-row" }, [go])]);
      form.addEventListener("submit", function (e) {
        e.preventDefault(); go.disabled = true; st.textContent = "";
        fetch(API + "/team_manage.php?action=login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: slug, username: u.value, password: p.value }) })
          .then(function (r) { return r.json(); }).then(function (j) {
            go.disabled = false;
            if (!j.success) { st.textContent = j.message || "Sign-in failed"; return; }
            tok = j.token; try { sessionStorage.setItem("wcnl:tm:" + slug, tok); } catch (e2) {}
            editor(j.user);
          }).catch(function () { go.disabled = false; st.textContent = "Network error. Try again."; });
      });
      bg.appendChild(top((teamData && teamData.name ? teamData.name + " · " : "") + "Team portal settings"));
      bg.appendChild(el("div", { class: "tm-wrap", style: "max-width:460px" }, [form]));
      u.focus();
    }
    function editor(user) {
      bg.innerHTML = ""; bg.appendChild(el("p", { class: "tm-muted", style: "padding:2rem", text: "Loading…" }));
      call("get").then(function (j) { draw(j.data, user); }).catch(function (e) { tok = null; try { sessionStorage.removeItem("wcnl:tm:" + slug); } catch (x) {} login(e.status === 401 ? "" : e.message); });
    }
    function draw(d, user) {
      bg.innerHTML = "";
      var out = el("button", { type: "button", text: "Sign out", onclick: function () { try { sessionStorage.removeItem("wcnl:tm:" + slug); } catch (e) {} tok = null; login(); } });
      bg.appendChild(top((teamData && teamData.name ? teamData.name + " · " : "") + "Team portal settings", out));
      var wrap = el("div", { class: "tm-wrap" }); bg.appendChild(wrap);
      // footer
      var f = d.footer || {};
      var en = el("input", { type: "checkbox", checked: f.enabled !== false && !!(f.title || f.motto || f.vision || f.image) || !!f.enabled });
      var title = el("input", { type: "text", maxlength: "120", value: f.title || "", placeholder: "e.g. " + ((teamData && teamData.name) || "Our club") });
      var motto = el("input", { type: "text", maxlength: "200", value: f.motto || "", placeholder: "e.g. Together we rise" });
      var vision = el("textarea", { rows: "4", maxlength: "1500", placeholder: "Our vision, mission or a short message to fans" }); vision.value = f.vision || "";
      var layout = el("select", null, [["left", "Image on the left"], ["right", "Image on the right"], ["center", "Centered"]].map(function (o) { return el("option", { value: o[0], text: o[1] }); })); layout.value = f.layout || "left";
      var img = f.image || "", prev = el("img", { class: "tm-img", alt: "", src: img ? mediaUrl(img) : "" }); if (!img) prev.style.display = "none";
      var fileIn = el("input", { type: "file", accept: "image/*", "data-wcnl-noedit": "1", style: "display:none" });
      var ist = el("span", { class: "tm-muted" });
      fileIn.addEventListener("change", function () {
        var file = fileIn.files[0]; if (!file) return;
        (W.editImage ? W.editImage(file, { aspect: null }) : Promise.resolve(file)).then(function (ed) {
          fileIn.value = ""; if (!ed) return;
          if (ed.size > 4 * 1024 * 1024) { ist.textContent = "Image is too large (max 4 MB). Choose a smaller size in the editor."; return; }
          ist.textContent = "Uploading…";
          var rd = new FileReader(); rd.onload = function () {
            call("upload", { image: rd.result }).then(function (j) { img = j.url; prev.src = mediaUrl(img); prev.style.display = ""; ist.textContent = "Image ready. Click Save footer to publish."; })
              .catch(function (e) { ist.textContent = e.message; });
          }; rd.readAsDataURL(ed);
        });
      });
      var fst = el("span");
      wrap.appendChild(el("section", { class: "tm-card" }, [el("h2", { text: "Footer: image, motto and vision" }),
        el("p", { class: "tm-muted", text: "Shown above the footer on every page of your team portal." }),
        el("label", { class: "tm-row" }, [en, el("span", { text: "Show this section" })]),
        el("div", { class: "tm-row" }, [prev, el("div", { class: "tm-f" }, [el("div", { class: "tm-row" }, [el("button", { type: "button", class: "tm-btn", text: img ? "Change image" : "Add image", onclick: function () { fileIn.click(); } }),
          el("button", { type: "button", class: "tm-btn", text: "Remove image", onclick: function () { img = ""; prev.style.display = "none"; } })]), ist, fileIn])]),
        el("div", { class: "tm-f" }, [el("label", { text: "Title" }), title]), el("div", { class: "tm-f" }, [el("label", { text: "Motto" }), motto]),
        el("div", { class: "tm-f" }, [el("label", { text: "Vision / message" }), vision]), el("div", { class: "tm-f" }, [el("label", { text: "Layout" }), layout]),
        el("div", { class: "tm-row" }, [el("button", { type: "button", class: "tm-btn tm-pri", text: "Save footer", onclick: function () {
          fst.className = ""; fst.textContent = "Saving…";
          call("save", { footer: { enabled: en.checked, image: img, title: title.value, motto: motto.value, vision: vision.value, layout: layout.value } })
            .then(function (j) { fst.className = "tm-ok"; fst.textContent = "Saved. Visitors see it now."; if (teamData) teamData.footer = j.data.footer; })
            .catch(function (e) { fst.className = "tm-err"; fst.textContent = e.message; });
        } }), fst])]));
      // colours
      var t = d.theme || {}, card = el("section", { class: "tm-card" }, [el("h2", { text: "Team colours" })]);
      if (!d.allow_theme) {
        card.appendChild(el("div", { class: "tm-lock", text: "Colour changes are turned off for this team. Ask the league admin to allow your team to set its own colours (Admin → Team Portals)." }));
      } else {
        var DEF = { primary: "#001f66", accent: "#ffd700", navBg: "#001433", navText: "#ffffff", footerBg: "#001433", footerText: "#ffffff", footerAccent: "#ffd700" };
        var LBL = { primary: "Main colour", accent: "Accent colour", navBg: "Menu bar", navText: "Menu text", footerBg: "Footer background", footerText: "Footer text", footerAccent: "Footer accent" };
        var vals = {}; Object.keys(DEF).forEach(function (k) { vals[k] = t[k] || DEF[k]; });
        var inputs = {};
        var pv = el("div", { class: "tm-prev" }), pNav = el("div", { class: "tm-prev-nav" }), pBody = el("div", { class: "tm-prev-body" }), pBtn = el("span", { class: "tm-prev-btn", text: "Accent button" }), pBtn2 = el("span", { class: "tm-prev-btn", text: "Main button" }), pFoot = el("div", { class: "tm-prev-foot" });
        pBody.appendChild(pBtn2); pBody.appendChild(pBtn); pv.appendChild(pNav); pv.appendChild(pBody); pv.appendChild(pFoot);
        function upd() {
          pNav.style.background = vals.navBg; pNav.style.color = vals.navText; pNav.innerHTML = ""; pNav.appendChild(el("span", { text: (teamData && teamData.name) || "Team" })); pNav.appendChild(el("span", { text: "Home  Fixtures  Squad" }));
          pBtn.style.background = vals.accent; pBtn.style.color = (hexToHsl(vals.accent) || {}).lum > .55 ? "#111" : "#fff";
          pBtn2.style.background = vals.primary; pBtn2.style.color = (hexToHsl(vals.primary) || {}).lum > .6 ? "#111" : "#fff";
          pFoot.style.background = vals.footerBg; pFoot.style.color = vals.footerText; pFoot.innerHTML = ""; pFoot.appendChild(el("span", { text: "Footer · " })); pFoot.appendChild(el("b", { text: "accent", style: "color:" + vals.footerAccent }));
        }
        var grid = el("div", { class: "tm-colors" }, Object.keys(DEF).map(function (k) {
          var i = inputs[k] = el("input", { type: "color", value: vals[k] }); i.addEventListener("input", function () { vals[k] = i.value; upd(); });
          return el("label", { class: "tm-color" }, [i, el("span", { text: LBL[k] })]);
        }));
        var PRE = [["Navy & gold", "#001f66", "#ffd700", "#001433", "#ffffff"], ["Red & white", "#b91c1c", "#ffffff", "#7f1d1d", "#ffffff"], ["Green & gold", "#166534", "#facc15", "#14532d", "#ffffff"],
          ["Sky & navy", "#0284c7", "#0b1f44", "#075985", "#ffffff"], ["Black & orange", "#111827", "#f97316", "#0b0f19", "#ffffff"], ["Purple & white", "#5b21b6", "#ffffff", "#3b0764", "#ffffff"]];
        var pre = el("div", { class: "tm-presets" }, PRE.map(function (p) {
          return el("button", { type: "button", class: "tm-preset", title: p[0], "aria-label": p[0], onclick: function () {
            vals = { primary: p[1], accent: p[2], navBg: p[3], navText: p[4], footerBg: p[3], footerText: p[4], footerAccent: p[2] };
            Object.keys(inputs).forEach(function (k) { inputs[k].value = vals[k]; }); upd();
          } }, [el("i", { style: "background:" + p[1] }), el("i", { style: "background:" + p[2] })]);
        }));
        var cst = el("span");
        card.appendChild(el("p", { class: "tm-muted", text: "Pick your club colours. Changes show on your team portal right after saving." }));
        card.appendChild(el("div", { class: "tm-f" }, [el("label", { text: "Quick presets" }), pre]));
        card.appendChild(grid); card.appendChild(pv);
        card.appendChild(el("div", { class: "tm-row" }, [el("button", { type: "button", class: "tm-btn tm-pri", text: "Save colours", onclick: function () {
          cst.className = ""; cst.textContent = "Saving…";
          call("save", { theme: vals }).then(function (j) { cst.className = "tm-ok"; cst.textContent = "Saved."; applyTheme(j.data.theme); })
            .catch(function (e) { cst.className = "tm-err"; cst.textContent = e.message; });
        } }), el("button", { type: "button", class: "tm-btn", text: "Reset to league colours", onclick: function () {
          call("save", { theme: {} }).then(function () { cst.className = "tm-ok"; cst.textContent = "Reset. The default colours are back."; applyTheme({}); }).catch(function (e) { cst.className = "tm-err"; cst.textContent = e.message; });
        } }), cst]));
        upd();
      }
      wrap.appendChild(card);
      wrap.appendChild(el("p", { class: "tm-muted", text: "Signed in as " + ((user && user.name) || "team staff") + ". Uploaded images open in the editor first, so you can crop and rotate them." }));
    }
    if (tok) editor(); else login();
  }

  W.applyTeamTheme = applyTheme;
  function start() { if (PORTAL === "team") initTeam(); else initMain(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
