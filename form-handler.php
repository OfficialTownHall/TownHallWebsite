<?php
declare(strict_types=1);
/*
 * TownHall promotional website form handler.
 * Sends form submissions automatically to brian@townhall.software using PHP mail(),
 * then sends the submitter a confirmation email. EVERY form on the site
 * (newsletter, partner, ticket, support, contact, install) creates a
 * ticket record with a unique ticket number and immediately emails the
 * submitter a confirmation containing that number so the correspondence
 * can be tracked. Newsletter signups are first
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
/*
 * Send from the real, existing brian@townhall.software mailbox.
 * The previous no-reply@townhall.software sender may not exist as a
 * mailbox: cPanel/Exim sender-verify and receiving servers reject or
 * spam-filter external mail from a non-existent local sender, while
 * the admin copy still arrives because it is local delivery and
 * bypasses outbound checks. From header and envelope sender are the
 * same real address so SPF/DKIM/DMARC alignment passes.
 */
const FROM_EMAIL = OWNER_EMAIL;
const HANDLER_VERSION = '2026-12-21b';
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
function displayNameSafe(string $value): string {
    // A display name in a Reply-To header must not be able to break out
    // into extra addresses: strip angle brackets, quotes and separators.
    return trim(preg_replace('/[\r\n<>",;\\\\]+/', ' ', $value) ?? '');
}
function field(string $name, int $max = 500): string {
    $v = $_POST[$name] ?? '';
    return is_string($v) ? clean($v, $max) : '';
}
/*
 * Send one email. If form-mail-config.php exists on the server, send
 * through authenticated SMTP (most reliable on cPanel); otherwise use
 * PHP mail() with the From header and envelope sender (-f) both set to
 * the real FROM_EMAIL mailbox so SPF/DKIM/DMARC alignment passes and
 * sender-verify succeeds. Some shared hosts reject mail() with the -f
 * parameter, so retry once without it. Failures are written to the PHP
 * error log (no message body) for diagnosis from the host logs.
 */
function mailConfig(): ?array {
    // Optional authenticated SMTP: copy form-mail-config.example.php to
    // form-mail-config.php ON THE SERVER (never shipped in the zip, so a
    // redeploy cannot overwrite the password) and fill in the mailbox
    // credentials. Authenticated SMTP through the host mail server is
    // the most reliable route on cPanel hosting: the message is signed
    // and queued exactly like mail sent from webmail. Without the
    // config file, PHP mail() is used as before.
    static $config = null;
    if ($config === null) {
        $config = [];
        $file = __DIR__ . '/form-mail-config.php';
        if (is_file($file)) {
            $loaded = require $file;
            if (is_array($loaded) && !empty($loaded['smtp_host'])
                && !empty($loaded['smtp_user']) && !empty($loaded['smtp_pass'])) {
                $config = $loaded;
            }
        }
    }
    return $config !== [] ? $config : null;
}

function smtpSend(array $config, string $to, string $subject, array $headers, string $body): bool {
    $host = (string)$config['smtp_host'];
    $port = (int)($config['smtp_port'] ?? 465);
    $secure = strtolower((string)($config['smtp_secure'] ?? ($port === 465 ? 'ssl' : 'tls')));
    $from = (string)($config['from_email'] ?? FROM_EMAIL);
    if (!filter_var($from, FILTER_VALIDATE_EMAIL)) $from = FROM_EMAIL;
    $remote = ($secure === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port;
    $errno = 0; $errstr = '';
    $fp = @stream_socket_client($remote, $errno, $errstr, 15);
    if (!$fp) { error_log('TownHall SMTP connect failed: ' . $errstr); return false; }
    stream_set_timeout($fp, 15);
    $read = static function () use ($fp): string {
        $data = '';
        while (($line = fgets($fp, 515)) !== false) {
            $data .= $line;
            if (strlen($line) < 4 || $line[3] === ' ') break;
        }
        return $data;
    };
    $cmd = static function (string $command, string $expect) use ($fp, $read): bool {
        fwrite($fp, $command . "\r\n");
        $reply = $read();
        return strpos($reply, $expect) === 0;
    };
    $ok = strpos($read(), '220') === 0;
    $ehlo = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
    if (!preg_match('/^[a-z0-9.-]+(:[0-9]{1,5})?$/', $ehlo)) $ehlo = 'townhall.software';
    if ($ok) $ok = $cmd('EHLO ' . $ehlo, '250');
    if ($ok && $secure === 'tls') {
        $ok = $cmd('STARTTLS', '220')
            && stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)
            && $cmd('EHLO ' . $ehlo, '250');
    }
    if ($ok) $ok = $cmd('AUTH LOGIN', '334')
        && $cmd(base64_encode((string)$config['smtp_user']), '334')
        && $cmd(base64_encode((string)$config['smtp_pass']), '235');
    if ($ok) $ok = $cmd('MAIL FROM:<' . $from . '>', '250');
    if ($ok) $ok = $cmd('RCPT TO:<' . $to . '>', '250');
    if ($ok) $ok = $cmd('DATA', '354');
    if ($ok) {
        $message = 'To: ' . $to . "\r\n"
            . 'Subject: ' . headerSafe($subject) . "\r\n"
            . implode("\r\n", $headers) . "\r\n\r\n"
            . str_replace("\n", "\r\n", str_replace("\r\n", "\n", $body));
        $message = preg_replace('/^\./m', '..', $message);
        fwrite($fp, $message . "\r\n.\r\n");
        $ok = strpos($read(), '250') === 0;
    }
    fwrite($fp, "QUIT\r\n");
    fclose($fp);
    if (!$ok) error_log('TownHall SMTP send failed: to=' . $to);
    return $ok;
}

