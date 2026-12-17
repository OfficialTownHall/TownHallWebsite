/* TownHall static meeting + Zoom store.
 *
 * The static site has no backend, so Zoom configuration saved in
 * admin/settings.html and meetings created in admin/meetings.html are
 * kept in this browser's localStorage and read back here:
 *   - admin/meetings.html re-renders created meetings as upcoming cards,
 *     and overlays saved edits (keyed by built-in entry id, e.g.
 *     "builtin-upcoming-0" / "builtin-past-0") onto the authored sample
 *     cards/past rows in place, so editing a built-in entry persists
 *     across reloads without duplicating it
 *   - board-meetings.html prepends created meetings — and built-in
 *     entries that were edited (showOnPublic) — to the public list.
 *     The authored public rows do not map 1:1 to admin entries, so an
 *     edited built-in appears as one injected row at the top (the same
 *     pattern as created meetings) rather than rewriting an authored
 *     row; the keyed edit store guarantees at most one such row per
 *     built-in entry. Minutes-only saves (showOnPublic false) persist
 *     for admin but are not injected publicly.
 *     each with a "Launch Zoom Meeting" button when a join link exists
 *     (the meeting's own manual link, or the configured default meeting
 *     link while Zoom is enabled), otherwise a disabled note.
 *
 * IMPORTANT: this is browser-local only. A static site cannot securely
 * call the Zoom API or protect a client secret — anything saved here is
 * readable by anyone with access to this browser profile. Real Zoom
 * meeting creation (Server-to-Server OAuth) happens in the Next.js app,
 * where the secret stays on the server. Here the admin pastes a manual
 * Zoom join link per meeting, or one configured default meeting link.
 *
 * Loaded before js/site.js on board-meetings.html so injected rows exist
 * when List.js / pagination / the date filter initialise. In admin pages
 * it is loaded as ../js/meeting-store.js and only the store API is used.
 */
