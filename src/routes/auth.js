// Created by Eros
'use strict';
const express = require('express');
const router = express.Router();
const { verifyLogin } = require('../auth');
const { log } = require('../db');

router.get('/login', (req, res) => {
  if (req.session.userId) return res.redirect('/');
  res.render('login', { error: null });
});

router.post('/login', (req, res) => {
  const { username, password } = req.body;
  const user = verifyLogin(username || '', password || '');
  if (!user) {
    log('login_failed', { username });
    return res.render('login', { error: 'Kullanici adi veya sifre hatali.' });
  }
  req.session.userId = user.id;
  req.session.username = user.username;
  log('login_success', { username: user.username });
  res.redirect('/');
});

router.post('/logout', (req, res) => { req.session.destroy(() => res.redirect('/login')); });

module.exports = router;
