/* TownHall static theme store (Admin -> Styles).
 *
 * The static site has no backend, so the logo and colour scheme chosen in
 * admin/styles.html are kept in this browser's localStorage and applied
 * here on every page (public header/footer and the admin sidebar):
 *   - logo: a data URL that replaces the header and admin logo images
 *     (and the favicon) in place; the original src is remembered on
 *     each element so Reset can restore it without a reload
 *   - footerLogo: an optional separate data URL applied only to the
 *     footer logo images (logo-footer.* / .site-footer-logo). While it
 *     is set the primary logo no longer overrides the footer; when it
 *     is cleared the footer falls back to the primary logo if one is
 *     saved, otherwise to its own default image — so a theme saved
 *     before footerLogo existed behaves exactly as before
 *   - colours: primary/accent hex values written as CSS variables on
 *     <html>, which recolour every Tailwind brand/accent utility (they
 *     compile to var(--color-brand) etc.), plus a small override sheet
 *     for the handful of arbitrary-value hex classes that bake the old
 *     palette in literally (bg-[#155282] and friends)
 *
 * Loaded in <head> right after the stylesheet on every page so colours
 * apply before first paint; the logo swap runs on DOMContentLoaded.
 * In admin pages it is loaded as ../js/theme-store.js.
 *
 * IMPORTANT: this is browser-local only. Other visitors and other
 * browsers keep the default logo and colours until a real backend
 * stores the theme server-side.
 */
