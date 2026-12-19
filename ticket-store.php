<?php
declare(strict_types=1);
/*
 * TownHall promotional website — support ticket storage.
 *
 * Every submit-a-ticket form on the promotional website (ticket.html
 * "Submit Ticket", support.html support form, contact.html contact form,
 * install.html professional installation form)
 * submits to form-handler.php, which creates a ticket record here on the
 * server first, so the administrative panel can consume it (see
 * ticket-admin.php for the token-protected JSON/CSV export, and README.md
 * "Support tickets and the administrative panel" for setup/import
 * instructions). Only after the ticket is stored are the confirmation
 * email to the submitter and the admin notification sent, immediately.
 *
 * Records use the TownHall administrative panel's ticket shape
 * (reference, subject, description, status, priority, department,
 * category, source, requester name/email, form data, page URL) so they
 * import into Admin > SUPPORT > List Tickets without reshaping.
 *
 * Storage format: ticket-data/tickets.json.php
 * The first line is a PHP guard ("<?php exit; ?>") so that even if the
 * web server is misconfigured and serves the file directly, it executes
 * and exits instead of disclosing ticket contents. The rest of the file
 * is plain JSON. ticket-data/.htaccess also denies web access, and the
 * root .htaccess blocks the whole directory.
 *
 * Optional configuration: copy ticket-config.example.php to
 * ticket-config.php on the server (never commit the copy) to set a
 * custom data directory outside the web root and/or the admin export
 * token hash. Environment variables TOWNHALL_TICKET_DATA_DIR and
 * TOWNHALL_TICKET_ADMIN_TOKEN_HASH override the config file. When no
 * ticket token hash is configured, the newsletter admin token hash
 * (newsletter-config.php / TOWNHALL_NEWSLETTER_ADMIN_TOKEN_HASH) is
 * reused, so one admin token can protect both exports.
 */

if (realpath((string)($_SERVER['SCRIPT_FILENAME'] ?? '')) === __FILE__) {
    http_response_code(403);
    exit('Forbidden');
}

const TICKET_STORE_GUARD = "<?php exit; ?>\n";

function ticket_config(): array {
    static $config = null;
    if ($config !== null) return $config;
    $config = [];
    $file = __DIR__ . '/ticket-config.php';
    if (is_file($file)) {
        $loaded = include $file;
        if (is_array($loaded)) $config = $loaded;
    }
    $envDir = getenv('TOWNHALL_TICKET_DATA_DIR');
    if (is_string($envDir) && $envDir !== '') $config['data_dir'] = $envDir;
    $envHash = getenv('TOWNHALL_TICKET_ADMIN_TOKEN_HASH');
    if (is_string($envHash) && $envHash !== '') $config['admin_token_hash'] = $envHash;
    if (empty($config['admin_token_hash'])) {
        // Reuse the newsletter admin token so the administrative panel
        // needs only one token for both promotional-site exports.
        $envNewsletterHash = getenv('TOWNHALL_NEWSLETTER_ADMIN_TOKEN_HASH');
        if (is_string($envNewsletterHash) && $envNewsletterHash !== '') {
            $config['admin_token_hash'] = $envNewsletterHash;
        } else {
            $newsletterFile = __DIR__ . '/newsletter-config.php';
            if (is_file($newsletterFile)) {
                $newsletter = include $newsletterFile;
                if (is_array($newsletter) && !empty($newsletter['admin_token_hash'])) {
                    $config['admin_token_hash'] = (string)$newsletter['admin_token_hash'];
                }
            }
        }
    }
    return $config;
}

function ticket_data_dir(): string {
    $config = ticket_config();
    $dir = $config['data_dir'] ?? '';
    if (!is_string($dir) || $dir === '') $dir = __DIR__ . '/ticket-data';
    return rtrim($dir, '/\\');
}

function ticket_store_file(): string {
    return ticket_data_dir() . '/tickets.json.php';
}

