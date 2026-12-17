/**
 * TownHall — Change Password modal behaviour (front-end demo only).
 *
 * The modal markup is injected into #modal-root at open time
 * (js/modals.js), so all listeners are delegated from #modal-root.
 * Uses the vendored zxcvbn (js/vendor/zxcvbn.js, loaded on security.html)
 * to score the "New Password" field and update a strength meter
 * (bar + label: Weak / Fair / Good / Strong). Also checks that
 * "New Password" matches "Confirm Password" on input and on submit
 * attempt, showing an error below the fields when they differ.
 *
 * On submit the current password is verified against the signed-in
 * browser-local account (js/member-accounts.js: a locally registered
 * member or the demo member) and its stored salted hash is replaced,
 * so the next sign-in needs the new password. A wrong current
 * password is rejected and nothing changes. The new password must
 * be at least 12 characters, as the modal copy says, and different
 * from the current one. Without a member session the modal asks the
 * member to sign in first. Static site: all of this is in this
 * browser only; nothing is sent to a server.
 */
document.addEventListener("DOMContentLoaded", () => {
  // #modal-root is injected by tools/assemble.js; fall back to document
  // so the handlers still work if the page is viewed pre-assembly.
  var root = document.getElementById("modal-root") || document;

  var LABELS = ["Weak", "Weak", "Fair", "Good", "Strong"];
  var COLORS = ["#dc2626", "#dc2626", "#f59e0b", "#2e7cc0", "#16a34a"];

  function updateStrength(value) {
    var bar = document.getElementById("cp-strength-bar");
    var label = document.getElementById("cp-strength-label");
    if (!bar || !label) return;
    if (!value) {
      bar.style.width = "0%";
      label.textContent = "";
      return;
    }
    var score = 0;
    if (typeof window.zxcvbn === "function") {
      try {
        score = window.zxcvbn(value).score; // 0-4
      } catch (e) {
        score = 0;
      }
    }
    bar.style.width = (score + 1) * 20 + "%";
    bar.style.backgroundColor = COLORS[score];
    label.textContent = LABELS[score];
  }

  function checkMatch() {
    var next = document.getElementById("cp-new");
    var confirm = document.getElementById("cp-confirm");
    var error = document.getElementById("cp-match-error");
    if (!next || !confirm || !error) return true;
    var mismatch =
      confirm.value !== "" && next.value !== confirm.value;
    error.classList.toggle("hidden", !mismatch);
    return !mismatch;
  }

  root.addEventListener("input", (e) => {
    if (!e.target || !e.target.id) return;
    if (e.target.id === "cp-new") {
      updateStrength(e.target.value);
      checkMatch();
    }
    if (e.target.id === "cp-confirm") checkMatch();
  });

  root.addEventListener("click", (e) => {
    var submit = e.target && e.target.closest
      ? e.target.closest("#cp-submit")
      : null;
    if (!submit) return;
    e.preventDefault();
    var current = document.getElementById("cp-current");
    var next = document.getElementById("cp-new");
    var confirm = document.getElementById("cp-confirm");
    var error = document.getElementById("cp-match-error");
    var status = document.getElementById("cp-status");

    function fail(message, focusEl) {
      if (error) {
        error.textContent = message;
        error.classList.remove("hidden");
      }
      if (status) status.classList.add("hidden");
      if (focusEl) focusEl.focus();
    }

    if (!current || !next || !confirm) return;
    if (current.value === "") {
      fail("Please enter your current password.", current);
      return;
    }
    if (next.value === "" || confirm.value === "") {
      fail("Please enter a new password and confirm it.", next.value === "" ? next : confirm);
      return;
    }
    if (!checkMatch()) {
      fail("Passwords do not match.", confirm);
      return;
    }
    if (next.value.length < 12) {
      fail("Your new password must be at least 12 characters.", next);
      return;
    }
    if (next.value === current.value) {
      fail("Your new password must be different from your current password.", next);
      return;
    }

    var accounts = window.TownhallMemberAccounts;
    var session = accounts ? accounts.readSession() : null;
    if (!session) {
      fail("Sign in first (Log Out, then sign in) so we know which account's password to change.", current);
      return;
    }
    var result = accounts.changePassword(session.email, current.value, next.value);
    if (!result.ok) {
      if (result.error === "current") {
        fail("Your current password is incorrect.", current);
      } else {
        fail("Your password could not be saved in this browser. Check that site data is allowed, then try again.", current);
      }
      return;
    }
    if (error) error.classList.add("hidden");
    current.value = "";
    next.value = "";
    confirm.value = "";
    updateStrength("");
    if (status) {
      status.textContent = "Password changed. Use your new password the next time you sign in.";
      status.classList.remove("hidden");
    }
    var pageStatus = document.getElementById("security-status");
    if (pageStatus) {
      pageStatus.textContent = "Password changed for " + session.email + " — saved in this browser. Use your new password the next time you sign in.";
      pageStatus.classList.remove("hidden");
    }
    setTimeout(function () {
      if (window.TownhallModals) window.TownhallModals.close();
    }, 1200);
  });
});
