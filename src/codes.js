// Created by Eros
'use strict';
const crypto = require('crypto');

// Excludes visually ambiguous characters (0/O, 1/I/L) to reduce support tickets from mistyped codes.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function randomGroup(len) {
  let out = '';
  const bytes = crypto.randomBytes(len);
  for (let i = 0; i < len; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

/** NPC-XXXX-XXXX-XXXX style code. Prefix is configurable (CODE_PREFIX) and intentionally different from other products. */
function generateCode(prefix) {
  return `${prefix}-${randomGroup(4)}-${randomGroup(4)}-${randomGroup(4)}`;
}

module.exports = { generateCode };
