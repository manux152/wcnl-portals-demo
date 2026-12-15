/*!
 * WCNL admin: Currency editor (added 2026-12-14, Update 57). WCNL.openCurrencyEditor(onSaved)
 * Opened from Payments ("Currency" button) and Player Registration settings. API: api/currency.php.
 * The league currency is what every fee, fine and payment is charged in. Visitors can also see an approximate
 * amount in their own currency (worked out on their device from its time zone and language).
 */
(function () {
  var W = (window.WCNL = window.WCNL || {});
  function token() { try { return localStorage.getItem("admin_auth_token") || ""; } catch (e) { return ""; } }
  function call(qs, body) {
    return fetch("/api/currency.php" + (qs ? "?" + qs : ""), { method: body ? "POST" : "GET", headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: "Bearer " + token() }, body: body ? JSON.stringify(body) : undefined })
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
  var css = [
    ".wcu-bg{position:fixed;inset:0;background:rgba(2,6,23,.55);z-index:1000;display:flex;align-items:center;justify-content:center;padding:16px}",
    ".wcu-m{background:hsl(var(--card,0 0% 100%));color:inherit;border-radius:14px;width:min(640px,100%);max-height:calc(var(--wvh,1vh)*90);overflow:auto;padding:18px;border:1px solid #c9a227}",
    ".wcu-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}.wcu-h h3{margin:0;font-size:19px}.wcu-x{background:none;border:0;font-size:24px;cursor:pointer;color:inherit}",
    ".wcu-m p{margin:0 0 10px;font-size:13.5px;color:hsl(var(--muted-foreground,215 16% 47%));line-height:1.5}",
    ".wcu-g{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:10px 14px;margin-bottom:10px}",
    ".wcu-f{display:flex;flex-direction:column;gap:4px;min-width:0}.wcu-f>span{font-weight:600;font-size:13.5px}",
    ".wcu-m select,.wcu-m input:not([type=checkbox]){width:100%;min-width:0;height:40px;padding:0 10px;border:1px solid hsl(var(--border,214 32% 91%));border-radius:8px;background:hsl(var(--background,0 0% 100%));color:inherit}",
    ".wcu-sw{display:flex;gap:10px;align-items:flex-start;margin:8px 0 12px;cursor:pointer}.wcu-sw input{width:20px;height:20px;flex:none;margin-top:2px}.wcu-sw small{display:block;color:hsl(var(--muted-foreground,215 16% 47%))}",
    ".wcu-rates{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:8px 0}",
    ".wcu-r{display:flex;align-items:center;gap:6px;font-size:13px;min-width:0}.wcu-r b{width:38px;flex:none}.wcu-r input{height:34px!important}",
    ".wcu-a{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:12px}.wcu-msg{font-size:13px;margin-top:6px}.wcu-msg.err{color:#dc2626}.wcu-msg.ok{color:#16a34a}",
    "@media (max-width:640px){.wcu-g{grid-template-columns:minmax(0,1fr)}}"
  ].join("\n");
  W.openCurrencyEditor = function (onSaved) {
    if (!document.querySelector("style[data-wcnl=admin-currency]")) { var st = el("style", { "data-wcnl": "admin-currency" }); st.textContent = css; document.head.appendChild(st); }
    var bg = el("div", { class: "wcu-bg", role: "dialog", "aria-modal": "true", "aria-label": "Currency" });
    function close() { bg.remove(); document.removeEventListener("keydown", esc); }
    function esc(e) { if (e.key === "Escape") close(); }
    var box = el("div", { class: "wcu-m" }, [el("div", { class: "wcu-h" }, [el("h3", { text: "Currency" }), el("button", { type: "button", class: "wcu-x", "aria-label": "Close", text: "×", onclick: close })]), el("p", { text: "Loading…" })]);
    bg.appendChild(box); bg.addEventListener("click", function (e) { if (e.target === bg) close(); });
    document.addEventListener("keydown", esc); document.body.appendChild(bg);
    call("").then(function (j) { draw(j.data, j.currencies || []); }, function (e) { box.lastChild.textContent = e.message; });
    function draw(c, list) {
      while (box.childNodes.length > 1) box.removeChild(box.lastChild);
      var code = el("select", {}, list.map(function (x) { return el("option", { value: x.code, text: x.code + " · " + x.name + " (" + x.symbol + ")" }); })); code.value = c.code;
      var sym = el("input", { type: "text", maxlength: "8", value: c.symbol, placeholder: "Symbol" });
      code.addEventListener("change", function () { var x = list.filter(function (y) { return y.code === code.value; })[0]; if (x) sym.value = x.symbol; drawRates(); });
      var loc = el("input", { type: "checkbox" }); loc.checked = !!c.show_local;
      var rates = el("div", { class: "wcu-rates" }), inputs = {};
      function drawRates() {
        rates.innerHTML = ""; inputs = {};
        var same = code.value === c.code;
        list.forEach(function (x) {
          if (x.code === code.value) return;
          var i = el("input", { type: "number", min: "0", step: "any", value: same && c.rates[x.code] ? String(c.rates[x.code]) : "", placeholder: "rate", "aria-label": "1 " + code.value + " in " + x.code });
          inputs[x.code] = i; rates.appendChild(el("label", { class: "wcu-r" }, [el("b", { text: x.code }), i]));
        });
      }
      drawRates();
      var msg = el("div", { class: "wcu-msg", role: "status" });
      var mine = W.visitorCurrency ? W.visitorCurrency() : "";
      box.appendChild(el("p", { text: "Every fee, fine and payment is charged and recorded in the league currency. Changing it does not convert amounts that were already entered." }));
      box.appendChild(el("div", { class: "wcu-g" }, [el("label", { class: "wcu-f" }, [el("span", { text: "League currency" }), code]), el("label", { class: "wcu-f" }, [el("span", { text: "Symbol shown" }), sym])]));
      box.appendChild(el("label", { class: "wcu-sw" }, [loc, el("span", {}, [el("strong", { text: "Also show each visitor's own currency" }),
        el("small", { text: "Fees on the website get an “about” amount in the visitor's currency, picked from their device's time zone and language (no tracking). It is only a guide: they still pay in the league currency." + (mine ? " This device looks like " + mine + "." : "") })])]));
      box.appendChild(el("p", {}, [el("strong", { text: "Exchange rates: " }), "how much of each currency equals 1 " + code.value + ". Leave a box empty to not show that currency." + (c.rates_updated ? " Last downloaded " + c.rates_updated + "." : "")]));
      var fetchBtn = el("button", { type: "button", class: "wa-btn", text: "Download today's rates", onclick: function () {
        if (code.value !== c.code) { msg.className = "wcu-msg err"; msg.textContent = "Save the new currency first, then download its rates."; return; }
        fetchBtn.disabled = true; msg.className = "wcu-msg"; msg.textContent = "Downloading…";
        call("action=fetch_rates", {}).then(function (j) { c = j.data; drawRates(); msg.className = "wcu-msg ok"; msg.textContent = j.message; fetchBtn.disabled = false; if (W.setCurrency) W.setCurrency(c); },
          function (e) { msg.className = "wcu-msg err"; msg.textContent = e.message; fetchBtn.disabled = false; });
      } });
      box.appendChild(el("div", {}, [fetchBtn]));
      box.appendChild(rates); box.appendChild(msg);
      var save = el("button", { type: "button", class: "wa-btn wa-primary", text: "Save currency", onclick: function () {
        var r = {}; Object.keys(inputs).forEach(function (k) { var v = parseFloat(inputs[k].value); if (v > 0) r[k] = v; });
        save.disabled = true;
        call("action=save", { code: code.value, symbol: sym.value.trim(), show_local: loc.checked, rates: r, rates_for_new_code: code.value !== c.code && Object.keys(r).length > 0 })
          .then(function (j) { if (W.setCurrency) W.setCurrency(j.data); close(); if (onSaved) onSaved(j.data); },
                function (e) { save.disabled = false; msg.className = "wcu-msg err"; msg.textContent = e.message; });
      } });
      box.appendChild(el("div", { class: "wcu-a" }, [el("button", { type: "button", class: "wa-btn", text: "Cancel", onclick: close }), save]));
    }
  };
})();
