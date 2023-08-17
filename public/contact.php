<?php
/**
 * Contact form handler.
 *
 * Deployment note: Next.js only serves this file as a static asset — it does
 * NOT execute PHP. Your production web server (Apache/Nginx + PHP-FPM) must
 * handle requests to /contact.php directly, with everything else proxied to
 * the Next.js server. This also requires a working local MTA (sendmail) on
 * the host for PHP's mail() to actually deliver anything.
 */

declare(strict_types=1);

// ---- Configuration -------------------------------------------------------

$recipientEmail = "alex.rosano@gmail.com";
$maxFieldLength = 200;
$maxMessageLength = 5000;

// ---- Boilerplate -----------------------------------------------------------

header("Content-Type: application/json; charset=utf-8");

function respond(bool $success, string $message, int $status = 200): void {
    http_response_code($status);
    echo json_encode(["success" => $success, "message" => $message]);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    respond(false, "Method not allowed.", 405);
}

// ---- Honeypot --------------------------------------------------------------
// Bots tend to fill every field, including this hidden one. Humans never see it.
if (!empty($_POST["_gotcha"] ?? "")) {
    respond(true, "Thanks!"); // pretend success, don't send mail
}

// ---- Read + validate input --------------------------------------------------

$name = trim((string) ($_POST["name"] ?? ""));
$email = trim((string) ($_POST["email"] ?? ""));
$message = trim((string) ($_POST["message"] ?? ""));

if ($name === "" || $email === "" || $message === "") {
    respond(false, "Name, email, and message are all required.", 422);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(false, "That email address doesn't look valid.", 422);
}

if (mb_strlen($name) > $maxFieldLength || mb_strlen($email) > $maxFieldLength) {
    respond(false, "Name or email is too long.", 422);
}

if (mb_strlen($message) > $maxMessageLength) {
    respond(false, "Message is too long.", 422);
}

// Strip any stray CR/LF so nobody can inject extra mail headers via these fields.
$name = str_replace(["\r", "\n"], " ", $name);
$email = str_replace(["\r", "\n"], " ", $email);

// ---- Send mail ---------------------------------------------------------------

$host = $_SERVER["SERVER_NAME"] ?? "localhost";
$fromAddress = "noreply@{$host}";

$subject = "New message from {$name} (site contact form)";

$body = "You've got a new message from your site's contact form.\n\n"
    . "Name: {$name}\n"
    . "Email: {$email}\n\n"
    . "Message:\n{$message}\n";

$headers = [
    "From: Site Contact Form <{$fromAddress}>",
    "Reply-To: {$name} <{$email}>",
    "Content-Type: text/plain; charset=utf-8",
];

$sent = mail($recipientEmail, $subject, $body, implode("\r\n", $headers));

if (!$sent) {
    respond(false, "The message could not be sent. Please try again later.", 500);
}

respond(true, "Message sent.");
