# Arhitectura aplicației Repair4U

## 1. Diagrama arhitecturii

```mermaid
flowchart LR
    C["Client"] --> FE
    A["Angajat"] --> FE
    D["Administrator"] --> FE

    FE["Frontend<br/>React + Vite<br/>(frontend/)"] -->|"HTTP / REST (JSON + JWT)<br/>proxy /api -> :5000"| SRV["Backend<br/>Node.js + Express<br/>(backend/server.js)"]

    subgraph BE["Backend (backend/)"]
        SRV --> HEALTH["GET /api/health"]
        SRV --> MW["authMiddleware.js<br/>(verifyToken, requireRole)"]
        SRV --> AUTH["routes/auth.js<br/>(/api/auth)"]
        MW --> AUTH
        MW --> USR["routes/users.js<br/>(/api/users)"]
        MW --> ORD["routes/orders.js<br/>(/api/orders)"]
        SRV -.->|"în curs"| INV["Modul inventar / piese<br/>(în curs)"]
        SRV -.->|"opțional"| MAIL["Serviciu notificări e-mail<br/>(opțional)"]
    end

    subgraph DB["SQLite (backend/db/repair4u.sqlite)"]
        T_USR[("Users")]
        T_ORD[("Orders")]
        T_HIST[("Order_Status_History")]
    end

    AUTH -->|"database.js"| T_USR
    USR -->|"database.js"| T_USR
    ORD -->|"database.js"| T_ORD
    ORD -->|"database.js"| T_HIST
    MW -->|"verificare cont activ"| T_USR
```

---

## 2. Structura aplicației (Componentele implementate)

### 2.1 Frontend (`frontend/` — React + Vite + CSS)
Interfața web este construită cu **React 19**, **Vite** și **React Router DOM 7**, fără acces direct la baza de date:
- **Rute și pagini (`src/App.jsx`):**
  - **Autentificare (`src/layouts/AuthLayout.jsx`):** `/login` (`LoginPage.jsx`) și `/creare-cont` (`RegisterPage.jsx`).
  - **Client (`src/layouts/AppLayout.jsx`):** `/comenzile-mele` (`MyOrdersPage.jsx` + `AddOrderModal.jsx` pentru revendicarea unei comenzi) și `/comenzile-mele/:id` (`ClientOrderDetailsPage.jsx`).
  - **Angajat & Administrator:** `/comenzi` (`OrdersPage.jsx`), `/comenzi/noua` (`NewOrderPage.jsx`) și `/comenzi/:id` (`OrderDetailsPage.jsx`).
  - **Administrator:** `/utilizatori` (`UsersPage.jsx`, `AddUserModal.jsx`, `ChangeRoleModal.jsx`).
  - **Redirecționare și erori:** ruta `/` redirecționează automat în funcție de rol (`HOME_BY_ROLE` din `src/constants/roles.js`), iar cazurile de acces neautorizat sau rute inexistente afișează `ForbiddenPage.jsx`, respectiv `NotFoundPage.jsx`.
- **Stare și autentificare (`src/context/AuthContext.jsx`):** gestionează `login`, `register`, `logout`, reîncărcarea profilului la inițializare prin `GET /api/auth/me` și deconectarea automată atunci când backend-ul răspunde cu `401` sau `403` (`Cont dezactivat`).
- **Protecția rutelor (`src/routes/ProtectedRoute.jsx`):** restricționează accesul la rute în funcție de rolurile permise (`client`, `angajat`, `admin`), redirecționând utilizatorii neautentificați la `/login` și afișând `ForbiddenPage` utilizatorilor fără drepturi.
- **Comunicarea cu API-ul (`src/api/`):** `client.js` centralizează apelurile `fetch` către `/api`, atașează automat header-ul `Authorization: Bearer <token>` (din `localStorage`, cheia `repair4u_token`) și normalizează erorile prin `ApiError`. Modulele `auth.js`, `orders.js` și `users.js` expun funcțiile dedicate fiecărui domeniu. În dezvoltare, `frontend/vite.config.js` face proxy pentru `/api` către `http://localhost:5000`.

### 2.2 Backend (`backend/` — Node.js + Express)
Serverul este organizat modular (CommonJS) și expune API-ul REST:
- **`server.js`:** încarcă variabilele de mediu, configurează `cors()` și `express.json()`, expune ruta `GET /api/health`, montează modulele `/api/auth`, `/api/users` și `/api/orders`, tratează rutele inexistente (`404`) și include un middleware global de tratare a erorilor (JSON invalid → `400`, erori neprevăzute → `500`). Inițializează baza de date (`initDatabase()`) înainte de a asculta pe portul configurat.
- **`middleware/authMiddleware.js`:**
  - `verifyToken`: verifică prezența și validitatea token-ului JWT din header-ul `Authorization: Bearer <token>`, reîncarcă utilizatorul din `Users` (`401` dacă token-ul lipsește/este invalid sau utilizatorul nu există) și blochează conturile dezactivate (`activ === 0` → `403 Cont dezactivat`).
  - `requireRole(...roles)`: verifică rolul utilizatorului autentificat (`req.user.rol`) și returnează `403 Forbidden` dacă acesta nu are permisiunile necesare.
