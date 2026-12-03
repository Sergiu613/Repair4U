const express = require('express');
const { run, get, all } = require('../db/database');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

const VALID_STATUSES = [
  'Primită',
  'În diagnosticare',
  'În așteptare piese',
  'În reparație',
  'Finalizată',
  'Predată',
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parsePositiveInt(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    return null;
  }
  return num;
}

function normalizePhone(phone) {
  return String(phone).replace(/\s+/g, '');
}

function stripInternalNotes(order) {
  if (!order) {
    return order;
  }
  const { note_interne, ...clientOrder } = order;
  return clientOrder;
}

async function getOrderHistory(orderId) {
  return all(
    `SELECT h.id, h.order_id, h.status, h.modified_by, u.nume AS modified_by_nume, h.modified_at
     FROM Order_Status_History h
     LEFT JOIN Users u ON u.id = h.modified_by
     WHERE h.order_id = ?
     ORDER BY h.modified_at ASC, h.id ASC`,
    [orderId]
  );
}

// POST /api/orders (angajat, admin)
router.post('/', verifyToken, requireRole('angajat', 'admin'), async (req, res, next) => {
  try {
    const {
      nume_client,
      telefon_client,
      email_client,
      tip_dispozitiv,
      marca,
      model,
      descriere_problema,
      note_interne,
    } = req.body || {};

    const requiredFields = {
      nume_client,
      telefon_client,
      tip_dispozitiv,
      marca,
      model,
      descriere_problema,
    };

    for (const [field, value] of Object.entries(requiredFields)) {
      if (typeof value !== 'string' || !value.trim()) {
        return res.status(400).json({
          error: `Câmpul '${field}' este obligatoriu.`,
        });
      }
    }

    let normalizedEmail = null;
    if (email_client !== undefined && email_client !== null) {
      if (typeof email_client !== 'string') {
        return res.status(400).json({
          error: 'Adresa de email a clientului nu este validă.',
        });
      }
      const trimmedEmail = email_client.trim();
      if (trimmedEmail !== '') {
        if (!EMAIL_REGEX.test(trimmedEmail)) {
          return res.status(400).json({
            error: 'Adresa de email a clientului nu este validă.',
          });
        }
        normalizedEmail = trimmedEmail.toLowerCase();
      }
    }

    let normalizedNotes = null;
    if (note_interne !== undefined && note_interne !== null) {
      if (typeof note_interne !== 'string') {
        return res.status(400).json({
          error: "Câmpul 'note_interne' trebuie să fie de tip text.",
        });
      }
      const trimmedNotes = note_interne.trim();
      if (trimmedNotes !== '') {
        normalizedNotes = trimmedNotes;
      }
    }

    const initialStatus = 'Primită';

    const result = await run(
      `INSERT INTO Orders (
        nume_client,
        telefon_client,
        email_client,
        tip_dispozitiv,
        marca,
        model,
        descriere_problema,
        note_interne,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        nume_client.trim(),
        telefon_client.trim(),
        normalizedEmail,
        tip_dispozitiv.trim(),
        marca.trim(),
        model.trim(),
        descriere_problema.trim(),
        normalizedNotes,
        initialStatus,
      ]
    );

    await run(
      'INSERT INTO Order_Status_History (order_id, status, modified_by) VALUES (?, ?, ?)',
      [result.id, initialStatus, req.user.id]
    );

    const createdOrder = await get('SELECT * FROM Orders WHERE id = ?', [result.id]);
    const history = await getOrderHistory(result.id);

    return res.status(201).json({ ...createdOrder, history });
  } catch (err) {
    next(err);
  }
});

// GET /api/orders (angajat, admin)
router.get('/', verifyToken, requireRole('angajat', 'admin'), async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const conditions = [];
    const params = [];

    if (typeof status === 'string' && status.trim()) {
      conditions.push('status = ?');
      params.push(status.trim());
    }

    if (typeof search === 'string' && search.trim()) {
      const pattern = `%${search.trim()}%`;
      conditions.push(`(
        CAST(id AS TEXT) LIKE ? OR
        nume_client LIKE ? OR
        telefon_client LIKE ? OR
        tip_dispozitiv LIKE ? OR
        marca LIKE ? OR
        model LIKE ? OR
        descriere_problema LIKE ?
      )`);
      params.push(pattern, pattern, pattern, pattern, pattern, pattern, pattern);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const orders = await all(
      `SELECT * FROM Orders ${whereClause} ORDER BY id DESC`,
      params
    );

    return res.status(200).json(orders);
  } catch (err) {
    next(err);
  }
});

// GET /api/orders/my (client)
router.get('/my', verifyToken, requireRole('client'), async (req, res, next) => {
  try {
    const orders = await all(
      'SELECT * FROM Orders WHERE id_client = ? ORDER BY id DESC',
      [req.user.id]
    );
    return res.status(200).json(orders.map(stripInternalNotes));
  } catch (err) {
    next(err);
  }
});

// POST /api/orders/claim (client)
router.post('/claim', verifyToken, requireRole('client'), async (req, res, next) => {
  try {
    const { order_id, telefon } = req.body || {};

    if (
      order_id === undefined ||
      order_id === null ||
      String(order_id).trim() === '' ||
      typeof telefon !== 'string' ||
      !telefon.trim()
    ) {
      return res.status(400).json({
        error: 'ID-ul comenzii și numărul de telefon sunt obligatorii.',
      });
    }

    const claimError = 'ID-ul comenzii sau telefonul nu corespund.';
    const orderId = parsePositiveInt(order_id);
    if (!orderId) {
      return res.status(400).json({ error: claimError });
    }

    const order = await get('SELECT * FROM Orders WHERE id = ?', [orderId]);
    if (
      !order ||
      normalizePhone(order.telefon_client) !== normalizePhone(telefon) ||
      (order.id_client !== null && order.id_client !== req.user.id)
    ) {
      return res.status(400).json({ error: claimError });
    }

    if (order.id_client === req.user.id) {
      return res.status(200).json({
        message: 'Comanda este deja asociată contului tău.',
        order: stripInternalNotes(order),
      });
    }

    await run(
      'UPDATE Orders SET id_client = ?, udata = CURRENT_TIMESTAMP WHERE id = ?',
      [req.user.id, orderId]
    );

    const updatedOrder = await get('SELECT * FROM Orders WHERE id = ?', [orderId]);

    return res.status(200).json({
      message: 'Comanda a fost asociată contului tău.',
      order: stripInternalNotes(updatedOrder),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/orders/:id (verifyToken)
router.get('/:id', verifyToken, async (req, res, next) => {
  try {
    const orderId = parsePositiveInt(req.params.id);
    if (!orderId) {
      return res.status(400).json({ error: 'ID comandă invalid.' });
    }

    const order = await get('SELECT * FROM Orders WHERE id = ?', [orderId]);
    if (!order) {
      return res.status(404).json({ error: 'Comanda nu a fost găsită.' });
    }

    if (req.user.rol === 'client' && order.id_client !== req.user.id) {
      return res.status(403).json({
        error: 'Nu ai permisiunea să vizualizezi această comandă.',
      });
    }

    const history = await getOrderHistory(orderId);
    const responseOrder = req.user.rol === 'client' ? stripInternalNotes(order) : order;

    return res.status(200).json({ ...responseOrder, history });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/orders/:id/notes (angajat, admin)
router.patch('/:id/notes', verifyToken, requireRole('angajat', 'admin'), async (req, res, next) => {
  try {
    const orderId = parsePositiveInt(req.params.id);
    if (!orderId) {
      return res.status(400).json({ error: 'ID comandă invalid.' });
    }

    if (!req.body || !Object.prototype.hasOwnProperty.call(req.body, 'note_interne')) {
      return res.status(400).json({ error: "Câmpul 'note_interne' este obligatoriu." });
    }

    const { note_interne } = req.body;
    let normalizedNotes = null;
    if (note_interne !== null) {
      if (typeof note_interne !== 'string') {
        return res.status(400).json({
          error: "Câmpul 'note_interne' trebuie să fie de tip text sau null.",
        });
      }
      const trimmedNotes = note_interne.trim();
      normalizedNotes = trimmedNotes === '' ? null : trimmedNotes;
    }

    const existingOrder = await get('SELECT * FROM Orders WHERE id = ?', [orderId]);
    if (!existingOrder) {
      return res.status(404).json({ error: 'Comanda nu a fost găsită.' });
    }

    await run(
      'UPDATE Orders SET note_interne = ?, udata = CURRENT_TIMESTAMP WHERE id = ?',
      [normalizedNotes, orderId]
    );

    const updatedOrder = await get('SELECT * FROM Orders WHERE id = ?', [orderId]);

    return res.status(200).json(updatedOrder);
  } catch (err) {
    next(err);
  }
});

// PUT /api/orders/:id/status (angajat, admin)
router.put('/:id/status', verifyToken, requireRole('angajat', 'admin'), async (req, res, next) => {
  try {
    const orderId = parsePositiveInt(req.params.id);
    if (!orderId) {
      return res.status(400).json({ error: 'ID comandă invalid.' });
    }

    const { status } = req.body || {};
    if (typeof status !== 'string' || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        error: `Status invalid. Statusuri permise: ${VALID_STATUSES.join(', ')}.`,
      });
    }

    const existingOrder = await get('SELECT * FROM Orders WHERE id = ?', [orderId]);
    if (!existingOrder) {
      return res.status(404).json({ error: 'Comanda nu a fost găsită.' });
    }

    await run(
      'UPDATE Orders SET status = ?, udata = CURRENT_TIMESTAMP WHERE id = ?',
      [status, orderId]
    );

    await run(
      'INSERT INTO Order_Status_History (order_id, status, modified_by) VALUES (?, ?, ?)',
      [orderId, status, req.user.id]
    );

    const updatedOrder = await get('SELECT * FROM Orders WHERE id = ?', [orderId]);
    const history = await getOrderHistory(orderId);

    return res.status(200).json({ ...updatedOrder, history });
  } catch (err) {
    next(err);
  }
});

// GET /api/orders/:id/parts (angajat, admin)
router.get('/:id/parts', verifyToken, requireRole('angajat', 'admin'), async (req, res, next) => {
  try {
    const orderId = parsePositiveInt(req.params.id);
    if (!orderId) {
      return res.status(400).json({ error: 'ID comandă invalid.' });
    }

    const order = await get('SELECT id FROM Orders WHERE id = ?', [orderId]);
    if (!order) {
      return res.status(404).json({ error: 'Comanda nu a fost găsită.' });
    }

    const parts = await all(
      `SELECT
        op.id,
        op.order_id,
        op.part_id,
        i.nume_piesa,
        op.cantitate,
        op.added_by,
        u.nume AS added_by_nume,
        op.added_at
       FROM Order_Parts op
       JOIN Inventory i ON i.id = op.part_id
       LEFT JOIN Users u ON u.id = op.added_by
       WHERE op.order_id = ?
       ORDER BY op.added_at DESC`,
      [orderId]
    );

    return res.status(200).json(parts);
  } catch (err) {
    next(err);
  }
});

// POST /api/orders/:id/parts (angajat, admin)
router.post('/:id/parts', verifyToken, requireRole('angajat', 'admin'), async (req, res, next) => {
  try {
    const orderId = parsePositiveInt(req.params.id);
    if (!orderId) {
      return res.status(400).json({ error: 'ID comandă invalid.' });
    }

    const { part_id, cantitate } = req.body || {};
    const partId = parsePositiveInt(part_id);
    const qty = parsePositiveInt(cantitate);

    if (!partId || !qty) {
      return res.status(400).json({
        error: 'Câmpurile part_id și cantitate (număr întreg > 0) sunt obligatorii.',
      });
    }

    const order = await get('SELECT id FROM Orders WHERE id = ?', [orderId]);
    if (!order) {
      return res.status(404).json({ error: 'Comanda nu a fost găsită.' });
    }

    const part = await get('SELECT * FROM Inventory WHERE id = ?', [partId]);
    if (!part) {
      return res.status(404).json({ error: 'Piesa nu a fost găsită în inventar.' });
    }

    if (part.cantitate < qty) {
      return res.status(400).json({
        error: `Stoc insuficient. Disponibil: ${part.cantitate} buc.`,
      });
    }

    await run(
      'UPDATE Inventory SET cantitate = cantitate - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [qty, partId]
    );

    const result = await run(
      'INSERT INTO Order_Parts (order_id, part_id, cantitate, added_by) VALUES (?, ?, ?, ?)',
      [orderId, partId, qty, req.user.id]
    );

    const updatedPart = await get('SELECT cantitate, limita_alerta FROM Inventory WHERE id = ?', [partId]);

    return res.status(201).json({
      id: result.id,
      order_id: orderId,
      part_id: partId,
      nume_piesa: part.nume_piesa,
      cantitate_folosita: qty,
      stoc_ramas: updatedPart.cantitate,
      stoc_redus: updatedPart.cantitate <= updatedPart.limita_alerta ? 1 : 0,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
