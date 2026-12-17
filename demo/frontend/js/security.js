/**
 * TownHall — Security page behaviour (static site, browser-local).
 *
 * Everything here persists in this browser via js/settings-store.js
 * ("townhall.accountSettings.v1" security section); there is no
 * server, so nothing is sent anywhere and clearing site data resets
 * it. What each control does:
 *
 *  - Login Notifications switch: persisted preference.
 *  - Two-Factor Authentication modal: the Activate switch and the
 *    Enable 2FA button record the 2FA preference (and the page's
 *    Enabled/Disabled status follows it). Sign-in verification is
 *    NOT active — the 6-digit code is format-checked only and is
 *    never claimed as verified (see the page tooltips).
 *  - Active Sessions / Trusted Devices: Remove drops the row and
 *    records it, so removed rows stay removed when the modal is
 *    reopened or the page reloads.
 *  - Sign Out All Devices: clears the other browser-local session
 *    state (admin session flag + pending password-reset codes),
 *    marks every listed session removed, and keeps this device's
 *    member session, as the tooltip says.
 *  - Account Recovery modal: type/e-mail/phone/notifications Save
 *    persists and restores; Generate Recovery Codes creates 8 real
 *    random codes shown once — only salted hashes are stored, and
 *    regenerating invalidates the previous set. Recovery by e-mail
 *    or SMS is not active until mail/messaging are connected.
 *  - Login History: search filters rows; pagination re-renders.
 *
 * Modal markup is injected into #modal-root at open time
 * (js/modals.js), so modal handling is delegated and each modal is
 * hydrated from the store right after it opens.
 */
