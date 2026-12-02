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
      tip_dispozitiv: 'Telefon',
      marca: 'Apple',
      model: 'iPhone 13',
      descriere_problema:
        'Ecran spart în urma căzăturii și zonă tactilă nefuncțională în partea inferioară.',
      status: 'În reparație',
      history: ['Primită', 'În diagnosticare', 'În reparație'],
    },
    {
      id_client: client.id,
      nume_client: client.nume,
      telefon_client: '0744100200',
      tip_dispozitiv: 'Laptop',
      marca: 'Dell',
      model: 'XPS 13 9310',
      descriere_problema:
        'Bateria se descarcă rapid (sub 20 minute) și laptopul se supraîncălzește în sarcină.',
      status: 'Finalizată',
      history: ['Primită', 'În diagnosticare', 'În reparație', 'Finalizată'],
    },
    {
      id_client: null,
      nume_client: 'Andrei Popescu',
      telefon_client: '0740111222',
      tip_dispozitiv: 'Telefon',
      marca: 'Samsung',
      model: 'Galaxy S23',
      descriere_problema:
        'Portul USB-C încarcă intermitent și cablul nu face contact ferm.',
      status: 'Primită',
      history: ['Primită'],
    },
    {
      id_client: null,
      nume_client: 'Elena Marinescu',
      telefon_client: '0755222333',
      tip_dispozitiv: 'Laptop',
      marca: 'Lenovo',
      model: 'ThinkPad X1 Carbon',
      descriere_problema:
        'Nu mai pornește după actualizarea de BIOS; LED-ul de alimentare clipește continuu.',
      status: 'În diagnosticare',
      history: ['Primită', 'În diagnosticare'],
    },
    {
      id_client: null,
      nume_client: 'Mihai Dumitrescu',
      telefon_client: '0722333444',
      tip_dispozitiv: 'Calculator',
      marca: 'ASUS',
      model: 'ROG Strix G15',
      descriere_problema:
        'Ventilatorul sistemului de răcire produce zgomot puternic și necesită înlocuire.',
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
        tip_dispozitiv,
        marca,
        model,
        descriere_problema,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        order.id_client,
        order.nume_client,
        order.telefon_client,
        order.tip_dispozitiv,
        order.marca,
        order.model,
        order.descriere_problema,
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

async function printSummary() {
  const unclaimedOrders = await all(
    'SELECT id, telefon_client, marca, model, status FROM Orders WHERE id_client IS NULL ORDER BY id ASC'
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
  console.log('=============================\n');
}

async function main() {
  try {
    await initDatabase();
    await ensureDemoUsers();
    await seedOrders();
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
