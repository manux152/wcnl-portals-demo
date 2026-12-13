/*! WCNL: follow the device's light / dark setting on every portal (added 2026-12-13).
 * Adds or removes the "dark" class on <html> (the portals' Tailwind dark theme) from prefers-color-scheme,
 * and switches live when the phone or computer changes mode. An in-page theme toggle still works until the
 * device setting next changes. Loaded first in <head> so pages don't flash the wrong colours. */
(function () {
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  var root = document.documentElement;
  function apply(dark) {
    root.classList.toggle("dark", !!dark); root.classList.toggle("light", !dark);
    root.style.colorScheme = dark ? "dark" : "light";
    var m = document.querySelector('meta[name="theme-color"]');
    if (!m && document.head) { m = document.createElement("meta"); m.name = "theme-color"; document.head.appendChild(m); }
    if (m) m.content = dark ? "#0a1222" : "#0a1f44";
    try { window.dispatchEvent(new CustomEvent("wcnl:theme", { detail: { dark: !!dark } })); } catch (e) {}
  }

  // dark-mode colours for the extra features (fixtures extras, Road to the Final, player pages, assistant, Fan Zone)
  var D = "html.dark ";
  var css = [
    D + ".wf-countdown{background:rgba(245,158,11,.14);color:#fcd34d;border-color:rgba(252,211,77,.45)}",
    D + ".wf-live{background:rgba(220,38,38,.18);color:#fca5a5;border-color:rgba(252,165,165,.45)}",
    D + ".wf-break{background:rgba(99,102,241,.18);color:#c7d2fe;border-color:rgba(199,210,254,.4)}",
    D + ".wf-ft{background:rgba(255,255,255,.06);color:#e5e7eb;border-color:rgba(255,255,255,.14)}",
    D + ".wf-bar{background:#374151}" + D + ".wf-tw{color:#4ade80}",
    // Road to the Final
    D + ".wrd{color:#e5e7eb}" + D + ".wrd-group," + D + ".wrd-m," + D + ".wrd-rr{background:#0f1b33;border-color:rgba(201,162,39,.45);box-shadow:none}",
    D + ".wrd-gt td{border-top-color:rgba(255,255,255,.07)}" + D + ".wrd-gt td.pts," + D + ".wrd-t b," + D + ".wrd-bar b," + D + ".wrd-h3," + D + ".wrd-ch{color:#f4e3a1}",
    D + ".wrd-row:hover{background:rgba(201,162,39,.12)}" + D + ".wrd-gf," + D + ".wrd-mf{background:rgba(255,255,255,.04);border-color:rgba(255,255,255,.07);color:#94a3b8}",
    D + ".wrd-route{background:rgba(201,162,39,.12);color:#f4e3a1}" + D + ".wrd-stage{color:#94a3b8}",
    D + ".wrd-bwrap{background:linear-gradient(180deg,#0b1427,#081020);border-color:rgba(201,162,39,.45)}",
    D + ".wrd-m.proj{background:#0c162b}" + D + ".wrd-t.proj .wrd-name{color:#cbd5e1}" + D + ".wrd-t+.wrd-t{border-top-color:rgba(255,255,255,.07)}",
    D + ".wrd-line{stroke:#475569}" + D + ".wrd-mini," + D + ".wrd-bar i{background:#1f2a44}" + D + ".wrd-key," + D + ".wrd-gt th," + D + ".wrd-gt small," + D + ".wrd-tn small{color:#94a3b8}",
    D + ".wrd-logo{background:#1f2a44;color:#f4e3a1;border-color:#0f1b33}",
    D + ".wrd-mc{background:#0f1b33;color:#e5e7eb}" + D + ".wrd-mc-vs," + D + ".wrd-mc-road strong{color:#f4e3a1}" + D + ".wrd-mc-road li{border-bottom-color:rgba(255,255,255,.07)}",
    D + ".wrd-mc-note{background:rgba(245,158,11,.14);color:#fcd34d}",
    // player pages + assistant
    D + ".wx-stat{background:#111827;border-color:#1f2937}" + D + ".wx-list li{border-bottom-color:#1f2937}",
    D + ".wx-panel{background:#0f172a;color:#e5e7eb;border-color:#1f2937}" + D + ".wx-bot{background:#1f2937;color:#e5e7eb}",
    D + ".wx-chip{background:rgba(99,102,241,.16);border-color:rgba(129,140,248,.45);color:#c7d2fe}",
    D + ".wx-form{border-top-color:#1f2937}" + D + ".wx-input{background:#111827;color:#f3f4f6;border-color:#374151}",
    // Fan Zone
    D + ".wfz-root{color:#e5e7eb}" + D + ".wfz-panel{background:#0f172a;color:#e5e7eb;border-color:#1f2937}",
    D + ".wfz-input," + D + ".wfz-btn," + D + ".wfz-card," + D + ".wfz-num{border-color:#374151}" + D + ".wfz-badge{background:#1f2937}" + D + ".wfz-points{border-top-color:#374151}"
  ].join("\n");
  function addCss() { if (document.getElementById("wcnl-dark-css")) return; var st = document.createElement("style"); st.id = "wcnl-dark-css"; st.textContent = css; (document.head || document.documentElement).appendChild(st); }
  addCss();
  try { localStorage.setItem("theme", "system"); } catch (e) {}          // the main site's theme library: follow the system
  apply(mq && mq.matches);
  if (mq) { var on = function (e) { apply(e.matches); }; mq.addEventListener ? mq.addEventListener("change", on) : mq.addListener(on); }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && mq && root.classList.contains("dark") !== mq.matches && !root.hasAttribute("data-wcnl-manual")) apply(mq.matches); });
  (window.WCNL = window.WCNL || {}).isDark = function () { return root.classList.contains("dark"); };
})();
