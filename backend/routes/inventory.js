const express = require('express');
const { run, get, all } = require('../db/database');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

function parsePositiveInt(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    return null;
  }
  return num;
}

function parseNonNegativeInt(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0) {
    return null;
  }
  return num;
}

// --- CATEGORII ---

// GET /api/inventory/categories (angajat, admin)
router.get('/categories', verifyToken, requireRole('angajat', 'admin'), async (req, res, next) => {
  try {
    const categories = await all('SELECT id, nume FROM Categorii ORDER BY nume ASC');
    return res.status(200).json(categories);
  } catch (err) {
    next(err);
  }
});

// POST /api/inventory/categories (admin)
router.post('/categories', verifyToken, requireRole('admin'), async (req, res, next) => {
  try {
    const { nume } = req.body || {};

    if (typeof nume !== 'string' || !nume.trim()) {
      return res.status(400).json({ error: 'Numele categoriei este obligatoriu.' });
    }

    const trimmedName = nume.trim();
    const existing = await get('SELECT id FROM Categorii WHERE LOWER(nume) = LOWER(?)', [trimmedName]);
    if (existing) {
      return res.status(409).json({ error: 'Există deja o categorie cu acest nume.' });
    }

    const result = await run('INSERT INTO Categorii (nume) VALUES (?)', [trimmedName]);
    const created = await get('SELECT id, nume FROM Categorii WHERE id = ?', [result.id]);

    return res.status(201).json(created);
  } catch (err) {
    if (err && err.code === 'SQLITE_CONSTRAINT') {
      return res.status(409).json({ error: 'Există deja o categorie cu acest nume.' });
    }
    next(err);
  }
});

// DELETE /api/inventory/categories/:id (admin)
router.delete('/categories/:id', verifyToken, requireRole('admin'), async (req, res, next) => {
  try {
    const categoryId = parsePositiveInt(req.params.id);
    if (!categoryId) {
      return res.status(400).json({ error: 'ID categorie invalid.' });
    }

    const existing = await get('SELECT id FROM Categorii WHERE id = ?', [categoryId]);
    if (!existing) {
      return res.status(404).json({ error: 'Categoria nu a fost găsită.' });
    }

    const usedByPart = await get('SELECT id FROM Inventory WHERE id_categorie = ? LIMIT 1', [categoryId]);
    if (usedByPart) {
      return res.status(409).json({
        error: 'Categoria nu poate fi ștearsă deoarece are piese asociate în inventar.',
      });
    }

    await run('DELETE FROM Categorii WHERE id = ?', [categoryId]);
    return res.status(200).json({ message: 'Categoria a fost ștearsă.' });
  } catch (err) {
    next(err);
  }
});

// --- PIESE (INVENTAR) ---

