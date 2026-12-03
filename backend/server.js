const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const { initDatabase } = require('./db/database');
const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const ordersRoutes = require('./routes/orders');
const inventoryRoutes = require('./routes/inventory');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Rută verificare stare server
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'Repair4U Backend API',
    timestamp: new Date().toISOString(),
  });
});

// Montare rute module
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/inventory', inventoryRoutes);

// Rută 404 pentru endpoint-uri inexistente
app.use((req, res) => {
  res.status(404).json({
    error: `Ruta ${req.method} ${req.originalUrl} nu a fost găsită.`,
  });
});

// Middleware global de tratare a erorilor
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Corpul cererii JSON este invalid.',
    });
  }

  console.error('Eroare neprevăzută pe server:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Eroare internă de server.',
  });
});

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Serverul Repair4U rulează pe http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Eroare la inițializarea bazei de date:', err);
    process.exit(1);
  });
