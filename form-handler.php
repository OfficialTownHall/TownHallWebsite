<?php
declare(strict_types=1);
/*
 * TownHall promotional website form handler.
 * Sends form submissions automatically to brian@townhall.software using PHP mail(),
 * then sends the submitter a confirmation email. Requires a PHP host whose mail
 * server / sendmail is configured for townhall.software (SPF/DKIM recommended).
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

$lines = [];
$subject = '';
$reference = '';
switch ($type) {
    case 'newsletter':
        $subject = 'TownHall Newsletter Signup';
        $lines = ['Please sign me up for the TownHall newsletter.', '', 'Email address: ' . $email];
        break;
    case 'contact':
        if ($name === '' || $subjectInput === '' || $message === '') respond(422, ['ok'=>false,'error'=>'Please complete all required fields.']);
        $subject = 'TownHall Contact: ' . headerSafe($subjectInput);
        $lines = ['Name: '.$name, 'Email: '.$email, 'Topic: '.field('topic',120), 'Subject: '.$subjectInput, '', $message];
        break;
    case 'install':
        $phone = field('phone', 60); $website = field('website', 300); $panel = field('panel', 80);
        if ($name === '' || $phone === '' || $website === '' || $panel === '') respond(422, ['ok'=>false,'error'=>'Please complete all required fields.']);
        if (!preg_match('#^https?://#i', $website)) $website = 'https://' . $website;
        if (!filter_var($website, FILTER_VALIDATE_URL)) respond(422, ['ok'=>false,'error'=>'Please enter a valid website URL.']);
        $subject = 'TownHall Installation Request ($99) - ' . headerSafe($website);
        $lines = [
            'TownHall Professional Installation Request ($99)', '',
            'Full Name: '.$name, 'Email Address: '.$email, 'Phone Number: '.$phone,
            'Website URL: '.$website, 'Control Panel: '.$panel,
            'Load Demo Data: '.field('demo',120),
            '30-Minute Video Conference: '.field('videoconf',160), '',
            'Secured hosting access: to be arranged securely after contact. (Username and password intentionally not collected by this form.)'
        ];
        break;
    case 'partner':
        if ($name === '' || $subjectInput === '' || $message === '') respond(422, ['ok'=>false,'error'=>'Please complete all required fields.']);
        $subject = '[Partnership] ' . headerSafe($subjectInput);
        $lines = ['Name: '.$name, 'Organization: '.field('organization',160), 'Email: '.$email,
                  'Partnership type: '.field('type',120), 'Subject: '.$subjectInput, '', $message];
        break;
    case 'support':
    case 'ticket':
        if ($name === '' || $subjectInput === '' || $message === '') respond(422, ['ok'=>false,'error'=>'Please complete all required fields.']);
        $reference = 'TH-' . strtoupper(bin2hex(random_bytes(3)));
        $subject = 'TownHall Support Ticket ' . $reference . ' - ' . headerSafe($subjectInput);
        $lines = ['Ticket reference: '.$reference, 'Name: '.$name, 'Email: '.$email,
                  'Category: '.field('category',120), 'Subject: '.$subjectInput, '', $message];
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
