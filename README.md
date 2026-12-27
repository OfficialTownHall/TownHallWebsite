# TownHall Marketing Website

Static marketing site promoting the TownHall member-governance software,
built with Tailwind CSS v4 (compiled to `assets/site.css`, works offline)
in the TownHall app palette (navy `#0d1b2e`, blue `#2e7cc0`/`#155282`,
amber `#f59e0b`, Poppins with system fallbacks). The site shares the
TownHall app's header and footer: image top bar (utility links left,
GitHub/Support/Docs right), white main header with Brian's uploaded TownHall logo
(`assets/app-logo.svg`, from `logo3.svg`;
light variant `assets/app-logo-footer.svg` in the footer, icon crop
`assets/logo.svg` as favicon and hero-card mark),
`#80b0dc` borders and blue Download button, and the app footer
(footer logo in the first column, link columns, newsletter, copyright row;
no primary-nav row, and no gap above the footer)
over the app's footer background image. Page heroes use the app's
hex hero background.

All content images (`assets/gen-*.jpg`, including the explainer-video
poster) are newly generated for this site — none are pulled from the
TownHall app/website. Only the uploaded logo, favicon/hero mark and the
header/footer/hero background images are retained from the app.

## Pages
- `index.html` — hero with Download CTA and the finished explainer video above the fold,
  organization-type icon cards, and a rotating logo marquee under the hero
- `features.html` — all TownHall functionality
- `how-it-works.html` (large explainer video player), `about.html`,
  `docs.html` (redirect stub to `support.html#full-user-guide`; the Full User Guide lives in Support + `docs/USER-GUIDE.html`)
- `support.html` (full user guide + video tutorials), `knowledgebase.html`,
  `partners.html`, `demo.html`, `ticket.html` (support-ticket page; the form
  is front-end only and prepares a pre-filled email), `contact.html`
  (Contact Us page linked from every footer; phone/email/support-ticket
  cards plus a front-end-only message form that prepares a pre-filled email),
  `install.html` ($99 professional installation service page linked from
  every footer; the request form is front-end only, prepares a pre-filled
  email, and never sends or stores the secured username/password fields;
  includes opt-in for a 30-minute post-install video conference on the
  basics, included in the $99)

