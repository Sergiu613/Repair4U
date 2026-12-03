# Modelul de Date și API Endpoints

Datele sunt stocate local in baza de date **SQLite**, din fișierul `backend/db/repair4u.sqlite`. Fișierul se generează automat la prima pornire a serverului.

La pornire, `backend/db/database.js` activează foreign keys, creează tabelele dacă lipsesc și inserează cele 3 conturi demo (`admin`, `angajat`, `client`) atunci când baza de date este goală. Pentru testare sau demo, se poate rula și `npm run seed`, care adaugă câteva comenzi de probă fără să creeze duplicate. Toate operațiile se salvează direct in baza de date de pe disk, astfel, datele rămân disponibile și după repornirea serverului.

---
## Diagrama bazei de date
<img width="1068" height="731" alt="database_diagram" src="https://github.com/user-attachments/assets/91c0212f-3759-45a5-ad01-d9f62fffc9f1" />

---
## 1. Structura bazei de date

### Tabelul: `Users`
Gestionează conturile utilizatorilor și permisiunile de acces.

| Câmp | Tip de date | Constrângeri | Descriere |
| :--- | :--- | :--- | :--- |
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Identificatorul unic al utilizatorului. |
| `nume` | TEXT | NOT NULL | Numele complet al utilizatorului. |
| `email` | TEXT | NOT NULL, UNIQUE | Adresa de e-mail folosită pentru autentificare. |
| `parola` | TEXT | NOT NULL | Parola criptată cu `bcryptjs`. |
| `rol` | TEXT | NOT NULL, CHECK(`rol` IN (`'admin'`, `'angajat'`, `'client'`)) | Rolul utilizatorului în sistem. |
| `activ` | INTEGER | NOT NULL, DEFAULT 1 | Starea contului (`1` = activ, `0` = dezactivat). |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Data și ora creării contului. |

### Tabelul: `Orders`
Păstrează evidența tuturor comenzilor de reparație preluate de service.

| Câmp | Tip de date | Constrângeri | Descriere |
| :--- | :--- | :--- | :--- |
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Identificatorul unic al comenzii. |
| `id_client` | INTEGER | NULL, FOREIGN KEY → `Users(id)` | Referință către contul clientului (setată la revendicarea comenzii). |
| `nume_client` | TEXT | NOT NULL | Numele clientului lăsat la predarea dispozitivului. |
| `telefon_client` | TEXT | NOT NULL | Numărul de telefon folosit pentru contact și revendicarea comenzii. |
| `email_client` | TEXT | NULL | Adresa de e-mail opțională a clientului. |
| `tip_dispozitiv` | TEXT | NOT NULL | Tipul dispozitivului (ex: `Telefon`, `Laptop`, `Calculator`). |
| `marca` | TEXT | NOT NULL | Marca dispozitivului (ex: `Apple`, `Samsung`, `Dell`). |
| `model` | TEXT | NOT NULL | Modelul dispozitivului. |
| `descriere_problema` | TEXT | NOT NULL | Descrierea defectului reclamat de client. |
| `note_interne` | TEXT | NULL | Observații tehnice vizibile doar pentru `angajat` și `admin`. |
| `status` | TEXT | NOT NULL, DEFAULT `'Primită'` | Stadiul curent (`Primită`, `În diagnosticare`, `În așteptare piese`, `În reparație`, `Finalizată`, `Predată`). |
| `data` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Data și ora creării comenzii. |
| `udata` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Data și ora ultimei actualizări. |

### Tabelul: `Order_Status_History`
Înregistrează cronologic fiecare schimbare de status a unei comenzi.

