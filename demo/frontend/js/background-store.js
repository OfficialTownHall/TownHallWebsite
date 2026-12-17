/* TownHall static theme backgrounds (Admin -> Template -> Theme).
 *
 * The static site has no backend, so the top bar, hero slider, footer and
 * sub page header backgrounds chosen in admin/theme.html are kept in this
 * browser's localStorage and applied here on every public page:
 *   - each area is one of: default (the template image as drawn),
 *     image (an uploaded picture, stored as a data URL), solid (one
 *     colour, no image), gradient (two colours + direction, no
 *     image) or none (no background at all)
 *   - one override stylesheet (injected below) restyles the shared
 *     hooks: .site-topbar, .hex-bg[data-slider] (hero slider) and
 *     .site-footer. The default adds no rule, so the authored
 *     template renders exactly as drawn until a background is chosen.
 *
 * Loaded in <head> right after js/layout-store.js on every public
 * page so backgrounds apply before first paint. In admin pages it is
 * loaded as ../js/background-store.js (for the Theme picker only; the
 * admin chrome itself has none of the site hooks).
 *
 * IMPORTANT: this is browser-local only. Other visitors and other
 * browsers keep the default backgrounds until a real backend stores
 * them server-side (the Next.js app does).
 */
(function () {
  "use strict";
  var KEY = "townhall.backgrounds.v1";
  var AREAS = ["topbar", "hero", "footer", "subpage"];
  var MODES = ["default", "image", "solid", "gradient", "none"];
  var DIRECTIONS = ["to right", "to left", "to bottom", "to top", "135deg", "45deg"];
  var SELECTORS = {
    topbar: ".site-topbar,.topbar-bg",
    hero: ".hex-bg[data-slider]",
    footer: ".site-footer,footer.footer-bg",
    subpage: ".hex-bg:not([data-slider])"
  };
  function defaults() {
    var out = {};
    AREAS.forEach(function (area) {
      out[area] = {
        mode: "default",
        image: null,
        color: "#0d1b2e",
        gradientFrom: "#155282",
        gradientTo: "#0d1b2e",
        gradientDirection: "to right"
      };
    });
    return out;
  }
  function isHex(v) { return typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v); }
  function sanitizeArea(raw, fallback) {
    var r = raw && typeof raw === "object" ? raw : {};
    return {
      mode: MODES.indexOf(r.mode) !== -1 ? r.mode : fallback.mode,
      image: typeof r.image === "string" && r.image.indexOf("data:image/") === 0 ? r.image : null,
      color: isHex(r.color) ? r.color.toLowerCase() : fallback.color,
      gradientFrom: isHex(r.gradientFrom) ? r.gradientFrom.toLowerCase() : fallback.gradientFrom,
      gradientTo: isHex(r.gradientTo) ? r.gradientTo.toLowerCase() : fallback.gradientTo,
      gradientDirection: DIRECTIONS.indexOf(r.gradientDirection) !== -1
        ? r.gradientDirection : fallback.gradientDirection
    };
  }
  function backgrounds() {
    var saved = {};
    try { saved = JSON.parse(window.localStorage.getItem(KEY) || "{}") || {}; } catch (e) { saved = {}; }
    var base = defaults();
    var out = {};
    AREAS.forEach(function (area) { out[area] = sanitizeArea(saved[area], base[area]); });
    return out;
  }
  function save(next) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
      return true;
    } catch (e) {
      return false; /* quota exceeded (oversized image) or storage unavailable */
    }
  }
  function isCustom(b) {
    b = b || backgrounds();
    return AREAS.some(function (area) { return b[area].mode !== "default"; });
  }

  /* CSS declarations for one area (empty for the template default). */
  function declarations(cfg) {
    if (!cfg || cfg.mode === "default") return "";
    if (cfg.mode === "image") {
      if (!cfg.image) return "";
      return "background-image:url(\"" + cfg.image + "\") !important;" +
        "background-size:cover !important;background-position:center !important;" +
        "background-repeat:no-repeat !important;background-color:#0d1b2e !important";
    }
    if (cfg.mode === "solid") {
      return "background-image:none !important;background-color:" + cfg.color + " !important";
    }
    if (cfg.mode === "gradient") {
      return "background-image:linear-gradient(" + cfg.gradientDirection + "," +
        cfg.gradientFrom + "," + cfg.gradientTo + ") !important;" +
        "background-color:" + cfg.gradientFrom + " !important";
    }
    /* none: no background at all */
    return "background-image:none !important;background-color:transparent !important";
  }
  function css(b) {
    b = b || backgrounds();
    return AREAS.map(function (area) {
      var decl = declarations(b[area]);
      return decl ? SELECTORS[area] + "{" + decl + "}" : "";
    }).filter(Boolean).join("\n");
  }

  function apply() {
    var text = css();
    var style = document.getElementById("townhall-background-overrides");
    if (!text) {
      if (style) style.remove();
      return backgrounds();
    }
    if (!style) {
      style = document.createElement("style");
      style.id = "townhall-background-overrides";
      (document.head || document.documentElement).appendChild(style);
    }
    style.textContent = text;
    return backgrounds();
  }

  window.TownHallBackgrounds = {
    KEY: KEY,
    AREAS: AREAS,
    MODES: MODES,
    DIRECTIONS: DIRECTIONS,
    defaults: defaults,
    get: backgrounds,
    isCustom: isCustom,
    isHex: isHex,
    css: css,
    apply: apply,
    update: function (area, patch) {
      if (AREAS.indexOf(area) === -1) return null;
      var next = backgrounds();
      next[area] = sanitizeArea(Object.assign({}, next[area], patch), defaults()[area]);
      if (!save(next)) return null;
      apply();
      return next;
    },
    resetArea: function (area) {
      if (AREAS.indexOf(area) === -1) return null;
      var next = backgrounds();
      next[area] = defaults()[area];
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
})();
