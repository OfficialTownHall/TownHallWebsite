<?php
declare(strict_types=1);
/*
 * TownHall promotional website — newsletter subscriber storage.
 *
 * The footer newsletter form on every promotional page submits to
 * form-handler.php, which stores the subscriber here on the server so the
 * administrative panel can consume the list (see newsletter-admin.php for
 * the token-protected JSON/CSV export, and README.md "Newsletter signups
 * and the administrative panel" for setup/import instructions).
 *
 * Storage format: newsletter-data/subscribers.json.php
 * The first line is a PHP guard ("<?php exit; ?>") so that even if the
 * web server is misconfigured and serves the file directly, it executes
 * and exits instead of disclosing email addresses. The rest of the file
 * is plain JSON. newsletter-data/.htaccess also denies web access, and
 * the root .htaccess blocks the whole directory.
 *
 * Optional configuration: copy newsletter-config.example.php to
 * newsletter-config.php on the server (never commit the copy) to set a
 * custom data directory outside the web root and/or the admin export
 * token hash. Environment variables TOWNHALL_NEWSLETTER_DATA_DIR and
 * TOWNHALL_NEWSLETTER_ADMIN_TOKEN_HASH override the config file.
 */

if (realpath((string)($_SERVER['SCRIPT_FILENAME'] ?? '')) === __FILE__) {
    http_response_code(403);
    exit('Forbidden');
}

const NEWSLETTER_STORE_GUARD = "<?php exit; ?>\n";

function newsletter_config(): array {
    static $config = null;
    if ($config !== null) return $config;
    $config = [];
    $file = __DIR__ . '/newsletter-config.php';
    if (is_file($file)) {
        $loaded = include $file;
        if (is_array($loaded)) $config = $loaded;
    }
    $envDir = getenv('TOWNHALL_NEWSLETTER_DATA_DIR');
    if (is_string($envDir) && $envDir !== '') $config['data_dir'] = $envDir;
    $envHash = getenv('TOWNHALL_NEWSLETTER_ADMIN_TOKEN_HASH');
    if (is_string($envHash) && $envHash !== '') $config['admin_token_hash'] = $envHash;
    return $config;
}

function newsletter_data_dir(): string {
    $config = newsletter_config();
    $dir = $config['data_dir'] ?? '';
    if (!is_string($dir) || $dir === '') $dir = __DIR__ . '/newsletter-data';
    return rtrim($dir, '/\\');
}

function newsletter_store_file(): string {
    return newsletter_data_dir() . '/subscribers.json.php';
}

/** Create the data directory (0700) with web-access guards. */
function newsletter_ensure_data_dir(): bool {
    $dir = newsletter_data_dir();
    if (!is_dir($dir)) {
        if (!@mkdir($dir, 0700, true) && !is_dir($dir)) return false;
        @chmod($dir, 0700);
    }
    $htaccess = $dir . '/.htaccess';
    if (!is_file($htaccess)) {
        @file_put_contents($htaccess, "Require all denied\n<IfModule mod_access_compat.c>\nOrder Allow,Deny\nDeny from all\n</IfModule>\n");
    }
    $index = $dir . '/index.html';
    if (!is_file($index)) @file_put_contents($index, '');
    return is_writable($dir);
}

/** Read all subscriber records. Caller must hold the store lock for writes. */
function newsletter_read_subscribers(): array {
    $file = newsletter_store_file();
    if (!is_file($file)) return [];
    $raw = @file_get_contents($file);
    if ($raw === false || trim($raw) === '') return [];
    if (strpos($raw, NEWSLETTER_STORE_GUARD) === 0) {
        $raw = substr($raw, strlen(NEWSLETTER_STORE_GUARD));
    }
    $data = json_decode(trim($raw), true);
    if (!is_array($data)) return [];
    $records = $data['subscribers'] ?? $data;
    return is_array($records) ? array_values(array_filter($records, 'is_array')) : [];
}

/** Atomically write all subscriber records. Caller must hold the lock. */
function newsletter_write_subscribers(array $records): bool {
    $payload = NEWSLETTER_STORE_GUARD . json_encode(
        ['subscribers' => array_values($records)],
        JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES
    ) . "\n";
    $file = newsletter_store_file();
    $tmp = $file . '.tmp-' . bin2hex(random_bytes(6));
    if (@file_put_contents($tmp, $payload, LOCK_EX) === false) return false;
    @chmod($tmp, 0600);
    if (!@rename($tmp, $file)) {
        @unlink($tmp);
        return false;
    }
    return true;
}

/**
 * Run $fn(records) under an exclusive file lock.
 * $fn returns [recordsToWrite|null, result]; null records = no write.
 */
