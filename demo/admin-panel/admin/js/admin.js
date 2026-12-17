/* TownHall Admin Dashboard — front-end behaviour.
   Vanilla JS, no dependencies (Chart.js is optional and guarded).
   All actions update the page in place. */
(function () {
  "use strict";

  /* ------------------------------------------------------------------ */
  /* Toasts                                                              */
  /* ------------------------------------------------------------------ */

  function toastContainer() {
    var box = document.getElementById("admin-toasts");
    if (!box) {
      box = document.createElement("div");
      box.id = "admin-toasts";
      box.className =
        "pointer-events-none fixed bottom-4 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2";
      box.setAttribute("aria-live", "polite");
      document.body.appendChild(box);
    }
    return box;
  }

  window.adminToast = function (message) {
    recordAdminAction(message);
    var toast = document.createElement("div");
    toast.className =
      "admin-toast pointer-events-auto flex items-start gap-2.5 rounded-xl bg-navy px-4 py-3 text-sm font-medium text-white shadow-lg";
    toast.setAttribute("role", "status");

    var dot = document.createElement("span");
    dot.className = "mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent";
    dot.setAttribute("aria-hidden", "true");

    var text = document.createElement("span");
    text.textContent = message;

    toast.appendChild(dot);
    toast.appendChild(text);
    toastContainer().appendChild(toast);

    window.setTimeout(function () {
      toast.classList.add("is-leaving");
      window.setTimeout(function () {
        toast.remove();
      }, 260);
    }, 3400);
  };


  /* ------------------------------------------------------------------ */
  /* Recent admin actions (audit log) + topbar bell dropdown             */
  /*                                                                     */
  /* The topbar bell used to link to the public notifications page. It  */
  /* now opens a dropdown of recent admin actions instead, on every     */
  /* admin page (the sidebar Notifications link is untouched). Actions  */
  /* are recorded going forward from adminToast messages — every admin  */
  /* action already toasts its result — into localStorage, newest       */
  /* first, capped at 20. On first run (no stored log) it is seeded     */
  /* with the sample entries from Security & Audit, matching the        */
  /* site's sample-data pattern; an explicitly emptied log stays empty. */
  /* The badge dot shows while there are actions newer than the last    */
  /* time the dropdown was opened.                                      */
  /* ------------------------------------------------------------------ */

  var AUDIT_KEY = "townhall.adminAuditLog.v1";
  var AUDIT_SEEN_KEY = "townhall.adminAuditSeen.v1";
  var AUDIT_CAP = 20;
  var bellButton = null;
  var bellDropdown = null;
  var bellBadge = null;

  function auditEntries() {
    var raw = null;
    try { raw = window.localStorage.getItem(AUDIT_KEY); } catch (e) { /* storage unavailable */ }
    if (raw === null) {
      var seeded = [
        { message: "Brian Modansky enabled two-factor requirement for admins", at: new Date(2026, 11, 11, 9, 42).getTime() },
        { message: "Sarah Lindqvist approved petition \u201CUpgrade RAM on all servers\u201D", at: new Date(2026, 11, 11, 9, 15).getTime() },
        { message: "Marcus Webb removed a flagged comment", at: new Date(2026, 11, 11, 8, 3).getTime() },
        { message: "Brian Modansky promoted Emily Chen to Board Member", at: new Date(2026, 11, 10, 16, 20).getTime() }
      ];
      try { window.localStorage.setItem(AUDIT_KEY, JSON.stringify(seeded)); } catch (e) { /* ignore */ }
      return seeded;
    }
    try {
      var list = JSON.parse(raw);
      if (!Array.isArray(list)) return [];
      return list.filter(function (e) { return e && e.message && e.at; });
    } catch (e) {
      return [];
    }
  }
  function auditSeenAt() {
    try { return Number(window.localStorage.getItem(AUDIT_SEEN_KEY)) || 0; } catch (e) { return 0; }
  }
  function updateBellBadge() {
    if (!bellBadge) return;
    var seen = auditSeenAt();
    var unseen = auditEntries().some(function (e) { return e.at > seen; });
    bellBadge.classList.toggle("hidden", !unseen);
  }
  function relativeTime(at) {
    var diff = Date.now() - at;
    if (diff < 60000) return "Just now";
    var mins = Math.floor(diff / 60000);
    if (mins < 60) return mins + (mins === 1 ? " minute ago" : " minutes ago");
    var hours = Math.floor(mins / 60);
    if (hours < 24) return hours + (hours === 1 ? " hour ago" : " hours ago");
    var days = Math.floor(hours / 24);
    if (days < 7) return days + (days === 1 ? " day ago" : " days ago");
    return new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  function renderBellDropdown() {
    if (!bellDropdown) return;
    var entries = auditEntries();
    var list = bellDropdown.querySelector("[data-audit-list]");
    list.innerHTML = "";
    if (!entries.length) {
      var empty = document.createElement("li");
      empty.className = "px-4 py-3 text-sm text-slate-500";
      empty.textContent = "No admin actions recorded yet. Actions you take in the admin panel will appear here.";
      list.appendChild(empty);
      return;
    }
    entries.forEach(function (entry) {
      var li = document.createElement("li");
      li.className = "px-4 py-3";
      var msg = document.createElement("p");
      msg.className = "text-sm text-slate-800";
      msg.style.cssText = "overflow-wrap:anywhere;line-height:1.35";
      msg.textContent = entry.message;
      var when = document.createElement("p");
      when.className = "mt-1 text-xs text-slate-500";
      when.textContent = relativeTime(entry.at);
      when.title = new Date(entry.at).toLocaleString("en-US", {
        month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit"
      });
      li.appendChild(msg);
      li.appendChild(when);
      list.appendChild(li);
    });
  }
  function setBellOpen(open) {
    if (!bellButton || !bellDropdown) return;
    bellDropdown.classList.toggle("hidden", !open);
    bellButton.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      renderBellDropdown();
      try { window.localStorage.setItem(AUDIT_SEEN_KEY, String(Date.now())); } catch (e) { /* ignore */ }
      updateBellBadge();
    }
  }
  function bellIsOpen() {
    return !!bellDropdown && !bellDropdown.classList.contains("hidden");
  }
  /* Validation/error toasts are not actions; everything else an admin
     does already toasts its result, so the toast is the audit entry. */
  function recordAdminAction(message) {
    var text = String(message || "").trim();
    if (!text || /^(please|type|could not|cannot|no \w+ selected)/i.test(text)) return;
    var entries = auditEntries();
    if (entries.length && entries[0].message === text && Date.now() - entries[0].at < 2000) return;
    entries.unshift({ message: text, at: Date.now() });
    entries = entries.slice(0, AUDIT_CAP);
    try { window.localStorage.setItem(AUDIT_KEY, JSON.stringify(entries)); } catch (e) { /* ignore */ }
    if (bellIsOpen()) {
      renderBellDropdown();
      try { window.localStorage.setItem(AUDIT_SEEN_KEY, String(Date.now())); } catch (e) { /* ignore */ }
    }
    updateBellBadge();
  }
  window.adminAuditLog = { record: recordAdminAction, entries: auditEntries };

  (function initBell() {
    var bell = document.querySelector('a[aria-label="Notifications"][href="../notifications.html"]');
    if (!bell) return;
    var wrap = document.createElement("div");
    wrap.className = "relative shrink-0";
    bellButton = document.createElement("button");
    bellButton.type = "button";
    bellButton.className = bell.className;
    bellButton.setAttribute("aria-label", "Recent admin actions");
    bellButton.setAttribute("aria-haspopup", "true");
    bellButton.setAttribute("aria-expanded", "false");
    bellButton.innerHTML = bell.innerHTML;
    bellBadge = bellButton.querySelector("span");
    if (!bellBadge) {
      bellBadge = document.createElement("span");
      bellBadge.className = "absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent";
      bellButton.appendChild(bellBadge);
    }
    bellBadge.setAttribute("data-audit-badge", "");
    bellBadge.setAttribute("aria-hidden", "true");

    bellDropdown = document.createElement("div");
    bellDropdown.className = "absolute z-50 hidden rounded-xl border border-slate-200 bg-white shadow-xl";
    bellDropdown.style.cssText = "top:calc(100% + 0.5rem);right:0;width:20rem;max-width:calc(100vw - 2rem)";
    bellDropdown.setAttribute("role", "region");
    bellDropdown.setAttribute("aria-label", "Recent admin actions");
    bellDropdown.innerHTML =
      '<div class="flex items-center gap-3 border-b border-slate-200 px-4 py-3">'
      + '<h2 class="flex-1 text-sm font-semibold text-slate-900">Recent admin actions</h2>'
      + '<a href="security.html" class="text-xs font-semibold text-brand">View audit log</a></div>'
      + '<ul data-audit-list class="divide-y divide-slate-100" style="max-height:24rem;overflow-y:auto"></ul>'
      + '<p class="border-t border-slate-200 px-4 py-2 text-xs text-slate-500">Recorded in this browser as you work in the admin panel.</p>';

    wrap.appendChild(bellButton);
    wrap.appendChild(bellDropdown);
    bell.parentNode.replaceChild(wrap, bell);

    bellButton.addEventListener("click", function (event) {
      event.stopPropagation();
      if (userIsOpen()) setUserOpen(false);
      setBellOpen(!bellIsOpen());
    });
    bellDropdown.addEventListener("click", function (event) { event.stopPropagation(); });
    document.addEventListener("click", function () { if (bellIsOpen()) setBellOpen(false); });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && bellIsOpen()) {
        setBellOpen(false);
        bellButton.focus();
      }
    });
    updateBellBadge();
  })();


  /* ------------------------------------------------------------------ */
  /* Topbar user menu + log out                                          */
  /*                                                                     */
  /* The Brian name/avatar in the topbar becomes a dropdown with a      */
  /* Log out option, on every admin page. Admin sign-in is a front-end  */
  /* demo (admin/login.html + admin/js/admin-login.js) that sets the    */
  /* localStorage flag townhall.adminSession.v1; log out clears it and  */
  /* defensively clears any other session/login/auth/token/user keys    */
  /* from local + session storage — site data keys (meetings, blog,     */
  /* audit log, …) are kept — records the action in the audit log, and  */
  /* redirects to the admin login page (login.html?signed-out=1).       */
  /* ------------------------------------------------------------------ */

  var userButton = null;
  var userDropdown = null;

  function setUserOpen(open) {
    if (!userButton || !userDropdown) return;
    userDropdown.classList.toggle("hidden", !open);
    userButton.setAttribute("aria-expanded", open ? "true" : "false");
  }
  function userIsOpen() {
    return !!userDropdown && !userDropdown.classList.contains("hidden");
  }
  function logOut() {
    recordAdminAction("Brian logged out");
    var sessionKey = /(session|login|auth|token|currentuser|(^|[._-])user([._-]|$))/i;
    [window.localStorage, window.sessionStorage].forEach(function (storage) {
      try {
        Object.keys(storage).forEach(function (key) {
          if (sessionKey.test(key)) storage.removeItem(key);
        });
      } catch (e) { /* storage unavailable */ }
    });
    window.location.href = "login.html?signed-out=1";
  }

  (function initUserMenu() {
    var avatar = document.querySelector('header img[alt="Brian"]');
    if (!avatar) return;
    var container = avatar.parentNode;
    var nameEl = container.querySelector("span");
    var name = nameEl ? nameEl.textContent.trim() : "Brian";

    var wrap = document.createElement("div");
    wrap.className = "relative shrink-0";
    userButton = document.createElement("button");
    userButton.type = "button";
    userButton.className = "flex items-center gap-2 rounded-full hover:bg-slate-100";
    userButton.style.cssText = "padding:0.25rem 0.5rem 0.25rem 0.25rem";
    userButton.setAttribute("aria-label", "Account menu for " + name);
    userButton.setAttribute("aria-haspopup", "menu");
    userButton.setAttribute("aria-expanded", "false");
    userButton.appendChild(avatar);
    if (nameEl) userButton.appendChild(nameEl);
    var chevron = document.createElement("span");
    chevron.setAttribute("aria-hidden", "true");
    chevron.className = "text-slate-500";
    chevron.innerHTML = '<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" /></svg>';
    userButton.appendChild(chevron);

    userDropdown = document.createElement("div");
    userDropdown.className = "absolute z-50 hidden rounded-xl border border-slate-200 bg-white shadow-xl";
    userDropdown.style.cssText = "top:calc(100% + 0.5rem);right:0;width:14rem;max-width:calc(100vw - 2rem)";
    userDropdown.setAttribute("role", "menu");
    userDropdown.setAttribute("aria-label", "Account");
    userDropdown.innerHTML =
      '<div class="border-b border-slate-200 px-4 py-3">'
      + '<p class="text-sm font-semibold text-slate-900"></p>'
      + '<p class="text-xs text-slate-500">TownHall admin</p></div>'
      + '<button type="button" role="menuitem" data-log-out class="block w-full px-4 py-3 text-left text-sm font-medium text-slate-800">Log out</button>';
    userDropdown.querySelector("p").textContent = name;

    wrap.appendChild(userButton);
    wrap.appendChild(userDropdown);
    container.parentNode.replaceChild(wrap, container);

    userButton.addEventListener("click", function (event) {
      event.stopPropagation();
      if (bellIsOpen()) setBellOpen(false);
      setUserOpen(!userIsOpen());
    });
    userDropdown.addEventListener("click", function (event) { event.stopPropagation(); });
    userDropdown.querySelector("[data-log-out]").addEventListener("click", logOut);
    document.addEventListener("click", function () { if (userIsOpen()) setUserOpen(false); });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && userIsOpen()) {
        setUserOpen(false);
        userButton.focus();
      }
    });
  })();

  /* ------------------------------------------------------------------ */
  /* Mobile sidebar                                                      */
  /* ------------------------------------------------------------------ */

  var sidebar = document.getElementById("admin-sidebar");
  var overlay = document.getElementById("admin-overlay");

  function setSidebar(open) {
    if (!sidebar) return;
    sidebar.classList.toggle("-translate-x-full", !open);
    sidebar.classList.toggle("translate-x-0", open);
    if (overlay) overlay.classList.toggle("hidden", !open);
    document.querySelectorAll("[data-admin-menu-btn]").forEach(function (btn) {
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  function sidebarIsOpen() {
    return !!sidebar && !sidebar.classList.contains("-translate-x-full");
  }

  document.querySelectorAll("[data-admin-menu-btn]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setSidebar(!sidebarIsOpen());
    });
  });

  if (overlay) {
    overlay.addEventListener("click", function () {
      setSidebar(false);
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && sidebarIsOpen()) setSidebar(false);
  });

  /* ------------------------------------------------------------------ */
  /* Table search + status filter (they compose)                         */
  /*                                                                     */
  /*   <input  data-table-search="#members-table">                       */
  /*   <select data-status-filter="#members-table">                      */
  /*     <option value="all">All statuses</option> ...                   */
  /*   Rows carry data-status="active" etc.                              */
  /* ------------------------------------------------------------------ */

  function slugify(value) {
    return String(value || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function applyTableFilters(table) {
    if (!table) return;
    var selector = "#" + table.id;
    var search = document.querySelector(
      '[data-table-search="' + selector + '"]'
    );
    var filter = document.querySelector(
      '[data-status-filter="' + selector + '"]'
    );
    var query = search ? search.value.trim().toLowerCase() : "";
    var status = filter ? slugify(filter.value) : "all";

    table.querySelectorAll("tbody tr").forEach(function (row) {
      var matchesSearch =
        !query || row.textContent.toLowerCase().indexOf(query) !== -1;
      var matchesStatus =
        status === "all" || slugify(row.getAttribute("data-status")) === status;
      row.hidden = !(matchesSearch && matchesStatus);
    });
  }

  document.querySelectorAll("[data-table-search]").forEach(function (input) {
    var table = document.querySelector(input.getAttribute("data-table-search"));
    input.addEventListener("input", function () {
      applyTableFilters(table);
    });
  });

  document.querySelectorAll("[data-status-filter]").forEach(function (select) {
    var table = document.querySelector(
      select.getAttribute("data-status-filter")
    );
    select.addEventListener("change", function () {
      applyTableFilters(table);
    });
  });

  /* ------------------------------------------------------------------ */
  /* Row actions                                                         */
  /*                                                                     */
  /*   <button data-action="approve" data-target-status="Approved">      */
  /* Updates the row's .status-pill + data-status, then toasts.          */
  /* Works in table rows and in list items carrying data-status.         */
  /* ------------------------------------------------------------------ */

  var STATUS_STYLES = {
    approved: "bg-emerald-100 text-emerald-700",
    active: "bg-emerald-100 text-emerald-700",
    published: "bg-emerald-100 text-emerald-700",
    resolved: "bg-emerald-100 text-emerald-700",
    completed: "bg-emerald-100 text-emerald-700",
    passed: "bg-brand/10 text-brand-dark",
    live: "bg-emerald-100 text-emerald-700",
    open: "bg-emerald-100 text-emerald-700",
    pending: "bg-amber-100 text-amber-700",
    "pending-review": "bg-amber-100 text-amber-700",
    "in-review": "bg-amber-100 text-amber-700",
    review: "bg-amber-100 text-amber-700",
    flagged: "bg-amber-100 text-amber-700",
    "in-progress": "bg-sky-100 text-sky-700",
    scheduled: "bg-sky-100 text-sky-700",
    draft: "bg-slate-200 text-slate-600",
    closed: "bg-slate-200 text-slate-600",
    inactive: "bg-slate-200 text-slate-600",
    archived: "bg-slate-200 text-slate-600",
    rejected: "bg-red-100 text-red-700",
    removed: "bg-red-100 text-red-700",
    suspended: "bg-red-100 text-red-700",
    spam: "bg-red-100 text-red-700"
  };

  var ALL_STATUS_CLASSES = Object.keys(STATUS_STYLES)
    .map(function (key) {
      return STATUS_STYLES[key];
    })
    .join(" ")
    .split(" ")
    .filter(function (cls, index, arr) {
      return arr.indexOf(cls) === index;
    });

  function titleCase(value) {
    return String(value || "")
      .replace(/[-_]+/g, " ")
      .replace(/\w\S*/g, function (word) {
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      });
  }


  /* Reports & Analytics: Print button beside Export CSV/PDF.
     Opens a print window with the stat cards, chart images and top
     petitions only (not the sidebar/topbar). */
  function printReport() {
    var esc = function (v) {
      return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    };
    var stats = Array.prototype.map.call(
      document.querySelectorAll("main section .text-3xl"),
      function (valueEl) {
        var card = valueEl.closest("div");
        while (card && !/rounded-xl/.test(card.className || "")) card = card.parentElement;
        var ps = card ? card.querySelectorAll("p") : [];
        return {
          label: ps[0] ? ps[0].textContent.trim() : "",
          value: valueEl.textContent.trim(),
          sub: ps.length > 2 ? ps[ps.length - 1].textContent.trim() : ""
        };
      });
    var chartImg = function (id, title) {
      var canvas = document.getElementById(id);
      if (!canvas) return "";
      var src = "";
      try { src = canvas.toDataURL("image/png"); } catch (e) { src = ""; }
      return "<h2>" + esc(title) + "</h2>" +
        (src ? '<img alt="' + esc(title) + ' chart" src="' + src + '">' : "<p>Chart unavailable.</p>");
    };
    var top = Array.prototype.map.call(
      document.querySelectorAll("main ol li"),
      function (li) { return "<li>" + esc(li.textContent.replace(/\s+/g, " ").trim()) + "</li>"; }
    ).join("");
    var win = window.open("", "_blank");
    if (!win) { window.adminToast("Print window was blocked — allow pop-ups to print the report"); return; }
    win.document.write(
      "<!DOCTYPE html><html><head><meta charset=\"utf-8\"><title>Reports &amp; Analytics — TownHall</title>" +
      "<style>body{font-family:system-ui,sans-serif;color:#0d1b2e;margin:32px}h1{font-size:22px}" +
      "h2{font-size:16px;margin:24px 0 8px}.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}" +
      ".stat{border:1px solid #e2e8f0;border-radius:10px;padding:12px}.stat p{margin:2px 0}" +
      ".label{font-size:11px;font-weight:600;text-transform:uppercase;color:#64748b}" +
      ".value{font-size:24px;font-weight:700}.sub{font-size:12px;color:#64748b}" +
      "img{max-width:100%}li{margin:6px 0}</style></head><body>" +
      "<h1>Reports &amp; Analytics</h1><p class=\"sub\">Printed " +
      esc(new Date().toLocaleString()) + "</p>" +
      '<div class="stats">' + stats.map(function (s) {
        return '<div class="stat"><p class="label">' + esc(s.label) +
          '</p><p class="value">' + esc(s.value) + '</p><p class="sub">' +
          esc(s.sub) + "</p></div>";
      }).join("") + "</div>" +
      chartImg("chart-reports-activity", "Petition Activity") +
      chartImg("chart-reports-doughnut", "Projects by Status") +
      "<h2>Top Petitions</h2><ol>" + top + "</ol>" +
      "</body></html>");
    win.document.close();
    win.focus();
    window.setTimeout(function () { win.print(); }, 250);
  }
  document.querySelectorAll('[data-action="print-report"]').forEach(function (button) {
    button.addEventListener("click", printReport);
  });


  /* Live in-place update: recount stat cards from row statuses and
     refresh row action buttons after any status change, so the new
     status/counts show immediately without refreshing the screen. */
  var STAT_LABEL_STATUS = {
    active: "active", "pending-review": "pending-review", pending: "pending",
    passed: "passed", flagged: "flagged", published: "published",
    draft: "draft", drafts: "draft", scheduled: "scheduled",
    suspended: "suspended", approved: "approved", removed: "removed",
    completed: "completed", "in-progress": "in-progress",
    archived: "archived", closed: "closed", rejected: "rejected",
    "in-review": "in-review", resolved: "resolved", open: "open"
  };
  window.adminRecountStats = function () {
    var rows = document.querySelectorAll("main tbody tr[data-status], main li[data-status]");
    if (!rows.length) return;
    var counts = {};
    rows.forEach(function (r) {
      var st = slugify(r.getAttribute("data-status"));
      counts[st] = (counts[st] || 0) + 1;
    });
    document.querySelectorAll("main p.text-3xl").forEach(function (valueEl) {
      var card = valueEl.closest("div");
      while (card && !/rounded-xl/.test(card.className || "")) card = card.parentElement;
      var labelEl = card && card.querySelector("p.uppercase");
      if (!labelEl) return;
      var clone = labelEl.cloneNode(true);
      clone.querySelectorAll(".tip-wrap").forEach(function (el) { el.remove(); });
      var key = STAT_LABEL_STATUS[slugify(clone.textContent)];
      if (key) valueEl.textContent = String(counts[key] || 0);
    });
  };
  window.adminLiveStatus = function (row, status) {
    if (!row) return;
    row.querySelectorAll("[data-action][data-target-status]").forEach(function (b) {
      var match = slugify(b.getAttribute("data-target-status")) === slugify(status);
      if (match) { b.setAttribute("data-live-hidden", "1"); b.classList.add("hidden"); }
      else if (b.hasAttribute("data-live-hidden")) { b.removeAttribute("data-live-hidden"); b.classList.remove("hidden"); }
    });
    window.adminRecountStats();
    var table = row.closest("table");
    if (table && table.id) applyTableFilters(table);
  };

  document.querySelectorAll("[data-action]").forEach(function (button) {
    button.addEventListener("click", function () {
      if (button.getAttribute("data-action") === "print-report") return;
      var target = button.getAttribute("data-target-status");
      var row = button.closest("tr, li, [data-status]");
      var label =
        button.getAttribute("data-action-label") ||
        (row && row.getAttribute("data-label")) ||
        "";

      if (target && row) {
        row.setAttribute("data-status", slugify(target));
        var pill = row.querySelector(".status-pill");
        if (pill) {
          pill.textContent = titleCase(target);
          ALL_STATUS_CLASSES.forEach(function (cls) {
            pill.classList.remove(cls);
          });
          (STATUS_STYLES[slugify(target)] || "bg-slate-200 text-slate-600")
            .split(" ")
            .forEach(function (cls) {
              pill.classList.add(cls);
            });
        }
        /* Live update: buttons, stat counts and filter, in place. */
        window.adminLiveStatus(row, slugify(target));
      }

      var message = button.getAttribute("data-toast");
      if (!message) {
        message =
          (label ? label + " — " : "") +
          (target
            ? "status set to " + titleCase(target) + ""
            : "done");
      }
      window.adminToast(message);
    });
  });

  /* ------------------------------------------------------------------ */
  /* Toggle switches                                                     */
  /*   <button role="switch" aria-checked="false" data-toggle ...>       */
  /* ------------------------------------------------------------------ */

  document.querySelectorAll("[data-toggle]").forEach(function (toggle) {
    toggle.addEventListener("click", function () {
      var on = toggle.getAttribute("aria-checked") !== "true";
      /* aria-checked alone drives the visual state (admin.css). Do not
         toggle bg or translate-x classes here: Tailwind v4 translate-x
         uses the CSS `translate` property, which stacks with the knob's
         transform and pushed the on-knob out of the track. */
      toggle.setAttribute("aria-checked", on ? "true" : "false");

      var name =
        toggle.getAttribute("data-toggle-label") ||
        toggle.getAttribute("aria-label") ||
        "Setting";
      window.adminRecountStats();
      window.adminToast(name + " turned " + (on ? "on" : "off") + "");
    });
  });

  /* ------------------------------------------------------------------ */
  /* Blue "?" help tooltips                                              */
  /*                                                                     */
  /*   <span class="tip-wrap">                                           */
  /*     <button type="button" class="tip-btn" aria-expanded="false"     */
  /*             aria-describedby="tip-…" aria-label="About …">?</button>*/
  /*     <span class="tip-bubble" id="tip-…" role="tooltip" hidden>…     */
  /*   </span>                                                           */
  /* Hover or keyboard focus opens; click/tap pins it open (click again, */
  /* Escape, blur, or a click outside dismisses). One open at a time.    */
  /* The bubble is position:fixed and clamped inside the viewport, so   */
  /* it is never clipped by table scrollers and sits above modals.       */
  /* ------------------------------------------------------------------ */

  var tipCounter = 0;
  var openTipBtn = null;
  var openTipPinned = false;

  function tipBubble(btn) {
    var wrap = btn.closest(".tip-wrap");
    return wrap ? wrap.querySelector(".tip-bubble") : null;
  }

  function positionTip(btn) {
    var bubble = tipBubble(btn);
    if (!bubble || bubble.hidden) return;
    var rect = btn.getBoundingClientRect();
    var margin = 12;
    var width = bubble.offsetWidth;
    var height = bubble.offsetHeight;
    var left = Math.min(
      Math.max(rect.left + rect.width / 2 - width / 2, margin),
      Math.max(margin, window.innerWidth - width - margin)
    );
    var top = rect.bottom + 8;
    if (top + height > window.innerHeight - margin) {
      top = Math.max(margin, rect.top - height - 8);
    }
    bubble.style.left = left + "px";
    bubble.style.top = top + "px";
  }

  function closeTip() {
    if (!openTipBtn) return;
    var bubble = tipBubble(openTipBtn);
    if (bubble) bubble.hidden = true;
    openTipBtn.setAttribute("aria-expanded", "false");
    openTipBtn = null;
    openTipPinned = false;
  }

  function openTip(btn, pinned) {
    if (openTipBtn && openTipBtn !== btn) closeTip();
    var bubble = tipBubble(btn);
    if (!bubble) return;
    if (!bubble.id) {
      tipCounter += 1;
      bubble.id = "tip-auto-" + tipCounter;
    }
    bubble.setAttribute("role", "tooltip");
    btn.setAttribute("aria-describedby", bubble.id);
    bubble.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    openTipBtn = btn;
    openTipPinned = !!pinned;
    positionTip(btn);
  }

  function tipBtnOf(target) {
    return target && target.closest ? target.closest(".tip-btn") : null;
  }

  document.addEventListener("mouseover", function (event) {
    var btn = tipBtnOf(event.target);
    if (btn && openTipBtn !== btn) openTip(btn, false);
  });

  document.addEventListener("mouseout", function (event) {
    var btn = tipBtnOf(event.target);
    if (!btn || openTipBtn !== btn || openTipPinned) return;
    var wrap = btn.closest(".tip-wrap");
    if (wrap && !wrap.contains(event.relatedTarget)) closeTip();
  });

  document.addEventListener("focusin", function (event) {
    var btn = tipBtnOf(event.target);
    if (btn && openTipBtn !== btn) openTip(btn, false);
  });

  document.addEventListener("focusout", function (event) {
    var btn = tipBtnOf(event.target);
    if (!btn || openTipBtn !== btn) return;
    var wrap = btn.closest(".tip-wrap");
    if (wrap && !wrap.contains(event.relatedTarget)) closeTip();
  });

  document.addEventListener("click", function (event) {
    var btn = tipBtnOf(event.target);
    if (btn) {
      /* Inside a <label> a click would also focus the labelled field. */
      event.preventDefault();
      event.stopPropagation();
      if (openTipBtn === btn && openTipPinned) closeTip();
      else openTip(btn, true);
      return;
    }
    if (openTipBtn && !event.target.closest(".tip-wrap")) closeTip();
  });

  /* Capture, so Escape dismisses the tooltip before any modal/drawer. */
  document.addEventListener(
    "keydown",
    function (event) {
      if (event.key === "Escape" && openTipBtn) {
        event.stopPropagation();
        closeTip();
      }
    },
    true
  );

  window.addEventListener("resize", function () {
    if (openTipBtn) positionTip(openTipBtn);
  });
  document.addEventListener(
    "scroll",
    function () {
      if (openTipBtn) positionTip(openTipBtn);
    },
    true
  );

  /* The Next.js app injects the blog featured-image upload into the post
     form at runtime; give that field its tooltip when it appears. */
  function enhanceFeaturedImageTip() {
    var input = document.getElementById("post-image-input");
    if (!input || document.getElementById("tip-blog-featured-image")) return;
    var label = document.querySelector('label[for="post-image-input"]');
    if (!label) return;
    var wrap = document.createElement("span");
    wrap.className = "tip-wrap";
    wrap.innerHTML =
      '<button type="button" class="tip-btn" aria-expanded="false" ' +
      'aria-describedby="tip-blog-featured-image" ' +
      'aria-label="About the featured image upload">?</button>' +
      '<span class="tip-bubble" id="tip-blog-featured-image" role="tooltip" hidden>' +
      "Optional. JPG, PNG, GIF, WebP or AVIF, up to 5 MB (checked by file " +
      "content, not just the name). The image becomes the blog listing " +
      "thumbnail, the homepage hero slider image and thumbnail, and the " +
      "post page hero. Leave it empty when editing to keep the current image." +
      "</span>";
    label.appendChild(wrap);
  }
  enhanceFeaturedImageTip();
  if (window.MutationObserver) {
    new MutationObserver(enhanceFeaturedImageTip).observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  /* Voting categories: Delete under each entry, with confirmation.
     Petitions in the category move to the first other category
     (never deleted with it); the last category cannot be deleted.
     Persisted in localStorage; js/petition-store.js applies the
     reassignment to petitions. */
  var categoriesTable = document.getElementById("categories-table");
  if (categoriesTable) {
    var DELETED_CATEGORIES_KEY = "townhall.categoriesDeleted.v1";
    var CATEGORY_KEY = "townhall.petitionCategory.v1";
    var readJson = function (key, fallback) {
      try {
        var value = JSON.parse(window.localStorage.getItem(key) || "null");
        return value == null ? fallback : value;
      } catch (e) { return fallback; }
    };
    var writeJson = function (key, value) {
      try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
    };
    var categoryRows = function () {
      return Array.prototype.slice.call(categoriesTable.querySelectorAll("tbody tr"));
    };
    var rowCategoryName = function (row) {
      var el = row.querySelector(".category-name");
      return el ? el.textContent.trim() : "";
    };
    var goneCategories = readJson(DELETED_CATEGORIES_KEY, []);
    categoryRows().forEach(function (row) {
      if (goneCategories.indexOf(rowCategoryName(row)) !== -1) row.remove();
    });
    categoryRows().forEach(function (row) {
      var name = rowCategoryName(row);
      if (!name || row.querySelector("[data-category-delete]")) return;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mt-2 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50";
      btn.textContent = "Delete";
      btn.setAttribute("data-category-delete", "");
      btn.setAttribute("aria-label", "Delete " + name + " category");
      var nameEl = row.querySelector(".category-name");
      var cell = nameEl && nameEl.closest("td");
      if (cell) cell.appendChild(btn);
      btn.addEventListener("click", function () {
        var others = categoryRows().filter(function (r) { return r !== row; });
        var fallback = others.length ? rowCategoryName(others[0]) : "";
        var countCell = row.querySelectorAll("td")[2];
        var count = countCell ? parseInt(countCell.textContent.replace(/[^0-9]/g, ""), 10) || 0 : 0;
        if (count > 0 && !fallback) {
          window.adminToast("This is the last category; its petitions have nowhere to move. Create another category first.");
          return;
        }
        var message = 'Delete the "' + name + '" category?';
        if (count > 0) {
          message += " Its " + count + (count === 1 ? " petition" : " petitions") +
            ' will move to "' + fallback + '" (petitions are not deleted).';
        }
        if (!window.confirm(message)) return;
        if (window.TownhallPetitions && window.TownhallPetitions.deleteCategory) {
          window.TownhallPetitions.deleteCategory(name, fallback);
        } else {
          /* petition-store.js is not loaded on this page: record the
             deletion + reassignment for it to apply elsewhere. The
             petition slugs are resolved by the store on next load
             via the deleted-category list. */
          var gone = readJson(DELETED_CATEGORIES_KEY, []);
          if (gone.indexOf(name) === -1) gone.push(name);
          writeJson(DELETED_CATEGORIES_KEY, gone);
          var pending = readJson("townhall.categoryReassign.v1", {});
          pending[name] = fallback;
          writeJson("townhall.categoryReassign.v1", pending);
        }
        row.remove();
        window.adminToast('Category "' + name + '" deleted' +
          (count > 0 ? "; " + count + " petition(s) moved to " + fallback : ""));
      });
    });
  }


  /* ------------------------------------------------------------------ */
  /* Charts (Chart.js, vendored — only where the canvas exists)          */
  /* ------------------------------------------------------------------ */

  if (!window.Chart) return;

  var BRAND = "#2e7cc0";
  var BRAND_DARK = "#155282";
  var BRAND_DARKER = "#0e3a5c";
  var BRAND_LIGHT = "#6798c5";
  var NAVY = "#0d1b2e";
  var ACCENT = "#f59e0b";
  var PALETTE = [BRAND, ACCENT, BRAND_DARK, BRAND_LIGHT, NAVY, "#38bdf8", "#94a3b8", BRAND_DARKER];

  Chart.defaults.font.family =
    "'Poppins', ui-sans-serif, system-ui, sans-serif";
  Chart.defaults.color = "#64748b";

  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function legendBottom() {
    return {
      position: "bottom",
      labels: { boxWidth: 10, boxHeight: 10, padding: 14, usePointStyle: true }
    };
  }

  var votesCanvas = document.getElementById("chart-votes");
  if (votesCanvas) {
    new Chart(votesCanvas, {
      type: "line",
      data: {
        labels: MONTHS,
        datasets: [
          {
            label: "Votes cast",
            data: [412, 468, 521, 497, 563, 612, 588, 645, 701, 664, 728, 794],
            borderColor: BRAND,
            backgroundColor: "rgba(46, 124, 192, 0.12)",
            borderWidth: 2.5,
            pointBackgroundColor: BRAND,
            pointRadius: 3,
            tension: 0.35,
            fill: true
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false } },
          y: { beginAtZero: true, grid: { color: "rgba(148, 163, 184, 0.2)" } }
        }
      }
    });
  }

  var petitionsCanvas = document.getElementById("chart-petitions");
  if (petitionsCanvas) {
    new Chart(petitionsCanvas, {
      type: "doughnut",
      data: {
        labels: [
          "Featured",
          "Web Hosting",
          "Cyber Security",
          "Development",
          "AI",
          "Networking",
          "Coop",
          "Innovation"
        ],
        datasets: [
          {
            data: [9, 14, 7, 11, 6, 5, 8, 4],
            backgroundColor: PALETTE,
            borderColor: "#ffffff",
            borderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "62%",
        plugins: { legend: legendBottom() }
      }
    });
  }

  var membersCanvas = document.getElementById("chart-members");
  if (membersCanvas) {
    new Chart(membersCanvas, {
      type: "bar",
      data: {
        labels: MONTHS,
        datasets: [
          {
            label: "New members",
            data: [38, 44, 51, 47, 59, 66, 61, 72, 78, 69, 84, 91],
            backgroundColor: BRAND,
            hoverBackgroundColor: BRAND_DARK,
            borderRadius: 6,
            maxBarThickness: 28
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false } },
          y: { beginAtZero: true, grid: { color: "rgba(148, 163, 184, 0.2)" } }
        }
      }
    });
  }

  var reportsActivityCanvas = document.getElementById("chart-reports-activity");
  if (reportsActivityCanvas) {
    new Chart(reportsActivityCanvas, {
      type: "bar",
      data: {
        labels: MONTHS,
        datasets: [
          {
            label: "Created",
            data: [18, 22, 19, 25, 21, 27, 24, 29, 26, 31, 28, 33],
            backgroundColor: BRAND,
            borderRadius: 6,
            maxBarThickness: 22
          },
          {
            label: "Resolved",
            data: [15, 19, 20, 22, 20, 24, 23, 26, 25, 28, 27, 30],
            backgroundColor: ACCENT,
            borderRadius: 6,
            maxBarThickness: 22
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: legendBottom() },
        scales: {
          x: { grid: { display: false } },
          y: { beginAtZero: true, grid: { color: "rgba(148, 163, 184, 0.2)" } }
        }
      }
    });
  }

  var reportsDoughnutCanvas = document.getElementById("chart-reports-doughnut");
  if (reportsDoughnutCanvas) {
    new Chart(reportsDoughnutCanvas, {
      type: "doughnut",
      data: {
        labels: ["In Progress", "Completed", "Pending Review", "On Hold"],
        datasets: [
          {
            data: [14, 11, 5, 3],
            backgroundColor: [BRAND, "#10b981", ACCENT, "#94a3b8"],
            borderColor: "#ffffff",
            borderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "62%",
        plugins: { legend: legendBottom() }
      }
    });
  }
})();

/* Fit-viewport: label stacked table cells from their column headers. */
(function () {
  function labelTables(root) {
    (root || document).querySelectorAll("table").forEach(function (table) {
      var heads = Array.prototype.map.call(table.querySelectorAll("thead th"), function (th) { var c = th.cloneNode(true); c.querySelectorAll(".tip-wrap, .tip-bubble, button").forEach(function (n) { n.remove(); }); return c.textContent.trim(); });
      if (!heads.length) return;
      table.querySelectorAll("tbody tr").forEach(function (tr) {
        Array.prototype.forEach.call(tr.children, function (td, i) {
          if (td.tagName === "TD" && heads[i]) td.setAttribute("data-label", heads[i]);
        });
      });
    });
  }
  labelTables(document);
  new MutationObserver(function () { labelTables(document); }).observe(document.body, { childList: true, subtree: true });
})();
