/**
 * Admin login page (admin/login.html) — FRONT-END DEMO ONLY.
 *
 * This static site has no server, so there is no real authentication:
 * credentials are checked in the browser against the demo accounts below
 * (also shown on the page) and a successful admin sign-in only sets a
 * localStorage session flag on this device. The admin pages themselves
 * are not protected — anyone can open them directly. Real admin auth
 * (hashed passwords, server sessions, role checks) lives in the
 * Next.js app.
 *
 * Session flag: localStorage "townhall.adminSession.v1"
 *   { email, role: "admin", signedInAt, expiresAt }
 * The admin topbar Log out (admin/js/admin.js) already clears every
 * session/login/auth/token/user key from local + session storage, so
 * this key is removed on logout, and logout now lands back here.
 *
 * Demo accounts (no preset password is shipped — any non-empty
 * password is accepted for these front-end-demo identities):
 *   admin@townhall.local   -> admin dashboard (index.html)
 *   member@townhall.local  -> denied, pointed at member login
 * Accounts registered on ../register.html (browser-local, via
 * ../js/member-accounts.js) are members too: correct member
 * credentials are denied here with the same message, including the
 * demo member after a browser-local password reset. The demo admin
 * identity cannot be reset (../forgot-password.html resets member
 * accounts only). Never deploy this demo as a real site.
 */
