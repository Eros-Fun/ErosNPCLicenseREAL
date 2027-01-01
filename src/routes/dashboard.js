// Created by Eros
'use strict';
const express = require('express');
const router = express.Router();
const { requireLogin } = require('../auth');
const { db } = require('../db');

router.get('/', requireLogin, (req, res) => {
  const stats = {
    totalCodes: db.prepare('SELECT COUNT(*) c FROM codes').get().c,
    usedCodes: db.prepare('SELECT COUNT(*) c FROM codes WHERE used_at IS NOT NULL').get().c,
    unusedCodes: db.prepare('SELECT COUNT(*) c FROM codes WHERE used_at IS NULL').get().c,
    activeServers: db.prepare("SELECT COUNT(*) c FROM servers WHERE status = 'active'").get().c,
    revokedServers: db.prepare("SELECT COUNT(*) c FROM servers WHERE status = 'revoked'").get().c,
  };
  const recentActivations = db.prepare('SELECT * FROM servers ORDER BY activated_at DESC LIMIT 8').all();
  const recentLog = db.prepare('SELECT * FROM audit_log ORDER BY at DESC LIMIT 15').all();
  res.render('dashboard', { user: req.session.username, stats, recentActivations, recentLog });
});

module.exports = router;
