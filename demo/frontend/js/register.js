/**
 * Registration page (register.html) — FRONT-END DEMO ONLY.
 *
 * Creates a member account in this browser's localStorage via
 * js/member-accounts.js (salted SHA-256 password hash, never plain
 * text), then redirects to login.html?registered=1 with a success
 * notice. No account is created on any server and no e-mail is sent;
 * the account exists only in this browser. See the demo notice on
 * register.html and the header comment in js/member-accounts.js.
 */
(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }

  document.addEventListener("DOMContentLoaded", function () {
    var form = $("register-form");
    if (!form || !window.TownhallMemberAccounts) return;
    var accounts = window.TownhallMemberAccounts;

    var nameInput = $("register-name");
    var emailInput = $("register-email");
    var passwordInput = $("register-password");
    var confirmInput = $("register-confirm-password");
    var submitButton = $("register-submit");
    var errorBox = $("register-error");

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
      return !text;
    }

    /* Show/hide toggles for both password fields. */
    document.querySelectorAll("[data-toggle-password]").forEach(function (toggle) {
      toggle.addEventListener("click", function () {
        var input = $(toggle.getAttribute("data-toggle-password"));
        if (!input) return;
        var show = input.type === "password";
        input.type = show ? "text" : "password";
        toggle.textContent = show ? "Hide" : "Show";
        toggle.setAttribute("aria-pressed", show ? "true" : "false");
        input.focus();
      });
    });

    [nameInput, emailInput, passwordInput, confirmInput].forEach(function (input) {
      input.addEventListener("input", function () {
        setFieldError(input, "");
        hideError();
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      hideError();

      var name = nameInput.value.trim().replace(/\s+/g, " ");
      var email = accounts.normalizeEmail(emailInput.value);
      var password = passwordInput.value;
      var confirm = confirmInput.value;

      var nameError = "";
      var emailError = "";
      var passwordError = "";
      var confirmError = "";
      if (!name) nameError = "Enter your name.";
      else if (name.length < 2) nameError = "Enter your full name.";
      if (!email) emailError = "Enter your e-mail address.";
      else if (!accounts.isValidEmail(email)) {
        emailError = "Enter a valid e-mail address, e.g. you@example.com.";
      }
      if (!password) passwordError = "Choose a password.";
      else if (password.length < 8) {
        passwordError = "Use at least 8 characters for your password.";
      }
      if (!confirm) confirmError = "Re-enter your password to confirm it.";
      else if (password && confirm !== password) {
        confirmError = "The passwords do not match. Re-enter the same password.";
      }

      setFieldError(nameInput, nameError);
      setFieldError(emailInput, emailError);
      setFieldError(passwordInput, passwordError);
      setFieldError(confirmInput, confirmError);
      if (nameError || emailError || passwordError || confirmError) {
        showError("Please fix the highlighted fields and try again.");
        (nameError ? nameInput
          : emailError ? emailInput
          : passwordError ? passwordInput : confirmInput).focus();
        return;
      }

      var result = accounts.createAccount({
        name: name, email: email, password: password
      });
      if (!result.ok && result.error === "duplicate") {
        setFieldError(emailInput,
          "An account with this e-mail already exists in this browser. "
          + "Sign in instead, or use Forgot Password on the login page.");
        showError("That e-mail address is already registered in this browser. "
          + "Use the Member Login page to sign in, or register with a different e-mail.");
        emailInput.focus();
        emailInput.select();
        return;
      }
      if (!result.ok) {
        showError("Your browser would not store the demo account "
          + "(localStorage unavailable), so registration cannot continue here.");
        return;
      }

      /* Hand the e-mail to the login page for prefill without putting
         it in the URL. */
      try {
        window.sessionStorage.setItem("townhall.pendingLoginEmail", email);
      } catch (err) { /* prefill is optional */ }
      submitButton.disabled = true;
      submitButton.textContent = "Creating account…";
      window.setTimeout(function () {
        window.location.href = "login.html?registered=1";
      }, 350);
    });
  });
})();
