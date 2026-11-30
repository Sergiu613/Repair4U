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

function parsePositiveInt(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    return null;
  }
  return num;
}

function normalizePhone(phone) {
  return String(phone).replace(/[\s\-()]/g, '').trim();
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
      tip_dispozitiv,
      marca,
      model,
      descriere_problema,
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

    const initialStatus = 'Primită';

    const result = await run(
      `INSERT INTO Orders (
        nume_client,
        telefon_client,
        tip_dispozitiv,
        marca,
        model,
        descriere_problema,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        nume_client.trim(),
        telefon_client.trim(),
        tip_dispozitiv.trim(),
        marca.trim(),
        model.trim(),
        descriere_problema.trim(),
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
    return res.status(200).json(orders);
  } catch (err) {
    next(err);
  }
});

// POST /api/orders/claim (client)
router.post('/claim', verifyToken, requireRole('client'), async (req, res, next) => {
  try {
    const { order_id, telefon } = req.body || {};

    const orderId = parsePositiveInt(order_id);
    if (!orderId) {
      return res.status(400).json({ error: 'ID-ul comenzii (order_id) este invalid.' });
    }

    if (typeof telefon !== 'string' || !telefon.trim()) {
      return res.status(400).json({ error: 'Numărul de telefon este obligatoriu.' });
    }

    const order = await get('SELECT * FROM Orders WHERE id = ?', [orderId]);
    if (!order) {
      return res.status(404).json({ error: 'Comanda nu a fost găsită.' });
    }

    if (normalizePhone(order.telefon_client) !== normalizePhone(telefon)) {
      return res.status(400).json({
        error: 'Numărul de telefon nu corespunde cu cel al comenzii.',
      });
    }

    if (order.id_client !== null && order.id_client !== req.user.id) {
      return res.status(409).json({
        error: 'Această comandă este deja asociată altui cont.',
      });
    }

    if (order.id_client === req.user.id) {
      return res.status(200).json({
        message: 'Comanda este deja asociată contului tău.',
        order,
      });
    }

    await run(
      'UPDATE Orders SET id_client = ?, udata = CURRENT_TIMESTAMP WHERE id = ?',
      [req.user.id, orderId]
    );

    const updatedOrder = await get('SELECT * FROM Orders WHERE id = ?', [orderId]);

    return res.status(200).json({
      message: 'Comanda a fost asociată contului tău.',
      order: updatedOrder,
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

    return res.status(200).json({ ...order, history });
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

module.exports = router;
