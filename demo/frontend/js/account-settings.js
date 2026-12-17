/**
 * TownHall — Account Settings page behaviour (static site).
 *
 * Every control on this page is functional in this browser:
 *  - Save persists all fields (first/last name, username, About,
 *    website/GitHub/social URLs, expert tags, e-mail, phone, country,
 *    language) to localStorage via js/settings-store.js
 *    ("townhall.accountSettings.v1" profile section; social URLs also
 *    sync to "townhall.socialUrls.v1" for the member profile).
 *    Reloading restores the saved values. Nothing is sent to a
 *    server — this static site has none; clearing site data deletes
 *    the saved settings.
 *  - When a member is signed in (js/member-accounts.js session), an
 *    e-mail / name / username change is also applied to that
 *    browser-local account and session, so signing in with the new
 *    e-mail works. E-mail and username are checked against the other
 *    stored accounts and reserved addresses. Without a session the
 *    values are still saved as profile settings, and an e-mail or
 *    username belonging to a stored account is rejected.
 *  - Cancel reverts every field (and the tag pills) to the last
 *    saved values, or to the page defaults if nothing was saved.
 *  - Subject expert tags: vanilla-JS tag input (no tag library is
 *    vendored). Type a tag and press Enter (or a comma) to add a
 *    removable pill; click a pill's × to remove it. Duplicates
 *    (case-insensitive) are ignored. Tags save with the form.
 *  - Validation on blur and on Save (required fields, e-mail/URL/
 *    phone formats, username format). Save is blocked while invalid.
 *  - Change Profile Picture modal: choosing a file previews it;
 *    Save Photo downscales it (max 256px) to a data URL, persists it
 *    in the profile settings, and applies it to the profile-picture
 *    slot and the header avatar. It is never uploaded anywhere.
 */
