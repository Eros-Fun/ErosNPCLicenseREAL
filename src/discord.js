// Created by Eros
'use strict';
const { getSetting } = require('./db');

/** Fire-and-forget Discord webhook notification. Never throws, never blocks the caller. */
async function notify(message) {
  const url = getSetting('discord_webhook_url', process.env.DISCORD_WEBHOOK_URL || '');
  if (!url) return;
  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: message.slice(0, 1900) }),
    });
  } catch (e) {
    console.warn('[license-panel] Discord webhook gonderilemedi:', e.message);
  }
}

module.exports = { notify };
