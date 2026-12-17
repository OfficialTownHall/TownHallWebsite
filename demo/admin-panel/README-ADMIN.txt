TownHall Admin Panel - HTML Files
==================================
Packaged 2026-12-16 from the current TownHall static default project.

CONTENTS
- admin/            All 24 admin panel HTML pages (incl. login.html,
                    documentation.html and forums.html), admin/css/admin.css,
                    admin/js/admin.js and admin/js/admin-login.js
- css/tailwind.css  Shared Tailwind stylesheet
- js/               Shared helpers the admin pages load (admin-live-store,
                    theme/layout/nav/blog/forum/meeting/petition/release/
                    background stores, member-accounts, rich-text, site,
                    tinymce-blog-editor)
- js/vendor/        Chart.js and the self-hosted TinyMCE editor
- images/           Logos, favicon, login hero, header/footer/hero
                    backgrounds, avatars and content images the admin
                    pages and admin-live-store reference

HOW TO USE
Extract into the root of the TownHall static site (so admin/ sits beside
css/, js/ and images/), then open admin/login.html. It can also be
extracted on its own and opened from admin/login.html; the admin pages
and their CSS/JS/images work standalone.

NOT INCLUDED
- Public/member pages: links from the admin panel to pages such as
  ../index.html, ../login.html, ../blog-post.html and ../notifications.html
  point outside this admin-only package and need the full static site.
- Tutorial videos: admin/documentation.html links to ../videos/*.mp4
  (and .txt transcripts), which are not in this package.
- The Next.js/MySQL app, database, installer and promotional website.
- admin/css/admin-input.css (Tailwind source; compiled admin.css included).

NOTE
This is the static front end: admin data/settings persist in the
browser (localStorage) only. The Next.js app is the shared,
database-backed version.
