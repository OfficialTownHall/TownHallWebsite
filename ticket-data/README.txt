Support ticket storage for the TownHall promotional website.

form-handler.php creates a ticket here (tickets.json.php, created on
first submission) for every submit-a-ticket form (ticket.html,
support.html, contact.html, install.html) so the administrative panel can consume
them via ticket-admin.php. This folder must be writable by PHP on the
host and must never be publicly readable: .htaccess denies web access
and the stored file is PHP-guarded. Do not delete tickets.json.php
when redeploying.
