Newsletter subscriber storage for the TownHall promotional website.

form-handler.php stores footer newsletter signups here (subscribers.json.php,
created on first signup) so the administrative panel can consume them via
newsletter-admin.php. This folder must be writable by PHP on the host and
must never be publicly readable: .htaccess denies web access and the stored
file is PHP-guarded. Do not delete subscribers.json.php when redeploying.
