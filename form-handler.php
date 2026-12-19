<?php
declare(strict_types=1);
/*
 * TownHall promotional website form handler.
 * Sends form submissions automatically to brian@townhall.software using PHP mail(),
 * then sends the submitter a confirmation email. Newsletter signups are first
 * stored on the server for the administrative panel (newsletter-store.php;
 * token-protected export in newsletter-admin.php), then the confirmation email
 * is sent immediately to the address entered and an admin notification goes to
 * brian@townhall.software. Every submit-a-ticket form (ticket.html,
 * support.html, contact.html, install.html) first creates a ticket record on the server
 * for the administrative panel (ticket-store.php; token-protected export in
 * ticket-admin.php), then immediately emails the submitter a confirmation
 * with the ticket reference and notifies brian@townhall.software. Requires
 * a PHP host whose mail server / sendmail is configured for
 * townhall.software (SPF/DKIM recommended) and PHP-writable newsletter-data/
 * and ticket-data/ folders (or configured data_dir) for storage.
 * Secured hosting username/password fields are deliberately never read here and
 * have no name attributes in the HTML, so browsers do not submit them.
 */
const OWNER_EMAIL = 'brian@townhall.software';
const FROM_EMAIL = 'no-reply@townhall.software';
const THANK_YOU = 'Thank you for submitting your request. Please allow 24-48 hours to receive contact back';

$secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
session_set_cookie_params(['lifetime'=>0,'path'=>'/','secure'=>$secure,'httponly'=>true,'samesite'=>'Lax']);
session_start();
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');

function respond(int $status, array $data): void {
    http_response_code($status);
    echo json_encode($data);
    exit;
}
function clean(string $value, int $max): string {
    $value = trim(str_replace("\0", '', $value));
    if (function_exists('mb_substr')) $value = mb_substr($value, 0, $max, 'UTF-8');
    else $value = substr($value, 0, $max);
    return $value;
}
function headerSafe(string $value): string {
    return trim(preg_replace('/[\r\n]+/', ' ', $value) ?? '');
}
function field(string $name, int $max = 500): string {
    $v = $_POST[$name] ?? '';
    return is_string($v) ? clean($v, $max) : '';
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') respond(405, ['ok'=>false,'error'=>'Method not allowed.']);
// Same-origin guard when the browser supplies Origin/Referer.
$host = $_SERVER['HTTP_HOST'] ?? '';
foreach (['HTTP_ORIGIN','HTTP_REFERER'] as $key) {
    if (!empty($_SERVER[$key])) {
        $h = parse_url((string)$_SERVER[$key], PHP_URL_HOST);
        $p = parse_url((string)$_SERVER[$key], PHP_URL_PORT);
        $expected = $host;
        if ($h && $p) $h .= ':' . $p;
        if ($h && strcasecmp($h, $expected) !== 0) respond(403, ['ok'=>false,'error'=>'Invalid request origin.']);
        break;
    }
}
if (field('website_url_hp', 100) !== '') respond(400, ['ok'=>false,'error'=>'Submission rejected.']); // honeypot

// Server-side captcha: one-time token issued by form-captcha.php.
$token = field('captcha_token', 100);
$answer = field('captcha_answer', 20);
$captchas = $_SESSION['captchas'] ?? [];
if (!is_array($captchas) || !isset($captchas[$token])) {
    respond(422, ['ok'=>false,'error'=>'Security check expired. Please answer the new question.','refresh_captcha'=>true]);
}
$record = $captchas[$token];
if (($record['expires'] ?? 0) < time() || ($record['attempts'] ?? 0) >= 5) {
    unset($_SESSION['captchas'][$token]);
    respond(422, ['ok'=>false,'error'=>'Security check expired. Please answer the new question.','refresh_captcha'=>true]);
}
if (!hash_equals((string)$record['answer_hash'], hash('sha256', trim($answer)))) {
    $_SESSION['captchas'][$token]['attempts'] = ($record['attempts'] ?? 0) + 1;
    respond(422, ['ok'=>false,'error'=>'Incorrect security check answer. Please try again.']);
}
unset($_SESSION['captchas'][$token]); // one-time use

// Light rate limit per session.
$now = time();
$_SESSION['form_submissions'] = array_values(array_filter(
    is_array($_SESSION['form_submissions'] ?? null) ? $_SESSION['form_submissions'] : [],
    static fn($t) => is_int($t) && $t > $now - 600
));
if (count($_SESSION['form_submissions']) >= 5) respond(429, ['ok'=>false,'error'=>'Too many submissions. Please wait a few minutes and try again.']);

$type = field('form_type', 40);
$allowed = ['newsletter','contact','install','partner','support','ticket'];
if (!in_array($type, $allowed, true)) respond(422, ['ok'=>false,'error'=>'Unknown form.']);

$email = field('email', 254);
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) respond(422, ['ok'=>false,'error'=>'Please enter a valid email address.']);
$name = field('name', 120);
$subjectInput = field('subject', 160);
if ($subjectInput === '') $subjectInput = field('partnerSubject', 160);
if ($subjectInput === '') $subjectInput = field('supportSubject', 160);
$message = field('message', 5000);
if ($message === '') $message = field('partnerMessage', 5000);
if ($message === '') $message = field('supportMessage', 5000);