/** Create the data directory (0700) with web-access guards. */
function ticket_ensure_data_dir(): bool {
    $dir = ticket_data_dir();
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

/** Read all ticket records. Caller must hold the store lock for writes. */
function ticket_read_tickets(): array {
    $file = ticket_store_file();
    if (!is_file($file)) return [];
    $raw = @file_get_contents($file);
    if ($raw === false || trim($raw) === '') return [];
    if (strpos($raw, TICKET_STORE_GUARD) === 0) {
        $raw = substr($raw, strlen(TICKET_STORE_GUARD));
    }
    $data = json_decode(trim($raw), true);
    if (!is_array($data)) return [];
    $records = $data['tickets'] ?? $data;
    return is_array($records) ? array_values(array_filter($records, 'is_array')) : [];
}

/** Atomically write all ticket records. Caller must hold the lock. */
function ticket_write_tickets(array $records): bool {
    $payload = TICKET_STORE_GUARD . json_encode(
        ['tickets' => array_values($records)],
        JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES
    ) . "\n";
    $file = ticket_store_file();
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
function ticket_with_lock(callable $fn) {
    if (!ticket_ensure_data_dir()) {
        throw new RuntimeException('Ticket storage directory is not writable.');
    }
    $lock = @fopen(ticket_data_dir() . '/.store.lock', 'c');
    if ($lock === false || !flock($lock, LOCK_EX)) {
        if (is_resource($lock)) fclose($lock);
        throw new RuntimeException('Ticket storage is unavailable.');
    }
    try {
        $records = ticket_read_tickets();
        [$updated, $result] = $fn($records);
        if ($updated !== null && !ticket_write_tickets($updated)) {
            throw new RuntimeException('Ticket could not be saved.');
        }
        return $result;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

/**
 * Create a support ticket record for the administrative panel.
 *
 * $input keys: name, email, subject, message, category, department,
 * priority, source (form type), source_page, form_data (label => value).
 * Returns the stored record, including its unique reference
 * (TH-WEB-XXXXXXXX, so it can never collide with an installed app's
 * own TH-#### references when imported).
 */
function ticket_create(array $input): array {
    $now = gmdate('Y-m-d\TH:i:s\Z');
    return ticket_with_lock(
        static function (array $records) use ($input, $now): array {
            $existing = [];
            foreach ($records as $record) {
                $existing[strtoupper((string)($record['reference'] ?? ''))] = true;
            }
            do {
                $reference = 'TH-WEB-' . strtoupper(bin2hex(random_bytes(4)));
            } while (isset($existing[$reference]));
            $record = [
                'id' => bin2hex(random_bytes(16)),
                'reference' => $reference,
                'subject' => (string)($input['subject'] ?? ''),
                'description' => (string)($input['message'] ?? ''),
                'status' => 'OPEN',
                'priority' => (string)($input['priority'] ?? 'NORMAL'),
                'department' => (string)($input['department'] ?? 'General Support'),
                'category' => (string)($input['category'] ?? 'General Question'),
                'source' => (string)($input['source'] ?? 'promotional-website'),
                'source_page' => (string)($input['source_page'] ?? ''),
                'requester_name' => (string)($input['name'] ?? ''),
                'requester_email' => strtolower(trim((string)($input['email'] ?? ''))),
                'form_data' => is_array($input['form_data'] ?? null) ? $input['form_data'] : [],
                'confirmation_sent_at' => null,
                'confirmation_failed_at' => null,
                'admin_notified_at' => null,
                'admin_notification_failed_at' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ];
            $records[] = $record;
            return [$records, $record];
        }
    );
}

/** Record whether the immediate confirmation/admin emails were accepted. */
function ticket_mark_emails(string $reference, bool $confirmed, bool $adminNotified): void {
    try {
        ticket_with_lock(static function (array $records) use ($reference, $confirmed, $adminNotified): array {
            foreach ($records as $i => $record) {
                if (strtoupper((string)($record['reference'] ?? '')) !== strtoupper($reference)) continue;
                $now = gmdate('Y-m-d\TH:i:s\Z');
                $record['confirmation_sent_at'] = $confirmed ? $now : null;
                $record['confirmation_failed_at'] = $confirmed ? null : $now;
                $record['admin_notified_at'] = $adminNotified ? $now : null;
                $record['admin_notification_failed_at'] = $adminNotified ? null : $now;
                $record['updated_at'] = $now;
                $records[$i] = $record;
                break;
            }
            return [$records, null];
        });
    } catch (Throwable $e) {
        // The ticket itself is already stored; a bookkeeping failure here
        // must not turn a created ticket into an error for the visitor.
    }
}

/** All tickets, newest first (admin export). */
function ticket_list(): array {
    $records = ticket_with_lock(
        static fn(array $records): array => [null, $records]
    );
    usort($records, static fn(array $a, array $b): int =>
        strcmp((string)($b['created_at'] ?? ''), (string)($a['created_at'] ?? '')));
    return $records;
}
