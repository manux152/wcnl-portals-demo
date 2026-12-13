/*!
 * WCNL Photo Studio (added 2026-12-13)
 * A full-screen picture editor used by the admin Photo Albums page:
 *   Crop & rotate (aspect presets, 90° turns, flips, straighten), Adjust (exposure, brightness, contrast,
 *   saturation, warmth, vignette, sharpen), Filters (presets), Background (one-click background removal that
 *   runs on this device with MediaPipe, magic eraser, erase/restore brush, smooth edges, invert, replace the
 *   background with transparent / colour / gradient / picture), undo / redo, hold-to-compare.
 * Usage: WCNL.photoStudio(src, {title, aspect, colors:{primary, accent}}) -> Promise<dataURL | null>
 * Background removal files live in assets/wcnl-ai/ next to this script (no paid API, nothing is uploaded).
 */
(function () {
  var W = (window.WCNL = window.WCNL || {});
  var BASE = ((document.currentScript && document.currentScript.src) || "").replace(/[?#].*$/, "").replace(/[^/]*$/, "");
  var MAXSIDE = 2000, OUTSIDE = 1600;

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v; else if (k === "html") n.innerHTML = v;
      else if (k === "value") n.value = v; else if (k === "checked") n.checked = !!v; else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function canvas(w, h) { var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function clone(c) { if (!c) return null; var d = canvas(c.width, c.height); d.getContext("2d").drawImage(c, 0, 0); return d; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function loadImage(src) {
    return new Promise(function (res, rej) {
      var i = new Image();
      if (!/^(data|blob):/.test(src)) i.crossOrigin = "anonymous";
      i.onload = function () { res(i); };
      i.onerror = function () { rej(new Error("That picture couldn't be opened. Try uploading it from your device.")); };
      i.src = src;
    });
  }
  W.readFile = function (file) {
    return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = function () { rej(new Error("Couldn't read the file")); }; fr.readAsDataURL(file); });
  };
  W.pickImage = function () {
    return new Promise(function (res) {
      var i = el("input", { type: "file", accept: "image/*", "data-wcnl-noedit": "1", style: "position:fixed;left:-9999px" });
      i.addEventListener("change", function () { var f = i.files && i.files[0]; i.remove(); if (!f) return res(null); W.readFile(f).then(res, function () { res(null); }); });
      document.body.appendChild(i); i.click();
    });
  };

  // ------------------------------------------------------------------ on-device background removal
  var segP = null;
  function segmenter() {
    if (!segP) segP = import(BASE + "wcnl-ai/vision_bundle.mjs").then(function (m) {
      return m.FilesetResolver.forVisionTasks(BASE + "wcnl-ai/wasm").then(function (fs) {
        return m.ImageSegmenter.createFromOptions(fs, { baseOptions: { modelAssetPath: BASE + "wcnl-ai/selfie_multiclass_256x256.tflite" }, runningMode: "IMAGE", outputCategoryMask: false, outputConfidenceMasks: true });
      });
    });
    segP.catch(function () { segP = null; });
    return segP;
  }
  W.removeBackground = function (src) {   // canvas -> mask canvas (white = keep)
    return segmenter().then(function (seg) {
      var s = Math.min(1, 1024 / Math.max(src.width, src.height)), small = canvas(src.width * s, src.height * s);
      small.getContext("2d").drawImage(src, 0, 0, small.width, small.height);
      var r = seg.segment(small), bg = r.confidenceMasks[0], mw = bg.width, mh = bg.height, f = bg.getAsFloat32Array();
      var mc = canvas(mw, mh), cx = mc.getContext("2d"), id = cx.createImageData(mw, mh), d = id.data;
      for (var i = 0; i < f.length; i++) { var a = clamp(((1 - f[i]) - 0.2) / 0.6, 0, 1); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255; d[i * 4 + 3] = Math.round(a * 255); }
      cx.putImageData(id, 0, 0);
      try { r.close(); } catch (e) {}
      var out = canvas(src.width, src.height), oc = out.getContext("2d");
      oc.imageSmoothingEnabled = true; oc.imageSmoothingQuality = "high"; oc.drawImage(mc, 0, 0, out.width, out.height);
      return out;
    });
  };

  // ------------------------------------------------------------------ pixel pipeline
  var FILTERS = [
    ["none", "Original"], ["vivid", "Vivid"], ["punch", "Match day"], ["mono", "Mono"], ["noir", "Noir"], ["sepia", "Sepia"],
    ["matte", "Matte"], ["warm", "Golden"], ["cool", "Cool"], ["fade", "Fade"], ["drama", "Drama"], ["navy", "Navy tint"]
  ];
  function filterAdj(f) {
    switch (f) {
      case "vivid": return { sat: 35, con: 10 };
      case "punch": return { sat: 20, con: 25, exp: 5 };
      case "mono": return { sat: -100 };
      case "noir": return { sat: -100, con: 40, vig: 35 };
      case "sepia": return { sepia: 1 };
      case "matte": return { matte: 1, con: -10, sat: -10 };
      case "warm": return { warm: 30, sat: 10 };
      case "cool": return { warm: -30 };
      case "fade": return { matte: 1, sat: -30, bri: 5 };
      case "drama": return { con: 35, sat: -15, vig: 45 };
      case "navy": return { tint: [10, 31, 68], tintAmt: 0.25, con: 10 };
    }
    return {};
  }
  function process(id, adj, filter) {
    var f = filterAdj(filter), d = id.data, w = id.width, h = id.height;
    var exp = Math.pow(2, ((adj.exp || 0) + (f.exp || 0)) / 60);
    var bri = ((adj.bri || 0) + (f.bri || 0)) * 1.2;
    var c = clamp(((adj.con || 0) + (f.con || 0)) * 1.6, -250, 250), cf = (259 * (c + 255)) / (255 * (259 - c));
    var sat = 1 + clamp((adj.sat || 0) + (f.sat || 0), -100, 200) / 100;
    var warm = ((adj.warm || 0) + (f.warm || 0)) * 0.45;
    var vig = clamp(((adj.vig || 0) + (f.vig || 0)) / 100, 0, 1);
    var cxm = w / 2, cym = h / 2, rmax = Math.sqrt(cxm * cxm + cym * cym);
    var tint = f.tint, ta = f.tintAmt || 0, sepia = f.sepia, matte = f.matte;
    var plain = exp === 1 && !bri && cf === 1 && sat === 1 && !warm && !vig && !tint && !sepia && !matte;
    if (plain && !adj.sharp) return id;
    if (!plain) for (var y = 0, i = 0; y < h; y++) for (var x = 0; x < w; x++, i += 4) {
      var r = d[i] * exp + bri, g = d[i + 1] * exp + bri, b = d[i + 2] * exp + bri;
      r = cf * (r - 128) + 128; g = cf * (g - 128) + 128; b = cf * (b - 128) + 128;
      var l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = l + (r - l) * sat; g = l + (g - l) * sat; b = l + (b - l) * sat;
      if (warm) { r += warm; b -= warm; }
      if (sepia) { var sr = r * 0.393 + g * 0.769 + b * 0.189, sg = r * 0.349 + g * 0.686 + b * 0.168, sb = r * 0.272 + g * 0.534 + b * 0.131; r = sr; g = sg; b = sb; }
      if (matte) { r = r * 0.86 + 22; g = g * 0.86 + 22; b = b * 0.86 + 26; }
      if (tint) { r = r * (1 - ta) + tint[0] * ta; g = g * (1 - ta) + tint[1] * ta; b = b * (1 - ta) + tint[2] * ta; }
      if (vig) { var dx = x - cxm, dy = y - cym, k = 1 - vig * Math.pow(Math.sqrt(dx * dx + dy * dy) / rmax, 2.2); r *= k; g *= k; b *= k; }
      d[i] = r; d[i + 1] = g; d[i + 2] = b;
    }
    if (adj.sharp) sharpen(id, adj.sharp / 100);
    return id;
  }
  function sharpen(id, amt) {
    var w = id.width, h = id.height, s = id.data, o = new Uint8ClampedArray(s);
    for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) {
      var i = (y * w + x) * 4;
      for (var c = 0; c < 3; c++) {
        var v = 5 * o[i + c] - o[i + c - 4] - o[i + c + 4] - o[i + c - w * 4] - o[i + c + w * 4];
        s[i + c] = o[i + c] + (v - o[i + c]) * amt;
      }
    }
  }
  function blurAlpha(c, r) {   // box blur of a mask's alpha (smooth edges)
    var x = c.getContext("2d"), id = x.getImageData(0, 0, c.width, c.height), d = id.data, w = c.width, h = c.height, a = new Float32Array(w * h), t = new Float32Array(w * h);
    for (var i = 0; i < w * h; i++) a[i] = d[i * 4 + 3];
    for (var pass = 0; pass < 2; pass++) {
      for (var y = 0; y < h; y++) { var s = 0, n = 0; for (var k = -r; k <= r; k++) { var xx = clamp(k, 0, w - 1); s += a[y * w + xx]; n++; }
        for (var xq = 0; xq < w; xq++) { t[y * w + xq] = s / n; var o1 = clamp(xq - r, 0, w - 1), o2 = clamp(xq + r + 1, 0, w - 1); s += a[y * w + o2] - a[y * w + o1]; } }
      for (var xq2 = 0; xq2 < w; xq2++) { var s2 = 0, n2 = 0; for (var k2 = -r; k2 <= r; k2++) { var yy = clamp(k2, 0, h - 1); s2 += t[yy * w + xq2]; n2++; }
        for (var y2 = 0; y2 < h; y2++) { a[y2 * w + xq2] = s2 / n2; var p1 = clamp(y2 - r, 0, h - 1), p2 = clamp(y2 + r + 1, 0, h - 1); s2 += t[p2 * w + xq2] - t[p1 * w + xq2]; } }
    }
    for (var j = 0; j < w * h; j++) { d[j * 4] = d[j * 4 + 1] = d[j * 4 + 2] = 255; d[j * 4 + 3] = a[j]; }
    x.putImageData(id, 0, 0);
  }
  function fullMask(w, h) { var m = canvas(w, h), x = m.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); return m; }
  function transform(c, fn, w, h) { var o = canvas(w, h), x = o.getContext("2d"); x.imageSmoothingQuality = "high"; fn(x); x.drawImage(c, 0, 0); return o; }

  // ------------------------------------------------------------------ the studio
  W.photoStudio = function (src, opts) {
    opts = opts || {};
    var colors = opts.colors || {}, P = colors.primary || "#0a1f44", A = colors.accent || "#c9a227";
    addCss();
    return loadImage(src).then(function (img) {
      return new Promise(function (resolve) {
        var s0 = Math.min(1, MAXSIDE / Math.max(img.naturalWidth, img.naturalHeight));
        var base = canvas(img.naturalWidth * s0, img.naturalHeight * s0);
        base.getContext("2d").drawImage(img, 0, 0, base.width, base.height);
        try { base.getContext("2d").getImageData(0, 0, 1, 1); } catch (e) { alert("This picture is stored on another website, so it can't be edited here. Download it and upload it instead."); return resolve(null); }
        var srcAlpha = (function () { var t = canvas(Math.min(200, base.width), Math.min(200, base.height)); t.getContext("2d").drawImage(base, 0, 0, t.width, t.height); var d = t.getContext("2d").getImageData(0, 0, t.width, t.height).data; for (var i = 3; i < d.length; i += 4) if (d[i] < 250) return true; return false; })();
        var st = { base: base, mask: null, adj: { exp: 0, bri: 0, con: 0, sat: 0, warm: 0, vig: 0, sharp: 0 }, filter: "none", bg: { mode: "keep", color: "#ffffff", img: null } };
        var orig = { base: clone(base) };
        var hist = [], fut = [];
        function snap() { return { base: st.base, mask: st.mask ? clone(st.mask) : null, adj: Object.assign({}, st.adj), filter: st.filter, bg: Object.assign({}, st.bg) }; }
        function commit() { hist.push(snap()); if (hist.length > 30) hist.shift(); fut = []; syncButtons(); }
        function restore(s) { st.base = s.base; st.mask = s.mask ? clone(s.mask) : null; st.adj = Object.assign({}, s.adj); st.filter = s.filter; st.bg = Object.assign({}, s.bg); baseChanged(); syncControls(); }

        // ---------- layout
        var view = canvas(10, 10), over = canvas(10, 10);
        var stage = el("div", { class: "wps-stage" }, [el("div", { class: "wps-cv" }, [view, over])]);
        var status = el("div", { class: "wps-status", role: "status" });
        var bUndo = el("button", { type: "button", class: "wps-ib", title: "Undo (Ctrl+Z)", html: "&#8630;", onclick: undo });
        var bRedo = el("button", { type: "button", class: "wps-ib", title: "Redo (Ctrl+Y)", html: "&#8631;", onclick: redo });
        var bCmp = el("button", { type: "button", class: "wps-ib wps-cmp", title: "Hold to see the original", text: "Before" });
        var top = el("div", { class: "wps-top" }, [
          el("div", { class: "wps-title" }, [el("strong", { text: "Photo Studio" }), el("span", { text: opts.title || "" })]),
          el("div", { class: "wps-tb" }, [bUndo, bRedo, bCmp,
            el("button", { type: "button", class: "wps-btn", text: "Reset", onclick: function () { if (!confirm("Undo every change to this picture?")) return; commit(); st.base = clone(orig.base); st.mask = null; st.adj = { exp: 0, bri: 0, con: 0, sat: 0, warm: 0, vig: 0, sharp: 0 }; st.filter = "none"; st.bg = { mode: "keep", color: "#ffffff", img: null }; baseChanged(); syncControls(); } }),
            opts.allowOriginal ? el("button", { type: "button", class: "wps-btn", text: "Use original", title: "Upload the picture as it is", onclick: function () { close(W.STUDIO_ORIGINAL); } }) : null,
            el("button", { type: "button", class: "wps-btn", text: opts.cancelText || "Cancel", onclick: function () { close(null); } }),
            el("button", { type: "button", class: "wps-btn wps-go", text: "Done", onclick: function () { close(exportImage()); } })])
        ]);
        var tabs = el("div", { class: "wps-tabs", role: "tablist" }), panel = el("div", { class: "wps-panel" });
        var side = el("aside", { class: "wps-side" }, [tabs, panel, status]);
        var root = el("div", { class: "wps", role: "dialog", "aria-modal": "true", "aria-label": "Photo Studio" }, [top, el("div", { class: "wps-body" }, [stage, side])]);
        document.body.appendChild(root); document.documentElement.classList.add("wps-open");
        function close(v) { window.removeEventListener("resize", fit); document.removeEventListener("keydown", keys); root.remove(); document.documentElement.classList.remove("wps-open"); resolve(v); }
        function say(t, kind) { status.textContent = t || ""; status.className = "wps-status" + (kind ? " wps-" + kind : ""); }
        function keys(e) {
          if (e.key === "Escape") { if (tool.name === "crop") return setTab("adjust"); return; }
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); }
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
        }
        document.addEventListener("keydown", keys);
        function undo() { if (!hist.length) return; fut.push(snap()); restore(hist.pop()); syncButtons(); }
        function redo() { if (!fut.length) return; hist.push(snap()); restore(fut.pop()); syncButtons(); }
        function syncButtons() { bUndo.disabled = !hist.length; bRedo.disabled = !fut.length; }

        // ---------- preview rendering
        var vs = 1, small = null, smallMask = null, showOrig = false, raf = 0;
        function fit() {
          var r = stage.getBoundingClientRect(), pad = 24;
          vs = Math.min(3, (r.width - pad * 2) / st.base.width, (r.height - pad * 2) / st.base.height);
          view.width = over.width = Math.max(1, Math.round(st.base.width * vs)); view.height = over.height = Math.max(1, Math.round(st.base.height * vs));
          small = canvas(view.width, view.height); small.getContext("2d").imageSmoothingQuality = "high"; small.getContext("2d").drawImage(st.base, 0, 0, small.width, small.height);
          maskChanged(); draw(); if (tool.name === "crop") initCrop(); else drawOverlay();
        }
        function baseChanged() { fit(); }
        function maskChanged() {
          if (!st.mask) { smallMask = null; return; }
          smallMask = canvas(view.width, view.height); smallMask.getContext("2d").drawImage(st.mask, 0, 0, view.width, view.height);
        }
        function draw() { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { render(view, small, smallMask, true); }); }
        function paintBg(x, w, h, preview) {
          var m = st.bg.mode;
          if (!st.mask || m === "keep" || m === "transparent") {
            if (st.mask && preview) { var t = 10; for (var yy = 0; yy < h; yy += t) for (var xx = 0; xx < w; xx += t) { x.fillStyle = ((xx / t + yy / t) % 2) ? "#e5e7eb" : "#ffffff"; x.fillRect(xx, yy, t, t); } }
            return;
          }
          if (m === "color") { x.fillStyle = st.bg.color; x.fillRect(0, 0, w, h); }
          else if (m === "team") { var g = x.createLinearGradient(0, 0, w * 0.4, h); g.addColorStop(0, P); g.addColorStop(1, shade(P, -0.45)); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = A; x.globalAlpha = 0.9; x.fillRect(0, h * 0.94, w, h * 0.06); x.globalAlpha = 1; }
          else if (m === "gold") { var g2 = x.createRadialGradient(w / 2, h * 0.4, 10, w / 2, h * 0.5, Math.max(w, h) * 0.75); g2.addColorStop(0, shade(A, 0.35)); g2.addColorStop(1, shade(A, -0.35)); x.fillStyle = g2; x.fillRect(0, 0, w, h); }
          else if (m === "studio") { var g3 = x.createRadialGradient(w / 2, h * 0.35, 10, w / 2, h * 0.5, Math.max(w, h) * 0.8); g3.addColorStop(0, "#f8fafc"); g3.addColorStop(1, "#94a3b8"); x.fillStyle = g3; x.fillRect(0, 0, w, h); }
          else if (m === "image" && st.bg.img) { var im = st.bg.img, k = Math.max(w / im.width, h / im.height); x.drawImage(im, (w - im.width * k) / 2, (h - im.height * k) / 2, im.width * k, im.height * k); }
        }
        function render(out, src, msk, preview) {
          var w = out.width, h = out.height, x = out.getContext("2d");
          x.clearRect(0, 0, w, h);
          if (preview && showOrig) { x.drawImage(orig.base, 0, 0, w, h); return; }
          paintBg(x, w, h, preview);
          var tmp = canvas(w, h), tx = tmp.getContext("2d"); tx.drawImage(src, 0, 0, w, h);
          var id = process(tx.getImageData(0, 0, w, h), st.adj, st.filter);
          if (msk) { var md = msk.getContext("2d").getImageData(0, 0, w, h).data, d = id.data; for (var i = 3; i < d.length; i += 4) d[i] = md[i]; }
          tx.putImageData(id, 0, 0);
          x.drawImage(tmp, 0, 0);
        }
        function exportImage() {
          var k = Math.min(1, OUTSIDE / Math.max(st.base.width, st.base.height));
          var w = Math.round(st.base.width * k), h = Math.round(st.base.height * k);
          var src = canvas(w, h); src.getContext("2d").imageSmoothingQuality = "high"; src.getContext("2d").drawImage(st.base, 0, 0, w, h);
          var msk = null; if (st.mask) { msk = canvas(w, h); msk.getContext("2d").drawImage(st.mask, 0, 0, w, h); }
          var out = canvas(w, h); render(out, src, msk, false);
          var alpha = (st.mask || srcAlpha) && (st.bg.mode === "keep" || st.bg.mode === "transparent" || !st.mask);
          var url = alpha ? out.toDataURL("image/png") : out.toDataURL("image/jpeg", 0.9);
          if (url.length > 5.2e6) url = alpha ? (function () { var c2 = canvas(w * 0.7, h * 0.7); c2.getContext("2d").drawImage(out, 0, 0, c2.width, c2.height); return c2.toDataURL("image/png"); })() : out.toDataURL("image/jpeg", 0.8);
          return url;
        }
        bCmp.addEventListener("pointerdown", function () { showOrig = true; draw(); });
        ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) { bCmp.addEventListener(ev, function () { if (showOrig) { showOrig = false; draw(); } }); });

        // ---------- tools on the canvas (crop box, brush, magic eraser)
        var tool = { name: "none" }, crop = null, aspect = opts.aspect || 0;
        function pt(e) { var r = over.getBoundingClientRect(); return { x: (e.clientX - r.left) * (over.width / r.width), y: (e.clientY - r.top) * (over.height / r.height) }; }
        function drawOverlay() {
          var x = over.getContext("2d"); x.clearRect(0, 0, over.width, over.height);
          if (tool.name === "crop" && crop) {
            x.fillStyle = "rgba(0,0,0,.55)"; x.fillRect(0, 0, over.width, over.height); x.clearRect(crop.x, crop.y, crop.w, crop.h);
            x.strokeStyle = "#fff"; x.lineWidth = 1.5; x.strokeRect(crop.x + 0.5, crop.y + 0.5, crop.w - 1, crop.h - 1);
            x.strokeStyle = "rgba(255,255,255,.45)"; x.lineWidth = 1; x.beginPath();
            for (var i = 1; i < 3; i++) { x.moveTo(crop.x + crop.w * i / 3, crop.y); x.lineTo(crop.x + crop.w * i / 3, crop.y + crop.h); x.moveTo(crop.x, crop.y + crop.h * i / 3); x.lineTo(crop.x + crop.w, crop.y + crop.h * i / 3); }
            x.stroke(); x.fillStyle = A;
            [[crop.x, crop.y], [crop.x + crop.w, crop.y], [crop.x, crop.y + crop.h], [crop.x + crop.w, crop.y + crop.h]].forEach(function (c) { x.fillRect(c[0] - 6, c[1] - 6, 12, 12); });
          }
          if ((tool.name === "erase" || tool.name === "restore") && tool.hover) {
            x.strokeStyle = tool.name === "erase" ? "#ef4444" : "#22c55e"; x.lineWidth = 2; x.beginPath(); x.arc(tool.hover.x, tool.hover.y, brush.size * vs / 2, 0, Math.PI * 2); x.stroke();
          }
        }
        function initCrop() {
          var w = over.width, h = over.height, cw = w, ch = h;
          if (aspect) { if (w / h > aspect) cw = h * aspect; else ch = w / aspect; }
          crop = { x: (w - cw) / 2, y: (h - ch) / 2, w: cw, h: ch }; drawOverlay();
        }
        var drag = null, brush = { size: 40, soft: 0.5 };
        over.addEventListener("pointerdown", function (e) {
          var p = pt(e);
          if (tool.name === "crop" && crop) {
            var c = crop, corner = null, near = 18;
            [["nw", c.x, c.y], ["ne", c.x + c.w, c.y], ["sw", c.x, c.y + c.h], ["se", c.x + c.w, c.y + c.h]].forEach(function (q) { if (Math.abs(p.x - q[1]) < near && Math.abs(p.y - q[2]) < near) corner = q[0]; });
            if (corner || (p.x > c.x && p.x < c.x + c.w && p.y > c.y && p.y < c.y + c.h)) { drag = { mode: corner || "move", p: p, c: Object.assign({}, c) }; over.setPointerCapture(e.pointerId); }
          } else if (tool.name === "erase" || tool.name === "restore") {
            if (!st.mask) st.mask = fullMask(st.base.width, st.base.height);
            commit(); drag = { mode: "paint", last: p }; paint(p, p); over.setPointerCapture(e.pointerId);
          } else if (tool.name === "wand") { wand(p); }
        });
        over.addEventListener("pointermove", function (e) {
          var p = pt(e);
          if (tool.name === "erase" || tool.name === "restore") { tool.hover = p; if (!drag) drawOverlay(); }
          if (!drag) { over.style.cursor = tool.name === "crop" ? "move" : tool.name === "wand" ? "crosshair" : (tool.name === "erase" || tool.name === "restore") ? "none" : "default"; return; }
          if (drag.mode === "paint") { paint(drag.last, p); drag.last = p; return; }
          var c = Object.assign({}, drag.c), dx = p.x - drag.p.x, dy = p.y - drag.p.y, W0 = over.width, H0 = over.height;
          if (drag.mode === "move") { c.x = clamp(c.x + dx, 0, W0 - c.w); c.y = clamp(c.y + dy, 0, H0 - c.h); }
          else {
            var ax = drag.mode.indexOf("w") >= 0 ? c.x + c.w : c.x, ay = drag.mode.indexOf("n") >= 0 ? c.y + c.h : c.y;
            var nx = clamp(drag.mode.indexOf("w") >= 0 ? drag.c.x + dx : drag.c.x + drag.c.w + dx, 0, W0), ny = clamp(drag.mode.indexOf("n") >= 0 ? drag.c.y + dy : drag.c.y + drag.c.h + dy, 0, H0);
            var w = Math.max(24, Math.abs(nx - ax)), h = Math.max(24, Math.abs(ny - ay));
            if (aspect) { if (w / h > aspect) w = h * aspect; else h = w / aspect; }
            c.w = w; c.h = h; c.x = nx < ax ? ax - w : ax; c.y = ny < ay ? ay - h : ay;
            if (c.x < 0 || c.y < 0 || c.x + c.w > W0 || c.y + c.h > H0) return;
          }
          crop = c; drawOverlay();
        });
        over.addEventListener("pointerup", function () { if (drag && drag.mode === "paint") { maskChanged(); draw(); } drag = null; });
        over.addEventListener("pointerleave", function () { if (tool.hover) { tool.hover = null; drawOverlay(); } });
        function paint(a, b) {
          var x = st.mask.getContext("2d"), k = 1 / vs, r = brush.size / 2, steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * k / (r / 3)));
          x.save(); x.globalCompositeOperation = tool.name === "erase" ? "destination-out" : "source-over";
          for (var i = 0; i <= steps; i++) {
            var px = (a.x + (b.x - a.x) * i / steps) * k, py = (a.y + (b.y - a.y) * i / steps) * k;
            var g = x.createRadialGradient(px, py, r * (1 - brush.soft), px, py, r);
            g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)");
            x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
          }
          x.restore();
          // quick preview update for the painted area
          var sx = smallMask || (smallMask = canvas(view.width, view.height));
          var sxc = sx.getContext("2d"); sxc.clearRect(0, 0, sx.width, sx.height); sxc.drawImage(st.mask, 0, 0, sx.width, sx.height); draw();
        }
        var wandTol = 32, wandAll = false;
        function wand(p) {
          var w = st.base.width, h = st.base.height, sx = clamp(Math.round(p.x / vs), 0, w - 1), sy = clamp(Math.round(p.y / vs), 0, h - 1);
          var d = st.base.getContext("2d").getImageData(0, 0, w, h).data, i0 = (sy * w + sx) * 4, r0 = d[i0], g0 = d[i0 + 1], b0 = d[i0 + 2], tol = wandTol * wandTol * 3;
          if (!st.mask) st.mask = fullMask(w, h);
          commit();
          var mx = st.mask.getContext("2d"), mid = mx.getImageData(0, 0, w, h), md = mid.data, seen = new Uint8Array(w * h);
          function ok(j) { var q = j * 4, dr = d[q] - r0, dg = d[q + 1] - g0, db = d[q + 2] - b0; return dr * dr + dg * dg + db * db <= tol; }
          if (wandAll) { for (var j = 0; j < w * h; j++) if (ok(j)) md[j * 4 + 3] = 0; }
          else {
            var stack = [sy * w + sx]; seen[sy * w + sx] = 1;
            while (stack.length) {
              var k = stack.pop(); md[k * 4 + 3] = 0; var x = k % w, y = (k / w) | 0;
              if (x > 0 && !seen[k - 1] && ok(k - 1)) { seen[k - 1] = 1; stack.push(k - 1); }
              if (x < w - 1 && !seen[k + 1] && ok(k + 1)) { seen[k + 1] = 1; stack.push(k + 1); }
              if (y > 0 && !seen[k - w] && ok(k - w)) { seen[k - w] = 1; stack.push(k - w); }
              if (y < h - 1 && !seen[k + w] && ok(k + w)) { seen[k + w] = 1; stack.push(k + w); }
            }
          }
          mx.putImageData(mid, 0, 0); maskChanged(); draw(); say("Removed the area you clicked. Click more areas, or use the brush to tidy up.", "ok");
        }

        // ---------- geometry
        function rotate90(dir) {
          commit(); var b = st.base, w = b.height, h = b.width;
          var f = function (c) { return transform(c, function (x) { x.translate(w / 2, h / 2); x.rotate(dir * Math.PI / 2); x.translate(-h / 2, -w / 2); }, w, h); };
          st.base = f(b); if (st.mask) st.mask = f(st.mask); baseChanged(); if (tool.name === "crop") initCrop();
        }
        function flip(hz) {
          commit(); var b = st.base;
          var f = function (c) { return transform(c, function (x) { if (hz) { x.translate(b.width, 0); x.scale(-1, 1); } else { x.translate(0, b.height); x.scale(1, -1); } }, b.width, b.height); };
          st.base = f(b); if (st.mask) st.mask = f(st.mask); baseChanged(); if (tool.name === "crop") initCrop();
        }
        function straighten(deg) {
          if (!deg) return; commit(); var b = st.base, a = deg * Math.PI / 180, w = b.width, h = b.height;
          var k = Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)) * Math.max(w / h, h / w);   // zoom so no empty corners show
          var f = function (c) { return transform(c, function (x) { x.translate(w / 2, h / 2); x.rotate(a); x.scale(k, k); x.translate(-w / 2, -h / 2); }, w, h); };
          st.base = f(b); if (st.mask) st.mask = f(st.mask); baseChanged();
        }
        function applyCrop() {
          if (!crop) return; var k = 1 / vs, x0 = Math.round(crop.x * k), y0 = Math.round(crop.y * k), w = Math.round(crop.w * k), h = Math.round(crop.h * k);
          if (w < 8 || h < 8) return; commit();
          var cut = function (c) { var o = canvas(w, h); o.getContext("2d").drawImage(c, x0, y0, w, h, 0, 0, w, h); return o; };
          st.base = cut(st.base); if (st.mask) st.mask = cut(st.mask); baseChanged(); initCrop(); say("Cropped.", "ok");
        }

        // ---------- panels
        var controls = [];
        function slider(label, key, min, max) {
          var v = el("output", { text: String(st.adj[key]) });
          var r = el("input", { type: "range", min: min, max: max, step: 1, value: st.adj[key] });
          var pending = false;
          r.addEventListener("input", function () { if (!pending) { commit(); pending = true; } st.adj[key] = +r.value; v.textContent = r.value; draw(); });
          r.addEventListener("change", function () { pending = false; });
          r.addEventListener("dblclick", function () { commit(); st.adj[key] = 0; r.value = 0; v.textContent = "0"; draw(); });
          controls.push(function () { r.value = st.adj[key]; v.textContent = String(st.adj[key]); });
          return el("label", { class: "wps-sl" }, [el("span", { text: label }), v, r]);
        }
        function chip(label, on, active) { return el("button", { type: "button", class: "wps-chip" + (active ? " on" : ""), text: label, onclick: on }); }
        var panes = {
          crop: function () {
            var asp = el("div", { class: "wps-chips" });
            [["Free", 0], ["Original", st.base.width / st.base.height], ["1:1", 1], ["3:4 portrait", 3 / 4], ["4:5", 4 / 5], ["4:3", 4 / 3], ["16:9", 16 / 9]].forEach(function (a) {
              asp.appendChild(chip(a[0], function () { aspect = a[1]; [].forEach.call(asp.children, function (b) { b.classList.remove("on"); }); this.classList.add("on"); initCrop(); }, Math.abs(aspect - a[1]) < 0.001));
            });
            var sv = el("output", { text: "0°" }), sr = el("input", { type: "range", min: -30, max: 30, step: 1, value: 0 });
            sr.addEventListener("input", function () { sv.textContent = sr.value + "°"; view.style.transform = "rotate(" + sr.value + "deg)"; });
            sr.addEventListener("change", function () { view.style.transform = ""; straighten(+sr.value); sr.value = 0; sv.textContent = "0°"; initCrop(); });
            return [el("p", { class: "wps-hint", text: "Drag the box to move it, drag a corner to resize. Player cards look best in 3:4 portrait." }),
              el("h4", { text: "Aspect ratio" }), asp,
              el("button", { type: "button", class: "wps-btn wps-go wps-wide", text: "Apply crop", onclick: applyCrop }),
              el("h4", { text: "Rotate & flip" }),
              el("div", { class: "wps-chips" }, [chip("⟲ Left", function () { rotate90(-1); }), chip("⟳ Right", function () { rotate90(1); }), chip("⇋ Flip", function () { flip(true); }), chip("⇅ Flip", function () { flip(false); })]),
              el("label", { class: "wps-sl" }, [el("span", { text: "Straighten" }), sv, sr])];
          },
          adjust: function () {
            return [el("p", { class: "wps-hint", text: "Double-click a slider to reset it." }),
              slider("Exposure", "exp", -100, 100), slider("Brightness", "bri", -100, 100), slider("Contrast", "con", -100, 100),
              slider("Saturation", "sat", -100, 100), slider("Warmth", "warm", -100, 100), slider("Vignette", "vig", 0, 100), slider("Sharpen", "sharp", 0, 100),
              el("button", { type: "button", class: "wps-btn wps-wide", text: "Auto enhance", onclick: autoEnhance })];
          },
          filters: function () {
            var g = el("div", { class: "wps-fgrid" });
            var thumb = canvas(84, 84), tx = thumb.getContext("2d"), s = Math.max(84 / st.base.width, 84 / st.base.height);
            tx.drawImage(st.base, (84 - st.base.width * s) / 2, (84 - st.base.height * s) / 2, st.base.width * s, st.base.height * s);
            FILTERS.forEach(function (f) {
              var c = canvas(84, 84), cx = c.getContext("2d"); cx.putImageData(process(tx.getImageData(0, 0, 84, 84), {}, f[0]), 0, 0);
              var b = el("button", { type: "button", class: "wps-f" + (st.filter === f[0] ? " on" : ""), onclick: function () { commit(); st.filter = f[0]; [].forEach.call(g.children, function (x) { x.classList.remove("on"); }); b.classList.add("on"); draw(); } }, [c, el("span", { text: f[1] })]);
              g.appendChild(b);
            });
            return [g];
          },
          background: function () {
            var ai = el("button", { type: "button", class: "wps-btn wps-go wps-wide", html: "&#10024; Remove background", onclick: function () {
              ai.disabled = true; say("Finding the person in the picture… (the first time loads the background-removal files, about 25 MB)");
              W.removeBackground(st.base).then(function (m) { commit(); st.mask = m; if (st.bg.mode === "keep") st.bg.mode = "transparent"; maskChanged(); draw(); syncControls(); say("Background removed. Use the brush to tidy edges, then pick a new background.", "ok"); })
                .catch(function (e) { console.warn("[studio] background removal", e); say("Automatic removal isn't available on this device. Use the magic eraser or the brush instead.", "err"); })
                .then(function () { ai.disabled = false; });
            } });
            var tl = el("output", { text: String(wandTol) }), tr = el("input", { type: "range", min: 4, max: 90, value: wandTol });
            tr.addEventListener("input", function () { wandTol = +tr.value; tl.textContent = tr.value; });
            var all = el("input", { type: "checkbox", checked: wandAll }); all.addEventListener("change", function () { wandAll = all.checked; });
            var bs = el("output", { text: String(brush.size) }), br = el("input", { type: "range", min: 6, max: 200, value: brush.size });
            br.addEventListener("input", function () { brush.size = +br.value; bs.textContent = br.value; });
            var so = el("output", { text: Math.round(brush.soft * 100) + "%" }), sr = el("input", { type: "range", min: 0, max: 100, value: brush.soft * 100 });
            sr.addEventListener("input", function () { brush.soft = sr.value / 100; so.textContent = sr.value + "%"; });
            var tools = el("div", { class: "wps-chips" });
            [["none", "Off"], ["wand", "Magic eraser"], ["erase", "Erase brush"], ["restore", "Restore brush"]].forEach(function (t) {
              tools.appendChild(chip(t[1], function () { setTool(t[0]); [].forEach.call(tools.children, function (x) { x.classList.remove("on"); }); this.classList.add("on"); }, tool.name === t[0]));
            });
            var bgs = el("div", { class: "wps-bgs" });
            [["keep", "Original", "linear-gradient(135deg,#ddd,#999)"], ["transparent", "Transparent", "repeating-conic-gradient(#e5e7eb 0 25%,#fff 0 50%) 0 0/12px 12px"], ["team", "Team", "linear-gradient(160deg," + P + "," + shade(P, -0.45) + ")"],
             ["gold", "Gold", "radial-gradient(" + shade(A, 0.35) + "," + shade(A, -0.35) + ")"], ["studio", "Studio", "radial-gradient(#f8fafc,#94a3b8)"], ["color", "Colour", st.bg.color], ["image", "Picture", "linear-gradient(135deg,#60a5fa,#a78bfa)"]].forEach(function (b) {
              var btn = el("button", { type: "button", class: "wps-bg" + (st.bg.mode === b[0] ? " on" : ""), title: b[1], onclick: function () {
                if (b[0] === "image") { W.pickImage().then(function (u) { if (!u) return; loadImage(u).then(function (im) { commit(); st.bg.mode = "image"; st.bg.img = im; mark(); draw(); }); }); return; }
                if (b[0] === "color") { col.click(); return; }
                commit(); st.bg.mode = b[0]; mark(); draw();
              } }, [el("i", { style: "background:" + b[2] }), el("span", { text: b[1] })]);
              btn.dataset.mode = b[0]; bgs.appendChild(btn);
            });
            var col = el("input", { type: "color", value: st.bg.color, style: "position:absolute;opacity:0;width:0;height:0" });
            col.addEventListener("input", function () { if (st.bg.mode !== "color") commit(); st.bg.mode = "color"; st.bg.color = col.value; mark(); draw(); });
            function mark() { [].forEach.call(bgs.children, function (x) { x.classList.toggle("on", x.dataset.mode === st.bg.mode); }); if (!st.mask && st.bg.mode !== "keep") say("Remove the background first, then the new background shows behind the person."); }
            return [el("p", { class: "wps-hint", text: "Removal runs on this computer. Nothing is sent to any outside service." }), ai,
              el("h4", { text: "Fine-tune" }), tools,
              el("label", { class: "wps-sl" }, [el("span", { text: "Brush size" }), bs, br]),
              el("label", { class: "wps-sl" }, [el("span", { text: "Brush softness" }), so, sr]),
              el("label", { class: "wps-sl" }, [el("span", { text: "Magic eraser tolerance" }), tl, tr]),
              el("label", { class: "wps-ck" }, [all, el("span", { text: "Magic eraser: remove the colour everywhere, not just the touching area" })]),
              el("div", { class: "wps-chips" }, [
                chip("Smooth edges", function () { if (!st.mask) return; commit(); blurAlpha(st.mask, Math.max(1, Math.round(Math.max(st.base.width, st.base.height) / 600))); maskChanged(); draw(); }),
                chip("Invert", function () { if (!st.mask) return; commit(); var x = st.mask.getContext("2d"), id = x.getImageData(0, 0, st.mask.width, st.mask.height); for (var i = 3; i < id.data.length; i += 4) id.data[i] = 255 - id.data[i]; x.putImageData(id, 0, 0); maskChanged(); draw(); }),
                chip("Bring back everything", function () { if (!st.mask) return; commit(); st.mask = null; maskChanged(); draw(); })]),
              el("h4", { text: "New background" }), bgs, col];
          }
        };
        function autoEnhance() {   // stretch levels from the 1st/99th percentile of brightness
          var c = small.getContext("2d").getImageData(0, 0, small.width, small.height).data, hist = new Uint32Array(256), n = 0;
          for (var i = 0; i < c.length; i += 16) { hist[Math.round(0.2126 * c[i] + 0.7152 * c[i + 1] + 0.0722 * c[i + 2])]++; n++; }
          var lo = 0, hi = 255, acc = 0; for (var a = 0; a < 256; a++) { acc += hist[a]; if (acc > n * 0.01) { lo = a; break; } }
          acc = 0; for (var b = 255; b >= 0; b--) { acc += hist[b]; if (acc > n * 0.01) { hi = b; break; } }
          commit(); var mid = (lo + hi) / 2;
          st.adj.con = clamp(Math.round((255 / Math.max(40, hi - lo) - 1) * 40), 0, 45); st.adj.bri = clamp(Math.round((128 - mid) / 3), -30, 30); st.adj.sat = 12; st.adj.sharp = 20;
          syncControls(); draw(); say("Auto enhance applied. Adjust any slider to taste.", "ok");
        }
        function setTool(n) { tool = { name: n }; if (n !== "crop") crop = null; drawOverlay(); over.style.pointerEvents = n === "none" ? "none" : "auto"; }
        var cur = "adjust";
        function setTab(t) {
          cur = t; controls = [];
          [].forEach.call(tabs.children, function (b) { b.setAttribute("aria-selected", b.dataset.t === t ? "true" : "false"); });
          panel.innerHTML = ""; panes[t]().forEach(function (n) { panel.appendChild(n); });
          if (t === "crop") { setTool("crop"); initCrop(); } else if (tool.name === "crop" || t !== "background") setTool("none");
        }
        function syncControls() { controls.forEach(function (f) { f(); }); if (cur === "filters" || cur === "background") setTab(cur); }
        [["crop", "Crop"], ["adjust", "Adjust"], ["filters", "Filters"], ["background", "Background"]].forEach(function (t) {
          var b = el("button", { type: "button", role: "tab", text: t[1], onclick: function () { setTab(t[0]); } }); b.dataset.t = t[0]; tabs.appendChild(b);
        });
        window.addEventListener("resize", fit);
        setTab(opts.tab || "adjust"); syncButtons();
        requestAnimationFrame(fit);
      });
    }, function (e) { alert(e.message); return null; });
  };
  function shade(hex, k) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return hex;
    var n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    var f = function (c) { return Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k); };
    return "#" + [f(r), f(g), f(b)].map(function (c) { return ("0" + c.toString(16)).slice(-2); }).join("");
  }
  W.shade = shade;
  W.STUDIO_ORIGINAL = "__original__";

  // Every image upload in this portal goes through the Photo Studio (wcnl-media-editor.js calls WCNL.editImage
  // for file pickers and drag & drop). Resolves to the edited File, the original File ("Use original") or null (cancel).
  function dataUrlToFile(url, name) {
    var m = /^data:([^;]+);base64,(.*)$/.exec(url); if (!m) return null;
    var bin = atob(m[2]), u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    var ext = m[1] === "image/png" ? ".png" : ".jpg", base = String(name || "image").replace(/\.[^.]+$/, "");
    try { return new File([u8], base + ext, { type: m[1], lastModified: Date.now() }); } catch (e) { var b = new Blob([u8], { type: m[1] }); b.name = base + ext; return b; }
  }
  W.editImage = function (file, o) {
    o = o || {};
    if (!file || !/^image\/(jpeg|png|webp|bmp)$/i.test(file.type || "")) return Promise.resolve(file);
    return W.readFile(file).then(function (url) {
      return W.photoStudio(url, { title: (o.count > 1 ? "Image " + o.index + " of " + o.count + " · " : "") + (file.name || ""), allowOriginal: true, cancelText: o.allowCancel === false ? "Close" : "Cancel upload" });
    }).then(function (r) {
      if (r === W.STUDIO_ORIGINAL) return file;
      if (r == null) return o.allowCancel === false ? file : null;
      return dataUrlToFile(r, file.name) || file;
    }, function () { return file; });
  };

  var styled = false;
  function addCss() {
    if (styled) return; styled = true;
    var css = [
      "html.wps-open,html.wps-open body{overflow:hidden}",
      ".wps{position:fixed;inset:0;z-index:2147483000;background:#0b1220;color:#e5e7eb;display:flex;flex-direction:column;font-family:Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}",
      ".wps-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 16px;border-bottom:1px solid rgba(255,255,255,.08);background:#0a1f44;flex-wrap:wrap}",
      ".wps-title{display:flex;align-items:baseline;gap:10px;min-width:0}.wps-title strong{color:#c9a227;font-size:16px;letter-spacing:.04em}.wps-title span{font-size:13px;color:#cbd5e1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".wps-tb{display:flex;gap:8px;align-items:center;flex-wrap:wrap}",
      ".wps-btn,.wps-ib{border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#fff;border-radius:8px;padding:7px 14px;font:inherit;font-size:14px;cursor:pointer}",
      ".wps-btn:hover,.wps-ib:hover{background:rgba(255,255,255,.14)}.wps-ib{padding:6px 10px;font-size:16px;line-height:1}.wps-ib[disabled]{opacity:.35;cursor:default}.wps-cmp{font-size:13px}",
      ".wps-go{background:#c9a227;border-color:#c9a227;color:#0a1f44;font-weight:700}.wps-go:hover{background:#d8b43a}.wps-go[disabled]{opacity:.6}",
      ".wps-body{flex:1;display:grid;grid-template-columns:minmax(0,1fr) 320px;min-height:0}",
      ".wps-stage{position:relative;min-width:0;min-height:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 40%,#1e293b,#0b1220)}",
      ".wps-cv{position:relative;line-height:0;box-shadow:0 20px 60px rgba(0,0,0,.5)}.wps-cv canvas{display:block;max-width:100%;transition:transform .05s}.wps-cv canvas+canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;touch-action:none}",
      ".wps-side{display:flex;flex-direction:column;min-height:0;border-left:1px solid rgba(255,255,255,.08);background:#0f172a}",
      ".wps-tabs{display:grid;grid-template-columns:repeat(4,1fr);border-bottom:1px solid rgba(255,255,255,.08)}",
      ".wps-tabs button{background:none;border:0;color:#94a3b8;padding:12px 4px;font:inherit;font-size:13px;font-weight:600;cursor:pointer;border-bottom:2px solid transparent}.wps-tabs button[aria-selected=true]{color:#fff;border-color:#c9a227}",
      ".wps-panel{flex:1;overflow:auto;padding:14px 16px;display:grid;gap:12px;align-content:start}",
      ".wps-panel h4{margin:6px 0 0;font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#c9a227}",
      ".wps-hint{margin:0;font-size:12px;color:#94a3b8;line-height:1.5}",
      ".wps-sl{display:grid;grid-template-columns:1fr auto;gap:4px 8px;font-size:13px}.wps-sl output{color:#cbd5e1;font-variant-numeric:tabular-nums}.wps-sl input{grid-column:1/-1;accent-color:#c9a227;width:100%}",
      ".wps-ck{display:flex;gap:8px;align-items:flex-start;font-size:12px;color:#cbd5e1}.wps-ck input{accent-color:#c9a227;margin-top:2px}",
      ".wps-chips{display:flex;flex-wrap:wrap;gap:6px}.wps-chip{border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);color:#e5e7eb;border-radius:999px;padding:6px 11px;font:inherit;font-size:12px;cursor:pointer}",
      ".wps-chip:hover{background:rgba(255,255,255,.1)}.wps-chip.on{background:#c9a227;border-color:#c9a227;color:#0a1f44;font-weight:700}",
      ".wps-wide{width:100%}",
      ".wps-fgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.wps-f{background:none;border:2px solid transparent;border-radius:10px;padding:3px;color:#cbd5e1;font:inherit;font-size:11px;cursor:pointer;display:grid;gap:4px;justify-items:center}",
      ".wps-f canvas{width:100%;height:auto;border-radius:7px;display:block}.wps-f.on{border-color:#c9a227;color:#fff}",
      ".wps-bgs{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.wps-bg{background:none;border:0;color:#cbd5e1;font:inherit;font-size:11px;cursor:pointer;display:grid;gap:4px;justify-items:center;padding:0}",
      ".wps-bg i{display:block;width:44px;height:44px;border-radius:10px;border:2px solid rgba(255,255,255,.2)}.wps-bg.on i{border-color:#c9a227;box-shadow:0 0 0 2px rgba(201,162,39,.35)}.wps-bg.on{color:#fff}",
      ".wps-status{padding:10px 16px;font-size:12px;color:#cbd5e1;border-top:1px solid rgba(255,255,255,.08);min-height:38px}.wps-ok{color:#86efac}.wps-err{color:#fca5a5}",
      "@media (max-width:820px){.wps-body{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) 46%}.wps-side{border-left:0;border-top:1px solid rgba(255,255,255,.08)}.wps-title span{display:none}.wps-top{padding:8px 10px}.wps-btn{padding:6px 10px}}"
    ].join("\n");
    var s = document.createElement("style"); s.id = "wcnl-photo-studio-css"; s.textContent = css; document.head.appendChild(s);
  }
})();
