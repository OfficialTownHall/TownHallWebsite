/* TownHall static blog store (Brian, 2026-12-13).
 *
 * The static site has no backend, so blog posts created in
 * admin/blog.html are kept in this browser's localStorage and read
 * back here on the public pages:
 *   - published posts join the blog listing (blog.html, newest first)
 *   - published + featured posts join the home hero slider
 *     (index.html / index-linked.html) and the blog featured slider,
 *     newest first, with their uploaded image as slide + thumbnail
 *   - js/hero-posts.js merges them for the sidebar, related cards
 *     and the blog-post.html?slug=... page
 * Draft/scheduled posts stay admin-only. Posts live only in the
 * browser that created them (same origin) — they are not shared
 * with other visitors; the Next.js app is the multi-user version.
 *
 * Loaded before js/site.js so injected slides/cards exist when the
 * slider and List.js search initialise. In admin/blog.html it is
 * loaded as ../js/blog-store.js and only the store API is used.
 */
(function () {
  "use strict";
  var KEY = "townhall.blogPosts.v1";
  var DEFAULT_IMAGE = "images/blog-hero-server.jpg";
  /* Slugs already used by the built-in posts (js/hero-posts.js). */
  var BUILTIN_SLUGS = [
    "webhosting-coop-added-new-servers",
    "inside-the-server-hall-faster-cooler-quieter",
    "how-server-redundancy-keeps-your-site-online",
    "reading-the-numbers-what-our-uptime-data-tells-us",
    "why-we-chose-nvidia-for-our-next-servers",
    "how-ai-is-changing-the-way-we-write-code",
    "what-members-decided-at-the-last-board-meeting"
  ];

  function slugify(title) {
    var slug = String(title || "")
      .toLowerCase()
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80)
      .replace(/-+$/g, "");
    return slug || "blog-post";
  }
  function uniqueSlug(title, keepSlug) {
    var base = slugify(title);
    var taken = {};
    BUILTIN_SLUGS.forEach(function (s) { taken[s] = true; });
    all().forEach(function (p) { if (p.slug !== keepSlug) taken[p.slug] = true; });
    if (!taken[base]) return base;
    for (var i = 2; ; i++) {
      if (!taken[base + "-" + i]) return base + "-" + i;
    }
  }
  function all() {
    try {
      var raw = window.localStorage.getItem(KEY);
      var posts = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(posts)) return [];
      return posts
        .filter(function (p) { return p && p.slug && p.title; })
        .sort(function (a, b) {
          return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
        });
    } catch (e) {
      return [];
    }
  }
  function published() {
    return all().filter(function (p) { return p.status === "published"; });
  }
  function write(posts) {
    window.localStorage.setItem(KEY, JSON.stringify(posts));
  }
  /* Insert or replace by id. Throws on quota so callers can report
   * honestly instead of claiming the post was saved. */
  function save(post) {
    var posts = all().filter(function (p) { return p.id !== post.id; });
    posts.push(post);
    write(posts);
    return post;
  }
  function remove(id) {
    write(all().filter(function (p) { return p.id !== id; }));
  }
  function excerptFor(post) {
    if (post.excerpt) return post.excerpt;
    /* Editor bodies are sanitized HTML (bodyFormat:"html"): the
     * listing/hero excerpt is plain text, so strip the markup
     * (js/rich-text.js) instead of showing tags to readers. */
    var text = window.TownHallRichText
      ? window.TownHallRichText.bodyText(post.body || "", post.bodyFormat)
      : String(post.body || "").replace(/<[^>]*>/g, " ");
    var first = text.split(/\n\s*\n/)[0].replace(/\s+/g, " ").trim();
    return first.length > 220 ? first.slice(0, 220).replace(/\s+\S*$/, "") + "…" : first;
  }
  /* Read an uploaded image, downscale it so localStorage can hold it
   * (max 1600px wide, JPEG), and resolve with a data URL. GIFs keep
   * their animation only if already small; otherwise first frame. */
  function fileToDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error("Could not read the image file.")); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error("That file is not a readable image.")); };
        img.onload = function () {
          var max = 1600;
          var scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
          if (scale === 1 && String(reader.result).length < 900000) {
            resolve(reader.result);
            return;
          }
          var canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
          canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.85));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  window.TownHallBlogStore = {
    KEY: KEY,
    DEFAULT_IMAGE: DEFAULT_IMAGE,
    slugify: slugify,
    uniqueSlug: uniqueSlug,
    all: all,
    published: published,
    save: save,
    remove: remove,
    excerptFor: excerptFor,
    fileToDataUrl: fileToDataUrl
  };

  /* ---------- public-page injection (not in admin/) ---------- */
  if (/\/admin\//.test(window.location.pathname)) return;
  var posts = published();
  if (!posts.length) return;
  var featured = posts.filter(function (p) { return p.featured; }).slice(0, 14);

  function href(post) { return "blog-post.html?slug=" + encodeURIComponent(post.slug); }
  function imageFor(post) { return post.image || DEFAULT_IMAGE; }
  function metaHtml(post, brandSpans) {
    var d = new Date(post.createdAt);
    var date = isNaN(d) ? "" : d.toLocaleDateString("en-US", {
      month: "2-digit", day: "2-digit", year: "numeric"
    });
    var time = isNaN(d) ? "" : d.toLocaleTimeString("en-US", {
      hour: "numeric", minute: "2-digit"
    }).toLowerCase().replace(/\s/g, "");
    var pub = brandSpans ? '<span class="text-brand">Published:</span>' : '<span class="font-semibold">Published:</span>';
    var com = brandSpans ? '<span class="text-brand">Comments:</span>' : '<span class="font-semibold">Comments:</span>';
    var aut = brandSpans ? '<span class="text-brand">Author:</span>' : '<span class="font-semibold">Author:</span>';
    var sep = brandSpans ? "text-gray-400" : "text-gray-300";
    return pub + " " + date + (time ? " - " + time : "") +
      ' <span class="mx-2 font-normal ' + sep + '">|</span> ' + com + " 0" +
      '<span class="block">' + aut + " " + escapeHtml(post.author || "Brian Modansky") + "</span>";
  }
  function escapeHtml(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function fillSlide(slide, post) {
    slide.querySelectorAll("a").forEach(function (a) {
      a.href = href(post);
      if (a.getAttribute("aria-label")) a.setAttribute("aria-label", "Read blog post: " + post.title);
    });
    slide.querySelectorAll("h1 a, h2, h3 a").forEach(function (h) { h.textContent = post.title; });
    var img = slide.querySelector("img");
    if (img) { img.src = imageFor(post); img.alt = post.title; }
    slide.querySelectorAll("p").forEach(function (p) {
      if (p.textContent.indexOf("Published:") !== -1) p.innerHTML = metaHtml(post, false);
      else if (p.className.indexOf("leading-relaxed") !== -1) p.textContent = excerptFor(post);
    });
    return slide;
  }
  function fillCard(card, post) {
    card.querySelectorAll("a").forEach(function (a) { a.href = href(post); });
    var img = card.querySelector("img");
    if (img) { img.src = imageFor(post); img.alt = post.title; }
    var title = card.querySelector(".title a") || card.querySelector("h3 a");
    if (title) title.textContent = post.title;
    card.querySelectorAll("p").forEach(function (p) {
      if (p.textContent.indexOf("Published:") !== -1) p.innerHTML = metaHtml(post, true);
      else if (p.className.indexOf("leading-relaxed") !== -1) p.textContent = excerptFor(post);
    });
    return card;
  }

  /* Featured sliders (home hero + blog hero): prepend featured posts
   * newest-first, cloning the template's own slide/dot/thumb markup.
   * site.js then caps at 14 slides, dedupes images and wires the
   * controls, so controls are renumbered here to match slide order. */
  document.querySelectorAll("[data-slider][data-autorotate]").forEach(function (slider) {
    if (!featured.length) return;
    var track = slider.querySelector(".slider-track");
    var firstSlide = track && track.querySelector(".slider-slide");
    if (!track || !firstSlide) return;
    var slidePattern = firstSlide.cloneNode(true);
    featured.slice().reverse().forEach(function (post) {
      track.insertBefore(fillSlide(slidePattern.cloneNode(true), post), track.firstChild);
    });
    var slideTitles = Array.prototype.map.call(
      track.querySelectorAll(".slider-slide"),
      function (s) {
        var h = s.querySelector("h1 a, h2, h3 a");
        return h ? h.textContent.trim() : "";
      }
    );
    [".slider-dot", ".hero-thumb"].forEach(function (selector) {
      var existing = slider.querySelectorAll(selector);
      if (!existing.length) return;
      var pattern = existing[0].cloneNode(true);
      var parent = existing[0].parentNode;
      featured.slice().reverse().forEach(function (post) {
        var control = pattern.cloneNode(true);
        var titleEl = control.querySelector(".thumb-title");
        if (titleEl) titleEl.textContent = post.title;
        var img = control.querySelector("img");
        if (img) img.src = imageFor(post);
        parent.insertBefore(control, parent.firstChild);
      });
      slider.querySelectorAll(selector).forEach(function (control, i) {
        control.dataset.slideTo = String(i);
        var title = slideTitles[i] || "";
        if (selector === ".hero-thumb") {
          control.setAttribute("aria-label", "Show slide " + (i + 1) + ": " + title);
        } else if ((control.getAttribute("aria-label") || "").indexOf(":") !== -1) {
          control.setAttribute("aria-label", "Slide " + (i + 1) + ": " + title);
        } else {
          control.setAttribute("aria-label", "Slide " + (i + 1));
        }
      });
    });
  });

  /* Blog listing: every published post, newest first, ahead of the
   * built-in cards. List.js (site.js) indexes them for search. */
  var list = document.getElementById("blog-posts");
  if (list) {
    var firstCard = list.querySelector("article");
    if (firstCard) {
      var cardPattern = firstCard.cloneNode(true);
      posts.slice(0, 20).reverse().forEach(function (post) {
        list.insertBefore(fillCard(cardPattern.cloneNode(true), post), list.firstChild);
      });
    }
  }
})();
