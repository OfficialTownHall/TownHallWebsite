/* TownHall static primary-navigation store (Admin -> Styles -> Navigation).
 * Browser-local only (localStorage), like the theme store. When no custom
 * navigation has been saved, pages keep their authored links untouched.
 */
(function () {
  "use strict";
  var KEY = "townhall.primaryNav.v1";
  var FOOTER_KEY = "townhall.footerNav.v1";
  var FOOTER_DEFAULTS = [
    { label: "Home", url: "index.html" },
    { label: "TownHall", url: "townhall.html" },
    { label: "Blog", url: "blog.html" },
    { label: "Meetings", url: "board-meetings.html" },
    { label: "About Us", url: "about-us.html" },
    { label: "Projects", url: "inverted-project-management-system.html" }
  ];
  var DEFAULTS = [
    { label: "Home", url: "index.html" },
    { label: "TownHall", url: "townhall.html" },
    { label: "Blog", url: "blog.html" },
    { label: "Meetings", url: "board-meetings.html" },
    { label: "Forums", url: "forum.html" },
    { label: "Projects", url: "inverted-project-management-system.html" }
  ];

  function validUrl(url) {
    if (typeof url !== "string") return false;
    var u = url.trim();
    if (!u || u.length > 500 || /\s/.test(u)) return false;
    if (/^(javascript|data|vbscript):/i.test(u)) return false;
    return /^(https?:\/\/|\/|\.\/|\.\.\/|#|[A-Za-z0-9][A-Za-z0-9._~/-]*(\?[A-Za-z0-9._~=&%+-]*)?(#[A-Za-z0-9._~-]*)?)$/.test(u);
  }
  function clean(list) {
    if (!Array.isArray(list)) return null;
    var out = [];
    for (var i = 0; i < list.length && out.length < 20; i++) {
      var item = list[i] || {};
      var label = typeof item.label === "string" ? item.label.trim().slice(0, 60) : "";
      var url = typeof item.url === "string" ? item.url.trim() : "";
      if (!label || !validUrl(url)) return null;
      out.push({ label: label, url: url });
    }
    return out.length ? out : null;
  }
  function savedFrom(key) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return null;
      return clean(JSON.parse(raw));
    } catch (e) { return null; }
  }
  function saved() { return savedFrom(KEY); }
  function copy(list) { return list.map(function (d) { return { label: d.label, url: d.url }; }); }
  function links() { return saved() || copy(DEFAULTS); }
  function footerLinks() { return savedFrom(FOOTER_KEY) || copy(FOOTER_DEFAULTS); }
  function saveTo(key, list) {
    var cleanList = clean(list);
    if (!cleanList) return false;
    try { window.localStorage.setItem(key, JSON.stringify(cleanList)); return true; }
    catch (e) { return false; }
  }
  function save(list) { return saveTo(KEY, list); }
  function saveFooter(list) { return saveTo(FOOTER_KEY, list); }
  function reset() {
    try { window.localStorage.removeItem(KEY); } catch (e) {}
  }
  function resetFooter() {
    try { window.localStorage.removeItem(FOOTER_KEY); } catch (e) {}
  }
  function isActive(url) {
    var page = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    var target = url.split(/[?#]/)[0].split("/").pop().toLowerCase();
    return !!target && target === page;
  }
  function makeLink(item, mobile) {
    var a = document.createElement("a");
    a.href = item.url;
    a.textContent = item.label;
    a.setAttribute("data-primary-nav", "1");
    if (mobile) {
      a.className = "border-b border-[#dbe9f3] px-2 py-3 text-brand-dark hover:bg-[#dbe9f3]";
    } else {
      a.setAttribute("data-nav", item.label);
      a.className = "nav-link hidden pb-1 text-black hover:text-brand lg:inline-block" +
        (isActive(item.url) ? " border-b-4 border-brand font-medium" : "");
      if (isActive(item.url)) a.setAttribute("aria-current", "page");
    }
    return a;
  }
  function applyTo(nav, list, mobile) {
    if (!nav) return;
    var anchors = Array.prototype.slice.call(nav.querySelectorAll(":scope > a"));
    var marked = anchors.filter(function (a) { return a.hasAttribute("data-primary-nav"); });
    var segment = marked.length ? marked : anchors.slice(0, mobile ? 6 : anchors.length);
    var anchorNode = segment.length ? segment[segment.length - 1].nextSibling : nav.firstChild;
    segment.forEach(function (a) { a.remove(); });
    list.forEach(function (item) {
      nav.insertBefore(makeLink(item, mobile), anchorNode);
    });
  }
  function applyFooter() {
    var list = savedFrom(FOOTER_KEY);
    if (!list) return;
    var nav = document.querySelector('nav[aria-label="Footer"]');
    if (!nav) return;
    nav.innerHTML = "";
    list.forEach(function (item) {
      var a = document.createElement("a");
      a.href = item.url; a.textContent = item.label;
      a.className = "hover:underline";
      a.setAttribute("data-footer-nav", "1");
      nav.appendChild(a);
    });
  }
  function apply() {
    var list = saved();
    if (list) {
      var mainNav = document.querySelector('nav[aria-label="Main"]');
      applyTo(mainNav, list, false);
      // Standalone non-sessioned pages (login/register/forgot/what-is)
      // have a Mobile menu but no Main nav: keep their login chrome.
      if (mainNav) applyTo(document.querySelector('nav[aria-label="Mobile"]'), list, true);
    }
    applyFooter();
  }

  window.TownHallNav = {
    DEFAULTS: DEFAULTS, FOOTER_DEFAULTS: FOOTER_DEFAULTS,
    links: links, footerLinks: footerLinks,
    save: save, saveFooter: saveFooter, reset: reset, resetFooter: resetFooter,
    validUrl: validUrl, apply: apply,
    isCustom: function () { return !!saved(); },
    isFooterCustom: function () { return !!savedFrom(FOOTER_KEY); }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", apply);
  } else { apply(); }
})();
