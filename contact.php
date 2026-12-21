<?php
/* =================================================================
   FEMMETALITY — Kontaktformular
   Nimmt die Formulardaten von index/en/sr.html entgegen und schickt
   sie als E-Mail an EMPFAENGER. Speichert nichts auf dem Server.
   Antwort: JSON {"ok": true} oder {"ok": false, "error": "…"}
   ================================================================= */
declare(strict_types=1);

const EMPFAENGER = 'info@femmetality.com';
const ABSENDER   = 'info@femmetality.com';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');

function antwort(int $status, bool $ok, string $error = ''): void
{
    http_response_code($status);
    echo json_encode($ok ? ['ok' => true] : ['ok' => false, 'error' => $error]);
    exit;
}

function feld(string $name): string
{
    $wert = $_POST[$name] ?? '';
    return is_string($wert) ? trim($wert) : '';
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    antwort(405, false, 'method');
}

// Nur Anfragen von der eigenen Website annehmen
$herkunft = parse_url($_SERVER['HTTP_ORIGIN'] ?? '', PHP_URL_HOST);
$eigenerHost = strtolower(explode(':', $_SERVER['HTTP_HOST'] ?? '')[0]);
if (!is_string($herkunft) || strtolower($herkunft) !== $eigenerHost) {
    antwort(403, false, 'origin');
}

// Verstecktes Feld: füllen nur Spam-Bots aus. Erfolg melden, nichts senden.
if (feld('website') !== '') {
    antwort(200, true);
}

$name      = feld('name');
$email     = feld('email');
$nachricht = feld('message');
$sprache   = in_array(feld('lang'), ['de', 'en', 'sr'], true) ? feld('lang') : 'de';

if ($name === '' || $email === '' || $nachricht === '') {
    antwort(422, false, 'missing');
}
if (!mb_check_encoding($name . $email . $nachricht, 'UTF-8')
    || mb_strlen($name) > 100 || strlen($email) > 254 || mb_strlen($nachricht) > 5000) {
    antwort(422, false, 'length');
}
// Schützt auch vor eingeschleusten Mail-Kopfzeilen (keine Zeilenumbrüche möglich)
if (filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
    antwort(422, false, 'invalid');
}
$name = trim((string) preg_replace('/[\p{C}\s]+/u', ' ', $name));

$betreff = mb_encode_mimeheader("Anfrage von $name — Femmetality", 'UTF-8', 'B', "\r\n");
$text = "Neue Nachricht über das Kontaktformular\n\n"
      . "Name: $name\nE-Mail: $email\nSprache der Seite: $sprache\n\n"
      . str_replace(["\r\n", "\r"], "\n", $nachricht) . "\n";

$kopf = [
    'From'                      => 'Femmetality Website <' . ABSENDER . '>',
    'Reply-To'                  => $email,
    'MIME-Version'              => '1.0',
    'Content-Type'              => 'text/plain; charset=UTF-8',
    'Content-Transfer-Encoding' => 'base64',
];

$gesendet = mail(
    EMPFAENGER,
    $betreff,
    chunk_split(base64_encode($text)),
    $kopf,
    '-f' . ABSENDER
);

$gesendet ? antwort(200, true) : antwort(502, false, 'send');
