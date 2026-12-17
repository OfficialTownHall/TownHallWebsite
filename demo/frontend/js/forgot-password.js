/**
 * Forgot-password page (forgot-password.html) — FRONT-END DEMO ONLY.
 *
 * This static site has no server and sends no e-mail. The reset code
 * is generated and checked entirely in this browser
 * (js/member-accounts.js): step 1 always answers the same way and
 * shows a simulated "e-mail" containing the code on screen, because
 * there is no mailbox to send it to. A real reset must e-mail a token
 * and must not reveal whether an address has an account — this demo
 * makes no such claim beyond showing the intended flow. Codes expire
 * after 15 minutes, allow 5 attempts, and are single-use. Resetting
 * works for locally registered members and the demo member; the demo
 * administrator password cannot be reset here.
 */
(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }

  document.addEventListener("DOMContentLoaded", function () {
    var requestForm = $("forgot-request-form");
    var resetForm = $("forgot-reset-form");
    if (!requestForm || !resetForm || !window.TownhallMemberAccounts) return;
    var accounts = window.TownhallMemberAccounts;

    var emailInput = $("forgot-email");
    var codeInput = $("forgot-code");
    var passwordInput = $("forgot-new-password");
    var confirmInput = $("forgot-confirm-password");
    var errorBox = $("forgot-error");
    var noticeBox = $("forgot-notice");
    var simulatedBox = $("forgot-simulated-email");
    var resetEmail = "";

    function showError(text) {
      errorBox.textContent = text;
      errorBox.classList.remove("hidden");
    }

    function hideError() {
      errorBox.textContent = "";
      errorBox.classList.add("hidden");
    }

    function showNotice(text) {
      noticeBox.textContent = text;
      noticeBox.classList.remove("hidden");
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

    [emailInput, codeInput, passwordInput, confirmInput].forEach(function (input) {
      input.addEventListener("input", function () {
        setFieldError(input, "");
        hideError();
      });
    });

    /* Step 1: request a code. The response is identical whether or
       not the address has a browser-local account. */
    requestForm.addEventListener("submit", function (event) {
      event.preventDefault();
      hideError();

      var email = accounts.normalizeEmail(emailInput.value);
      var emailError = "";
      if (!email) emailError = "Enter the e-mail address for your account.";
      else if (!accounts.isValidEmail(email)) {
        emailError = "Enter a valid e-mail address, e.g. you@example.com.";
      }
      setFieldError(emailInput, emailError);
      if (emailError) {
        showError("Please fix the highlighted field and try again.");
        emailInput.focus();
        return;
      }

      var result = accounts.requestPasswordReset(email);
      if (!result.ok) {
        showError("Your browser would not store the demo reset code "
          + "(localStorage unavailable), so password reset cannot continue here.");
        return;
      }

      resetEmail = email;
      showNotice("If a browser-local TownHall account exists for " + email
        + ", a reset code has been created for it. In this demo no e-mail "
        + "is sent, so the simulated e-mail is shown below instead. "
        + "The code expires in 15 minutes.");
      $("forgot-simulated-to").textContent = email;
      $("forgot-simulated-code").textContent = result.code;
      simulatedBox.classList.remove("hidden");
      resetForm.classList.remove("hidden");
      codeInput.value = "";
      passwordInput.value = "";
      confirmInput.value = "";
      codeInput.focus();
    });

    /* Step 2: redeem the code with a new password. */
    resetForm.addEventListener("submit", function (event) {
      event.preventDefault();
      hideError();

      var code = codeInput.value.trim();
      var password = passwordInput.value;
      var confirm = confirmInput.value;

      var codeError = "";
      var passwordError = "";
      var confirmError = "";
      if (!code) codeError = "Enter the 6-digit reset code.";
      else if (!/^\d{6}$/.test(code)) {
        codeError = "Enter the 6-digit reset code exactly as shown.";
      }
      if (!password) passwordError = "Choose a new password.";
      else if (password.length < 8) {
        passwordError = "Use at least 8 characters for your new password.";
      }
      if (!confirm) confirmError = "Re-enter your new password to confirm it.";
      else if (password && confirm !== password) {
        confirmError = "The passwords do not match. Re-enter the same password.";
      }

      setFieldError(codeInput, codeError);
      setFieldError(passwordInput, passwordError);
      setFieldError(confirmInput, confirmError);
      if (codeError || passwordError || confirmError) {
        showError("Please fix the highlighted fields and try again.");
        (codeError ? codeInput
          : passwordError ? passwordInput : confirmInput).focus();
        return;
      }

      var result = accounts.resetPassword(resetEmail, code, password);
      if (!result.ok) {
        if (result.error === "expired") {
          showError("That reset code has expired. Request a new code above and try again.");
        } else if (result.error === "attempts") {
          showError("Too many incorrect attempts for that code. Request a new code above and try again.");
        } else if (result.error === "storage") {
          showError("Your browser would not store the new password "
            + "(localStorage unavailable), so the reset cannot continue here.");
        } else {
          /* Wrong code, unknown address and demo-admin address all
             land here with the same message. */
          setFieldError(codeInput, "That code is not valid for this e-mail address.");
          showError("The reset code is invalid or has expired. Check the code "
            + "and e-mail address, or request a new code above. "
            + "(Only locally registered members and the demo member can be "
            + "reset in this browser demo.)");
        }
        codeInput.focus();
        codeInput.select();
        return;
      }

      try {
        window.sessionStorage.setItem("townhall.pendingLoginEmail", resetEmail);
      } catch (err) { /* prefill is optional */ }
      var submitButton = $("forgot-reset-submit");
      submitButton.disabled = true;
      submitButton.textContent = "Resetting password…";
      window.setTimeout(function () {
        window.location.href = "login.html?reset=1";
      }, 350);
    });
  });
})();
