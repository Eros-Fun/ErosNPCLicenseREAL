// Created by Eros
'use strict';
require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use(session({
  secret: process.env.SESSION_SECRET || 'insecure-default-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 12 },
}));

// Public, HMAC-signed API used by the plugin - mounted BEFORE the session-protected routes and with its
// own raw-body-capturing JSON parser (needed so the signature can be verified against the exact bytes sent).
app.use('/api', require('./routes/api'));

// Everything below is the human-facing panel, protected by a login session.
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use((req, res, next) => { res.locals.title = 'ErosRealisticNPC Lisans Paneli'; next(); });

app.use('/', require('./routes/auth'));
app.use('/', require('./routes/dashboard'));
app.use('/codes', require('./routes/codes'));
app.use('/servers', require('./routes/servers'));
app.use('/settings', require('./routes/settings'));

app.use((req, res) => res.status(404).render('error', { message: 'Sayfa bulunamadi (404).' }));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', { message: 'Sunucu hatasi: ' + err.message });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`[license-panel] ErosRealisticNPC Lisans Paneli ${PORT} portunda calisiyor.`));
