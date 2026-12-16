/*!
 * WCNL coach portal: grouped sidebar, same as the admin panel (copied from wcnl-admin-navgroups.js, Update 78).
 * The bundle renders a heading button (.wnav-h[data-wgh]) before each group of menu links (a[data-wg]).
 * This script opens and closes groups (remembered in localStorage "wcnl:coach-navg"), always keeps the group of the
 * page you are on open, and styles the headings. In the narrow (collapsed) sidebar every icon stays visible.
 */
(function () {
  var KEY = "wcnl:coach-navg", DEF_OPEN = { "Overview": 1, "Matchday": 1, "Team": 1, "Messages & media": 1, "Admin panel": 1 };
  function load() { try { var v = JSON.parse(localStorage.getItem(KEY) || "null"); if (v && typeof v === "object") return v; } catch (e) {} return null; }
  var open = load() || DEF_OPEN;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(open)); } catch (e) {} }
  function esc(v) { return String(v).replace(/["\\]/g, "\\$&"); }
  var st = document.createElement("style"); st.id = "wnav-state";
  var base = document.createElement("style"); base.id = "wnav-base";
  base.textContent = [
    ".wnav-h{all:unset;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;width:100%;margin:14px 0 4px;padding:6px 12px;border-radius:8px;cursor:pointer;",
    "font:700 11px/1.2 Inter,ui-sans-serif,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:hsl(var(--sidebar-foreground,0 0% 100%)/.55)}",
    ".wnav-h:first-child{margin-top:0}.wnav-h:hover{color:hsl(var(--sidebar-foreground,0 0% 100%)/.9);background:hsl(var(--sidebar-accent,220 40% 20%)/.5)}",
    ".wnav-h:focus-visible{outline:2px solid #c9a227;outline-offset:1px}.wnav-h svg{transition:transform .2s;flex:none}",
    ".wnav-h.has-active{color:#c9a227}",
    "aside.w-20 .wnav-h{margin:8px 6px 4px;padding:0;height:1px;background:hsl(var(--sidebar-foreground,0 0% 100%)/.15);pointer-events:none}aside.w-20 .wnav-h>*{display:none}aside.w-20 .wnav-h:first-child{display:none}",
    "@media (hover:none){aside .nav-item:not(.nav-item-active):hover{background:transparent}}"
  ].join("");
  var shut = null, lastAct = null; // the current page's group, closed by hand until you leave it
  function activeGroup() { var a = document.querySelector(".wcs-aside .wcs-active[data-wg]"); return a ? a.getAttribute("data-wg") : null; }
  function isOpen(g, act) { return !!open[g] || (g === act && shut !== g); }
  function apply() {
    var act = activeGroup(), css = [];
    if (act !== lastAct) { shut = null; lastAct = act; }
    document.querySelectorAll("aside .wnav-h[data-wgh]").forEach(function (h) {
      var g = h.getAttribute("data-wgh"), o = isOpen(g, act);
      if (h.getAttribute("aria-expanded") !== String(o)) h.setAttribute("aria-expanded", String(o));
      h.classList.toggle("has-active", g === act);
      if (!o) css.push('.wcs-aside:not(.wcs-collapsed) [data-wg="' + esc(g) + '"]{display:none!important}aside .wnav-h[data-wgh="' + esc(g) + '"] svg{transform:rotate(-90deg)}');
    });
    var t = css.join("");
    if (st.textContent !== t) st.textContent = t;
  }
  document.addEventListener("click", function (e) {
    var h = e.target && e.target.closest ? e.target.closest(".wnav-h[data-wgh]") : null;
    if (!h) { setTimeout(apply, 60); return; }
    e.preventDefault();
    var g = h.getAttribute("data-wgh"), act = activeGroup();
    if (isOpen(g, act)) { delete open[g]; if (g === act) shut = g; } else { open[g] = 1; if (shut === g) shut = null; }
    save(); apply();
  }, true);
  window.addEventListener("popstate", function () { setTimeout(apply, 60); });
  function boot() {
    if (!document.head) return setTimeout(boot, 30);
    document.head.appendChild(st);
    var mo = new MutationObserver(function () { clearTimeout(boot._t); boot._t = setTimeout(apply, 30); });
    mo.observe(document.body || document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    apply();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
