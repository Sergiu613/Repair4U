// Module incluse in Node.js, nu trebuie instalat nimic.
// test/before/after = runner-ul de teste, assert = verificarile.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
// spawn porneste serverul ca proces separat (ca "node server.js" in terminal).
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Serverul de test ruleaza pe alt port decat cel real (5000).
const PORT = 5099;
const API = `http://localhost:${PORT}/api`;
// Baza de date temporara, separata de cea reala. Date.now() face numele unic.
const DB_PATH = path.join(os.tmpdir(), `repair4u-test-${Date.now()}.sqlite`);

// Valori pastrate intre teste: procesul serverului, token-urile si comanda creata in T1.
let server;
let admin;
let angajat;
let orderId;

// Porneste server.js cu portul, baza de date si secretul JWT de test,
// apoi asteapta pana raspunde la /api/health (maximum 50 x 100 ms = 5 secunde).
async function startServer() {
  server = spawn(process.execPath, ['server.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, PORT: String(PORT), DB_PATH, JWT_SECRET: 'secret-pentru-teste' },
    stdio: 'ignore',
  });

  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(`${API}/health`);
      if (res.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('Serverul de test nu a pornit.');
}

// Opreste serverul si asteapta sa se inchida complet,
// ca baza de date sa fie eliberata inainte s-o stergem sau sa repornim.
function stopServer() {
  return new Promise((resolve) => {
    server.once('exit', resolve);
    server.kill();
  });
}

// Trimite o cerere catre API si intoarce { status, data }.
// token = utilizatorul logat, body = datele trimise ca JSON, raw = text trimis exact cum e.
async function request(method, url, { token, body, raw } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(API + url, { method, headers, body: raw ?? (body && JSON.stringify(body)) });
  return { status: res.status, data: await res.json().catch(() => null) };
}

// Face login si intoarce doar token-ul JWT.
async function login(email, parola) {
  const res = await request('POST', '/auth/login', { body: { email, parola } });
  return res.data?.token;
}

// Ruleaza o singura data, inaintea tuturor testelor:
// porneste serverul si logheaza conturile demo create automat la prima pornire.
before(async () => {
  await startServer();
  admin = await login('admin@repair4u.ro', 'Admin123!');
  angajat = await login('angajat@repair4u.ro', 'Angajat123!');
});

// Ruleaza o singura data, dupa toate testele: opreste serverul si sterge baza temporara.
after(async () => {
  await stopServer();
  fs.rmSync(DB_PATH, { force: true });
});

// Fiecare test e impartit in pasi (t.test). In terminal, fiecare pas reusit apare cu bifa,
// iar t.diagnostic(...) afiseaza sub el un rand de informatie (ℹ) cu ce a raspuns serverul.

// T1: angajatul creeaza comanda si ii schimba statusul, clientul o adauga in cont si o vede.
test('T1 fluxul complet al unei comenzi', async (t) => {
  let client;

  // Raspunsul trebuie sa fie 201 (creat), cu statusul initial "Primita".
  await t.test('angajatul creeaza comanda', async (t) => {
    const created = await request('POST', '/orders', {
      token: angajat,
      body: {
        nume_client: 'Cristina Popa',
        telefon_client: '0745 210 334',
        tip_dispozitiv: 'Smartphone',
        marca: 'Samsung',
        model: 'Galaxy S22',
        descriere_problema: 'Bateria se descarcă rapid.',
      },
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.status, 'Primită');
    orderId = created.data.id;
    t.diagnostic(`comanda #${orderId}, status "${created.data.status}"`);
  });

  // Schimbarea statusului se salveaza in istoric: "Primita" + "In reparatie" = 2 pasi.
  await t.test('angajatul schimba statusul', async (t) => {
    const updated = await request('PUT', `/orders/${orderId}/status`, {
      token: angajat,
      body: { status: 'În reparație' },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.history.length, 2);
    t.diagnostic(`istoric: ${updated.data.history.map((h) => h.status).join(' -> ')}`);
  });

  // Clientul isi face cont si adauga comanda cu telefonul scris fara spatii
  // (spatiile sunt ignorate la comparare).
  await t.test('clientul isi face cont si adauga comanda', async (t) => {
    const registered = await request('POST', '/auth/register', {
      body: { nume: 'Cristina Popa', email: 'cristina@example.com', parola: 'Parola123' },
    });
    client = registered.data.token;

    const claimed = await request('POST', '/orders/claim', {
      token: client,
      body: { order_id: orderId, telefon: '0745210334' },
    });
    assert.equal(claimed.status, 200);
    t.diagnostic(`raspuns ${claimed.status}: ${claimed.data.message}`);
  });

  // Comanda apare in "comenzile mele", cu statusul actual.
  await t.test('clientul vede comanda cu statusul actual', async (t) => {
    const myOrders = await request('GET', '/orders/my', { token: client });
    assert.equal(myOrders.data[0].id, orderId);
    assert.equal(myOrders.data[0].status, 'În reparație');
    t.diagnostic(`comanda #${myOrders.data[0].id}, status "${myOrders.data[0].status}"`);
  });
});

// T2: un alt client nu poate lua comanda si nu vede lista angajatilor.
test('T2 clientul nu poate lua comanda altcuiva', async (t) => {
  const registered = await request('POST', '/auth/register', {
    body: { nume: 'Alt client', email: 'alt.client@example.com', parola: 'Parola123' },
  });
  const otherClient = registered.data.token;

  // Telefon gresit si ID inexistent: ambele refuzate cu 400 si ACELASI mesaj,
  // ca sa nu se poata afla din raspuns daca un ID de comanda exista.
  await t.test('telefon gresit si ID inexistent primesc acelasi raspuns', async (t) => {
    const wrongPhone = await request('POST', '/orders/claim', {
      token: otherClient,
      body: { order_id: orderId, telefon: '0700000000' },
    });
    const missingOrder = await request('POST', '/orders/claim', {
      token: otherClient,
      body: { order_id: 99999, telefon: '0745210334' },
    });
    assert.equal(wrongPhone.status, 400);
    assert.equal(missingOrder.status, 400);
    assert.equal(wrongPhone.data.error, missingOrder.data.error);
    t.diagnostic(`raspuns ${wrongPhone.status}: ${wrongPhone.data.error}`);
  });

  // Lista tuturor comenzilor e doar pentru angajat si admin: clientul primeste 403.
  await t.test('clientul nu are acces la lista de comenzi', async (t) => {
    const allOrders = await request('GET', '/orders', { token: otherClient });
    assert.equal(allOrders.status, 403);
    t.diagnostic(`raspuns ${allOrders.status}: ${allOrders.data.error}`);
  });
});

// T3: stocul nu poate deveni negativ, scade la folosire si semnaleaza stocul redus.
test('T3 piesele folosite scad din stoc', async (t) => {
  let partId;

  // Adminul creeaza o categorie si o piesa cu 1 bucata in stoc si limita de alerta 2.
  await t.test('adminul adauga o piesa in inventar', async (t) => {
    const category = await request('POST', '/inventory/categories', {
      token: admin,
      body: { nume: 'Categorie de test' },
    });
    const part = await request('POST', '/inventory', {
      token: admin,
      body: { nume_piesa: 'Ventilator de test', id_categorie: category.data.id, cantitate: 1, limita_alerta: 2 },
    });
    assert.equal(part.status, 201);
    partId = part.data.id;
    t.diagnostic(`${part.data.nume_piesa}: stoc ${part.data.cantitate} buc., limita alerta ${part.data.limita_alerta} buc.`);
  });

  // 3 bucati, dar in stoc e doar una: refuzat cu 400.
  await t.test('cantitatea mai mare decat stocul e refuzata', async (t) => {
    const tooMany = await request('POST', `/orders/${orderId}/parts`, {
      token: angajat,
      body: { part_id: partId, cantitate: 3 },
    });
    assert.equal(tooMany.status, 400);
    t.diagnostic(`raspuns ${tooMany.status}: ${tooMany.data.error}`);
  });

  // 1 bucata: acceptat, iar in stoc raman 0.
  await t.test('piesa e adaugata pe comanda', async (t) => {
    const added = await request('POST', `/orders/${orderId}/parts`, {
      token: angajat,
      body: { part_id: partId, cantitate: 1 },
    });
    assert.equal(added.status, 201);
    assert.equal(added.data.stoc_ramas, 0);
    t.diagnostic(`folosita 1 buc., stoc ramas ${added.data.stoc_ramas} buc.`);
  });

  // In inventar, piesa are stocul 0 si e marcata cu stoc redus (stoc_redus = 1).
  await t.test('inventarul semnaleaza stocul redus', async (t) => {
    const inventory = await request('GET', '/inventory', { token: angajat });
    const usedPart = inventory.data.find((p) => p.id === partId);
    assert.equal(usedPart.cantitate, 0);
    assert.equal(usedPart.stoc_redus, 1);
    t.diagnostic(`stoc ${usedPart.cantitate} buc., stoc_redus = ${usedPart.stoc_redus}`);
  });
});

// T5: dupa dezactivare, contul nu mai are acces, nici cu token-ul pe care il avea deja.
test('T5 un cont dezactivat pierde accesul', async (t) => {
  let userId;
  let oldToken;

  // Adminul creeaza un angajat, iar acesta se logheaza; pastram token-ul lui.
  await t.test('adminul creeaza un cont de angajat', async (t) => {
    const created = await request('POST', '/users', {
      token: admin,
      body: { nume: 'Elena Vasilescu', email: 'elena@example.com', parola: 'Temp1234', rol: 'angajat' },
    });
    assert.equal(created.status, 201);
    userId = created.data.id;
    oldToken = await login('elena@example.com', 'Temp1234');
    assert.ok(oldToken);
    t.diagnostic(`cont creat pentru ${created.data.nume}, login reusit`);
  });

  // Adminul dezactiveaza contul, apoi un login nou e refuzat cu 403.
  await t.test('dupa dezactivare, login-ul e refuzat', async (t) => {
    await request('PATCH', `/users/${userId}/status`, { token: admin, body: { activ: 0 } });
    const relogin = await request('POST', '/auth/login', {
      body: { email: 'elena@example.com', parola: 'Temp1234' },
    });
    assert.equal(relogin.status, 403);
    t.diagnostic(`raspuns ${relogin.status}: ${relogin.data.error}`);
  });

  // Token-ul vechi, inca neexpirat, e refuzat si el: serverul verifica la fiecare cerere
  // daca un cont mai e activ, nu se bazeaza doar pe token.
  await t.test('token-ul vechi nu mai este acceptat', async (t) => {
    const withOldToken = await request('GET', '/orders', { token: oldToken });
    assert.equal(withOldToken.status, 403);
    t.diagnostic(`raspuns ${withOldToken.status}: ${withOldToken.data.error}`);
  });
});

// T6: dupa repornirea serverului, datele sunt inca acolo (sunt salvate pe disc, nu in memorie).
test('T6 datele raman dupa repornirea serverului', async (t) => {
  await t.test('serverul este repornit', async (t) => {
    await stopServer();
    await startServer();
    t.diagnostic('server oprit si pornit din nou, cu aceeasi baza de date');
  });

  // Comanda din T1 exista, cu acelasi status si cu cei 2 pasi din istoric.
  await t.test('comanda si istoricul s-au pastrat', async (t) => {
    const order = await request('GET', `/orders/${orderId}`, { token: angajat });
    assert.equal(order.status, 200);
    assert.equal(order.data.status, 'În reparație');
    assert.equal(order.data.history.length, 2);
    t.diagnostic(`comanda #${order.data.id}, status "${order.data.status}", ${order.data.history.length} pasi in istoric`);
  });
});

// T7: cererile gresite sunt respinse cu codul HTTP potrivit.
// Fiecare caz e un pas separat, ca sa se vada in terminal codul si mesajul primit.
test('T7 datele invalide sunt respinse', async (t) => {
  const cases = [
    // Comanda fara campurile obligatorii: 400.
    ['comanda fara campurile obligatorii', 400, () =>
      request('POST', '/orders', { token: angajat, body: { nume_client: 'Test' } })],
    // Parola mai scurta de 6 caractere: 400.
    ['cont cu parola prea scurta', 400, () =>
      request('POST', '/auth/register', { body: { nume: 'Test', email: 'test@example.com', parola: '123' } })],
    // Email deja folosit de alt cont: 409 (conflict).
    ['cont cu un email deja folosit', 409, () =>
      request('POST', '/auth/register', { body: { nume: 'Test', email: 'client@repair4u.ro', parola: 'Parola123' } })],
    // Status care nu exista in lista: 400.
    ['status inexistent', 400, () =>
      request('PUT', `/orders/${orderId}/status`, { token: angajat, body: { status: 'Gata' } })],
    // JSON stricat (neterminat): 400.
    ['JSON invalid', 400, () =>
      request('POST', '/orders', { token: angajat, raw: '{"nume_client": ' })],
    // Cerere fara token: 401 (neautentificat).
    ['cerere fara token', 401, () =>
      request('GET', '/orders')],
  ];

  for (const [name, expectedStatus, send] of cases) {
    await t.test(name, async (t) => {
      const res = await send();
      assert.equal(res.status, expectedStatus);
      t.diagnostic(`raspuns ${res.status}: ${res.data.error}`);
    });
  }
});
