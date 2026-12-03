const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');

const dbPath = process.env.DB_PATH || path.join(__dirname, 'repair4u.sqlite');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Eroare la conectarea la baza de date SQLite:', err.message);
  } else {
    console.log('Conectat la baza de date SQLite:', dbPath);
  }
});

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) {
        return reject(err);
      }
      resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) {
        return reject(err);
      }
      resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) {
        return reject(err);
      }
      resolve(rows);
    });
  });
}

async function initDatabase() {
  await run('PRAGMA foreign_keys = ON');

  await run(`
    CREATE TABLE IF NOT EXISTS Users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nume TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      parola TEXT NOT NULL,
      rol TEXT NOT NULL CHECK(rol IN ('admin', 'angajat', 'client')),
      activ INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS Orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      id_client INTEGER NULL REFERENCES Users(id),
      nume_client TEXT NOT NULL,
      telefon_client TEXT NOT NULL,
      email_client TEXT NULL,
      tip_dispozitiv TEXT NOT NULL,
      marca TEXT NOT NULL,
      model TEXT NOT NULL,
      descriere_problema TEXT NOT NULL,
      note_interne TEXT NULL,
      status TEXT NOT NULL DEFAULT 'Primită',
      data DATETIME DEFAULT CURRENT_TIMESTAMP,
      udata DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const orderColumns = await all('PRAGMA table_info(Orders)');
  const orderColumnNames = new Set(orderColumns.map((col) => col.name));

  if (!orderColumnNames.has('email_client')) {
    await run('ALTER TABLE Orders ADD COLUMN email_client TEXT');
  }

  if (!orderColumnNames.has('note_interne')) {
    await run('ALTER TABLE Orders ADD COLUMN note_interne TEXT');
  }

  await run(`
    CREATE TABLE IF NOT EXISTS Order_Status_History (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES Orders(id) ON DELETE CASCADE,
      status TEXT NOT NULL,
      modified_by INTEGER NULL REFERENCES Users(id),
      modified_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS Categorii (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nume TEXT NOT NULL UNIQUE
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS Inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nume_piesa TEXT NOT NULL,
      id_categorie INTEGER NOT NULL REFERENCES Categorii(id) ON DELETE RESTRICT,
      cantitate INTEGER NOT NULL DEFAULT 0 CHECK(cantitate >= 0),
      limita_alerta INTEGER NOT NULL DEFAULT 2 CHECK(limita_alerta >= 0),
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS Order_Parts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES Orders(id) ON DELETE CASCADE,
      part_id INTEGER NOT NULL REFERENCES Inventory(id) ON DELETE RESTRICT,
      cantitate INTEGER NOT NULL CHECK(cantitate > 0),
      added_by INTEGER NULL REFERENCES Users(id),
      added_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const countRow = await get('SELECT COUNT(*) AS count FROM Users');
  if (!countRow || countRow.count === 0) {
    const demoUsers = [
      {
        nume: 'Administrator Repair4U',
        email: 'admin@repair4u.ro',
        parola: 'Admin123!',
        rol: 'admin',
        activ: 1,
      },
      {
        nume: 'Angajat Repair4U',
        email: 'angajat@repair4u.ro',
        parola: 'Angajat123!',
        rol: 'angajat',
        activ: 1,
      },
      {
        nume: 'Client Demo',
        email: 'client@repair4u.ro',
        parola: 'Client123!',
        rol: 'client',
        activ: 1,
      },
    ];

    for (const user of demoUsers) {
      const hashedPassword = await bcrypt.hash(user.parola, 10);
      await run(
        'INSERT INTO Users (nume, email, parola, rol, activ) VALUES (?, ?, ?, ?, ?)',
        [user.nume, user.email, hashedPassword, user.rol, user.activ]
      );
    }

    console.log('Conturile demo inițiale au fost create în tabelul Users.');
  }
}

module.exports = {
  db,
  run,
  get,
  all,
  initDatabase,
};
