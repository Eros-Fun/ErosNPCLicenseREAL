// Created by Eros
'use strict';
const express = require('express');
const router = express.Router();
const { requireLogin } = require('../auth');
const { db, log } = require('../db');
const { notify } = require('../discord');

router.get('/', requireLogin, (req, res) => {
  const q = (req.query.q || '').trim();
  const status = req.query.status || 'all';
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const perPage = 25;

  let where = '1=1';
  const params = {};
  if (q) { where += ' AND (fingerprint LIKE @q OR code LIKE @q OR player_name LIKE @q OR last_ip LIKE @q OR note LIKE @q)'; params.q = `%${q}%`; }
  if (status !== 'all') { where += ' AND status = @status'; params.status = status; }

  const total = db.prepare(`SELECT COUNT(*) c FROM servers WHERE ${where}`).get(params).c;
  const rows = db.prepare(`SELECT * FROM servers WHERE ${where} ORDER BY activated_at DESC LIMIT @limit OFFSET @offset`)
    .all({ ...params, limit: perPage, offset: (page - 1) * perPage });

  res.render('servers', { rows, q, status, page, perPage, total, pages: Math.max(1, Math.ceil(total / perPage)) });
});

router.post('/:id/revoke', requireLogin, (req, res) => {
  const s = db.prepare('SELECT * FROM servers WHERE id = ?').get(req.params.id);
  if (s) {
    db.prepare("UPDATE servers SET status = 'revoked' WHERE id = ?").run(s.id);
    log('server_revoked', { fingerprint: s.fingerprint, code: s.code });
    notify(`🚫 **Iptal edildi**: sunucu \`${s.fingerprint.slice(0, 12)}...\` (kod ${s.code})`);
  }
  res.redirect('/servers');
});

router.post('/:id/reactivate', requireLogin, (req, res) => {
  const s = db.prepare('SELECT * FROM servers WHERE id = ?').get(req.params.id);
  if (s) {
    db.prepare("UPDATE servers SET status = 'active' WHERE id = ?").run(s.id);
    log('server_reactivated', { fingerprint: s.fingerprint, code: s.code });
    notify(`✅ **Yeniden aktif edildi**: sunucu \`${s.fingerprint.slice(0, 12)}...\` (kod ${s.code})`);
  }
  res.redirect('/servers');
});

router.post('/:id/note', requireLogin, (req, res) => {
  db.prepare('UPDATE servers SET note = ? WHERE id = ?').run((req.body.note || '').trim() || null, req.params.id);
  res.redirect('/servers');
});

module.exports = router;
