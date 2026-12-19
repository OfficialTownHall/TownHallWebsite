<?php
declare(strict_types=1);
/*
 * TownHall promotional website — newsletter unsubscribe.
 * Linked from every newsletter confirmation email; also accepts the
 * RFC 8058 one-click POST (List-Unsubscribe-Post) mail clients send.
 */
require __DIR__ . '/newsletter-store.php';

header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');

$email = $_REQUEST['email'] ?? '';
$token = $_REQUEST['token'] ?? '';
$email = is_string($email) ? trim($email) : '';
$token = is_string($token) ? trim($token) : '';

$done = newsletter_unsubscribe($email, $token);
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    // One-click unsubscribe from a mail client: plain acknowledgement.
    http_response_code($done ? 200 : 400);
    header('Content-Type: text/plain; charset=UTF-8');
    echo $done ? 'Unsubscribed.' : 'Invalid unsubscribe link.';
    exit;
}

header('Content-Type: text/html; charset=UTF-8');
$safeEmail = htmlspecialchars($email, ENT_QUOTES, 'UTF-8');
$title = $done ? 'You have been unsubscribed' : 'Unsubscribe link not valid';
$message = $done
    ? 'The email address <strong>' . $safeEmail . '</strong> has been removed from the TownHall newsletter list. You will not receive further newsletter email at this address.'
    : 'This unsubscribe link is not valid or has already been used. If you still receive TownHall newsletter email, please contact brian@townhall.software and we will remove you.';
echo '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">'
    . '<meta name="viewport" content="width=device-width, initial-scale=1">'
    . '<meta name="robots" content="noindex, nofollow">'
    . '<title>' . $title . ' — TownHall</title></head>'
    . '<body style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;margin:0;background:#f2f6fb;color:#16324f">'
    . '<main style="max-width:560px;margin:12vh auto;background:#fff;border-radius:16px;padding:36px 32px;box-shadow:0 18px 50px rgba(13,27,46,.15)">'
    . '<h1 style="font-size:26px;margin:0 0 14px">' . $title . '</h1>'
    . '<p style="line-height:1.6;margin:0 0 20px">' . $message . '</p>'
    . '<p style="margin:0"><a href="https://townhall.software" style="color:#1d6fb8">Return to townhall.software</a></p>'
    . '</main></body></html>';
