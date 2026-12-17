/**
 * Notification / privacy preference toggles (static site).
 *
 * Switches (.pref-toggle) and the privacy visibility radios persist
 * in this browser via js/settings-store.js
 * ("townhall.accountSettings.v1"): notifications switches under
 * "notifications", privacy switches + radios under "privacy", keyed
 * by aria-label / radio name. Reloading restores them. Nothing is
 * sent to a server — there is none; e-mail delivery and member
 * messaging still need mail/messaging connected (see the page
 * tooltips). Privacy display choices are applied on member-profile.html
 * (js/member-profile.js). If notifications are disabled on the
 * Account Deactivation page, the switches here are locked with a note.
 *
 * Track colour and knob position are set inline so the flip works
 * regardless of which Tailwind classes the CSS build includes.
 */
document.addEventListener("DOMContentLoaded", () => {
  var store = window.TownhallSettings;
  var isPrivacy = /privacy-settings\.html$/.test(window.location.pathname);
  var sectionName = isPrivacy ? "privacy" : "notifications";
  var saved = store ? store.section(sectionName) : {};
  var deactivation = store ? store.section("deactivation") : {};
  var notificationsLocked = !isPrivacy && deactivation["opt-disable-notifications"] === true;

  function paint(btn, on) {
    btn.setAttribute("aria-checked", String(on));
    btn.style.backgroundColor = on ? "#155282" : "#d1d5db";
    const knob = btn.querySelector(".toggle-knob");
    if (knob) knob.style.left = on ? "2rem" : "0.25rem";
  }

  if (notificationsLocked) {
    var heading = document.querySelector("main h2");
    if (heading) {
      var note = document.createElement("p");
      note.id = "notifications-locked-note";
      note.className = "mt-4 max-w-3xl rounded-lg border border-brand bg-[#eaf4fb] px-4 py-3 text-lg text-brand";
      note.setAttribute("role", "status");
      note.textContent = "Notifications are disabled in Account Deactivation, so these switches are locked. Turn Disable Notifications off there to change them.";
      heading.insertAdjacentElement("afterend", note);
    }
  }

  document.querySelectorAll(".pref-toggle").forEach((btn) => {
    var label = btn.getAttribute("aria-label") || "";
    if (label && typeof saved[label] === "boolean") {
      paint(btn, saved[label]);
    }
    if (notificationsLocked) {
      btn.disabled = true;
      btn.classList.add("cursor-not-allowed", "opacity-50");
    }
    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      const on = btn.getAttribute("aria-checked") === "true";
      paint(btn, !on);
      if (store && label) {
        var patch = {};
        patch[label] = !on;
        store.update(sectionName, patch);
      }
    });
    // Hover: a blue (on) toggle darkens, like every other blue button.
    btn.addEventListener("mouseenter", () => {
      if (!btn.disabled && btn.getAttribute("aria-checked") === "true") btn.style.backgroundColor = "#0e3a5c";
    });
    btn.addEventListener("mouseleave", () => {
      btn.style.backgroundColor = btn.getAttribute("aria-checked") === "true" ? "#155282" : "#d1d5db";
    });
  });

  /* Privacy visibility radios: restore + persist by group name. */
  var radioNames = {};
  document.querySelectorAll('input[type="radio"][name]').forEach((radio) => {
    radioNames[radio.name] = true;
    if (saved[radio.name] === radio.value) radio.checked = true;
    radio.addEventListener("change", () => {
      if (!radio.checked || !store) return;
      var patch = {};
      patch[radio.name] = radio.value;
      store.update(sectionName, patch);
    });
  });
});