- **Module de rute (`routes/`):**
  - `routes/auth.js`: înregistrare clienți (criptare parolă cu `bcryptjs`, verificare unicitate email → `409`), autentificare cu generare JWT (`24h`) și returnarea profilului curent (`/me`).
  - `routes/users.js`: gestionarea utilizatorilor exclusiv pentru `admin` (listare fără câmpul `parola`, creare conturi, schimbare rol, activare/dezactivare cu blocarea auto-dezactivării propriului cont → `400`).
  - `routes/orders.js`: crearea comenzilor (cu câmpuri opționale `email_client` și `note_interne`), listare și filtrare (`?status`, `?search`), revendicarea comenzilor de către client (`POST /api/orders/claim` returnează un mesaj generic `400` — `"ID-ul comenzii sau telefonul nu corespund."` — pentru a preveni enumerarea ID-urilor valide), detalii comandă cu istoric (`Order_Status_History`), actualizare status și actualizare `note_interne`. Câmpul `note_interne` este eliminat din răspunsurile returnate rolului `client` (`stripInternalNotes`), rămânând vizibil doar pentru `angajat` și `admin`.
  - Toate rutele aplică validări explicite ale datelor de intrare și întorc coduri HTTP adecvate (`200`, `201`, `400`, `401`, `403`, `404`, `409`).
- **Configurare prin variabile de mediu:** `backend/.env` stochează `PORT` și `JWT_SECRET` (ignorat de Git prin `.gitignore`), iar `backend/.env.example` oferă șablonul versionat pentru configurare.

### 2.3 Persistența datelor (`backend/db/` — SQLite)
- **`backend/db/database.js`:** gestionează conexiunea SQLite la `backend/db/repair4u.sqlite` (fișier local, ignorat de Git prin `*.sqlite`), activează constrângerile de integritate referențială (`PRAGMA foreign_keys = ON`) și expune helper-ele Promise `run`, `get` și `all`. Funcția `initDatabase()` creează automat tabelele `Users`, `Orders` și `Order_Status_History`, rulează migrarea automată prin `PRAGMA table_info(Orders)` + `ALTER TABLE Orders ADD COLUMN ...` pentru coloanele opționale `email_client` și `note_interne` pe baze deja existente, și inserează cele 3 conturi demo dacă tabelul `Users` este gol.
- **`backend/db/seed.js` (`npm run seed`):** script idempotent care refolosește conexiunea și inițializarea din `database.js`, verifică/adaugă conturile demo (`admin@repair4u.ro`, `angajat@repair4u.ro`, `client@repair4u.ro`) și populează 5 comenzi demo (2 asociate clientului demo și 3 neasociate pentru demonstrarea revendicării) împreună cu istoricul aferent din `Order_Status_History`, fără a genera duplicate la rulări repetate.

### 2.4 Module în curs / opționale
- **Modulul de inventar / piese (în curs):** urmează să fie integrat separat în backend și frontend.
- **Serviciu de notificări prin e-mail (opțional):** trimiterea automată de notificări către client la schimbarea statusului unei reparații.

---

## 3. Lista endpoint-urilor API implementate

| Metodă | Rută | Roluri permise | Descriere scurtă |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Verifică starea de funcționare a serverului backend. |
| `POST` | `/api/auth/register` | Public | Creează un cont nou cu rol `client` și returnează token JWT + date utilizator (`201`). |
| `POST` | `/api/auth/login` | Public | Autentifică utilizatorul (verifică parola și starea `activ`) și returnează token JWT (`200`). |
| `GET` | `/api/auth/me` | `client`, `angajat`, `admin` | Returnează profilul utilizatorului autentificat curent (fără `parola`). |
| `GET` | `/api/users` | `admin` | Listează toți utilizatorii din sistem fără câmpul `parola`. |
| `POST` | `/api/users` | `admin` | Creează un utilizator nou cu rol specificat (`admin`, `angajat`, `client`). |
| `PATCH` | `/api/users/:id/role` | `admin` | Modifică rolul unui utilizator existent. |
| `PATCH` | `/api/users/:id/status` | `admin` | Activează/dezactivează un cont (`activ`: `0` sau `1`); blochează auto-dezactivarea (`400`). |
| `POST` | `/api/orders` | `angajat`, `admin` | Creează o comandă nouă în status `Primită` (cu `email_client` și `note_interne` opționale) și salvează intrarea inițială în istoric (`201`). |
| `GET` | `/api/orders` | `angajat`, `admin` | Returnează toate comenzile ordonate descrescător după `id`, cu filtre opționale `?status` și `?search`. |
| `GET` | `/api/orders/my` | `client` | Returnează comenzile asociate clientului autentificat (fără `note_interne`). |
| `POST` | `/api/orders/claim` | `client` | Asociază o comandă neasociată contului curent pe baza `order_id` + `telefon`, cu mesaj generic anti-enumerare (`400`) la eșec (fără `note_interne`). |
| `GET` | `/api/orders/:id` | `client` (proprii), `angajat`, `admin` | Returnează detaliile comenzii și istoricul `history`; pentru `client` restricționează accesul la propriile comenzi (`403`) și elimină `note_interne`. |
| `PUT` | `/api/orders/:id/status` | `angajat`, `admin` | Actualizează statusul valid al comenzii, `udata` și adaugă o nouă intrare în `Order_Status_History`. |
| `PATCH` | `/api/orders/:id/notes` | `angajat`, `admin` | Adaugă sau modifică `note_interne` pe o comandă existentă și actualizează `udata`. |