(function () {
  "use strict";
  var CONFIG_KEY = "townhall.zoomConfig.v1";
  var MEETINGS_KEY = "townhall.meetings.v1";
  var EDITS_KEY = "townhall.meetingEdits.v1";
  var DEFAULT_CONFIG = {
    enabled: false,
    accountId: "",
    clientId: "",
    clientSecret: "",
    hostEmail: "",
    defaultDuration: 60,
    timezone: "America/New_York",
    defaultJoinUrl: ""
  };

  function readJson(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function zoomConfig() {
    var saved = readJson(CONFIG_KEY, {});
    var cfg = {};
    Object.keys(DEFAULT_CONFIG).forEach(function (k) {
      cfg[k] = saved && saved[k] !== undefined ? saved[k] : DEFAULT_CONFIG[k];
    });
    cfg.enabled = !!cfg.enabled;
    cfg.defaultDuration = Number(cfg.defaultDuration) || DEFAULT_CONFIG.defaultDuration;
    return cfg;
  }
  /* Throws on quota so callers can report honestly. */
  function saveZoomConfig(cfg) {
    var clean = {};
    Object.keys(DEFAULT_CONFIG).forEach(function (k) {
      clean[k] = cfg && cfg[k] !== undefined ? cfg[k] : DEFAULT_CONFIG[k];
    });
    clean.enabled = !!clean.enabled;
    clean.defaultDuration = Number(clean.defaultDuration) || DEFAULT_CONFIG.defaultDuration;
    window.localStorage.setItem(CONFIG_KEY, JSON.stringify(clean));
    return clean;
  }
  function clearZoomConfig() {
    window.localStorage.removeItem(CONFIG_KEY);
  }
  function meetings() {
    var list = readJson(MEETINGS_KEY, []);
    if (!Array.isArray(list)) return [];
    return list
      .filter(function (m) { return m && m.id && m.title && m.date; })
      .sort(function (a, b) {
        return (a.date + "T" + (a.time || "00:00")).localeCompare(b.date + "T" + (b.time || "00:00"));
      });
  }
  function saveMeeting(meeting) {
    var list = meetings().filter(function (m) { return m.id !== meeting.id; });
    list.push(meeting);
    window.localStorage.setItem(MEETINGS_KEY, JSON.stringify(list));
    return meeting;
  }
  /* Saved edits to built-in admin entries, keyed by built-in id.
   * Each value is a full meeting record (title/date/time/location/
   * agenda/zoomJoinUrl/duration/timezone, plus minutes/attendance/
   * motions/status for past entries). */
  function edits() {
    var map = readJson(EDITS_KEY, {});
    if (!map || typeof map !== "object" || Array.isArray(map)) return {};
    var clean = {};
    Object.keys(map).forEach(function (id) {
      var m = map[id];
      if (m && m.title && m.date) clean[id] = Object.assign({}, m, { id: id });
    });
    return clean;
  }
  /* Throws on quota so callers can report honestly. */
  function saveEdit(id, meeting) {
    var map = edits();
    map[id] = Object.assign({}, meeting, { id: id });
    window.localStorage.setItem(EDITS_KEY, JSON.stringify(map));
    return map[id];
  }
  function removeMeeting(id) {
    window.localStorage.setItem(
      MEETINGS_KEY,
      JSON.stringify(meetings().filter(function (m) { return m.id !== id; }))
    );
  }
  /* Only http(s) links may become a Launch button href. */
  function safeJoinUrl(value) {
    var url = String(value || "").trim();
    if (!url) return "";
    try {
      var parsed = new URL(url);
      return parsed.protocol === "https:" || parsed.protocol === "http:" ? url : "";
    } catch (e) {
      return "";
    }
  }
  /* A meeting's manual link always wins; the configured default link is
   * used only while Zoom is enabled in Settings. */
  function joinUrlFor(meeting, cfg) {
    var manual = safeJoinUrl(meeting && meeting.zoomJoinUrl);
    if (manual) return manual;
    var config = cfg || zoomConfig();
    return config.enabled ? safeJoinUrl(config.defaultJoinUrl) : "";
  }

  window.TownHallMeetingStore = {
    CONFIG_KEY: CONFIG_KEY,
    MEETINGS_KEY: MEETINGS_KEY,
    EDITS_KEY: EDITS_KEY,
    DEFAULT_CONFIG: DEFAULT_CONFIG,
    zoomConfig: zoomConfig,
    saveZoomConfig: saveZoomConfig,
    clearZoomConfig: clearZoomConfig,
    meetings: meetings,
    saveMeeting: saveMeeting,
    edits: edits,
    saveEdit: saveEdit,
    removeMeeting: removeMeeting,
    safeJoinUrl: safeJoinUrl,
    joinUrlFor: joinUrlFor
  };

  /* ---------- public meetings page injection (not in admin/) ---------- */
  if (/\/admin\//.test(window.location.pathname)) return;
  var list = document.getElementById("meetings-list-items");
  if (!list) return;
  var byId = {};
  meetings().forEach(function (m) { byId[m.id] = m; });
  Object.keys(edits()).forEach(function (id) {
    var m = edits()[id];
    if (m.showOnPublic) byId[id] = m;
  });
  var created = Object.keys(byId).map(function (id) { return byId[id]; })
    .sort(function (a, b) {
      return (a.date + "T" + (a.time || "00:00")).localeCompare(b.date + "T" + (b.time || "00:00"));
    });
  if (!created.length) return;
  var cfg = zoomConfig();

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function fmtTime(time) {
    if (!time) return "";
    var parts = time.split(":");
    var h = Number(parts[0]);
    var ampm = h >= 12 ? "pm" : "am";
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ":" + parts[1] + ampm;
  }
  function rowHtml(m) {
    var parts = m.date.split("-");
    var dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    var month = dt.toLocaleDateString("en-US", { month: "short" });
    var agenda = (m.agenda || []).filter(Boolean);
    var discussion = agenda.length ? agenda.join("; ") : (m.location || "Online meeting");
    var meta = [m.location, m.duration ? m.duration + " min" : "", m.timezone || ""]
      .filter(Boolean).join(" · ");
    var joinUrl = joinUrlFor(m, cfg);
    var action = joinUrl
      ? '<a href="' + esc(joinUrl) + '" target="_blank" rel="noopener noreferrer" data-zoom-launch'
        + ' class="rounded-md bg-[#155282] px-8 py-3 text-center text-xl font-semibold text-white transition hover:bg-brand-darker">Launch Zoom Meeting</a>'
      : '<div class="flex flex-col items-center gap-2">'
        + '<span aria-disabled="true" data-zoom-missing class="rounded-md bg-[#e9e9e9] px-6 py-3 text-center text-xl font-semibold text-brand">Launch Zoom Meeting</span>'
        + '<span class="text-lg text-gray-500">No Zoom link yet</span></div>';
    return '<div class="flex h-[104px] w-[104px] shrink-0 flex-col items-center justify-center rounded-xl bg-[#155282] text-white">'
      + '<span class="text-2xl font-bold leading-none">' + esc(month) + '</span>'
      + '<span class="mt-1 text-4xl font-bold leading-none">' + Number(parts[2]) + '</span>'
      + (m.time ? '<span class="mt-1 text-base">' + esc(fmtTime(m.time)) + '</span>' : '')
      + '</div>'
      + '<div class="min-w-0 flex-1">'
      + '<h3 class="title text-xl font-semibold leading-snug md:text-2xl">' + esc(m.title) + '</h3>'
      + '<p class="mt-1 text-lg leading-snug text-gray-500"><span class="font-semibold">Discussion:</span><br />' + esc(discussion) + '<br />Online (Video Call)</p>'
      + (meta ? '<p class="mt-1 text-lg leading-snug text-gray-500">' + esc(meta) + '</p>' : '')
      + '</div>' + action;
  }

  /* Created meetings and edited built-in entries sit at the top of the
   * list, soonest first, ahead of the built-in mockup rows (which do
   * not map 1:1 to admin entries). data-meeting-date keeps the
   * date-picker filter (js/board-meetings.js) working on them. */
  created.slice().reverse().forEach(function (m) {
    var li = document.createElement("li");
    li.className = "flex flex-col flex-wrap items-center gap-4 border-b border-dashed border-brand-light py-6 text-center md:flex-row md:gap-6 md:text-left";
    li.setAttribute("data-meeting-date", m.date.slice(5));
    li.setAttribute("data-created-meeting", m.id);
    if (m.builtinId) li.setAttribute("data-edited-meeting", m.id);
    li.innerHTML = rowHtml(m);
    list.insertBefore(li, list.firstChild);
  });
})();
