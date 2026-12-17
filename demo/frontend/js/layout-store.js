/* TownHall static header/footer layout store (Admin -> Template -> Header & Footer).
 *
 * The static site has no backend, so the header, navigation and footer
 * layouts chosen in admin/header-footer.html are kept in this browser's
 * localStorage and applied here on every public page:
 *   - the choices are written as data-header-layout / data-nav-layout /
 *     data-footer-layout attributes on <html>
 *   - one override stylesheet (injected below) restyles the shared
 *     header/footer hooks (.site-header-inner, nav[aria-label="Main"],
 *     .site-footer, ...) for each non-default layout
 *
 * Layouts only move/restyle the existing header and footer elements, so
 * they compose with the other Template features: the custom logo and
 * colours from Styles (js/theme-store.js — the rules below use the same
 * --color-brand variables) and the custom primary/footer links from
 * Navigation (js/nav-store.js — the rules target the nav containers and
 * the .nav-link class those links carry). The default layout adds no
 * visual change at all: the authored template renders exactly as drawn.
 *
 * Loaded in <head> right after js/theme-store.js on every public page so
 * the layout applies before first paint. In admin pages it is loaded as
 * ../js/layout-store.js (for the picker only; the admin chrome itself is
 * not restyled — it has none of the site header/footer hooks).
 *
 * IMPORTANT: this is browser-local only. Other visitors and other
 * browsers keep the default layout until a real backend stores the
 * layout server-side.
 */
