TownHall - Sessioned (Logged-In) User HTML Files
==================================================

Contents
--------
31 sessioned-user pages (the logged-in member site), plus the css/, js/
and images/ folders they depend on, in the same folder structure as the
static TownHall site.

Pages included:
  about-us.html
  account-deactivation.html
  account-settings.html
  blog-post.html
  blog.html
  board-meetings-roberts-rules-ai-assistant.html
  board-meetings.html
  cookie-policy.html
  cooperative-webhosting.html
  forum-thread.html
  forum.html
  how-townhall-works.html
  index-linked.html
  index.html
  individual-petition-page.html
  inverted-project-management-system-backlogs.html
  inverted-project-management-system-releases.html
  inverted-project-management-system-reports.html
  inverted-project-management-system.html
  member-profile-experience.html
  member-profile-voting-history.html
  member-profile.html
  notifications.html
  privacy-settings.html
  privacy.html
  project-management-individual-page.html
  roadmap-and-priorities.html
  security.html
  terms-of-service.html
  townhall.html
  vote-history.html

Not included
------------
- admin/ (administration section - separate package)
- login.html, register.html, forgot-password.html (sign-in pages)
- privacy-public.html, terms-of-service-public.html,
  cookie-policy-public.html, what-is-townhall.html (non-sessioned
  public variants; the sessioned privacy/terms/cookie pages ARE included)

How to use
----------
Extract the zip keeping the folder structure, then open index.html in a
browser (or upload the contents to your web server). Log Out links point
to login.html, which is not in this package - add it from the full static
site if you need the sign-in page.

Note: this is the static front end. Member data/settings are stored in
the browser (localStorage); the database-backed version is the Next.js app.
