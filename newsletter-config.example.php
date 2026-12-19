<?php
declare(strict_types=1);
/*
 * TownHall promotional website — newsletter configuration example.
 *
 * On the server, copy this file to newsletter-config.php (same folder)
 * and fill in the values below. Never commit newsletter-config.php to
 * GitHub and never put a real token in this example file.
 *
 * admin_token_hash: SHA-256 hash of the token the administrative panel /
 * import tool sends to newsletter-admin.php. Generate a long random
 * token, keep the token itself somewhere safe, and store only its hash:
 *   php -r "echo hash('sha256', 'YOUR-LONG-RANDOM-TOKEN'), PHP_EOL;"
 * Leave empty to keep the admin export endpoint disabled.
 *
 * data_dir: where subscribers are stored. Best practice is a folder
 * OUTSIDE the public web root, writable by PHP. Leave empty to use the
 * bundled newsletter-data/ folder (web access denied by .htaccess and
 * the stored file itself is PHP-guarded).
 */
return [
    'admin_token_hash' => '',
    'data_dir' => '',
];
