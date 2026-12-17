/* TownHall static release store.
 *
 * The static site has no backend, so releases managed in
 * admin/pms.html (Create / Edit / Delete) are kept in this browser's
 * localStorage and read back here:
 *   - admin/pms.html renders its Releases table from the store
 *   - inverted-project-management-system-releases.html renders its
 *     release sections (name, date, status, notes, issue rows) from
 *     the store, replacing the authored fallback sections in
 *     #release-list so there are never duplicate sections
 *   - project-management-individual-page.html reads ?ticket=CODE
 *     (or ?id=CODE) — the target of every ticket-number link on the
 *     public Releases page — and shows that ticket/project in the
 *     authored BRI-27 layout.
 *
 * Seeded on first run from the authored releases: Release 1.1 and
 * 1.2 with their five issue rows each (public page, duplicates kept
 * as drawn) and Release 1.3 (admin table; scheduled, no issues yet),
 * with the admin notes/statuses. An emptied store stays empty —
 * deleting every release does not re-seed.
 *
 * IMPORTANT: this is browser-local only. Releases created or edited
 * here show on the public Releases page in this browser (same
 * origin) only; other visitors and other browsers keep the built-in
 * releases. The Next.js app is the multi-user version.
 *
 * Ticket mapping (from the static backlog / sprint board in
 * admin/pms.html and the projects list in admin/projects.html):
 *   PRO-22  Make terms of service into an understandable video
 *           (backlog: High, Unassigned; project "Update to the TOS")
 *   SUM-37  Add website statistics to the homepage
 *           (same work as TIS-37 / the BRI-27 statistics petition;
 *           High, Brian Modansky)
 *   URL-23  Add global DNS redundancy 100% Uptime
 *           (same work as BRI-11; High, Emily Chen, Done)
 * Unknown ticket codes (e.g. issues added in admin) still land on
 * the individual page showing the code and the issue title passed
 * in the link.
 */
