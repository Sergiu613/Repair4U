const bcrypt = require('bcryptjs');
const { db, run, get, all, initDatabase } = require('./database');

const DEMO_USERS = [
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

function closeDb() {
  return new Promise((resolve, reject) => {
    db.close((err) => {
      if (err) {
        return reject(err);
      }
      resolve();
    });
  });
}

async function ensureDemoUsers() {
  let createdCount = 0;

  for (const user of DEMO_USERS) {
    const existing = await get('SELECT id FROM Users WHERE email = ?', [user.email]);
    if (!existing) {
      const hashedPassword = await bcrypt.hash(user.parola, 10);
      await run(
        'INSERT INTO Users (nume, email, parola, rol, activ) VALUES (?, ?, ?, ?, ?)',
        [user.nume, user.email, hashedPassword, user.rol, user.activ]
      );
      createdCount += 1;
    }
  }

  if (createdCount > 0) {
    console.log(`Au fost adăugate ${createdCount} conturi demo lipsă în tabelul Users.`);
  } else {
    console.log('Conturile demo există deja în tabelul Users.');
  }
}

async function seedOrders() {
  const countRow = await get('SELECT COUNT(*) AS count FROM Orders');
  const existingOrdersCount = countRow ? countRow.count : 0;

  if (existingOrdersCount > 0) {
    console.log(
      `Baza de date conține deja ${existingOrdersCount} comenzi. Nu au fost inserate duplicate.`
    );
    return;
  }

  const employee = await get('SELECT id FROM Users WHERE email = ?', ['angajat@repair4u.ro']);
  const client = await get('SELECT id, nume FROM Users WHERE email = ?', ['client@repair4u.ro']);

  if (!employee || !client) {
    throw new Error('Conturile demo necesare (angajat / client) nu au fost găsite.');
  }

  const demoOrders = [
    {
      id_client: client.id,
      nume_client: client.nume,
      telefon_client: '0744100200',
      email_client: 'client@repair4u.ro',
      tip_dispozitiv: 'Telefon',
      marca: 'Apple',
      model: 'iPhone 13',
      descriere_problema:
        'Ecran spart în urma căzăturii și zonă tactilă nefuncțională în partea inferioară.',
      note_interne:
        'Display OLED OEM rezervat din stoc; de verificat Face ID și True Tone după montaj.',
      status: 'În reparație',
      history: ['Primită', 'În diagnosticare', 'În reparație'],
    },
    {
      id_client: client.id,
      nume_client: client.nume,
      telefon_client: '0744100200',
      email_client: 'client@repair4u.ro',
      tip_dispozitiv: 'Laptop',
      marca: 'Dell',
      model: 'XPS 13 9310',
      descriere_problema:
        'Bateria se descarcă rapid (sub 20 minute) și laptopul se supraîncălzește în sarcină.',
      note_interne:
        'Baterie înlocuită și pastă termoconductoare schimbată; test de stres 45 min fără throttling.',
      status: 'Finalizată',
      history: ['Primită', 'În diagnosticare', 'În reparație', 'Finalizată'],
    },
    {
      id_client: null,
      nume_client: 'Andrei Popescu',
      telefon_client: '0740111222',
      email_client: 'andrei.popescu@email.ro',
      tip_dispozitiv: 'Telefon',
      marca: 'Samsung',
      model: 'Galaxy S23',
      descriere_problema:
        'Portul USB-C încarcă intermitent și cablul nu face contact ferm.',
      note_interne: null,
      status: 'Primită',
      history: ['Primită'],
    },
    {
      id_client: null,
      nume_client: 'Elena Marinescu',
      telefon_client: '0755222333',
      email_client: 'elena.marinescu@email.ro',
      tip_dispozitiv: 'Laptop',
      marca: 'Lenovo',
      model: 'ThinkPad X1 Carbon',
      descriere_problema:
        'Nu mai pornește după actualizarea de BIOS; LED-ul de alimentare clipește continuu.',
      note_interne:
        'Posibil BIOS corupt; verificăm alimentarea pe placa de bază înainte de reprogramarea chip-ului SPI.',
      status: 'În diagnosticare',
      history: ['Primită', 'În diagnosticare'],
    },
    {
      id_client: null,
      nume_client: 'Mihai Dumitrescu',
      telefon_client: '0722333444',
      email_client: null,
      tip_dispozitiv: 'Calculator',
      marca: 'ASUS',
      model: 'ROG Strix G15',
      descriere_problema:
        'Ventilatorul sistemului de răcire produce zgomot puternic și necesită înlocuire.',
      note_interne:
        'Comandat ventilator compatibil la furnizor; termen estimat de livrare 2 zile lucrătoare.',
      status: 'În așteptare piese',
      history: ['Primită', 'În diagnosticare', 'În așteptare piese'],
    },
  ];

  let totalHistoryEntries = 0;

  for (const order of demoOrders) {
    const result = await run(
      `INSERT INTO Orders (
        id_client,
        nume_client,
        telefon_client,
        email_client,
        tip_dispozitiv,
        marca,
        model,
        descriere_problema,
        note_interne,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        order.id_client,
        order.nume_client,
        order.telefon_client,
        order.email_client,
        order.tip_dispozitiv,
        order.marca,
        order.model,
        order.descriere_problema,
        order.note_interne,
        order.status,
      ]
    );

    for (const stepStatus of order.history) {
      await run(
        'INSERT INTO Order_Status_History (order_id, status, modified_by) VALUES (?, ?, ?)',
        [result.id, stepStatus, employee.id]
      );
      totalHistoryEntries += 1;
    }
  }

  console.log(
    `Au fost inserate ${demoOrders.length} comenzi demo și ${totalHistoryEntries} intrări în Order_Status_History.`
  );
}

async function seedInventory() {
  const catCountRow = await get('SELECT COUNT(*) AS count FROM Categorii');
  const existingCategories = catCountRow ? catCountRow.count : 0;

  const demoCategories = ['Display', 'Baterii', 'Porturi și Conectori', 'Răcire'];
  const categoryIds = {};

  if (existingCategories === 0) {
    for (const nume of demoCategories) {
      const result = await run('INSERT INTO Categorii (nume) VALUES (?)', [nume]);
      categoryIds[nume] = result.id;
    }
    console.log(`Au fost inserate ${demoCategories.length} categorii demo în tabelul Categorii.`);
  } else {
    const rows = await all('SELECT id, nume FROM Categorii');
    for (const row of rows) {
      categoryIds[row.nume] = row.id;
    }
    console.log(
      `Baza de date conține deja ${existingCategories} categorii. Nu au fost inserate duplicate.`
    );
  }

  const invCountRow = await get('SELECT COUNT(*) AS count FROM Inventory');
  const existingParts = invCountRow ? invCountRow.count : 0;

  if (existingParts > 0) {
    console.log(
      `Baza de date conține deja ${existingParts} piese în inventar. Nu au fost inserate duplicate.`
    );
    return;
  }

  const demoParts = [
    {
      nume_piesa: 'Display OLED iPhone 13',
      categorie: 'Display',
      cantitate: 5,
      limita_alerta: 2,
    },
    {
      nume_piesa: 'Baterie Dell XPS 13 9310',
      categorie: 'Baterii',
      cantitate: 2,
      limita_alerta: 2, // stoc redus
    },
    {
      nume_piesa: 'Port USB-C Samsung Galaxy S23',
      categorie: 'Porturi și Conectori',
      cantitate: 8,
      limita_alerta: 3,
    },
    {
      nume_piesa: 'Ventilator ASUS ROG Strix G15',
      categorie: 'Răcire',
      cantitate: 1,
      limita_alerta: 2, // stoc redus
    },
    {
      nume_piesa: 'Pastă termoconductoare Arctic MX-6',
      categorie: 'Răcire',
      cantitate: 10,
      limita_alerta: 3,
    },
  ];

  let insertedParts = 0;
  for (const part of demoParts) {
    const catId = categoryIds[part.categorie];
    if (!catId) continue;

    await run(
      'INSERT INTO Inventory (nume_piesa, id_categorie, cantitate, limita_alerta) VALUES (?, ?, ?, ?)',
      [part.nume_piesa, catId, part.cantitate, part.limita_alerta]
    );
    insertedParts += 1;
  }

  console.log(`Au fost inserate ${insertedParts} piese demo în tabelul Inventory.`);
}

async function printSummary() {
  const unclaimedOrders = await all(
    'SELECT id, telefon_client, marca, model, status FROM Orders WHERE id_client IS NULL ORDER BY id ASC'
  );
  const lowStockParts = await all(
    'SELECT id, nume_piesa, cantitate, limita_alerta FROM Inventory WHERE cantitate <= limita_alerta ORDER BY id ASC'
  );

  console.log('\n=== Rezumat Seed Repair4U ===');
  console.log('Conturi demo:');
  for (const u of DEMO_USERS) {
    console.log(`  - [${u.rol}] ${u.email} / ${u.parola}`);
  }

  if (unclaimedOrders.length > 0) {
    const sample = unclaimedOrders[0];
    console.log(
      `Comandă neasociată pentru testare claim: ID=${sample.id}, telefon=${sample.telefon_client} (${sample.marca} ${sample.model} - ${sample.status})`
    );
    if (unclaimedOrders.length > 1) {
      console.log('Alte comenzi neasociate disponibile:');
      for (const o of unclaimedOrders.slice(1)) {
        console.log(
          `  - ID=${o.id}, telefon=${o.telefon_client} (${o.marca} ${o.model} - ${o.status})`
        );
      }
    }
  } else {
    console.log('Nu există comenzi neasociate disponibile momentan.');
  }

  if (lowStockParts.length > 0) {
    console.log('Piese cu stoc redus (pentru demo ?low_stock=true):');
    for (const p of lowStockParts) {
      console.log(
        `  - ID=${p.id}: ${p.nume_piesa} (stoc: ${p.cantitate}, limită alertă: ${p.limita_alerta})`
      );
    }
  }
  console.log('=============================\n');
}

async function main() {
  try {
    await initDatabase();
    await ensureDemoUsers();
    await seedOrders();
    await seedInventory();
    await printSummary();
    await closeDb();
    process.exit(0);
  } catch (err) {
    console.error('Eroare la rularea scriptului de seed:', err);
    try {
      await closeDb();
    } catch (_) {}
    process.exit(1);
  }
}

main();
