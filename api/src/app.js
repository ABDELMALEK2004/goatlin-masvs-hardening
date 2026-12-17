'use strict';
/**
 * API Goatlin durcie.
 * Corrections apportées (voir docs/masvs-checklist.md) :
 *  - mots de passe hachés (bcrypt, coût 12) au lieu d'être stockés/comparés en clair
 *  - JWT courts (15 min) signés HS256 avec secret fourni par l'environnement, algorithme imposé
 *  - contrôle d'accès objet (BOLA/IDOR) : un utilisateur ne lit que ses propres données
 *  - validation stricte des entrées, limitation de débit sur l'authentification
 *  - messages d'erreur génériques (pas d'énumération de comptes)
 *  - en-têtes de sécurité (Helmet), HTTPS imposé derrière le proxy
 */
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('node:crypto');

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[a-z]{2,24}$/i;

function createApp({ jwtSecret = process.env.JWT_SECRET, requireHttps = process.env.NODE_ENV === 'production' } = {}) {
  if (!jwtSecret || jwtSecret.length < 32) throw new Error('JWT_SECRET (>= 32 caractères) requis');

  const users = new Map();   // email -> { id, email, name, passwordHash }
  const notes = new Map();   // id -> { id, ownerId, text }
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json({ limit: '8kb' }));

  if (requireHttps) {
    app.use((req, res, next) => (req.secure ? next() : res.status(403).json({ error: 'https required' })));
  }

  const authLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false });

  function validPassword(p) {
    return typeof p === 'string' && p.length >= 12 && p.length <= 128 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p);
  }

  function auth(req, res, next) {
    const h = req.get('authorization') || '';
    if (!h.startsWith('Bearer ')) return res.status(401).json({ error: 'unauthorized' });
    try {
      req.user = jwt.verify(h.slice(7), jwtSecret, { algorithms: ['HS256'], audience: 'goatlin-app', issuer: 'goatlin-api' });
      return next();
    } catch {
      return res.status(401).json({ error: 'unauthorized' });
    }
  }

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  app.post('/api/v1/accounts', authLimiter, async (req, res) => {
    const { email, name, password } = req.body || {};
    if (typeof email !== 'string' || !EMAIL_RE.test(email) || typeof name !== 'string' || name.length < 1 || name.length > 80 || !validPassword(password)) {
      return res.status(400).json({ error: 'invalid input' });
    }
    const key = email.toLowerCase();
    if (users.has(key)) return res.status(400).json({ error: 'invalid input' }); // pas d'énumération
    const user = { id: crypto.randomUUID(), email: key, name, passwordHash: await bcrypt.hash(password, 12) };
    users.set(key, user);
    return res.status(201).json({ id: user.id, email: user.email, name: user.name });
  });

  const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 12);

  app.post('/api/v1/sessions', authLimiter, async (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') return res.status(400).json({ error: 'invalid input' });
    const user = users.get(email.toLowerCase());
    const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH); // temps constant
    if (!user || !ok) return res.status(401).json({ error: 'invalid credentials' });
    const token = jwt.sign({ sub: user.id }, jwtSecret, { algorithm: 'HS256', expiresIn: '15m', audience: 'goatlin-app', issuer: 'goatlin-api' });
    return res.json({ token, expiresIn: 900 });
  });

  app.get('/api/v1/me', auth, (req, res) => {
    const user = [...users.values()].find((u) => u.id === req.user.sub);
    return user ? res.json({ id: user.id, email: user.email, name: user.name }) : res.status(404).json({ error: 'not found' });
  });

  app.post('/api/v1/notes', auth, (req, res) => {
    const { text } = req.body || {};
    if (typeof text !== 'string' || text.length < 1 || text.length > 1000) return res.status(400).json({ error: 'invalid input' });
    const note = { id: crypto.randomUUID(), ownerId: req.user.sub, text };
    notes.set(note.id, note);
    return res.status(201).json(note);
  });

  app.get('/api/v1/notes/:id', auth, (req, res) => {
    const note = notes.get(req.params.id);
    if (!note || note.ownerId !== req.user.sub) return res.status(404).json({ error: 'not found' }); // anti-IDOR
    return res.json(note);
  });

  app.use((_req, res) => res.status(404).json({ error: 'not found' }));
  // eslint-disable-next-line no-unused-vars
  app.use((_err, _req, res, _next) => res.status(500).json({ error: 'internal error' }));
  return app;
}

module.exports = { createApp };