(function () {
  "use strict";
  var KEY = "townhall.releases.v1";
  var STATUSES = ["scheduled", "in-progress", "completed"];
  var STATUS_LABELS = {
    "scheduled": "Scheduled",
    "in-progress": "In Progress",
    "completed": "Completed"
  };

  function issue(code, title, status) {
    return { code: code, title: title, status: status };
  }
  var SEED = [
    {
      id: "release-1-1",
      name: "Release 1.1",
      date: "2026-11-28",
      status: "completed",
      notes: "Terms of service summary and statistics groundwork.",
      issues: [
        issue("PRO-22", "Make terms of service into an understandable", "IN PROGRESS"),
        issue("SUM-37", "Add website statistics to the homepage", "IN PROGRESS"),
        issue("URL-23", "Add global DNS redundancy 100% Uptime", "DONE"),
        issue("PRO-22", "Make terms of service into an understandable", "IN PROGRESS"),
        issue("SUM-37", "Add website statistics to the homepage", "IN PROGRESS")
      ]
    },
    {
      id: "release-1-2",
      name: "Release 1.2",
      date: "2026-12-01",
      status: "in-progress",
      notes: "Current sprint — board-approved petition projects.",
      issues: [
        issue("PRO-22", "Make terms of service into an understandable", "IN PROGRESS"),
        issue("SUM-37", "Add website Statistics to the homepage", "IN PROGRESS"),
        issue("URL-23", "Add global DNS redundancy 100% Uptime", "DONE"),
        issue("PRO-22", "Make terms of service into an understandable", "IN PROGRESS"),
        issue("SUM-37", "Add website statistics to the homepage", "IN PROGRESS")
      ]
    },
    {
      id: "release-1-3",
      name: "Release 1.3",
      date: "2026-12-15",
      status: "scheduled",
      notes: "Homepage statistics, DNS redundancy, and the TOS video.",
      issues: []
    }
  ];

  var TICKETS = {
    "PRO-22": {
      title: "Make terms of service into an understandable video",
      status: "In Progress",
      priority: "High",
      developer: "Unassigned",
      goals: "Make the terms of service into an understandable video so members can follow what they are agreeing to without reading dense legal text.",
      petition: "We propose turning the terms of service into a plain-language video that walks members through what they are agreeing to, so the cooperative\u2019s rules are understandable to everyone \u2014 not just people comfortable reading legal documents."
    },
    "SUM-37": {
      title: "Add website statistics to the homepage",
      status: "In Progress",
      priority: "High",
      developer: "Brian Modansky",
      goals: "Make a website traffic widget that goes on the homepage of the control panel which shows all the website traffic for the day, week, month, and year.",
      petition: "We propose displaying WebHosting.coop website statistics directly on the homepage to make important information more accessible and transparent to members. Rather than requiring members to navigate through multiple pages and clicks to find this information, statistics should be readily visible from the homepage, allowing members to quickly monitor the cooperative\u2019s performance, activity, growth, and operational data. Improving accessibility would promote transparency, encourage member engagement, and make it easier for members to stay informed about the cooperative\u2019s progress."
    },
    "URL-23": {
      title: "Add global DNS redundancy 100% Uptime",
      status: "Done",
      priority: "High",
      developer: "Emily Chen",
      goals: "Add global DNS redundancy so member sites stay reachable \u2014 100% uptime \u2014 even if one location goes offline.",
      petition: "We propose adding global DNS redundancy so that a failure in any one location cannot take member sites offline, keeping the cooperative\u2019s websites reachable at all times."
    }
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }
  function cleanIssue(raw) {
    if (!raw || !raw.code) return null;
    var status = String(raw.status || "IN PROGRESS").trim().toUpperCase() || "IN PROGRESS";
    return {
      code: String(raw.code).trim(),
      title: String(raw.title || "").trim(),
      status: status
    };
  }
  function cleanRelease(raw) {
    if (!raw || !raw.id || !raw.name || !raw.date) return null;
    return {
      id: String(raw.id),
      name: String(raw.name).trim(),
      date: String(raw.date),
      status: STATUSES.indexOf(raw.status) >= 0 ? raw.status : "scheduled",
      notes: String(raw.notes || "").trim(),
      issues: (Array.isArray(raw.issues) ? raw.issues : [])
        .map(cleanIssue)
        .filter(Boolean)
    };
  }
  function write(list) {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  }
  /* All releases, oldest first (the public page order; admin reverses).
   * First run seeds the authored releases; a stored empty list is
   * respected so deleting every release does not bring them back. */
  function releases() {
    var list = null;
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw !== null) list = JSON.parse(raw);
    } catch (e) {
      list = null;
    }
    if (!Array.isArray(list)) {
      list = clone(SEED);
      try { write(list); } catch (e) { /* storage unavailable: seed in memory */ }
    }
    return list
      .map(cleanRelease)
      .filter(Boolean)
      .sort(function (a, b) {
        return a.date.localeCompare(b.date) || a.name.localeCompare(b.name);
      });
  }
  /* Insert or replace by id. Throws on quota so callers can report
   * honestly instead of claiming the release was saved. */
  function saveRelease(release) {
    var clean = cleanRelease(release);
    if (!clean) throw new Error("Invalid release");
    var list = releases().filter(function (r) { return r.id !== clean.id; });
    list.push(clean);
    write(list);
    return clean;
  }
  function removeRelease(id) {
    write(releases().filter(function (r) { return r.id !== id; }));
  }
  function ticketUrl(issueRow, releaseName) {
    var url = "project-management-individual-page.html?ticket="
      + encodeURIComponent(issueRow.code);
    if (releaseName) url += "&release=" + encodeURIComponent(releaseName);
    /* Known tickets resolve their title on the individual page;
     * admin-added codes carry their title in the link. */
    if (!TICKETS[issueRow.code] && issueRow.title) {
      url += "&title=" + encodeURIComponent(issueRow.title);
    }
    return url;
  }

  window.TownHallReleaseStore = {
    KEY: KEY,
    STATUSES: STATUSES,
    STATUS_LABELS: STATUS_LABELS,
    TICKETS: TICKETS,
    releases: releases,
    saveRelease: saveRelease,
    removeRelease: removeRelease,
    ticketUrl: ticketUrl
  };

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function fmtDateSlash(value) {
    var parts = String(value).split("-");
    if (parts.length !== 3) return value;
    return parts[1] + "/" + parts[2] + "/" + parts[0];
  }
  function isDone(status) {
    return status === "DONE" || status === "COMPLETED";
  }

  /* ---------- public Releases page rendering (not in admin/) ---------- */
  var listEl = document.getElementById("release-list");
  if (listEl && !/\/admin\//.test(window.location.pathname)) {
    var pill = function (label, done) {
      return '<span class="ml-auto shrink-0 rounded-md '
        + (done ? "bg-[#d1fae5]" : "bg-[#dbeafe]")
        + ' px-3 py-1.5 font-bold text-[#1e40af] md:px-4">' + esc(label) + "</span>";
    };
    var issueHtml = function (row, releaseName) {
      return '<div class="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-gray-300 py-4 md:flex-nowrap md:gap-4">'
        + '<input type="checkbox" class="h-6 w-6 shrink-0 rounded border-2 border-gray-400 accent-[#155282]" aria-label="Select ' + esc(row.code) + '" />'
        + '<a href="' + esc(ticketUrl(row, releaseName)) + '" class="dashed-link shrink-0 text-lg font-bold md:text-xl'
        + (isDone(row.status) ? " line-through" : "") + '">' + esc(row.code) + "</a>"
        + '<span class="order-3 min-w-0 basis-full text-xl md:order-none md:basis-auto">' + esc(row.title) + "</span>"
        + pill(row.status, isDone(row.status))
        + "</div>";
    };
    var releaseHtml = function (r) {
      var count = r.issues.length;
      var issues = count
        ? r.issues.map(function (row) { return issueHtml(row, r.name); }).join("")
        : '<p class="py-4 text-xl text-gray-600">No issues listed yet.</p>';
      return '<section class="mt-6 rounded-xl bg-[#f3f4f6] p-4 md:p-6" aria-label="' + esc(r.name) + '" data-release-id="' + esc(r.id) + '">'
        + '<div class="flex flex-wrap items-baseline justify-between gap-4">'
        + '<h3 class="text-2xl font-bold">' + esc(r.name)
        + ' <span class="font-normal">(' + count + (count === 1 ? " Issue" : " Issues") + ")</span></h3>"
        + '<p class="text-2xl"><span class="font-bold">DATE:</span> ' + esc(fmtDateSlash(r.date)) + "</p>"
        + "</div>"
        + '<div class="mt-3 flex flex-wrap items-center gap-3">'
        + '<span class="shrink-0 rounded-md '
        + (r.status === "completed" ? "bg-[#d1fae5]" : "bg-[#dbeafe]")
        + ' px-3 py-1.5 font-bold text-[#1e40af] md:px-4">'
        + esc(STATUS_LABELS[r.status].toUpperCase()) + "</span>"
        + (r.notes ? '<p class="min-w-0 text-lg text-gray-600">' + esc(r.notes) + "</p>" : "")
        + "</div>"
        + '<div class="mt-4 rounded-lg bg-white px-3 py-2 md:px-5">' + issues + "</div>"
        + "</section>";
    };
    var all = releases();
    /* Replaces the authored fallback sections wholesale: admin
     * creates/edits/deletes show here after reload/navigation, with
     * no duplicate sections. */
    listEl.innerHTML = all.length
      ? all.map(releaseHtml).join("")
      : '<p class="mt-6 text-xl text-gray-600">No releases yet.</p>';
  }

  /* ---------- individual project page: ?ticket=CODE (or ?id=CODE) ---------- */
  var codeEl = document.getElementById("ticket-code");
  if (codeEl) {
    var params = new URLSearchParams(window.location.search);
    var code = String(params.get("ticket") || params.get("id") || "").trim().toUpperCase();
    if (/^[A-Z][A-Z0-9]*-\d+$/.test(code)) {
      var known = TICKETS[code];
      var title = known ? known.title
        : String(params.get("title") || "").trim().slice(0, 200) || code;
      var releaseName = String(params.get("release") || "").trim().slice(0, 80);
      var release = releases().filter(function (r) { return r.name === releaseName; })[0];
      var setText = function (id, text) {
        var el = document.getElementById(id);
        if (el && text) el.textContent = text;
      };
      codeEl.textContent = code;
      setText("ticket-breadcrumb", code);
      setText("ticket-title", title);
      if (known) {
        setText("ticket-status", known.status);
        setText("ticket-priority", known.priority);
        setText("ticket-developer", known.developer);
        setText("ticket-goals", known.goals);
        setText("ticket-petition-body", known.petition);
      }
      if (releaseName) {
        setText("ticket-release", releaseName
          + (release ? " - " + fmtDateSlash(release.date) : ""));
      }
      document.title = "Project " + code + " \u2014 " + title + " | TownHall";
    }
  }
})();
