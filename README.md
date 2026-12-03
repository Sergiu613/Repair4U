# Repair4U

## Descrierea proiectului
**Repair4U** este o aplicație web dedicată unui service de reparații pentru calculatoare și telefoane. Aceasta vine în sprijinul clienților care doresc să își repare dispozitivele. Aplicația ajută la organizarea și gestionarea comenzilor și a pieselor de schimb, oferind totodată clienților posibilitatea de a urmări stadiul reparației.

## Problema abordată
Service-urile de telefoane și calculatoare încă folosesc agende sau tabele Excel ca să țină evidența reparațiilor. Acest mod de lucru este învechit și poate duce la erori.

Din perspectiva clientului, problema este că își lasă dispozitivul în service și nu știe ce se mai întâmplă cu el. Astfel, ajunge să apeleze telefonic service-ul sau să meargă fizic pentru a afla stadiul reparației. Acest lucru înseamnă timp pierdut atât pentru clienți, cât și pentru angajați.

În plus, ca angajat, când notezi zeci de comenzi manual, e foarte ușor să uiți ce piese ai comandat, să încurci dispozitivele care trebuie reparate sau să întârzii reparațiile.

Aplicația Repair4U rezolvă exact aceste probleme. Mutăm toată organizarea în mediul online, transformăm munca angajaților într-una mai ușoară, iar clienților le oferim posibilitatea de a vizualiza stadiul reparației direct din aplicație.

## Obiective
1. **Preluarea și gestionarea comenzilor** într-o singură aplicație, ușor de folosit pentru angajați și clienți.
2. **Informarea rapidă a clienților** prin trimiterea constantă de e-mailuri cu stadiul reparației sau vizualizarea stadiului în cadrul aplicației
3. **Păstrarea evidenței stocurilor** pentru piesele de schimb, pentru a ști ce este disponibil și a primi alerte când stocurile sunt pe terminate
4. **Crearea mai multor roluri** (administrator, angajat, client), astfel încât fiecare persoană să aibă acces doar la anumite funcții

## Utilizatorii vizați
- Administrator
- Angajați
- Clienți

## Membrii echipei si responsabilitati
| Nume Prenume | Rol | Responsabilități |
| :--- | :--- | :--- |
| **Olar Sergiu Cătălin** | Team Leader & Frontend | Interfața web, Wireframes, Coordonare proiect |
| **Melniciuc Damaris Daiana** | Backend Developer | Logica serverului, API, Scenarii utilizare (Use-cases) |
| **Birdeanu Aaron** | Database & Backend | Modelul de date, Gestiune inventar, Cerințe tehnice |

## Funcționalități Propuse
**Obligatorii:**
* **Gestionarea comenzilor:** Angajatul înregistrează dispozitivul și problema și se creează automat o comandă de reparație
* **Urmărirea reparațiilor:** Angajatul actualizează stadiul lucrării, iar clientul își adaugă comanda în cont (ID + telefon) și poate vedea progresul acesteia
* **Gestionarea inventarului:** Administratorul adaugă piese și actualizează stocurile, aplicația semnalează piesele pe terminate
* **Gestionarea utilizatorilor:** Clienții își creează singuri contul; administratorul gestionează conturile angajaților, rolurile și dezactivarea conturilor (acces restricționat per rol)

**Opționale:**
* Notificări prin e-mail la schimbarea stadiului reparației
* Rapoarte statistice despre comenzile finalizate și piesele utilizate

## Stadiul implementării

Prototipul funcționează cap-coadă: interfața React comunică prin API-ul REST cu serverul Express, care salvează datele în SQLite.