if ($type === 'newsletter') {
    // 1) Store the subscriber server-side for the administrative panel.
    require __DIR__ . '/newsletter-store.php';
    $sourcePage = field('source_page', 300);
    if ($sourcePage === '' && !empty($_SERVER['HTTP_REFERER'])) {
        $sourcePage = (string)(parse_url((string)$_SERVER['HTTP_REFERER'], PHP_URL_PATH) ?? '');
    }
    if ($sourcePage === '' || $sourcePage[0] !== '/' || strpos($sourcePage, '..') !== false) {
        $sourcePage = '/';
    }
    try {
        $signup = newsletter_store_subscriber($email, $name, clean($sourcePage, 300));
    } catch (Throwable $e) {
        respond(502, ['ok'=>false,'error'=>'Your signup could not be saved right now. Please try again later or call (561) 538-2403.']);
    }
    $_SESSION['form_submissions'][] = $now;

    // Unsubscribe link points back at this deployment (validated host only).
    $hostHeader = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
    if (!preg_match('/^[a-z0-9.-]+(:[0-9]{1,5})?$/', $hostHeader)) $hostHeader = 'townhall.software';
    $baseUrl = ($secure ? 'https://' : 'http://') . $hostHeader;
    $unsubscribeUrl = $baseUrl . '/newsletter-unsubscribe.php?email=' . rawurlencode(strtolower($email))
        . '&token=' . rawurlencode((string)$signup['unsubscribe_token']);

    // 2) Confirmation email to the address entered — sent immediately,
    //    never queued.
    $confirmSubject = $signup['already_subscribed']
        ? 'You are already subscribed to the TownHall newsletter'
        : 'You are subscribed to the TownHall newsletter';
    $confirmBody = "Hello" . ($name !== '' ? ' ' . $name : '') . ",\n\n"
        . ($signup['already_subscribed']
            ? "This email address is already subscribed to the TownHall newsletter, so there is nothing more you need to do.\n"
            : "Thank you for signing up for the TownHall newsletter. This email confirms that "
              . strtolower($email) . " has been added to the TownHall newsletter list.\n")
        . "\nYou will receive TownHall news, product updates, and governance resources at this address.\n"
        . "\nTo unsubscribe at any time, use this link:\n" . $unsubscribeUrl . "\n"
        . "\nTownHall\nhttps://townhall.software\n";
    $confirmHeaders = [
        'From: TownHall <' . OWNER_EMAIL . '>',
        'Reply-To: ' . OWNER_EMAIL,
        'Content-Type: text/plain; charset=UTF-8',
        'X-Mailer: TownHall Website Forms',
        'List-Unsubscribe: <' . $unsubscribeUrl . '>',
        'List-Unsubscribe-Post: List-Unsubscribe=One-Click',
    ];
    $confirmed = mail($email, headerSafe($confirmSubject), $confirmBody, implode("\r\n", $confirmHeaders), '-f' . FROM_EMAIL);
    newsletter_mark_confirmation($email, $confirmed);

    // 3) Admin notification to brian@townhall.software.
    $adminSubject = $signup['already_subscribed']
        ? 'TownHall Newsletter Signup (already subscribed)'
        : ($signup['resubscribed'] ? 'TownHall Newsletter Resubscribe' : 'TownHall Newsletter Signup');
    $adminBody = "A visitor signed up for the TownHall newsletter on the promotional website.\n\n"
        . 'Email address: ' . strtolower($email) . "\n"
        . ($name !== '' ? 'Name: ' . $name . "\n" : '')
        . 'Status: ' . ($signup['already_subscribed'] ? 'already subscribed' : ($signup['resubscribed'] ? 'resubscribed' : 'new subscriber')) . "\n"
        . 'Source page: ' . $sourcePage . "\n"
        . 'Confirmation email: ' . ($confirmed ? 'sent immediately' : 'FAILED to send — check the host mail server') . "\n\n"
        . "The subscriber has been stored on the server for the administrative panel\n"
        . "(Admin > NEWSLETTER > View Email List export: newsletter-admin.php, token required).\n";
    $adminHeaders = [
        'From: TownHall Website <' . FROM_EMAIL . '>',
        'Reply-To: ' . ($name !== '' ? headerSafe($name) . ' <' . $email . '>' : $email),
        'Content-Type: text/plain; charset=UTF-8',
        'X-Mailer: TownHall Website Forms',
    ];
    $adminSent = mail(OWNER_EMAIL, headerSafe($adminSubject), $adminBody, implode("\r\n", $adminHeaders), '-f' . FROM_EMAIL);

    $successMessage = $signup['already_subscribed']
        ? 'You are already subscribed to the TownHall newsletter. A confirmation email has been sent to ' . strtolower($email) . '.'
        : 'Thank you for signing up for the TownHall newsletter. A confirmation email has been sent to ' . strtolower($email) . '.';
    if (!$confirmed) {
        $successMessage = 'Thank you for signing up for the TownHall newsletter. Your signup has been saved, but the confirmation email could not be sent right now.';
    }
    respond(200, [
        'ok' => true,
        'message' => $successMessage,
        'subscribed' => true,
        'already_subscribed' => (bool)$signup['already_subscribed'],
        'confirmation_sent' => $confirmed,
        'admin_notified' => $adminSent,
    ]);
}

