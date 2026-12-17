/* TownHall static petition store (Brian, 2026-12-13).
 *
 * The static site has no backend, so admin petition decisions are kept
 * in this browser's localStorage and read back everywhere:
 *   - admin/petitions.html lists petitions most recent first; Approve /
 *     Flag / Delete persist across reloads (Delete asks for
 *     confirmation, removes the petition everywhere) and the action buttons are
 *     rebuilt for the new status (Approve disappears once a petition
 *     is Active — the next step is labelled "Mark Passed" — and is
 *     gone entirely once Passed)
 *   - admin/index.html "Pending Approvals" is built from the actual
 *     pending-review petitions, newest first; approving one there
 *     persists and removes it from the list
 *   - public index / TownHall listings only show Active or Passed
 *     petitions (pending-review, flagged and closed leave the public
 *     listings, matching the Next.js app), so approving a pending
 *     petition makes it appear publicly; TownHall orders newest
 *     first, index keeps highest vote count first
 *   - petitions created in the admin panel persist too and join the
 *     public listings when Active/Passed
 * Decisions live only in the browser that made them (same origin);
 * they are not shared with other visitors — the Next.js app is the
 * multi-user version.
 *
 * Loaded before js/site.js on public pages and before the inline
 * script on admin pages. In admin/ it is loaded as
 * ../js/petition-store.js and only the store API + overview list
 * builder run.
 */