---

## 4. Comunicarea dintre componente și fluxurile principale

| De la | Către | Protocol | Format | Scop |
| :--- | :--- | :--- | :--- | :--- |
| Browser | Frontend (`Vite / React`) | HTTP | HTML / JS / CSS | Încărcarea și rularea interfeței web (`localhost:5173`) |
| Frontend | Backend (`Express`) | HTTP (REST) | JSON + header `Authorization: Bearer <token>` | Cereri API prin `/api` către `localhost:5000` |
| Backend | SQLite (`repair4u.sqlite`) | Interogări SQL (`sqlite3`) | Date relaționale | Citire, scriere, migrare și persistență date |

### 4.1 Fluxul de autentificare și autorizare (JWT + roluri + cont activ)
1. Utilizatorul trimite `{ email, parola }` către `POST /api/auth/login` (sau își creează cont prin `POST /api/auth/register`).
2. Backend-ul verifică parola criptată (`bcryptjs`) și starea contului (`activ === 1`; dacă `activ === 0`, returnează `403 Cont dezactivat`), apoi generează un token JWT semnat cu `JWT_SECRET` (valabil `24h`).
3. Frontend-ul salvează token-ul în `localStorage` (`repair4u_token`) și îl trimite în header-ul `Authorization: Bearer <token>` la fiecare cerere ulterioară; la reîncărcarea paginii, `AuthContext` validează sesiunea prin `GET /api/auth/me`.
4. Pe fiecare rută protejată, `verifyToken` verifică semnătura JWT și reconfirmă din tabela `Users` că utilizatorul există și are `activ === 1`, iar `requireRole(...roles)` verifică permisiunile rolului (`403 Forbidden` dacă rolul nu are acces). Dacă un administrator dezactivează contul unui utilizator activ, următoarea cerere a acestuia primește `403 Cont dezactivat`, iar frontend-ul îl deconectează automat.

### 4.2 Fluxul complet end-to-end (Demo)
1. **Preluarea comenzii:** Angajatul se autentifică și creează o comandă nouă prin `POST /api/orders` (din pagina `/comenzi/noua`). Comanda este salvată în `Orders` cu statusul inițial `Primită` (`id_client = NULL`), iar prima intrare este înregistrată în `Order_Status_History` cu `modified_by` setat pe ID-ul angajatului.
2. **Actualizarea stadiului reparației:** Din `/comenzi/:id`, angajatul schimbă statusul (ex. `În diagnosticare` → `În reparație`) prin `PUT /api/orders/:id/status` și, opțional, adaugă observații interne prin `PATCH /api/orders/:id/notes`. Fiecare schimbare de status actualizează `Orders.status`, `Orders.udata` și adaugă o nouă înregistrare cronologică în `Order_Status_History`.
3. **Crearea contului și revendicarea comenzii de către client:** Clientul își creează cont prin `POST /api/auth/register` (`/creare-cont`), apoi din `/comenzile-mele` introduce ID-ul comenzii și numărul de telefon în modalul de revendicare (`POST /api/orders/claim`). Dacă datele corespund și comanda nu aparține altui cont, backend-ul setează `Orders.id_client = req.user.id` (în caz de neconcordanță, returnează uniform `400` cu mesaj generic).
4. **Urmărirea și persistența datelor:** Clientul vede comanda în `GET /api/orders/my` și istoricul complet al statusurilor în `GET /api/orders/:id` (fără a primi `note_interne`). Toate înregistrările (`Users`, `Orders`, `Order_Status_History`) rămân persistate în `backend/db/repair4u.sqlite` inclusiv după oprirea și repornirea serverului.