// GET /api/inventory (angajat, admin)
// Suportă query params opționali: ?category_id=1&low_stock=true&search=ecran
router.get('/', verifyToken, requireRole('angajat', 'admin'), async (req, res, next) => {
  try {
    const { category_id, low_stock, search } = req.query;
    const conditions = [];
    const params = [];

    if (category_id !== undefined && String(category_id).trim() !== '') {
      const catId = parsePositiveInt(category_id);
      if (!catId) {
        return res.status(400).json({ error: 'Parametrul category_id este invalid.' });
      }
      conditions.push('i.id_categorie = ?');
      params.push(catId);
    }

    if (low_stock === 'true' || low_stock === '1') {
      conditions.push('i.cantitate <= i.limita_alerta');
    }

    if (typeof search === 'string' && search.trim()) {
      conditions.push('(i.nume_piesa LIKE ? OR c.nume LIKE ?)');
      const pattern = `%${search.trim()}%`;
      params.push(pattern, pattern);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const parts = await all(
      `SELECT
        i.id,
        i.nume_piesa,
        i.id_categorie,
        c.nume AS categorie,
        i.cantitate,
        i.limita_alerta,
        CASE WHEN i.cantitate <= i.limita_alerta THEN 1 ELSE 0 END AS stoc_redus,
        i.updated_at
       FROM Inventory i
       JOIN Categorii c ON c.id = i.id_categorie
       ${whereClause}
       ORDER BY i.id DESC`,
      params
    );

    return res.status(200).json(parts);
  } catch (err) {
    next(err);
  }
});

// GET /api/inventory/:id (angajat, admin)
router.get('/:id', verifyToken, requireRole('angajat', 'admin'), async (req, res, next) => {
  try {
    const partId = parsePositiveInt(req.params.id);
    if (!partId) {
      return res.status(400).json({ error: 'ID piesă invalid.' });
    }

    const part = await get(
      `SELECT
        i.id,
        i.nume_piesa,
        i.id_categorie,
        c.nume AS categorie,
        i.cantitate,
        i.limita_alerta,
        CASE WHEN i.cantitate <= i.limita_alerta THEN 1 ELSE 0 END AS stoc_redus,
        i.updated_at
       FROM Inventory i
       JOIN Categorii c ON c.id = i.id_categorie
       WHERE i.id = ?`,
      [partId]
    );

    if (!part) {
      return res.status(404).json({ error: 'Piesa nu a fost găsită.' });
    }

    return res.status(200).json(part);
  } catch (err) {
    next(err);
  }
});

// POST /api/inventory (admin)
router.post('/', verifyToken, requireRole('admin'), async (req, res, next) => {
  try {
    const { nume_piesa, id_categorie, cantitate, limita_alerta } = req.body || {};

    if (typeof nume_piesa !== 'string' || !nume_piesa.trim()) {
      return res.status(400).json({ error: 'Numele piesei este obligatoriu.' });
    }

    const catId = parsePositiveInt(id_categorie);
    if (!catId) {
      return res.status(400).json({ error: 'ID-ul categoriei este invalid.' });
    }

    const qty = parseNonNegativeInt(cantitate);
    if (qty === null) {
      return res.status(400).json({ error: 'Cantitatea trebuie să fie un număr întreg >= 0.' });
    }

    const alertLimit = limita_alerta === undefined ? 2 : parseNonNegativeInt(limita_alerta);
    if (alertLimit === null) {
      return res.status(400).json({ error: 'Limita de alertă trebuie să fie un număr întreg >= 0.' });
    }

    const category = await get('SELECT id FROM Categorii WHERE id = ?', [catId]);
    if (!category) {
      return res.status(404).json({ error: 'Categoria specificată nu există.' });
    }

    const result = await run(
      `INSERT INTO Inventory (nume_piesa, id_categorie, cantitate, limita_alerta)
       VALUES (?, ?, ?, ?)`,
      [nume_piesa.trim(), catId, qty, alertLimit]
    );

    const created = await get(
      `SELECT
        i.id,
        i.nume_piesa,
        i.id_categorie,
        c.nume AS categorie,
        i.cantitate,
        i.limita_alerta,
        CASE WHEN i.cantitate <= i.limita_alerta THEN 1 ELSE 0 END AS stoc_redus,
        i.updated_at
       FROM Inventory i
       JOIN Categorii c ON c.id = i.id_categorie
       WHERE i.id = ?`,
      [result.id]
    );

    return res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

// PUT /api/inventory/:id (admin)
router.put('/:id', verifyToken, requireRole('admin'), async (req, res, next) => {
  try {
    const partId = parsePositiveInt(req.params.id);
    if (!partId) {
      return res.status(400).json({ error: 'ID piesă invalid.' });
    }

    const existing = await get('SELECT * FROM Inventory WHERE id = ?', [partId]);
    if (!existing) {
      return res.status(404).json({ error: 'Piesa nu a fost găsită.' });
    }

    const { nume_piesa, id_categorie, cantitate, limita_alerta } = req.body || {};

    const updatedName =
      nume_piesa !== undefined ? (typeof nume_piesa === 'string' ? nume_piesa.trim() : '') : existing.nume_piesa;
    if (!updatedName) {
      return res.status(400).json({ error: 'Numele piesei nu poate fi gol.' });
    }

    const updatedCatId = id_categorie !== undefined ? parsePositiveInt(id_categorie) : existing.id_categorie;
    if (!updatedCatId) {
      return res.status(400).json({ error: 'ID-ul categoriei este invalid.' });
    }

    const category = await get('SELECT id FROM Categorii WHERE id = ?', [updatedCatId]);
    if (!category) {
      return res.status(404).json({ error: 'Categoria specificată nu există.' });
    }

    const updatedQty = cantitate !== undefined ? parseNonNegativeInt(cantitate) : existing.cantitate;
    if (updatedQty === null) {
      return res.status(400).json({ error: 'Cantitatea trebuie să fie un număr întreg >= 0.' });
    }

    const updatedLimit =
      limita_alerta !== undefined ? parseNonNegativeInt(limita_alerta) : existing.limita_alerta;
    if (updatedLimit === null) {
      return res.status(400).json({ error: 'Limita de alertă trebuie să fie un număr întreg >= 0.' });
    }

    await run(
      `UPDATE Inventory
       SET nume_piesa = ?, id_categorie = ?, cantitate = ?, limita_alerta = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [updatedName, updatedCatId, updatedQty, updatedLimit, partId]
    );

    const updated = await get(
      `SELECT
        i.id,
        i.nume_piesa,
        i.id_categorie,
        c.nume AS categorie,
        i.cantitate,
        i.limita_alerta,
        CASE WHEN i.cantitate <= i.limita_alerta THEN 1 ELSE 0 END AS stoc_redus,
        i.updated_at
       FROM Inventory i
       JOIN Categorii c ON c.id = i.id_categorie
       WHERE i.id = ?`,
      [partId]
    );

    return res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/inventory/:id (admin)
router.delete('/:id', verifyToken, requireRole('admin'), async (req, res, next) => {
  try {
    const partId = parsePositiveInt(req.params.id);
    if (!partId) {
      return res.status(400).json({ error: 'ID piesă invalid.' });
    }

    const existing = await get('SELECT id FROM Inventory WHERE id = ?', [partId]);
    if (!existing) {
      return res.status(404).json({ error: 'Piesa nu a fost găsită.' });
    }

    const usedInOrder = await get('SELECT id FROM Order_Parts WHERE part_id = ? LIMIT 1', [partId]);
    if (usedInOrder) {
      return res.status(409).json({
        error: 'Piesa nu poate fi ștearsă deoarece a fost utilizată pe o comandă.',
      });
    }

    await run('DELETE FROM Inventory WHERE id = ?', [partId]);
    return res.status(200).json({ message: 'Piesa a fost ștearsă din inventar.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