document.addEventListener("DOMContentLoaded", () => {
  var store = window.TownhallSettings;
  var accounts = window.TownhallMemberAccounts;

  var FIELD_IDS = [
    "first-name", "last-name", "username", "about",
    "website-url", "github-url", "facebook-url", "x-url",
    "linkedin-url", "reddit-url",
    "email-address", "phone-number", "country", "language"
  ];

  function el(id) { return document.getElementById(id); }

  function showStatus(message) {
    var status = el("account-settings-status");
    if (!status) return;
    status.textContent = message;
    status.classList.remove("hidden");
  }

  /* ---------- Subject expert tags ---------- */
  var tagBox = el("expert-tags");
  var tagInput = el("expert-tag-input");

  function makePill(tag) {
    var pill = document.createElement("span");
    pill.className =
      "expert-tag inline-flex items-center gap-2 rounded-md bg-[#f0f0f0] px-5 py-2.5 text-lg text-gray-600";
    pill.textContent = tag;
    var remove = document.createElement("button");
    remove.type = "button";
    remove.className =
      "expert-tag-remove cursor-pointer text-xl font-bold leading-none text-gray-500 hover:text-red-700";
    remove.setAttribute("aria-label", "Remove tag " + tag);
    remove.innerHTML = "&times;";
    pill.appendChild(remove);
    return pill;
  }

  function currentTags() {
    if (!tagBox) return [];
    return Array.from(tagBox.querySelectorAll(".expert-tag")).map(function (pill) {
      return pill.childNodes[0] ? pill.childNodes[0].textContent.trim() : "";
    }).filter(Boolean);
  }

  function renderTags(tags) {
    if (!tagBox || !tagInput) return;
    tagBox.querySelectorAll(".expert-tag").forEach(function (pill) { pill.remove(); });
    (tags || []).forEach(function (tag) {
      tagBox.insertBefore(makePill(tag), tagInput);
    });
    tagInput.value = "";
  }

  if (tagBox && tagInput) {
    tagInput.value = ""; // the field must start empty

    function addTagFromInput() {
      var value = tagInput.value.replace(/,+$/, "").trim();
      if (!value) {
        tagInput.value = "";
        return;
      }
      var duplicate = currentTags().some(function (existing) {
        return existing.toLowerCase() === value.toLowerCase();
      });
      if (!duplicate) tagBox.insertBefore(makePill(value), tagInput);
      tagInput.value = "";
    }

    tagInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === ",") {
        e.preventDefault();
        addTagFromInput();
      }
    });

    tagBox.addEventListener("click", (e) => {
      var remove =
        e.target && e.target.closest
          ? e.target.closest(".expert-tag-remove")
          : null;
      if (!remove) return;
      var pill = remove.closest(".expert-tag");
      if (pill) pill.remove();
      tagInput.focus();
    });
  }

  /* ---------- Saved profile: restore / snapshot ---------- */
  // Page defaults are whatever the template ships; a signed-in member
  // with nothing saved yet starts from their account name/e-mail.
  var defaults = {};
  FIELD_IDS.forEach(function (id) {
    if (el(id)) defaults[id] = el(id).value;
  });
  var defaultTags = currentTags();

  var session = accounts ? accounts.readSession() : null;
  var savedProfile = store ? store.section("profile") : {};
  var hasSaved = Object.keys(savedProfile).length > 0;

  if (!hasSaved && session) {
    var parts = String(session.name || "").trim().split(/\s+/);
    if (parts[0]) defaults["first-name"] = parts[0];
    if (parts.length > 1) defaults["last-name"] = parts.slice(1).join(" ");
    if (session.email) defaults["email-address"] = session.email;
    if (session.username) defaults["username"] = session.username;
  }
  // Legacy social URLs saved before the settings store existed.
  if (!hasSaved) {
    try {
      var legacySocial = JSON.parse(localStorage.getItem("townhall.socialUrls.v1") || "{}");
      ["facebook-url", "x-url", "linkedin-url", "reddit-url"].forEach(function (id) {
        if (legacySocial[id]) defaults[id] = legacySocial[id];
      });
    } catch (e) { /* ignore */ }
  }

  function applyProfile(profile) {
    FIELD_IDS.forEach(function (id) {
      if (el(id) && profile[id] !== undefined && profile[id] !== null) {
        el(id).value = profile[id];
      }
    });
    renderTags(Array.isArray(profile.tags) ? profile.tags : defaultTags);
    if (profile.photo) applyPhoto(profile.photo);
  }

  function snapshot() {
    var profile = {};
    FIELD_IDS.forEach(function (id) {
      profile[id] = el(id) ? el(id).value.trim() : "";
    });
    profile.tags = currentTags();
    var existing = store ? store.section("profile") : {};
    if (existing.photo) profile.photo = existing.photo;
    return profile;
  }

  if (hasSaved) {
    applyProfile(Object.assign({}, defaults, savedProfile));
  } else {
    applyProfile(defaults);
  }
  var lastSaved = hasSaved
    ? Object.assign({}, defaults, savedProfile)
    : Object.assign({}, defaults, { tags: defaultTags });

  /* ---------- Validation ---------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var URL_RE = /^https?:\/\/\S+$/i;
  var PHONE_RE = /^[+()\-. \d]{7,}$/; // digits plus common separators
  var USERNAME_RE = /^[A-Za-z0-9_.-]{3,30}$/;

  var RULES = [
    { id: "first-name", required: true, requiredMessage: "First name is required." },
    { id: "last-name", required: true, requiredMessage: "Last name is required." },
    {
      id: "username", required: true,
      requiredMessage: "Username is required.",
      pattern: USERNAME_RE,
      invalidMessage: "Use 3–30 letters, numbers, dots, dashes, or underscores."
    },
    {
      id: "email-address", required: true,
      requiredMessage: "Email address is required.",
      pattern: EMAIL_RE,
      invalidMessage: "Enter a valid email address."
    },
    { id: "phone-number", pattern: PHONE_RE, invalidMessage: "Enter a valid phone number." },
    { id: "website-url", pattern: URL_RE, invalidMessage: "Enter a valid website URL, starting with http:// or https://." },
    { id: "github-url", pattern: URL_RE, invalidMessage: "Enter a valid GitHub URL, starting with http:// or https://." },
    { id: "facebook-url", pattern: URL_RE, invalidMessage: "Enter a valid Facebook URL, starting with http:// or https://." },
    { id: "x-url", pattern: URL_RE, invalidMessage: "Enter a valid X URL, starting with http:// or https://." },
    { id: "linkedin-url", pattern: URL_RE, invalidMessage: "Enter a valid LinkedIn URL, starting with http:// or https://." },
    { id: "reddit-url", pattern: URL_RE, invalidMessage: "Enter a valid Reddit URL, starting with http:// or https://." }
  ];

  function setError(input, message) {
    if (!input) return;
    var errorEl = el(input.id + "-error");
    if (message) {
      if (errorEl) {
        errorEl.textContent = message;
        errorEl.classList.remove("hidden");
      }
      input.classList.add("border-red-600");
      input.setAttribute("aria-invalid", "true");
    } else {
      if (errorEl) {
        errorEl.textContent = "";
        errorEl.classList.add("hidden");
      }
      input.classList.remove("border-red-600");
      input.removeAttribute("aria-invalid");
    }
  }

  function validateRule(rule) {
    var input = el(rule.id);
    if (!input) return true;
    var value = input.value.trim();
    if (rule.required && value === "") {
      setError(input, rule.requiredMessage);
      return false;
    }
    if (value !== "" && rule.pattern && !rule.pattern.test(value)) {
      setError(input, rule.invalidMessage);
      return false;
    }
    setError(input, "");
    return true;
  }

  RULES.forEach((rule) => {
    var input = el(rule.id);
    if (input) input.addEventListener("blur", () => validateRule(rule));
  });

  /* ---------- Save / Cancel ---------- */
  var saveBtn = el("account-save");
  if (saveBtn) {
    saveBtn.addEventListener("click", (e) => {
      e.preventDefault();
      var results = RULES.map(validateRule);
      var firstBad = results.indexOf(false);
      if (firstBad !== -1) {
        var badInput = el(RULES[firstBad].id);
        if (badInput) badInput.focus();
        return;
      }

      var profile = snapshot();
      var email = profile["email-address"].toLowerCase();
      var username = profile["username"];
      var fullName = (profile["first-name"] + " " + profile["last-name"]).trim();
      session = accounts ? accounts.readSession() : null;

      if (accounts && session) {
        var identity = accounts.updateAccountIdentity(session.email, {
          email: email, name: fullName, username: username
        });
        if (!identity.ok) {
          if (identity.error === "email-taken") {
            setError(el("email-address"), "That email address is already used by another account in this browser.");
            el("email-address").focus();
          } else if (identity.error === "username-taken") {
            setError(el("username"), "That username is already taken in this browser.");
            el("username").focus();
          } else {
            showStatus("Your settings could not be saved in this browser. Check that site data is allowed, then try again.");
          }
          return;
        }
      } else if (accounts) {
        // No session: still refuse an e-mail/username that belongs to
        // a stored account, so settings cannot claim someone's login.
        if (accounts.emailTaken(email) &&
            email !== accounts.demoMemberEmail()) {
          setError(el("email-address"), "That email address is already used by an account in this browser. Sign in to change that account's settings.");
          el("email-address").focus();
          return;
        }
        if (accounts.usernameTaken(username, "")) {
          setError(el("username"), "That username is already taken in this browser.");
          el("username").focus();
          return;
        }
      }

      profile["email-address"] = email;
      if (store) {
        store.update("profile", profile);
        store.syncSocialUrls(profile);
        store.applyHeader();
      }
      lastSaved = profile;
      saveBtn.textContent = "Saved";
      setTimeout(function () { saveBtn.textContent = "Save"; }, 2000);
      showStatus(session
        ? "Settings saved in this browser. Your account now signs in with " + email + "."
        : "Settings saved in this browser. Sign in and save again to apply the e-mail, name, and username to your account sign-in.");
    });
  }

  var cancelBtn = el("account-cancel");
  if (cancelBtn) {
    cancelBtn.addEventListener("click", (e) => {
      e.preventDefault();
      applyProfile(lastSaved);
      RULES.forEach(function (rule) { setError(el(rule.id), ""); });
      showStatus("Changes discarded — showing your last saved settings.");
    });
  }

  /* ---------- Change Profile Picture modal ---------- */
  // Modal markup is injected into #modal-root at open time
  // (js/modals.js), so listeners are delegated from the document.
  function applyPhoto(dataUrl) {
    var slot = el("profile-picture-slot");
    if (slot) {
      var img = document.createElement("img");
      img.src = dataUrl;
      img.alt = "Profile picture";
      img.className = "h-28 w-28 rounded-lg object-cover";
      slot.textContent = "";
      slot.appendChild(img);
    }
    if (store) store.applyHeader();
  }

  function resetChangePhoto() {
    var input = el("change-photo-file");
    if (input) {
      input.value = "";
      input.classList.remove("border-red-600");
    }
    var preview = el("change-photo-preview");
    if (preview) {
      preview.classList.add("hidden");
      preview.removeAttribute("src");
    }
    var empty = el("change-photo-preview-empty");
    if (empty) empty.classList.remove("hidden");
    var error = el("change-photo-error");
    if (error) error.classList.add("hidden");
  }

  document.addEventListener("click", (e) => {
    var trigger =
      e.target && e.target.closest
        ? e.target.closest('[data-modal-open="change-photo"]')
        : null;
    if (trigger) setTimeout(resetChangePhoto, 0);
  });

  document.addEventListener("change", (e) => {
    if (!e.target || e.target.id !== "change-photo-file") return;
    var input = e.target;
    var preview = el("change-photo-preview");
    var empty = el("change-photo-preview-empty");
    var error = el("change-photo-error");
    if (error) error.classList.add("hidden");
    input.classList.remove("border-red-600");
    if (!input.files || !input.files[0] || !preview) return;
    preview.src = URL.createObjectURL(input.files[0]);
    preview.classList.remove("hidden");
    if (empty) empty.classList.add("hidden");
  });

  /* Downscale to at most 256x256 so the data URL fits localStorage. */
  function downscaleToDataUrl(file, done) {
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      var scale = Math.min(1, 256 / Math.max(img.naturalWidth, img.naturalHeight));
      var canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      try {
        done(canvas.toDataURL("image/jpeg", 0.85));
      } catch (err) {
        done(null);
      }
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      done(null);
    };
    img.src = url;
  }

  document.addEventListener("click", (e) => {
    var photoSave =
      e.target && e.target.closest
        ? e.target.closest("#change-photo-save")
        : null;
    if (!photoSave) return;
    var input = el("change-photo-file");
    var error = el("change-photo-error");
    if (!input || !input.files || !input.files[0]) {
      if (error) error.classList.remove("hidden");
      if (input) {
        input.classList.add("border-red-600");
        input.focus();
      }
      return;
    }
    downscaleToDataUrl(input.files[0], function (dataUrl) {
      if (!dataUrl) {
        if (error) {
          error.textContent = "That image could not be read. Choose another image file.";
          error.classList.remove("hidden");
        }
        return;
      }
      if (store) store.update("profile", { photo: dataUrl });
      if (lastSaved) lastSaved.photo = dataUrl;
      applyPhoto(dataUrl);
      showStatus("Profile picture saved in this browser.");
      if (window.TownhallModals) window.TownhallModals.close();
    });
  });
});
