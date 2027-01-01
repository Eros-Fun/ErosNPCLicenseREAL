// Created by Eros
'use strict';
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

const DB_PATH = process.env.DB_PATH || './data/license.db';
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,
  note TEXT,
  created_at INTEGER NOT NULL,
  used_at INTEGER,
  server_id INTEGER REFERENCES servers(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS servers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fingerprint TEXT UNIQUE NOT NULL,
  code TEXT NOT NULL,
  activated_at INTEGER NOT NULL,
  last_check_at INTEGER,
  last_ip TEXT,
  player_name TEXT,
  player_uuid TEXT,
  server_version TEXT,
  player_count INTEGER,
  plugin_version TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  note TEXT
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  action TEXT NOT NULL,
  detail TEXT
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);
`);

/** Creates the admin user from .env automatically on first run - no separate "seed" step required. */
function ensureAdmin() {
  const count = db.prepare('SELECT COUNT(*) AS c FROM admin_users').get().c;
  if (count > 0) return;
  const user = process.env.ADMIN_USERNAME;
  const pass = process.env.ADMIN_PASSWORD;
  if (!user || !pass) {
    console.warn('[license-panel] UYARI: ADMIN_USERNAME/ADMIN_PASSWORD .env icinde yok ve henuz hic admin yok. ' +
      'Panele giris yapamazsiniz - .env dosyasini doldurup sunucuyu yeniden baslatin.');
    return;
  }
  const hash = bcrypt.hashSync(pass, 12);
  db.prepare('INSERT INTO admin_users (username, password_hash, created_at) VALUES (?,?,?)')
    .run(user, hash, Date.now());
  console.log(`[license-panel] Admin kullanici otomatik olusturuldu: ${user} (sifreyi .env'den degil, artik veritabanindan okuyun).`);
}
ensureAdmin();

function log(action, detail) {
  db.prepare('INSERT INTO audit_log (at, action, detail) VALUES (?,?,?)')
    .run(Date.now(), action, typeof detail === 'string' ? detail : JSON.stringify(detail || {}));
}

function getSetting(key, fallback) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}

function setSetting(key, value) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, value);
}

module.exports = { db, log, getSetting, setSetting };
