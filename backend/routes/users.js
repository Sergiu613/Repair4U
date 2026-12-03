const express = require('express');
const bcrypt = require('bcryptjs');
const { run, get, all } = require('../db/database');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

const VALID_ROLES = ['admin', 'angajat', 'client'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.use(verifyToken, requireRole('admin'));

function parsePositiveInt(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    return null;
  }
  return num;
}

// GET /api/users
router.get('/', async (req, res, next) => {
  try {
    const users = await all(
      'SELECT id, nume, email, rol, activ, created_at FROM Users ORDER BY id ASC'
    );
    return res.status(200).json(users);
  } catch (err) {
    next(err);
  }
});

// POST /api/users
router.post('/', async (req, res, next) => {
  try {
    const { nume, email, parola, rol } = req.body || {};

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

    if (typeof rol !== 'string' || !VALID_ROLES.includes(rol)) {
      return res.status(400).json({
        error: `Rol invalid. Roluri permise: ${VALID_ROLES.join(', ')}.`,
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = nume.trim();

    const existingUser = await get('SELECT id FROM Users WHERE email = ?', [normalizedEmail]);
    if (existingUser) {
      return res.status(409).json({
        error: 'Există deja un utilizator cu această adresă de email.',
      });
    }

    const hashedPassword = await bcrypt.hash(parola, 10);
    const result = await run(
      'INSERT INTO Users (nume, email, parola, rol, activ) VALUES (?, ?, ?, ?, ?)',
      [trimmedName, normalizedEmail, hashedPassword, rol, 1]
    );

    const createdUser = await get(
      'SELECT id, nume, email, rol, activ, created_at FROM Users WHERE id = ?',
      [result.id]
    );

    return res.status(201).json(createdUser);
  } catch (err) {
    if (err && err.code === 'SQLITE_CONSTRAINT') {
      return res.status(409).json({
        error: 'Există deja un utilizator cu această adresă de email.',
      });
    }
    next(err);
  }
});

// PATCH /api/users/:id/role
router.patch('/:id/role', async (req, res, next) => {
  try {
    const userId = parsePositiveInt(req.params.id);
    if (!userId) {
      return res.status(400).json({ error: 'ID utilizator invalid.' });
    }

    const { rol } = req.body || {};
    if (typeof rol !== 'string' || !VALID_ROLES.includes(rol)) {
      return res.status(400).json({
        error: `Rol invalid. Roluri permise: ${VALID_ROLES.join(', ')}.`,
      });
    }

    const existingUser = await get('SELECT id FROM Users WHERE id = ?', [userId]);
    if (!existingUser) {
      return res.status(404).json({ error: 'Utilizatorul nu a fost găsit.' });
    }

    await run('UPDATE Users SET rol = ? WHERE id = ?', [rol, userId]);

    const updatedUser = await get(
      'SELECT id, nume, email, rol, activ, created_at FROM Users WHERE id = ?',
      [userId]
    );

    return res.status(200).json(updatedUser);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/users/:id/status
router.patch('/:id/status', async (req, res, next) => {
  try {
    const userId = parsePositiveInt(req.params.id);
    if (!userId) {
      return res.status(400).json({ error: 'ID utilizator invalid.' });
    }

    const { activ } = req.body || {};
    if (activ !== 0 && activ !== 1) {
      return res.status(400).json({
        error: 'Câmpul activ trebuie să fie 0 sau 1.',
      });
    }

    if (userId === req.user.id && activ === 0) {
      return res.status(400).json({
        error: 'Nu îți poți dezactiva propriul cont.',
      });
    }

    const existingUser = await get('SELECT id FROM Users WHERE id = ?', [userId]);
    if (!existingUser) {
      return res.status(404).json({ error: 'Utilizatorul nu a fost găsit.' });
    }

    await run('UPDATE Users SET activ = ? WHERE id = ?', [activ, userId]);

    const updatedUser = await get(
      'SELECT id, nume, email, rol, activ, created_at FROM Users WHERE id = ?',
      [userId]
    );

    return res.status(200).json(updatedUser);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