| Câmp | Tip de date | Constrângeri | Descriere |
| :--- | :--- | :--- | :--- |
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Identificatorul intrării din istoric. |
| `order_id` | INTEGER | NOT NULL, FOREIGN KEY → `Orders(id)` ON DELETE CASCADE | Comanda la care se referă modificarea. |
| `status` | TEXT | NOT NULL | Statusul setat la acel moment. |
| `modified_by` | INTEGER | NULL, FOREIGN KEY → `Users(id)` | Angajatul/adminul care a efectuat modificarea. |
| `modified_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Data și ora modificării. |

### Tabelul: `Categorii`
Clasifică piesele de schimb din inventar.

| Câmp | Tip de date | Constrângeri | Descriere |
| :--- | :--- | :--- | :--- |
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Identificatorul unic al categoriei. |
| `nume` | TEXT | NOT NULL, UNIQUE | Denumirea categoriei (ex: `Display`, `Baterii`, `Răcire`). |

### Tabelul: `Inventory`
Ține evidența stocului de piese de schimb din service.

| Câmp | Tip de date | Constrângeri | Descriere |
| :--- | :--- | :--- | :--- |
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Identificatorul unic al piesei. |
| `nume_piesa` | TEXT | NOT NULL | Denumirea piesei (ex: `Display OLED iPhone 13`). |
| `id_categorie` | INTEGER | NOT NULL, FOREIGN KEY → `Categorii(id)` ON DELETE RESTRICT | Categoria din care face parte piesa. |
| `cantitate` | INTEGER | NOT NULL, DEFAULT 0, CHECK(`cantitate >= 0`) | Numărul de bucăți disponibile în stoc. |
| `limita_alerta` | INTEGER | NOT NULL, DEFAULT 2, CHECK(`limita_alerta >= 0`) | Pragul minim la care piesa este marcată cu `stoc_redus = 1`. |
| `updated_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Data și ora ultimei actualizări a stocului. |

### Tabelul: `Order_Parts`
Asociază piesele consumate din inventar cu comenzile de reparație.

| Câmp | Tip de date | Constrângeri | Descriere |
| :--- | :--- | :--- | :--- |
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Identificatorul înregistrării. |
| `order_id` | INTEGER | NOT NULL, FOREIGN KEY → `Orders(id)` ON DELETE CASCADE | Comanda pe care a fost montată piesa. |
| `part_id` | INTEGER | NOT NULL, FOREIGN KEY → `Inventory(id)` ON DELETE RESTRICT | Piesa utilizată din `Inventory`. |
| `cantitate` | INTEGER | NOT NULL, CHECK(`cantitate > 0`) | Numărul de bucăți consumate (scăzut automat din `Inventory`). |
| `added_by` | INTEGER | NULL, FOREIGN KEY → `Users(id)` | Angajatul/adminul care a înregistrat consumul. |
| `added_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Data și ora înregistrării. |

---

## 2. Relații principale
- `Users (1) ── (N) Orders` prin `Orders.id_client`
- `Orders (1) ── (N) Order_Status_History` prin `Order_Status_History.order_id`
- `Categorii (1) ── (N) Inventory` prin `Inventory.id_categorie`
- `Orders (N) ── (M) Inventory` prin tabelul asociativ `Order_Parts`

---

## 3. Endpoint-uri API Inventar și Piese pe Comandă

Toate rutele necesită header-ul `Authorization: Bearer <token>`.

| Metodă | Rută | Roluri permise | Descriere |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/inventory/categories` | `angajat`, `admin` | Listează toate categoriile de piese. |
| `POST` | `/api/inventory/categories` | `admin` | Creează o categorie nouă (`{ "nume": "..." }`). |
| `DELETE` | `/api/inventory/categories/:id` | `admin` | Șterge o categorie (blocat cu `409` dacă are piese asociate). |
| `GET` | `/api/inventory` | `angajat`, `admin` | Listează piesele din stoc (suportă `?category_id`, `?low_stock=true`, `?search`). |
| `GET` | `/api/inventory/:id` | `angajat`, `admin` | Returnează detaliile unei piese specifice. |
| `POST` | `/api/inventory` | `admin` | Adaugă o piesă nouă (`{ "nume_piesa", "id_categorie", "cantitate", "limita_alerta" }`). |
| `PUT` | `/api/inventory/:id` | `admin` | Actualizează detaliile sau stocul unei piese. |
| `DELETE` | `/api/inventory/:id` | `admin` | Șterge o piesă (blocat cu `409` dacă a fost folosită pe o comandă). |
| `GET` | `/api/orders/:id/parts` | `angajat`, `admin` | Listează piesele utilizate pe o comandă. |
| `POST` | `/api/orders/:id/parts` | `angajat`, `admin` | Adaugă o piesă pe comandă (`{ "part_id", "cantitate" }`) și scade automat stocul disponibil. |

