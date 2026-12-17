/**
 * TownHall — Account Deactivation page behaviour (static site).
 *
 * The four switches persist in this browser via js/settings-store.js
 * ("townhall.accountSettings.v1" deactivation section) and are
 * restored on reload:
 *  - Temporarily Deactivate Account: turning it on also clears this
 *    browser's member session (suspending sign-in here) and the
 *    member profile shows a deactivated notice.
 *  - Hide Public Profile: the member profile shows a hidden-profile
 *    notice instead of presenting as a public directory listing.
 *  - Disable Notifications: locks the Notifications page switches.
 *  - Retain Contributions: recorded with any delete request below.
 *
 * Delete modals (partials/modals/delete-personal-information.html and
 * delete-account-permanently.html): each confirm button stays
 * disabled until its "I understand..." checkbox is checked.
 * Confirming records the request persistently (type + date + the
 * retain-contributions choice) and shows it on this page on later
 * visits. Honest limit: this static site has no server, so it cannot
 * delete server data — the request is recorded in this browser only
 * and no account or personal information is actually deleted.
 */
document.addEventListener("DOMContentLoaded", () => {
  var store = window.TownhallSettings;
  var TOGGLES = [
    "opt-deactivate",
    "opt-hide-profile",
    "opt-disable-notifications",
    "opt-retain-contributions"
  ];
  var CONFIRMS = [
    { ack: "delete-personal-info-ack", confirm: "delete-personal-info-confirm", request: "personalInfo" },
    { ack: "delete-account-ack", confirm: "delete-account-confirm", request: "account" },
  ];

  function deactivation() { return store ? store.section("deactivation") : {}; }
  function showNotice(message) {
    var notice = document.getElementById("deactivation-notice");
    if (!notice) return;
    notice.textContent = message;
    notice.classList.remove("hidden");
  }

  /* Restore switches + any recorded delete request. */
  var saved = deactivation();
  TOGGLES.forEach((id) => {
    var input = document.getElementById(id);
    if (input && typeof saved[id] === "boolean") input.checked = saved[id];
  });
  var requests = saved.requests || {};
  var recorded = [];
  if (requests.personalInfo) {
    recorded.push("Delete personal information request recorded in this browser on " +
      new Date(requests.personalInfo.requestedAt).toLocaleDateString() + ".");
  }
  if (requests.account) {
    recorded.push("Permanent account deletion request recorded in this browser on " +
      new Date(requests.account.requestedAt).toLocaleDateString() + ".");
  }
  if (recorded.length) {
    showNotice(recorded.join(" ") +
      " This static site cannot delete server data, so nothing has been deleted.");
  }

  /* Persist switches as they change. */
  TOGGLES.forEach((id) => {
    var input = document.getElementById(id);
    if (!input) return;
    input.addEventListener("change", () => {
      var patch = {};
      patch[id] = input.checked;
      if (store) store.update("deactivation", patch);
      if (id === "opt-deactivate" && input.checked) {
        try { window.localStorage.removeItem("townhall.memberSession.v1"); } catch (e) { /* ignore */ }
        showNotice("Account deactivated in this browser and you have been signed out here. Turn Temporarily Deactivate Account off to undo. This static site has no server account to suspend.");
      } else if (id === "opt-deactivate") {
        showNotice("Account reactivated in this browser. Sign in again to use your account.");
      } else if (id === "opt-disable-notifications") {
        showNotice(input.checked
          ? "Notifications disabled — saved in this browser. The Notifications page switches are locked while this is on."
          : "Notifications enabled — saved in this browser.");
      } else if (id === "opt-hide-profile") {
        showNotice(input.checked
          ? "Your profile is hidden from public member directories — saved in this browser."
          : "Your profile is visible in public member directories — saved in this browser.");
      } else if (id === "opt-retain-contributions") {
        showNotice(input.checked
          ? "Your petitions, comments, and voting history will be retained — saved in this browser."
          : "Your contributions will not be retained if your account is deleted — saved in this browser.");
      }
    });
  });

  // Reset a delete modal's checkbox and confirm button each time it
  // opens (site.js injects the markup synchronously in the same click
  // dispatch; reset on the next tick, after the markup is in place).
  document.addEventListener("click", (e) => {
    var trigger =
      e.target && e.target.closest
        ? e.target.closest(
            '[data-modal-open="delete-personal-information"], [data-modal-open="delete-account-permanently"]'
          )
        : null;
    if (!trigger) return;
    setTimeout(() => {
      CONFIRMS.forEach((pair) => {
        var ack = document.getElementById(pair.ack);
        var confirmBtn = document.getElementById(pair.confirm);
        if (ack) ack.checked = false;
        if (confirmBtn) confirmBtn.disabled = true;
      });
    }, 0);
  });

  // Confirmation step: enable the modal's Delete button only once its
  // acknowledgement checkbox is checked.
  document.addEventListener("change", (e) => {
    if (!e.target || !e.target.id) return;
    var pair = CONFIRMS.find((p) => p.ack === e.target.id);
    if (!pair) return;
    var confirmBtn = document.getElementById(pair.confirm);
    if (confirmBtn) confirmBtn.disabled = !e.target.checked;
  });

  // Confirming records the request persistently in this browser and
  // shows the honest notice. No server data exists to delete.
  document.addEventListener("click", (e) => {
    var confirmBtn =
      e.target && e.target.closest
        ? e.target.closest(
            "#delete-personal-info-confirm, #delete-account-confirm"
          )
        : null;
    if (!confirmBtn || confirmBtn.disabled) return;
    var pair = CONFIRMS.find((p) => p.confirm === confirmBtn.id);
    if (store && pair) {
      var current = deactivation();
      var nextRequests = Object.assign({}, current.requests || {});
      nextRequests[pair.request] = {
        requestedAt: Date.now(),
        retainContributions: current["opt-retain-contributions"] !== false
      };
      store.update("deactivation", { requests: nextRequests });
    }
    showNotice(confirmBtn.getAttribute("data-demo-notice") || "");
    if (window.TownhallModals) window.TownhallModals.close();
  });
});