(function () {
  "use strict";
  var THEME_KEY = "townhall.theme.v1";
  var DEFAULTS = { logo: null, footerLogo: null, preset: "townhall-blue", primary: "#2e7cc0", accent: "#f59e0b", font: "poppins" };
  /* Site-wide font choices (Admin -> Styles). Poppins is the template
     default already loaded by every page; choosing another loads that
     family from Google Fonts and points --font-sans at it. */
  var FONTS = [
    { id: "poppins", name: "Poppins (default)", family: "Poppins", weights: "400;500;600;700;800", generic: "sans-serif" },
    { id: "inter", name: "Inter", family: "Inter", weights: "400;500;600;700;800", generic: "sans-serif" },
    { id: "roboto", name: "Roboto", family: "Roboto", weights: "400;500;700;900", generic: "sans-serif" },
    { id: "open-sans", name: "Open Sans", family: "Open Sans", weights: "400;600;700;800", generic: "sans-serif" },
    { id: "lato", name: "Lato", family: "Lato", weights: "400;700;900", generic: "sans-serif" },
    { id: "montserrat", name: "Montserrat", family: "Montserrat", weights: "400;500;600;700;800", generic: "sans-serif" },
    { id: "raleway", name: "Raleway", family: "Raleway", weights: "400;500;600;700;800", generic: "sans-serif" },
    { id: "nunito", name: "Nunito", family: "Nunito", weights: "400;600;700;800", generic: "sans-serif" },
    { id: "work-sans", name: "Work Sans", family: "Work Sans", weights: "400;500;600;700;800", generic: "sans-serif" },
    { id: "dm-sans", name: "DM Sans", family: "DM Sans", weights: "400;500;700", generic: "sans-serif" },
    { id: "source-sans", name: "Source Sans 3", family: "Source Sans 3", weights: "400;600;700;800", generic: "sans-serif" },
    { id: "playfair-display", name: "Playfair Display", family: "Playfair Display", weights: "400;500;600;700;800", generic: "serif" },
    { id: "merriweather", name: "Merriweather", family: "Merriweather", weights: "400;700;900", generic: "serif" },
    { id: "lora", name: "Lora", family: "Lora", weights: "400;500;600;700", generic: "serif" }
  ];
  function fontById(id) {
    return FONTS.filter(function (f) { return f.id === id; })[0] || FONTS[0];
  }
  function fontStack(f) {
    return '"' + f.family + '", ' + (f.generic === "serif"
      ? 'Georgia, "Times New Roman", serif'
      : '"Segoe UI", system-ui, -apple-system, Arial, sans-serif');
  }
  function fontCssUrl(f) {
    return "https://fonts.googleapis.com/css2?family="
      + f.family.replace(/ /g, "+") + ":wght@" + f.weights + "&display=swap";
  }
  var PRESETS = [
    { id: "townhall-blue", name: "TownHall Blue", primary: "#2e7cc0", accent: "#f59e0b" },
    { id: "cooperative-teal", name: "Cooperative Teal", primary: "#0f766e", accent: "#f59e0b" },
    { id: "forest", name: "Forest", primary: "#1e7a4f", accent: "#e8b33d" },
    { id: "plum", name: "Plum", primary: "#7c3aed", accent: "#f472b6" },
    { id: "crimson", name: "Crimson", primary: "#b91c1c", accent: "#f59e0b" },
    { id: "slate", name: "Slate", primary: "#475569", accent: "#38bdf8" }
  ];
  var LOGO_SRC = /(^|\/)(logo|logo-footer|logo-header)\.(svg|png|jpg|jpeg|webp)$/i;
  var FOOTER_LOGO_SRC = /(^|\/)logo-footer\.(svg|png|jpg|jpeg|webp)$/i;

  function isHex(v) { return typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v); }
  function theme() {
    var saved = {};
    try { saved = JSON.parse(window.localStorage.getItem(THEME_KEY) || "{}") || {}; } catch (e) { saved = {}; }
    return {
      logo: typeof saved.logo === "string" && saved.logo.indexOf("data:image/") === 0 ? saved.logo : null,
      footerLogo: typeof saved.footerLogo === "string" && saved.footerLogo.indexOf("data:image/") === 0 ? saved.footerLogo : null,
      preset: typeof saved.preset === "string" ? saved.preset : DEFAULTS.preset,
      primary: isHex(saved.primary) ? saved.primary.toLowerCase() : DEFAULTS.primary,
      accent: isHex(saved.accent) ? saved.accent.toLowerCase() : DEFAULTS.accent,
      font: fontById(saved.font).id
    };
  }
  function save(next) {
    try {
      window.localStorage.setItem(THEME_KEY, JSON.stringify(next));
      return true;
    } catch (e) {
      return false; /* quota exceeded (oversized logo) or storage unavailable */
    }
  }

  /* Mix a hex colour toward black (amount < 0) or white (amount > 0). */
  function shade(hex, amount) {
    var n = parseInt(hex.slice(1), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    var target = amount < 0 ? 0 : 255;
    var p = Math.abs(amount);
    function mix(c) { return Math.round(c + (target - c) * p); }
    return "#" + [mix(r), mix(g), mix(b)].map(function (c) {
      return ("0" + c.toString(16)).slice(-2);
    }).join("");
  }

  function applyColors(t) {
    var root = document.documentElement;
    var isDefault = t.primary === DEFAULTS.primary && t.accent === DEFAULTS.accent;
    var vars = {
      "--color-brand": t.primary,
      "--color-brand-dark": shade(t.primary, -0.34),
      "--color-brand-darker": shade(t.primary, -0.52),
      "--color-brand-light": shade(t.primary, 0.38),
      "--color-button-hover": shade(t.primary, -0.16),
      "--color-accent": t.accent
    };
    Object.keys(vars).forEach(function (name) {
      if (isDefault) root.style.removeProperty(name);
      else root.style.setProperty(name, vars[name]);
    });
    /* Arbitrary-value classes bake the default palette in as literals, so
       variables alone cannot reach them; remap them onto the variables.
       Only needed while a non-default scheme is active. */
    var style = document.getElementById("townhall-theme-overrides");
    if (isDefault) {
      if (style) style.remove();
      return;
    }
    if (!style) {
      style = document.createElement("style");
      style.id = "townhall-theme-overrides";
      (document.head || root).appendChild(style);
    }
    style.textContent = [
      ".bg-\\[\\#2e7cc0\\]{background-color:var(--color-brand)}",
      ".bg-\\[\\#155282\\]{background-color:var(--color-brand-dark)}",
      ".hover\\:bg-\\[\\#155282\\]:hover{background-color:var(--color-brand-dark)}",
      ".text-\\[\\#155282\\]{color:var(--color-brand-dark)}",
      ".text-\\[\\#6798c5\\]{color:var(--color-brand-light)}",
      ".border-\\[\\#155282\\]{border-color:var(--color-brand-dark)}",
      ".accent-\\[\\#2e7cc0\\]{accent-color:var(--color-brand)}",
      ".accent-\\[\\#155282\\]{accent-color:var(--color-brand-dark)}",
      ".to-\\[\\#155282\\]{--tw-gradient-to:var(--color-brand-dark)}",
      /* Opacity variants compile to color-mix with the literal hex. */
      ".bg-brand\\/10{background-color:color-mix(in srgb,var(--color-brand) 10%,transparent)}",
      ".hover\\:bg-brand\\/10:hover{background-color:color-mix(in srgb,var(--color-brand) 10%,transparent)}",
      ".bg-accent\\/15{background-color:color-mix(in srgb,var(--color-accent) 15%,transparent)}",
      ".ring-brand-dark\\/30{--tw-ring-color:color-mix(in srgb,var(--color-brand-dark) 30%,transparent)}",
      ".focus\\:ring-brand\\/30:focus{--tw-ring-color:color-mix(in srgb,var(--color-brand) 30%,transparent)}",
      ".focus\\:ring-brand\\/40:focus{--tw-ring-color:color-mix(in srgb,var(--color-brand) 40%,transparent)}"
    ].join("\n");
  }

  function applyFont(t) {
    var root = document.documentElement;
    var f = fontById(t.font);
    var link = document.getElementById("townhall-font-css");
    if (f.id === DEFAULTS.font) {
      root.style.removeProperty("--font-sans");
      if (link) link.remove();
      return;
    }
    root.style.setProperty("--font-sans", fontStack(f));
    if (!link) {
      link = document.createElement("link");
      link.id = "townhall-font-css";
      link.rel = "stylesheet";
      (document.head || root).appendChild(link);
    }
    var href = fontCssUrl(f);
    if (link.getAttribute("href") !== href) link.setAttribute("href", href);
  }

  function applyLogo(t) {
    document.querySelectorAll("img").forEach(function (img) {
      var src = img.getAttribute("src") || "";
      /* Footer logos are identified by class/marker as well as by their
         default file name, so they stay footer logos after a swap. */
      var isFooter = img.classList.contains("site-footer-logo")
        || img.hasAttribute("data-theme-footer-logo")
        || FOOTER_LOGO_SRC.test(img.dataset.themeOriginalSrc || src);
      if (!img.dataset.themeOriginalSrc && src.indexOf("data:") !== 0
          && (LOGO_SRC.test(src) || isFooter)) {
        img.dataset.themeOriginalSrc = src;
      }
      if (!img.dataset.themeOriginalSrc && !isFooter) return;
      var original = img.dataset.themeOriginalSrc || src;
      /* Footer: separate footer logo wins; cleared, it falls back to the
         primary logo, then to the footer's own default image. */
      var next = isFooter
        ? (t.footerLogo || t.logo || original)
        : (t.logo || original);
      if (next && img.getAttribute("src") !== next) img.setAttribute("src", next);
    });
    var icon = document.querySelector('link[rel="icon"]');
    if (icon) {
      if (!icon.dataset.themeOriginalHref) icon.dataset.themeOriginalHref = icon.getAttribute("href") || "";
      var nextIcon = t.logo || icon.dataset.themeOriginalHref;
      if (nextIcon && icon.getAttribute("href") !== nextIcon) icon.setAttribute("href", nextIcon);
    }
  }

  function apply() {
    var t = theme();
    applyColors(t);
    applyFont(t);
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () { applyLogo(theme()); });
    } else {
      applyLogo(t);
    }
    return t;
  }

  window.TownHallTheme = {
    KEY: THEME_KEY,
    DEFAULTS: DEFAULTS,
    PRESETS: PRESETS,
    FONTS: FONTS,
    fontById: fontById,
    fontStack: fontStack,
    fontCssUrl: fontCssUrl,
    MAX_LOGO_BYTES: 1024 * 1024,
    MAX_FOOTER_LOGO_BYTES: 1024 * 1024,
    get: theme,
    isHex: isHex,
    shade: shade,
    apply: apply,
    update: function (patch) {
      var next = theme();
      Object.keys(patch).forEach(function (k) { next[k] = patch[k]; });
      if (!save(next)) return null;
      apply();
      return next;
    },
    reset: function () {
      try { window.localStorage.removeItem(THEME_KEY); } catch (e) { /* ignore */ }
      return apply();
    }
  };

  apply();
})();
