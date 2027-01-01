// Created by Eros
'use strict';
const crypto = require('crypto');

const MAX_SKEW_MS = 5 * 60 * 1000;

function sign(timestamp, rawBody) {
  const secret = process.env.HMAC_SECRET || '';
  return crypto.createHmac('sha256', secret).update(`${timestamp}\n${rawBody}`).digest('hex');
}

/** Express middleware: verifies X-License-Timestamp / X-License-Signature against req.rawBody (exact bytes sent). */
function verify(req, res, next) {
  const ts = Number(req.header('X-License-Timestamp'));
  const sig = req.header('X-License-Signature') || '';
  if (!ts || !sig) return res.status(401).json({ ok: false, error: 'missing_signature' });
  if (Math.abs(Date.now() - ts) > MAX_SKEW_MS) return res.status(401).json({ ok: false, error: 'stale_timestamp' });
  const raw = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(req.body || {});
  const expected = sign(ts, raw);
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(sig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ ok: false, error: 'bad_signature' });
  }
  next();
}

module.exports = { sign, verify, MAX_SKEW_MS };
