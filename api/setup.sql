-- ============================================================
-- Garis Studio — MySQL Schema
-- Jalankan sekali: impor di phpMyAdmin atau via mysql CLI
-- ============================================================
CREATE DATABASE IF NOT EXISTS garis_studio CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE garis_studio;

-- Tabel akun Admin (terpisah dari tabel user)
CREATE TABLE IF NOT EXISTS admins (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username   VARCHAR(50)  NOT NULL UNIQUE,
    password   VARCHAR(255) NOT NULL COMMENT 'bcrypt hash',
    created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tabel akun User (pelanggan)
CREATE TABLE IF NOT EXISTS users (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name       VARCHAR(80)  NOT NULL,
    email      VARCHAR(120) NOT NULL UNIQUE,
    phone      VARCHAR(20)  NOT NULL,
    password   VARCHAR(255) NOT NULL COMMENT 'bcrypt hash',
    created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tabel foto galeri hasil
CREATE TABLE IF NOT EXISTS gallery_photos (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    title       VARCHAR(100) NOT NULL,
    description VARCHAR(255) NOT NULL DEFAULT '',
    category    ENUM('graduation','wedding','other') NOT NULL DEFAULT 'other',
    mime_type   VARCHAR(40)  NOT NULL,
    photo_data  LONGBLOB     NOT NULL COMMENT 'Binary foto tersimpan langsung di DB',
    uploaded_by INT UNSIGNED NOT NULL COMMENT 'FK ke admins.id',
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (uploaded_by) REFERENCES admins(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Akun admin default: username=taqim / sandi=220504
-- Hash bcrypt dengan cost 12 (generate via PHP di bawah, atau pakai nilai berikut yg sudah digenerate)
INSERT IGNORE INTO admins (username, password) VALUES (
    'taqim',
    '$2y$12$Aawlmq574SYSOfsYFTMO0ebu2ZRG.DQpIY/Tn9vdJrvl0bw/PoyXO'
    -- Hash di atas = bcrypt('220504', cost=12) digenerate saat setup
);