function sendMail(string $to, string $subject, array $headers, string $body): bool {
    $headers[] = 'MIME-Version: 1.0';
    $headers[] = 'Date: ' . date('r');
    $headers[] = 'Message-ID: <' . bin2hex(random_bytes(12)) . '@townhall.software>';
    $headers[] = 'X-TownHall-Form-Handler: ' . HANDLER_VERSION;
    $config = mailConfig();
    if ($config !== null) {
        // Rewrite the From header to the authenticated mailbox if the
        // config names a different sender than the default.
        $from = (string)($config['from_email'] ?? FROM_EMAIL);
        $headers = array_map(static function (string $h) use ($from): string {
            return stripos($h, 'From:') === 0 ? 'From: TownHall <' . $from . '>' : $h;
        }, $headers);
        if (smtpSend($config, $to, $subject, $headers, $body)) return true;
        // Fall through to mail() so a bad SMTP config never loses mail.
    }
    $headerText = implode("\r\n", $headers);
    $sent = @mail($to, headerSafe($subject), $body, $headerText, '-f' . FROM_EMAIL);
    if (!$sent) {
        $sent = @mail($to, headerSafe($subject), $body, $headerText);
    }
    if (!$sent) {
        error_log('TownHall form mail failed: to=' . $to . ' subject=' . headerSafe($subject));
    }
    return $sent;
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
$allowed = ['newsletter','contact','install','partner','support','ticket','careers'];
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
    if ($sourcePage === '' || $sourcePage[0] !== '/' || strpos($sourcePage, '..') !== false
        || preg_match('#^/[\\\\/]|[\r\n\\\\]#', $sourcePage)) {
        $sourcePage = '/';
    }
    try {
        $signup = newsletter_store_subscriber($email, $name, clean($sourcePage, 300));
    } catch (Throwable $e) {
        respond(502, ['ok'=>false,'error'=>'Your signup could not be saved right now. Please try again later or call (561) 538-2403.']);
    }
    // Every form creates a ticket: store a ticket record for this signup
    // too, so the confirmation email can give the submitter a ticket
    // number to track the correspondence.
    require __DIR__ . '/ticket-store.php';
    try {
        $ticket = ticket_create([
            'name' => $name !== '' ? $name : 'Newsletter Subscriber',
            'email' => $email,
            'subject' => 'Newsletter Signup',
            'message' => 'Newsletter signup from the promotional website footer form.',
            'category' => 'Newsletter',
            'department' => 'Newsletter',
            'priority' => 'NORMAL',
            'source' => 'promotional-website-newsletter',
            'source_page' => clean($sourcePage, 300),
            'form_data' => ['Form' => 'Newsletter Signup',
                'Status' => $signup['already_subscribed'] ? 'already subscribed' : ($signup['resubscribed'] ? 'resubscribed' : 'new subscriber')],
        ]);
    } catch (Throwable $e) {
        respond(502, ['ok'=>false,'error'=>'Your signup could not be completed right now. Please try again later or call (561) 538-2403.']);
    }
    $reference = (string)$ticket['reference'];
    $_SESSION['form_submissions'][] = $now;

    // Unsubscribe link points back at this deployment (validated host only).
    $hostHeader = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
    if (!preg_match('/^[a-z0-9.-]+(:[0-9]{1,5})?$/', $hostHeader)) $hostHeader = 'townhall.software';
    $baseUrl = ($secure ? 'https://' : 'http://') . $hostHeader;
    $unsubscribeUrl = $baseUrl . '/newsletter-unsubscribe.php?email=' . rawurlencode(strtolower($email))
        . '&token=' . rawurlencode((string)$signup['unsubscribe_token']);

    // 2) Confirmation email to the address entered — sent immediately,
    //    never queued.
    $confirmSubject = ($signup['already_subscribed']
        ? 'You are already subscribed to the TownHall newsletter'
        : 'You are subscribed to the TownHall newsletter')
        . ' (Ticket ' . $reference . ')';
    $confirmBody = "Hello" . ($name !== '' ? ' ' . $name : '') . ",\n\n"
        . ($signup['already_subscribed']
            ? "This email address is already subscribed to the TownHall newsletter, so there is nothing more you need to do.\n"
            : "Thank you for signing up for the TownHall newsletter. This email confirms that "
              . strtolower($email) . " has been added to the TownHall newsletter list.\n")
        . "\nYour ticket has been put in. Your ticket number is " . $reference . ".\n"
        . "We will get back in touch with you within 24-48 hours.\n"
        . "Please keep this ticket number and quote it in any reply so we can track the correspondence.\n"
        . "\nYou will receive TownHall news, product updates, and governance resources at this address.\n"
        . "\nTo unsubscribe at any time, use this link:\n" . $unsubscribeUrl . "\n"
        . "\nTownHall\nhttps://townhall.software\n";
    $confirmHeaders = [
        'From: TownHall <' . FROM_EMAIL . '>',
        'Reply-To: ' . OWNER_EMAIL,
        'Content-Type: text/plain; charset=UTF-8',
        'X-Mailer: TownHall Website Forms',
        'List-Unsubscribe: <' . $unsubscribeUrl . '>',
        'List-Unsubscribe-Post: List-Unsubscribe=One-Click',
    ];
    $confirmed = sendMail(strtolower($email), $confirmSubject, $confirmHeaders, $confirmBody);
    newsletter_mark_confirmation($email, $confirmed);

    // 3) Admin notification to brian@townhall.software.
    $adminSubject = $signup['already_subscribed']
        ? 'TownHall Newsletter Signup (already subscribed)'
        : ($signup['resubscribed'] ? 'TownHall Newsletter Resubscribe' : 'TownHall Newsletter Signup');
    $adminBody = "A visitor signed up for the TownHall newsletter on the promotional website.\n\n"
        . 'Email address: ' . strtolower($email) . "\n"
        . ($name !== '' ? 'Name: ' . $name . "\n" : '')
        . 'Status: ' . ($signup['already_subscribed'] ? 'already subscribed' : ($signup['resubscribed'] ? 'resubscribed' : 'new subscriber')) . "\n"
        . 'Ticket number: ' . $reference . "\n"
        . 'Source page: ' . $sourcePage . "\n"
        . 'Confirmation email: ' . ($confirmed ? 'sent immediately' : 'FAILED to send — check the host mail server') . "\n"
        . 'Form handler version: ' . HANDLER_VERSION . "\n\n"
        . "The subscriber has been stored on the server for the administrative panel\n"
        . "(Admin > NEWSLETTER > View Email List export: newsletter-admin.php, token required).\n";
    $adminHeaders = [
        'From: TownHall Website <' . FROM_EMAIL . '>',
        'Reply-To: ' . ($name !== '' && displayNameSafe($name) !== '' ? displayNameSafe($name) . ' <' . $email . '>' : $email),
        'Content-Type: text/plain; charset=UTF-8',
        'X-Mailer: TownHall Website Forms',
    ];
    $adminSent = sendMail(OWNER_EMAIL, $adminSubject, $adminHeaders, $adminBody);
    ticket_mark_emails($reference, $confirmed, $adminSent);

    $successMessage = $signup['already_subscribed']
        ? 'You are already subscribed to the TownHall newsletter. A confirmation email has been sent to ' . strtolower($email) . '.'
        : 'Thank you for signing up for the TownHall newsletter. A confirmation email has been sent to ' . strtolower($email) . '.';
    $successMessage .= ' We will get back in touch with you within 24-48 hours. Your ticket number is ' . $reference . '.';
    if (!$confirmed) {
        $successMessage = 'Thank you for signing up for the TownHall newsletter. Your signup has been saved and your ticket number is ' . $reference . ', but the confirmation email could not be sent right now.';
    }
    respond(200, [
        'ok' => true,
        'message' => $successMessage,
        'reference' => $reference,
        'ticket_created' => true,
        'subscribed' => true,
        'already_subscribed' => (bool)$signup['already_subscribed'],
        'confirmation_sent' => $confirmed,
        'admin_notified' => $adminSent,
    ]);
}