(function () {
  "use strict";
  var STATUS_KEY = "townhall.petitionStatus.v1";
  var CREATED_KEY = "townhall.petitionsCreated.v1";
  var DELETED_KEY = "townhall.petitionsDeleted.v1";
  /* Per-member voting countdown (Brian, 2026-12-13): every petition
     starts at 0 votes / INCOMPLETE and stays open to vote. A member's
     personal countdown (default 60 minutes) starts when THEY cast
     their vote; within it they may change/withdraw, after it their
     vote is CLOSED and locked. Other members can still vote. The
     admin default/per-petition duration lives in localStorage. */
  var WINDOW_KEY = "townhall.votingWindowMinutes.v1";
  var TIMING_KEY = "townhall.petitionTiming.v1";
  var CATEGORY_KEY = "townhall.petitionCategory.v1";
  var DELETED_CATEGORIES_KEY = "townhall.categoriesDeleted.v1";
  var DEFAULT_WINDOW_MINUTES = 60;

  /* Built-in petitions (admin/petitions.html rows), with the submitted
   * dates the admin table shows. Status here is the default; a stored
   * admin decision overrides it. */
  var DEFAULTS = [
    { title: "I petition to require two-factor authentication for member accounts", category: "Cyber Security", author: "Nora Fitzgerald", submitted: "2026-12-10", status: "active", votes: 0, desc: "Require two-factor authentication for all member accounts to protect sites and billing details if a password is ever compromised." },
    { title: "I petition to offer free site migration help for new members", category: "Web Hosting", author: "Diego Alvarez", submitted: "2026-12-09", status: "active" },
    { title: "I petition to enable IPv6 for all member sites", category: "Networking", author: "Lars Johansson", submitted: "2026-12-08", status: "active", votes: 0, desc: "Enable IPv6 for all member sites alongside IPv4 so member sites are reachable on modern networks everywhere." },
    { title: "I petition to add an AI help assistant to the member dashboard", category: "AI", author: "Ken Watanabe", submitted: "2026-12-06", status: "active", votes: 0, desc: "Add an AI help assistant to the member dashboard that can answer common hosting questions and guide members through routine tasks." },
    { title: "I petition to publish a public uptime report every month", category: "Coop", author: "Sarah Lindqvist", submitted: "2026-12-04", status: "active" },
    { title: "I petition to add automatic daily backups for every member site", category: "Web Hosting", author: "Brian Modansky", submitted: "2026-12-02", status: "active" },
    { title: "I petition to add one-click WordPress installs for all members", category: "Development", author: "Priya Nair", submitted: "2026-11-28", status: "active" },
    { title: "I petition to create a member-run support forum", category: "Coop", author: "Emily Chen", submitted: "2026-11-21", status: "active" },
    { title: "I petition to offer free email hosting with every plan", category: "Web Hosting", author: "Tom Becker", submitted: "2026-11-15", status: "active" },
    { title: "I petition to run free monthly web skills workshops for members", category: "Coop", author: "Marcus Webb", submitted: "2026-11-10", status: "active" },
    { title: "I petition to fund a green-energy upgrade for the server hall", category: "Innovation", author: "Aisha Rahman", submitted: "2026-10-27", status: "active" },
    { title: "I petition to hold quarterly open town hall meetings online", category: "Coop", author: "Brian Modansky", submitted: "2026-09-30", status: "active" }
  ];

  /* One-time reset (2026-12-13): clear stored petition statuses,
     timings and votes from earlier builds so every petition starts
     Active at 0 votes / INCOMPLETE in this browser too. Created and
     deleted petitions are kept. */
  try {
    if (!window.localStorage.getItem("townhall.votesZeroReset.v1")) {
      [STATUS_KEY, TIMING_KEY, "townhall.petitionVotes.v1",
       "townhall.petitionVotes.v2", "townhall.petitionVotes.v3"]
        .forEach(function (k) { window.localStorage.removeItem(k); });
      window.localStorage.setItem("townhall.votesZeroReset.v1", "1");
    }
  } catch (e) { /* storage unavailable */ }

  function slugify(title) {
    return String(title || "")
      .toLowerCase()
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 100)
      .replace(/-+$/g, "") || "petition";
  }
  DEFAULTS.forEach(function (p) { p.slug = slugify(p.title); });

  function read(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      var value = raw ? JSON.parse(raw) : fallback;
      return value == null ? fallback : value;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }

  function statuses() {
    var map = read(STATUS_KEY, {});
    return map && typeof map === "object" && !Array.isArray(map) ? map : {};
  }
  function created() {
    var list = read(CREATED_KEY, []);
    return Array.isArray(list) ? list.filter(function (p) { return p && p.slug && p.title; }) : [];
  }
  function defaultFor(slug) {
    return DEFAULTS.filter(function (p) { return p.slug === slug; })[0] || null;
  }
  function statusFor(slug, fallback) {
    var stored = statuses()[slug];
    if (stored && stored.status) return stored.status;
    var createdPetition = created().filter(function (p) { return p.slug === slug; })[0];
    if (createdPetition && createdPetition.status) return createdPetition.status;
    var builtin = defaultFor(slug);
    if (builtin) return builtin.status;
    return fallback || "active";
  }
  function setStatus(slug, status) {
    var previous = statusFor(slug);
    var map = statuses();
    map[slug] = { status: status, updatedAt: new Date().toISOString() };
    var ok = write(STATUS_KEY, map);
    /* keep a created petition's own record in step */
    var list = created();
    var changed = false;
    list.forEach(function (p) { if (p.slug === slug) { p.status = status; changed = true; } });
    if (changed) write(CREATED_KEY, list);
    if ((status === "active" || status === "passed") &&
        previous !== "active" && previous !== "passed") openVoting(slug);
    return ok;
  }
  function cleanMinutes(v) {
    var n = Math.floor(Number(v));
    return isFinite(n) && n >= 1 && n <= 365 * 24 * 60 ? n : null;
  }
  function windowMinutes() {
    return cleanMinutes(read(WINDOW_KEY, null)) || DEFAULT_WINDOW_MINUTES;
  }
  function setWindowMinutes(v) {
    var n = cleanMinutes(v);
    if (n === null) return null;
    write(WINDOW_KEY, n);
    return n;
  }
  function timings() {
    var map = read(TIMING_KEY, {});
    return map && typeof map === "object" && !Array.isArray(map) ? map : {};
  }
  function timingFor(slug) {
    var stored = timings()[slug] || {};
    var createdPetition = created().filter(function (p) { return p.slug === slug; })[0] || {};
    return {
      approvedAt: stored.approvedAt || createdPetition.approvedAt || null,
      votingWindowMinutes: cleanMinutes(stored.votingWindowMinutes) ||
        cleanMinutes(createdPetition.votingWindowMinutes) || null,
      votingClosesAt: stored.votingClosesAt || createdPetition.votingClosesAt || null
    };
  }
  function setTiming(slug, timing) {
    var map = timings();
    map[slug] = Object.assign({}, map[slug] || {}, timing || {});
    var ok = write(TIMING_KEY, map);
    var list = created(), changed = false;
    list.forEach(function (p) {
      if (p.slug === slug) { Object.assign(p, timing || {}); changed = true; }
    });
    if (changed) write(CREATED_KEY, list);
    return ok;
  }
  /* Opening a petition starts its window now, with the current admin
     default duration unless a per-petition duration was set. */
  function openVoting(slug) {
    var timing = timingFor(slug);
    setTiming(slug, {
      approvedAt: new Date().toISOString(),
      votingWindowMinutes: timing.votingWindowMinutes || windowMinutes(),
      votingClosesAt: null
    });
  }
  function closesAt(slug) {
    var timing = timingFor(slug);
    if (timing.votingClosesAt) {
      var explicit = Date.parse(timing.votingClosesAt);
      if (!isNaN(explicit)) return explicit;
    }
    var opened = timing.approvedAt ? Date.parse(timing.approvedAt) : NaN;
    if (isNaN(opened)) return null;
    return opened + (timing.votingWindowMinutes || windowMinutes()) * 60000;
  }
  /* No global close: only an admin-closed petition is closed for
     everyone. The per-member countdown is enforced in js/site.js
     from each member's own first-vote time. */
  function votingClosed(slug, status) {
    return status === "closed";
  }
  function ensureOpenWindows() {
    DEFAULTS.forEach(function (p) {
      var status = statusFor(p.slug, p.status);
      if ((status === "active" || status === "passed") && !timingFor(p.slug).approvedAt) {
        setTiming(p.slug, { approvedAt: new Date().toISOString(),
          votingWindowMinutes: windowMinutes() });
      }
    });
    created().forEach(function (p) {
      var status = statusFor(p.slug, p.status);
      if ((status === "active" || status === "passed") && !timingFor(p.slug).approvedAt) {
        setTiming(p.slug, { approvedAt: new Date().toISOString(),
          votingWindowMinutes: windowMinutes() });
      }
    });
  }
  function categoryOverrides() {
    var map = read(CATEGORY_KEY, {});
    return map && typeof map === "object" && !Array.isArray(map) ? map : {};
  }
  function categoryFor(slug, fallback) {
    return categoryOverrides()[slug] || fallback || "";
  }
  function deletedCategories() {
    var list = read(DELETED_CATEGORIES_KEY, []);
    return Array.isArray(list) ? list : [];
  }
  /* Delete a voting category: its petitions move to the fallback
     category (never deleted with it). Returns petitions moved. */
  function deleteCategory(name, fallbackName) {
    var moved = 0;
    var overrides = categoryOverrides();
    all().forEach(function (p) {
      if (categoryFor(p.slug, p.category) === name && fallbackName) {
        overrides[p.slug] = fallbackName;
        moved++;
      }
    });
    write(CATEGORY_KEY, overrides);
    var list = created(), changed = false;
    list.forEach(function (p) {
      if (overrides[p.slug]) { p.category = overrides[p.slug]; changed = true; }
    });
    if (changed) write(CREATED_KEY, list);
    var gone = deletedCategories();
    if (gone.indexOf(name) === -1) gone.push(name);
    write(DELETED_CATEGORIES_KEY, gone);
    return moved;
  }
  function deleted() {
    var list = read(DELETED_KEY, []);
    return Array.isArray(list) ? list : [];
  }
  function isDeleted(slug) { return deleted().indexOf(slug) !== -1; }
  function deletePetition(slug) {
    var list = deleted();
    if (list.indexOf(slug) === -1) list.push(slug);
    var ok = write(DELETED_KEY, list);
    write(CREATED_KEY, created().filter(function (p) { return p.slug !== slug; }));
    var map = statuses();
    delete map[slug];
    write(STATUS_KEY, map);
    return ok;
  }
  function saveCreated(petition) {
    var list = created().filter(function (p) { return p.slug !== petition.slug; });
    list.push(petition);
    return write(CREATED_KEY, list);
  }
  /* Every petition the admin knows about, most recent first. */
  function all() {
    var merged = DEFAULTS.map(function (p) {
      return Object.assign({}, p, { status: statusFor(p.slug, p.status) }, timingFor(p.slug));
    });
    created().forEach(function (p) {
      merged.push(Object.assign({}, p, { status: statusFor(p.slug, p.status) }, timingFor(p.slug)));
    });
    merged.forEach(function (p) { p.category = categoryFor(p.slug, p.category); });
    /* Built-in petition edits from admin/petitions.html. */
    var overrides = (read("townhall.adminLive.v1", {}).petitionOverrides) || {};
    merged.forEach(function (p) {
      var o = overrides[p.slug];
      if (!o) return;
      if (o.title) p.title = o.title;
      if (o.desc) p.desc = o.desc;
      if (o.category) p.category = o.category;
    });
    return merged.filter(function (p) { return !isDeleted(p.slug); }).sort(function (a, b) {
      return String(b.submitted || "").localeCompare(String(a.submitted || "")) ||
        String(a.title).localeCompare(String(b.title));
    });
  }
  function isPublic(status) { return status === "active" || status === "passed"; }

  window.TownhallPetitions = {
    slugify: slugify,
    defaults: DEFAULTS,
    statuses: statuses,
    created: created,
    statusFor: statusFor,
    setStatus: setStatus,
    saveCreated: saveCreated,
    deleted: deleted,
    isDeleted: isDeleted,
    deletePetition: deletePetition,
    all: all,
    isPublic: isPublic,
    windowMinutes: windowMinutes,
    setWindowMinutes: setWindowMinutes,
    timingFor: timingFor,
    setTiming: setTiming,
    closesAt: closesAt,
    votingClosed: votingClosed,
    DEFAULT_WINDOW_MINUTES: DEFAULT_WINDOW_MINUTES,
    categoryFor: categoryFor,
    deletedCategories: deletedCategories,
    deleteCategory: deleteCategory
  };

  function esc(v) {
    return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function fmtDate(iso) {
    if (!iso) return "";
    var parts = String(iso).slice(0, 10).split("-");
    if (parts.length !== 3) return String(iso);
    var dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  /* ---- admin overview: Pending Approvals from real pending petitions ---- */
  function buildPendingApprovals() {
    var list = document.getElementById("pending-approvals-list");
    if (!list) return;
    var pending = all().filter(function (p) { return p.status === "pending-review"; });
    if (!pending.length) {
      list.innerHTML = '<li class="py-3.5 text-sm text-slate-500">No petitions awaiting approval.</li>';
      return;
    }
    list.innerHTML = pending.map(function (p) {
      return '<li data-status="pending-review" data-label="' + esc(p.title) + '" data-petition-slug="' + esc(p.slug) + '" class="flex flex-wrap items-center gap-3 py-3.5">' +
        '<div class="min-w-0 flex-1 basis-56">' +
        '<p class="truncate text-sm font-semibold">' + esc(p.title) + "</p>" +
        '<p class="mt-0.5 text-xs text-slate-500">' + esc(p.category || "") + " · submitted " + esc(fmtDate(p.submitted)) + " · " + esc(p.author || "") + "</p>" +
        "</div>" +
        '<span class="status-pill inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">Pending Review</span>' +
        '<div class="flex gap-2">' +
        '<button type="button" data-pending-action="approve" class="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark">Approve</button>' +
        '<button type="button" data-pending-action="flag" class="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50">Flag</button>' +
        "</div></li>";
    }).join("");
    list.querySelectorAll("[data-pending-action]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var li = btn.closest("[data-petition-slug]");
        if (!li) return;
        var slug = li.getAttribute("data-petition-slug");
        var title = li.getAttribute("data-label") || "Petition";
        var approve = btn.getAttribute("data-pending-action") === "approve";
        setStatus(slug, approve ? "active" : "flagged");
        if (typeof window.adminToast === "function") {
          window.adminToast(approve
            ? title + " — approved and now Active on the public listings"
            : title + " — flagged for moderation and removed from the public listings");
        }
        buildPendingApprovals();
      });
    });
  }

  /* ---- public listings: status filter, dates, created petitions ---- */
  function applyPublicListings() {
    var list = document.querySelector("#voting-section #voting-list");
    if (!list) return;
    var seen = {};
    Array.prototype.slice.call(list.querySelectorAll(".petition")).forEach(function (row) {
      var titleEl = row.querySelector(".title a, h3 a");
      var title = titleEl ? titleEl.textContent.trim() : "";
      var slug = slugify(title);
      seen[slug] = true;
      var builtin = defaultFor(slug);
      if (builtin) row.setAttribute("data-submitted", builtin.submitted);
      var status = statusFor(slug, builtin ? builtin.status : "active");
      row.setAttribute("data-petition-status", status);
      row.removeAttribute("data-voting-closes-at");
      row.setAttribute("data-voting-window-minutes",
        String(timingFor(slug).votingWindowMinutes || windowMinutes()));
      row.setAttribute("data-petition-slug", slug);
      if (isDeleted(slug) || !isPublic(status)) row.remove();
    });
    /* Live petitions with no authored public row (e.g. a pending
       petition an admin just approved) join the listing too. */
    var pattern = list.querySelector(".petition");
    if (!pattern) return;
    var injectable = DEFAULTS.filter(function (p) {
      return !seen[p.slug] && isPublic(statusFor(p.slug, p.status));
    }).map(function (p) {
      return { slug: p.slug, title: p.title, desc: p.desc || "", votes: p.votes || 0,
        submitted: p.submitted, status: statusFor(p.slug, p.status) };
    }).concat(created().filter(function (p) {
      return !isDeleted(p.slug) && isPublic(statusFor(p.slug, p.status));
    }).map(function (p) {
      return { slug: p.slug, title: p.title, desc: p.desc || "", votes: 0,
        submitted: p.submitted, status: statusFor(p.slug, p.status) };
    }));
    injectable.forEach(function (p) {
      if (seen[p.slug]) return;
      var row = pattern.cloneNode(true);
      row.setAttribute("data-votes", String(p.votes || 0));
      row.setAttribute("data-user-vote", "");
      row.setAttribute("data-submitted", p.submitted || "");
      row.setAttribute("data-petition-status", statusFor(p.slug, p.status));
      row.setAttribute("data-petition-slug", p.slug);
      row.removeAttribute("data-voting-closes-at");
      row.setAttribute("data-voting-window-minutes",
        String(timingFor(p.slug).votingWindowMinutes || windowMinutes()));
      var count = row.querySelector(".vote-count");
      if (count) count.textContent = String(p.votes || 0);
      var voteStatus = row.querySelector(".vote-status");
      if (voteStatus) {
        voteStatus.textContent = "INCOMPLETE";
        voteStatus.className = "vote-status bg-gray-200 py-2 text-xs font-bold text-gray-600";
      }
      var titleEl = row.querySelector(".title a, h3 a");
      if (titleEl) titleEl.textContent = p.title;
      var desc = Array.prototype.slice.call(row.querySelectorAll("p"))
        .filter(function (el) { return !el.querySelector("a"); })[0];
      if (desc) desc.textContent = p.desc || "";
      list.appendChild(row);
    });
  }

  /* Deleted petitions leave no placeholder row anywhere: drop any
     petition row / labelled row naming a deleted petition (member
     profile, voting history, vote history, related lists). */
  function removeDeletedRows() {
    var gone = deleted();
    if (!gone.length) return;
    document.querySelectorAll(".petition, tr[data-label], li[data-label]").forEach(function (row) {
      var label = row.getAttribute("data-label");
      var titleEl = row.querySelector(".title a, h2 a, h3 a");
      var title = label || (titleEl ? titleEl.textContent.trim() : "");
      if (title && gone.indexOf(slugify(title)) !== -1) row.remove();
    });
  }

  function stampTimingRows() {
    document.querySelectorAll(".petition").forEach(function (row) {
      if (row.getAttribute("data-voting-window-minutes")) return;
      var titleEl = row.querySelector(".title a, h2 a, h3 a");
      if (!titleEl) return;
      var slug = slugify(titleEl.textContent.trim());
      var builtin = defaultFor(slug);
      var createdPetition = created().filter(function (p) { return p.slug === slug; })[0];
      if (!builtin && !createdPetition) return;
      var status = statusFor(slug, builtin ? builtin.status : createdPetition.status);
      row.setAttribute("data-petition-slug", slug);
      row.setAttribute("data-petition-status", status);
      row.removeAttribute("data-voting-closes-at");
      row.setAttribute("data-voting-window-minutes",
        String(timingFor(slug).votingWindowMinutes || windowMinutes()));
    });
  }

  function applyAdminPetitionCategories() {
    document.querySelectorAll("#petitions-table tbody tr").forEach(function (row) {
      var title = row.getAttribute("data-label") || "";
      var slug = slugify(title);
      var category = categoryOverrides()[slug];
      if (!category) return;
      var ps = row.querySelectorAll("td")[0] && row.querySelectorAll("td")[0].querySelectorAll("p");
      if (ps && ps[1]) ps[1].textContent = category;
    });
  }

  /* Apply category deletions recorded on the categories page
     (where this store is not loaded): move their petitions. */
  (function applyPendingCategoryReassign() {
    var pending = read("townhall.categoryReassign.v1", {});
    if (!pending || typeof pending !== "object") return;
    var names = Object.keys(pending);
    if (!names.length) return;
    names.forEach(function (name) { deleteCategory(name, pending[name]); });
    write("townhall.categoryReassign.v1", {});
  })();

  /* Category renames recorded on the categories page. */
  (function applyPendingCategoryRename() {
    var pending = read("townhall.categoryRename.v1", {});
    if (!pending || typeof pending !== "object") return;
    var names = Object.keys(pending);
    if (!names.length) return;
    var overrides = categoryOverrides();
    all().forEach(function (p) {
      names.forEach(function (oldName) {
        if (p.category === oldName) overrides[p.slug] = pending[oldName];
      });
    });
    write(CATEGORY_KEY, overrides);
    write("townhall.categoryRename.v1", {});
  })();

  applyAdminPetitionCategories();
  buildPendingApprovals();
  applyPublicListings();
  stampTimingRows();
  removeDeletedRows();
})();