if (in_array($type, ['ticket', 'support', 'contact', 'install'], true)) {
    // Every submit-a-ticket form creates a ticket in the administrative
    // panel: the record is stored on the server first, then the
    // confirmation email to the submitter and the admin notification
    // are sent immediately — never queued. The installation form's
    // secured hosting username/password fields have no name attributes,
    // are cleared by the page script, and are never read, stored, or
    // emailed here.
    $department = 'General Support';
    $formData = ['Form' => [
        'ticket' => 'Submit a Ticket', 'support' => 'Support',
        'contact' => 'Contact Us', 'install' => 'Professional Installation ($99)',
    ][$type]];
    if ($type === 'install') {
        $phone = field('phone', 60); $website = field('website', 300); $panel = field('panel', 80);
        if ($name === '' || $phone === '' || $website === '' || $panel === '') {
            respond(422, ['ok'=>false,'error'=>'Please complete all required fields.']);
        }
        if (!preg_match('#^https?://#i', $website)) $website = 'https://' . $website;
        if (!filter_var($website, FILTER_VALIDATE_URL)) respond(422, ['ok'=>false,'error'=>'Please enter a valid website URL.']);
        $category = 'Installation';
        $department = 'Professional Installation';
        $subjectInput = 'Professional Installation Request ($99) - ' . $website;
        $formData['Phone Number'] = $phone;
        $formData['Website URL'] = $website;
        $formData['Control Panel'] = $panel;
        $formData['Load Demo Data'] = field('demo', 120);
        $formData['30-Minute Video Conference'] = field('videoconf', 160);
        $message = "TownHall Professional Installation Request (\$99)\n\n"
            . 'Phone Number: ' . $phone . "\n"
            . 'Website URL: ' . $website . "\n"
            . 'Control Panel: ' . $panel . "\n"
            . 'Load Demo Data: ' . $formData['Load Demo Data'] . "\n"
            . '30-Minute Video Conference: ' . $formData['30-Minute Video Conference'] . "\n\n"
            . 'Secured hosting access: to be arranged securely after contact. '
            . '(Username and password intentionally not collected, stored, or emailed by this form.)';
    } else {
        if ($name === '' || $subjectInput === '' || $message === '') {
            respond(422, ['ok'=>false,'error'=>'Please complete all required fields.']);
        }
        $category = field('category', 120);
        $topic = field('topic', 120);
        if ($category === '') $category = $topic;
        if ($category === '') $category = 'General Question';
        if ($topic !== '') $formData['Topic'] = $topic;
        if (field('category', 120) !== '') $formData['Category'] = field('category', 120);
    }
    $sourcePage = field('source_page', 300);
    if ($sourcePage === '' && !empty($_SERVER['HTTP_REFERER'])) {
        $sourcePage = (string)(parse_url((string)$_SERVER['HTTP_REFERER'], PHP_URL_PATH) ?? '');
    }
    if ($sourcePage === '' || $sourcePage[0] !== '/' || strpos($sourcePage, '..') !== false) {
        $sourcePage = ['ticket' => '/ticket', 'support' => '/support', 'contact' => '/contact', 'install' => '/install'][$type];
    }

    require __DIR__ . '/ticket-store.php';
    try {
        $ticket = ticket_create([
            'name' => $name,
            'email' => $email,
            'subject' => $subjectInput,
            'message' => $message,
            'category' => $category,
            'department' => $department,
            'priority' => 'NORMAL',
            'source' => 'promotional-website-' . $type,
            'source_page' => clean($sourcePage, 300),
            'form_data' => $formData,
        ]);
    } catch (Throwable $e) {
        respond(502, ['ok'=>false,'error'=>'Your ticket could not be created right now. Please try again later or call (561) 538-2403.']);
    }
    $_SESSION['form_submissions'][] = $now;
    $reference = (string)$ticket['reference'];

    // Confirmation email to the person who submitted the form — sent
    // immediately, with the ticket reference.
    $confirmSubject = 'We received your TownHall support ticket (' . $reference . ')';
    $confirmBody = "Hello " . $name . ",\n\n"
        . "Thank you for contacting TownHall. Your support ticket has been created "
        . "and our team will get back to you within 24-48 hours.\n"
        . "\nYour support ticket reference is " . $reference . ".\n"
        . "\nSubject: " . $subjectInput . "\n"
        . "Category: " . $category . "\n"
        . "\nYour message:\n" . $message . "\n"
        . "\nPlease keep your ticket reference for any follow-up.\n"
        . "\nTownHall\nhttps://townhall.software\n";
    $confirmHeaders = [
        'From: TownHall <' . OWNER_EMAIL . '>',
        'Reply-To: ' . OWNER_EMAIL,
        'Content-Type: text/plain; charset=UTF-8',
        'X-Mailer: TownHall Website Forms',
    ];
    $confirmed = mail($email, headerSafe($confirmSubject), $confirmBody, implode("\r\n", $confirmHeaders), '-f' . FROM_EMAIL);

    // Admin notification to brian@townhall.software.
    $adminSubject = 'TownHall Support Ticket ' . $reference . ' - ' . headerSafe($subjectInput);
    $adminBody = "A new support ticket was created from the TownHall promotional website.\n\n"
        . 'Ticket reference: ' . $reference . "\n"
        . 'Name: ' . $name . "\n"
        . 'Email: ' . strtolower($email) . "\n"
        . 'Category: ' . $category . "\n"
        . 'Subject: ' . $subjectInput . "\n"
        . 'Source form: ' . $formData['Form'] . ' (' . $sourcePage . ")\n"
        . 'Confirmation email: ' . ($confirmed ? 'sent immediately' : 'FAILED to send — check the host mail server') . "\n"
        . "\n" . $message . "\n\n"
        . "The ticket has been stored on the server for the administrative panel\n"
        . "(Admin > SUPPORT > List Tickets export: ticket-admin.php, token required).\n";
    $adminHeaders = [
        'From: TownHall Website <' . FROM_EMAIL . '>',
        'Reply-To: ' . headerSafe($name) . ' <' . $email . '>',
        'Content-Type: text/plain; charset=UTF-8',
        'X-Mailer: TownHall Website Forms',
    ];
    $adminSent = mail(OWNER_EMAIL, headerSafe(clean($adminSubject, 200)), $adminBody, implode("\r\n", $adminHeaders), '-f' . FROM_EMAIL);
    ticket_mark_emails($reference, $confirmed, $adminSent);

    $successMessage = THANK_YOU . ' Your support ticket reference is ' . $reference . '.'
        . ($confirmed
            ? ' A confirmation email has been sent to ' . strtolower($email) . '.'
            : ' Your ticket has been created, but the confirmation email could not be sent right now.');
    respond(200, [
        'ok' => true,
        'message' => $successMessage,
        'reference' => $reference,
        'ticket_created' => true,
        'confirmation_sent' => $confirmed,
        'admin_notified' => $adminSent,
    ]);
}

