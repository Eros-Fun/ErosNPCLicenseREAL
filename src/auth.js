// Created by Eros
'use strict';
const bcrypt = require('bcryptjs');
const { db } = require('./db');

function requireLogin(req, res, next) {
  if (req.session && req.session.userId) return next();
  return res.redirect('/login');
}

function verifyLogin(username, password) {
  const row = db.prepare('SELECT * FROM admin_users WHERE username = ?').get(username);
  if (!row) return null;
  return bcrypt.compareSync(password, row.password_hash) ? row : null;
}

module.exports = { requireLogin, verifyLogin };
