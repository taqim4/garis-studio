<?php
/**
 * gallery.php — Endpoint pengelolaan foto galeri
 * GET    /api/gallery.php                     → ambil semua foto (data URI, publik)
 * POST   /api/gallery.php                     → upload foto baru (admin only, multipart/form-data)
 * DELETE /api/gallery.php?id=<n>              → hapus foto (admin only)
 * GET    /api/gallery.php?id=<n>&raw=1        → kirim biner foto (Content-Type sesuai mime)
 */

require_once __DIR__ . '/helpers.php';

if (session_status() === PHP_SESSION_NONE) session_start();

$method = $_SERVER['REQUEST_METHOD'];
$id     = isset($_GET['id']) ? (int) $_GET['id'] : 0;

// --- GET semua foto atau satu foto mentah ---
if ($method === 'GET') {
    $pdo = getDB();

    if ($id > 0 && isset($_GET['raw'])) {
        // Kirim biner gambar langsung (dipakai sebagai src oleh browser via /api/gallery.php?id=X&raw=1)
        $stmt = $pdo->prepare('SELECT photo_data, mime_type FROM gallery_photos WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row) { http_response_code(404); exit; }
        header('Content-Type: ' . $row['mime_type']);
        header('X-Content-Type-Options: nosniff');
        header('Cache-Control: public, max-age=86400');
        echo $row['photo_data'];
        exit;
    }

    // Daftar semua foto (meta saja, tanpa biner) — bisa diakses publik
    $stmt = $pdo->query(
        'SELECT id, title, description, category, mime_type, created_at FROM gallery_photos ORDER BY created_at DESC'
    );
    $rows = $stmt->fetchAll();

    // Tambah URL untuk setiap foto
    $baseUrl = (isset($_SERVER['HTTPS']) ? 'https' : 'http') . '://' . $_SERVER['HTTP_HOST'];
    $scriptDir = dirname($_SERVER['SCRIPT_NAME']);
    foreach ($rows as &$r) {
        $r['url'] = $baseUrl . $scriptDir . '/gallery.php?id=' . $r['id'] . '&raw=1';
    }
    unset($r);

    jsonOut(['ok' => true, 'photos' => $rows]);
}

// --- POST upload foto baru (admin only) ---
if ($method === 'POST') {
    requireAdmin();

    $admin   = $_SESSION['admin'];
    $title   = cleanStr($_POST['title']       ?? '', 100);
    $desc    = cleanStr($_POST['description'] ?? '', 255);
    $cat     = in_array($_POST['category'] ?? '', ['graduation', 'wedding', 'other'], true)
               ? $_POST['category'] : 'other';

    if (mb_strlen($title) < 2) {
        jsonOut(['ok' => false, 'msg' => 'Judul foto minimal 2 karakter.'], 400);
    }
    if (!isset($_FILES['photo']) || $_FILES['photo']['error'] !== UPLOAD_ERR_OK) {
        jsonOut(['ok' => false, 'msg' => 'File foto wajib diunggah.'], 400);
    }

    $file     = $_FILES['photo'];
    $maxBytes = 5 * 1024 * 1024; // 5 MB
    if ($file['size'] > $maxBytes) {
        jsonOut(['ok' => false, 'msg' => 'Ukuran foto maksimal 5 MB.'], 400);
    }

    // Validasi MIME via finfo (lebih aman dari ekstensi)
    $finfo    = new finfo(FILEINFO_MIME_TYPE);
    $mime     = $finfo->file($file['tmp_name']);
    $allowed  = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!in_array($mime, $allowed, true)) {
        jsonOut(['ok' => false, 'msg' => 'Format foto harus JPEG, PNG, WebP, atau GIF.'], 400);
    }

    $data = file_get_contents($file['tmp_name']);
    if ($data === false) {
        jsonOut(['ok' => false, 'msg' => 'Gagal membaca file foto.'], 500);
    }

    $pdo  = getDB();
    $stmt = $pdo->prepare(
        'INSERT INTO gallery_photos (title, description, category, mime_type, photo_data, uploaded_by) VALUES (?,?,?,?,?,?)'
    );
    $stmt->execute([$title, $desc, $cat, $mime, $data, $admin['id']]);
    $newId = (int) $pdo->lastInsertId();

    $baseUrl   = (isset($_SERVER['HTTPS']) ? 'https' : 'http') . '://' . $_SERVER['HTTP_HOST'];
    $scriptDir = dirname($_SERVER['SCRIPT_NAME']);
    jsonOut([
        'ok'    => true,
        'msg'   => 'Foto berhasil diunggah.',
        'photo' => [
            'id'          => $newId,
            'title'       => $title,
            'description' => $desc,
            'category'    => $cat,
            'mime_type'   => $mime,
            'url'         => $baseUrl . $scriptDir . '/gallery.php?id=' . $newId . '&raw=1',
            'created_at'  => date('Y-m-d H:i:s'),
        ],
    ]);
}

// --- DELETE foto (admin only) ---
if ($method === 'DELETE') {
    requireAdmin();

    if ($id <= 0) jsonOut(['ok' => false, 'msg' => 'ID foto tidak valid.'], 400);

    $pdo  = getDB();
    $stmt = $pdo->prepare('DELETE FROM gallery_photos WHERE id = ?');
    $stmt->execute([$id]);

    if ($stmt->rowCount() === 0) {
        jsonOut(['ok' => false, 'msg' => 'Foto tidak ditemukan.'], 404);
    }
    jsonOut(['ok' => true, 'msg' => 'Foto berhasil dihapus.']);
}

jsonOut(['ok' => false, 'msg' => 'Metode tidak didukung.'], 405);
