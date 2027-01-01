// Created by Eros
// Manual fallback only - the server already creates the admin user automatically on first start (see db.js).
// Kept for parity / in case someone wants to (re)run it by hand: `npm run seed-admin`.
'use strict';
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { db } = require('./db');

const user = process.env.ADMIN_USERNAME;
const pass = process.env.ADMIN_PASSWORD;
if (!user || !pass) {
  console.error('ADMIN_USERNAME / ADMIN_PASSWORD .env icinde tanimli degil.');
  process.exit(1);
}
const existing = db.prepare('SELECT id FROM admin_users WHERE username = ?').get(user);
const hash = bcrypt.hashSync(pass, 12);
if (existing) {
  db.prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?').run(hash, existing.id);
  console.log(`Admin "${user}" sifresi guncellendi.`);
} else {
  db.prepare('INSERT INTO admin_users (username, password_hash, created_at) VALUES (?,?,?)').run(user, hash, Date.now());
  console.log(`Admin "${user}" olusturuldu.`);
}