(function () {
  "use strict";

  var SESSION_KEY = "townhall.adminSession.v1";
  var AUDIT_KEY = "townhall.adminAuditLog.v1"; /* same log as admin/js/admin.js */
  var DEMO_FILL = "demo"; /* form fill value only, not a credential */
  var DEMO_ACCOUNTS = [
    { email: "admin@townhall.local", role: "admin" },
    { email: "member@townhall.local", role: "member" }
  ];
  /* ?next= may only name one of the admin pages, never an outside URL. */
  var ADMIN_PAGES = [
    "index.html", "petitions.html", "categories.html", "roadmap.html",
    "meetings.html", "blog.html", "policies.html", "notifications.html",
    "members.html", "roles.html", "comments.html", "moderation.html",
    "projects.html", "pms.html", "reports.html", "styles.html",
    "navigation.html", "header-footer.html", "security.html", "settings.html"
  ];

  function $(id) { return document.getElementById(id); }

  function readSession() {
    var session = null;
    try { session = JSON.parse(window.localStorage.getItem(SESSION_KEY) || "null"); } catch (e) { session = null; }
    if (!session || session.role !== "admin" || typeof session.email !== "string") return null;
    if (typeof session.expiresAt === "number" && session.expiresAt <= Date.now()) {
      clearSession();
      return null;
    }
    return session;
  }

  function clearSession() {
    try { window.localStorage.removeItem(SESSION_KEY); } catch (e) { /* storage unavailable */ }
  }

  /* Same { message, at } shape admin/js/admin.js keeps for the bell /
     Security & Audit log, so sign-ins show up there too. */
  function recordAudit(message) {
    var entries = [];
    try { entries = JSON.parse(window.localStorage.getItem(AUDIT_KEY) || "[]") || []; } catch (e) { entries = []; }
    if (!Array.isArray(entries)) entries = [];
    entries.unshift({ message: message, at: Date.now() });
    try { window.localStorage.setItem(AUDIT_KEY, JSON.stringify(entries.slice(0, 20))); } catch (e) { /* ignore */ }
  }

  function nextPage() {
    var next = new URLSearchParams(window.location.search).get("next") || "";
    return ADMIN_PAGES.indexOf(next) !== -1 ? next : "index.html";
  }

  document.addEventListener("DOMContentLoaded", function () {
    var form = $("admin-login-form");
    if (!form) return;
    var emailInput = $("admin-login-email");
    var passwordInput = $("admin-login-password");
    var rememberInput = $("admin-login-remember");
    var submitButton = $("admin-login-submit");
    var errorBox = $("admin-login-error");
    var noticeBox = $("admin-login-notice");
    var signedInBox = $("admin-login-signed-in");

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

    function setFieldError(input, errorEl, text) {
      errorEl.textContent = text || "";
      errorEl.classList.toggle("hidden", !text);
      input.setAttribute("aria-invalid", text ? "true" : "false");
      input.style.borderColor = text ? "#dc2626" : "";
    }

    /* Arriving from admin Log out (admin/js/admin.js). */
    if (new URLSearchParams(window.location.search).get("signed-out") === "1") {
      showNotice("You have been signed out of the admin dashboard.");
    }

    /* Already signed in on this browser: offer the dashboard or sign out
       instead of silently redirecting, so the demo state stays visible. */
    var session = readSession();
    if (session) {
      $("admin-login-signed-in-email").textContent = session.email;
      signedInBox.classList.remove("hidden");
      signedInBox.querySelector("a").setAttribute("href", nextPage());
      $("admin-login-sign-out").addEventListener("click", function () {
        clearSession();
        signedInBox.classList.add("hidden");
        showNotice("You have been signed out of the admin dashboard.");
      });
    }

    /* Demo account buttons fill the form; they do not submit it. */
    document.querySelectorAll("[data-demo-fill]").forEach(function (button) {
      button.addEventListener("click", function () {
        var account = DEMO_ACCOUNTS.filter(function (a) {
          return a.role === button.getAttribute("data-demo-fill");
        })[0];
        if (!account) return;
        emailInput.value = account.email;
        passwordInput.value = DEMO_FILL;
        hideError();
        setFieldError(emailInput, $("admin-login-email-error"), "");
        setFieldError(passwordInput, $("admin-login-password-error"), "");
        submitButton.focus();
      });
    });

    var toggle = $("admin-login-toggle-password");
    toggle.addEventListener("click", function () {
      var show = passwordInput.type === "password";
      passwordInput.type = show ? "text" : "password";
      toggle.textContent = show ? "Hide" : "Show";
      toggle.setAttribute("aria-pressed", show ? "true" : "false");
      passwordInput.focus();
    });

    [emailInput, passwordInput].forEach(function (input) {
      input.addEventListener("input", function () {
        setFieldError(input, $(input.id + "-error"), "");
        hideError();
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      hideError();

      var email = emailInput.value.trim().toLowerCase();
      var password = passwordInput.value;
      var emailError = "";
      var passwordError = "";
      if (!email) emailError = "Enter your admin e-mail address.";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) emailError = "Enter a valid e-mail address, e.g. admin@townhall.local.";
      if (!password) passwordError = "Enter your password.";
      setFieldError(emailInput, $("admin-login-email-error"), emailError);
      setFieldError(passwordInput, $("admin-login-password-error"), passwordError);
      if (emailError || passwordError) {
        showError("Please fix the highlighted fields and try again.");
        (emailError ? emailInput : passwordInput).focus();
        return;
      }

      var account = DEMO_ACCOUNTS.filter(function (a) { return a.email === email; })[0];

      /* Correct member credentials are still not admin credentials.
         Covers the demo member (including after a browser-local
         password reset) and every account registered in this
         browser, checked via ../js/member-accounts.js. */
      var memberCheck = window.TownhallMemberAccounts
        ? window.TownhallMemberAccounts.verifyMemberCredentials(email, password)
        : { ok: !!(account && account.role === "member" && password.length > 0) };
      var live = {};
      try { live = JSON.parse(window.localStorage.getItem("townhall.adminLive.v1") || "{}"); } catch (e) { live = {}; }
      var promoted = (((live.members || {}).added) || []).filter(function (m) {
        return m.email.toLowerCase() === email &&
          (m.role === "Admin" || m.role === "Moderator") && m.status !== "suspended";
      })[0] || ((((live.members || {}).overrides) || {})[email] &&
        ["Admin", "Moderator"].indexOf((((live.members || {}).overrides) || {})[email].role) !== -1
        ? { email: email, role: (((live.members || {}).overrides) || {})[email].role } : null);
      if (memberCheck.ok && promoted) {
        var promotedNow = Date.now();
        try {
          window.localStorage.setItem(SESSION_KEY, JSON.stringify({
            email: email, role: "admin", signedInAt: promotedNow,
            expiresAt: promotedNow + (rememberInput.checked ? 30 * 24 : 12) * 60 * 60 * 1000
          }));
        } catch (e) { /* handled by generic error below */ }
        recordAudit("Admin signed in (promoted member): " + email);
        window.setTimeout(function () { window.location.href = nextPage(); }, 350);
        return;
      }
      if (memberCheck.ok) {
        clearSession();
        recordAudit("Admin login denied for member account");
        showError("This is a member account, so it does not have admin access. "
          + "Use the Member Login page instead, or sign in here with an administrator account.");
        passwordInput.value = "";
        passwordInput.focus();
        return;
      }

      /* One generic message for unknown e-mail and wrong password alike. */
      if (!account || account.role !== "admin" || !password) {
        showError("Invalid e-mail or password. Check your details and try again. "
          + "(Demo admin: admin@townhall.local — any password works in this front-end demo.)");
        passwordInput.value = "";
        passwordInput.focus();
        return;
      }

      var now = Date.now();
      var sessionValue = {
        email: account.email,
        role: "admin",
        signedInAt: now,
        expiresAt: now + (rememberInput.checked ? 30 * 24 * 60
          : (parseInt(((live.settings || {}).sessionTimeout || "12h"), 10) *
             (String((live.settings || {}).sessionTimeout || "").indexOf("m") !== -1 ? 1 : 60) || 720)) * 60 * 1000
      };
      try {
        window.localStorage.setItem(SESSION_KEY, JSON.stringify(sessionValue));
      } catch (e) {
        showError("Your browser would not store the demo session (localStorage unavailable), so sign-in cannot continue here.");
        return;
      }
      recordAudit("Admin signed in (demo): " + account.email);
      submitButton.disabled = true;
      submitButton.textContent = "Signing in…";
      window.setTimeout(function () {
        window.location.href = nextPage();
      }, 350);
    });
  });
})();
