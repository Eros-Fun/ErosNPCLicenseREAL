// Created by Eros
'use strict';
const express = require('express');
const router = express.Router();
const { db, log } = require('../db');
const { verify } = require('../hmac');
const { notify } = require('../discord');

// Captures the exact raw request bytes so the HMAC signature can be checked against precisely what the
// plugin signed (re-serializing req.body as JSON could produce different bytes - whitespace, key order).
router.use(express.json({ verify: (req, res, buf) => { req.rawBody = buf; } }));
router.use(verify);

function requireFields(body, fields) {
  for (const f of fields) if (!body[f] && body[f] !== 0) return f;
  return null;
}

router.post('/activate', (req, res) => {
  const b = req.body || {};
  const missing = requireFields(b, ['code', 'fingerprint']);
  if (missing) return res.status(400).json({ ok: false, error: 'missing_field', message: missing });

  const code = db.prepare('SELECT * FROM codes WHERE code = ?').get(String(b.code).trim().toUpperCase());
  if (!code) return res.json({ ok: false, error: 'invalid_code', message: 'Kod bulunamadi.' });
  if (code.used_at) return res.json({ ok: false, error: 'already_used', message: 'Bu kod daha once kullanilmis.' });

  const now = Date.now();
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').toString().split(',')[0].trim();

  const upsert = db.prepare(`
    INSERT INTO servers (fingerprint, code, activated_at, last_check_at, last_ip, player_name, player_uuid,
                          server_version, player_count, plugin_version, status)
    VALUES (@fingerprint, @code, @now, @now, @ip, @playerName, @playerUuid, @serverVersion, @playerCount, @pluginVersion, 'active')
    ON CONFLICT(fingerprint) DO UPDATE SET
      code = excluded.code, activated_at = excluded.activated_at, last_check_at = excluded.last_check_at,
      last_ip = excluded.last_ip, player_name = excluded.player_name, player_uuid = excluded.player_uuid,
      server_version = excluded.server_version, player_count = excluded.player_count,
      plugin_version = excluded.plugin_version, status = 'active'
  `);
  const tx = db.transaction(() => {
    upsert.run({
      fingerprint: b.fingerprint, code: code.code, now,
      ip: ip || null, playerName: b.playerName || null, playerUuid: b.playerUuid || null,
      serverVersion: b.serverVersion || null, playerCount: b.playerCount ?? null, pluginVersion: b.pluginVersion || null,
    });
    const server = db.prepare('SELECT id FROM servers WHERE fingerprint = ?').get(b.fingerprint);
    db.prepare('UPDATE codes SET used_at = ?, server_id = ? WHERE id = ?').run(now, server.id, code.id);
  });
  tx();

  log('activate', { code: code.code, fingerprint: b.fingerprint, ip, playerName: b.playerName });
  notify(`✅ **Aktivasyon**: \`${code.code}\` kullanildi.\nOyuncu: ${b.playerName || '-'} | IP: ${ip || '-'}\nSunucu: ${b.serverVersion || '-'} | Plugin: ${b.pluginVersion || '-'}`);

  res.json({ ok: true, message: 'Activated' });
});

router.post('/check', (req, res) => {
  const b = req.body || {};
  if (!b.fingerprint) return res.status(400).json({ ok: false, error: 'missing_field', message: 'fingerprint' });

  const server = db.prepare('SELECT * FROM servers WHERE fingerprint = ?').get(b.fingerprint);
  if (!server) return res.json({ ok: true, active: false, message: 'not_found' });

  db.prepare(`
    UPDATE servers SET last_check_at = ?, player_count = ?, server_version = ?, plugin_version = ?
    WHERE id = ?
  `).run(Date.now(), b.playerCount ?? server.player_count, b.serverVersion || server.server_version,
          b.pluginVersion || server.plugin_version, server.id);

  if (server.status === 'revoked') return res.json({ ok: true, active: false, message: 'revoked' });
  res.json({ ok: true, active: true, message: 'ok' });
});

router.post('/tamper', (req, res) => {
  const b = req.body || {};
  log('tamper_report', { fingerprint: b.fingerprint, reason: b.reason, pluginVersion: b.pluginVersion });
  notify(`⚠️ **Tamper bildirimi** - fingerprint: \`${b.fingerprint || '-'}\`\nSebep: ${b.reason || '-'}`);
  res.json({ ok: true });
});

module.exports = router;
