const jwt = require('jsonwebtoken');
const { get } = require('../db/database');

async function verifyToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Token de autentificare lipsă sau invalid.',
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        error: 'Token de autentificare lipsă.',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(401).json({
        error: 'Token invalid sau expirat.',
      });
    }

    const user = await get(
      'SELECT id, nume, email, rol, activ, created_at FROM Users WHERE id = ?',
      [decoded.id]
    );

    if (!user) {
      return res.status(401).json({
        error: 'Utilizatorul asociat token-ului nu mai există.',
      });
    }

    if (user.activ === 0) {
      return res.status(403).json({
        error: 'Cont dezactivat',
      });
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.rol)) {
      return res.status(403).json({
        error: 'Acces interzis. Nu ai permisiunile necesare pentru această acțiune.',
      });
    }
    next();
  };
}

module.exports = {
  verifyToken,
  requireRole,
};
