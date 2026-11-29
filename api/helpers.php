<?php
/**
 * helpers.php — Fungsi utilitas bersama API
 * Semua endpoint memasukkan file ini terlebih dahulu.
 */

require_once __DIR__ . '/db.php';

/** Kirim JSON response dan hentikan eksekusi */
function jsonOut(array $data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    // Security headers — Vercel menetapkannya juga, namun PHP juga harus menyertakannya
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/** Sanitasi string biasa (bukan HTML output) */
function cleanStr(string $value, int $maxLen = 255): string {
    return mb_substr(trim($value), 0, $maxLen);
}

/** Validasi email sederhana */
function validEmail(string $email): bool {
    return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

/** Validasi nomor telepon Indonesia */
function validPhone(string $phone): bool {
    $p = preg_replace('/[\s\-]/', '', $phone);
    return (bool) preg_match('/^(\+62|62|0)8[1-9][0-9]{6,11}$/', $p);
}

/** Ambil session admin yang sedang aktif. Return array admin atau null. */
function getAdminSession(): ?array {
    if (session_status() === PHP_SESSION_NONE) session_start();
    return $_SESSION['admin'] ?? null;
}

/** Ambil session user yang sedang aktif. Return array user atau null. */
function getUserSession(): ?array {
    if (session_status() === PHP_SESSION_NONE) session_start();
    return $_SESSION['user'] ?? null;
}

/** Pastikan request dari admin yang sudah login; jika tidak, kirim 401 */
function requireAdmin(): array {
    $a = getAdminSession();
    if (!$a) jsonOut(['ok' => false, 'msg' => 'Silakan login sebagai admin terlebih dahulu.'], 401);
    return $a;
}

/** Pastikan request dari user yang sudah login; jika tidak, kirim 401 */
function requireUser(): array {
    $u = getUserSession();
    if (!$u) jsonOut(['ok' => false, 'msg' => 'Silakan login terlebih dahulu.'], 401);
    return $u;
}

// CORS — hanya izinkan origin yang sama untuk API ini
header('Access-Control-Allow-Origin: ' . (isset($_SERVER['HTTP_ORIGIN']) ? htmlspecialchars($_SERVER['HTTP_ORIGIN'], ENT_QUOTES) : ''));
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Requested-With');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}
