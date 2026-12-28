<?php
declare(strict_types=1);
/*
 * TownHall promotional website — administrative panel newsletter export.
 *
 * Returns every newsletter subscriber stored by the promotional website
 * footer form so the TownHall administrative panel (Admin > NEWSLETTER >
 * View Email List) or any import tool can consume the list:
 *
 *   GET newsletter-admin.php?format=json
 *   GET newsletter-admin.php?format=csv
 *
 * Access requires the admin token configured on the server. Only the
 * token's SHA-256 hash is stored (newsletter-config.php, copied from
 * newsletter-config.example.php, or the
 * TOWNHALL_NEWSLETTER_ADMIN_TOKEN_HASH environment variable). Send the
 * token as "Authorization: Bearer <token>" or
 * "X-TownHall-Admin-Token: <token>". With no token configured this
 * endpoint is disabled (503) — subscriber emails are never public.
 */
require __DIR__ . '/newsletter-store.php';

header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');

function newsletter_admin_fail(int $status, string $message): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=UTF-8');
    echo json_encode(['ok' => false, 'error' => $message]);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    newsletter_admin_fail(405, 'Method not allowed.');
}

$config = newsletter_config();
$expectedHash = strtolower(trim((string)($config['admin_token_hash'] ?? '')));
if ($expectedHash === '') {
    newsletter_admin_fail(503, 'Newsletter admin export is not configured on this server.');
}

$provided = '';
$auth = (string)($_SERVER['HTTP_AUTHORIZATION'] ?? '');
if (preg_match('/^Bearer\s+(.+)$/i', $auth, $m)) $provided = trim($m[1]);
if ($provided === '') $provided = trim((string)($_SERVER['HTTP_X_TOWNHALL_ADMIN_TOKEN'] ?? ''));
if ($provided === '' || !hash_equals($expectedHash, hash('sha256', $provided))) {
    newsletter_admin_fail(401, 'Invalid admin token.');
}

try {
    $subscribers = newsletter_list_subscribers();
} catch (Throwable $e) {
    newsletter_admin_fail(500, 'Newsletter storage is unavailable.');
}

$format = strtolower((string)($_GET['format'] ?? 'json'));
if ($format === 'csv') {
    header('Content-Type: text/csv; charset=UTF-8');
    header('Content-Disposition: attachment; filename="townhall-newsletter-subscribers.csv"');
    $out = fopen('php://output', 'w');
    // Formula-safe cells: a leading =, +, -, @ or tab/CR would be executed
    // as a spreadsheet formula, so prefix those values with a quote.
    $safe = static function ($value): string {
        $value = (string)($value ?? '');
        return preg_match('/^\s*[=+\-@\t\r|%]/', $value) ? "'" . $value : $value;
    };
    fputcsv($out, ['email', 'name', 'status', 'source', 'source_page', 'subscribed_at', 'updated_at', 'unsubscribed_at']);
    foreach ($subscribers as $s) {
        fputcsv($out, [
            $safe($s['email'] ?? ''), $safe($s['name'] ?? ''), $safe($s['status'] ?? ''),
            $safe($s['source'] ?? ''), $safe($s['source_page'] ?? ''),
            $safe($s['subscribed_at'] ?? ''), $safe($s['updated_at'] ?? ''),
            $safe($s['unsubscribed_at'] ?? ''),
        ]);
    }
    fclose($out);
    exit;
}

header('Content-Type: application/json; charset=UTF-8');
echo json_encode([
    'ok' => true,
    'count' => count($subscribers),
    'subscribers' => $subscribers,
], JSON_UNESCAPED_SLASHES);
