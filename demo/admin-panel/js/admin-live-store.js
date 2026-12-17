/* TownHall static admin <-> public live store (2026-12-16).
 * One browser-local record for every admin action that previously only
 * toasted / changed the admin page in memory: categories, comments &
 * moderation, policies, roadmap, projects, PMS tickets/sprints, roles,
 * security, notification templates/broadcasts, site settings, member
 * add/promote/suspend, built-in blog posts and built-in petition edits.
 * Loaded before js/site.js on public pages (so public effects are in
 * the DOM before the slider/List.js/comment pagination initialise) and
 * before admin/js/admin.js in admin/ (admin restore runs on
 * DOMContentLoaded, after each page's inline script has built its
 * rows, and delegated listeners persist the result of the page's own
 * handlers). Everything is same-browser localStorage only — the
 * Next.js app is the multi-user version. Email/Zoom delivery, real
 * TOTP and cross-device sessions cannot exist on a static site and
 * stay labelled as stored settings only. */
(function () {
  "use strict";
  var KEY = "townhall.adminLive.v1";
  var isAdmin = /\/admin\//.test(window.location.pathname);
  var page = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
  var prefix = isAdmin ? "../" : "";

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
  function data() {
    var d = read(KEY, {});
    return d && typeof d === "object" && !Array.isArray(d) ? d : {};
  }
  function update(mutator) {
    var d = data();
    mutator(d);
    return write(KEY, d);
  }
  function section(d, name, fallback) {
    if (!d[name] || typeof d[name] !== "object") d[name] = fallback;
    return d[name];
  }
  function esc(v) {
    return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function slugify(v) {
    return String(v || "").toLowerCase().replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "item";
  }
  function toast(msg) { if (window.adminToast) window.adminToast(msg); }
  /* Authored switch positions are the defaults until an admin flips
     one: Petition Review / Comment Moderation / New Petition Alerts
     ship ON in admin/settings.html, so they are enforced from first
     paint, not only after the first toggle click. */
  var TOGGLE_DEFAULTS = {
    "Petition Review Required": true, "Comment Moderation": true,
    "New Petition Alerts": true, "New Votes notifications": false
  };
  function toggleOn(label) {
    var t = data().toggles || {};
    return Object.prototype.hasOwnProperty.call(t, label) ? t[label] : TOGGLE_DEFAULTS[label];
  }

  /* ---------- demo people: distinct avatars + filled profiles ------ */
  var PEOPLE = {
    "Brian Modansky": { role: "Admin", occupation: "Creative director, UX/UI designer and web developer", location: "Austin, TX", about: "Creative director, UX/UI designer, web developer, entrepreneur, and digital innovator with more than 23 years of experience in the web hosting and technology industries.", skills: ["Web Design", "UX/UI", "Hosting", "Founder"], avatar: "images/avatar-brian.jpg", cover: "images/member-profile-cover.jpg" },
    "Sarah Lindqvist": { role: "Admin", occupation: "Systems administrator", location: "Denver, CO", about: "Systems administrator focused on uptime, backups, and transparent reporting for member sites. Sarah publishes the monthly uptime report and leads the backup petition work.", skills: ["Sysadmin", "Backups", "Uptime Reporting"], cover: "images/hero-uptime-data.jpg" },
    "Marcus Webb": { role: "Moderator", occupation: "Community moderator and workshop organiser", location: "Chicago, IL", about: "Community moderator and workshop organiser; runs the monthly web skills sessions for new members and keeps discussion welcoming and on topic.", skills: ["Moderation", "Workshops", "Community"], cover: "images/blog-meeting.jpg" },
    "Priya Nair": { role: "Moderator", occupation: "Full-stack developer", location: "Seattle, WA", about: "Full-stack developer working on one-click installs and the member dashboard. Priya reviews code contributions and writes the developer guides.", skills: ["Development", "WordPress", "APIs"], cover: "images/blog-php.jpg" },
    "Diego Alvarez": { role: "Member", occupation: "Support volunteer and migration specialist", location: "Phoenix, AZ", about: "Support volunteer helping new members migrate sites into the cooperative, from the first backup to DNS cutover day.", skills: ["Migration", "Support", "DNS"], cover: "images/about-redundancy.jpg" },
    "Emily Chen": { role: "Board Member", occupation: "Board member and documentation lead", location: "Portland, OR", about: "Board member and documentation contributor; helps members with first-site questions and publishes the meeting decisions in plain language.", skills: ["Governance", "Docs", "Community"], cover: "images/about-meetings-laptop.jpg" },
    "Tom Becker": { role: "Member", occupation: "Infrastructure volunteer", location: "Minneapolis, MN", about: "Infrastructure volunteer interested in green-energy upgrades for the server hall and free email hosting for every plan.", skills: ["Infrastructure", "Sustainability", "Email"], cover: "images/hero-inside-server-hall.jpg" },
    "Aisha Rahman": { role: "Member", occupation: "Infrastructure engineer", location: "Houston, TX", about: "Infrastructure engineer who writes about the server hall, cooling, and green-energy upgrades, and champions two-factor authentication for all accounts.", skills: ["Infrastructure", "Security", "Sustainability"], cover: "images/hero-inside-server-hall.jpg" },
    "Nora Fitzgerald": { role: "Member", occupation: "Security-minded member and QA tester", location: "Boston, MA", about: "Security-minded member championing two-factor authentication for all accounts and testing every TownHall release before it ships.", skills: ["Security", "QA", "Accessibility"], cover: "images/blog-servers-blue.jpg" },
    "Ken Watanabe": { role: "Member", occupation: "AI tools developer", location: "San Jose, CA", about: "Developer exploring AI help tools for the member dashboard and the GPU hardware behind them.", skills: ["AI", "Development", "GPUs"], cover: "images/blog-nvidia.jpg" },
    "John Smith": { role: "Member", occupation: "Small-business site owner", location: "Columbus, OH", about: "Long-time member who runs a small-business site on the cooperative and asks for the statistics and reports that help owners grow.", skills: ["Small Business", "Analytics"], cover: "images/blog-analytics.jpg" },
    "Lars Johansson": { role: "Member", occupation: "Network engineer", location: "Stockholm, Sweden", about: "Network engineer petitioning for IPv6 on every member site and redundant DNS with 100% uptime.", skills: ["Networking", "IPv6", "DNS"], cover: "images/blog-servers-racks.jpg" },
    "Demo Member": { role: "Member", occupation: "Cooperative member", location: "Austin, TX", about: "Demo member account for exploring TownHall: petitions, voting, meetings, forums and projects.", skills: ["Member"], cover: "images/hero-added-new-servers.jpg" }
  };
  function personFor(name) {
    var clean = String(name || "").trim().replace(/\s+/g, " ");
    if (PEOPLE[clean]) return Object.assign({ name: clean }, PEOPLE[clean]);
    var m = clean.match(/^Member #?(\d+)$/i);
    var label = m ? "Member " + m[1] : clean;
    if (!label) return null;
    return {
      name: m ? "Member #" + m[1] : clean, role: "Member",
      occupation: "Cooperative member", location: "WebHosting.coop",
      about: (m ? "Member #" + m[1] : clean) + " is a WebHosting.coop member who takes part in TownHall petitions, votes, comments and projects.",
      skills: ["Member", "Petitions", "Community"],
      avatar: "images/avatars/" + slugify(label) + ".svg",
      cover: "images/hero-added-new-servers.jpg"
    };
  }
  function avatarFor(name) {
    var p = personFor(name);
    if (!p) return prefix + "images/avatar-default.svg";
    return prefix + (p.avatar || ("images/avatars/" + slugify(p.name.replace("#", "")) + ".svg"));
  }
  function profileHref(name) {
    return prefix + "member-profile.html?member=" + encodeURIComponent(slugify(String(name || "").replace("#", "")));
  }
  function socialFor(name) {
    var s = slugify(String(name || "").replace("#", ""));
    return {
      portfolio: "https://example.com/" + s,
      github: "https://github.com/" + s.replace(/-/g, ""),
      linkedin: "https://www.linkedin.com/in/" + s,
      facebook: "https://www.facebook.com/" + s.replace(/-/g, "."),
      x: "https://x.com/" + s.replace(/-/g, ""),
      reddit: "https://www.reddit.com/user/" + s.replace(/-/g, "_")
    };
  }

  /* Blog listing page size: Admin > Settings / Blog, default 5. */
  function blogPostsPerPage(d) {
    var n = Number(((d || data()).settings || {}).blogPostsPerPage);
    if (!isFinite(n) || n < 1) return 5;
    return Math.min(50, Math.floor(n));
  }

  window.TownHallAdminLive = {
    KEY: KEY, data: data, update: update, toggleOn: toggleOn,
    blogPostsPerPage: blogPostsPerPage,
    people: PEOPLE, personFor: personFor, avatarFor: avatarFor
  };

  /* ================= public pages (synchronous) ==================== */
  function applyPublic() {
    var d = data();
    var settings = d.settings || {};
    var toggles = d.toggles || {};

    /* Maintenance mode: non-admin visitors see a notice; the login
       pages stay reachable and a signed-in admin bypasses it. */
    var adminSession = read("townhall.adminSession.v1", null);
    var loginPage = /^(login|register|forgot-password)\.html$/.test(page);
    if (toggles["Maintenance Mode"] && !loginPage &&
        !(adminSession && adminSession.role === "admin")) {
      var overlay = document.createElement("div");
      overlay.id = "th-maintenance";
      overlay.setAttribute("role", "alert");
      overlay.style.cssText = "position:fixed;inset:0;z-index:9999;background:#0d1b2e;color:#fff;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center";
      overlay.innerHTML = "<div><h1 style=\"font-size:32px;font-weight:700;margin:0 0 12px\">" +
        esc(settings.siteName || "TownHall") + " is under maintenance</h1>" +
        "<p style=\"max-width:520px;margin:0 auto 20px;line-height:1.6\">We are doing planned work and the site is temporarily unavailable to visitors. Please check back soon.</p>" +
        "<a href=\"login.html\" style=\"color:#fff;text-decoration:underline;font-weight:600\">Administrator sign in</a></div>";
      document.body.appendChild(overlay);
    }

    /* Site name from Settings -> page title. */
    if (settings.siteName && settings.siteName !== "TownHall") {
      document.title = document.title.replace(/TownHall/g, settings.siteName);
    }

    applyBlogBuiltin(d);
    applyBlogPaginationFirstPaint(d);
    applyPetitionOverrides(d);
    applyPolicies(d);
    applyRoadmapPublic(d);
    applyProjectsPublic(d);
    applyPmsPublic(d);
    applyCommentsPublic(d);
    applyBroadcasts(d);
    applyMemberProfile(d);
    paintPeople();
  }

  /* Hide listing posts past the first page before first paint;
     site.js then owns the pager buttons and page changes. */
  function applyBlogPaginationFirstPaint(d) {
    if (page !== "blog.html") return;
    var size = blogPostsPerPage(d);
    document.querySelectorAll("#blog-posts > article").forEach(function (card, i) {
      if (i >= size) card.style.display = "none";
    });
  }
  function blogSlugOf(a) {
    var href = a && a.getAttribute("href") || "";
    var m = href.match(/[?&]slug=([^&]+)/);
    return m ? decodeURIComponent(m[1]) : "";
  }
  function applyBlogBuiltin(d) {
    var overrides = d.blogBuiltin || {};
    if (!Object.keys(overrides).length) return;
    /* Listing cards */
    document.querySelectorAll("#blog-posts article").forEach(function (card) {
      var link = card.querySelector("h3.title a, h3 a");
      var slug = blogSlugOf(link);
      var o = overrides[slug];
      if (!o) return;
      if (o.status && o.status !== "published") { card.remove(); return; }
      if (o.title && link) link.textContent = o.title;
      if (o.excerpt) {
        var ps = card.querySelectorAll("p");
        if (ps[1]) ps[1].textContent = o.excerpt;
      }
    });
    /* Featured slider slides + dots (before site.js wires the slider) */
    var slider = document.querySelector("[data-slider][data-autorotate]");
    if (slider) {
      slider.querySelectorAll(".slider-slide").forEach(function (slide) {
        var link = slide.querySelector("h3 a, a[href*='blog-post']");
        var slug = blogSlugOf(link);
        var o = overrides[slug];
        if (!o) return;
        if ((o.status && o.status !== "published") || o.featured === false) {
          slide.remove();
          slider.querySelectorAll(".slider-dot").forEach(function (dot) {
            if ((dot.getAttribute("aria-label") || "").indexOf(o.originalTitle || "\0") !== -1) dot.remove();
          });
          return;
        }
        if (o.title) {
          slide.querySelectorAll("h2, h3 a").forEach(function (h) { h.textContent = o.title; });
        }
      });
      /* Featuring a built-in that is not in the authored slider adds
         its slide (cloned pattern, listing image/title/link) + dot. */
      var track = slider.querySelector(".slider-track");
      var dotBar = slider.querySelector("[data-slide-to]") &&
        slider.querySelector("[data-slide-to]").parentNode;
      Object.keys(overrides).forEach(function (slug) {
        var o = overrides[slug];
        if (!o || o.featured !== true || (o.status && o.status !== "published")) return;
        var present = Array.prototype.some.call(slider.querySelectorAll(".slider-slide"), function (slide) {
          var link = slide.querySelector("h3 a, a[href*='blog-post']");
          return blogSlugOf(link) === slug;
        });
        if (present || !track) return;
        var pattern = track.querySelector(".slider-slide");
        if (!pattern) return;
        var card = Array.prototype.filter.call(
          document.querySelectorAll("#blog-posts article"), function (c) {
            return blogSlugOf(c.querySelector("h3.title a, h3 a")) === slug;
          })[0];
        var slide = pattern.cloneNode(true);
        slide.querySelectorAll("a[href*='blog-post']").forEach(function (a) {
          a.href = "blog-post.html?slug=" + slug;
        });
        var title = o.title || o.originalTitle || slug;
        slide.querySelectorAll("h2, h3 a").forEach(function (h) { h.textContent = title; });
        var cardImg = card && card.querySelector("img");
        var slideImg = slide.querySelector("img");
        if (cardImg && slideImg) { slideImg.src = cardImg.getAttribute("src"); slideImg.alt = title; }
        track.appendChild(slide);
        if (dotBar) {
          var dotPattern = dotBar.querySelector("[data-slide-to]");
          if (dotPattern) {
            var dot = dotPattern.cloneNode(true);
            dot.className = dot.className.replace("bg-brand", "bg-gray-300");
            dot.setAttribute("aria-label", "Slide: " + title);
            dotBar.appendChild(dot);
          }
        }
      });
      slider.querySelectorAll("[data-slide-to]").forEach(function (dot, i) {
        dot.dataset.slideTo = String(i);
      });
    }
  }

  function applyPetitionOverrides(d) {
    var overrides = d.petitionOverrides || {};
    document.querySelectorAll("[data-petition-slug]").forEach(function (row) {
      var o = overrides[row.getAttribute("data-petition-slug")];
      if (!o) return;
      var titleEl = row.querySelector(".title a, h3 a, h2 a");
      if (titleEl && o.title) titleEl.textContent = o.title;
      if (o.desc) {
        var desc = Array.prototype.slice.call(row.querySelectorAll("p"))
          .filter(function (el) { return !el.querySelector("a"); })[0];
        if (desc) desc.textContent = o.desc;
      }
    });
  }

  var POLICY_PAGES = {
    "privacy.html": "privacy", "privacy-public.html": "privacy",
    "terms-of-service.html": "terms", "terms-of-service-public.html": "terms",
    "cookie-policy.html": "cookie", "cookie-policy-public.html": "cookie",
    "privacy-settings.html": "privacy-settings"
  };
  function applyPolicies(d) {
    var key = POLICY_PAGES[page];
    if (!key) return;
    var p = (d.policies || {})[key];
    if (!p) return;
    var main = document.querySelector("main");
    if (!main) return;
    if (p.published === false) {
      main.innerHTML = "<section style=\"max-width:760px;margin:0 auto;padding:24px 0\">" +
        "<h1 style=\"font-size:30px;font-weight:700\">" + esc(p.title || "Policy") + "</h1>" +
        "<p style=\"margin-top:16px;line-height:1.7\">This policy is currently unpublished by the administrators. Please check back later or contact the cooperative.</p></section>";
      return;
    }
    if (!p.edited) return;
    var paras = String(p.body || "").split(/\n\s*\n/).filter(Boolean)
      .map(function (t) { return "<p style=\"margin-top:14px;line-height:1.75\">" + esc(t) + "</p>"; }).join("");
    main.innerHTML = "<section style=\"max-width:760px;margin:0 auto;padding:24px 0\">" +
      "<h1 style=\"font-size:30px;font-weight:700\">" + esc(p.title) + "</h1>" +
      "<p style=\"margin-top:8px;color:#64748b\">Last updated: " + esc(p.date || "") + "</p>" + paras + "</section>";
    document.title = p.title + " | TownHall";
  }

  function roadmapCards() {
    /* Only the roadmap list itself: sidebar/other h3s must never be
       treated as cards (climbing ancestors from them reaches the
       whole grid and would delete the page). */
    var list = document.getElementById("roadmap-list");
    if (!list) return [];
    return Array.prototype.slice.call(list.children).filter(function (el) {
      return el.querySelector && el.querySelector("h3");
    });
  }
  var ROADMAP_STATUS = { "draft": "BACKLOG", "scheduled": "SCHEDULED", "in-progress": "IN PROGRESS", "completed": "COMPLETED" };
  function paintRoadmapCard(card, item, index) {
    var h = card.querySelector("h3 a, h3");
    if (h) h.textContent = item.title;
    var num = Array.prototype.slice.call(card.querySelectorAll("*"))
      .filter(function (el) { return /^\d+\.$/.test(el.textContent.trim()) && !el.children.length; })[0];
    if (num) num.textContent = (index + 1) + ".";
    var statusEls = Array.prototype.slice.call(card.querySelectorAll("div, span, p"))
      .filter(function (el) { return !el.children.length && /^(BACKLOG|IN PROGRESS|SCHEDULED|COMPLETED)$/.test(el.textContent.trim()); });
    statusEls.forEach(function (el) { el.textContent = ROADMAP_STATUS[item.status] || "BACKLOG"; });
    card.querySelectorAll("p").forEach(function (p) {
      if (/Project Status:/.test(p.textContent)) {
        p.innerHTML = p.innerHTML.replace(/(Project Status:<\/strong>)\s*[^<]*/i,
          "$1 " + esc((ROADMAP_STATUS[item.status] || "Backlog").toLowerCase().replace(/\b\w/g, function (c) { return c.toUpperCase(); })));
      }
      if (/Expected Release:/.test(p.textContent) && item.when) {
        p.innerHTML = p.innerHTML.replace(/(Expected Release:<\/strong>)\s*[^<]*/i, "$1 " + esc(item.when));
      }
      if (/^Objective:/.test(p.textContent.trim()) && item.desc) {
        p.innerHTML = "<strong class=\"text-brand\">Objective:</strong> " + esc(item.desc);
      }
    });
    if (item.votes != null) {
      var vc = card.querySelector(".vote-count");
      if (vc) vc.textContent = item.votes;
    }
  }
  function applyRoadmapPublic(d) {
    if (page !== "roadmap-and-priorities.html" || !Array.isArray(d.roadmap)) return;
    var cards = roadmapCards();
    if (!cards.length) return;
    var parent = cards[0].parentNode;
    var pattern = cards[0].cloneNode(true);
    cards.forEach(function (c) { c.remove(); });
    d.roadmap.forEach(function (item, i) {
      var card = pattern.cloneNode(true);
      paintRoadmapCard(card, item, i);
      parent.appendChild(card);
    });
  }


  /* Built-in projects/sprints/tasks (admin/projects.html + admin/pms.html
     authored rows, incl. the 10 projects and 10 sprints added
     2026-12-16). Public PMS statistics are computed from these plus
     whatever admins change in this browser. */
  var DEFAULT_PROJECTS = [{"name": "Add website statistics to the homepage", "owner": "Brian / Web Team", "sprint": "Sprint 14", "progress": 72, "status": "on-track", "updated": "Dec 10, 2026", "desc": "Member-visible usage and uptime statistics on the homepage."}, {"name": "Upgrade RAM on all servers", "owner": "Infrastructure Team", "sprint": "Sprint 14", "progress": 45, "status": "at-risk", "updated": "Dec 9, 2026", "desc": "Memory upgrades across the fleet for faster member sites."}, {"name": "Update to the TOS", "owner": "Board / Policy", "sprint": "Sprint 13", "progress": 90, "status": "on-track", "updated": "Dec 8, 2026", "desc": "Plain-language terms of service, including a short explainer video."}, {"name": "Infrastructure and Financial Reporting", "owner": "Finance Team", "sprint": "Sprint 14", "progress": 58, "status": "on-track", "updated": "Dec 10, 2026", "desc": "Transparent infrastructure and finance reports for members."}, {"name": "TownHall voting history export", "owner": "Brian / Web Team", "sprint": "Sprint 15", "progress": 15, "status": "planning", "updated": "Dec 6, 2026", "desc": "Export your petition voting history as a downloadable file."}, {"name": "Board meeting notes archive", "owner": "Secretary / Board", "sprint": "Sprint 13", "progress": 100, "status": "completed", "updated": "Dec 2, 2026", "desc": "Searchable archive of board meeting notes and decisions."}, {"name": "Cooperative webhosting landing refresh", "owner": "Design Team", "sprint": "Sprint 15", "progress": 30, "status": "planning", "updated": "Dec 5, 2026", "desc": "Refreshed landing pages explaining cooperative hosting."}, {"name": "Member profile experience badges", "owner": "Community Team", "sprint": "Sprint 14", "progress": 64, "status": "at-risk", "updated": "Dec 9, 2026", "desc": "Badges recognizing member skills and contributions."}, {"name": "Two-factor authentication for member accounts", "owner": "Security Team", "sprint": "Sprint 16", "progress": 35, "status": "on-track", "updated": "Dec 15, 2026", "desc": "Authenticator-app codes for every member account, rolled out admins first."}, {"name": "Nightly backup restore testing", "owner": "Infrastructure Team", "sprint": "Sprint 16", "progress": 62, "status": "on-track", "updated": "Dec 15, 2026", "desc": "Automated restore drills that prove nightly snapshots actually recover member sites."}, {"name": "Free site migration program", "owner": "Support Team", "sprint": "Sprint 17", "progress": 48, "status": "on-track", "updated": "Dec 14, 2026", "desc": "Volunteer-led migrations for new members joining from other hosts."}, {"name": "IPv6 dual-stack rollout", "owner": "Network Team", "sprint": "Sprint 17", "progress": 25, "status": "planning", "updated": "Dec 13, 2026", "desc": "IPv6 addresses for every member site alongside existing IPv4 service."}, {"name": "One-click WordPress installs", "owner": "Web Team", "sprint": "Sprint 16", "progress": 80, "status": "on-track", "updated": "Dec 15, 2026", "desc": "Hardened one-click WordPress with automatic updates and snapshots."}, {"name": "Green energy server hall plan", "owner": "Infrastructure Team", "sprint": "Sprint 18", "progress": 18, "status": "planning", "updated": "Dec 12, 2026", "desc": "Efficiency upgrades and renewable matching for the server hall."}, {"name": "Member workshop series", "owner": "Community Team", "sprint": "Sprint 17", "progress": 55, "status": "on-track", "updated": "Dec 14, 2026", "desc": "Monthly hands-on workshops teaching hosting, security, and site-building."}, {"name": "Transparent pricing report", "owner": "Finance Team", "sprint": "Sprint 18", "progress": 40, "status": "at-risk", "updated": "Dec 11, 2026", "desc": "Plain-language breakdown of where membership fees go, published quarterly."}, {"name": "Anycast DNS expansion", "owner": "Network Team", "sprint": "Sprint 19", "progress": 30, "status": "planning", "updated": "Dec 10, 2026", "desc": "More anycast locations so member domains resolve fast everywhere."}, {"name": "Petition discussion improvements", "owner": "Brian / Web Team", "sprint": "Sprint 19", "progress": 22, "status": "planning", "updated": "Dec 10, 2026", "desc": "Threaded discussion and notifications for petitions members follow."}];
  var DEFAULT_SPRINTS = [{"name": "Release 1.2", "goal": "Ship board-approved petition projects", "start": "2026-12-01", "end": "2026-12-14", "status": "in-progress"}, {"name": "Release 1.1", "goal": "Terms summary and statistics groundwork", "start": "2026-11-17", "end": "2026-11-28", "status": "completed"}, {"name": "Release 1.3", "goal": "Homepage statistics and DNS redundancy", "start": "2026-12-15", "end": "2026-12-28", "status": "scheduled"}, {"name": "Release 1.4", "goal": "Two-factor authentication and backup restore drills", "start": "2026-12-29", "end": "2027-01-11", "status": "scheduled"}, {"name": "Release 1.5", "goal": "Site migration program and WordPress one-click installs", "start": "2027-01-12", "end": "2027-01-25", "status": "scheduled"}, {"name": "Release 1.6", "goal": "IPv6 dual-stack pilot for member sites", "start": "2027-01-26", "end": "2027-02-08", "status": "scheduled"}, {"name": "Release 1.7", "goal": "Member workshops and transparent pricing report", "start": "2027-02-09", "end": "2027-02-22", "status": "scheduled"}, {"name": "Release 1.8", "goal": "Anycast DNS expansion and petition discussion", "start": "2027-02-23", "end": "2027-03-08", "status": "scheduled"}, {"name": "Release 1.9", "goal": "Green energy hall upgrades phase one", "start": "2027-03-09", "end": "2027-03-22", "status": "scheduled"}, {"name": "Release 2.0", "goal": "TownHall mobile experience refresh", "start": "2027-03-23", "end": "2027-04-05", "status": "scheduled"}, {"name": "Release 2.1", "goal": "Member directory with expertise search", "start": "2027-04-06", "end": "2027-04-19", "status": "scheduled"}, {"name": "Release 2.2", "goal": "Community support fund launch", "start": "2027-04-20", "end": "2027-05-03", "status": "scheduled"}, {"name": "Release 2.3", "goal": "Accessibility audit fixes across TownHall", "start": "2027-05-04", "end": "2027-05-17", "status": "scheduled"}];
  var DEFAULT_TICKETS = [{"code": "TIS-37", "title": "Add website statistics to the homepage", "project": "Add website statistics to the homepage", "sprint": "Release 1.2", "status": "in-progress", "priority": "High", "points": 5, "assignee": "Brian Modansky"}, {"code": "BRI-11", "title": "Add global DNS redundancy \u2014 100% uptime", "project": "Anycast DNS expansion", "sprint": "Release 1.2", "status": "in-progress", "priority": "High", "points": 8, "assignee": "Marcus Webb"}, {"code": "SUM-77", "title": "Build TownHall in Next.js and React", "project": "TownHall voting history export", "sprint": "Release 1.2", "status": "in-progress", "priority": "Medium", "points": 13, "assignee": "Brian Modansky"}, {"code": "PRO-37", "title": "Make TOS into an understandable video", "project": "Update to the TOS", "sprint": "Release 1.2", "status": "in-review", "priority": "Medium", "points": 5, "assignee": "Priya Nair"}, {"code": "PRO-22", "title": "Make terms of service into an understandable video", "project": "Update to the TOS", "sprint": "Backlog", "status": "open", "priority": "High", "points": 5, "assignee": "Unassigned"}, {"code": "MOD-322", "title": "Write a technical brief for the developers", "project": "Infrastructure and Financial Reporting", "sprint": "Backlog", "status": "open", "priority": "Low", "points": 8, "assignee": "Brian Modansky"}, {"code": "BRI-23", "title": "Add extra RAM to all servers", "project": "Upgrade RAM on all servers", "sprint": "Backlog", "status": "open", "priority": "Medium", "points": 3, "assignee": "Sarah Lindqvist"}, {"code": "URL-23", "title": "Add global DNS redundancy \u2014 100% uptime", "project": "Anycast DNS expansion", "sprint": "Release 1.1", "status": "completed", "priority": "High", "points": 8, "assignee": "Emily Chen"}, {"code": "SEC-41", "title": "Authenticator enrollment for admin accounts", "project": "Two-factor authentication for member accounts", "sprint": "Release 1.4", "status": "open", "priority": "High", "points": 5, "assignee": "Nora Fitzgerald"}, {"code": "BAK-42", "title": "Weekly restore drill report", "project": "Nightly backup restore testing", "sprint": "Release 1.4", "status": "open", "priority": "High", "points": 3, "assignee": "Sarah Lindqvist"}, {"code": "MIG-43", "title": "Migration intake form and checklist", "project": "Free site migration program", "sprint": "Release 1.5", "status": "open", "priority": "Medium", "points": 5, "assignee": "Diego Alvarez"}, {"code": "IPV-44", "title": "IPv6 firewall rules for dual-stack", "project": "IPv6 dual-stack rollout", "sprint": "Release 1.6", "status": "open", "priority": "Medium", "points": 8, "assignee": "Lars Johansson"}, {"code": "WP-45", "title": "One-click WordPress staging clone", "project": "One-click WordPress installs", "sprint": "Release 1.5", "status": "in-progress", "priority": "Medium", "points": 5, "assignee": "Priya Nair"}, {"code": "GRN-46", "title": "Server hall power metering dashboard", "project": "Green energy server hall plan", "sprint": "Release 1.9", "status": "open", "priority": "Low", "points": 8, "assignee": "Aisha Rahman"}, {"code": "WS-47", "title": "Workshop calendar and signup page", "project": "Member workshop series", "sprint": "Release 1.7", "status": "in-progress", "priority": "Low", "points": 3, "assignee": "Marcus Webb"}, {"code": "FIN-48", "title": "Membership fee breakdown chart", "project": "Transparent pricing report", "sprint": "Release 1.7", "status": "open", "priority": "Medium", "points": 5, "assignee": "Emily Chen"}, {"code": "DNS-49", "title": "Anycast location health checks", "project": "Anycast DNS expansion", "sprint": "Release 1.8", "status": "open", "priority": "High", "points": 5, "assignee": "Ken Watanabe"}, {"code": "PET-50", "title": "Petition discussion notifications", "project": "Petition discussion improvements", "sprint": "Release 1.8", "status": "open", "priority": "Medium", "points": 5, "assignee": "Brian Modansky"}];
  function effectiveProjects(d) {
    return (Array.isArray(d.projects) && d.projects.length) ? d.projects : DEFAULT_PROJECTS;
  }
  function effectiveSprints(d) {
    var pms = d.pms || {};
    var overrides = pms.sprintOverrides || {};
    return DEFAULT_SPRINTS.concat(pms.sprints || []).map(function (sp) {
      return Object.assign({}, sp, overrides[sp.name] || {});
    }).filter(function (sp) { return !sp.deleted; });
  }
  function effectiveTickets(d) {
    var pms = d.pms || {};
    var tickets = pms.tickets || {};
    return DEFAULT_TICKETS.concat(pms.addedTickets || []).map(function (t) {
      return Object.assign({}, t, tickets[t.code] || {});
    }).filter(function (t) { return !t.deleted; });
  }
  function countBy(list, key) {
    var out = {};
    list.forEach(function (x) { out[x[key]] = (out[x[key]] || 0) + 1; });
    return out;
  }

  function applyProjectsPublic(d) {
    var projects = effectiveProjects(d);
    if (page === "roadmap-and-priorities.html" && !Array.isArray(d.roadmap)) {
      /* Projects without a roadmap edit still show on the roadmap. */
      roadmapCards().forEach(function (card) {
        var h = card.querySelector("h3");
        var match = projects.filter(function (p) {
          return h && p.name.toLowerCase() === h.textContent.trim().toLowerCase();
        })[0];
        if (!match) return;
        if (match.status === "archived") { card.remove(); return; }
        paintRoadmapCard(card, {
          title: match.name, desc: match.desc,
          status: match.status === "completed" ? "completed" : "in-progress"
        }, 0);
      });
    }
    if (/inverted-project-management-system/.test(page)) {
      var main = document.querySelector("main");
      if (!main || document.getElementById("th-admin-projects")) return;
      var visible = projects.filter(function (p) { return p.status !== "archived"; });
      var section = document.createElement("section");
      section.id = "th-admin-projects";
      section.style.cssText = "margin:24px 0;border:1px solid #dbe9f3;border-radius:12px;padding:18px;background:#f8fbfe";
      section.innerHTML = "<h2 style=\"font-size:20px;font-weight:700\">Projects (" + visible.length + ")</h2>" +
        "<ul style=\"margin-top:10px;line-height:1.9\">" + visible.map(function (p) {
          return "<li><a href=\"" + projectUrl(p) + "\" style=\"color:#155282;text-decoration:underline\"><strong>" + esc(p.name) + "</strong></a> — " + esc(p.status) +
            " · " + esc(p.progress) + "% · " + esc(p.owner) + " · " + esc(p.sprint || "") + "</li>";
        }).join("") + "</ul>";
      main.appendChild(section);
    }
  }


  function slugify(text) {
    return String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  function projectUrl(p) { return "project.html?project=" + encodeURIComponent(slugify(p.name)); }
  function ticketUrl(t) {
    return "project-management-individual-page.html?ticket=" + encodeURIComponent(t.code) +
      "&title=" + encodeURIComponent(t.title);
  }
  var STATUS_LABEL = { "open": "OPEN", "in-progress": "IN PROGRESS", "in-review": "IN REVIEW",
    "completed": "DONE", "planning": "BACKLOG", "on-track": "ON TRACK", "at-risk": "AT RISK" };
  function applyBacklogPublic(d) {
    if (page !== "inverted-project-management-system-backlogs.html") return;
    var list = document.getElementById("backlog-list");
    if (!list) return;
    var projects = effectiveProjects(d).filter(function (p) { return p.status !== "archived"; });
    var backlogged = projects.filter(function (p) { return p.status === "planning"; });
    var tickets = effectiveTickets(d);
    var groups = {};
    tickets.forEach(function (t) { (groups[t.sprint || "Backlog"] = groups[t.sprint || "Backlog"] || []).push(t); });
    var order = Object.keys(groups).sort(function (a, b) {
      if (a === "Backlog") return 1; if (b === "Backlog") return -1; return a < b ? -1 : 1;
    });
    list.innerHTML =
      '<section class="mt-6 rounded-xl bg-[#f3f4f6] p-4 md:p-6" aria-label="Backlogged projects">' +
      '<h3 class="text-2xl font-bold">Backlogged Projects <span class="font-normal">(' + backlogged.length + ' Projects)</span></h3>' +
      '<div class="mt-4 rounded-lg bg-white px-3 py-2 md:px-5">' +
      (backlogged.length ? backlogged.map(function (p) {
        return '<div class="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-gray-300 py-4 md:flex-nowrap md:gap-4">' +
          '<a href="' + projectUrl(p) + '" class="dashed-link text-lg font-bold md:text-xl">' + esc(p.name) + "</a>" +
          '<span class="text-base text-gray-600">' + esc(p.owner) + " · " + esc(p.sprint || "") + " · " + esc(p.progress) + "%</span>" +
          '<span class="ml-auto shrink-0 rounded-md bg-[#dbeafe] px-3 py-1.5 font-bold text-[#1e40af] md:px-4">BACKLOG</span></div>';
      }).join("") : '<p class="py-4 text-lg">No projects are currently backlogged.</p>') +
      "</div></section>" +
      order.map(function (name) {
        var items = groups[name];
        return '<section class="mt-6 rounded-xl bg-[#f3f4f6] p-4 md:p-6" aria-label="' + esc(name) + '">' +
          '<h3 class="text-2xl font-bold">' + esc(name === "Backlog" ? "Backlog" : name + " Sprint") +
          ' <span class="font-normal">(' + items.length + ' Issues)</span></h3>' +
          '<div class="mt-4 rounded-lg bg-white px-3 py-2 md:px-5">' + items.map(function (t) {
            var proj = projects.filter(function (p) { return p.name === t.project; })[0];
            return '<div class="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-gray-300 py-4 md:flex-nowrap md:gap-4">' +
              '<a href="' + ticketUrl(t) + '" class="dashed-link shrink-0 text-lg font-bold md:text-xl' +
                (t.status === "completed" ? " line-through" : "") + '">' + esc(t.code) + "</a>" +
              '<span class="order-3 min-w-0 basis-full text-xl md:order-none md:basis-auto">' +
                '<a href="' + ticketUrl(t) + '" class="hover:underline">' + esc(t.title) + "</a>" +
                (proj ? '<span class="block text-base text-gray-600">Project: <a class="text-brand hover:underline" href="' +
                  projectUrl(proj) + '">' + esc(proj.name) + "</a> · " + esc(t.priority) + " · " + esc(t.assignee) + "</span>" : "") +
              "</span>" +
              '<span class="ml-auto shrink-0 rounded-md ' + (t.status === "completed" ? "bg-[#d1fae5]" : "bg-[#dbeafe]") +
                ' px-3 py-1.5 font-bold text-[#1e40af] md:px-4">' + (STATUS_LABEL[t.status] || esc(t.status)) + "</span></div>";
          }).join("") + "</div></section>";
      }).join("");
    var nav = document.querySelector("nav.pagination");
    if (nav) nav.style.display = "none";
    var h2 = document.querySelector("main h2");
    if (h2) h2.textContent = "Backlog — " + backlogged.length + " backlogged projects · " + tickets.length + " issues";
  }
  function applyProjectPage(d) {
    if (page !== "project.html") return;
    var slug = new URLSearchParams(location.search).get("project") || "";
    var projects = effectiveProjects(d).filter(function (p) { return p.status !== "archived"; });
    var p = projects.filter(function (x) { return slugify(x.name) === slug; })[0] || projects[0];
    if (!p) return;
    document.title = p.name + " — Project — WebHosting.coop";
    var crumb = document.querySelector("[data-breadcrumb]");
    if (crumb) crumb.innerHTML = '<a href="index.html" class="text-black hover:text-brand">Home</a> ' +
      '<span aria-hidden="true">/</span> <a href="inverted-project-management-system.html" class="text-black hover:text-brand">Projects</a> ' +
      '<span aria-hidden="true">/</span> <a href="inverted-project-management-system-backlogs.html" class="text-black hover:text-brand">Backlog</a> ' +
      '<span aria-hidden="true">/</span> <a href="' + projectUrl(p) + '" aria-current="page" class="text-black hover:text-brand">' + esc(p.name) + "</a>";
    var mount = document.getElementById("project-detail");
    if (!mount) return;
    var items = effectiveTickets(d).filter(function (t) { return t.project === p.name; });
    var others = projects.filter(function (x) { return x.status === "planning" && x.name !== p.name; });
    mount.innerHTML =
      '<h1 class="text-4xl font-bold">' + esc(p.name) + "</h1>" +
      '<p class="mt-3 text-lg"><strong>Status:</strong> ' + (p.status === "planning" ? "Backlog" : esc(p.status)) +
        " · <strong>Owner:</strong> " + esc(p.owner) + " · <strong>Sprint:</strong> " + esc(p.sprint || "—") +
        " · <strong>Updated:</strong> " + esc(p.updated || "") + "</p>" +
      '<div class="mt-4 h-4 w-full max-w-xl rounded bg-gray-200"><div class="h-4 rounded bg-brand" style="width:' +
        Math.max(0, Math.min(100, Number(p.progress) || 0)) + '%"></div></div>' +
      '<p class="mt-1">' + esc(p.progress) + "% complete</p>" +
      '<h2 class="mt-8 text-2xl font-bold">About this project</h2><p class="mt-2 text-lg">' +
        esc(p.desc || ("Work on " + p.name + " for WebHosting.coop members, tracked in " + (p.sprint || "the backlog") + ".")) + "</p>" +
      '<h2 class="mt-8 text-2xl font-bold">Backlog items (' + items.length + ')</h2>' +
      (items.length ? '<ul class="mt-3 space-y-2 text-lg">' + items.map(function (t) {
        return '<li><a class="dashed-link font-bold" href="' + ticketUrl(t) + '">' + esc(t.code) + "</a> " +
          '<a class="hover:underline" href="' + ticketUrl(t) + '">' + esc(t.title) + "</a> — " +
          (STATUS_LABEL[t.status] || esc(t.status)) + " · " + esc(t.priority) + " · " + esc(t.assignee) +
          " · " + esc(t.sprint || "Backlog") + "</li>";
      }).join("") + "</ul>" : '<p class="mt-2 text-lg">No backlog items yet for this project.</p>') +
      '<h2 class="mt-8 text-2xl font-bold">Other backlogged projects</h2><ul class="mt-3 space-y-2 text-lg">' +
      others.map(function (x) {
        return '<li><a class="text-brand hover:underline" href="' + projectUrl(x) + '">' + esc(x.name) + "</a> — " + esc(x.owner) + "</li>";
      }).join("") + "</ul>" +
      '<p class="mt-8"><a class="text-brand hover:underline" href="inverted-project-management-system-backlogs.html">← Back to Backlog</a> · ' +
      '<a class="text-brand hover:underline" href="inverted-project-management-system.html">All projects &amp; sprints</a></p>';
  }

  function applyExpertsPage() {
    if (page !== "experts.html") return;
    var mount = document.getElementById("experts-list");
    if (!mount) return;
    var tag = (new URLSearchParams(location.search).get("tag") || "").trim();
    var people = Object.keys(PEOPLE).map(function (name) { return personFor(name); });
    var matched = tag ? people.filter(function (p) {
      return p.skills.some(function (sk) { return sk.toLowerCase() === tag.toLowerCase(); }) ||
        p.occupation.toLowerCase().indexOf(tag.toLowerCase()) !== -1 ||
        p.name.toLowerCase() === tag.toLowerCase();
    }) : people;
    var shown = matched.length ? matched : people;
    var crumb = document.querySelector("[data-breadcrumb]");
    if (crumb) crumb.innerHTML = '<a href="index.html" class="text-black hover:text-brand">Home</a> ' +
      '<span aria-hidden="true">/</span> <a href="experts.html" aria-current="page" class="text-black hover:text-brand">Subject Matter Experts</a>';
    mount.innerHTML = '<h1 class="text-4xl font-bold">Subject Matter Experts</h1>' +
      '<p class="mt-3 text-lg">' + (tag
        ? (matched.length ? "Members with expertise in <strong>" + esc(tag) + "</strong>:"
                          : "No member lists <strong>" + esc(tag) + "</strong> yet — showing all experts:")
        : "Find a member who knows the subject. Select a tag to filter.") + "</p>" +
      '<div class="mt-6 grid gap-4 sm:grid-cols-2">' + shown.map(function (p) {
        return '<div class="rounded-xl border border-[#c9dcee] bg-[#f8fbfe] p-5">' +
          '<div class="flex items-center gap-4"><img src="' + avatarFor(p.name) + '" alt="' + esc(p.name) +
          '" class="h-16 w-16 rounded-full object-cover"><div>' +
          '<a class="text-xl font-bold text-brand hover:underline" href="' + profileHref(p.name) + '">' + esc(p.name) + "</a>" +
          '<p>' + esc(p.role) + " · " + esc(p.occupation) + " · " + esc(p.location) + "</p></div></div>" +
          '<p class="mt-3">' + esc(p.about) + "</p>" +
          '<p class="mt-3 flex flex-wrap gap-2">' + p.skills.map(function (sk) {
            return '<a class="rounded-md bg-[#e8f1f8] px-3 py-1 font-semibold text-brand hover:underline" href="experts.html?tag=' +
              encodeURIComponent(sk) + '">' + esc(sk) + "</a>";
          }).join("") + "</p></div>";
      }).join("") + "</div>";
  }
  function linkifyExpertTags() {
    document.querySelectorAll("a[href='#']").forEach(function (a) {
      if (/Subject Expert/i.test(a.textContent)) a.href = "experts.html";
    });
    document.querySelectorAll(".expert-tag").forEach(function (pill) {
      var node = pill.childNodes[0];
      if (!node || node.nodeType !== 3 || !node.textContent.trim()) return;
      var tag = node.textContent.trim();
      var link = document.createElement("a");
      link.href = "experts.html?tag=" + encodeURIComponent(tag);
      link.className = "hover:underline"; link.textContent = tag;
      pill.replaceChild(link, node);
    });
  }

  /* Subject Expert badge only when the person's profile tags actually
     match this page's title/content; otherwise remove shield + link. */
  function applyExpertBadges() {
    var content = "";
    document.querySelectorAll("main h1, main h2, main article p").forEach(function (el) {
      content += " " + el.textContent.toLowerCase();
    });
    document.querySelectorAll('img[src*="comment-shield"]').forEach(function (shield) {
      var unit = shield.closest("h3, article, section, div") || shield.parentElement;
      var link = unit ? Array.prototype.slice.call(unit.querySelectorAll("a"))
        .filter(function (a) { return /Subject Expert/i.test(a.textContent) || a.dataset.thExpert; })[0] : null;
      var name = "";
      var names = Object.keys(PEOPLE);
      var text = unit ? unit.textContent : "";
      name = names.filter(function (n) { return text.indexOf(n) !== -1; })[0] || "";
      var person = name && PEOPLE[name] ? personFor(name) : null;
      var matched = person ? person.skills.filter(function (sk) {
        return content.indexOf(sk.toLowerCase()) !== -1;
      })[0] : null;
      if (!matched) {
        shield.remove();
        if (link) link.remove();
      } else if (link) {
        link.textContent = "(Subject Expert: " + matched + ")";
        link.href = "experts.html?tag=" + encodeURIComponent(matched);
        link.dataset.thExpert = "1";
      }
    });
  }
  function applyPmsPublic(d) {
    applyExpertsPage();
    linkifyExpertTags();
    applyBacklogPublic(d);
    applyProjectPage(d);
    var pms = d.pms || {};
    var tickets = pms.tickets || {};
    if (Object.keys(tickets).length) {
      document.querySelectorAll("body *").forEach(function (el) {
        if (el.children.length || !el.textContent) return;
        var code = el.textContent.trim();
        if (!tickets[code]) return;
        var row = el;
        for (var i = 0; i < 5 && row; i++) {
          var statusEl = Array.prototype.slice.call(row.querySelectorAll("*"))
            .filter(function (n) {
              return !n.children.length &&
                /^(IN PROGRESS|IN PROGESS|DONE|OPEN|IN REVIEW|COMPLETED)$/i.test(n.textContent.trim());
            })[0];
          if (statusEl) {
            statusEl.textContent = tickets[code].status === "completed" ? "DONE" : "IN PROGRESS";
            break;
          }
          row = row.parentElement;
        }
      });
    }
    if (/inverted-project-management-system/.test(page)) {
      var sprints = effectiveSprints(d);
      var main = document.querySelector("main");
      if (main && !document.getElementById("th-admin-sprints")) {
        var section = document.createElement("section");
        section.id = "th-admin-sprints";
        section.style.cssText = "margin:24px 0;border:1px solid #dbe9f3;border-radius:12px;padding:18px;background:#fff";
        section.innerHTML = "<h2 style=\"font-size:20px;font-weight:700\">Sprints (" + sprints.length + ")</h2>" +
          "<ul style=\"margin-top:10px;line-height:1.9\">" + sprints.map(function (s) {
            return "<li><strong>" + esc(s.name) + "</strong> — " + esc(s.status || "scheduled") +
              " · " + esc(s.goal) + " · " + esc(s.start) + " – " + esc(s.end) + "</li>";
          }).join("") + "</ul>";
        main.appendChild(section);
      }
      /* Live sprint/task statistics, computed from the same data the
         admin PMS page manages. */
      var main2 = document.querySelector("main");
      if (main2 && !document.getElementById("th-sprint-statistics")) {
        var sprintCounts = countBy(sprints, "status");
        var ticketCounts = countBy(effectiveTickets(d), "status");
        var projectCounts = countBy(effectiveProjects(d).filter(function (p) {
          return p.status !== "archived";
        }), "status");
        var stats = document.createElement("section");
        stats.id = "th-sprint-statistics";
        stats.style.cssText = "margin:24px 0;border:1px solid #dbe9f3;border-radius:12px;padding:18px;background:#f8fbfe";
        stats.innerHTML = "<h2 style=\"font-size:20px;font-weight:700\">Sprint Statistics</h2>" +
          "<ul style=\"margin-top:10px;line-height:1.9\">" +
          "<li>Sprints: " + sprints.length + " total · " + (sprintCounts["in-progress"] || 0) +
            " in progress · " + (sprintCounts.scheduled || 0) + " scheduled · " +
            (sprintCounts.completed || 0) + " completed</li>" +
          "<li>Tasks: " + effectiveTickets(d).length + " total · " + (ticketCounts.open || 0) +
            " to do · " + (ticketCounts["in-progress"] || 0) + " in progress · " +
            (ticketCounts["in-review"] || 0) + " in review · " + (ticketCounts.completed || 0) + " done</li>" +
          "<li>Projects: " + Object.keys(projectCounts).reduce(function (n, k) { return n + projectCounts[k]; }, 0) +
            " active · " + (projectCounts["on-track"] || 0) + " on track · " +
            (projectCounts["at-risk"] || 0) + " at risk · " + (projectCounts.planning || 0) +
            " planning · " + (projectCounts.completed || 0) + " completed</li></ul>";
        main2.appendChild(stats);
      }
    }
  }

  function applyCommentsPublic(d) {
    var comments = d.comments || {};
    var keys = Object.keys(comments);
    if (!keys.length) return;
    var section = document.querySelector('section[aria-label="Comments"]');
    if (!section) return;
    var units = Array.prototype.slice.call(section.children);
    units.forEach(function (unit) {
      var text = unit.textContent.replace(/\s+/g, " ");
      keys.forEach(function (key) {
        var rec = comments[key];
        if (!rec || !rec.text || text.indexOf(rec.text.slice(0, 60)) === -1) return;
        if (rec.status === "removed" || rec.status === "pending") unit.remove();
        else if (rec.pinned && unit.parentNode === section) {
          section.insertBefore(unit, section.firstChild);
          unit.setAttribute("data-admin-pinned", "1");
        }
      });
    });
  }

  function applyBroadcasts(d) {
    var list = ((d.notifications || {}).broadcasts || [])
      .filter(function (b) { return (b.channels || []).indexOf("In-app") !== -1; });
    if (page !== "notifications.html" || !list.length) return;
    var main = document.querySelector("main");
    if (!main || document.getElementById("th-broadcasts")) return;
    var section = document.createElement("section");
    section.id = "th-broadcasts";
    section.style.cssText = "margin:0 0 24px;border:1px solid #dbe9f3;border-radius:12px;padding:18px;background:#f8fbfe";
    section.innerHTML = "<h2 style=\"font-size:20px;font-weight:700\">Announcements</h2>" +
      list.map(function (b) {
        return "<article style=\"margin-top:14px\"><h3 style=\"font-weight:700\">" + esc(b.subject) +
          "</h3><p style=\"margin-top:4px;line-height:1.65\">" + esc(b.message) + "</p>" +
          "<p style=\"margin-top:4px;color:#64748b;font-size:13px\">" + esc(b.audience) +
          " · " + esc(new Date(b.at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })) + "</p></article>";
      }).join("");
    main.insertBefore(section, main.firstChild);
  }

  function applyMemberProfile(d) {
    if (page !== "member-profile.html") return;
    var slug = new URLSearchParams(window.location.search).get("member");
    if (!slug) return;
    var name = Object.keys(PEOPLE).filter(function (n) { return slugify(n) === slug; })[0];
    var added = ((d.members || {}).added || []).filter(function (m) { return slugify(m.name) === slug; })[0];
    var person = added
      ? { name: added.name, role: added.role, occupation: "Cooperative member", location: "WebHosting.coop",
          about: added.name + " is a WebHosting.coop member who takes part in TownHall petitions, votes, comments and projects.",
          skills: ["Member", "Petitions", "Community"], cover: "images/hero-added-new-servers.jpg" }
      : (name ? personFor(name) : personFor(slug.replace(/-/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); })));
    if (!person) return;
    var main = document.querySelector("main");
    var social = socialFor(person.name);
    var gallery = ["images/blog-hero-server.jpg", "images/blog-meeting.jpg", "images/blog-analytics.jpg"];
    var style = document.createElement("style");
    style.textContent = "main > *:not(#th-member-profile){display:none !important}";
    document.head.appendChild(style);
    if (!main) {
      /* member-profile.html has no <main>: hide Brian's cover + profile
         container and mount the member profile in their place. */
      var cover = document.getElementById("profile-cover-img");
      var coverSection = cover && cover.closest("section");
      var profileDiv = null;
      document.querySelectorAll("h1").forEach(function (h) {
        if (h.textContent.trim() === "Brian Modansky" && !profileDiv) {
          profileDiv = h.closest("div.mx-auto");
        }
      });
      if (coverSection) coverSection.style.display = "none";
      if (profileDiv) profileDiv.style.display = "none";
      main = document.createElement("main");
      main.className = "mx-auto max-w-7xl px-4 py-8";
      if (coverSection && coverSection.parentNode) {
        coverSection.parentNode.insertBefore(main, coverSection);
      } else { document.body.appendChild(main); }
    }
    var section = document.createElement("section");
    section.id = "th-member-profile";
    section.innerHTML =
      "<div style=\"border-radius:14px;overflow:hidden;border:1px solid #dbe9f3;background:#fff\">" +
      "<img src=\"" + esc(person.cover || "images/member-profile-cover.jpg") + "\" alt=\"\" style=\"width:100%;height:220px;object-fit:cover\">" +
      "<div style=\"padding:20px\">" +
      "<img src=\"" + esc(avatarFor(person.name)) + "\" alt=\"" + esc(person.name) + "\" style=\"width:112px;height:112px;border-radius:9999px;object-fit:cover;margin-top:-72px;border:4px solid #fff;background:#fff\">" +
      "<h1 style=\"font-size:30px;font-weight:700;margin-top:10px\">" + esc(person.name) + "</h1>" +
      "<p style=\"color:#155282;font-weight:600\">" + esc(person.role || "Member") + " · " + esc(person.occupation || "") + "</p>" +
      "<p style=\"color:#64748b;margin-top:4px\">" + esc(person.location || "") + "</p>" +
      "<h2 style=\"font-size:20px;font-weight:700;margin-top:20px\">About " + esc(person.name.split(" ")[0]) + "</h2>" +
      "<p style=\"margin-top:8px;line-height:1.75\">" + esc(person.about || "") + "</p>" +
      "<h2 style=\"font-size:20px;font-weight:700;margin-top:20px\">Skills</h2>" +
      "<p style=\"margin-top:8px\">" + (person.skills || []).map(function (s) {
        return "<span style=\"display:inline-block;margin:0 6px 6px 0;padding:4px 10px;border-radius:9999px;background:#e8f1f8;color:#155282;font-weight:600;font-size:13px\">" + esc(s) + "</span>";
      }).join("") + "</p>" +
      "<h2 style=\"font-size:20px;font-weight:700;margin-top:20px\">Links</h2>" +
      "<p style=\"margin-top:8px;line-height:2\"><a class=\"dashed-link\" href=\"" + esc(social.portfolio) + "\">Portfolio</a> · " +
      "<a class=\"dashed-link\" href=\"" + esc(social.github) + "\">GitHub</a> · " +
      "<a class=\"dashed-link\" href=\"" + esc(social.linkedin) + "\">LinkedIn</a></p>" +
      "<h2 style=\"font-size:20px;font-weight:700;margin-top:20px\">Gallery</h2>" +
      "<div style=\"display:flex;gap:12px;flex-wrap:wrap;margin-top:10px\">" + gallery.map(function (src) {
        return "<img src=\"" + src + "\" alt=\"\" style=\"width:220px;height:140px;object-fit:cover;border-radius:10px\">";
      }).join("") + "</div></div></div>";
    main.insertBefore(section, main.firstChild);
    document.title = person.name + " | TownHall";
  }

  /* Avatars wherever a named demo user appears without a picture. */
  function paintPeople() {
    /* Blog / petition author block: follow the post author, not Brian. */
    document.querySelectorAll("main article h1").forEach(function () {});
    var authorSection = document.getElementById("blog-author-heading") ||
      document.getElementById("petition-author-heading");
    if (authorSection && (page === "blog-post.html" || page === "individual-petition-page.html")) {
      var section = authorSection.closest("section");
      var authorName = "";
      document.querySelectorAll("main p").forEach(function (p) {
        var m = p.textContent.match(/Author:\s*([A-Za-z][A-Za-z ]*?)(?:\s*\||\s*$)/);
        if (m && !authorName && !section.contains(p)) authorName = m[1].trim();
      });
      if (!authorName) {
        var byline = document.querySelector("main article p, main p");
        var bm = byline && document.body.textContent.match(/By\s+([A-Z][a-z]+ [A-Z][a-z]+)/);
        if (bm) authorName = bm[1];
      }
      var person = authorName && personFor(authorName);
      if (section && person) {
        var social = socialFor(authorName);
        var img = section.querySelector("img.h-44");
        if (img) { img.src = avatarFor(authorName); img.alt = authorName; }
        section.querySelectorAll("a").forEach(function (a) {
          if (/Visit Profile/i.test(a.textContent)) a.href = profileHref(authorName);
          else if (a.textContent.trim() === "Brian Modansky") {
            a.textContent = authorName; a.href = profileHref(authorName);
          }
          var label = a.getAttribute("aria-label") || "";
          if (/LinkedIn/i.test(label)) { a.href = social.linkedin; a.setAttribute("aria-label", authorName + " on LinkedIn"); }
          if (/Facebook/i.test(label)) { a.href = social.facebook; a.setAttribute("aria-label", authorName + " on Facebook"); }
          if (/ on X/i.test(label)) { a.href = social.x; a.setAttribute("aria-label", authorName + " on X"); }
          if (/Reddit/i.test(label)) { a.href = social.reddit; a.setAttribute("aria-label", authorName + " on Reddit"); }
        });
        section.querySelectorAll("p").forEach(function (p) {
          if (/creative director/i.test(p.textContent)) {
            p.textContent = person.about + " " + person.occupation + " · " + person.location +
              ". Skills: " + person.skills.join(", ") + ".";
          }
        });
        var expert = section.querySelector('a[href="#"]');
        if (expert && /Subject Expert/i.test(expert.textContent)) {
          expert.textContent = "(Subject Expert)";
          expert.href = "experts.html";
        }
      }
    }
    /* Comment author avatars (authored pattern images). */
    document.querySelectorAll('section[aria-label="Comments"] img.rounded-full').forEach(function (img) {
      var unit = img.closest("section[aria-label='Comments'] > *") || img.parentElement;
      var text = unit ? unit.textContent : "";
      var names = Object.keys(PEOPLE).concat(["John Smith"]);
      var found = names.filter(function (n) { return text.indexOf(n) !== -1; })[0];
      var memberMatch = text.match(/Member #\d+/);
      if (found) { img.src = avatarFor(found); img.alt = found; }
      else if (memberMatch) { img.src = avatarFor(memberMatch[0]); img.alt = memberMatch[0]; }
    });
    /* Forum "By <name>" lines and thread authors. */
    if (/^forum/.test(page)) {
      document.querySelectorAll("[data-latest-thread-author]").forEach(function (a) {
        var name = a.textContent.trim();
        if (!personFor(name) || a.dataset.thAvatar) return;
        a.dataset.thAvatar = "1";
        a.href = profileHref(name);
        var img = document.createElement("img");
        img.src = avatarFor(name); img.alt = name;
        img.style.cssText = "width:28px;height:28px;border-radius:9999px;object-fit:cover;vertical-align:middle;margin-right:8px";
        a.parentNode.insertBefore(img, a);
      });
      /* Thread + comment authors: generic person svg -> their avatar. */
      document.querySelectorAll("main article").forEach(function (article) {
        var nameEl = article.querySelector("p.text-xl, p.md\\:text-2xl");
        var svg = article.querySelector("svg.h-14");
        if (!nameEl || !svg) return;
        var name = nameEl.textContent.trim();
        if (!personFor(name)) return;
        var img = document.createElement("img");
        img.src = avatarFor(name); img.alt = name;
        img.className = "h-14 w-14 shrink-0 rounded-full object-cover";
        svg.replaceWith(img);
        if (!nameEl.querySelector("a")) {
          var link = document.createElement("a");
          link.href = profileHref(name); link.textContent = "Profile";
          link.className = "dashed-link";
          link.style.cssText = "margin-left:10px;font-size:16px";
          nameEl.appendChild(link);
        }
      });
      document.querySelectorAll("p, span, div").forEach(function (el) {
        if (el.children.length || el.dataset.thAvatar) return;
        var m = el.textContent.trim().match(/^(?:By\s+)?(Brian Modansky|Sarah Lindqvist|Marcus Webb|Priya Nair|Emily Chen|Aisha Rahman|Ken Watanabe|John Smith)$/);
        if (!m) return;
        el.dataset.thAvatar = "1";
        var img = document.createElement("img");
        img.src = avatarFor(m[1]); img.alt = m[1];
        img.style.cssText = "width:28px;height:28px;border-radius:9999px;object-fit:cover;vertical-align:middle;margin-right:8px";
        el.insertBefore(img, el.firstChild);
        var link = document.createElement("a");
        link.href = profileHref(m[1]); link.textContent = "Profile";
        link.className = "dashed-link";
        link.style.marginLeft = "8px";
        el.appendChild(link);
      });
    }
  }

  /* ============ public delegates: submit petition etc. ============= */
  function enabledCategories(d) {
    if (Array.isArray(d.categories) && d.categories.length) {
      return d.categories.filter(function (c) { return c.enabled !== false; })
        .map(function (c) { return c.name; });
    }
    var deleted = read("townhall.categoriesDeleted.v1", []);
    return ["Featured", "Web Hosting", "Cyber Security", "Development", "AI",
      "Networking", "Coop", "Innovation"].filter(function (n) {
        return deleted.indexOf(n) === -1;
      });
  }
  function wirePublicDelegates() {
    /* Category options in the Submit Petition modal follow admin
       Categories (order, renames, additions, disabled, deleted). */
    var observer = new MutationObserver(function () {
      var select = document.getElementById("petition-category");
      if (!select || select.dataset.thCategories) return;
      select.dataset.thCategories = "1";
      var names = enabledCategories(data());
      if (!names.length) return;
      select.innerHTML = names.map(function (n) {
        return "<option>" + esc(n) + "</option>";
      }).join("");
    });
    observer.observe(document.body, { childList: true, subtree: true });

    /* Create Petition was a dead href="#" link: save through the same
       created-petitions store the admin panel and listings read.
       Petition Review Required (Settings) holds it pending-review;
       otherwise it publishes immediately, as the copy promises. */
    document.addEventListener("click", function (event) {
      var btn = event.target.closest && event.target.closest("a, button");
      if (!btn || btn.textContent.trim() !== "Create Petition") return;
      var titleEl = document.getElementById("petition-title");
      var bodyEl = document.getElementById("petition-body");
      var catEl = document.getElementById("petition-category");
      if (!titleEl || !bodyEl) return;
      event.preventDefault();
      var title = titleEl.value.trim();
      var body = bodyEl.value.trim();
      if (!title || !body) {
        window.alert("Give your petition a title and explain the proposal first.");
        (title ? bodyEl : titleEl).focus();
        return;
      }
      var session = read("townhall.memberSession.v1", null) ||
        read("townhall.adminSession.v1", null);
      var author = (session && session.name) || "Brian Modansky";
      var review = toggleOn("Petition Review Required");
      var status = review ? "pending-review" : "active";
      var slug = slugify(title);
      var created = read("townhall.petitionsCreated.v1", []);
      if (!Array.isArray(created)) created = [];
      if (created.some(function (p) { return p.slug === slug; })) slug += "-" + Date.now().toString(36);
      created.push({
        slug: slug, title: title, category: catEl ? catEl.value : "Featured",
        author: author, submitted: new Date().toISOString().slice(0, 10),
        submittedLabel: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        status: status, desc: body
      });
      write("townhall.petitionsCreated.v1", created);
      var statuses = read("townhall.petitionStatus.v1", {});
      statuses[slug] = { status: status, updatedAt: new Date().toISOString() };
      write("townhall.petitionStatus.v1", statuses);
      if (toggleOn("New Petition Alerts") !== false) {
        update(function (d) {
          var n = section(d, "notifications", {});
          if (!Array.isArray(n.broadcasts)) n.broadcasts = [];
          n.broadcasts.unshift({
            subject: "New petition submitted", audience: "Admins",
            message: title + (review ? " is awaiting review." : " is now live for voting."),
            channels: ["In-app"], at: Date.now()
          });
        });
      }
      if (window.TownhallModals) window.TownhallModals.close();
      window.location.href = review ? "townhall.html" : "townhall.html#voting-section";
    });

    /* Notification templates turned off in admin disable the matching
       member preference switch (it cannot be turned back on here). */
    document.addEventListener("DOMContentLoaded", function () {
      var toggles = data().toggles || {};
      document.querySelectorAll("[data-toggle], button[role='switch']").forEach(function (sw) {
        var label = (sw.getAttribute("data-toggle-label") || sw.getAttribute("aria-label") || "")
          .replace(/ notifications$/, "");
        if (label && toggleOn(label + " notifications") === false) {
          sw.setAttribute("aria-checked", "false");
          sw.disabled = true;
          sw.title = "Turned off by the administrators";
          sw.style.opacity = "0.45";
        }
      });
      paintPeople();
      });
  }

  /* ======================= admin pages ============================= */
  function setPill(row, text, classes) {
    var pill = row && row.querySelector(".status-pill");
    if (!pill) return;
    pill.className = "status-pill inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold " + classes;
    pill.textContent = text;
  }
  var STATUS_PILL = {
    approved: ["Approved", "bg-emerald-100 text-emerald-700"],
    active: ["Active", "bg-emerald-100 text-emerald-700"],
    published: ["Published", "bg-emerald-100 text-emerald-700"],
    completed: ["Completed", "bg-emerald-100 text-emerald-700"],
    passed: ["Passed", "bg-brand/10 text-brand-dark"],
    pending: ["Pending", "bg-amber-100 text-amber-700"],
    "pending-review": ["Pending Review", "bg-amber-100 text-amber-700"],
    flagged: ["Flagged", "bg-amber-100 text-amber-700"],
    "in-progress": ["In Progress", "bg-sky-100 text-sky-700"],
    "in-review": ["In Review", "bg-amber-100 text-amber-700"],
    open: ["Open", "bg-emerald-100 text-emerald-700"],
    draft: ["Draft", "bg-slate-200 text-slate-600"],
    closed: ["Closed", "bg-slate-200 text-slate-600"],
    archived: ["Archived", "bg-slate-200 text-slate-600"],
    rejected: ["Rejected", "bg-red-100 text-red-700"],
    removed: ["Removed", "bg-red-100 text-red-700"],
    suspended: ["Suspended", "bg-red-100 text-red-700"],
    "on-track": ["On Track", "bg-emerald-100 text-emerald-700"],
    "at-risk": ["At Risk", "bg-amber-100 text-amber-700"],
    planning: ["Planning", "bg-slate-100 text-slate-600"],
    scheduled: ["Scheduled", "bg-sky-100 text-sky-700"]
  };
  function applyRowStatus(row, status) {
    if (!row || !status) return;
    row.setAttribute("data-status", status);
    var spec = STATUS_PILL[status];
    if (spec) setPill(row, spec[0], spec[1]);
    if (window.adminLiveStatus) window.adminLiveStatus(row, status);
  }
  function rowKey(row) {
    var label = row.getAttribute("data-label") || "";
    if (!label) {
      var first = row.querySelector("td p, td");
      label = first ? first.textContent.trim().slice(0, 120) : "";
    }
    return page + "|" + label;
  }

  /* Generic toggles: restore + persist (Zoom and the blog featured
     toggle own their state and are excluded). */
  function wireToggles() {
    var toggles = data().toggles || {};
    document.querySelectorAll("[data-toggle]").forEach(function (sw) {
      if (sw.id === "zoom-enabled" || sw.id === "post-featured-toggle") return;
      var label = sw.getAttribute("data-toggle-label") || sw.getAttribute("aria-label");
      if (!label) return;
      if (Object.prototype.hasOwnProperty.call(toggles, label)) {
        sw.setAttribute("aria-checked", toggles[label] ? "true" : "false");
        if (sw.hasAttribute("data-policy-toggle")) syncPolicyRow(sw);
      }
    });
    document.addEventListener("click", function (event) {
      var sw = event.target.closest && event.target.closest("[data-toggle]");
      if (!sw || sw.id === "zoom-enabled" || sw.id === "post-featured-toggle") return;
      var label = sw.getAttribute("data-toggle-label") || sw.getAttribute("aria-label");
      if (!label) return;
      /* admin.js flips aria-checked in its own handler first. */
      var on = sw.getAttribute("aria-checked") === "true";
      update(function (d) { section(d, "toggles", {})[label] = on; });
    });
  }
  function syncPolicyRow(sw) {
    var on = sw.getAttribute("aria-checked") === "true";
    var row = sw.closest("tr");
    if (row) applyRowStatus(row, on ? "published" : "draft");
  }

  /* Generic row-status persistence for pages whose only handler was
     admin.js flipping the pill (comments, moderation, PMS tickets,
     security deactivation requests, projects archive/complete). */
  function wireRowStatus() {
    var saved = data().rowStatus || {};
    document.querySelectorAll("main tbody tr[data-status], main li[data-status]").forEach(function (row) {
      var status = saved[rowKey(row)];
      if (status && status !== row.getAttribute("data-status")) applyRowStatus(row, status);
    });
    document.addEventListener("click", function (event) {
      var btn = event.target.closest && event.target.closest("[data-action][data-target-status]");
      if (!btn) return;
      if (/^(petitions|blog|meetings|members)\.html$/.test(page)) return; /* own stores */
      var row = btn.closest("tr, li");
      if (!row) return;
      var status = btn.getAttribute("data-target-status").toLowerCase().replace(/\s+/g, "-");
      update(function (d) { section(d, "rowStatus", {})[rowKey(row)] = status; });
    });
    if (window.adminRecountStats) window.adminRecountStats();
  }

  function paintAdminPeople() {
    /* Members: initials circle -> distinct avatar image. */
    document.querySelectorAll("#members-table tbody tr").forEach(function (row) {
      var name = row.getAttribute("data-label") || (row._member && row._member.name) || "";
      var spans = row.querySelectorAll("td")[0] && row.querySelectorAll("td")[0].querySelectorAll("span");
      /* Only the initials circle: restored added rows already carry an
         avatar img and their first span wraps name+email — replacing
         that span would delete the member's name from the row. */
      if (!spans || !spans[0] || spans[0].children.length ||
          spans[0].textContent.trim().length > 3) return;
      var img = document.createElement("img");
      img.src = avatarFor(name); img.alt = name;
      img.className = "h-9 w-9 shrink-0 rounded-full object-cover";
      spans[0].replaceWith(img);
    });
    /* Roles / security / comments / moderation author cells. */
    document.querySelectorAll("main tbody tr").forEach(function (row) {
      if (row.dataset.thAvatar) return;
      var cell = row.querySelector("td");
      if (!cell) return;
      var text = cell.textContent;
      var names = Object.keys(PEOPLE);
      var found = names.filter(function (n) { return text.indexOf(n) !== -1; })[0];
      var memberMatch = text.match(/Member #\d+/);
      var label = found || (memberMatch && memberMatch[0]);
      if (!label || cell.querySelector("img")) return;
      row.dataset.thAvatar = "1";
      var img = document.createElement("img");
      img.src = avatarFor(label); img.alt = label;
      img.style.cssText = "width:32px;height:32px;border-radius:9999px;object-fit:cover;vertical-align:middle;margin-right:8px;float:left";
      cell.insertBefore(img, cell.firstChild);
    });
    /* Member detail modal avatar + filled profile fields. */
    var detailAvatar = document.getElementById("member-detail-avatar");
    if (detailAvatar && !detailAvatar.dataset.thWired) {
      detailAvatar.dataset.thWired = "1";
      new MutationObserver(function () {
        var nameEl = document.getElementById("member-detail-name");
        var name = nameEl && nameEl.textContent.trim();
        if (!name) return;
        var person = personFor(name);
        if (person && detailAvatar.tagName !== "IMG") {
          var img = document.createElement("img");
          img.id = "member-detail-avatar";
          img.className = "h-12 w-12 rounded-full object-cover";
          img.alt = name; img.src = avatarFor(name);
          detailAvatar.replaceWith(img);
          detailAvatar = img;
        } else if (detailAvatar.tagName === "IMG") {
          detailAvatar.src = avatarFor(name); detailAvatar.alt = name;
        }
        var exp = document.getElementById("member-detail-experience");
        if (exp && person && !document.getElementById("member-detail-profile-extra")) {
          var extra = document.createElement("div");
          extra.id = "member-detail-profile-extra";
          extra.className = "mt-3 text-sm text-slate-600";
          var social = socialFor(name);
          extra.innerHTML = "<p><strong>Occupation:</strong> " + esc(person.occupation) + "</p>" +
            "<p><strong>Location:</strong> " + esc(person.location) + "</p>" +
            "<p><strong>Skills:</strong> " + esc((person.skills || []).join(", ")) + "</p>" +
            "<p><a class=\"text-brand hover:underline\" href=\"" + esc(social.portfolio) + "\">Portfolio</a> · " +
            "<a class=\"text-brand hover:underline\" href=\"" + esc(social.github) + "\">GitHub</a> · " +
            "<a class=\"text-brand hover:underline\" href=\"" + esc(social.linkedin) + "\">LinkedIn</a> · " +
            "<a class=\"text-brand hover:underline\" href=\"" + esc(profileHref(name)) + "\">Public profile</a></p>";
          exp.parentNode.insertBefore(extra, exp.nextSibling);
        }
      }).observe(document.getElementById("member-detail-name"), { childList: true, characterData: true, subtree: true });
    }
  }

  /* ---- Categories: snapshot the whole table after any mutation --- */
  function snapshotCategories() {
    var tbody = document.querySelector("#categories-table tbody");
    if (!tbody) return;
    var items = Array.prototype.map.call(tbody.querySelectorAll("tr"), function (row) {
      var cells = row.querySelectorAll("td");
      var toggle = row.querySelector("[data-toggle]");
      return {
        name: row.querySelector(".category-name").textContent.trim(),
        desc: cells[1] ? cells[1].textContent.trim() : "",
        petitions: cells[2] ? cells[2].textContent.trim() : "0",
        votes: cells[3] ? cells[3].textContent.trim() : "0",
        enabled: !toggle || toggle.getAttribute("aria-checked") === "true"
      };
    });
    update(function (d) { d.categories = items; });
  }
  function wireCategories() {
    var tbody = document.querySelector("#categories-table tbody");
    if (!tbody) return;
    var saved = data().categories;
    if (Array.isArray(saved) && saved.length) {
      var rowsByName = {};
      tbody.querySelectorAll("tr").forEach(function (row) {
        rowsByName[row.querySelector(".category-name").textContent.trim()] = row;
      });
      var pattern = tbody.querySelector("tr").cloneNode(true);
      tbody.innerHTML = "";
      saved.forEach(function (item) {
        var row = rowsByName[item.name] || pattern.cloneNode(true);
        var badge = row.querySelector(".category-name").parentNode.querySelector("span:not(.category-name)");
        if (badge && !rowsByName[item.name]) badge.remove();
        row.querySelector(".category-name").textContent = item.name;
        var cells = row.querySelectorAll("td");
        if (cells[1]) cells[1].textContent = item.desc;
        if (cells[2]) cells[2].textContent = item.petitions;
        if (cells[3]) cells[3].textContent = item.votes;
        var toggle = row.querySelector("[data-toggle]");
        if (toggle) {
          toggle.setAttribute("aria-checked", item.enabled === false ? "false" : "true");
          toggle.setAttribute("aria-label", item.name + " category");
          toggle.setAttribute("data-toggle-label", item.name + " category");
          if (!rowsByName[item.name]) toggle.setAttribute("data-dynamic-toggle", "");
        }
        tbody.appendChild(row);
      });
      /* Re-run move-button disabling. */
      var rows = tbody.querySelectorAll("tr");
      rows.forEach(function (row, i) {
        var up = row.querySelector(".move-up"), down = row.querySelector(".move-down");
        if (up) { up.disabled = i === 0; up.classList.toggle("opacity-40", i === 0); }
        if (down) { down.disabled = i === rows.length - 1; down.classList.toggle("opacity-40", i === rows.length - 1); }
      });
    }
    var renameFrom = null;
    tbody.addEventListener("click", function (event) {
      var btn = event.target.closest("button");
      if (!btn) return;
      if (btn.classList.contains("rename-category")) {
        renameFrom = btn.closest("tr").querySelector(".category-name").textContent.trim();
      }
      window.setTimeout(function () {
        if (btn.classList.contains("save-rename") && renameFrom) {
          var row = btn.closest("tr");
          var newName = row && row.querySelector(".category-name").textContent.trim();
          if (newName && newName !== renameFrom) {
            var pending = read("townhall.categoryRename.v1", {});
            pending[renameFrom] = newName;
            write("townhall.categoryRename.v1", pending);
          }
          renameFrom = null;
        }
        snapshotCategories();
      }, 0);
    });
    var form = document.getElementById("category-form");
    if (form) form.addEventListener("submit", function () {
      window.setTimeout(snapshotCategories, 0);
    });
  }

  /* ---- Comments & moderation -------------------------------------- */
  function commentTextOf(row) {
    var cell = row.querySelector("td");
    var p = cell && cell.querySelector("p");
    return p ? p.textContent.trim().replace(/^“|”$/g, "") : "";
  }
  function saveComment(row, patch) {
    var text = commentTextOf(row);
    if (!text) return;
    update(function (d) {
      var comments = section(d, "comments", {});
      var key = slugify(text.slice(0, 80));
      comments[key] = Object.assign({}, comments[key], { text: text }, patch);
    });
    /* Local blog comments carry their status in their own store. */
    var localId = row.getAttribute("data-local-comment-id");
    var slug = row.getAttribute("data-local-comment-slug");
    if (localId && slug && patch.status) {
      var all = read("townhall.blogComments.v1", {});
      (all[slug] || []).forEach(function (c) {
        if (String(c.id) === localId) c.status = patch.status;
      });
      write("townhall.blogComments.v1", all);
    }
  }
  function wireComments() {
    var table = document.getElementById("comments-table") ||
      document.querySelector("main table");
    if (!/^(comments|moderation)\.html$/.test(page) || !table) return;
    var tbody = table.querySelector("tbody");
    var saved = data().comments || {};
    /* Inject real local blog comments so public comments reach admin. */
    var all = read("townhall.blogComments.v1", {});
    Object.keys(all).forEach(function (slug) {
      (all[slug] || []).forEach(function (c) {
        var row = document.createElement("tr");
        row.className = "hover:bg-slate-50";
        row.setAttribute("data-status", c.status || "approved");
        row.setAttribute("data-label", c.body.slice(0, 60));
        row.setAttribute("data-local-comment-id", c.id);
        row.setAttribute("data-local-comment-slug", slug);
        row.innerHTML = "<td class=\"min-w-64 px-4 py-3\"><p class=\"text-sm text-slate-800\">“" +
          esc(c.body) + "”</p><p class=\"mt-1 text-xs text-slate-500\">Blog: " + esc(slug) + "</p></td>" +
          "<td class=\"px-4 py-3 text-slate-600\">" + esc(c.author || "Brian Modansky") + "</td>" +
          (page === "comments.html" ? "<td class=\"px-4 py-3 text-slate-600\">" + esc(c.votes || 0) + "</td>" : "<td class=\"px-4 py-3 text-slate-600\">0</td>") +
          "<td class=\"px-4 py-3\"><span class=\"status-pill inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-emerald-100 text-emerald-700\">Approved</span></td>" +
          "<td class=\"px-4 py-3\"><div class=\"flex flex-wrap gap-2\">" +
          "<button type=\"button\" class=\"rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark\" data-action=\"approve\" data-target-status=\"approved\">Approve</button>" +
          "<button type=\"button\" class=\"rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50\" data-action=\"remove\" data-target-status=\"removed\">Remove</button>" +
          (page === "comments.html"
            ? "<button type=\"button\" class=\"pin-comment rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50\">Pin</button>"
            : "<button type=\"button\" class=\"rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50\" data-action=\"warn\" data-target-status=\"pending\">Warn</button>") +
          "</div></td>";
        tbody.insertBefore(row, tbody.firstChild);
        row.querySelectorAll("[data-action]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var status = btn.getAttribute("data-target-status");
            applyRowStatus(row, status);
            saveComment(row, { status: status, warned: btn.getAttribute("data-action") === "warn" || undefined });
            toast("Comment " + status);
            if (window.adminRecountStats) window.adminRecountStats();
          });
        });
        var pin = row.querySelector(".pin-comment");
        if (pin) pin.addEventListener("click", function () {
          var pinning = pin.textContent.trim() === "Pin";
          pin.textContent = pinning ? "Unpin" : "Pin";
          saveComment(row, { pinned: pinning });
          toast(pinning ? "Comment pinned to the top of its thread" : "Comment unpinned");
        });
      });
    });
    /* Restore authored comment decisions + pins. */
    tbody.querySelectorAll("tr").forEach(function (row) {
      var text = commentTextOf(row);
      var rec = saved[slugify(text.slice(0, 80))];
      if (!rec) return;
      if (rec.status) applyRowStatus(row, rec.status);
      if (rec.pinned) {
        var badge = row.querySelector(".pinned-badge");
        if (badge) { badge.classList.remove("hidden"); badge.classList.add("inline-flex"); }
        var pinBtn = row.querySelector(".pin-comment");
        if (pinBtn) pinBtn.textContent = "Unpin";
      }
    });
    tbody.addEventListener("click", function (event) {
      var btn = event.target.closest("button");
      if (!btn) return;
      var row = btn.closest("tr");
      if (btn.hasAttribute("data-action") && btn.getAttribute("data-target-status")) {
        saveComment(row, {
          status: btn.getAttribute("data-target-status"),
          warned: btn.getAttribute("data-action") === "warn" ? true : undefined
        });
      } else if (btn.classList.contains("pin-comment")) {
        window.setTimeout(function () {
          saveComment(row, { pinned: btn.textContent.trim() === "Unpin" });
        }, 0);
      }
    });
    if (window.adminRecountStats) window.adminRecountStats();
  }

  /* ---- Policies ---------------------------------------------------- */
  function wirePolicies() {
    if (page !== "policies.html") return;
    var saved = data().policies || {};
    Object.keys(saved).forEach(function (key) {
      var p = saved[key];
      var row = document.querySelector('[data-policy-row="' + key + '"]');
      if (!row) return;
      if (p.title) row.querySelector(".policy-name").textContent = p.title;
      if (p.date) row.querySelector(".policy-date").textContent = p.date;
      var toggle = row.querySelector("[data-policy-toggle]");
      if (toggle && p.published != null) {
        toggle.setAttribute("aria-checked", p.published ? "true" : "false");
        syncPolicyRow(toggle);
      }
    });
    /* Editor loads authored defaults on Edit click; overlay saved. */
    document.querySelectorAll("[data-edit-policy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-edit-policy");
        var p = (data().policies || {})[key];
        if (!p || !p.edited) return;
        document.getElementById("policy-title").value = p.title;
        document.getElementById("policy-body").value = p.body;
        document.getElementById("editor-policy-name").textContent = p.title;
        document.getElementById("editor-policy-date").textContent = p.date;
      });
    });
    var form = document.getElementById("policy-form");
    if (form) form.addEventListener("submit", function () {
      var title = document.getElementById("policy-title").value.trim();
      var body = document.getElementById("policy-body").value.trim();
      if (!title || !body) return;
      var name = document.getElementById("editor-policy-name").textContent;
      var key = null;
      document.querySelectorAll("[data-policy-row]").forEach(function (row) {
        if (row.querySelector(".policy-name").textContent === name || row.querySelector(".policy-name").textContent === title) {
          key = row.getAttribute("data-policy-row");
        }
      });
      if (!key) return;
      var today = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
      update(function (d) {
        var policies = section(d, "policies", {});
        policies[key] = Object.assign({}, policies[key],
          { title: title, body: body, date: today, edited: true });
      });
    });
    document.addEventListener("click", function (event) {
      var sw = event.target.closest && event.target.closest("[data-policy-toggle]");
      if (!sw) return;
      var row = sw.closest("[data-policy-row]");
      if (!row) return;
      var key = row.getAttribute("data-policy-row");
      var on = sw.getAttribute("aria-checked") === "true";
      update(function (d) {
        var policies = section(d, "policies", {});
        policies[key] = Object.assign({}, policies[key], {
          title: row.querySelector(".policy-name").textContent.trim(),
          published: on
        });
      });
    });
  }

  /* ---- Roadmap ----------------------------------------------------- */
  function snapshotRoadmap() {
    var tbody = document.querySelector("#roadmap-table tbody");
    if (!tbody) return;
    var items = Array.prototype.map.call(tbody.querySelectorAll("tr"), function (row) {
      return {
        title: row.querySelector(".roadmap-title").textContent.trim(),
        desc: row.querySelector(".roadmap-title").nextElementSibling
          ? row.querySelector(".roadmap-title").nextElementSibling.textContent.trim() : "",
        when: row.querySelector(".roadmap-when").textContent.trim(),
        linked: row.querySelector(".roadmap-linked").textContent.trim(),
        votes: row.children[3] ? row.children[3].textContent.trim() : "0",
        status: row.getAttribute("data-status")
      };
    });
    update(function (d) { d.roadmap = items; });
  }
  function wireRoadmap() {
    var tbody = document.querySelector("#roadmap-table tbody");
    if (!tbody) return;
    var saved = data().roadmap;
    if (Array.isArray(saved) && saved.length) {
      var pattern = tbody.querySelector("tr").cloneNode(true);
      tbody.innerHTML = "";
      saved.forEach(function (item, i) {
        var row = pattern.cloneNode(true);
        row.querySelector(".roadmap-title").textContent = item.title;
        if (row.querySelector(".roadmap-title").nextElementSibling) {
          row.querySelector(".roadmap-title").nextElementSibling.textContent = item.desc || "";
        }
        row.querySelector(".roadmap-when").textContent = item.when;
        row.querySelector(".roadmap-linked").textContent = item.linked;
        if (row.children[3]) row.children[3].textContent = item.votes;
        row.querySelector(".priority-num").textContent = i + 1;
        tbody.appendChild(row);
        applyRowStatus(row, item.status);
        var select = row.querySelector(".roadmap-status");
        if (select) select.value = item.status;
        /* Rows rebuilt here need the page's move/edit behaviour: the
           inline script delegates from tbody, so only renumbering of
           move buttons is needed. */
        var up = row.querySelector(".move-up"), down = row.querySelector(".move-down");
        if (up) { up.disabled = i === 0; up.classList.toggle("opacity-40", i === 0); }
        if (down) { down.disabled = i === saved.length - 1; down.classList.toggle("opacity-40", i === saved.length - 1); }
      });
    }
    tbody.addEventListener("click", function () { window.setTimeout(snapshotRoadmap, 0); });
    tbody.addEventListener("change", function () { window.setTimeout(snapshotRoadmap, 0); });
    var form = document.getElementById("roadmap-form");
    if (form) form.addEventListener("submit", function () { window.setTimeout(snapshotRoadmap, 0); });
  }

  /* ---- Projects ---------------------------------------------------- */
  function snapshotProjects() {
    var tbody = document.querySelector("#projects-table tbody");
    if (!tbody) return;
    var items = Array.prototype.map.call(tbody.querySelectorAll("tr"), function (row) {
      var d = row._project || {};
      return {
        name: d.name || row.querySelectorAll("td")[0].textContent.trim(),
        owner: d.owner || "", sprint: d.sprint || "Sprint 15",
        progress: d.progress || 0, status: row.getAttribute("data-status") || d.status,
        updated: d.updated || "", desc: d.desc || "", tasks: d.tasks || []
      };
    });
    update(function (d) { d.projects = items; });
  }
  function wireProjects() {
    var tbody = document.querySelector("#projects-table tbody");
    if (!tbody) return;
    var saved = data().projects;
    if (Array.isArray(saved) && saved.length) {
      var authored = {};
      tbody.querySelectorAll("tr").forEach(function (row) {
        authored[row._project.name] = row;
      });
      var pattern = tbody.querySelector("tr").cloneNode(true);
      var ordered = [];
      saved.forEach(function (item) {
        var row = authored[item.name];
        if (!row) {
          row = pattern.cloneNode(true);
          row._project = Object.assign({}, item);
          row.querySelectorAll("[data-action]").forEach(function (btn) {
            btn.addEventListener("click", function () {
              var target = btn.getAttribute("data-target-status");
              if (!target) return;
              row._project.status = target;
              if (target === "completed") row._project.progress = 100;
              paintProjectRow(row);
              toast(row._project.name + " — status set to " + target);
              snapshotProjects();
            });
          });
        }
        row._project = Object.assign({}, row._project, item);
        paintProjectRow(row);
        ordered.push(row);
      });
      ordered.forEach(function (row) { tbody.appendChild(row); });
    }
    function paintProjectRow(row) {
      var d = row._project;
      var cells = row.querySelectorAll("td");
      cells[0].textContent = d.name;
      cells[1].textContent = d.owner;
      cells[2].textContent = d.sprint;
      cells[3].innerHTML = "<div class=\"flex items-center gap-2\"><div class=\"h-2 flex-1 rounded bg-slate-200\"><div class=\"h-2 rounded bg-brand\" style=\"width: " +
        d.progress + "%\"></div></div><span class=\"text-xs font-semibold text-slate-600\">" + d.progress + "%</span></div>";
      if (cells[5] && d.updated) cells[5].textContent = d.updated;
      row.setAttribute("data-label", d.name);
      applyRowStatus(row, d.status);
    }
    tbody.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-action][data-target-status]");
      if (btn) {
        var row = btn.closest("tr");
        if (row && row._project) {
          row._project.status = btn.getAttribute("data-target-status");
          if (row._project.status === "completed") row._project.progress = 100;
          paintProjectRow(row);
        }
      }
      window.setTimeout(snapshotProjects, 0);
    });
    /* Delete (CRUD): removes the row and snapshots the rest, so the
       public PMS project list drops it too. */
    tbody.querySelectorAll("tr").forEach(function (row) {
      var wrap = row.querySelectorAll("td")[6] && row.querySelectorAll("td")[6].querySelector("div");
      if (!wrap || wrap.querySelector("[data-project-delete]")) return;
      var del = document.createElement("button");
      del.type = "button";
      del.setAttribute("data-project-delete", "1");
      del.className = "rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50";
      del.textContent = "Delete";
      del.addEventListener("click", function () {
        var name = row._project ? row._project.name : "this project";
        if (!window.confirm("Delete project \u201c" + name + "\u201d permanently?")) return;
        row.remove();
        snapshotProjects();
        toast("Project deleted");
      });
      wrap.appendChild(del);
    });
    var form = document.getElementById("project-form");
    if (form) form.addEventListener("submit", function () { window.setTimeout(snapshotProjects, 0); });
  }

  /* ---- PMS tickets & sprints (releases already persist) ----------- */
  function wirePms() {
    if (page !== "pms.html") return;
    var pms = data().pms || {};
    var tickets = pms.tickets || {};
    document.querySelectorAll("main tbody tr[data-label]").forEach(function (row) {
      var code = row.getAttribute("data-label");
      var rec = tickets[code];
      if (!rec) return;
      if (rec.status) applyRowStatus(row, rec.status);
      if (rec.priority) {
        var pill = row.querySelector(".priority-pill");
        if (pill) {
          pill.textContent = rec.priority;
          pill.className = "priority-pill inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold " +
            (rec.priority === "High" ? "bg-red-100 text-red-700"
              : rec.priority === "Medium" ? "bg-amber-100 text-amber-700"
              : "bg-slate-200 text-slate-600");
        }
      }
    });
    document.addEventListener("click", function (event) {
      var prio = event.target.closest && event.target.closest("[data-priority]");
      var action = event.target.closest && event.target.closest("[data-action][data-target-status]");
      var row = (prio || action) && (prio || action).closest("tr");
      if (!row) return;
      var code = row.getAttribute("data-label");
      if (prio) {
        var pill0 = row.querySelector(".priority-pill");
        var cur = pill0 ? pill0.textContent.trim() : "Low";
        var next = cur === "Low" ? "Medium" : "High";
        if (pill0) pill0.outerHTML = priorityPill(next);
      }
      if (action) {
        var st = action.getAttribute("data-target-status");
        row.setAttribute("data-status", st);
        var sp = row.querySelector(".status-pill");
        if (sp) sp.outerHTML = statusPill(st);
      }
      window.setTimeout(function () {
        update(function (d) {
          var p = section(d, "pms", {});
          var t = section(p, "tickets", {});
          t[code] = Object.assign({}, t[code], {
            status: row.getAttribute("data-status"),
            priority: row.querySelector(".priority-pill")
              ? row.querySelector(".priority-pill").textContent.trim() : undefined
          });
        });
        paintSprintStats();
      }, 0);
    });

    /* Backlog management: render every backlog item (linked to its
       project + individual ticket page), add/edit/delete. */
    var backlogTable = document.getElementById("backlog-table");
    var editingTicket = null;
    function priorityPill(p) {
      return '<span class="priority-pill inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ' +
        (p === "High" ? "bg-red-100 text-red-700" : p === "Medium" ? "bg-amber-100 text-amber-700" : "bg-slate-200 text-slate-600") +
        '">' + esc(p) + "</span>";
    }
    function statusPill(st) {
      var label = st === "in-progress" ? "In Progress" : st === "in-review" ? "In Review"
        : st === "completed" ? "Completed" : "Open";
      return '<span class="status-pill inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ' +
        (st === "completed" || st === "open" ? "bg-emerald-100 text-emerald-700" : st === "in-review" ? "bg-amber-100 text-amber-700" : "bg-sky-100 text-sky-700") +
        '">' + label + "</span>";
    }
    function renderBacklog() {
      if (!backlogTable) return;
      var projects = effectiveProjects(data());
      var head = backlogTable.querySelector("thead tr");
      if (head && !head.querySelector("[data-project-col]")) {
        var th = document.createElement("th");
        th.className = "px-4 py-3"; th.setAttribute("data-project-col", "1"); th.textContent = "Project";
        head.insertBefore(th, head.children[1]);
      }
      backlogTable.querySelector("tbody").innerHTML = effectiveTickets(data()).map(function (t) {
        var proj = projects.filter(function (p) { return p.name === t.project; })[0];
        return '<tr data-status="' + esc(t.status) + '" data-label="' + esc(t.code) + '" class="hover:bg-slate-50">' +
          '<td class="min-w-64 px-4 py-3"><p class="font-medium text-slate-800"><a class="hover:underline" href="../' + ticketUrl(t) + '">' + esc(t.title) + '</a></p>' +
          '<p class="mt-0.5 text-xs text-slate-500"><a class="hover:underline" href="../' + ticketUrl(t) + '">' + esc(t.code) + "</a> · " + esc(t.sprint || "Backlog") + "</p></td>" +
          '<td class="px-4 py-3">' + (proj ? '<a class="text-brand hover:underline" href="../' + projectUrl(proj) + '">' + esc(proj.name) + "</a>" : esc(t.project || "")) + "</td>" +
          '<td class="px-4 py-3">' + priorityPill(t.priority) + "</td>" +
          '<td class="px-4 py-3">' + statusPill(t.status) + "</td>" +
          '<td class="px-4 py-3 text-slate-600">' + esc(t.points) + "</td>" +
          '<td class="px-4 py-3 text-slate-600">' + esc(t.assignee) + "</td>" +
          '<td class="px-4 py-3"><div class="flex flex-wrap gap-2">' +
          '<button type="button" class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50" data-priority data-code="' + esc(t.code) + '">Raise priority</button>' +
          '<button type="button" class="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark" data-action="start" data-target-status="in-progress">Start</button>' +
          '<button type="button" class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50" data-action="complete" data-target-status="completed">Done</button>' +
          '<button type="button" class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50" data-ticket-edit="' + esc(t.code) + '">Edit</button>' +
          '<button type="button" class="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50" data-ticket-delete="' + esc(t.code) + '">Delete</button>' +
          "</div></td></tr>";
      }).join("");
      var form = document.getElementById("backlog-form");
      if (form) {
        var sel = form.querySelector("[name=project]");
        sel.innerHTML = projects.filter(function (p) { return p.status !== "archived"; })
          .map(function (p) { return '<option>' + esc(p.name) + "</option>"; }).join("");
        var sprintSel = form.querySelector("[name=sprint]");
        sprintSel.innerHTML = "<option>Backlog</option>" + effectiveSprints(data())
          .map(function (sp) { return "<option>" + esc(sp.name) + "</option>"; }).join("");
      }
    }
    if (backlogTable && !document.getElementById("backlog-form")) {
      var formWrap = document.createElement("section");
      formWrap.className = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";
      formWrap.innerHTML = '<h2 class="text-base font-semibold text-navy">Add / Edit Backlog Item</h2>' +
        '<form id="backlog-form" class="mt-4 grid gap-3 sm:grid-cols-2">' +
        '<label class="text-sm">Title<input required name="title" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"></label>' +
        '<label class="text-sm">Project<select name="project" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"></select></label>' +
        '<label class="text-sm">Sprint<select name="sprint" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"></select></label>' +
        '<label class="text-sm">Priority<select name="priority" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"><option>Low</option><option selected>Medium</option><option>High</option></select></label>' +
        '<label class="text-sm">Points<input name="points" type="number" min="1" value="3" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"></label>' +
        '<label class="text-sm">Assignee<input name="assignee" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Unassigned"></label>' +
        '<div class="flex gap-2"><button type="submit" class="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">Save Backlog Item</button>' +
        '<button type="button" id="backlog-form-cancel" class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600">Cancel edit</button></div></form>' +
        '<p class="mt-2 text-sm text-slate-500">Items link to their project page and individual ticket page on the public Backlog; saved in this browser only.</p>';
      backlogTable.closest("div").before(formWrap);
      formWrap.querySelector("#backlog-form-cancel").addEventListener("click", function () {
        editingTicket = null; document.getElementById("backlog-form").reset();
      });
      formWrap.querySelector("#backlog-form").addEventListener("submit", function (event) {
        event.preventDefault();
        var fd = new FormData(event.target);
        var rec = { title: String(fd.get("title")).trim(), project: String(fd.get("project")),
          sprint: String(fd.get("sprint")), priority: String(fd.get("priority")),
          points: Number(fd.get("points")) || 3, assignee: String(fd.get("assignee")).trim() || "Unassigned" };
        if (!rec.title) return;
        update(function (d) {
          var p = section(d, "pms", {});
          if (editingTicket) {
            var t = section(p, "tickets", {});
            t[editingTicket] = Object.assign({}, t[editingTicket], rec);
          } else {
            var added = section(p, "addedTickets", []);
            rec.code = "TH-" + (100 + added.length + Math.floor(Math.random() * 800));
            rec.status = "open";
            added.push(rec);
          }
        });
        editingTicket = null; event.target.reset();
        renderBacklog(); paintSprintStats();
        if (window.thToast) window.thToast("Backlog item saved — public Backlog updated in this browser.");
      });
    }
    document.addEventListener("click", function (event) {
      var edit = event.target.closest && event.target.closest("[data-ticket-edit]");
      var del = event.target.closest && event.target.closest("[data-ticket-delete]");
      if (edit) {
        var t = effectiveTickets(data()).filter(function (x) { return x.code === edit.getAttribute("data-ticket-edit"); })[0];
        if (!t) return;
        editingTicket = t.code;
        var form = document.getElementById("backlog-form");
        form.title.value = t.title; form.project.value = t.project; form.sprint.value = t.sprint || "Backlog";
        form.priority.value = t.priority; form.points.value = t.points; form.assignee.value = t.assignee;
        form.scrollIntoView({ behavior: "smooth" });
      }
      if (del && window.confirm("Delete backlog item " + del.getAttribute("data-ticket-delete") + "?")) {
        var code = del.getAttribute("data-ticket-delete");
        update(function (d) {
          var p = section(d, "pms", {});
          var t = section(p, "tickets", {});
          t[code] = Object.assign({}, t[code], { deleted: true });
        });
        renderBacklog(); paintSprintStats();
      }
    });
    renderBacklog();
    var sprintList = document.getElementById("sprint-list");
    var editingSprint = null;
    function sprintPill(status) {
      var label = status === "in-progress" ? "In Progress"
        : status === "completed" ? "Completed" : "Scheduled";
      var cls = status === "completed" ? "bg-emerald-100 text-emerald-700" : "bg-sky-100 text-sky-700";
      return "<span class=\"status-pill inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold " +
        cls + "\">" + label + "</span>";
    }
    function paintSprintStats() {
      var sprints = effectiveSprints(data());
      var ticketCounts = countBy(effectiveTickets(data()), "status");
      var active = sprints.filter(function (sp) { return sp.status === "in-progress"; })[0];
      document.querySelectorAll("main section .text-3xl").forEach(function (el) {
        var card = el.parentElement;
        var label = card.querySelector("p").textContent.trim();
        var sub = card.querySelectorAll("p")[2];
        if (label === "Active Sprint") {
          el.textContent = active ? active.name : "None";
          if (sub) sub.textContent = active ? "Started " + active.start : "No sprint in progress";
        } else if (label === "Backlog Issues") el.textContent = String(ticketCounts.open || 0);
        else if (label === "In Progress") el.textContent = String(ticketCounts["in-progress"] || 0);
        else if (label === "Done This Sprint") el.textContent = String(ticketCounts.completed || 0);
      });
      /* Board column counts + summary from live ticket data. */
      var boardCounts = { "To Do": ticketCounts.open || 0,
        "In Progress": ticketCounts["in-progress"] || 0,
        "In Review": ticketCounts["in-review"] || 0,
        "Done": ticketCounts.completed || 0 };
      document.querySelectorAll("main h3").forEach(function (h) {
        var name = h.textContent.trim();
        if (!(name in boardCounts)) return;
        var badge = h.parentElement.querySelector("span");
        if (badge) badge.textContent = String(boardCounts[name]);
      });
      document.querySelectorAll("main p").forEach(function (p) {
        if (/to do · .* in progress · .* in code review · .* done/.test(p.textContent)) {
          p.textContent = boardCounts["To Do"] + " to do · " + boardCounts["In Progress"] +
            " in progress · " + boardCounts["In Review"] + " in code review · " +
            boardCounts.Done + " done, matching the public Active Sprints page.";
        }
      });
    }
    function decorateSprints() {
      if (!sprintList) return;
      var overrides = (data().pms || {}).sprintOverrides || {};
      sprintList.querySelectorAll("li").forEach(function (li) {
        var nameEl = li.querySelector("p");
        if (!nameEl) return;
        var name = nameEl.textContent.trim();
        li.setAttribute("data-sprint-name", name);
        var o = overrides[name] || {};
        if (o.deleted) { li.remove(); return; }
        var status = o.status || li.getAttribute("data-status") || "scheduled";
        li.setAttribute("data-status", status);
        var pill = li.querySelector(".status-pill");
        if (pill) pill.outerHTML = sprintPill(status);
        if (o.goal) {
          var sub = li.querySelectorAll("p")[1];
          if (sub) sub.textContent = o.goal + " · " + (o.start || "") + " – " + (o.end || "");
        }
        if (li.querySelector("[data-sprint-edit]")) return;
        var wrap = document.createElement("span");
        wrap.className = "flex flex-wrap gap-2";
        var nextLabel = status === "scheduled" ? "Start" : status === "in-progress" ? "Complete" : "Reopen";
        wrap.innerHTML =
          "<button type=\"button\" data-sprint-edit class=\"rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50\">Edit</button>" +
          "<button type=\"button\" data-sprint-status class=\"rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50\">" + nextLabel + "</button>" +
          "<button type=\"button\" data-sprint-delete class=\"rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50\">Delete</button>";
        li.appendChild(wrap);
      });
      paintSprintStats();
    }
    if (sprintList && Array.isArray(pms.sprints)) {
      pms.sprints.forEach(function (s) {
        var li = document.createElement("li");
        li.setAttribute("data-status", s.status || "scheduled");
        li.className = "flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 py-3";
        li.innerHTML = "<div class=\"min-w-0\"><p class=\"text-sm font-medium text-slate-800\">" +
          esc(s.name) + "</p><p class=\"mt-0.5 text-sm text-slate-500\">" + esc(s.goal) +
          " · " + esc(s.start) + " – " + esc(s.end) + "</p></div>" + sprintPill(s.status || "scheduled");
        sprintList.appendChild(li);
      });
    }
    window.__thPaintSprintStats = paintSprintStats;
    decorateSprints();
    if (sprintList) sprintList.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-sprint-edit],[data-sprint-status],[data-sprint-delete]");
      if (!btn) return;
      var li = btn.closest("li");
      var name = li.getAttribute("data-sprint-name");
      var current = effectiveSprints(data()).filter(function (sp) { return sp.name === name; })[0] || {};
      if (btn.hasAttribute("data-sprint-edit")) {
        editingSprint = name;
        document.getElementById("sprint-name").value = current.name || name;
        document.getElementById("sprint-goal").value = current.goal || "";
        document.getElementById("sprint-start").value = current.start || "";
        document.getElementById("sprint-end").value = current.end || "";
        toast("Editing " + name + " — save with the sprint form");
        return;
      }
      if (btn.hasAttribute("data-sprint-delete")) {
        if (!window.confirm("Delete sprint \u201c" + name + "\u201d permanently?")) return;
        update(function (d) {
          var p = section(d, "pms", {});
          if (!p.sprintOverrides) p.sprintOverrides = {};
          p.sprintOverrides[name] = Object.assign({}, p.sprintOverrides[name], { deleted: true });
        });
        li.remove(); paintSprintStats(); toast("Sprint deleted");
        return;
      }
      var next = current.status === "scheduled" ? "in-progress"
        : current.status === "in-progress" ? "completed" : "scheduled";
      update(function (d) {
        var p = section(d, "pms", {});
        if (!p.sprintOverrides) p.sprintOverrides = {};
        p.sprintOverrides[name] = Object.assign({}, p.sprintOverrides[name], { status: next });
      });
      li.setAttribute("data-status", next);
      var pill = li.querySelector(".status-pill");
      if (pill) pill.outerHTML = sprintPill(next);
      btn.textContent = next === "scheduled" ? "Start" : next === "in-progress" ? "Complete" : "Reopen";
      paintSprintStats();
      toast(name + " is now " + next.replace("-", " "));
    });
    var sprintForm = document.getElementById("sprint-form");
    if (sprintForm) document.addEventListener("submit", function (event) {
      if (event.target !== sprintForm) return;
      var name = document.getElementById("sprint-name").value.trim();
      var goal = document.getElementById("sprint-goal").value.trim();
      var start = document.getElementById("sprint-start").value;
      var end = document.getElementById("sprint-end").value;
      if (!name || !goal || !start || !end || end < start) return;
      if (editingSprint) {
        event.preventDefault(); event.stopPropagation();
        var target = editingSprint; editingSprint = null;
        update(function (d) {
          var p = section(d, "pms", {});
          if (!p.sprintOverrides) p.sprintOverrides = {};
          p.sprintOverrides[target] = Object.assign({}, p.sprintOverrides[target],
            { goal: goal, start: start, end: end });
          (p.sprints || []).forEach(function (sp) {
            if (sp.name === target) { sp.goal = goal; sp.start = start; sp.end = end; }
          });
        });
        var li = sprintList && sprintList.querySelector("[data-sprint-name=\"" + target + "\"]");
        if (li) {
          var sub = li.querySelectorAll("p")[1];
          if (sub) sub.textContent = goal + " · " + start + " – " + end;
        }
        sprintForm.reset();
        toast("Sprint " + target + " saved");
        return;
      }
      update(function (d) {
        var p = section(d, "pms", {});
        if (!Array.isArray(p.sprints)) p.sprints = [];
        p.sprints.push({ name: name, goal: goal, start: start, end: end });
      });
      window.setTimeout(decorateSprints, 0);
    }, true);
  }

  /* ---- Roles ------------------------------------------------------- */
  function wireRoles() {
    if (page !== "roles.html") return;
    var assignments = (data().roles || {}).assignments || {};
    document.querySelectorAll("[data-role-select]").forEach(function (select) {
      var member = select.getAttribute("data-member");
      if (assignments[member]) {
        select.value = assignments[member];
        select.dispatchEvent(new Event("change", { bubbles: true }));
      }
      select.addEventListener("change", function () {
        var role = select.value;
        var current = (data().roles || {}).assignments || {};
        var admins = ["Brian Modansky", "Sarah Lindqvist"].filter(function (n) {
          return (current[n] || "Admin") === "Admin";
        });
        if ((member === "Brian Modansky" && role !== "Admin") ||
            (admins.length === 1 && admins[0] === member && role !== "Admin")) {
          select.value = current[member] || "Admin";
          select.dispatchEvent(new Event("change", { bubbles: true }));
          toast("You cannot demote yourself or the last remaining admin");
          return;
        }
        update(function (d) {
          var roles = section(d, "roles", {});
          section(roles, "assignments", {})[member] = role;
          /* Keep the Members page role in step. */
          var members = section(d, "members", {});
          var overrides = section(members, "overrides", {});
          var email = member.toLowerCase().replace(/[^a-z]+/g, ".").replace(/^\.|\.$/g, "") + "@example.com";
          overrides[email] = Object.assign({}, overrides[email], { role: role === "Board Member" ? "Moderator" : role });
        });
      });
    });
  }

  /* ---- Security ---------------------------------------------------- */
  function wireSecurity() {
    if (page !== "security.html") return;
    var security = data().security || {};
    var revoked = security.revoked || [];
    document.querySelectorAll("[data-revoke]").forEach(function (btn) {
      var member = btn.getAttribute("data-member");
      if (revoked.indexOf(member) !== -1) {
        var row = btn.closest("tr");
        if (row) { row.setAttribute("data-status", "revoked"); row.classList.add("opacity-60"); setPill(row, "Revoked", "bg-red-100 text-red-700"); }
        btn.disabled = true; btn.textContent = "Revoked";
        btn.classList.add("cursor-not-allowed", "opacity-50");
      }
      btn.addEventListener("click", function () {
        update(function (d) {
          var s = section(d, "security", {});
          if (!Array.isArray(s.revoked)) s.revoked = [];
          if (s.revoked.indexOf(member) === -1) s.revoked.push(member);
        });
        if (/Brian/.test(member)) {
          try { window.localStorage.removeItem("townhall.adminSession.v1"); } catch (e) {}
        }
      });
    });
    var timeout = document.querySelector("[data-session-timeout]");
    if (timeout) {
      var savedTimeout = security.timeout || (data().settings || {}).sessionTimeout;
      if (savedTimeout) timeout.value = savedTimeout;
      timeout.addEventListener("change", function () {
        update(function (d) {
          section(d, "security", {}).timeout = timeout.value;
          section(d, "settings", {}).sessionTimeout = timeout.value;
        });
      });
    }
    /* Deactivation decisions block that member's sign-in (see
       member-accounts.js) and persist via rowStatus. */
    document.addEventListener("click", function (event) {
      var btn = event.target.closest && event.target.closest("[data-action][data-target-status]");
      if (!btn) return;
      var row = btn.closest("tr");
      var cell = row && row.querySelector("td");
      var name = cell && cell.textContent.trim().split("\n")[0].trim();
      if (!name || !/approve|deny/.test(btn.getAttribute("data-action"))) return;
      update(function (d) {
        var s = section(d, "security", {});
        section(s, "deactivation", {})[name] =
          btn.getAttribute("data-action") === "approve" ? "approved" : "rejected";
      });
    });
    /* Audit log: real recorded actions first. */
    var auditTable = document.getElementById("audit-table");
    var entries = read("townhall.adminAuditLog.v1", []);
    if (auditTable && Array.isArray(entries) && entries.length) {
      var tbody = auditTable.querySelector("tbody") || auditTable;
      entries.slice(0, 10).reverse().forEach(function (entry) {
        var tr = document.createElement("tr");
        tr.className = "hover:bg-slate-50";
        tr.innerHTML = "<td class=\"px-4 py-3 text-slate-800\">" + esc(entry.message) + "</td>" +
          "<td class=\"px-4 py-3 text-slate-600\">" +
          esc(new Date(entry.at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })) + "</td>";
        tbody.insertBefore(tr, tbody.firstChild);
      });
    }
  }

  /* ---- Notifications: broadcasts persist + reach public page ------ */
  function wireNotifications() {
    if (page !== "notifications.html") return;
    var broadcasts = ((data().notifications || {}).broadcasts || []);
    var list = document.getElementById("recent-broadcasts");
    if (list) {
      broadcasts.slice().reverse().forEach(function (b) {
        var item = document.createElement("li");
        item.className = "py-3";
        item.innerHTML = "<p class=\"text-sm font-medium text-slate-800\">" + esc(b.subject) + "</p>" +
          "<p class=\"mt-1 text-xs text-slate-500\">" + esc(b.audience) + " · " +
          esc((b.channels || []).join(" + ")) + " · " +
          esc(new Date(b.at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })) + "</p>";
        list.insertBefore(item, list.firstChild);
      });
    }
    var form = document.getElementById("broadcast-form");
    if (form) document.addEventListener("submit", function (event) {
      if (event.target !== form) return;
      var audience = document.getElementById("broadcast-audience").value;
      var subject = document.getElementById("broadcast-subject").value.trim();
      var message = document.getElementById("broadcast-message").value.trim();
      var channels = Array.prototype.slice
        .call(form.querySelectorAll('input[name="broadcast-channel"]:checked'))
        .map(function (box) { return box.value; });
      if (!audience || !subject || !message || !channels.length) return;
      update(function (d) {
        var n = section(d, "notifications", {});
        if (!Array.isArray(n.broadcasts)) n.broadcasts = [];
        n.broadcasts.unshift({ audience: audience, subject: subject, message: message, channels: channels, at: Date.now() });
      });
      if (channels.indexOf("In-app") === -1) {
        toast("Broadcast saved — email delivery is not wired up on the static site, so tick In-app to reach members here");
      }
    }, true);
  }

  /* ---- Settings ---------------------------------------------------- */
  function wireSettings() {
    if (page !== "settings.html") return;
    var settings = data().settings || {};
    var fields = {
      "site-name": settings.siteName, "site-tagline": settings.tagline,
      "votes-required": settings.votesRequired,
      "petition-window": settings.petitionWindowDays,
      "session-timeout": settings.sessionTimeout,
      "blog-posts-per-page": blogPostsPerPage()
    };
    Object.keys(fields).forEach(function (id) {
      var el = document.getElementById(id);
      if (el && fields[id] != null && fields[id] !== "") el.value = fields[id];
    });
    document.addEventListener("click", function (event) {
      var btn = event.target.closest && event.target.closest("[data-action]");
      if (!btn) return;
      var action = btn.getAttribute("data-action");
      if (action === "save") {
        var votes = Number(document.getElementById("votes-required").value);
        var days = Number(document.getElementById("petition-window").value);
        var perPageEl = document.getElementById("blog-posts-per-page");
        var perPage = perPageEl ? Number(perPageEl.value) : blogPostsPerPage();
        if (!(votes >= 1) || !(days >= 1)) {
          toast("Votes required and the petition window must both be at least 1");
          return;
        }
        if (!(perPage >= 1) || perPage > 50) {
          toast("Blog posts per page must be between 1 and 50");
          return;
        }
        update(function (d) {
          d.settings = {
            siteName: document.getElementById("site-name").value.trim() || "TownHall",
            tagline: document.getElementById("site-tagline").value.trim(),
            votesRequired: votes, petitionWindowDays: days,
            blogPostsPerPage: Math.floor(perPage),
            sessionTimeout: document.getElementById("session-timeout").value
          };
          section(d, "security", {}).timeout = d.settings.sessionTimeout;
        });
      } else if (action === "delete-demo-data" || action === "reset-data") {
        var typed = window.prompt(
          "Delete ALL demo data saved in this browser? Admin changes, " +
          "created posts/petitions/meetings, votes, settings and demo " +
          "accounts will be cleared. Sample content built into the " +
          "static template files remains. This cannot be undone.\n\n" +
          "Type DELETE to confirm:");
        if (typed !== "DELETE") { toast("Demo data deletion cancelled"); return; }
        try {
          Object.keys(window.localStorage)
            .filter(function (k) {
              return (k.indexOf("townhall.") === 0 || k.indexOf("forum-thread-") === 0) &&
                k !== "townhall.adminSession.v1";
            })
            .forEach(function (k) { window.localStorage.removeItem(k); });
        } catch (e) {}
        toast("Demo data deleted in this browser");
        window.setTimeout(function () { window.location.reload(); }, 600);
      }
    });
  }

  /* ---- Members: add / promote / suspend persist + sign-in --------- */
  function memberActionsHtml(status) {
    var html = "<button type=\"button\" data-view class=\"rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50\">View</button>" +
      "<button type=\"button\" data-edit class=\"rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50\">Edit</button>" +
      "<button type=\"button\" data-change-password class=\"rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50\">Change Password</button>";
    if (status === "suspended") {
      html += "<button type=\"button\" data-action=\"reinstate\" data-target-status=\"active\" class=\"rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark\">Reinstate</button>";
    } else {
      html += "<button type=\"button\" data-action=\"promote\" class=\"rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50\">Promote</button>" +
        "<button type=\"button\" data-action=\"suspend\" data-target-status=\"suspended\" class=\"rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50\">Suspend</button>";
    }
    return html;
  }
  function paintMemberRow(row) {
    var d = row._member;
    if (!d) return;
    row.setAttribute("data-label", d.name);
    row.setAttribute("data-status", d.status === "suspended" ? "suspended" : d.role.toLowerCase());
    var cells = row.querySelectorAll("td");
    var rolePill = cells[1] && cells[1].querySelector("span");
    if (rolePill) {
      rolePill.className = "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold " +
        (d.role === "Admin" ? "bg-brand/10 text-brand-dark"
          : d.role === "Moderator" ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600");
      rolePill.textContent = d.role;
    }
    setPill(row, d.status === "suspended" ? "Suspended" : "Active",
      d.status === "suspended" ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700");
    var wrap = cells[6] && cells[6].querySelector("div");
    if (wrap) wrap.innerHTML = memberActionsHtml(d.status);
  }
  function saveMember(row) {
    var d = row._member;
    if (!d) return;
    update(function (mem) {
      var members = section(mem, "members", {});
      var overrides = section(members, "overrides", {});
      var key = (row.dataset.originalEmail || d.email).toLowerCase();
      overrides[key] = { name: d.name, email: d.email, role: d.role, status: d.status };
      if (!Array.isArray(members.added)) members.added = [];
      members.added = members.added.map(function (m) {
        return m.email.toLowerCase() === key || m.email.toLowerCase() === d.email.toLowerCase()
          ? Object.assign({}, m, { name: d.name, email: d.email, role: d.role, status: d.status }) : m;
      });
    });
  }
  function wireMembers() {
    var tbody = document.querySelector("#members-table tbody");
    if (!tbody) return;
    var members = data().members || {};
    var overrides = members.overrides || {};
    /* Restore added members (session-only before). */
    (members.added || []).forEach(function (m) {
      var exists = Array.prototype.some.call(tbody.querySelectorAll("tr"), function (row) {
        return row._member && row._member.email.toLowerCase() === m.email.toLowerCase();
      });
      if (exists) return;
      var row = document.createElement("tr");
      row.className = "hover:bg-slate-50";
      row.innerHTML =
        "<td class=\"min-w-[220px] px-4 py-3\"><div class=\"flex items-center gap-3\">" +
        "<img src=\"" + esc(avatarFor(m.name)) + "\" alt=\"" + esc(m.name) + "\" class=\"h-9 w-9 shrink-0 rounded-full object-cover\">" +
        "<span class=\"min-w-0\"><span class=\"block font-medium text-slate-900\">" + esc(m.name) + "</span>" +
        "<span class=\"block truncate text-xs text-slate-500\">" + esc(m.email) + "</span></span></div></td>" +
        "<td class=\"whitespace-nowrap px-4 py-3\"><span></span></td>" +
        "<td class=\"whitespace-nowrap px-4 py-3 text-slate-600\">0</td>" +
        "<td class=\"whitespace-nowrap px-4 py-3 text-slate-600\">0</td>" +
        "<td class=\"whitespace-nowrap px-4 py-3 text-slate-600\">" + esc(m.joined || "") + "</td>" +
        "<td class=\"whitespace-nowrap px-4 py-3\"><span class=\"status-pill\"></span></td>" +
        "<td class=\"px-4 py-3\"><div class=\"flex flex-wrap gap-2\"></div></td>";
      var person = personFor(m.name);
      row._member = {
        name: m.name, email: m.email, role: m.role, status: m.status,
        votes: "0", petitions: "0", joined: m.joined || "",
        avatarClass: "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold text-white",
        experience: person ? person.about : "Cooperative member.",
        badges: person ? person.skills : ["Member"], history: []
      };
      row.dataset.originalEmail = m.email;
      tbody.appendChild(row);
      paintMemberRow(row);
    });
    /* Apply role/status overrides (promote/suspend/roles page). */
    tbody.querySelectorAll("tr").forEach(function (row) {
      if (!row._member) return;
      var o = overrides[(row.dataset.originalEmail || row._member.email).toLowerCase()];
      if (o) {
        if (o.role) row._member.role = o.role;
        if (o.status) row._member.status = o.status;
        paintMemberRow(row);
      }
    });
    /* Promote / suspend / reinstate: admin.js only toasts or flips a
       pill for authored rows; make it real and persistent. Capture
       phase so the generic handler's toast does not claim a promote
       that did not happen. */
    tbody.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-action]");
      if (!btn) return;
      var row = btn.closest("tr");
      if (!row || !row._member) return;
      var action = btn.getAttribute("data-action");
      if (action === "promote") {
        event.preventDefault(); event.stopPropagation();
        var next = row._member.role === "Member" ? "Moderator"
          : row._member.role === "Moderator" ? "Admin" : null;
        if (!next) { toast(row._member.name + " is already an Admin"); return; }
        row._member.role = next;
        paintMemberRow(row);
        saveMember(row);
        toast(row._member.name + " promoted to " + next + " (saved in this browser)");
      } else if (action === "suspend" || action === "reinstate") {
        event.preventDefault(); event.stopPropagation();
        row._member.status = action === "suspend" ? "suspended" : "active";
        paintMemberRow(row);
        saveMember(row);
        toast(row._member.name + " — status set to " +
          (row._member.status === "suspended" ? "Suspended" : "Active") + " (saved in this browser)");
        if (window.adminRecountStats) window.adminRecountStats();
      }
    }, true);
    var form = document.getElementById("member-form");
    if (form) form.addEventListener("submit", function () {
      window.setTimeout(function () {
        tbody.querySelectorAll("tr").forEach(function (row) {
          if (!row._member) return;
          saveMember(row);
          var d = row._member;
          update(function (mem) {
            var m = section(mem, "members", {});
            if (!Array.isArray(m.added)) m.added = [];
            var authored = ["brian@example.com", "sarah.lindqvist@example.com", "marcus.webb@example.com",
              "priya.nair@example.com", "diego.alvarez@example.com", "emily.chen@example.com",
              "tom.becker@example.com", "aisha.rahman@example.com", "nora.fitzgerald@example.com",
              "ken.watanabe@example.com"];
            var key = (row.dataset.originalEmail || d.email).toLowerCase();
            if (authored.indexOf(key) === -1 &&
                !m.added.some(function (x) { return x.email.toLowerCase() === d.email.toLowerCase(); })) {
              m.added.push({ name: d.name, email: d.email, role: d.role, status: d.status, joined: d.joined });
            }
          });
        });
        paintAdminPeople();
      }, 0);
    });
  }

  /* ---- Blog built-ins: edit / unpublish / feature persist --------- */
  function wireBlog() {
    var tbody = document.querySelector("#posts-table tbody");
    if (!tbody) return;
    var overrides = data().blogBuiltin || {};
    tbody.querySelectorAll("tr").forEach(function (row) {
      if (!row._post || row._post.id) return;
      var o = overrides[row._post.slug];
      if (!o) return;
      Object.assign(row._post, o);
      row.setAttribute("data-status", row._post.status);
      row.setAttribute("data-label", row._post.title);
      var ps = row.querySelectorAll("td")[0].querySelectorAll("p");
      ps[0].innerHTML = (row._post.status === "published"
        ? "<a href=\"../blog-post.html?slug=" + encodeURIComponent(row._post.slug) + "\" class=\"text-brand hover:underline\">" + esc(row._post.title) + "</a>"
        : esc(row._post.title)) +
        (row._post.featured ? " <span class=\"ml-1 inline-flex items-center rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-amber-700\">Featured</span>" : "");
      ps[1].textContent = row._post.category;
      applyRowStatus(row, row._post.status);
      paintBlogActions(row);
    });
    function paintBlogActions(row) {
      var cell = row.querySelectorAll("td")[6];
      if (!cell || row._post.id) return;
      var status = row._post.status;
      cell.innerHTML = "<div class=\"flex flex-wrap gap-2\">" +
        "<button type=\"button\" data-edit class=\"rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50\">Edit</button>" +
        (status === "published"
          ? "<a href=\"../blog-post.html?slug=" + encodeURIComponent(row._post.slug) + "\" class=\"rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 inline-block\">View</a>" +
            "<button type=\"button\" data-action=\"unpublish\" data-target-status=\"draft\" class=\"rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50\">Unpublish</button>" +
            "<button type=\"button\" data-action=\"feature\" class=\"rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50\">" +
            (row._post.featured ? "Unfeature" : "Feature") + "</button>"
          : "<button type=\"button\" data-action=\"publish\" data-target-status=\"published\" class=\"rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark\">Publish</button>") +
        "</div>";
    }
    function saveBuiltin(row) {
      var d = row._post;
      update(function (live) {
        section(live, "blogBuiltin", {})[d.slug] = {
          title: d.title, category: d.category, status: d.status,
          featured: !!d.featured, excerpt: d.excerpt || "", body: d.body || "",
          bodyFormat: d.bodyFormat || null, originalTitle: d.originalTitle || d.title
        };
      });
    }
    tbody.querySelectorAll("tr").forEach(function (row) {
      if (row._post && !row._post.id && !row._post.originalTitle) {
        row._post.originalTitle = (overrides[row._post.slug] || {}).originalTitle || row._post.title;
      }
    });
    tbody.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-action]");
      if (!btn) return;
      var row = btn.closest("tr");
      if (!row || !row._post || row._post.id) return; /* created posts own store */
      var action = btn.getAttribute("data-action");
      if (action === "feature") {
        event.preventDefault(); event.stopPropagation();
        row._post.featured = !row._post.featured;
        saveBuiltin(row);
        var ps = row.querySelectorAll("td")[0].querySelectorAll("p");
        ps[0].innerHTML = "<a href=\"../blog-post.html?slug=" + encodeURIComponent(row._post.slug) +
          "\" class=\"text-brand hover:underline\">" + esc(row._post.title) + "</a>" +
          (row._post.featured ? " <span class=\"ml-1 inline-flex items-center rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-amber-700\">Featured</span>" : "");
        paintBlogActions(row);
        toast(row._post.featured ? "Post featured in the blog hero (saved in this browser)"
          : "Post removed from featured (saved in this browser)");
      } else if (btn.getAttribute("data-target-status")) {
        event.preventDefault(); event.stopPropagation();
        row._post.status = btn.getAttribute("data-target-status");
        applyRowStatus(row, row._post.status);
        saveBuiltin(row);
        paintBlogActions(row);
        toast(row._post.title + " — status set to " + row._post.status + " (saved in this browser)");
      }
    }, true);
    var form = document.getElementById("post-form");
    if (form) form.addEventListener("submit", function () {
      window.setTimeout(function () {
        tbody.querySelectorAll("tr").forEach(function (row) {
          if (row._post && !row._post.id) { saveBuiltin(row); paintBlogActions(row); }
        });
      }, 0);
    });
  }

  /* ---- Petitions: built-in edits + category options --------------- */
  function wirePetitions() {
    var tbody = document.querySelector("#petitions-table tbody");
    if (!tbody) return;
    var overrides = data().petitionOverrides || {};
    tbody.querySelectorAll("tr").forEach(function (row) {
      var slug = row.getAttribute("data-petition-slug");
      var o = overrides[slug];
      if (!o || !row._petition) return;
      Object.assign(row._petition, o);
      row.setAttribute("data-label", o.title || row.getAttribute("data-label"));
      var ps = row.querySelectorAll("td")[0].querySelectorAll("p");
      if (ps[0] && o.title) ps[0].textContent = o.title;
      if (ps[1] && o.category) ps[1].textContent = o.category;
    });
    var categorySelect = document.getElementById("petition-category-input");
    if (categorySelect) {
      var names = enabledCategories(data());
      if (names.length) {
        categorySelect.innerHTML = names.map(function (n) {
          return "<option>" + esc(n) + "</option>";
        }).join("");
      }
    }
    var form = document.getElementById("petition-form");
    if (form) form.addEventListener("submit", function () {
      window.setTimeout(function () {
        tbody.querySelectorAll("tr").forEach(function (row) {
          var slug = row.getAttribute("data-petition-slug");
          var created = read("townhall.petitionsCreated.v1", []);
          if (!slug || !row._petition ||
              created.some(function (p) { return p.slug === slug; })) return;
          update(function (d) {
            section(d, "petitionOverrides", {})[slug] = {
              title: row._petition.title, category: row._petition.category,
              desc: row._petition.desc
            };
          });
        });
      }, 0);
    });
  }

  /* ---- Dashboard + reports: live counts, real exports ------------- */
  function liveCounts() {
    var d = data();
    var createdPetitions = read("townhall.petitionsCreated.v1", []);
    var statuses = read("townhall.petitionStatus.v1", {});
    var deleted = read("townhall.petitionsDeleted.v1", []);
    var builtinPetitions = 12;
    var active = 0, pending = 0, passed = 0;
    var seen = {};
    Object.keys(statuses).forEach(function (slug) {
      seen[slug] = true;
      if (deleted.indexOf(slug) !== -1) return;
      var s = statuses[slug].status;
      if (s === "active") active++;
      else if (s === "pending-review") pending++;
      else if (s === "passed") passed++;
    });
    createdPetitions.forEach(function (p) {
      if (seen[p.slug] || deleted.indexOf(p.slug) !== -1) return;
      if (p.status === "active") active++;
      else if (p.status === "pending-review") pending++;
      else if (p.status === "passed") passed++;
    });
    active += Math.max(0, builtinPetitions - Object.keys(statuses)
      .filter(function (s) { return deleted.indexOf(s) === -1; }).length -
      createdPetitions.filter(function (p) { return seen[p.slug]; }).length);
    var votesMap = read("townhall.petitionVotes.v3", {});
    var votes = 0;
    Object.keys(votesMap).forEach(function (email) {
      votes += Object.keys(votesMap[email] || {}).length;
    });
    var blogCreated = read("townhall.blogPosts.v1", []);
    var blogOverrides = d.blogBuiltin || {};
    var blogPublished = 12 + blogCreated.filter(function (p) { return p.status === "published"; }).length -
      Object.keys(blogOverrides).filter(function (s) { return blogOverrides[s].status !== "published"; }).length;
    var blogDrafts = blogCreated.filter(function (p) { return p.status !== "published"; }).length +
      Object.keys(blogOverrides).filter(function (s) { return blogOverrides[s].status !== "published"; }).length;
    var meetings = read("townhall.meetings.v1", []);
    var comments = d.comments || {};
    var inReview = Object.keys(comments).filter(function (k) {
      return comments[k].status === "pending" || comments[k].status === "flagged";
    }).length;
    var localComments = read("townhall.blogComments.v1", {});
    Object.keys(localComments).forEach(function (slug) {
      (localComments[slug] || []).forEach(function (c) {
        if (c.status === "pending" || c.status === "flagged") inReview++;
      });
    });
    return {
      members: 10 + ((d.members || {}).added || []).length,
      activePetitions: active, pendingPetitions: pending, passedPetitions: passed,
      votes: votes, blogPublished: blogPublished, blogDrafts: blogDrafts,
      upcomingMeetings: Array.isArray(meetings) ? meetings.length : 0,
      commentsInReview: inReview,
      openProjects: Array.isArray(d.projects)
        ? d.projects.filter(function (p) { return p.status !== "archived" && p.status !== "completed"; }).length : 8
    };
  }
  function setStat(label, value, sub) {
    document.querySelectorAll("main p.text-3xl").forEach(function (valueEl) {
      var card = valueEl.closest("div");
      while (card && !/rounded-xl/.test(card.className || "")) card = card.parentElement;
      if (!card) return;
      var labelEl = card.querySelector("p.uppercase");
      if (!labelEl) return;
      var clone = labelEl.cloneNode(true);
      clone.querySelectorAll(".tip-wrap").forEach(function (el) { el.remove(); });
      if (clone.textContent.trim().toLowerCase() !== label.toLowerCase()) return;
      valueEl.textContent = String(value);
      if (sub) {
        var ps = card.querySelectorAll("p");
        if (ps.length > 2) ps[ps.length - 1].textContent = sub;
      }
    });
  }
  function wireDashboard() {
    if (page !== "index.html") return;
    var c = liveCounts();
    setStat("Total Members", c.members, "Members in this browser's admin list");
    setStat("Active Petitions", c.activePetitions, c.pendingPetitions + " awaiting review");
    setStat("Votes Cast", c.votes, c.votes ? "Votes saved in this browser" : "No votes yet");
    setStat("Open Projects", c.openProjects, "Projects in the admin list");
    setStat("Blog Posts", c.blogPublished, c.blogDrafts + " drafts");
    setStat("Comments in Review", c.commentsInReview, "Flagged and pending in this browser");
    if (c.upcomingMeetings) setStat("Upcoming Meetings", c.upcomingMeetings, "Meetings scheduled in this browser");
  }
  function wireReports() {
    if (page !== "reports.html") return;
    var c = liveCounts();
    setStat("Votes This Month", c.votes, c.votes ? "Votes saved in this browser" : "No votes yet");
    setStat("New Members", c.members, "Members in this browser's admin list");
    var decided = c.passedPetitions + c.activePetitions;
    setStat("Petition Approval Rate",
      decided ? Math.round(c.passedPetitions / Math.max(1, c.passedPetitions + c.pendingPetitions) * 100) + "%" : "0%",
      c.passedPetitions + " passed · " + c.activePetitions + " active · " + c.pendingPetitions + " pending");
    /* Top petitions from real votes in this browser. */
    var votesMap = read("townhall.petitionVotes.v3", {});
    var bySlug = {};
    Object.keys(votesMap).forEach(function (email) {
      Object.keys(votesMap[email] || {}).forEach(function (slug) {
        bySlug[slug] = bySlug[slug] || { yes: 0, total: 0 };
        bySlug[slug].total++;
        if (votesMap[email][slug].dir === "up") bySlug[slug].yes++;
      });
    });
    var top = Object.keys(bySlug).sort(function (a, b) { return bySlug[b].total - bySlug[a].total; }).slice(0, 5);
    var ol = document.querySelector("main ol");
    if (ol && top.length) {
      ol.innerHTML = top.map(function (slug, i) {
        var title = slug.replace(/-/g, " ").replace(/\b\w/g, function (ch) { return ch.toUpperCase(); });
        return "<li class=\"flex flex-wrap items-center gap-3 py-3\"><span class=\"font-semibold\">" + (i + 1) + ". " +
          esc(title) + "</span><span class=\"text-sm text-slate-500\">" + bySlug[slug].total + " votes · " +
          Math.round(bySlug[slug].yes / bySlug[slug].total * 100) + "% yes</span></li>";
      }).join("");
    }
    document.addEventListener("click", function (event) {
      var btn = event.target.closest && event.target.closest("[data-action='export']");
      if (!btn) return;
      event.preventDefault(); event.stopPropagation();
      var isPdf = /PDF/i.test(btn.textContent);
      var rows = [
        ["Metric", "Value"],
        ["Votes cast (this browser)", c.votes],
        ["Members (admin list)", c.members],
        ["Active petitions", c.activePetitions],
        ["Pending petitions", c.pendingPetitions],
        ["Passed petitions", c.passedPetitions],
        ["Published blog posts", c.blogPublished],
        ["Blog drafts", c.blogDrafts],
        ["Comments in review", c.commentsInReview],
        ["Open projects", c.openProjects]
      ];
      top.forEach(function (slug) {
        rows.push(["Petition votes: " + slug, bySlug[slug].total + " (" + bySlug[slug].yes + " yes)"]);
      });
      if (isPdf) {
        var win = window.open("", "_blank");
        if (!win) { toast("Print window was blocked — allow pop-ups to save the PDF"); return; }
        win.document.write("<!DOCTYPE html><html><head><title>TownHall Report</title></head><body style=\"font-family:system-ui,sans-serif;margin:32px\">" +
          "<h1>Reports &amp; Analytics</h1><p>Generated " + esc(new Date().toLocaleString()) +
          " from data saved in this browser. Use Print → Save as PDF.</p><table border=\"1\" cellspacing=\"0\" cellpadding=\"8\">" +
          rows.map(function (r) { return "<tr><td>" + esc(r[0]) + "</td><td>" + esc(r[1]) + "</td></tr>"; }).join("") +
          "</table></body></html>");
        win.document.close(); win.focus();
        window.setTimeout(function () { win.print(); }, 250);
        toast("Report opened — choose Save as PDF in the print dialog");
      } else {
        var csv = rows.map(function (r) {
          return r.map(function (v) { return "\"" + String(v).replace(/"/g, "\"\"") + "\""; }).join(",");
        }).join("\n");
        var blob = new Blob([csv + "\n"], { type: "text/csv" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url; a.download = "townhall-report.csv";
        document.body.appendChild(a); a.click(); a.remove();
        window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        toast("Report CSV downloaded");
      }
    }, true);
  }

  /* Blog posts-per-page input (Admin > Blog toolbar and
     Admin > Settings): one stored setting, saved on change. */
  function wireBlogPostsPerPage() {
    var input = document.getElementById("blog-posts-per-page");
    if (!input) return;
    input.value = blogPostsPerPage();
    input.addEventListener("change", function () {
      var n = Number(input.value);
      if (!(n >= 1) || n > 50) {
        toast("Blog posts per page must be between 1 and 50");
        input.value = blogPostsPerPage();
        return;
      }
      n = Math.floor(n);
      update(function (d) { section(d, "settings", {}).blogPostsPerPage = n; });
      input.value = n;
      toast("Blog listing will show " + n + (n === 1 ? " post" : " posts") + " per page");
    });
  }

  function wireAdmin() {
    wireToggles();
    wireRowStatus();
    wireCategories();
    wireComments();
    wirePolicies();
    wireRoadmap();
    wireProjects();
    wirePms();
    wireRoles();
    wireSecurity();
    wireNotifications();
    wireSettings();
    wireBlogPostsPerPage();
    wireMembers();
    wireBlog();
    wirePetitions();
    wireDashboard();
    wireReports();
    paintAdminPeople();
    if (window.adminRecountStats) window.adminRecountStats();
    if (window.__thPaintSprintStats) window.__thPaintSprintStats();
  }

  if (isAdmin) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", wireAdmin);
    } else { wireAdmin(); }
  } else {
    applyPublic();
    wirePublicDelegates();
  }
})();
