/* Static hero blog posts (Brian, 2026-12-13): blog-post.html?slug=...
 * shows the post matching the home hero thumbnail title, with the
 * same relevant image as the thumbnail/featured slide. */
(function () {
  var POSTS = {"webhosting-coop-added-new-servers": {"title": "WebHosting.coop Added New Servers", "image": "images/hero-added-new-servers.jpg", "author": "Brian Modansky", "date": "2026-12-12", "body": "We have added a new row of servers to the WebHosting.coop hall, and your sites will feel the difference. The new machines bring faster processors, more memory, and solid-state storage, so pages load quicker and traffic spikes are handled with room to spare.\n\nExtra capacity means new members can join without slowing anyone down, while redundant power and mirrored drives keep every site online if one machine fails. Workloads are balanced across the hall automatically, so a busy site no longer competes with its neighbours for the same hardware.\n\nIt is the cooperative investing in its infrastructure \u2014 owned by members, built for members, and ready for what comes next. Members approved this purchase in TownHall, and we will report back on performance once the new row has carried a full month of traffic."}, "inside-the-server-hall-faster-cooler-quieter": {"title": "Inside the Server Hall: Faster, Cooler, Quieter", "image": "images/hero-inside-server-hall.jpg", "author": "Aisha Rahman", "date": "2026-12-11", "body": "Step inside the hall where our members' sites live and see the hardware your membership pays for. New cooling keeps the racks running quietly and efficiently, while faster processors and solid-state storage cut page load times across the cooperative.\n\nEvery rack was chosen by the board, voted on by members, and installed by our own team. Hot-aisle containment and variable-speed fans mean the hall now uses measurably less power per hosted site than it did a year ago, even as traffic has grown.\n\nTake a look behind the doors at the blinking lights, the tidy cabling, and the upgrades that keep your website fast, cool, and reliable around the clock."}, "how-server-redundancy-keeps-your-site-online": {"title": "How Server Redundancy Keeps Your Site Online", "image": "images/hero-server-redundancy.jpg", "author": "Brian Modansky", "date": "2026-12-10", "body": "When one server fails, another takes over in seconds, and your visitors never notice a thing. Redundancy is built into every layer of WebHosting.coop hosting, from mirrored drives and backup power to failover servers that step in the moment something goes wrong.\n\nWe walk through the systems that protect your site through hardware failures, power cuts, and busy traffic spikes: RAID storage, dual power feeds, automatic health checks, and load balancing that routes around a sick machine before it becomes an outage.\n\nA cooperative that owns its own infrastructure can keep your website online when a single server cannot \u2014 and because members vote on the hardware budget, you decide how much redundancy is enough."}, "reading-the-numbers-what-our-uptime-data-tells-us": {"title": "Reading the Numbers: What Our Uptime Data Tells Us", "image": "images/hero-uptime-data.jpg", "author": "Sarah Lindqvist", "date": "2026-12-09", "body": "We publish our uptime numbers for every member to see, because a cooperative should be honest about how it is doing. Here is what the latest data says about reliability across the cooperative \u2014 the months we sailed through without a hitch, the brief outages that taught us something, and the patterns hiding behind the percentages.\n\nThe charts break availability down by server hall and by cause, so you can see whether downtime came from hardware, network providers, or our own maintenance windows. Planned maintenance is reported separately from unplanned outages, never hidden inside the headline figure.\n\nWe also show where we are still improving, from faster incident response to better monitoring, so you can judge for yourself whether the numbers live up to the promise of hosting you can trust."}, "why-we-chose-nvidia-for-our-next-servers": {"title": "Why We Chose NVIDIA for Our Next Servers", "image": "images/blog-nvidia.jpg", "author": "Ken Watanabe", "date": "2026-12-08", "body": "Our next round of servers needed serious horsepower for AI workloads and modern sites, so the choice of hardware mattered. Here is why the board voted for NVIDIA, from the graphics processors that speed up machine learning to the energy efficiency that keeps running costs down for members.\n\nGPU acceleration makes image processing, search indexing, and AI-assisted tools dramatically faster, while mature drivers and a long support window reduce the maintenance burden on our small team. The alternative chips were cheaper up front but cost more per unit of work over their lifetime.\n\nWe explain what the upgrade means in practice \u2014 faster builds, smoother AI tools, and room to grow \u2014 and what members get from the investment, now and as new features arrive on the cooperative's platform."}, "how-ai-is-changing-the-way-we-write-code": {"title": "How AI Is Changing the Way We Write Code", "image": "images/blog-php.jpg", "author": "Priya Nair", "date": "2026-12-07", "body": "AI assistants now write boilerplate, suggest fixes, and review code alongside us \u2014 but they have not replaced the judgement that makes software good. We look at how code completion and AI pair programmers are changing daily work for developers building on the coop, from faster prototypes to trickier debugging.\n\nThe skills that matter most are shifting: reading code critically, writing clear specifications, and testing thoroughly matter more when the machine writes the first draft. Generated code still needs a human who understands the system it lands in.\n\nThis post explores how to work with AI, not against it \u2014 and how the cooperative can help members learn these new tools together through workshops and shared practice."}, "what-members-decided-at-the-last-board-meeting": {"title": "What Members Decided at the Last Board Meeting", "image": "images/blog-meeting.jpg", "author": "Emily Chen", "date": "2026-12-06", "body": "Budgets, server purchases, and new member benefits \u2014 a plain-language rundown of every decision the board made at the last meeting, and what happens next. Find out which proposals passed, which ones were sent back for more discussion, and how each vote affects your membership, your hosting, and the cooperative's plans for the year ahead.\n\nMembers approved the new server row, the GPU upgrade, and publishing a monthly uptime report. The workshops program was funded for another quarter, and the green-energy proposal returns next month with updated quotes.\n\nNo jargon, no minutes to wade through: just the decisions that matter, why the board made them, and when members can expect to see the results."}};
  // Posts created in the static admin panel (js/blog-store.js,
  // localStorage): published ones merge in newest-first for the
  // sidebar, related cards and their own blog-post page.
  if (window.TownHallBlogStore) {
    window.TownHallBlogStore.published().forEach(function (post) {
      if (POSTS[post.slug]) return;
      POSTS[post.slug] = {
        title: post.title,
        image: post.image || window.TownHallBlogStore.DEFAULT_IMAGE,
        author: post.author || "Brian Modansky",
        date: String(post.createdAt || "").slice(0, 10),
        sortDate: post.createdAt || "",
        body: post.body || "",
        bodyFormat: post.bodyFormat || null,
        featured: !!post.featured,
        comments: 0
      };
    });
  }
  // Right "Blog Posts" sidebar (all pages): Featured and Recent use
  // the exact same rendering — same item layout, h-16 w-24 featured
  // image and post links; only the post set differs (Featured =
  // featured posts, Recent = newest posts, both newest first).
  var sidebar = document.getElementById("sidebar-articles");
  if (sidebar) {
    var ordered = Object.keys(POSTS).map(function (k) {
      return { slug: k, title: POSTS[k].title, image: POSTS[k].image, date: POSTS[k].date, sortDate: POSTS[k].sortDate || POSTS[k].date, featured: POSTS[k].featured !== false };
    }).sort(function (a, b) { return b.sortDate.localeCompare(a.sortDate); });
    var sidePattern = sidebar.querySelector("li, article");
    var sideCount = sidebar.querySelectorAll("li, article").length || 4;
    var renderSidebar = function (tab) {
      if (!sidePattern) return;
      var featuredPosts = ordered.filter(function (x) { return x.featured; });
      var posts = (tab === "Recent" || !featuredPosts.length ? ordered : featuredPosts)
        .slice(0, sideCount);
      sidebar.innerHTML = "";
      posts.forEach(function (post2, i) {
        var li = sidePattern.cloneNode(true);
        if (i === posts.length - 1) {
          li.className = li.className.replace(/border-b border-dashed border-brand-light\s*/, "");
          if (li.tagName === "ARTICLE" && li.className.indexOf("last:pb-0") === -1)
            li.className += " last:pb-0";
        }
        li.querySelectorAll("a").forEach(function (a) {
          a.href = "blog-post.html?slug=" + post2.slug;
        });
        var img = li.querySelector("img");
        if (img) {
          img.src = post2.image; img.alt = post2.title;
          // Same size/crop in both tabs, whatever the authored pattern.
          img.className = img.className.replace(/\bh-\d+\b/, "h-16").replace(/\bw-\d+\b/, "w-24");
          if (img.className.indexOf("object-cover") === -1) img.className += " object-cover";
        }
        var t = li.querySelector("a.dashed-link") || li.querySelectorAll("a")[1];
        if (t) t.textContent = post2.title;
        sidebar.appendChild(li);
      });
      sidebar.dataset.activeTab = tab;
    };
    renderSidebar("Featured");
    sidebar.addEventListener("blog-posts-tab", function (e) {
      renderSidebar(e.detail && e.detail.tab === "Recent" ? "Recent" : "Featured");
    });
  }
  var slug = new URLSearchParams(window.location.search).get("slug") ||
    "webhosting-coop-added-new-servers";
  // Related cards (all pages): the next posts after the current one
  // (wrapping), each with its own featured image/title/link/excerpt.
  var orderedAll = Object.keys(POSTS).map(function (k) {
    return { slug: k, title: POSTS[k].title, image: POSTS[k].image, date: POSTS[k].date, sortDate: POSTS[k].sortDate || POSTS[k].date, body: POSTS[k].body, bodyFormat: POSTS[k].bodyFormat || null };
  }).sort(function (a, b) { return b.sortDate.localeCompare(a.sortDate); });
  var startAt = orderedAll.findIndex(function (p) { return p.slug === slug; });
  var isPostPage = /blog-post\.html$/.test(window.location.pathname);
  document.querySelectorAll("[data-related-card]").forEach(function (card, i) {
    var rel = orderedAll[(isPostPage && startAt >= 0 ? startAt + 1 + i : i) % orderedAll.length];
    card.querySelectorAll("a").forEach(function (a) { a.href = "blog-post.html?slug=" + rel.slug; });
    var img = card.querySelector("img");
    if (img) { img.src = rel.image; img.alt = rel.title; }
    var h = card.querySelector("h3 a");
    if (h) h.textContent = rel.title;
    var ex = card.querySelector("p");
    if (ex) {
      var relText = window.TownHallRichText
        ? window.TownHallRichText.bodyText(rel.body, rel.bodyFormat)
        : rel.body;
      ex.textContent = relText.split(/\n\n+/)[0].replace(/\s+/g, " ").trim().slice(0, 160).replace(/\s+\S*$/, "") + "\u2026";
    }
  });
  if (!isPostPage) return;
  // Featured image/title/breadcrumb are authored hidden until this
  // post's own image/title are set below (same flash guard as the
  // Next.js app), then revealed synchronously before first paint.
  var revealPostHeader = function () {
    document.querySelectorAll("[data-hydrate-hide]").forEach(function (el) {
      el.style.visibility = "visible";
    });
  };
  var post = POSTS[slug];
  if (!post) { revealPostHeader(); return; }
  document.title = post.title + " | WebHosting.coop Blog";
  var crumb = document.querySelector('nav[aria-label="Breadcrumb"] [aria-current="page"]');
  if (crumb) crumb.textContent = post.title;
  var title = document.querySelector("article h1");
  if (title) title.textContent = post.title;
  var meta = title && title.parentElement.querySelector("p");
  if (meta) {
    var d = new Date(post.date + "T12:00:00");
    meta.innerHTML = '<span class="text-brand">Published:</span> ' +
      d.toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "numeric" }) +
      ' <span class="mx-2 font-normal text-gray-400">|</span> <span class="text-brand">Comments:</span> ' + (post.comments != null ? post.comments : 6667) +
      '<span class="block"><span class="text-brand">Author:</span> ' + post.author + "</span>";
  }
  var body = document.querySelector("article .space-y-5");
  if (body) {
    /* Editor posts (bodyFormat:"html") render their formatting
     * through the allowlist sanitizer (js/rich-text.js) — script,
     * event handlers, javascript: URLs, iframes and styles are
     * stripped even if localStorage was hand-edited. Built-in and
     * pre-editor plain-text posts are escaped, paragraphs kept. */
    body.classList.add("th-rich");
    body.innerHTML = window.TownHallRichText
      ? window.TownHallRichText.renderBody(post.body, post.bodyFormat)
      : post.body.split(/\n\n+/).map(function (para) {
          var p = document.createElement("p");
          p.textContent = para;
          return p.outerHTML;
        }).join("");
  }
  // Blog post page (Brian, 2026-12-13): no slider thumbnails — only
  // this post's own featured image, the same image as its home hero
  // slide/thumbnail.
  var featuredImg = document.querySelector("[data-featured-image]");
  if (featuredImg) { featuredImg.src = post.image; featuredImg.alt = post.title; }
  // Defensive: strip any leftover slider slides/thumbnails/chevrons.
  document.querySelectorAll(
    '[aria-label="Post photos"] .slider-slide:not(:first-child), ' +
    '[aria-label="Post photos"] [data-slide-to], ' +
    '[aria-label="Post photos"] [data-slider-prev], ' +
    '[aria-label="Post photos"] [data-slider-next]'
  ).forEach(function (el) { el.remove(); });
  revealPostHeader();
})();
