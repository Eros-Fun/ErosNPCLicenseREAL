// Created by Eros
'use strict';
const express = require('express');
const router = express.Router();
const { requireLogin } = require('../auth');
const { getSetting, setSetting, log } = require('../db');
const { notify } = require('../discord');

router.get('/', requireLogin, (req, res) => {
  res.render('settings', {
    webhook: getSetting('discord_webhook_url', process.env.DISCORD_WEBHOOK_URL || ''),
    codePrefix: process.env.CODE_PREFIX || 'NPC',
    saved: req.query.saved === '1',
  });
});

router.post('/', requireLogin, (req, res) => {
  setSetting('discord_webhook_url', (req.body.webhook || '').trim());
  log('settings_updated', { webhook: !!req.body.webhook });
  res.redirect('/settings?saved=1');
});

router.post('/test-webhook', requireLogin, async (req, res) => {
  await notify('🔔 Test bildirimi - ErosRealisticNPC Lisans Paneli webhook calisiyor.');
  res.redirect('/settings?saved=1');
});

module.exports = router;
