const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { run, get } = require('../db/database');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, rol: user.rol },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );
}

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { nume, email, parola } = req.body || {};

    if (typeof nume !== 'string' || !nume.trim()) {
      return res.status(400).json({ error: 'Numele este obligatoriu.' });
    }

    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ error: 'Adresa de email nu este validă.' });
    }

    if (typeof parola !== 'string' || parola.length < 6) {
      return res.status(400).json({
        error: 'Parola este obligatorie și trebuie să aibă cel puțin 6 caractere.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = nume.trim();

    const existingUser = await get('SELECT id FROM Users WHERE email = ?', [normalizedEmail]);
    if (existingUser) {
      return res.status(409).json({
        error: 'Există deja un cont înregistrat cu această adresă de email.',
      });
    }

    const hashedPassword = await bcrypt.hash(parola, 10);
    const result = await run(
      'INSERT INTO Users (nume, email, parola, rol, activ) VALUES (?, ?, ?, ?, ?)',
      [trimmedName, normalizedEmail, hashedPassword, 'client', 1]
    );

    const user = {
      id: result.id,
      nume: trimmedName,
      email: normalizedEmail,
      rol: 'client',
    };

    const token = signToken(user);

    return res.status(201).json({ token, user });
  } catch (err) {
    if (err && err.code === 'SQLITE_CONSTRAINT') {
      return res.status(409).json({
        error: 'Există deja un cont înregistrat cu această adresă de email.',
      });
    }
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, parola } = req.body || {};

    if (typeof email !== 'string' || !email.trim() || typeof parola !== 'string' || !parola) {
      return res.status(400).json({
        error: 'Emailul și parola sunt obligatorii.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await get(
      'SELECT id, nume, email, parola, rol, activ FROM Users WHERE email = ?',
      [normalizedEmail]
    );

    if (!user) {
      return res.status(401).json({
        error: 'Email sau parolă incorectă.',
      });
    }

    const passwordMatches = await bcrypt.compare(parola, user.parola);
    if (!passwordMatches) {
      return res.status(401).json({
        error: 'Email sau parolă incorectă.',
      });
    }

    if (user.activ === 0) {
      return res.status(403).json({
        error: 'Cont dezactivat',
      });
    }

    const safeUser = {
      id: user.id,
      nume: user.nume,
      email: user.email,
      rol: user.rol,
    };

    const token = signToken(safeUser);

    return res.status(200).json({ token, user: safeUser });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', verifyToken, (req, res) => {
  return res.status(200).json({
    id: req.user.id,
    nume: req.user.nume,
    email: req.user.email,
    rol: req.user.rol,
    activ: req.user.activ,
    created_at: req.user.created_at,
  });
});

module.exports = router;
