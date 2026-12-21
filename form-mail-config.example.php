<?php
/*
 * OPTIONAL authenticated SMTP for form confirmation/admin email.
 * To enable: copy this file to form-mail-config.php ON THE SERVER
 * (same folder as form-handler.php), fill in the mailbox password,
 * and save. The real config is never included in the website zip,
 * so redeploying the zip cannot overwrite it. Use the existing
 * brian@townhall.software mailbox (cPanel > Email Accounts shows
 * the mail server hostname, usually mail.townhall.software).
 * Port 465 = SSL, port 587 = STARTTLS.
 */
return [
    'smtp_host' => 'mail.townhall.software',
    'smtp_port' => 465,
    'smtp_secure' => 'ssl',
    'smtp_user' => 'brian@townhall.software',
    'smtp_pass' => 'PUT-MAILBOX-PASSWORD-HERE-ON-SERVER-ONLY',
    'from_email' => 'brian@townhall.software',
];
