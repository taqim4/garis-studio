<?php
/**
 * auth.php — Endpoint autentikasi admin dan user
 * POST /api/auth.php?action=admin_login
 * POST /api/auth.php?action=user_login
 * POST /api/auth.php?action=user_register
 * POST /api/auth.php?action=logout
 * GET  /api/auth.php?action=me
 */

require_once __DIR__ . '/helpers.php';

if (session_status() === PHP_SESSION_NONE) session_start();

$action = cleanStr($_GET['action'] ?? '', 40);

// --- Me: kembalikan session aktif ---
if ($action === 'me') {
    $admin = $_SESSION['admin'] ?? null;
    $user  = $_SESSION['user']  ?? null;
    jsonOut([
        'ok'    => true,
        'role'  => $admin ? 'admin' : ($user ? 'user' : 'guest'),
        'admin' => $admin ? ['id' => $admin['id'], 'username' => $admin['username']] : null,
        'user'  => $user  ? ['id' => $user['id'],  'name'     => $user['name'], 'email' => $user['email']] : null,
    ]);
}

// --- Logout ---
if ($action === 'logout') {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', time() - 3600, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
    }
    session_destroy();
    jsonOut(['ok' => true, 'msg' => 'Berhasil logout.']);
}

// Semua aksi POST berikutnya memerlukan body JSON
$body = json_decode(file_get_contents('php://input'), true) ?? [];

// --- Login Admin ---
if ($action === 'admin_login') {
    $username = cleanStr($body['username'] ?? '', 50);
    $password = $body['password'] ?? '';

    if ($username === '' || $password === '') {
        jsonOut(['ok' => false, 'msg' => 'Username dan sandi wajib diisi.'], 400);
    }

    $pdo  = getDB();
    $stmt = $pdo->prepare('SELECT id, username, password FROM admins WHERE username = ? LIMIT 1');
    $stmt->execute([$username]);
    $row  = $stmt->fetch();

    if (!$row || !password_verify($password, $row['password'])) {
        jsonOut(['ok' => false, 'msg' => 'Username atau sandi salah.'], 401);
    }

    $_SESSION['admin'] = ['id' => $row['id'], 'username' => $row['username']];
    unset($_SESSION['user']); // admin dan user tidak boleh login bersamaan
    session_regenerate_id(true);
    jsonOut(['ok' => true, 'msg' => 'Login admin berhasil.', 'username' => $row['username']]);
}

// --- Login User ---
if ($action === 'user_login') {
    $email    = cleanStr($body['email'] ?? '', 120);
    $password = $body['password'] ?? '';

    if (!validEmail($email) || $password === '') {
        jsonOut(['ok' => false, 'msg' => 'Email dan sandi wajib diisi.'], 400);
    }

    $pdo  = getDB();
    $stmt = $pdo->prepare('SELECT id, name, email, password FROM users WHERE email = ? LIMIT 1');
    $stmt->execute([$email]);
    $row  = $stmt->fetch();

    if (!$row || !password_verify($password, $row['password'])) {
        jsonOut(['ok' => false, 'msg' => 'Email atau sandi tidak sesuai.'], 401);
    }

    $_SESSION['user'] = ['id' => $row['id'], 'name' => $row['name'], 'email' => $row['email']];
    unset($_SESSION['admin']);
    session_regenerate_id(true);
    jsonOut(['ok' => true, 'msg' => 'Login berhasil. Selamat datang, ' . $row['name'] . '!', 'name' => $row['name']]);
}

// --- Registrasi User ---
if ($action === 'user_register') {
    $name     = cleanStr($body['name']     ?? '', 80);
    $email    = cleanStr($body['email']    ?? '', 120);
    $phone    = cleanStr($body['phone']    ?? '', 20);
    $password = $body['password'] ?? '';

    if (mb_strlen($name) < 2) {
        jsonOut(['ok' => false, 'msg' => 'Nama lengkap minimal 2 karakter.'], 400);
    }
    if (!validEmail($email)) {
        jsonOut(['ok' => false, 'msg' => 'Format email tidak valid.'], 400);
    }
    if (!validPhone($phone)) {
        jsonOut(['ok' => false, 'msg' => 'Format nomor telepon tidak valid (contoh: 081234567890).'], 400);
    }
    if (mb_strlen($password) < 6) {
        jsonOut(['ok' => false, 'msg' => 'Sandi minimal 6 karakter.'], 400);
    }

    $pdo  = getDB();
    $dup  = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
    $dup->execute([$email]);
    if ($dup->fetch()) {
        jsonOut(['ok' => false, 'msg' => 'Email sudah terdaftar. Silakan login.'], 409);
    }

    $hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
    $ins  = $pdo->prepare('INSERT INTO users (name, email, phone, password) VALUES (?, ?, ?, ?)');
    $ins->execute([$name, $email, $phone, $hash]);

    jsonOut(['ok' => true, 'msg' => 'Akun berhasil dibuat. Silakan login.']);
}

jsonOut(['ok' => false, 'msg' => 'Aksi tidak dikenal.'], 400);
