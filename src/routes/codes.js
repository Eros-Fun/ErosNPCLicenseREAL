// Created by Eros
'use strict';
const express = require('express');
const router = express.Router();
const { requireLogin } = require('../auth');
const { db, log } = require('../db');
const { generateCode } = require('../codes');

router.get('/', requireLogin, (req, res) => {
  const q = (req.query.q || '').trim();
  const status = req.query.status || 'all';
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const perPage = 25;

  let where = '1=1';
  const params = {};
  if (q) { where += ' AND (code LIKE @q OR note LIKE @q)'; params.q = `%${q}%`; }
  if (status === 'used') where += ' AND used_at IS NOT NULL';
  else if (status === 'unused') where += ' AND used_at IS NULL';

  const total = db.prepare(`SELECT COUNT(*) c FROM codes WHERE ${where}`).get(params).c;
  const rows = db.prepare(`SELECT * FROM codes WHERE ${where} ORDER BY created_at DESC LIMIT @limit OFFSET @offset`)
    .all({ ...params, limit: perPage, offset: (page - 1) * perPage });

  res.render('codes', { rows, q, status, page, perPage, total, pages: Math.max(1, Math.ceil(total / perPage)) });
});

router.post('/generate', requireLogin, (req, res) => {
  const count = Math.max(1, Math.min(500, parseInt(req.body.count) || 1));
  const note = (req.body.note || '').trim() || null;
  const prefix = process.env.CODE_PREFIX || 'NPC';
  const insert = db.prepare('INSERT INTO codes (code, note, created_at) VALUES (?,?,?)');
  const now = Date.now();
  let made = 0;
  const tx = db.transaction(() => {
    for (let i = 0; i < count; i++) {
      let code;
      let tries = 0;
      do { code = generateCode(prefix); tries++; } while (db.prepare('SELECT 1 FROM codes WHERE code = ?').get(code) && tries < 20);
      insert.run(code, note, now);
      made++;
    }
  });
  tx();
  log('codes_generated', { count: made, note });
  res.redirect('/codes');
});

router.post('/:id/delete', requireLogin, (req, res) => {
  const row = db.prepare('SELECT * FROM codes WHERE id = ?').get(req.params.id);
  if (row && !row.used_at) { db.prepare('DELETE FROM codes WHERE id = ?').run(row.id); log('code_deleted', { code: row.code }); }
  res.redirect('/codes');
});

module.exports = router;