$lines = [];
$subject = '';
$reference = '';
switch ($type) {
    // 'newsletter' and the submit-a-ticket forms ('ticket', 'support',
    // 'contact', 'install') are handled above (stored for the
    // administrative panel, immediate confirmation, admin notification).
    case 'partner':
        if ($name === '' || $subjectInput === '' || $message === '') respond(422, ['ok'=>false,'error'=>'Please complete all required fields.']);
        $subject = '[Partnership] ' . headerSafe($subjectInput);
        $lines = ['Name: '.$name, 'Organization: '.field('organization',160), 'Email: '.$email,
                  'Partnership type: '.field('type',120), 'Subject: '.$subjectInput, '', $message];
        break;
}
$subject = headerSafe(clean($subject, 200));
$body = implode("\n", $lines) . "\n\n--\nSubmitted from the TownHall website form: " . $type . "\n";

$headers = [
    'From: TownHall Website <' . FROM_EMAIL . '>',
    'Reply-To: ' . ($name !== '' ? headerSafe($name) . ' <' . $email . '>' : $email),
    'Content-Type: text/plain; charset=UTF-8',
    'X-Mailer: TownHall Website Forms',
];
$sent = mail(OWNER_EMAIL, $subject, $body, implode("\r\n", $headers), '-f' . FROM_EMAIL);
if (!$sent) respond(502, ['ok'=>false,'error'=>'Your request could not be sent right now. Please try again later or call (561) 538-2403.']);
$_SESSION['form_submissions'][] = $now;

// Confirmation email to the person who submitted the form.
$confirmSubject = 'We received your TownHall request' . ($reference !== '' ? ' (' . $reference . ')' : '');
$confirmBody = "Hello" . ($name !== '' ? ' ' . $name : '') . ",\n\n"
    . "Thank you for contacting TownHall. We have received your request and will get back to you within 24-48 hours.\n"
    . ($reference !== '' ? "\nYour support ticket reference is " . $reference . ".\n" : '')
    . "\nRequest: " . $subject . "\n\nTownHall\nhttps://townhall.software\n";
$confirmHeaders = [
    'From: TownHall <' . OWNER_EMAIL . '>',
    'Reply-To: ' . OWNER_EMAIL,
    'Content-Type: text/plain; charset=UTF-8',
    'X-Mailer: TownHall Website Forms',
];
$confirmed = mail($email, headerSafe($confirmSubject), $confirmBody, implode("\r\n", $confirmHeaders), '-f' . FROM_EMAIL);

respond(200, ['ok'=>true,'message'=>THANK_YOU,'reference'=>$reference,'confirmation_sent'=>$confirmed]);