Primary navigation: Home, Features, How It Works, Support, About, plus a
Download button (blue underline on the active/hovered link). The top bar
shows (561) 538-2403 and GitHub. The footer adds Support, Knowledgebase,
GitHub (https://github.com/OfficialTownHall/TownHall), placeholder
social links (Facebook, Instagram, X, LinkedIn, Reddit — `#`, no handles
invented) and a front-end-only newsletter form (opens a pre-filled signup email to brian@townhall.software).

## Downloads
Download buttons open a modal with two options: download
`townhall-nextjs.zip` (Next.js + MySQL database; the app zip is included
in this promotional website folder beside these pages, and the download
links throughout the site point to it) or visit the GitHub repository
(https://github.com/OfficialTownHall/TownHall).
The bundled app in the website ZIP/deploy packages is the Dec 27, 2026
build (208,548,489 bytes, MD5 `d6466ba3e35c7c19ffc9a8066e7bd679`).
Because it exceeds GitHub's 100 MB per-file limit, the copy in the
TownHallWebsite repository is stored with Git LFS — clone with Git LFS
installed (or run `git lfs pull`) to get the actual ZIP instead of a
pointer file. Note the repository LFS copy is still the older Dec 25,
2026 build (171,794,729 bytes); it is kept so the Download modal works
from a clone, and `.gitignore` lists `townhall-nextjs.zip` so a fresh
local copy is not re-added by accident. Refreshing the LFS copy is a
deliberate step, not part of a text snapshot push.

Support also offers the free starter template:
`assets/downloads/townhall-starter-template.zip` (13 files, about
8 KB, in the deploy packages so the live download works). The ZIP is
not in the repository — the push connector is text-only and this repo
has no binary decode workflow — so its exact contents are committed
as text in `assets/downloads/townhall-starter-template/`; see
`assets/downloads/README.md` for the one-command rebuild from a clone.

## Assets
- `assets/app-logo.svg` — uploaded TownHall logo `logo3.svg` (header,
  as uploaded); `assets/app-logo-footer.svg` — light
  recolor of the same artwork for the dark footer;
  `assets/logo.svg` — icon crop of the same artwork (favicon + hero card)
- `assets/top-bar-large.png`, `assets/footer-large.png`,
  `assets/hero-background-large.png`,
  `assets/subpage-header-background-large.png` — copied from the
  TownHall app's uploaded header/footer assets
- Content images (`assets/gen-*.jpg`: audience meeting, ballot box,
  voting globe, meetings/features laptops, analytics, server hall,
  security laptop, roadmap, template devices, developer workspace,
  community/democratic/cooperation/education illustrations and the
  explainer-video poster) — newly generated for this site, resized to
  1280px wide; none pulled from the TownHall app/website
- `assets/what-is-townhall.mp4` — finished explainer video (also on the
  app member-login page; YouTube upload pending the channel daily limit)
- `assets/videos/` — 10 tutorial videos with posters, captions and transcripts

## Rebuild CSS
Tailwind v4: `tailwindcss -i css-input.css -o assets/site.css --minify`
(run from this folder so `@source` picks up the pages).

## Serve
Any static host, e.g. `python3 -m http.server` in this folder.

## 2026-12-16 promo round 2
Stats strip replaced with Propose/Discuss/Vote/Build journey; faded photo backgrounds behind hero and primary navigation; Features redesigned as sticky-index alternating editorial rows; illustrated images replaced with photos; footer newsletter signup and social icons; Demo text link in primary navigation to `demo.html`; Support/Docs pages embed the full user guide with video tutorials under the promo header/footer. Newsletter/social links are front-end placeholders except YouTube/GitHub.

## 2026-12-16 evening redesign
Modern photo-led redesign in the TownHall app palette: explainer above the
fold, journey section, faded hero background, soft-hue primary navigation
with blue active/hover underline, redesigned Features and footer
(Explore / Get Help / Get Started / Stay Connected), organization-type icon
cards, rotating logo marquee (CNET, CNN, Microsoft, Reddit, WIRED — from
the app logo rotator) under the hero, support ticket page, and the full
user guide with tutorials in Support. GitHub links point to
OfficialTownHall/TownHall. Newsletter and most social icons are placeholders; the
(561) 538-2403 phone number, YouTube and GitHub are real.

## Social sharing & SEO metadata (2026-12-16)
Every page has a unique SEO title and meta description, keywords, canonical,
Open Graph and Twitter Card tags, and JSON-LD WebPage data. Each page has its
own new 1200×630 featured share image in `assets/og/`
(featured-index, featured-features, featured-how-it-works, featured-install,
featured-demo, featured-docs, featured-support, featured-tutorials,
featured-about, featured-partners, featured-knowledgebase, featured-contact,
featured-ticket; 2026-12-18), composed from page-relevant photos with
real Poppins type in the TownHall navy/blue/amber palette.
`og:title`/`og:description` and `twitter:title`/`twitter:description` copy
each page's `<title>` and meta description exactly (2026-12-18). Canonical,
`og:url`, `og:image`/`og:image:secure_url`, `twitter:image` and the
JSON-LD `url`/`image` use absolute URLs on the primary domain
(https://townhall.software) so social scrapers resolve the share images.
Open Graph is declared on every page (`prefix="og: https://ogp.me/ns#"`
on `<html>`, with `og:type`/`site_name`/`locale`/`title`/`description`/
`url`/`image` + `og:image:url`/`secure_url`/`type`/`width`/`height`/`alt`),
and nothing blocks sharing: no `robots.txt`, no CSP/X-Frame-Options/
hotlink/referrer restriction on pages or images, robots meta is
`index,follow,max-image-preview:large`, and `.htaccess` serves
`/assets/og/*` directly (no redirect/rewrite) with public cache,
`Access-Control-Allow-Origin: *`, `Cross-Origin-Resource-Policy:
cross-origin` and `X-Robots-Tag: all` headers for social crawlers
(2026-12-18). `.htaccess` flags the social sharing crawlers — Facebook
(`facebookexternalhit`/`Facebot`), X (`Twitterbot`), LinkedIn
(`LinkedInBot`), Pinterest, Slack, Discord, Telegram, WhatsApp,
Skype, Reddit, Embedly, VK and Apple — with `SetEnvIf` and explicitly
grants them (and everyone else) via `Require env SOCIAL_CRAWLER` /
`Require all granted`, so nothing in `.htaccess` blocks a link-preview
fetch. An earlier ModSecurity rule bypass was removed
(2026-12-18) because the host forbids ModSecurity rules in `.htaccess` and the
live site returned 500. No `.htaccess` code can bypass ModSecurity or
a WAF in front of Apache: if a crawler still gets 403, the hosting
provider must whitelist the crawler user-agents for the domain (on a
reseller WHM account, a host support request).
`sitemap.xml` (2026-12-17) lists
all 13 promo pages on https://townhall.software with lastmod, changefreq
and priority; the embedded demo packages are not listed. There is no
`robots.txt` (removed 2026-12-18), so crawlers are not restricted by
one and the sitemap is at https://townhall.software/sitemap.xml.
`.htaccess` sends
`X-Robots-Tag: noindex, nofollow` for `^/demo/` (Apache mod_headers),
keeping the embedded demo packages out of search results while the
`/demo` page itself stays indexable.
URLs are extensionless (2026-12-17): `.htaccess` (Apache mod_rewrite)
serves `/features` from `features.html` and 301-redirects direct
`.html` requests to the extensionless URL; all internal links,
canonical/`og:url`/JSON-LD URLs and the sitemap use the extensionless
form (home is `/`). The embedded demo packages keep their own internal
`.html` links, which the same rules redirect/serve under Apache.
Extensionless links need the site served over HTTP(S) by Apache —
opening the files directly from disk (`file://`) will not resolve them.

## Features FAQ accordion (2026-12-16)
The Features page ends with an accordion FAQ (8 questions, jQuery slide
transitions, one open at a time, FAQPage JSON-LD). No FAQ section exists in
the TownHall app itself, so the questions and answers are drawn from the
app's features and support documentation.

## Demo navigation (2026-12-16)
The primary navigation **Demo** link opens a chooser modal:
- **Front End Demo** → `demo/frontend/index.html` (extracted from Brian's
  `townhallapp_0_9dci.zip`, 289 files)
- **Administrative Control Panel** → `demo/admin-panel/admin/index.html`
  (extracted from Brian's `townhalladmin.zip`, 130 files; the zip's
  `townhalladmin/` wrapper folder was removed so its `admin/`, `css/`,
  `js/` and `images/` folders sit directly under `demo/admin-panel/`)

Both demos are static front-end packages; data/settings are browser-local.
The demo identities (`member@townhall.local`, `admin@townhall.local`)
ship with **no preset password**: any non-empty password is accepted
for them (unless a browser-local reset override was set for the demo
member), because there is no server account to protect. Never deploy
the demo bundle as a real site. `demo/frontend/` includes
`login.html`, `register.html` and `forgot-password.html` wired to the
existing demo account scripts, so the front-end pages' auth links
resolve in this layout; admin pages still link `../*.html` front-end
pages, which resolve only when the bundle is flattened (the static
app layout), so those links are left as they are here. The bundled
demo predates the Dec 27 app round (template information
architecture, session header, TownHall News, User Brian dropdown);
refreshing it is a separate round.

## 2026-12-17 hero buttons / image performance / download modal
Index hero buttons (Download, View Demo) are smaller
(14px, 10px/16px padding; 13px at 901–1100px) and stay on one line on
desktop, wrapping sensibly on phones. Key above-fold images are preloaded
with fetchpriority=high on all 10 pages (header logo everywhere; hero
background + explainer poster on index; first content image on
about/partners/demo/how-it-works/features/ticket); all other promo images
use loading=lazy + decoding=async. Raster images were compressed further:
JPEG quality 82 progressive with width capped at 1600px, PNG width capped at
1920px (login hero 1600px) with 256-color quantization only at PSNR >= 34dB
and exact alpha preservation; only smaller files were kept. Raster total
11,677,983 -> 9,761,489 bytes (-16.4%, 149 files changed, 39 resized; OG
share images remain 1200x630). Download modal restyled modern on all 10
pages: photo/gradient header with description, feature checklist, ZIP and
GitHub option cards, Node/MySQL requirements note.

## 2026-12-17 forms email + captcha
Every form on the site (footer newsletter on all 13 pages, contact,
$99 installation request, partner, support ticket, and ticket forms)
now prepares a pre-filled email to **brian@townhall.software** with a
relevant subject and the form's contents in the body, opened in the
visitor's email app (front-end only; nothing is sent or stored by the
website, and the installation form's secured username/password are
never included). Each form has an accessible math security check
(captcha) that must be answered correctly before the email is prepared.

## 2026-12-17 automatic PHP form email
All 18 forms (footer newsletter on all 13 pages, contact, $99
installation request, partner, support ticket, and ticket) now submit
to `form-handler.php`, which automatically emails the submission to
**brian@townhall.software** using PHP `mail()` with a relevant subject
and the form contents, then emails the submitter a confirmation saying
the request was received and TownHall will get back within 24-48 hours.
On success the page shows: "Thank you for submitting your request.
Please allow 24-48 hours to receive contact back". The math captcha is
issued by `form-captcha.php` and validated server-side (one-time,
expiring session token; honeypot, same-origin check, rate limit, and
header-injection protection in the handler). The installation form's
secured username/password fields have no `name` attributes and are
never submitted, emailed, or stored. **Requires a PHP host with a
working mail server/sendmail for townhall.software** (SPF/DKIM/DMARC
recommended so mail is not flagged as spam); on a static-only host the
forms cannot send.

## 2026-12-19 newsletter signups stored for the administrative panel
The footer newsletter form on all 13 pages now works as a real signup:
submitting a valid email (math captcha + honeypot still required) stores
the subscriber server-side for the administrative panel, immediately
sends a confirmation email to the address entered (with a personal
unsubscribe link, `newsletter-unsubscribe.php`), and emails an admin
notification to **brian@townhall.software**. Duplicate signups are
stored once and the confirmation is resent. The page shows a
newsletter-specific success message naming the address.

Storage: `newsletter-store.php` keeps subscribers in
`newsletter-data/subscribers.json.php` (created on first signup;
PHP-guarded first line, `.htaccess` denies web access, root `.htaccess`
blocks the folder). **The `newsletter-data/` folder must be writable by
PHP on the host**, and `subscribers.json.php` must not be deleted or
overwritten when redeploying (it is not in the zip). For stronger
isolation, point `data_dir` at a folder outside the public web root.

Administrative panel access: `newsletter-admin.php` returns the stored
list as JSON or CSV for Admin > NEWSLETTER > View Email List / import
tools, but only with the admin token configured on the server:

1. Copy `newsletter-config.example.php` to `newsletter-config.php` on
   the server (never commit the copy).
2. Generate a long random token, store only its SHA-256 hash as
   `admin_token_hash` in that file (or set the
   `TOWNHALL_NEWSLETTER_ADMIN_TOKEN_HASH` environment variable).
3. Fetch the list with the token:
   `curl -H "Authorization: Bearer YOUR-TOKEN" "https://townhall.software/newsletter-admin.php?format=csv"`
   (`format=json` also works). With no token configured the endpoint
   returns 503 and subscriber emails stay private.

Note: the promotional website and an installed TownHall app are
separate deployments with no shared database, so promo signups are
stored on the promotional host and reach the app's View Email List
through this protected export/import — they do not appear inside a
separately installed app automatically. Confirmation/admin email still
requires the host's PHP `mail()`/sendmail to work for
townhall.software (SPF/DKIM/DMARC recommended); if mail fails the
signup is still stored and the visitor is told the confirmation could
not be sent.

## 2026-12-19 support tickets created for the administrative panel
Every submit-a-ticket form on the promotional website — `ticket.html`
(Submit Ticket), `support.html` (support form), `contact.html`
(Contact Us), and `install.html` (Professional Installation — $99) —
now creates a ticket for the administrative panel: submitting a valid
form (math captcha + honeypot still required) stores the ticket
server-side first with a unique `TH-WEB-XXXXXXXX` reference, then
immediately sends a confirmation email with that reference to the
submitter and an admin notification to **brian@townhall.software**.
The success message on the page includes the ticket reference. The
installation form's secured hosting username/password fields have no
`name` attributes, are cleared by the page script before submit, and
are never read, stored, or emailed; the ticket records only name,
email, phone, website, control panel, demo-data and video-conference
choices, with a note that secured access is arranged after contact.

Storage: `ticket-store.php` keeps tickets in
`ticket-data/tickets.json.php` (created on first submission;
PHP-guarded first line, `.htaccess` denies web access, root
`.htaccess` blocks the folder) in the administrative panel's ticket
shape (reference, subject, description, status OPEN, priority,
department, category, source, requester name/email, form data, source
page) for Admin > SUPPORT > List Tickets. **The `ticket-data/`
folder must be writable by PHP on the host**, and `tickets.json.php`
must not be deleted or overwritten when redeploying (it is not in
the zip). For stronger isolation, point `data_dir` at a folder
outside the public web root.

Administrative panel access: `ticket-admin.php` returns the stored
tickets as JSON or CSV for Admin > SUPPORT > List Tickets / import
tools, but only with the admin token configured on the server:

1. Copy `ticket-config.example.php` to `ticket-config.php` on the
   server (never commit the copy) and store only the token's SHA-256
   hash as `admin_token_hash` (or set the
   `TOWNHALL_TICKET_ADMIN_TOKEN_HASH` environment variable). When no
   ticket token is set, the newsletter admin token hash is reused, so
   one token can protect both exports.
2. Fetch the tickets with the token:
   `curl -H "Authorization: Bearer <redacted>" "https://townhall.software/ticket-admin.php?format=json"`
   (`format=csv` also works). With no token configured the endpoint
   returns 503 and ticket contents stay private.

Note: the promotional website and an installed TownHall app are
separate deployments with no shared database, so promo tickets are
stored on the promotional host and reach the app's List Tickets
through this protected export/import — they do not appear inside a
separately installed app automatically. Confirmation/admin email
still requires the host's PHP `mail()`/sendmail to work for
townhall.software (SPF/DKIM/DMARC recommended); if mail fails the
ticket is still stored and the visitor is told the confirmation
could not be sent.

## 2026-12-21 every form: ticket number + confirmation email
Every form on the promotional website — footer newsletter (all 13
pages), partner, ticket, support, contact, and $99 professional
installation — now creates a ticket record server-side
(`ticket-store.php`, unique `TH-WEB-XXXXXXXX` ticket number) and
immediately emails the person who filled out the form a confirmation
that their ticket has been put in, with the ticket number in the
subject and body and a request to quote it in any reply so the
correspondence can be tracked. Every confirmation email — including
the newsletter signup confirmation — also says: "We will get back in
touch with you within 24-48 hours." The on-page success message also shows
the ticket number. Partner submissions are stored as Partnership
tickets (organization + partnership type kept in form data); newsletter
signups are stored as Newsletter tickets in addition to the subscriber
record (duplicate signups get a fresh ticket number with the resent
confirmation). Admin notifications to **brian@townhall.software**
include the same ticket number. Requires PHP `mail()`/sendmail and a
PHP-writable `ticket-data/` folder on the host, as above.

The thank-you after a successful submission is shown in a centered
modal dialog (not under the form) with the ticket number in its own
highlighted block; it closes with the Close button, the Escape key, or
clicking outside it. Form errors still appear under the form.

Confirmation-email deliverability (2026-12-21b fix): admin mail to
brian@townhall.software is local delivery and arrives even when outbound
mail is broken, so "admin got it, submitter didn't" points at outbound
sender checks. The confirmation now sends From the real, existing
brian@townhall.software mailbox (From header and envelope sender the
same) instead of no-reply@townhall.software, which may not exist as a
mailbox — cPanel/Exim sender-verify and receiving servers reject or
spam-filter external mail from a non-existent local sender. `sendMail()`
retries once without `-f` if the host refuses it and logs failures.
Most reliable option: copy `form-mail-config.example.php` to
`form-mail-config.php` ON THE SERVER with the brian@ mailbox password —
the handler then sends through authenticated SMTP (signed/queued like
webmail) and falls back to `mail()` if SMTP fails. The real config is
never in the zip, so redeploys cannot overwrite it. Also confirm
cPanel > Email Deliverability shows valid SPF/DKIM/DMARC. The admin
notification now includes "Confirmation email: sent immediately/FAILED"
and "Form handler version: 2026-12-21b" — if the admin email lacks the
version line, the live server is still running an older handler and
the new zip has not been deployed.
The thank-you modal only says a confirmation email was sent when the
server reports `confirmation_sent` true.
