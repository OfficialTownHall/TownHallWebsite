<?php
declare(strict_types=1);
/*
 * TownHall promotional website — administrative panel ticket export.
 *
 * Returns every support ticket created by the promotional website's
 * submit-a-ticket forms (ticket.html, support.html, contact.html, install.html) so the
 * TownHall administrative panel (Admin > SUPPORT > List Tickets) or any
 * import tool can consume them:
 *
 *   GET ticket-admin.php?format=json
 *   GET ticket-admin.php?format=csv
 *
 * Access requires the admin token configured on the server. Only the
 * token's SHA-256 hash is stored (ticket-config.php, copied from
 * ticket-config.example.php, or the TOWNHALL_TICKET_ADMIN_TOKEN_HASH
 * environment variable; the newsletter admin token hash is reused when
 * no ticket token is set, so one token protects both exports). Send the
 * token as "Authorization: Bearer <token>" or
 * "X-TownHall-Admin-Token: <token>". With no token configured this
 * endpoint is disabled (503) — ticket contents are never public.
 */
require __DIR__ . '/ticket-store.php';

header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');

function ticket_admin_fail(int $status, string $message): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=UTF-8');
    echo json_encode(['ok' => false, 'error' => $message]);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    ticket_admin_fail(405, 'Method not allowed.');
}

$config = ticket_config();
$expectedHash = strtolower(trim((string)($config['admin_token_hash'] ?? '')));
if ($expectedHash === '') {
    ticket_admin_fail(503, 'Ticket admin export is not configured on this server.');
}

$provided = '';
$auth = (string)($_SERVER['HTTP_AUTHORIZATION'] ?? '');
if (preg_match('/^Bearer\s+(.+)$/i', $auth, $m)) $provided = trim($m[1]);
if ($provided === '') $provided = trim((string)($_SERVER['HTTP_X_TOWNHALL_ADMIN_TOKEN'] ?? ''));
if ($provided === '' || !hash_equals($expectedHash, hash('sha256', $provided))) {
    ticket_admin_fail(401, 'Invalid admin token.');
}

try {
    $tickets = ticket_list();
} catch (Throwable $e) {
    ticket_admin_fail(500, 'Ticket storage is unavailable.');
}

$format = strtolower((string)($_GET['format'] ?? 'json'));
if ($format === 'csv') {
    header('Content-Type: text/csv; charset=UTF-8');
    header('Content-Disposition: attachment; filename="townhall-support-tickets.csv"');
    $out = fopen('php://output', 'w');
    // Formula-safe cells: a leading =, +, -, @ or tab/CR would be executed
    // as a spreadsheet formula, so prefix those values with a quote.
    $safe = static function ($value): string {
        $value = (string)($value ?? '');
        return preg_match('/^\s*[=+\-@\t\r|%]/', $value) ? "'" . $value : $value;
    };
    fputcsv($out, ['reference', 'subject', 'description', 'status', 'priority', 'department', 'category', 'source', 'source_page', 'requester_name', 'requester_email', 'created_at', 'updated_at']);
    foreach ($tickets as $t) {
        fputcsv($out, [
            $safe($t['reference'] ?? ''), $safe($t['subject'] ?? ''), $safe($t['description'] ?? ''),
            $safe($t['status'] ?? ''), $safe($t['priority'] ?? ''), $safe($t['department'] ?? ''),
            $safe($t['category'] ?? ''), $safe($t['source'] ?? ''), $safe($t['source_page'] ?? ''),
            $safe($t['requester_name'] ?? ''), $safe($t['requester_email'] ?? ''),
            $safe($t['created_at'] ?? ''), $safe($t['updated_at'] ?? ''),
        ]);
    }
    fclose($out);
    exit;
}

header('Content-Type: application/json; charset=UTF-8');
echo json_encode([
    'ok' => true,
    'count' => count($tickets),
    'tickets' => $tickets,
], JSON_UNESCAPED_SLASHES);