function newsletter_with_lock(callable $fn) {
    if (!newsletter_ensure_data_dir()) {
        throw new RuntimeException('Newsletter storage directory is not writable.');
    }
    $lock = @fopen(newsletter_data_dir() . '/.store.lock', 'c');
    if ($lock === false || !flock($lock, LOCK_EX)) {
        if (is_resource($lock)) fclose($lock);
        throw new RuntimeException('Newsletter storage is unavailable.');
    }
    try {
        $records = newsletter_read_subscribers();
        [$updated, $result] = $fn($records);
        if ($updated !== null && !newsletter_write_subscribers($updated)) {
            throw new RuntimeException('Newsletter signup could not be saved.');
        }
        return $result;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

/**
 * Store (or refresh) a newsletter signup for the administrative panel.
 * Returns ['record'=>..., 'already_subscribed'=>bool, 'resubscribed'=>bool,
 *          'unsubscribe_token'=>plaintext token for the confirmation email].
 * The token is rotated on every signup and only its SHA-256 hash is stored.
 */
function newsletter_store_subscriber(string $email, string $name, string $sourcePage): array {
    $email = strtolower(trim($email));
    $now = gmdate('Y-m-d\TH:i:s\Z');
    $token = bin2hex(random_bytes(32));
    return newsletter_with_lock(
        static function (array $records) use ($email, $name, $sourcePage, $now, $token): array {
            $already = false;
            $resubscribed = false;
            $found = null;
            foreach ($records as $i => $record) {
                if (strtolower((string)($record['email'] ?? '')) !== $email) continue;
                $already = (($record['status'] ?? 'subscribed') === 'subscribed');
                $resubscribed = !$already;
                $record['status'] = 'subscribed';
                if ($name !== '') $record['name'] = $name;
                $record['source'] = 'promotional-website';
                $record['source_page'] = $sourcePage;
                $record['updated_at'] = $now;
                if ($resubscribed) $record['subscribed_at'] = $now;
                $record['unsubscribed_at'] = null;
                $record['unsubscribe_token_hash'] = hash('sha256', $token);
                $records[$i] = $record;
                $found = $record;
                break;
            }
            if ($found === null) {
                $found = [
                    'id' => bin2hex(random_bytes(16)),
                    'email' => $email,
                    'name' => $name,
                    'status' => 'subscribed',
                    'source' => 'promotional-website',
                    'source_page' => $sourcePage,
                    'subscribed_at' => $now,
                    'updated_at' => $now,
                    'unsubscribed_at' => null,
                    'confirmation_sent_at' => null,
                    'unsubscribe_token_hash' => hash('sha256', $token),
                ];
                $records[] = $found;
            }
            return [$records, [
                'record' => $found,
                'already_subscribed' => $already,
                'resubscribed' => $resubscribed,
                'unsubscribe_token' => $token,
            ]];
        }
    );
}

/** Record whether the immediate confirmation email was accepted by mail(). */
function newsletter_mark_confirmation(string $email, bool $sent): void {
    try {
        newsletter_with_lock(static function (array $records) use ($email, $sent): array {
            foreach ($records as $i => $record) {
                if (strtolower((string)($record['email'] ?? '')) !== strtolower($email)) continue;
                $record['confirmation_sent_at'] = $sent ? gmdate('Y-m-d\TH:i:s\Z') : null;
                $record['confirmation_failed_at'] = $sent ? null : gmdate('Y-m-d\TH:i:s\Z');
                $records[$i] = $record;
                break;
            }
            return [$records, null];
        });
    } catch (Throwable $e) {
        // The signup itself is already stored; a bookkeeping failure here
        // must not turn a successful signup into an error for the visitor.
    }
}

/** Unsubscribe by email + plaintext token. Returns true when applied. */
function newsletter_unsubscribe(string $email, string $token): bool {
    $email = strtolower(trim($email));
    if ($email === '' || $token === '') return false;
    try {
        return (bool)newsletter_with_lock(
            static function (array $records) use ($email, $token): array {
                foreach ($records as $i => $record) {
                    if (strtolower((string)($record['email'] ?? '')) !== $email) continue;
                    $hash = (string)($record['unsubscribe_token_hash'] ?? '');
                    if ($hash === '' || !hash_equals($hash, hash('sha256', $token))) {
                        return [null, false];
                    }
                    $record['status'] = 'unsubscribed';
                    $record['unsubscribed_at'] = gmdate('Y-m-d\TH:i:s\Z');
                    $record['updated_at'] = $record['unsubscribed_at'];
                    $records[$i] = $record;
                    return [$records, true];
                }
                return [null, false];
            }
        );
    } catch (Throwable $e) {
        return false;
    }
}

/** All subscribers, newest first, without token hashes (admin export). */
function newsletter_list_subscribers(): array {
    $records = newsletter_with_lock(
        static fn(array $records): array => [null, $records]
    );
    $clean = [];
    foreach ($records as $record) {
        unset($record['unsubscribe_token_hash']);
        $clean[] = $record;
    }
    usort($clean, static fn(array $a, array $b): int =>
        strcmp((string)($b['subscribed_at'] ?? ''), (string)($a['subscribed_at'] ?? '')));
    return $clean;
}
