/* TownHall static forum store (2026-12-16).
 * Built-in forum categories/threads/replies plus every change made in
 * admin/forums.html or on the public forum pages, kept in this
 * browser's localStorage (townhall.forum.v1) and read back on
 * forum.html, forum-category.html and forum-thread.html. Same-browser
 * only — the Next.js app is the multi-user version. */
(function () {
  "use strict";
  var KEY = "townhall.forum.v1";
  var DATA = {"categories": [{"slug": "webhosting-coop-announcements", "name": "WebHosting.coop Announcements", "description": "Stay informed about the latest WebHosting.coop announcements, including company news, hosting service updates, infrastructure, etc...", "section": "announcements"}, {"slug": "announcements-company-news", "name": "Announcements & Company News", "description": "Official announcements, company updates, service changes, and important community news.", "section": "announcements"}, {"slug": "shared-web-hosting", "name": "Shared Web Hosting", "description": "Affordable and reliable hosting that allows multiple websites to share server resources while providing everything needed to establish your site.", "section": "services"}, {"slug": "cloud-hosting", "name": "Cloud Hosting", "description": "Flexible, scalable hosting that distributes resources across multiple servers to deliver improved performance, reliability, and redundancy.", "section": "services"}, {"slug": "dedicated-hosting", "name": "Dedicated Hosting", "description": "Powerful hosting with an entire physical server dedicated to your website or applications, providing greater control, performance, and security.", "section": "services"}, {"slug": "enterprise-hosting", "name": "Enterprise Hosting", "description": "High-performance hosting solutions designed for organizations with demanding infrastructure requirements, advanced security needs, and support.", "section": "services"}], "threads": [{"slug": "should-website-statistics-be-added-to-the-homepage", "category": "webhosting-coop-announcements", "title": "Should Website Statistics Be Added To The Homepage?", "author": "Brian Modansky", "date": "2026-12-15", "body": "Adding website statistics to the homepage of a web hosting control panel is a great way to give customers immediate access to important information about their websites without having to navigate through several different sections. When customers log in, they should be able to quickly see how their websites are performing, including visitor traffic, page views, bandwidth usage, storage consumption, and other important metrics.\n\nWebsite statistics also help customers make better decisions about managing and improving their websites. By providing a quick overview of traffic trends, visitor activity, and resource consumption, customers can identify potential problems, recognize growth opportunities, and determine whether they need to upgrade their hosting resources. What do members think — should statistics live on the homepage?", "replies": [{"author": "John Smith", "date": "2026-12-15", "body": "I think adding website statistics to the homepage is an excellent idea. When members log into their hosting control panel, they should immediately be able to see how their websites are performing without having to navigate through several different sections."}, {"author": "Sarah Lindqvist", "date": "2026-12-15", "body": "Agreed, as long as the numbers are the real ones from the monthly uptime report and not a vanity chart. Traffic, bandwidth, and storage at a glance would save me three clicks every morning."}]}, {"slug": "new-servers-are-online-what-members-need-to-know", "category": "announcements-company-news", "title": "New Servers Are Online — What Members Need To Know", "author": "Brian Modansky", "date": "2026-12-14", "body": "The new server row is online and member sites are being balanced across it this week. No action is needed from members, and there is no planned downtime.\n\nIf your site feels faster, that is the new hardware. If anything looks wrong, reply here with your domain and what you are seeing.", "replies": [{"author": "Emily Chen", "date": "2026-12-14", "body": "My site load time dropped noticeably this morning. Thank you to everyone who installed and tested the new row."}, {"author": "Ken Watanabe", "date": "2026-12-14", "body": "Balancing finished for my account with zero downtime. The GPU nodes are noticeably quicker for image jobs too."}]}, {"slug": "how-do-i-speed-up-my-shared-hosting-site", "category": "shared-web-hosting", "title": "How Do I Speed Up My Shared Hosting Site?", "author": "Emily Chen", "date": "2026-12-14", "body": "My shared hosting site takes a few seconds to load its homepage, especially on mobile. I have compressed images already. What else should I check first?\n\nI would love a checklist in the order that makes the biggest difference.", "replies": [{"author": "Priya Nair", "date": "2026-12-14", "body": "Start with caching and a CDN for static files, then check for slow plugins. On shared hosting those two usually account for most of the wait."}, {"author": "Diego Alvarez", "date": "2026-12-14", "body": "Also enable PHP OPcache in the control panel if it is off, and keep your database tables optimized. Happy to look at a waterfall chart if you post one."}]}, {"slug": "scaling-up-for-a-traffic-spike-without-downtime", "category": "cloud-hosting", "title": "Scaling Up For A Traffic Spike Without Downtime", "author": "Priya Nair", "date": "2026-12-13", "body": "Our shop gets mentioned in a newsletter next week and traffic could jump tenfold for a day. How do members scale cloud hosting up for a spike and back down afterwards?\n\nI want to avoid both downtime and paying for idle capacity all month.", "replies": [{"author": "Aisha Rahman", "date": "2026-12-13", "body": "Raise your resource limits the day before, enable full-page caching, and watch the graphs during the send. Scale back down once traffic settles — the cooperative only bills the higher tier while you use it."}, {"author": "Marcus Webb", "date": "2026-12-13", "body": "We did exactly this for a workshop signup and it held up fine. Test your checkout under load first; that is where spikes usually bite."}]}, {"slug": "dedicated-server-hardening-checklist", "category": "dedicated-hosting", "title": "Dedicated Server Hardening Checklist", "author": "Ken Watanabe", "date": "2026-12-13", "body": "I am setting up a dedicated server and want a hardening checklist members trust: SSH keys, firewall defaults, automatic security updates, and fail2ban.\n\nWhat would you add or remove?", "replies": [{"author": "Nora Fitzgerald", "date": "2026-12-13", "body": "Disable password SSH login entirely, keep an off-server backup, and turn on login alerts. Those three prevent most of the incidents I see in QA."}, {"author": "Sarah Lindqvist", "date": "2026-12-13", "body": "Add unattended security updates and a weekly restore test. A hardened server with untested backups is only half hardened."}]}, {"slug": "enterprise-backups-and-disaster-recovery-planning", "category": "enterprise-hosting", "title": "Enterprise Backups And Disaster Recovery Planning", "author": "Sarah Lindqvist", "date": "2026-12-12", "body": "For enterprise members: how are you structuring backups and disaster recovery — snapshot frequency, off-site copies, and restore-time targets?\n\nI am drafting our plan and want to compare notes before the board review.", "replies": [{"author": "Brian Modansky", "date": "2026-12-12", "body": "Nightly snapshots plus a weekly off-site copy is our baseline. The important part is a named owner and a tested restore, not the tool."}, {"author": "Tom Becker", "date": "2026-12-12", "body": "We set a four-hour restore target for critical sites and rehearse it quarterly. The rehearsal always finds something."}]}, {"slug": "monthly-member-meeting-agenda-and-questions", "category": "webhosting-coop-announcements", "title": "Monthly Member Meeting — Agenda And Questions", "author": "Emily Chen", "date": "2026-12-11", "body": "The next monthly member meeting agenda is posted in TownHall: uptime report, server balancing, and the green-energy petition. Add questions here if you cannot attend live.", "replies": [{"author": "Marcus Webb", "date": "2026-12-11", "body": "Can we add five minutes on workshop scheduling? Several members asked for a weekend session."}, {"author": "Nora Fitzgerald", "date": "2026-12-11", "body": "Please include the two-factor rollout dates. Members keep asking me in support chats."}]}, {"slug": "planned-maintenance-window-this-sunday", "category": "webhosting-coop-announcements", "title": "Planned Maintenance Window This Sunday", "author": "Sarah Lindqvist", "date": "2026-12-10", "body": "We will apply security updates to part of the server hall early Sunday. Sites stay online; a few control-panel actions may pause for minutes at a time.", "replies": [{"author": "John Smith", "date": "2026-12-10", "body": "Thanks for the notice. Will email keep flowing during the window?"}, {"author": "Sarah Lindqvist", "date": "2026-12-10", "body": "Yes — mail queues and delivers as normal. Only the panel may be briefly read-only."}]}, {"slug": "townhall-voting-is-live-for-all-members", "category": "webhosting-coop-announcements", "title": "TownHall Voting Is Live For All Members", "author": "Brian Modansky", "date": "2026-12-09", "body": "Every member can now submit petitions and vote in TownHall. This thread is the place to ask how voting, the one-hour change window, and approvals work.", "replies": [{"author": "Diego Alvarez", "date": "2026-12-09", "body": "The one-hour window to change my vote worked exactly as described."}, {"author": "Priya Nair", "date": "2026-12-09", "body": "Could we get a notification when a petition I voted on passes? That would close the loop nicely."}]}, {"slug": "new-support-hours-and-response-targets", "category": "webhosting-coop-announcements", "title": "New Support Hours And Response Targets", "author": "Diego Alvarez", "date": "2026-12-08", "body": "Support volunteers now cover longer hours, and we are publishing response-time targets so members know what to expect. Urgent outages always jump the queue.", "replies": [{"author": "Emily Chen", "date": "2026-12-08", "body": "Publishing the targets is very cooperative. Please report how we do against them each month."}, {"author": "Tom Becker", "date": "2026-12-08", "body": "Weekend coverage helped me last Saturday — resolved in under an hour."}]}, {"slug": "welcome-new-members-introduce-yourself", "category": "webhosting-coop-announcements", "title": "Welcome New Members — Introduce Yourself", "author": "Marcus Webb", "date": "2026-12-07", "body": "New to WebHosting.coop? Say hello, tell us what you are building, and ask anything. Long-time members: please make people feel at home.", "replies": [{"author": "John Smith", "date": "2026-12-07", "body": "Hello! I run a small-business site and joined for the transparent pricing."}, {"author": "Aisha Rahman", "date": "2026-12-07", "body": "Welcome, John. The workshops are a great first stop if you want to meet members."}]}, {"slug": "board-decisions-from-the-december-meeting", "category": "announcements-company-news", "title": "Board Decisions From The December Meeting", "author": "Emily Chen", "date": "2026-12-11", "body": "Budgets, the GPU upgrade, and publishing a monthly uptime report were approved. The workshops program is funded for another quarter and green energy returns next month with updated quotes.", "replies": [{"author": "Brian Modansky", "date": "2026-12-11", "body": "Minutes are published in TownHall for anyone who wants the full record."}, {"author": "Ken Watanabe", "date": "2026-12-11", "body": "Glad the GPU upgrade passed. Happy to share benchmark results when the nodes arrive."}]}, {"slug": "cooperative-membership-grew-again-this-quarter", "category": "announcements-company-news", "title": "Cooperative Membership Grew Again This Quarter", "author": "Brian Modansky", "date": "2026-12-10", "body": "Membership grew again this quarter, which spreads infrastructure costs across more owners and funds the reserve. Thank you to everyone who invited a fellow site owner.", "replies": [{"author": "Sarah Lindqvist", "date": "2026-12-10", "body": "Growth without losing the cooperative feel — the forums staying friendly helps."}, {"author": "Diego Alvarez", "date": "2026-12-10", "body": "Several migrations I helped with came from member referrals. Keep them coming."}]}, {"slug": "office-hours-with-the-board-december", "category": "announcements-company-news", "title": "Office Hours With The Board — December", "author": "Emily Chen", "date": "2026-12-09", "body": "Board members will hold open office hours this month. Bring questions about budgets, roadmap priorities, or anything else cooperative.", "replies": [{"author": "Nora Fitzgerald", "date": "2026-12-09", "body": "I will bring the security roadmap questions from the QA thread."}, {"author": "Marcus Webb", "date": "2026-12-09", "body": "Can office hours rotate times so other time zones can join?"}]}, {"slug": "our-uptime-report-is-now-public-every-month", "category": "announcements-company-news", "title": "Our Uptime Report Is Now Public Every Month", "author": "Sarah Lindqvist", "date": "2026-12-08", "body": "The monthly uptime report is now published for every member to read: availability, planned maintenance, and where we are still improving.", "replies": [{"author": "John Smith", "date": "2026-12-08", "body": "Seeing planned maintenance reported separately builds a lot of trust."}, {"author": "Priya Nair", "date": "2026-12-08", "body": "The per-hall breakdown is great. Could we get the raw numbers as a download?"}]}, {"slug": "holiday-support-schedule-and-emergency-cover", "category": "announcements-company-news", "title": "Holiday Support Schedule And Emergency Cover", "author": "Diego Alvarez", "date": "2026-12-07", "body": "Here is the holiday support schedule. Emergency cover for outages runs as usual; routine requests may take a little longer on the holidays themselves.", "replies": [{"author": "Emily Chen", "date": "2026-12-07", "body": "Thank you to the volunteers covering the holidays."}, {"author": "Tom Becker", "date": "2026-12-07", "body": "Emergency cover over the break is exactly why I moved my sites here."}]}, {"slug": "wordpress-updates-without-breaking-your-site", "category": "shared-web-hosting", "title": "WordPress Updates Without Breaking Your Site", "author": "Priya Nair", "date": "2026-12-12", "body": "Automatic updates are on, but a plugin update broke my layout last month. How do members test updates safely on shared hosting?", "replies": [{"author": "Diego Alvarez", "date": "2026-12-12", "body": "Use the staging copy: update there first, click through key pages, then apply to live. Nightly snapshots are your undo button."}, {"author": "Emily Chen", "date": "2026-12-12", "body": "I keep a short list of pages to check after every update — home, contact, and checkout if you have one."}]}, {"slug": "email-deliverability-spf-dkim-and-dmarc-basics", "category": "shared-web-hosting", "title": "Email Deliverability: SPF, DKIM And DMARC Basics", "author": "Nora Fitzgerald", "date": "2026-12-11", "body": "Member mail sometimes lands in spam. Let us collect the SPF, DKIM, and DMARC settings that fixed deliverability for your domain.", "replies": [{"author": "Sarah Lindqvist", "date": "2026-12-11", "body": "Enabling DKIM in the panel and waiting a day fixed most of ours. DMARC reports then showed a forgotten mailing service."}, {"author": "John Smith", "date": "2026-12-11", "body": "This thread should be pinned. It took me an afternoon to learn what is explained here in minutes."}]}, {"slug": "choosing-a-php-version-for-older-sites", "category": "shared-web-hosting", "title": "Choosing A PHP Version For Older Sites", "author": "Ken Watanabe", "date": "2026-12-10", "body": "My older site still runs an old PHP version. What is the safest path to a supported version on shared hosting without downtime?", "replies": [{"author": "Priya Nair", "date": "2026-12-10", "body": "Clone to staging, switch the PHP version there, and fix warnings before touching live. Most sites only need a plugin or two updated."}, {"author": "Aisha Rahman", "date": "2026-12-10", "body": "Check your error log after switching — deprecated function warnings tell you exactly what to fix."}]}, {"slug": "free-ssl-certificates-renewal-questions", "category": "shared-web-hosting", "title": "Free SSL Certificates — Renewal Questions", "author": "Tom Becker", "date": "2026-12-09", "body": "My free SSL certificate renews automatically, but I got a warning email anyway. Is that normal, and how do I confirm renewal worked?", "replies": [{"author": "Diego Alvarez", "date": "2026-12-09", "body": "The warning is sent before renewal as a safety net. Check the certificate dates in the panel; if the expiry moved forward, you are fine."}, {"author": "Emily Chen", "date": "2026-12-09", "body": "Same here last month — renewed two days after the warning with no action needed."}]}, {"slug": "backing-up-before-a-big-site-change", "category": "shared-web-hosting", "title": "Backing Up Before A Big Site Change", "author": "Sarah Lindqvist", "date": "2026-12-08", "body": "Before redesigning or migrating, what backup routine do members use on shared hosting so a bad change is easy to undo?", "replies": [{"author": "Marcus Webb", "date": "2026-12-08", "body": "Snapshot first, export the database separately, and note the date somewhere you will find it. Restores are fast when you know which snapshot you want."}, {"author": "John Smith", "date": "2026-12-08", "body": "Learned this the hard way. Now I snapshot before even small changes."}]}, {"slug": "load-balancing-for-a-busy-community-site", "category": "cloud-hosting", "title": "Load Balancing For A Busy Community Site", "author": "Aisha Rahman", "date": "2026-12-12", "body": "Our community site outgrew a single instance. How are members load balancing cloud hosting while keeping sessions and uploads consistent?", "replies": [{"author": "Priya Nair", "date": "2026-12-12", "body": "Shared storage for uploads and sticky sessions off — store sessions in the database or Redis so any instance can serve any visitor."}, {"author": "Ken Watanabe", "date": "2026-12-12", "body": "Health checks matter more than the balancer itself. Make sure a sick instance actually leaves rotation."}]}, {"slug": "staging-environments-that-match-production", "category": "cloud-hosting", "title": "Staging Environments That Match Production", "author": "Priya Nair", "date": "2026-12-11", "body": "How do you keep a cloud staging environment close enough to production that tests mean something, without paying for a full duplicate?", "replies": [{"author": "Sarah Lindqvist", "date": "2026-12-11", "body": "Same image and versions, smaller resources, and a nightly data refresh with personal data scrubbed."}, {"author": "Diego Alvarez", "date": "2026-12-11", "body": "Document the differences you accept. Surprises come from the differences nobody wrote down."}]}, {"slug": "monitoring-alerts-that-actually-help", "category": "cloud-hosting", "title": "Monitoring Alerts That Actually Help", "author": "Nora Fitzgerald", "date": "2026-12-10", "body": "Which cloud monitoring alerts do members keep, and which did you turn off because they only created noise?", "replies": [{"author": "Aisha Rahman", "date": "2026-12-10", "body": "Error rate and response time alerts page me; CPU graphs I just review weekly. Alert on symptoms, not causes."}, {"author": "Tom Becker", "date": "2026-12-10", "body": "A disk-space alert at 80 percent has saved me twice. Simple and early wins."}]}, {"slug": "database-scaling-when-to-split-reads-and-writes", "category": "cloud-hosting", "title": "Database Scaling: When To Split Reads And Writes", "author": "Ken Watanabe", "date": "2026-12-09", "body": "At what point did members split database reads from writes on cloud hosting, and what broke first when you did?", "replies": [{"author": "Priya Nair", "date": "2026-12-09", "body": "Read replicas helped our reports page most. Watch replication lag on anything that reads its own writes."}, {"author": "Sarah Lindqvist", "date": "2026-12-09", "body": "Cache before you split. Half our read load vanished with a proper object cache."}]}, {"slug": "cost-controls-for-growing-cloud-sites", "category": "cloud-hosting", "title": "Cost Controls For Growing Cloud Sites", "author": "Emily Chen", "date": "2026-12-08", "body": "Cloud flexibility is great until the bill surprises you. What cost controls and alerts do members set as sites grow?", "replies": [{"author": "Brian Modansky", "date": "2026-12-08", "body": "Set a monthly alert threshold and review the resource graphs at the member meeting. Transparency keeps surprises rare."}, {"author": "Marcus Webb", "date": "2026-12-08", "body": "Scaling down after events is the habit that saves the most. Automate the reminder."}]}, {"slug": "raid-choices-for-a-dedicated-server", "category": "dedicated-hosting", "title": "RAID Choices For A Dedicated Server", "author": "Tom Becker", "date": "2026-12-12", "body": "Choosing between RAID levels for a dedicated server that hosts several busy sites. What are members running and why?", "replies": [{"author": "Sarah Lindqvist", "date": "2026-12-12", "body": "Mirrored pairs for simplicity and fast rebuilds, plus off-server backups — RAID is availability, not backup."}, {"author": "Ken Watanabe", "date": "2026-12-12", "body": "Whatever you choose, monitor drive health. A silent failed disk turns RAID into a countdown."}]}, {"slug": "kernel-updates-with-minimal-downtime", "category": "dedicated-hosting", "title": "Kernel Updates With Minimal Downtime", "author": "Aisha Rahman", "date": "2026-12-11", "body": "How do dedicated-server members schedule kernel updates and reboots so clients barely notice?", "replies": [{"author": "Nora Fitzgerald", "date": "2026-12-11", "body": "Announce a window, snapshot first, reboot once for everything pending. Members forgive planned minutes; they remember surprises."}, {"author": "Diego Alvarez", "date": "2026-12-11", "body": "Keep the previous kernel bootable. Rolling back beats debugging at 3am."}]}, {"slug": "dedicated-server-monitoring-setup", "category": "dedicated-hosting", "title": "Dedicated Server Monitoring Setup", "author": "Sarah Lindqvist", "date": "2026-12-10", "body": "Share your dedicated-server monitoring: what you graph, what pages you, and what you review weekly.", "replies": [{"author": "Ken Watanabe", "date": "2026-12-10", "body": "Load, disk latency, and network errors on one dashboard. If I need three tools to see a problem, I will miss it."}, {"author": "John Smith", "date": "2026-12-10", "body": "As a newer member this is gold. Starting with uptime and disk alerts."}]}, {"slug": "migrating-from-shared-to-dedicated", "category": "dedicated-hosting", "title": "Migrating From Shared To Dedicated", "author": "Diego Alvarez", "date": "2026-12-09", "body": "A member site outgrew shared hosting. What does the move to a dedicated server look like, step by step, with minimal downtime?", "replies": [{"author": "Emily Chen", "date": "2026-12-09", "body": "We copied everything, tested on a temporary address, lowered DNS TTL a day ahead, and switched at a quiet hour. Visitors noticed nothing."}, {"author": "Priya Nair", "date": "2026-12-09", "body": "Keep the shared account for a week after switching. It is cheap insurance while DNS settles."}]}, {"slug": "firewall-rules-members-actually-use", "category": "dedicated-hosting", "title": "Firewall Rules Members Actually Use", "author": "Nora Fitzgerald", "date": "2026-12-08", "body": "Default-deny is the goal, but real servers need exceptions. Which firewall rules do dedicated members keep open, and how do you review them?", "replies": [{"author": "Aisha Rahman", "date": "2026-12-08", "body": "Only the ports with a named owner and a reason. Review quarterly; delete rules nobody can explain."}, {"author": "Tom Becker", "date": "2026-12-08", "body": "Rate-limiting SSH plus key-only login ended our brute-force noise completely."}]}, {"slug": "single-sign-on-for-enterprise-teams", "category": "enterprise-hosting", "title": "Single Sign-On For Enterprise Teams", "author": "Priya Nair", "date": "2026-12-11", "body": "Enterprise members: how are you handling single sign-on and team access so staff changes do not become security incidents?", "replies": [{"author": "Nora Fitzgerald", "date": "2026-12-11", "body": "Central identity, least-privilege roles, and immediate deprovisioning when someone leaves. Shared admin logins are the thing to eliminate first."}, {"author": "Brian Modansky", "date": "2026-12-11", "body": "This aligns with the two-factor rollout — enterprise accounts are first in line."}]}, {"slug": "audit-logs-and-compliance-reporting", "category": "enterprise-hosting", "title": "Audit Logs And Compliance Reporting", "author": "Sarah Lindqvist", "date": "2026-12-10", "body": "What audit logging do enterprise members keep, how long do you retain it, and who reviews it?", "replies": [{"author": "Emily Chen", "date": "2026-12-10", "body": "Admin actions and sign-ins, retained a year, reviewed monthly by someone other than the person who acted."}, {"author": "Ken Watanabe", "date": "2026-12-10", "body": "Ship logs off the server. Logs that live only on the box they describe are easy to lose."}]}, {"slug": "high-availability-across-two-locations", "category": "enterprise-hosting", "title": "High Availability Across Two Locations", "author": "Aisha Rahman", "date": "2026-12-09", "body": "Planning high availability across two locations for an enterprise site. What failed first in your tests — DNS, data, or people?", "replies": [{"author": "Tom Becker", "date": "2026-12-09", "body": "People, every time. The runbook nobody rehearsed is the outage. We drill failover quarterly now."}, {"author": "Sarah Lindqvist", "date": "2026-12-09", "body": "Data replication lag surprised us most. Measure it before you promise a recovery time."}]}, {"slug": "enterprise-support-escalation-paths", "category": "enterprise-hosting", "title": "Enterprise Support Escalation Paths", "author": "Diego Alvarez", "date": "2026-12-08", "body": "How should enterprise members escalate urgent issues so the right people are paged first time?", "replies": [{"author": "Brian Modansky", "date": "2026-12-08", "body": "Use the emergency channel for outages, include impact and start time, and one named contact on your side. That gets the fastest useful response."}, {"author": "John Smith", "date": "2026-12-08", "body": "Even as a small member, knowing the escalation path is reassuring."}]}, {"slug": "capacity-planning-for-seasonal-peaks", "category": "enterprise-hosting", "title": "Capacity Planning For Seasonal Peaks", "author": "Marcus Webb", "date": "2026-12-07", "body": "Enterprise sites with seasonal peaks: how far ahead do you plan capacity, and what signals tell you to scale?", "replies": [{"author": "Priya Nair", "date": "2026-12-07", "body": "We plan a quarter ahead from last year's graphs plus growth, then load-test the peak plus fifty percent."}, {"author": "Emily Chen", "date": "2026-12-07", "body": "Board reporting helps here — capacity requests with data get approved quickly."}]}]};
  var page = (window.location.pathname.split("/").pop() || "").toLowerCase();
  var isAdmin = /\/admin\//.test(window.location.pathname);
  var prefix = isAdmin ? "../" : "";

  function read() {
    try {
      var v = JSON.parse(window.localStorage.getItem(KEY) || "{}");
      return v && typeof v === "object" ? v : {};
    } catch (e) { return {}; }
  }
  function write(state) {
    try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  function update(mutator) { var s = read(); mutator(s); write(s); return s; }
  function esc(v) {
    return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function slugify(v) {
    return String(v || "").toLowerCase().replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "thread";
  }
  function avatarFor(name) {
    if (window.TownHallAdminLive && window.TownHallAdminLive.avatarFor) {
      var src = window.TownHallAdminLive.avatarFor(name);
      return isAdmin && src.indexOf("../") !== 0 ? "../" + src : src;
    }
    return prefix + "images/avatars/" + slugify(name) + ".svg";
  }
  function profileHref(name) {
    return prefix + "member-profile.html?member=" + encodeURIComponent(slugify(name));
  }
  function fmtDate(iso) {
    var p = String(iso || "").slice(0, 10).split("-");
    if (p.length !== 3) return String(iso || "");
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]))
      .toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  function categories() {
    var s = read();
    var overrides = s.categoryOverrides || {};
    return DATA.categories.concat(s.addedCategories || [])
      .map(function (c) {
        var o = overrides[c.slug] || {};
        return Object.assign({}, c, o, { slug: c.slug });
      })
      .filter(function (c) { return !c.deleted; });
  }
  function category(slug) {
    return categories().filter(function (c) { return c.slug === slug; })[0] || null;
  }
  function threads() {
    var s = read();
    var overrides = s.threadOverrides || {};
    var addedReplies = s.addedReplies || {};
    var hiddenReplies = s.hiddenReplies || {};
    return DATA.threads.concat(s.addedThreads || []).map(function (t) {
      var o = overrides[t.slug] || {};
      var replies = (t.replies || []).map(function (r, i) {
        return Object.assign({ id: t.slug + "#" + i }, r);
      }).concat(addedReplies[t.slug] || []);
      var hidden = hiddenReplies[t.slug] || [];
      return Object.assign({}, t, o, {
        slug: t.slug,
        status: o.status || "visible",
        pinned: !!o.pinned,
        replies: replies.filter(function (r) { return hidden.indexOf(r.id) === -1; }),
        allReplies: replies,
        hiddenReplyIds: hidden
      });
    }).filter(function (t) { return !t.deleted; })
      .sort(function (a, b) {
        return (b.pinned - a.pinned) ||
          String(b.date).localeCompare(String(a.date)) ||
          a.title.localeCompare(b.title);
      });
  }
  function visibleThreads(catSlug) {
    return threads().filter(function (t) {
      return t.status !== "hidden" && (!catSlug || t.category === catSlug);
    });
  }
  function thread(slug) {
    return threads().filter(function (t) { return t.slug === slug; })[0] || null;
  }
  function threadHref(t) { return prefix + "forum-thread.html?thread=" + encodeURIComponent(t.slug); }
  function categoryHref(c) { return prefix + "forum-category.html?category=" + encodeURIComponent(c.slug); }

  /* ---------- mutations (admin + public) ---------- */
  function uniqueSlug(base, taken) {
    var slug = base, n = 2;
    while (taken(slug)) { slug = base + "-" + n; n++; }
    return slug;
  }
  var api = {
    categories: categories, category: category, threads: threads,
    visibleThreads: visibleThreads, thread: thread,
    threadHref: threadHref, categoryHref: categoryHref, fmtDate: fmtDate,
    addCategory: function (name, description, section) {
      var slug = uniqueSlug(slugify(name), function (x) { return !!category(x); });
      update(function (s) {
        if (!Array.isArray(s.addedCategories)) s.addedCategories = [];
        s.addedCategories.push({ slug: slug, name: name, description: description || "",
          section: section || "announcements" });
      });
      return slug;
    },
    updateCategory: function (slug, patch) {
      update(function (s) {
        if (!s.categoryOverrides) s.categoryOverrides = {};
        s.categoryOverrides[slug] = Object.assign({}, s.categoryOverrides[slug], patch);
      });
    },
    addThread: function (title, catSlug, body, author) {
      var slug = uniqueSlug(slugify(title), function (x) { return !!thread(x); });
      update(function (s) {
        if (!Array.isArray(s.addedThreads)) s.addedThreads = [];
        s.addedThreads.push({ slug: slug, category: catSlug, title: title,
          author: author || "Brian Modansky",
          date: new Date().toISOString().slice(0, 10), body: body, replies: [] });
      });
      return slug;
    },
    updateThread: function (slug, patch) {
      update(function (s) {
        if (!s.threadOverrides) s.threadOverrides = {};
        s.threadOverrides[slug] = Object.assign({}, s.threadOverrides[slug], patch);
      });
    },
    addReply: function (slug, body, author) {
      var id = slug + "#u" + Date.now();
      update(function (s) {
        if (!s.addedReplies) s.addedReplies = {};
        if (!Array.isArray(s.addedReplies[slug])) s.addedReplies[slug] = [];
        s.addedReplies[slug].push({ id: id, author: author || "Brian Modansky",
          date: new Date().toISOString().slice(0, 10), body: body });
      });
      return id;
    },
    setReplyHidden: function (slug, replyId, hidden) {
      update(function (s) {
        if (!s.hiddenReplies) s.hiddenReplies = {};
        var list = s.hiddenReplies[slug] || [];
        list = list.filter(function (x) { return x !== replyId; });
        if (hidden) list.push(replyId);
        s.hiddenReplies[slug] = list;
      });
    }
  };
  window.TownHallForum = api;

  /* ---------- public rendering ---------- */
  function authorCell(name, dateIso) {
    return "<span class=\"font-semibold\">By</span> " +
      "<img src=\"" + esc(avatarFor(name)) + "\" alt=\"" + esc(name) + "\" style=\"width:28px;height:28px;border-radius:9999px;object-fit:cover;vertical-align:middle;margin-right:6px\">" +
      "<a href=\"" + esc(profileHref(name)) + "\" class=\"font-semibold text-[#35648c] hover:underline\">" + esc(name) + "</a><br />" +
      "<span>" + esc(fmtDate(dateIso)) + "</span>";
  }
  function threadRowHtml(t, showCategory) {
    var cat = category(t.category);
    return "<div class=\"min-w-0\">" +
      "<h4 class=\"text-xl font-normal md:text-2xl\"><a href=\"" + esc(threadHref(t)) + "\" class=\"text-[#35648c] hover:underline\">" +
      (t.pinned ? "Pinned: " : "") + esc(t.title) + "</a>" +
      (t.status === "locked" ? " <span class=\"text-base font-semibold text-gray-500\">(locked)</span>" : "") + "</h4>" +
      "<p class=\"mt-1 leading-relaxed\">" + esc(showCategory && cat ? cat.name : "Started by " + t.author) + "</p></div>" +
      "<p class=\"leading-relaxed\"><span class=\"font-semibold text-[#35648c]\">Replies:</span> " + t.replies.length +
      "<br /><span class=\"font-semibold text-[#35648c]\">Posts:</span> " + (t.replies.length + 1) + "</p>" +
      "<p class=\"leading-relaxed md:min-w-44\">" + authorCell(t.author, t.date) + "</p>";
  }
  var ROW_ICON = "<svg viewBox=\"0 0 64 48\" class=\"h-12 w-16 shrink-0 text-[#35648c]\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M4 4h40a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H22l-12 10v-10H4a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4Z\"/><rect x=\"10\" y=\"13\" width=\"28\" height=\"5\" rx=\"2.5\" fill=\"#e9f2f8\"/><rect x=\"10\" y=\"22\" width=\"18\" height=\"5\" rx=\"2.5\" fill=\"#e9f2f8\"/></svg>";

  function renderForumHome() {
    if (page !== "forum.html") return;
    var cats = categories();
    /* Category rows: real counts, last post, category page links;
       added categories get a cloned row in their section. */
    cats.forEach(function (cat) {
      var row = document.querySelector("[data-forum-category-row=\"" + cat.slug + "\"]");
      if (!row) {
        var body = document.querySelector("[data-forum-section=\"" + cat.section + "\"] [data-forum-section-body]") ||
          document.querySelector("[data-forum-section-body]");
        var template = document.querySelector("[data-forum-category-row]");
        if (!body || !template) return;
        row = template.cloneNode(true);
        row.setAttribute("data-forum-category-row", cat.slug);
        body.appendChild(row);
      }
      if (cat.hidden) { row.style.display = "none"; return; }
      row.style.display = "";
      var list = visibleThreads(cat.slug);
      var posts = list.reduce(function (n, t) { return n + 1 + t.replies.length; }, 0);
      var nameEl = row.querySelector("[data-forum-category-name]");
      if (nameEl) { nameEl.textContent = cat.name; nameEl.href = categoryHref(cat); }
      var descEl = row.querySelector("[data-forum-category-description]");
      if (descEl) descEl.textContent = cat.description || "";
      var tc = row.querySelector("[data-forum-thread-count]");
      if (tc) tc.textContent = String(list.length);
      var pc = row.querySelector("[data-forum-post-count]");
      if (pc) pc.textContent = String(posts);
      var last = list.slice().sort(function (a, b) {
        return String(b.date).localeCompare(String(a.date));
      })[0];
      var authorEl = row.querySelector("[data-forum-last-author]");
      if (authorEl && last) {
        authorEl.textContent = last.author;
        authorEl.href = profileHref(last.author);
        if (!row.querySelector("img[data-th-forum-avatar]")) {
          var img = document.createElement("img");
          img.setAttribute("data-th-forum-avatar", "1");
          img.style.cssText = "width:28px;height:28px;border-radius:9999px;object-fit:cover;vertical-align:middle;margin-right:6px";
          authorEl.parentNode.insertBefore(img, authorEl);
        }
        row.querySelector("img[data-th-forum-avatar]").src = avatarFor(last.author);
        row.querySelector("img[data-th-forum-avatar]").alt = last.author;
      }
      var dateEl = row.querySelector("[data-forum-last-date]");
      if (dateEl && last) dateEl.textContent = fmtDate(last.date);
      var timeEl = row.querySelector("[data-forum-last-time]");
      if (timeEl) timeEl.textContent = "";
    });
    /* Latest Threads: newest visible threads across categories. */
    var latestBody = document.getElementById("forum-latest-threads-body");
    if (latestBody) {
      var latest = visibleThreads().slice()
        .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)) || a.title.localeCompare(b.title); })
        .slice(0, 6);
      latestBody.innerHTML = latest.map(function (t, i) {
        return "<article class=\"grid gap-4 " + (i < latest.length - 1 ? "border-b border-gray-300 " : "") +
          "bg-[#e9f2f8] px-4 py-5 md:grid-cols-[auto_1fr_auto_auto] md:items-center md:gap-8 md:px-6\" data-latest-thread-row>" +
          ROW_ICON + threadRowHtml(t, true) + "</article>";
      }).join("");
    }
  }

  function renderCategoryPage() {
    if (page !== "forum-category.html") return;
    var slug = new URLSearchParams(window.location.search).get("category") || "";
    var cat = category(slug);
    var titleEl = document.getElementById("forum-category-title");
    var descEl = document.getElementById("forum-category-description");
    var listEl = document.getElementById("forum-category-threads");
    var crumbEl = document.getElementById("forum-category-crumb");
    if (!cat || cat.hidden) {
      if (titleEl) titleEl.textContent = "Category not found";
      if (descEl) descEl.textContent = "This forum category is not available. Browse all categories on the Forums page.";
      if (listEl) listEl.innerHTML = "";
      return;
    }
    document.title = cat.name + " | WebHosting.coop Forums";
    if (titleEl) titleEl.textContent = cat.name;
    if (descEl) descEl.textContent = cat.description || "";
    if (crumbEl) crumbEl.textContent = cat.name;
    var list = visibleThreads(cat.slug);
    if (listEl) {
      listEl.innerHTML = list.length ? list.map(function (t, i) {
        return "<article class=\"grid gap-4 " + (i < list.length - 1 ? "border-b border-gray-300 " : "") +
          "bg-[#e9f2f8] px-4 py-5 md:grid-cols-[auto_1fr_auto_auto] md:items-center md:gap-8 md:px-6\" data-forum-thread-row=\"" + esc(t.slug) + "\">" +
          ROW_ICON + threadRowHtml(t, false) + "</article>";
      }).join("") : "<p class=\"px-4 py-6 text-lg\">No threads yet in this category.</p>";
    }
  }

  function renderThreadPage() {
    if (page !== "forum-thread.html") return;
    var slug = new URLSearchParams(window.location.search).get("thread") ||
      "should-website-statistics-be-added-to-the-homepage";
    var t = thread(slug);
    var article = document.querySelector("main article[aria-label=\"Forum thread\"]");
    var commentsSection = document.getElementById("comments-section");
    if (!t || t.status === "hidden") {
      if (article) article.innerHTML = "<h2 class=\"text-2xl font-bold\">Thread not available</h2>" +
        "<p class=\"mt-3 text-lg\">This thread has been removed or is awaiting moderation. " +
        "<a class=\"dashed-link\" href=\"forum.html\">Browse the forums</a>.</p>";
      if (commentsSection) commentsSection.style.display = "none";
      var toggle = document.getElementById("comments-toggle");
      if (toggle) toggle.style.display = "none";
      return;
    }
    var cat = category(t.category);
    document.title = t.title + " | WebHosting.coop Forums";
    /* Breadcrumb: Home » Blog » Forums » Category */
    var crumbs = document.querySelectorAll("[data-breadcrumb] a");
    if (crumbs.length >= 4 && cat) {
      crumbs[2].textContent = "Forums"; crumbs[2].href = "forum.html";
      crumbs[3].textContent = cat.name; crumbs[3].href = categoryHref(cat);
    }
    if (article) {
      var nameEl = article.querySelector("p.text-xl");
      if (nameEl) {
        nameEl.innerHTML = esc(t.author) +
          " <a class=\"dashed-link\" style=\"margin-left:10px;font-size:16px\" href=\"" + esc(profileHref(t.author)) + "\">Profile</a>";
        var svg = article.querySelector("svg.h-14");
        if (svg) {
          var img = document.createElement("img");
          img.src = avatarFor(t.author); img.alt = t.author;
          img.className = "h-14 w-14 shrink-0 rounded-full object-cover";
          svg.replaceWith(img);
        }
      }
      var dateEl = article.querySelector("[data-thread-date]");
      if (dateEl) dateEl.textContent = fmtDate(t.date);
      var h2 = article.querySelector("h2");
      if (h2) h2.textContent = t.title;
      var bodyEl = article.querySelector("div.space-y-6");
      if (bodyEl) {
        bodyEl.innerHTML = String(t.body || "").split(/\n\s*\n/).filter(Boolean)
          .map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
      }
    }
    var label = document.getElementById("comments-count-label");
    if (label) label.textContent = t.replies.length + " comment" + (t.replies.length === 1 ? "" : "s");
    var showing = document.getElementById("showing-count");
    if (showing) showing.textContent = "Showing " + t.replies.length + " Comment" + (t.replies.length === 1 ? "" : "s");
    var list = document.getElementById("comments-list");
    if (list) {
      list.innerHTML = t.replies.map(function (r) {
        return "<article class=\"py-6\" data-comment data-reply-id=\"" + esc(r.id) + "\">" +
          "<div class=\"flex flex-wrap items-center gap-x-4 gap-y-2\">" +
          "<img src=\"" + esc(avatarFor(r.author)) + "\" alt=\"" + esc(r.author) + "\" class=\"h-14 w-14 shrink-0 rounded-full object-cover\">" +
          "<p class=\"text-xl font-bold text-[#35648c] md:text-2xl\">" + esc(r.author) +
          " <a class=\"dashed-link\" style=\"margin-left:10px;font-size:16px\" href=\"" + esc(profileHref(r.author)) + "\">Profile</a></p>" +
          "<p class=\"text-lg text-gray-600\">" + esc(fmtDate(r.date)) + "</p></div>" +
          "<div class=\"mt-4 space-y-6 text-lg leading-relaxed\"><p>" + esc(r.body) + "</p></div>" +
          (t.status === "locked" ? "" :
            "<p class=\"mt-3\"><a href=\"#\" data-reply-toggle=\"thread-reply-form\" aria-expanded=\"false\" aria-controls=\"thread-reply-form\" class=\"dashed-link font-bold\">Leave a Reply</a></p>") +
          "</article>";
      }).join("");
    }
    if (t.status === "locked") {
      var status = document.getElementById("thread-status");
      if (status) {
        status.textContent = "This thread is locked by a moderator. You can read it, but new replies are closed.";
        status.classList.remove("hidden");
      }
      document.querySelectorAll("[data-reply-toggle]").forEach(function (a) { a.style.display = "none"; });
      var form = document.getElementById("thread-reply-form");
      if (form) form.style.display = "none";
    }
    /* Persist replies posted through forum-thread.js. */
    document.addEventListener("click", function (e) {
      var submit = e.target.closest && e.target.closest("[data-reply-submit]");
      if (!submit || t.status === "locked") return;
      var form = submit.closest("[data-reply-form]");
      var ta = form && form.querySelector("textarea");
      var value = ta ? ta.value.trim() : "";
      if (value) api.addReply(t.slug, value, "Brian Modansky");
    }, true);
  }

  /* New-thread modal category options follow admin categories. */
  document.addEventListener("click", function (e) {
    var trigger = e.target.closest && e.target.closest("[data-modal-open=\"forum-new-thread\"]");
    if (!trigger) return;
    window.setTimeout(function () {
      var select = document.getElementById("forum-thread-category");
      if (!select) return;
      var current = select.value;
      select.innerHTML = categories().filter(function (c) { return !c.hidden; })
        .map(function (c) {
          return "<option value=\"" + esc(c.slug) + "\">" + esc(c.name) + "</option>";
        }).join("");
      if (current) select.value = current;
    }, 60);
  });

  api.renderForumHome = renderForumHome;
  if (!isAdmin) {
    renderForumHome();
    renderCategoryPage();
    renderThreadPage();
  }
})();
