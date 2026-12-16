/*
 * WCNL media editor (added 2026-12-13), used on every portal.
 * When someone picks or drops an image to upload, an editor opens first: crop (free or fixed
 * ratios), rotate, flip, brightness / contrast / saturation, straighten and resize. The edited
 * image then goes to the page's normal upload, so no upload form needs changing.
 * "Use original" skips editing. GIF and SVG files and videos are passed through unchanged.
 * Also available to scripts as WCNL.editImage(file) → Promise<File|null>.
 * Turn off with window.WNCL_CONFIG.MEDIA_EDITOR = false.
 */
(function () {
  "use strict";
  var W = window.WCNL = window.WCNL || {};
  function cfg() { return window.WNCL_CONFIG || {}; }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  var EDITABLE = /^image\/(jpeg|png|webp|bmp)$/i;
  function editable(f) { return f && EDITABLE.test(f.type || "") && f.size < 40 * 1024 * 1024; }

  var css = [
    ".wme-bg{position:fixed;inset:0;z-index:2147483600;background:rgba(8,12,24,.78);display:flex;align-items:center;justify-content:center;padding:12px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif}",
    ".wme{background:#111827;color:#e5e7eb;border-radius:14px;width:min(1100px,100%);max-height:100%;display:grid;grid-template-rows:auto 1fr auto;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.5)}",
    ".wme-top{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid #1f2937}.wme-top h3{margin:0;font-size:16px;font-weight:600;color:#fff;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".wme-main{display:grid;grid-template-columns:1fr 260px;min-height:0}@media(max-width:760px){.wme-main{grid-template-columns:1fr}.wme-side{max-height:calc(var(--wvh,1vh)*34)}}",
    ".wme-stage{position:relative;background:repeating-conic-gradient(#1f2937 0 25%,#111827 0 50%) 50%/20px 20px;display:flex;align-items:center;justify-content:center;min-height:300px;height:min(calc(var(--wvh,1vh)*68),620px);overflow:hidden;touch-action:none}",
    ".wme-stage canvas{max-width:100%;max-height:100%;display:block}",
    ".wme-crop{position:absolute;border:2px solid #fff;box-shadow:0 0 0 9999px rgba(0,0,0,.55);cursor:move}",
    ".wme-crop::before,.wme-crop::after{content:'';position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(rgba(255,255,255,.35) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.35) 1px,transparent 1px);background-size:33.33% 33.33%;background-position:-1px -1px}",
    ".wme-h{position:absolute;width:16px;height:16px;background:#fff;border-radius:3px;border:2px solid #111827}.wme-h.nw{left:-9px;top:-9px;cursor:nwse-resize}.wme-h.ne{right:-9px;top:-9px;cursor:nesw-resize}.wme-h.sw{left:-9px;bottom:-9px;cursor:nesw-resize}.wme-h.se{right:-9px;bottom:-9px;cursor:nwse-resize}",
    ".wme-side{padding:12px 14px;overflow:auto;display:grid;gap:14px;align-content:start;border-left:1px solid #1f2937}",
    ".wme-g{display:grid;gap:6px}.wme-g>span{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#9ca3af}",
    ".wme-row{display:flex;flex-wrap:wrap;gap:6px}.wme-b{background:#1f2937;color:#e5e7eb;border:1px solid #374151;border-radius:8px;padding:6px 10px;font-size:13px;cursor:pointer}.wme-b:hover{background:#273244}.wme-b.on{background:#2563eb;border-color:#2563eb;color:#fff}",
    ".wme-s{display:grid;grid-template-columns:86px 1fr 34px;align-items:center;gap:6px;font-size:13px}.wme-s input{width:100%;accent-color:#3b82f6}.wme-s b{font-weight:500;text-align:right;color:#9ca3af;font-size:12px}",
    ".wme-side select{background:#1f2937;color:#e5e7eb;border:1px solid #374151;border-radius:8px;padding:6px;font-size:13px}",
    ".wme-foot{display:flex;align-items:center;gap:8px;padding:10px 14px;border-top:1px solid #1f2937;flex-wrap:wrap}.wme-info{flex:1;font-size:12px;color:#9ca3af;min-width:140px}",
    ".wme-p{background:#2563eb;color:#fff;border:0;border-radius:8px;padding:8px 16px;font-weight:600;cursor:pointer}.wme-p:disabled{opacity:.6}",
    ".wme-x{background:transparent;border:0;color:#9ca3af;font-size:22px;line-height:1;cursor:pointer;padding:2px 6px}"
  ].join("");
  var styled = false;
  function addCss() { if (styled) return; styled = true; var s = document.createElement("style"); s.setAttribute("data-wcnl", "media-editor"); s.textContent = css; document.head.appendChild(s); }

  function loadImage(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () { res({ img: img, url: url }); };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error("Can't read this image")); };
      img.src = url;
    });
  }
  var filterOK = (function () { try { var c = document.createElement("canvas").getContext("2d"); return c && "filter" in c; } catch (e) { return false; } })();

  /** Draw the image with rotation/flip/straighten/filters at a given scale. */
  function renderBase(st, scale) {
    var img = st.img, rot = st.rot % 360, q = rot === 90 || rot === 270;
    var w = Math.round((q ? img.naturalHeight : img.naturalWidth) * scale), h = Math.round((q ? img.naturalWidth : img.naturalHeight) * scale);
    var c = document.createElement("canvas"); c.width = Math.max(1, w); c.height = Math.max(1, h);
    var x = c.getContext("2d");
    if (filterOK) x.filter = "brightness(" + st.br + "%) contrast(" + st.ct + "%) saturate(" + st.sa + "%)";
    x.translate(w / 2, h / 2);
    x.rotate((rot + st.tilt) * Math.PI / 180);
    if (st.tilt) { var a = Math.abs(st.tilt) * Math.PI / 180, k = Math.cos(a) + Math.sin(a) * Math.max(w / h, h / w); x.scale(k, k); }
    x.scale(st.fh ? -1 : 1, st.fv ? -1 : 1);
    x.drawImage(img, -img.naturalWidth * scale / 2, -img.naturalHeight * scale / 2, img.naturalWidth * scale, img.naturalHeight * scale);
    if (!filterOK && (st.br !== 100 || st.ct !== 100 || st.sa !== 100)) manualFilter(x, c.width, c.height, st);
    return c;
  }
  function manualFilter(x, w, h, st) {
    var d = x.getImageData(0, 0, w, h), p = d.data, b = st.br / 100, c = st.ct / 100, s = st.sa / 100;
    for (var i = 0; i < p.length; i += 4) {
      var r = p[i] * b, g = p[i + 1] * b, bl = p[i + 2] * b;
      r = (r - 128) * c + 128; g = (g - 128) * c + 128; bl = (bl - 128) * c + 128;
      var l = 0.2126 * r + 0.7152 * g + 0.0722 * bl;
      p[i] = l + (r - l) * s; p[i + 1] = l + (g - l) * s; p[i + 2] = l + (bl - l) * s;
    }
    x.putImageData(d, 0, 0);
  }

  function editImage(file, opts) {
    opts = opts || {};
    if (!editable(file)) return Promise.resolve(file);
    addCss();
    return loadImage(file).then(function (L) {
      return new Promise(function (resolve) {
        var st = { img: L.img, rot: 0, fh: false, fv: false, br: 100, ct: 100, sa: 100, tilt: 0, aspect: opts.aspect || null, crop: { x: 0, y: 0, w: 1, h: 1 }, maxW: 0 };
        var bg = el("div", { class: "wme-bg", role: "dialog", "aria-modal": "true", "aria-label": "Edit image" });
        var stage = el("div", { class: "wme-stage" }), canvas = el("canvas"), box = el("div", { class: "wme-crop" }, ["nw", "ne", "sw", "se"].map(function (h) { return el("i", { class: "wme-h " + h, "data-h": h }); }));
        stage.appendChild(canvas); stage.appendChild(box);
        var info = el("div", { class: "wme-info" });
        function finish(v) { document.removeEventListener("keydown", onKey, true); bg.remove(); URL.revokeObjectURL(L.url); resolve(v); }
        function onKey(e) { if (e.key === "Escape") { e.stopPropagation(); finish(file); } }
        document.addEventListener("keydown", onKey, true);

        var preview = null;
        function draw() {
          var maxSide = 1400, nat = Math.max(L.img.naturalWidth, L.img.naturalHeight), sc = Math.min(1, maxSide / nat);
          preview = renderBase(st, sc);
          canvas.width = preview.width; canvas.height = preview.height;
          canvas.getContext("2d").drawImage(preview, 0, 0);
          placeBox();
        }
        function rect() { var r = canvas.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { l: r.left - s.left, t: r.top - s.top, w: r.width, h: r.height }; }
        function placeBox() {
          var r = rect(), c = st.crop;
          box.style.left = r.l + c.x * r.w + "px"; box.style.top = r.t + c.y * r.h + "px"; box.style.width = c.w * r.w + "px"; box.style.height = c.h * r.h + "px";
          var ow = Math.round(c.w * (st.rot % 180 ? L.img.naturalHeight : L.img.naturalWidth)), oh = Math.round(c.h * (st.rot % 180 ? L.img.naturalWidth : L.img.naturalHeight));
          if (st.maxW && ow > st.maxW) { oh = Math.round(oh * st.maxW / ow); ow = st.maxW; }
          info.textContent = ow + " × " + oh + " px · original " + L.img.naturalWidth + " × " + L.img.naturalHeight + " · " + Math.round(file.size / 1024) + " KB";
        }
        function setAspect(a) {
          st.aspect = a;
          if (!a) { placeBox(); return; }
          var r = rect(), cw = st.crop.w * r.w, ch = st.crop.h * r.h, cx = st.crop.x * r.w + cw / 2, cy = st.crop.y * r.h + ch / 2;
          if (cw / ch > a) cw = ch * a; else ch = cw / a;
          if (cw > r.w) { cw = r.w; ch = cw / a; } if (ch > r.h) { ch = r.h; cw = ch * a; }
          st.crop = { x: Math.max(0, Math.min(1 - cw / r.w, (cx - cw / 2) / r.w)), y: Math.max(0, Math.min(1 - ch / r.h, (cy - ch / 2) / r.h)), w: cw / r.w, h: ch / r.h };
          placeBox();
        }
        // drag / resize the crop box
        var drag = null;
        box.addEventListener("pointerdown", function (e) {
          e.preventDefault(); box.setPointerCapture(e.pointerId);
          drag = { h: e.target.getAttribute("data-h"), x: e.clientX, y: e.clientY, c: { x: st.crop.x, y: st.crop.y, w: st.crop.w, h: st.crop.h }, r: rect() };
        });
        box.addEventListener("pointermove", function (e) {
          if (!drag) return;
          var dx = (e.clientX - drag.x) / drag.r.w, dy = (e.clientY - drag.y) / drag.r.h, c = drag.c, n = { x: c.x, y: c.y, w: c.w, h: c.h }, min = 0.04;
          if (!drag.h) { n.x = Math.max(0, Math.min(1 - c.w, c.x + dx)); n.y = Math.max(0, Math.min(1 - c.h, c.y + dy)); }
          else {
            var west = drag.h.indexOf("w") >= 0, north = drag.h.indexOf("n") >= 0;
            if (west) { n.x = Math.max(0, Math.min(c.x + c.w - min, c.x + dx)); n.w = c.x + c.w - n.x; } else n.w = Math.max(min, Math.min(1 - c.x, c.w + dx));
            if (north) { n.y = Math.max(0, Math.min(c.y + c.h - min, c.y + dy)); n.h = c.y + c.h - n.y; } else n.h = Math.max(min, Math.min(1 - c.y, c.h + dy));
            if (st.aspect) {
              var ar = st.aspect * drag.r.h / drag.r.w; // aspect in normalised units
              var nh = n.w / ar; if (nh > 1 - (north ? 0 : n.y) || (north && c.y + c.h - nh < 0)) { nh = north ? c.y + c.h : 1 - n.y; n.w = nh * ar; if (west) n.x = c.x + c.w - n.w; }
              n.h = nh; if (north) n.y = c.y + c.h - n.h;
            }
          }
          st.crop = n; placeBox();
        });
        box.addEventListener("pointerup", function () { drag = null; });

        function btn(label, fn, title) { return el("button", { type: "button", class: "wme-b", text: label, title: title || label, onclick: fn }); }
        function slider(label, key, min, max) {
          var v = el("b", { text: st[key] + (key === "tilt" ? "°" : "%") });
          var r = el("input", { type: "range", min: String(min), max: String(max), value: String(st[key]), step: key === "tilt" ? "0.5" : "1", "aria-label": label });
          var t = null;
          r.addEventListener("input", function () { st[key] = +r.value; v.textContent = r.value + (key === "tilt" ? "°" : "%"); clearTimeout(t); t = setTimeout(draw, 30); });
          r.reset = function () { r.value = key === "tilt" ? 0 : 100; st[key] = +r.value; v.textContent = r.value + (key === "tilt" ? "°" : "%"); };
          sliders.push(r);
          return el("label", { class: "wme-s" }, [el("span", { text: label }), r, v]);
        }
        var sliders = [];
        var ratios = [["Free", null], ["Original", L.img.naturalWidth / L.img.naturalHeight], ["1:1", 1], ["4:3", 4 / 3], ["3:2", 1.5], ["16:9", 16 / 9], ["3:4", 0.75], ["9:16", 9 / 16]];
        var ratioRow = el("div", { class: "wme-row" }, ratios.map(function (r, i) {
          return el("button", { type: "button", class: "wme-b" + (i === 0 && !st.aspect ? " on" : ""), text: r[0], onclick: function () {
            Array.prototype.forEach.call(ratioRow.children, function (b) { b.classList.remove("on"); }); this.classList.add("on");
            if (r[1] && st.rot % 180 && r[0] === "Original") setAspect(1 / r[1]); else setAspect(r[1]);
          } });
        }));
        var size = el("select", { onchange: function () { st.maxW = +size.value; placeBox(); } }, [["0", "Keep full size"], ["2400", "Large (2400 px wide)"], ["1600", "Web (1600 px)"], ["1200", "Medium (1200 px)"], ["800", "Small (800 px)"], ["400", "Thumbnail (400 px)"]].map(function (o) { return el("option", { value: o[0], text: o[1] }); }));
        var side = el("div", { class: "wme-side" }, [
          el("div", { class: "wme-g" }, [el("span", { text: "Crop" }), ratioRow, el("div", { class: "wme-row" }, [btn("Reset crop", function () { st.crop = { x: 0, y: 0, w: 1, h: 1 }; setAspect(st.aspect); })])]),
          el("div", { class: "wme-g" }, [el("span", { text: "Rotate & flip" }), el("div", { class: "wme-row" }, [
            btn("⟲ Left", function () { st.rot = (st.rot + 270) % 360; st.crop = { x: 0, y: 0, w: 1, h: 1 }; draw(); setAspect(st.aspect); }, "Rotate left"),
            btn("⟳ Right", function () { st.rot = (st.rot + 90) % 360; st.crop = { x: 0, y: 0, w: 1, h: 1 }; draw(); setAspect(st.aspect); }, "Rotate right"),
            btn("⇋ Flip", function () { st.fh = !st.fh; draw(); }, "Flip horizontally"), btn("⇵ Flip", function () { st.fv = !st.fv; draw(); }, "Flip vertically")]),
            slider("Straighten", "tilt", -15, 15)]),
          el("div", { class: "wme-g" }, [el("span", { text: "Adjust" }), slider("Brightness", "br", 40, 180), slider("Contrast", "ct", 40, 180), slider("Saturation", "sa", 0, 200),
            el("div", { class: "wme-row" }, [btn("Auto enhance", function () { st.br = 106; st.ct = 112; st.sa = 115; sliders.forEach(function (s) { var k = s.getAttribute("aria-label"); s.value = { Brightness: 106, Contrast: 112, Saturation: 115, Straighten: st.tilt }[k]; s.dispatchEvent(new Event("input")); }); }),
              btn("Reset all", function () { st.rot = 0; st.fh = st.fv = false; st.crop = { x: 0, y: 0, w: 1, h: 1 }; sliders.forEach(function (s) { s.reset(); }); draw(); setAspect(st.aspect); })])]),
          el("div", { class: "wme-g" }, [el("span", { text: "Size" }), size])
        ]);
        var save = el("button", { type: "button", class: "wme-p", text: "Use edited image", onclick: function () {
          save.disabled = true; save.textContent = "Saving…";
          setTimeout(function () {
            try {
              var full = renderBase(st, 1), c = st.crop;
              var sx = Math.round(c.x * full.width), sy = Math.round(c.y * full.height), sw = Math.max(1, Math.round(c.w * full.width)), sh = Math.max(1, Math.round(c.h * full.height));
              var ow = sw, oh = sh; if (st.maxW && ow > st.maxW) { oh = Math.round(oh * st.maxW / ow); ow = st.maxW; }
              var out = document.createElement("canvas"); out.width = ow; out.height = oh;
              var ox = out.getContext("2d"); ox.imageSmoothingQuality = "high"; ox.drawImage(full, sx, sy, sw, sh, 0, 0, ow, oh);
              var type = /png|webp/i.test(file.type) ? file.type : "image/jpeg";
              out.toBlob(function (b) {
                if (!b) { finish(file); return; }
                var name = file.name.replace(/\.[^.]+$/, "") + (type === "image/png" ? ".png" : type === "image/webp" ? ".webp" : ".jpg");
                var f; try { f = new File([b], name, { type: type, lastModified: Date.now() }); } catch (e) { f = b; f.name = name; }
                finish(f);
              }, type, 0.9);
            } catch (e) { finish(file); }
          }, 20);
        } });
        bg.appendChild(el("div", { class: "wme" }, [
          el("div", { class: "wme-top" }, [el("h3", { text: "Edit image · " + file.name }), opts.count > 1 ? el("span", { class: "wme-info", text: "Image " + opts.index + " of " + opts.count }) : null, el("button", { type: "button", class: "wme-x", "aria-label": "Close and use original", text: "×", onclick: function () { finish(file); } })]),
          el("div", { class: "wme-main" }, [stage, side]),
          el("div", { class: "wme-foot" }, [info,
            opts.allowCancel !== false ? el("button", { type: "button", class: "wme-b", text: "Cancel upload", onclick: function () { finish(null); } }) : null,
            el("button", { type: "button", class: "wme-b", text: "Use original", onclick: function () { finish(file); } }), save])
        ]));
        document.body.appendChild(bg);
        requestAnimationFrame(function () { draw(); if (st.aspect) setAspect(st.aspect); });
        window.addEventListener("resize", placeBox);
      });
    }).catch(function () { return file; });
  }
  W.editImage = editImage; W.editImageClassic = editImage;   // wcnl-photo-studio.js replaces W.editImage with the Photo Studio where it is loaded

  function editAll(files) {
    var list = Array.prototype.slice.call(files), out = [], i = 0, n = list.filter(editable).length, k = 0;
    function next() {
      if (i >= list.length) return Promise.resolve(out);
      var f = list[i++];
      if (!editable(f)) { out.push(f); return next(); }
      k++;
      return (W.editImage || editImage)(f, { index: k, count: n }).then(function (r) { if (r === null) return null; out.push(r); return next(); });
    }
    return next();
  }
  function hasEditable(files) { for (var i = 0; i < (files || []).length; i++) if (editable(files[i])) return true; return false; }
  function on() { return cfg().MEDIA_EDITOR !== false; }

  // 1) file pickers
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (!on() || !t || t.tagName !== "INPUT" || t.type !== "file" || t.__wcnlEdited || t.hasAttribute("data-wcnl-noedit") || !hasEditable(t.files)) return;
    e.stopImmediatePropagation();
    editAll(t.files).then(function (files) {
      if (files === null) { t.value = ""; return; }
      try { var dt = new DataTransfer(); files.forEach(function (f) { dt.items.add(f); }); t.files = dt.files; } catch (err) { /* old browser: send original */ }
      t.__wcnlEdited = true;
      t.dispatchEvent(new Event("change", { bubbles: true }));
      setTimeout(function () { t.__wcnlEdited = false; }, 0);
    });
  }, true);

  // 2) drag & drop areas
  document.addEventListener("drop", function (e) {
    if (!on() || e.__wcnlEdited || !e.dataTransfer || !hasEditable(e.dataTransfer.files)) return;
    if (e.target && e.target.closest && e.target.closest(".wme-bg")) return;
    if (typeof DataTransfer === "undefined") return;
    e.preventDefault(); e.stopImmediatePropagation();
    var target = e.target, x = e.clientX, y = e.clientY;
    editAll(e.dataTransfer.files).then(function (files) {
      if (files === null) return;
      try {
        var dt = new DataTransfer(); files.forEach(function (f) { dt.items.add(f); });
        var ev = new DragEvent("drop", { bubbles: true, cancelable: true, clientX: x, clientY: y, dataTransfer: dt });
        ev.__wcnlEdited = true;
        target.dispatchEvent(ev);
      } catch (err) { /* browser can't re-create the drop */ }
    });
  }, true);
})();
