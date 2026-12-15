/*!
 * WCNL currency helper (added 2026-12-14, Update 57).
 * The league currency is set in admin > Payments > Currency (api/currency.php). Every fee is charged in it.
 * WCNL.money(n)       -> "KSh 1,000" in the league currency
 * WCNL.moneyLocal(n)  -> "about USD 7.70" in the visitor's own currency, or "" when it is the same / unknown.
 * The visitor's currency is worked out on their own device from its time zone and language (no IP lookup,
 * nothing is sent anywhere). In the admin panel (data-replace-ksh on the script tag) the "KSh" labels of the
 * older pages are swapped for the chosen symbol.
 */
(function () {
  if (window.__wcnlCurrency) return; window.__wcnlCurrency = 1;
  var W = (window.WCNL = window.WCNL || {});
  var me = document.currentScript, replaceKsh = !!(me && me.hasAttribute("data-replace-ksh"));
  var DEF = { code: "KES", symbol: "KSh", name: "Kenyan shilling", decimals: 0, show_local: true, rates: {} };
  var cur = DEF;
  try { var c0 = JSON.parse(localStorage.getItem("wcnl:cur") || "null"); if (c0 && c0.d && c0.d.code) cur = c0.d; } catch (e) {}
  window.__wcnlCurSym = cur.symbol;

  var TZ = {
    "Africa/Nairobi": "KES", "Africa/Kampala": "UGX", "Africa/Dar_es_Salaam": "TZS", "Africa/Kigali": "RWF", "Africa/Bujumbura": "BIF", "Africa/Juba": "SSP",
    "Africa/Addis_Ababa": "ETB", "Africa/Mogadishu": "SOS", "Africa/Kinshasa": "CDF", "Africa/Lubumbashi": "CDF", "Africa/Khartoum": "SDG", "Africa/Asmara": "ERN",
    "Africa/Djibouti": "DJF", "Africa/Johannesburg": "ZAR", "Africa/Lagos": "NGN", "Africa/Accra": "GHS", "Africa/Lusaka": "ZMW", "Africa/Blantyre": "MWK",
    "Africa/Maputo": "MZN", "Africa/Cairo": "EGP", "Africa/Casablanca": "MAD", "Europe/London": "GBP", "Europe/Stockholm": "SEK", "Europe/Oslo": "NOK",
    "Europe/Zurich": "CHF", "Asia/Dubai": "AED", "Asia/Riyadh": "SAR", "Asia/Kolkata": "INR", "Asia/Calcutta": "INR", "Asia/Shanghai": "CNY",
    "America/Toronto": "CAD", "America/Vancouver": "CAD", "America/Edmonton": "CAD", "America/Winnipeg": "CAD", "America/Halifax": "CAD", "America/Regina": "CAD",
    "America/St_Johns": "CAD", "Pacific/Honolulu": "USD"
  };
  var EURO = "Amsterdam Athens Berlin Bratislava Brussels Dublin Helsinki Lisbon Ljubljana Luxembourg Madrid Malta Monaco Paris Riga Rome Tallinn Vienna Vilnius Zagreb Nicosia".split(" ");
  var US = "New_York Chicago Denver Los_Angeles Phoenix Anchorage Detroit Boise Juneau Adak Indiana Kentucky North_Dakota Menominee Nome Sitka Metlakatla Yakutat".split(" ");
  var CC = { KE: "KES", UG: "UGX", TZ: "TZS", RW: "RWF", BI: "BIF", SS: "SSP", ET: "ETB", SO: "SOS", CD: "CDF", SD: "SDG", ER: "ERN", DJ: "DJF", ZA: "ZAR", NG: "NGN", GH: "GHS",
    ZM: "ZMW", MW: "MWK", MZ: "MZN", EG: "EGP", MA: "MAD", US: "USD", GB: "GBP", CA: "CAD", AU: "AUD", AE: "AED", SA: "SAR", IN: "INR", CN: "CNY", SE: "SEK", NO: "NOK", CH: "CHF",
    DE: "EUR", FR: "EUR", IT: "EUR", ES: "EUR", NL: "EUR", BE: "EUR", IE: "EUR", PT: "EUR", AT: "EUR", FI: "EUR", GR: "EUR" };
  function visitor() {
    var z = ""; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    if (TZ[z]) return TZ[z];
    var p = z.split("/");
    if (p[0] === "Europe" && EURO.indexOf(p[1]) >= 0) return "EUR";
    if (p[0] === "America" && US.indexOf(p[1]) >= 0) return "USD";
    if (p[0] === "Australia") return "AUD";
    var langs = (navigator.languages || [navigator.language || ""]);
    for (var i = 0; i < langs.length; i++) { var m = /[-_]([A-Za-z]{2})\b/.exec(langs[i] || ""); if (m && CC[m[1].toUpperCase()]) return CC[m[1].toUpperCase()]; }
    return "";
  }
  var DEC = { UGX: 0, TZS: 0, RWF: 0, BIF: 0, SOS: 0, CDF: 0, DJF: 0, MWK: 0, KES: 0 };
  function fmt(n, dec) { return (+n || 0).toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
  W.currency = function () { return cur; };
  W.visitorCurrency = visitor;
  W.money = function (n) { return cur.symbol + " " + fmt(n, cur.decimals || 0); };
  W.moneyLocal = function (n) {
    if (!cur.show_local) return "";
    var v = visitor(); if (!v || v === cur.code) return "";
    var r = cur.rates && cur.rates[v]; if (!r) return "";
    var x = (+n || 0) * r, dec = DEC[v] != null ? DEC[v] : (x >= 100 ? 0 : 2);
    return "about " + v + " " + fmt(x, dec);
  };
  W.currencyReady = (function load(i) {
    var list = ["/api/currency.php", "/public-portal/api/currency.php"];
    if (i >= list.length) return Promise.resolve(cur);
    return fetch(list[i], { headers: { Accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (j) {
        if (!j || !j.data || !j.data.code) throw 0;
        cur = j.data; window.__wcnlCurSym = cur.symbol; W.currencyList = j.currencies || [];
        try { localStorage.setItem("wcnl:cur", JSON.stringify({ t: Date.now(), d: cur })); } catch (e) {}
        if (replaceKsh) queue();
        try { window.dispatchEvent(new CustomEvent("wcnl:currency", { detail: cur })); } catch (e) {}
        return cur;
      })
      .catch(function () { return load(i + 1); });
  })(0);
  W.setCurrency = function (c) { cur = c; window.__wcnlCurSym = c.symbol; try { localStorage.setItem("wcnl:cur", JSON.stringify({ t: Date.now(), d: c })); } catch (e) {} if (replaceKsh) queue(); };

  // admin: swap "KSh" in older labels for the chosen symbol
  var t = null;
  function swap() {
    t = null;
    if (cur.symbol === "KSh" || !document.body) return;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) {
      if (n.nodeValue.indexOf("KSh") < 0) continue;
      var p = n.parentElement; if (p && p.closest("script,style,textarea,[contenteditable]")) continue;
      n.nodeValue = n.nodeValue.replace(/KSh/g, cur.symbol);
    }
  }
  function queue() { if (!t) t = setTimeout(swap, 60); }
  if (replaceKsh) new MutationObserver(function () { if (cur.symbol !== "KSh") queue(); }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
})();