(function () {
  "use strict";
  var KEY = "townhall.layout.v1";
  var DEFAULTS = { header: "logo-left", nav: "horizontal", footer: "standard", companyName: "WebHosting.coop" };
  var OPTIONS = {
    header: ["logo-left", "centered", "stacked"],
    nav: ["horizontal", "centered", "pills"],
    footer: ["standard", "centered", "columns", "minimal"]
  };

  function layout() {
    var saved = {};
    try { saved = JSON.parse(window.localStorage.getItem(KEY) || "{}") || {}; } catch (e) { saved = {}; }
    var out = {};
    Object.keys(OPTIONS).forEach(function (k) {
      out[k] = OPTIONS[k].indexOf(saved[k]) !== -1 ? saved[k] : DEFAULTS[k];
    });
    out.companyName = cleanCompanyName(saved.companyName) || DEFAULTS.companyName;
    return out;
  }
  function cleanCompanyName(raw) {
    if (typeof raw !== "string") return "";
    var name = /[<>]/.test(raw) ? "" : raw.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
    return name.length <= 80 ? name : "";
  }
  function save(next) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
      return true;
    } catch (e) {
      return false; /* storage unavailable */
    }
  }
  function isCustom(l) {
    l = l || layout();
    return Object.keys(DEFAULTS).some(function (k) { return l[k] !== DEFAULTS[k]; });
  }
  /* Replace only the copyright holder name (authored as WebHosting.coop,
     or a previously saved company name) in footer copyright lines. */
  function applyCompanyName(name) {
    if (!document.body) return;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var node;
    while ((node = walker.nextNode())) {
      var m = node.nodeValue.match(/^(\s*Copyright\s+©\s+\d{4}\s+).+?(\s*)$/);
      if (m) node.nodeValue = m[1] + name + m[2];
    }
  }

  /* One stylesheet for every non-default layout, keyed off the <html>
     data attributes. Default values match no rule, so the authored
     template is untouched until a layout is chosen. Colours come from
     the theme variables so a custom Styles scheme recolours the pill
     navigation and column headings too. */
  var CSS = [
    /* ---- Header: Centered logo (nav row centred beneath it) ---- */
    'html[data-header-layout="centered"] .site-header-inner{flex-direction:column;justify-content:center;text-align:center;position:relative}',
    'html[data-header-layout="centered"] .site-logo{margin-left:auto;margin-right:auto}',
    'html[data-header-layout="centered"] nav[aria-label="Main"]{width:100%;justify-content:center}',
    /* ---- Header: Stacked (logo row above a full-width nav row) ---- */
    'html[data-header-layout="stacked"] .site-header-inner{flex-direction:column;align-items:stretch;position:relative}',
    'html[data-header-layout="stacked"] .site-logo{align-self:flex-start}',
    'html[data-header-layout="stacked"] nav[aria-label="Main"]{width:100%;justify-content:flex-start;border-top:1px solid #dbe9f3;padding-top:.85rem}',
    /* Hamburger stays top-right in the stacked/centered headers (it is
       display:none at lg via its own classes, so this only affects mobile) */
    'html[data-header-layout="centered"] #mobile-nav-btn,html[data-header-layout="stacked"] #mobile-nav-btn{position:absolute;top:1rem;right:1rem}',
    /* ---- Navigation: Centered ---- */
    'html[data-nav-layout="centered"] nav[aria-label="Main"]{flex:1 1 auto;justify-content:center}',
    'html[data-nav-layout="centered"] #mobile-nav-menu nav a{text-align:center}',
    /* ---- Navigation: Pill bar ---- */
    'html[data-nav-layout="pills"] nav[aria-label="Main"]{gap:.5rem}',
    'html[data-nav-layout="pills"] nav[aria-label="Main"] a.nav-link{padding:.45rem .95rem;border:0;border-radius:9999px;background:color-mix(in srgb,var(--color-brand,#2e7cc0) 10%,transparent)}',
    'html[data-nav-layout="pills"] nav[aria-label="Main"] a.nav-link:hover{background:var(--color-brand,#2e7cc0);color:#fff}',
    'html[data-nav-layout="pills"] nav[aria-label="Main"] a.nav-link[aria-current="page"]{background:var(--color-brand,#2e7cc0);color:#fff;font-weight:600}',
    'html[data-nav-layout="pills"] #mobile-nav-menu nav a{margin:.3rem 0;border:1px solid #dbe9f3;border-radius:9999px;text-align:center;padding:.65rem 1rem}',
    /* ---- Footer: Centered ---- */
    'html[data-footer-layout="centered"] .site-footer-top{flex-direction:column;justify-content:center;text-align:center}',
    'html[data-footer-layout="centered"] .site-footer-logo{margin-left:auto;margin-right:auto}',
    'html[data-footer-layout="centered"] nav[aria-label="Footer"]{justify-content:center}',
    'html[data-footer-layout="centered"] .site-footer-bottom{flex-direction:column;justify-content:center;text-align:center}',
    'html[data-footer-layout="centered"] nav[aria-label="Legal"]{justify-content:center}',
    /* ---- Footer: Columns (logo / Explore links / Legal links) ---- */
    'html[data-footer-layout="columns"] .site-footer-inner{display:grid;grid-template-columns:1.2fr 1fr 1fr;column-gap:2.5rem;row-gap:0;align-items:start}',
    'html[data-footer-layout="columns"] .site-footer-top,html[data-footer-layout="columns"] .site-footer-bottom{display:contents}',
    'html[data-footer-layout="columns"] .site-footer-logo{grid-column:1;grid-row:1;margin:0}',
    'html[data-footer-layout="columns"] nav[aria-label="Footer"]{grid-column:2;grid-row:1;flex-direction:column;align-items:flex-start;gap:.55rem;font-size:1.05rem}',
    'html[data-footer-layout="columns"] nav[aria-label="Legal"]{grid-column:3;grid-row:1;flex-direction:column;align-items:flex-start;gap:.55rem}',
    'html[data-footer-layout="columns"] nav[aria-label="Footer"]::before{content:"Explore";font-size:.8rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--color-accent,#f59e0b)}',
    'html[data-footer-layout="columns"] nav[aria-label="Legal"]::before{content:"Legal";font-size:.8rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--color-accent,#f59e0b)}',
    'html[data-footer-layout="columns"] .site-footer-rule{grid-column:1/-1;grid-row:2}',
    'html[data-footer-layout="columns"] .site-footer-copyright{grid-column:1/-1;grid-row:3;text-align:left}',
    '@media (max-width:767px){' +
      'html[data-footer-layout="columns"] .site-footer-inner{grid-template-columns:1fr;row-gap:1.5rem}' +
      'html[data-footer-layout="columns"] .site-footer-logo{grid-column:1;grid-row:1;margin-left:auto;margin-right:auto}' +
      'html[data-footer-layout="columns"] nav[aria-label="Footer"]{grid-column:1;grid-row:2;align-items:center;text-align:center}' +
      'html[data-footer-layout="columns"] nav[aria-label="Legal"]{grid-column:1;grid-row:3;align-items:center;text-align:center}' +
      'html[data-footer-layout="columns"] .site-footer-rule{grid-row:4;margin-top:0}' +
      'html[data-footer-layout="columns"] .site-footer-copyright{grid-row:5;text-align:center}' +
    '}',
    /* ---- Footer: Minimal (no logo, compact link + legal rows) ---- */
    'html[data-footer-layout="minimal"] .site-footer .site-footer-inner{padding-top:1.5rem;padding-bottom:1.5rem}',
    'html[data-footer-layout="minimal"] .site-footer-logo{display:none}',
    'html[data-footer-layout="minimal"] .site-footer-top{justify-content:flex-start}',
    'html[data-footer-layout="minimal"] nav[aria-label="Footer"]{justify-content:flex-start;gap:1.25rem;font-size:.95rem}',
    'html[data-footer-layout="minimal"] .site-footer-rule{display:none}',
    'html[data-footer-layout="minimal"] .site-footer-bottom{margin-top:.85rem;font-size:.9rem}',
    '@media (max-width:767px){' +
      'html[data-footer-layout="minimal"] .site-footer-top,html[data-footer-layout="minimal"] nav[aria-label="Footer"]{justify-content:center}' +
    '}'
  ].join("\n");

  function ensureStyle() {
    if (document.getElementById("townhall-layout-overrides")) return;
    var style = document.createElement("style");
    style.id = "townhall-layout-overrides";
    style.textContent = CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  function apply() {
    var page = (window.location.pathname.split("/").pop() || "").toLowerCase();
    var standalone = ["login.html","register.html","forgot-password.html","what-is-townhall.html","privacy-public.html","terms-of-service-public.html","cookie-policy-public.html"];
    var saved = layout();
    var l = standalone.indexOf(page) !== -1
      ? { header: DEFAULTS.header, nav: DEFAULTS.nav, footer: DEFAULTS.footer, companyName: saved.companyName }
      : saved;
    var root = document.documentElement;
    root.setAttribute("data-header-layout", l.header);
    root.setAttribute("data-nav-layout", l.nav);
    root.setAttribute("data-footer-layout", l.footer);
    ensureStyle();
    applyCompanyName(l.companyName);
    return l;
  }

  window.TownHallLayout = {
    KEY: KEY,
    DEFAULTS: DEFAULTS,
    OPTIONS: OPTIONS,
    get: layout,
    isCustom: isCustom,
    apply: apply,
    cleanCompanyName: cleanCompanyName,
    update: function (patch) {
      var next = layout();
      Object.keys(patch).forEach(function (k) {
        if (OPTIONS[k] && OPTIONS[k].indexOf(patch[k]) !== -1) next[k] = patch[k];
        if (k === "companyName") {
          var name = cleanCompanyName(patch[k]);
          if (!name) return;
          next.companyName = name;
        }
      });
      if (!save(next)) return null;
      apply();
      return next;
    },
    reset: function () {
      try { window.localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
      return apply();
    }
  };

  apply();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", apply);
  }
})();
