/**
 * Member login page (login.html) — FRONT-END DEMO ONLY.
 *
 * This static site has no server, so sign-in is checked in the
 * browser (js/member-accounts.js) against accounts registered in
 * this browser plus the demo member account, and a successful
 * sign-in only sets a localStorage session flag on this device
 * ("townhall.memberSession.v1"). It is not real authentication and
 * does not protect the public pages. Administrators sign in at
 * /admin (admin/login.html); registered members and the demo member are
 * denied there.
 *
 * Demo member: member@townhall.local / member1234
 * (unless its password was reset in this browser — see
 * forgot-password.html; clearing site data restores it.)
 */
(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }

  document.addEventListener("DOMContentLoaded", function () {
    var form = $("login-form");
    if (!form || !window.TownhallMemberAccounts) return;
    var accounts = window.TownhallMemberAccounts;

    var identityInput = $("login-identity");
    var passwordInput = $("login-password");
    var rememberInput = $("login-remember");
    var submitButton = $("login-submit");
    var errorBox = $("login-error");
    var noticeBox = $("login-notice");
    var signedInBox = $("login-signed-in");

    function showNotice(text) {
      noticeBox.textContent = text;
      noticeBox.classList.remove("hidden");
    }

    function showError(text) {
      errorBox.textContent = text;
      errorBox.classList.remove("hidden");
    }

    function hideError() {
      errorBox.textContent = "";
      errorBox.classList.add("hidden");
    }

    function setFieldError(input, text) {
      var errorEl = $(input.id + "-error");
      if (errorEl) {
        errorEl.textContent = text || "";
        errorEl.classList.toggle("hidden", !text);
      }
      input.setAttribute("aria-invalid", text ? "true" : "false");
      input.style.borderColor = text ? "#dc2626" : "";
    }

    /* Arriving from register.html / forgot-password.html. */
    var params = new URLSearchParams(window.location.search);
    /* Return destination after sign-in (e.g. the page whose vote
       button prompted this login). Same-site .html pages only. */
    var nextParam = params.get("next") || "";
    var nextDest = /^[a-z0-9][a-z0-9-]*\.html(\?[^#]*)?$/i.test(nextParam)
      ? nextParam : "index.html";
    if (params.get("reason") === "vote") {
      showNotice("Please log in to vote. After signing in you will "
        + "return to the page you were on.");
    }
    var pendingEmail = "";
    try {
      pendingEmail = window.sessionStorage.getItem("townhall.pendingLoginEmail") || "";
      if (pendingEmail) {
        window.sessionStorage.removeItem("townhall.pendingLoginEmail");
      }
    } catch (err) { pendingEmail = ""; }
    if (params.get("registered") === "1") {
      showNotice("Your TownHall account has been created in this browser "
        + "(front-end demo — no server account exists). Sign in below with "
        + "the e-mail and password you just registered.");
      if (pendingEmail) identityInput.value = pendingEmail;
      passwordInput.focus();
    } else if (params.get("reset") === "1") {
      showNotice("Your password has been reset in this browser. "
        + "Sign in below with your new password.");
      if (pendingEmail) identityInput.value = pendingEmail;
      passwordInput.focus();
    }

    /* Already signed in on this browser: offer to continue or sign
       out instead of silently redirecting, so the demo state stays
       visible (same pattern as admin/login.html). */
    var session = accounts.readSession();
    if (session) {
      $("login-signed-in-email").textContent = session.email;
      signedInBox.classList.remove("hidden");
      var continueLink = signedInBox.querySelector("a");
      if (continueLink) continueLink.href = nextDest;
      $("login-sign-out").addEventListener("click", function () {
        accounts.clearSession();
        signedInBox.classList.add("hidden");
        showNotice("You have been signed out of TownHall in this browser.");
      });
    }

    /* Demo account button fills the form; it does not submit it. */
    document.querySelectorAll("[data-demo-fill]").forEach(function (button) {
      button.addEventListener("click", function () {
        identityInput.value = accounts.DEMO_MEMBER.email;
        passwordInput.value = accounts.DEMO_MEMBER.password;
        hideError();
        setFieldError(identityInput, "");
        setFieldError(passwordInput, "");
        submitButton.focus();
      });
    });


    var toggle = $("login-toggle-password");
    if (toggle) {
      toggle.addEventListener("click", function () {
        var show = passwordInput.type === "password";
        passwordInput.type = show ? "text" : "password";
        toggle.textContent = show ? "Hide" : "Show";
        toggle.setAttribute("aria-pressed", show ? "true" : "false");
        passwordInput.focus();
      });
    }

    [identityInput, passwordInput].forEach(function (input) {
      input.addEventListener("input", function () {
        setFieldError(input, "");
        hideError();
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      hideError();

      var email = accounts.normalizeEmail(identityInput.value);
      var password = passwordInput.value;
      var emailError = "";
      var passwordError = "";
      if (!email) emailError = "Enter your e-mail address.";
      else if (!accounts.isValidEmail(email)) {
        emailError = "Enter the e-mail address you registered with, e.g. you@example.com.";
      }
      if (!password) passwordError = "Enter your password.";
      setFieldError(identityInput, emailError);
      setFieldError(passwordInput, passwordError);
      if (emailError || passwordError) {
        showError("Please fix the highlighted fields and try again.");
        (emailError ? identityInput : passwordInput).focus();
        return;
      }

      var result = accounts.verifyMemberCredentials(email, password);

      /* Correct administrator credentials belong on the admin login. */
      if (!result.ok && result.reason === "admin") {
        showError("This is an administrator account. Administrator "
          + "sign-in is at /admin.");
        passwordInput.value = "";
        passwordInput.focus();
        return;
      }

      /* One generic message for unknown e-mail and wrong password. */
      if (!result.ok) {
        showError("Invalid e-mail or password. Check your details and try again. "
          + "New here? Use Join Now to create an account in this browser, "
          + "or Forgot Password to reset a browser-local account.");
        passwordInput.value = "";
        passwordInput.focus();
        return;
      }

      var created = accounts.createSession(
        result.account, !rememberInput || rememberInput.checked);
      if (!created) {
        showError("Your browser would not store the demo session "
          + "(localStorage unavailable), so sign-in cannot continue here.");
        return;
      }
      submitButton.disabled = true;
      submitButton.textContent = "Signing in…";
      window.setTimeout(function () {
        window.location.href = nextDest;
      }, 350);
    });
  });
})();