| Funcționalitate | Stare |
| :--- | :--- |
| Clientul își creează singur contul. Toți utilizatorii se autentifică, iar fiecare vede doar paginile permise rolului său. | Implementat |
| Angajatul vede toate comenzile într-o listă. Le poate căuta după ID sau după numele clientului și le poate filtra după status. | Implementat |
| Angajatul înregistrează o comandă nouă: datele clientului, dispozitivul și problema. Câmpurile sunt verificate înainte de salvare, iar email-ul clientului este opțional. | Implementat |
| În detaliile comenzii, angajatul schimbă statusul reparației și vede istoricul tuturor schimbărilor. Poate scrie și note interne, pe care clientul nu le vede. | Implementat |
| Angajatul adaugă pe comandă piesele folosite la reparație, iar stocul lor scade automat. Dacă nu sunt destule bucăți în stoc, operația este oprită. | Implementat |
| Clientul își adaugă comanda în cont cu ID-ul și numărul de telefon de pe bon, apoi urmărește pas cu pas stadiul reparației. | Implementat |
| Inventarul arată toate piesele și stocul lor. Piesele cu stoc redus sau epuizat sunt evidențiate. Angajatul poate doar să vadă inventarul. | Implementat |
| Administratorul gestionează inventarul: adaugă, editează și șterge piese, modifică stocul și organizează piesele pe categorii. | Implementat |
| Administratorul creează conturi pentru angajați și le schimbă rolul. Poate și să dezactiveze un cont, iar persoana respectivă pierde imediat accesul. | Implementat |
| Paginile se actualizează singure la câteva secunde. Când un utilizator face o modificare, ceilalți o văd fără să reîncarce pagina. | Implementat |
| Notificări prin e-mail la schimbarea statusului și rapoarte statistice. | Opțional, neînceput |

**Fluxul demonstrat:**
1. Angajatul creează o comandă și îi schimbă statusul.
2. Clientul își face cont și adaugă comanda cu ID-ul și telefonul de pe bon. Vede în câteva secunde, fără refresh, pe ce pas este reparația.
3. Angajatul folosește o piesă din inventar pe comandă. Stocul scade, iar administratorul vede alerta când piesa ajunge la limită.

Datele rămân salvate și după repornirea serverului.

## Tehnologii

* **Frontend:** React 19, React Router 7, Vite 8, CSS
* **Backend:** Node.js, Express 4, JSON Web Token, bcryptjs
* **Bază de date:** SQLite

## Instalare și rulare

**Cerințe:** Node.js 20.19 sau mai nou (testat pe Node.js 24) și npm.

**1. Backend** (pornește pe `http://localhost:5000`):

```bash
cd backend
npm install
cp .env.example .env
npm start
```

În `.env`, pune la `JWT_SECRET` un șir lung, oarecare. La prima pornire se creează baza de date și conturile demo.

Opțional, pentru date de probă (comenzi cu istoric, categorii și piese în inventar), rulează o dată `npm run seed` în `backend`. Scriptul doar adaugă date, nu le șterge pe cele existente.

**2. Frontend** (pornește pe `http://localhost:5173`), într-un terminal separat:

```bash
cd frontend
npm install
npm run dev
```

Deschide `http://localhost:5173`. Cererile spre `/api` sunt trimise automat la backend.

**Pe mai multe dispozitive în aceeași rețea:** pornește frontend-ul cu `npm run dev:retea` în loc de `npm run dev`. Pe celelalte dispozitive deschide adresa afișată la `Network` (de forma `http://192.168.x.x:5173`). Backend-ul rulează doar pe calculatorul principal.

**Conturi demo:**

| Rol | Email | Parolă |
| :--- | :--- | :--- |
| Administrator | `admin@repair4u.ro` | `Admin123!` |
| Angajat | `angajat@repair4u.ro` | `Angajat123!` |
| Client | `client@repair4u.ro` | `Client123!` |

**Teste automate:** în `backend` rulează `npm test`. Scenariile de test și rezultatele sunt descrise în [docs/testing.md](docs/testing.md).

## Structura proiectului

```
backend/
  db/
  middleware/
  routes/
frontend/
  src/
    api/
    components/
    pages/
docs/
```

## Documentație Proiect
* [Requirements](docs/requirements.md)
* [Use Cases](docs/use-cases.md)
* [Modelul de date](docs/data-model.md)
* [Arhitectura aplicației](docs/architecture.md)
* [Planul de implementare](docs/implementation-plan.md)
* [Testare](docs/testing.md)
* [Wireframes (Figma, desktop)](https://www.figma.com/design/ldO7M0oPRCLHaKdcofjd3D)