document.addEventListener("DOMContentLoaded", () => {
  var store = window.TownhallSettings;
  var accounts = window.TownhallMemberAccounts;

  function security() { return store ? store.section("security") : {}; }
  function saveSecurity(patch) { if (store) store.update("security", patch); }
  function el(id) { return document.getElementById(id); }

  function showStatus(message) {
    var status = el("security-status");
    if (!status) return;
    status.textContent = message;
    status.classList.remove("hidden");
  }

  /* ---------- Login Notifications switch ---------- */
  var loginNotify = el("login-notifications");
  if (loginNotify) {
    if (typeof security().loginNotifications === "boolean") {
      loginNotify.checked = security().loginNotifications;
    }
    loginNotify.addEventListener("change", () => {
      saveSecurity({ loginNotifications: loginNotify.checked });
      showStatus(loginNotify.checked
        ? "Login notifications are on — saved in this browser."
        : "Login notifications are off — saved in this browser.");
    });
  }

  /* ---------- Two-factor status on the page ---------- */
  function paintTwoFactorStatus() {
    var status = el("two-factor-status");
    if (!status) return;
    var enabled = security().twoFactorEnabled !== false; // template default: on
    var textNode = Array.from(status.childNodes).find(
      (n) => n.nodeType === 3 && n.textContent.trim()
    );
    if (textNode) textNode.textContent = enabled ? "Enabled" : "Disabled";
    status.classList.toggle("text-green-700", enabled);
    status.classList.toggle("text-gray-500", !enabled);
  }
  paintTwoFactorStatus();

  /* ---------- Sign Out All Devices ---------- */
  var signOutAll = el("sign-out-all-devices");
  if (signOutAll) {
    signOutAll.addEventListener("click", (e) => {
      e.preventDefault();
      // Other browser-local session state goes; this device's member
      // session stays, per the tooltip.
      try {
        window.localStorage.removeItem("townhall.adminSession.v1");
        window.localStorage.removeItem("townhall.passwordResets.v1");
      } catch (err) { /* ignore */ }
      saveSecurity({
        removedSessions: ["M1 Macbook Air", "iPad Pro", "Chrome", "Safari"],
        signedOutAllAt: Date.now()
      });
      signOutAll.textContent = "Signed Out";
      setTimeout(function () { signOutAll.textContent = "Sign Out"; }, 2000);
      showStatus("All other sessions were signed out in this browser. You stay signed in on this device.");
    });
  }

  /* ---------- Modal hydration ---------- */
  function rowKey(row) {
    // The device/browser name is the row's first paragraph
    // ("M1 Macbook Air", "iPad Pro", "Chrome", "Safari").
    var first = row.querySelector("p");
    return first ? first.textContent.trim() : "";
  }

  function restripe(list) {
    if (!list) return;
    Array.from(list.children).forEach((row, i) => {
      if (row.classList.contains("session-row")) {
        row.classList.toggle("bg-gray-50", i % 2 === 1);
      }
    });
  }

  function pruneRemoved(listId, removed) {
    var list = el(listId);
    if (!list) return;
    list.querySelectorAll(".session-row").forEach((row) => {
      if ((removed || []).indexOf(rowKey(row)) !== -1) row.remove();
    });
    if (!list.querySelector(".session-row") && !list.querySelector(".session-empty")) {
      var empty = document.createElement("p");
      empty.className = "session-empty px-4 py-8 text-center text-lg text-gray-500";
      empty.textContent = "No sessions to show.";
      list.appendChild(empty);
    } else {
      restripe(list);
    }
  }

  function hydrateModal(modalId) {
    var sec = security();
    if (modalId === "security-two-factor-authentication") {
      var toggle = el("2fa-activate");
      if (toggle) toggle.checked = sec.twoFactorEnabled !== false;
    }
    if (modalId === "security-active-sessions") {
      pruneRemoved("active-sessions-list", sec.removedSessions);
    }
    if (modalId === "security-trusted-devices") {
      pruneRemoved("trusted-devices-list", sec.removedTrustedDevices);
    }
    if (modalId === "security-account-recovery") {
      var recovery = sec.recovery || {};
      if (recovery.type && el("recovery-type")) el("recovery-type").value = recovery.type;
      if (recovery.email !== undefined && el("recovery-email")) el("recovery-email").value = recovery.email;
      if (recovery.phone !== undefined && el("recovery-phone")) el("recovery-phone").value = recovery.phone;
      var notify = el("recovery-email-notify");
      if (notify && typeof recovery.notify === "boolean") {
        notify.checked = recovery.notify;
        var label = el("recovery-email-notify-label");
        if (label) label.textContent = notify.checked ? "ON" : "OFF";
      }
      var output = el("recovery-codes-output");
      if (output && sec.recoveryCodes && sec.recoveryCodes.generatedAt) {
        output.classList.remove("hidden");
        output.innerHTML = "";
        var p = document.createElement("p");
        p.className = "text-base text-gray-600";
        p.textContent =
          sec.recoveryCodes.count + " recovery codes were generated on " +
          new Date(sec.recoveryCodes.generatedAt).toLocaleDateString() +
          " and are stored hashed in this browser. They cannot be shown again — generate a new set to replace them.";
        output.appendChild(p);
      }
    }
  }

  document.addEventListener("click", (e) => {
    var trigger = e.target && e.target.closest
      ? e.target.closest("[data-modal-open]")
      : null;
    if (!trigger) return;
    var modalId = trigger.getAttribute("data-modal-open");
    // site.js injects the markup synchronously in this dispatch.
    setTimeout(() => hydrateModal(modalId), 0);
  });

  /* ---------- Two-factor preference ---------- */
  document.addEventListener("change", (e) => {
    if (!e.target || e.target.id !== "2fa-activate") return;
    saveSecurity({ twoFactorEnabled: e.target.checked, twoFactorUpdatedAt: Date.now() });
    paintTwoFactorStatus();
    showStatus(e.target.checked
      ? "Two-factor preference saved in this browser. Sign-in verification is not active yet."
      : "Two-factor authentication preference turned off — saved in this browser.");
  });

  document.addEventListener("click", (e) => {
    var enable = e.target && e.target.closest ? e.target.closest("[id=\"2fa-enable\"]") : null;
    if (!enable) return;
    e.preventDefault();
    var code = el("2fa-code");
    var value = code ? code.value.trim() : "";
    var note = el("2fa-status-note");
    if (!note) {
      note = document.createElement("p");
      note.id = "2fa-status-note";
      note.className = "mt-4 text-base font-semibold text-brand";
      note.setAttribute("role", "status");
      enable.parentElement.insertAdjacentElement("afterend", note);
    }
    if (value && !/^\d{6}$/.test(value)) {
      note.textContent = "Enter the 6-digit code from your authenticator app, or leave it blank to just save the preference.";
      if (code) code.focus();
      return;
    }
    var toggle = el("2fa-activate");
    if (toggle) toggle.checked = true;
    saveSecurity({ twoFactorEnabled: true, twoFactorUpdatedAt: Date.now() });
    paintTwoFactorStatus();
    note.textContent = "Two-factor preference saved in this browser. Sign-in verification is not active yet, so the code was not verified — enrollment will be connected with the server app.";
    showStatus("Two-factor preference saved in this browser. Sign-in verification is not active yet.");
  });

  /* ---------- Remove a session / trusted device (persisted) ---------- */
  document.addEventListener("click", (e) => {
    var remove = e.target && e.target.closest
      ? e.target.closest(".session-remove")
      : null;
    if (!remove || !remove.closest("#modal-root")) return;
    var row = remove.closest(".session-row");
    if (!row) return;
    var list = row.parentElement;
    var key = rowKey(row);
    var sec = security();
    if (list && list.id === "trusted-devices-list") {
      var devices = (sec.removedTrustedDevices || []).slice();
      if (devices.indexOf(key) === -1) devices.push(key);
      saveSecurity({ removedTrustedDevices: devices });
    } else {
      var sessions = (sec.removedSessions || []).slice();
      if (sessions.indexOf(key) === -1) sessions.push(key);
      saveSecurity({ removedSessions: sessions });
    }
    row.remove();
    if (list && !list.querySelector(".session-row")) {
      var empty = document.createElement("p");
      empty.className = "session-empty px-4 py-8 text-center text-lg text-gray-500";
      empty.textContent = "No sessions to show.";
      list.appendChild(empty);
    } else {
      restripe(list);
    }
  });

  /* ---------- Account recovery ---------- */
  document.addEventListener("change", (e) => {
    if (!e.target || e.target.id !== "recovery-email-notify") return;
    var label = el("recovery-email-notify-label");
    if (label) label.textContent = e.target.checked ? "ON" : "OFF";
  });

  function recoveryNote(message) {
    var output = el("recovery-codes-output");
    if (!output) return;
    output.classList.remove("hidden");
    output.innerHTML = "";
    var p = document.createElement("p");
    p.className = "text-base font-semibold text-brand";
    p.textContent = message;
    output.appendChild(p);
  }

  document.addEventListener("click", (e) => {
    var generate = e.target && e.target.closest
      ? e.target.closest("#recovery-generate")
      : null;
    if (!generate) return;
    e.preventDefault();
    if (!accounts) return;
    var alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    function group() {
      var hex = accounts.randomHex(4);
      var out = "";
      for (var i = 0; i < 4; i++) {
        out += alphabet[parseInt(hex.substr(i * 2, 2), 16) % alphabet.length];
      }
      return out;
    }
    var codes = [];
    for (var i = 0; i < 8; i++) codes.push(group() + "-" + group() + "-" + group());
    var salt = accounts.randomHex(16);
    saveSecurity({
      recoveryCodes: {
        salt: salt,
        hashes: codes.map(function (code) { return accounts.hashSecret(salt, code); }),
        count: codes.length,
        generatedAt: Date.now()
      }
    });
    var output = el("recovery-codes-output");
    if (output) {
      output.classList.remove("hidden");
      output.innerHTML = "";
      var intro = document.createElement("p");
      intro.className = "text-base font-semibold text-gray-700";
      intro.textContent = "Save these recovery codes somewhere safe — they are shown once, stored only as hashes in this browser, and generating a new set invalidates these:";
      output.appendChild(intro);
      var list = document.createElement("ul");
      list.id = "recovery-codes-list";
      list.className = "mt-2 grid grid-cols-2 gap-1 font-mono text-base text-gray-800";
      codes.forEach(function (code) {
        var li = document.createElement("li");
        li.textContent = code;
        list.appendChild(li);
      });
      output.appendChild(list);
    }
  });

  document.addEventListener("click", (e) => {
    var save = e.target && e.target.closest ? e.target.closest("#recovery-save") : null;
    if (!save) return;
    e.preventDefault();
    var email = el("recovery-email") ? el("recovery-email").value.trim() : "";
    var phone = el("recovery-phone") ? el("recovery-phone").value.trim() : "";
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      recoveryNote("Enter a valid recovery email address, or leave it blank.");
      el("recovery-email").focus();
      return;
    }
    if (phone && !/^[+()\-. \d]{7,}$/.test(phone)) {
      recoveryNote("Enter a valid recovery phone number, or leave it blank.");
      el("recovery-phone").focus();
      return;
    }
    saveSecurity({
      recovery: {
        type: el("recovery-type") ? el("recovery-type").value : "",
        email: email,
        phone: phone,
        notify: el("recovery-email-notify") ? el("recovery-email-notify").checked : true,
        updatedAt: Date.now()
      }
    });
    if (window.TownhallModals) window.TownhallModals.close();
    showStatus("Account recovery options saved in this browser. Recovery by e-mail or SMS is not active until mail and messaging are connected.");
  });

  /* ---------- Login History search ---------- */
  document.addEventListener("input", (e) => {
    if (!e.target || e.target.id !== "lh-search") return;
    var query = e.target.value.trim().toLowerCase();
    document.querySelectorAll("#lh-list .lh-row").forEach((row) => {
      var haystack = (row.textContent || "").toLowerCase();
      row.classList.toggle("hidden", query !== "" && !haystack.includes(query));
    });
  });

  /* ---------- Login History pagination (placeholder re-render) ---------- */
  document.addEventListener("click", (e) => {
    var pageBtn = e.target && e.target.closest
      ? e.target.closest(".pagination .page-btn")
      : null;
    if (!pageBtn || !pageBtn.closest("#modal-root")) return;
    var nav = pageBtn.closest(".pagination");
    var list = el("lh-list");
    var pageBtns = Array.from(nav.querySelectorAll("[data-page]"));
    var currentEl = nav.querySelector('[aria-current="page"]');
    var current = currentEl ? Number(currentEl.dataset.page) || 1 : 1;
    var total = pageBtns.length || 4;
    var page = pageBtn.hasAttribute("data-page-next")
      ? (current % total) + 1
      : Number(pageBtn.dataset.page);
    pageBtns.forEach((btn) => {
      var isActive = Number(btn.dataset.page) === page;
      btn.classList.toggle("border-[#155282]", isActive);
      btn.classList.toggle("bg-[#155282]", isActive);
      btn.classList.toggle("font-semibold", isActive);
      btn.classList.toggle("text-white", isActive);
      btn.classList.toggle("border-gray-400", !isActive);
      btn.classList.toggle("bg-white", !isActive);
      btn.classList.toggle("text-black", !isActive);
      if (isActive) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });
    if (list && list.firstElementChild) {
      list.appendChild(list.firstElementChild); // placeholder re-render
      list.classList.remove("slide-in-right");
      void list.offsetWidth;
      list.classList.add("slide-in-right");
      restripe(list);
    }
  });
});
