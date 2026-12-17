/**
 * TownHall — shared account-settings store (static site, browser-local).
 *
 * This static site has no server, so every account setting lives only
 * in this browser's localStorage under "townhall.accountSettings.v1":
 *   profile       Account Settings fields (incl. tags + photo data URL)
 *   notifications Notifications page switches, keyed by aria-label
 *   privacy       Privacy switches (aria-label) + visibility radios
 *   security      Login notifications, 2FA preference, removed
 *                 session/device rows, recovery options, and salted
 *                 hashes of generated recovery codes (never the codes)
 *   deactivation  Deactivation switches + recorded delete requests
 * Clearing site data deletes all of it; nothing is sent anywhere.
 * Real, server-backed settings live in the Next.js app.
 *
 * Social URLs also keep syncing to the older "townhall.socialUrls.v1"
 * key that member-profile.js reads.
 */
(function () {
  "use strict";

  var KEY = "townhall.accountSettings.v1";
  var SOCIAL_KEY = "townhall.socialUrls.v1";

  function load() {
    try {
      var parsed = JSON.parse(window.localStorage.getItem(KEY) || "null");
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed;
      }
    } catch (e) { /* fall through */ }
    return {};
  }

  function saveAll(settings) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(settings));
      return true;
    } catch (e) {
      return false;
    }
  }

  /* Merge a patch into one section and persist. Returns the section. */
  function update(section, patch) {
    var settings = load();
    var current =
      settings[section] && typeof settings[section] === "object"
        ? settings[section]
        : {};
    Object.keys(patch || {}).forEach(function (k) {
      current[k] = patch[k];
    });
    settings[section] = current;
    saveAll(settings);
    return current;
  }

  function section(name) {
    var settings = load();
    var value = settings[name];
    return value && typeof value === "object" ? value : {};
  }

  /* Keep the legacy social-URL key in sync for member-profile.js. */
  function syncSocialUrls(profile) {
    var social = {};
    ["facebook-url", "x-url", "linkedin-url", "reddit-url"].forEach(
      function (id) {
        social[id] = (profile && profile[id]) || "";
      }
    );
    try {
      window.localStorage.setItem(SOCIAL_KEY, JSON.stringify(social));
    } catch (e) { /* ignore */ }
  }

  /* Apply the saved photo + first name to the shared header, if present. */
  function applyHeader() {
    var profile = section("profile");
    var btn = document.getElementById("brian-menu-btn");
    if (!btn) return;
    if (profile.photo) {
      var avatar = btn.querySelector("span");
      if (avatar && !avatar.querySelector("img")) {
        avatar.textContent = "";
        var img = document.createElement("img");
        img.src = profile.photo;
        img.alt = "";
        img.className = "h-9 w-9 rounded-full object-cover";
        avatar.appendChild(img);
      } else if (avatar) {
        avatar.querySelector("img").src = profile.photo;
      }
    }
    if (profile["first-name"]) {
      Array.prototype.forEach.call(btn.childNodes, function (node) {
        if (node.nodeType === 3 && node.textContent.trim()) {
          node.textContent = "\n          " + profile["first-name"] + "\n          ";
        }
      });
    }
  }

  window.TownhallSettings = {
    KEY: KEY,
    load: load,
    section: section,
    update: update,
    syncSocialUrls: syncSocialUrls,
    applyHeader: applyHeader
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyHeader);
  } else {
    applyHeader();
  }
})();