if (in_array($type, ['ticket', 'support', 'contact', 'install', 'partner', 'careers'], true)) {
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
        'partner' => 'Partnership', 'careers' => 'Careers Application',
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
    } elseif ($type === 'careers') {
        $accomplishments = field('accomplishments', 5000);
        if ($name === '' || $accomplishments === '') {
            respond(422, ['ok'=>false,'error'=>'Please complete all required fields.']);
        }
        if (field('consent', 10) !== 'yes') {
            respond(422, ['ok'=>false,'error'=>'Please confirm TownHall may contact you about this opportunity.']);
        }
        $allowedSubjects = ['Career Application - Director of Development','Career Application - Lead UX / UI Designer','Career Application - Full Stack Developer','Career Application - Python / AI Developer'];
        $subjectInput = in_array($subjectInput, $allowedSubjects, true) ? $subjectInput : $allowedSubjects[0];
        $category = 'Careers';
        $department = 'Careers';
        foreach (['Phone'=>'phone','Location'=>'location','Current Role'=>'current_role','Years of Experience'=>'years_experience','Portfolio'=>'portfolio','GitHub'=>'github','LinkedIn'=>'linkedin'] as $label=>$key) {
            $val = field($key, 300);
            if ($val !== '') $formData[$label] = $val;
        }
        foreach (['portfolio','github','linkedin'] as $key) {
            $val = field($key, 300);
            if ($val !== '' && !filter_var($val, FILTER_VALIDATE_URL)) {
                respond(422, ['ok'=>false,'error'=>'Please enter valid portfolio, GitHub and LinkedIn URLs.']);
            }
        }
        // Resume upload: validated, stored under the protected ticket data
        // directory (web access denied), never executed or served directly.
        if (!isset($_FILES['resume']) || !is_array($_FILES['resume']) || ($_FILES['resume']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            respond(422, ['ok'=>false,'error'=>'Please upload your resume (PDF, DOC, DOCX or TXT, max 5 MB).']);
        }
        $resume = $_FILES['resume'];
        if ((int)($resume['size'] ?? 0) <= 0 || (int)$resume['size'] > 5 * 1024 * 1024) {
            respond(422, ['ok'=>false,'error'=>'Your resume must be no larger than 5 MB.']);
        }
        $origName = headerSafe(basename((string)($resume['name'] ?? 'resume')));
        $ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
        $allowedExt = ['pdf','doc','docx','txt'];
        if (!in_array($ext, $allowedExt, true) || !is_uploaded_file((string)($resume['tmp_name'] ?? ''))) {
            respond(422, ['ok'=>false,'error'=>'Please upload your resume as a PDF, DOC, DOCX or TXT file.']);
        }
        $mime = '';
        if (function_exists('finfo_open')) {
            $finfo = finfo_open(FILEINFO_MIME_TYPE);
            if ($finfo) { $mime = (string)finfo_file($finfo, (string)$resume['tmp_name']); finfo_close($finfo); }
        }
        $allowedMime = ['pdf'=>['application/pdf'],'doc'=>['application/msword','application/octet-stream'],'docx'=>['application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/zip','application/octet-stream'],'txt'=>['text/plain']];
        if ($mime !== '' && !in_array($mime, $allowedMime[$ext], true)) {
            respond(422, ['ok'=>false,'error'=>'That resume file type could not be verified. Please upload a PDF, DOC, DOCX or TXT file.']);
        }
        require_once __DIR__ . '/ticket-store.php';
        if (!ticket_ensure_data_dir()) {
            respond(502, ['ok'=>false,'error'=>'Your application could not be saved right now. Please try again later.']);
        }
        $resumeDir = ticket_data_dir() . '/resumes';
        if (!is_dir($resumeDir)) { @mkdir($resumeDir, 0700, true); @chmod($resumeDir, 0700); }
        if (!is_file($resumeDir . '/.htaccess')) {
            @file_put_contents($resumeDir . '/.htaccess', "Require all denied\n<IfModule mod_access_compat.c>\nOrder Allow,Deny\nDeny from all\n</IfModule>\n");
        }
        if (!is_file($resumeDir . '/index.html')) @file_put_contents($resumeDir . '/index.html', '');
        $storedName = date('Ymd-His') . '-' . bin2hex(random_bytes(8)) . '.' . $ext;
        if (!@move_uploaded_file((string)$resume['tmp_name'], $resumeDir . '/' . $storedName)) {
            respond(502, ['ok'=>false,'error'=>'Your resume could not be saved right now. Please try again later.']);
        }
        @chmod($resumeDir . '/' . $storedName, 0600);
        $formData['Resume File'] = $origName;
        $formData['Resume Stored As'] = 'resumes/' . $storedName;
        $details = '';
        foreach ($formData as $label=>$val) { if ($label !== 'Form') $details .= $label . ': ' . $val . "\n"; }
        $message = "TownHall " . $subjectInput . "\n\n" . $details . "\nTell Us About Yourself and Your Accomplishments:\n" . $accomplishments;
    } elseif ($type === 'partner') {
        if ($name === '' || $subjectInput === '' || $message === '') {
            respond(422, ['ok'=>false,'error'=>'Please complete all required fields.']);
        }
        $category = 'Partnership';
        $department = 'Partnerships';
        $formData['Organization'] = field('organization', 160);
        $formData['Partnership Type'] = field('type', 120);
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
    if ($sourcePage === '' || $sourcePage[0] !== '/' || strpos($sourcePage, '..') !== false
        || preg_match('#^/[\\\\/]|[\r\n\\\\]#', $sourcePage)) {
        $sourcePage = ['ticket' => '/ticket', 'support' => '/support', 'contact' => '/contact', 'install' => '/install', 'partner' => '/partners', 'careers' => '/careers-technical-founder'][$type];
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
    $confirmSubject = 'Your TownHall ticket has been put in - Ticket ' . $reference;
    $confirmBody = "Hello " . $name . ",\n\n"
        . "Thank you for contacting TownHall. Your ticket has been put in. "
        . "We will get back in touch with you within 24-48 hours.\n"
        . "\nYour ticket number is " . $reference . ".\n"
        . "\nSubject: " . $subjectInput . "\n"
        . "Category: " . $category . "\n"
        . "\nYour message:\n" . $message . "\n"
        . "\nPlease keep this ticket number and quote it in any reply so we can track the correspondence.\n"
        . "\nTownHall\nhttps://townhall.software\n";
    $confirmHeaders = [
        'From: TownHall <' . FROM_EMAIL . '>',
        'Reply-To: ' . OWNER_EMAIL,
        'Content-Type: text/plain; charset=UTF-8',
        'X-Mailer: TownHall Website Forms',
    ];
    $confirmed = sendMail(strtolower($email), $confirmSubject, $confirmHeaders, $confirmBody);

    // Admin notification to brian@townhall.software.
    $adminSubject = 'TownHall Support Ticket ' . $reference . ' - ' . headerSafe($subjectInput);
    $adminBody = "A new support ticket was created from the TownHall promotional website.\n\n"
        . 'Ticket number: ' . $reference . "\n"
        . 'Name: ' . $name . "\n"
        . 'Email: ' . strtolower($email) . "\n"
        . 'Category: ' . $category . "\n"
        . 'Subject: ' . $subjectInput . "\n"
        . 'Source form: ' . $formData['Form'] . ' (' . $sourcePage . ")\n"
        . 'Confirmation email: ' . ($confirmed ? 'sent immediately' : 'FAILED to send — check the host mail server') . "\n"
        . 'Form handler version: ' . HANDLER_VERSION . "\n"
        . "\n" . $message . "\n\n"
        . "The ticket has been stored on the server for the administrative panel\n"
        . "(Admin > SUPPORT > List Tickets export: ticket-admin.php, token required).\n";
    $adminHeaders = [
        'From: TownHall Website <' . FROM_EMAIL . '>',
        'Reply-To: ' . (displayNameSafe($name) !== '' ? displayNameSafe($name) . ' <' . $email . '>' : $email),
        'Content-Type: text/plain; charset=UTF-8',
        'X-Mailer: TownHall Website Forms',
    ];
    $adminSent = sendMail(OWNER_EMAIL, clean($adminSubject, 200), $adminHeaders, $adminBody);
    ticket_mark_emails($reference, $confirmed, $adminSent);

    $successMessage = THANK_YOU . ' Your ticket number is ' . $reference . '.'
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

