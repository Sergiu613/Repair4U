# Testare

## 1. Scopul testării

Testarea a urmărit să confirme că prototipul Repair4U acoperă fluxurile principale din cerințe:
- gestionarea comenzilor de reparație;
- urmărirea stadiului de către client;
- gestionarea inventarului;
- controlul accesului pe roluri.

Am verificat, de asemenea:
- securitatea datelor;
- persistența lor;
- comportamentul aplicației când este folosită simultan de mai mulți utilizatori.

## 2. Metoda de testare

Testarea a avut două părți:

- **Teste manuale.** Fiecare scenariu a fost executat din interfața web, pentru fiecare rol implicat.
- **Teste automate pe API.** Scenariile T1, T2, T3, T5, T6 și T7 sunt scrise și în cod, în [backend/tests/api.test.js](../backend/tests/api.test.js). Ele trimit cereri direct către server și confirmă că regulile sunt aplicate de backend, nu doar de interfață. Scenariul T4 ține de interfață (actualizarea paginilor fără refresh), așa că a fost verificat doar manual.

### Rularea testelor automate

```bash
cd backend
npm test
```

Testele folosesc doar runner-ul inclus în Node.js (`node:test`), deci nu trebuie instalat nimic în plus. Pornesc singure un server de test pe portul 5099, cu o bază de date temporară, separată de cea reală, pe care o șterg la final. Rularea durează câteva secunde.

Fiecare scenariu este împărțit în pași. Lângă fiecare pas apare OK dacă a reușit sau PICAT dacă nu, iar dedesubt apare ce a răspuns serverul. Pentru afișarea asta, testele folosesc un reporter propriu, [backend/tests/reporter.js](../backend/tests/reporter.js). Rezultatul ultimei rulări:

```
T1 fluxul complet al unei comenzi
  OK     angajatul creeaza comanda
         comanda #1, status "Primită"
  OK     angajatul schimba statusul
         istoric: Primită -> În reparație
  OK     clientul isi face cont si adauga comanda
         raspuns 200: Comanda a fost asociată contului tău.
  OK     clientul vede comanda cu statusul actual
         comanda #1, status "În reparație"

T2 clientul nu poate lua comanda altcuiva
  OK     telefon gresit si ID inexistent primesc acelasi raspuns
         raspuns 400: ID-ul comenzii sau telefonul nu corespund.
  OK     clientul nu are acces la lista de comenzi
         raspuns 403: Acces interzis. Nu ai permisiunile necesare pentru această acțiune.

T3 piesele folosite scad din stoc
  OK     adminul adauga o piesa in inventar
         Ventilator de test: stoc 1 buc., limita alerta 2 buc.
  OK     cantitatea mai mare decat stocul e refuzata
         raspuns 400: Stoc insuficient. Disponibil: 1 buc.
  OK     piesa e adaugata pe comanda
         folosita 1 buc., stoc ramas 0 buc.
  OK     inventarul semnaleaza stocul redus
         stoc 0 buc., stoc_redus = 1

T5 un cont dezactivat pierde accesul
  OK     adminul creeaza un cont de angajat
         cont creat pentru Elena Vasilescu, login reusit
  OK     dupa dezactivare, login-ul e refuzat
         raspuns 403: Cont dezactivat
  OK     token-ul vechi nu mai este acceptat
         raspuns 403: Cont dezactivat

T6 datele raman dupa repornirea serverului
  OK     serverul este repornit
         server oprit si pornit din nou, cu aceeasi baza de date
  OK     comanda si istoricul s-au pastrat
         comanda #1, status "În reparație", 2 pasi in istoric

T7 datele invalide sunt respinse
  OK     comanda fara campurile obligatorii
         raspuns 400: Câmpul 'telefon_client' este obligatoriu.
  OK     cont cu parola prea scurta
         raspuns 400: Parola este obligatorie și trebuie să aibă cel puțin 6 caractere.
  OK     cont cu un email deja folosit
         raspuns 409: Există deja un cont înregistrat cu această adresă de email.
  OK     status inexistent
         raspuns 400: Status invalid. Statusuri permise: Primită, În diagnosticare, În așteptare piese, În reparație, Finalizată, Predată.
  OK     JSON invalid
         raspuns 400: Corpul cererii JSON este invalid.
  OK     cerere fara token
         raspuns 401: Token de autentificare lipsă sau invalid.

Rezultat: 21 pasi, 21 trecuti, 0 picati
```

Conturile folosite sunt cele create la prima pornire:

| Rol | Email | Parolă |
| :--- | :--- | :--- |
| Administrator | `admin@repair4u.ro` | `Admin123!` |
| Angajat | `angajat@repair4u.ro` | `Angajat123!` |
| Client | `client@repair4u.ro` | `Client123!` |

## 3. Sumarul rezultatelor

Codurile din coloana „Cerințe” corespund cerințelor din [requirements.md](requirements.md).

| ID | Scenariu | Cerințe | Verificare | Rezultat |
| :--- | :--- | :--- | :--- | :--- |
| T1 | Fluxul complet al unei comenzi de reparație | CF-02, CF-03, CF-04, CF-05 | manual și automat | Trecut |
| T2 | Protejarea comenzilor față de alți utilizatori | CF-05, CNF-03 | manual și automat | Trecut |
| T3 | Folosirea pieselor și actualizarea stocului | CF-07, CF-08 | manual și automat | Trecut |
| T4 | Utilizarea simultană de pe mai multe dispozitive | CF-04, CF-05, CF-08 | manual | Trecut |
| T5 | Restricționarea accesului pentru conturile dezactivate | CF-01, CF-09, CNF-03 | manual și automat | Trecut |
| T6 | Persistența datelor după repornirea serverului | – | manual și automat | Trecut |
| T7 | Validarea datelor și tratarea erorilor | CF-01, CF-02, CF-04, CF-07, CNF-04 | manual și automat | Trecut |

## 4. Scenarii de test

### T1. Fluxul complet al unei comenzi de reparație

**Scop:** verifică fluxul central al aplicației, de la preluarea dispozitivului până la urmărirea lui de către client.

**Pași:**
1. Angajatul creează o comandă pentru clientul Cristina Popa: un Samsung Galaxy S22 cu problema „bateria se descarcă rapid”.
2. Angajatul schimbă statusul în „În diagnosticare”, apoi în „În reparație”.
3. Clientul își creează un cont și adaugă comanda folosind ID-ul și numărul de telefon.

**Rezultat așteptat:**
- Comanda primește un ID unic și statusul inițial „Primită”.
- Fiecare schimbare de status apare în istoric, cu autorul și data.
- După asociere, clientul vede comanda cu statusul curent și cu progresul complet.

**Rezultat obținut:** conform așteptărilor.

### T2. Protejarea comenzilor față de alți utilizatori

**Scop:** verifică faptul că un utilizator nu poate accesa și nu își poate asocia o comandă care nu îi aparține.

**Pași:**
1. Clientul încearcă să adauge o comandă existentă, dar cu un număr de telefon greșit.
2. Clientul încearcă să adauge o comandă cu un ID inexistent.
3. Clientul accesează direct o pagină rezervată angajaților (`/comenzi`).

**Rezultat așteptat:**
- La pașii 1 și 2, cererea este respinsă cu același mesaj: „ID-ul comenzii sau telefonul nu corespund.” Mesajul este identic intenționat, ca să nu se poată deduce ce ID-uri există.
- La pasul 3, se afișează pagina „Acces interzis”, iar serverul răspunde cu codul 403.

**Rezultat obținut:** conform așteptărilor.

### T3. Folosirea pieselor și actualizarea stocului

**Scop:** verifică legătura dintre comenzi și inventar și semnalarea stocului redus.

**Precondiție:** piesa „Ventilator ASUS ROG Strix G15” are 1 bucată în stoc și o limită de alertă de 2 bucăți.

**Pași:**
1. Angajatul încearcă să adauge pe o comandă 3 bucăți din această piesă.
2. Angajatul adaugă 1 bucată.
3. Se deschide pagina Inventar.

**Rezultat așteptat:**
- La pasul 1, operația este blocată cu mesajul „Stoc insuficient”.
- La pasul 2, se afișează un avertisment că stocul ajunge la 0, iar piesa este adăugată pe comandă.
- În inventar, piesa apare cu stocul 0 și eticheta „Stoc epuizat”, iar pagina afișează alerta de stoc redus.

**Rezultat obținut:** conform așteptărilor. Stocul nu poate deveni negativ.

### T4. Utilizarea simultană de pe mai multe dispozitive

**Scop:** verifică faptul că modificările făcute de un utilizator devin vizibile pentru ceilalți fără reîncărcarea manuală a paginii.

**Pași:**
1. Se deschid două sesiuni independente: una de client, pe pagina comenzii, și una de angajat.
2. Angajatul schimbă statusul comenzii și adaugă o piesă pe aceasta.

**Rezultat așteptat:**
- În sesiunea clientului, statusul se actualizează automat și apare notificarea „Comanda #2 este acum «Predată»”.
- În pagina Inventar, stocul piesei folosite scade automat de la 10 la 9 bucăți.

**Rezultat obținut:** conform așteptărilor. Actualizarea apare în cel mult 4 secunde, cât durează intervalul de reîmprospătare.

### T5. Restricționarea accesului pentru conturile dezactivate

**Scop:** verifică faptul că dezactivarea unui cont blochează imediat accesul, inclusiv dacă utilizatorul are deja o sesiune deschisă.

**Pași:**
1. Administratorul creează un cont de angajat, iar angajatul se autentifică.
2. Administratorul dezactivează contul.
3. Angajatul încearcă să se autentifice din nou și să folosească sesiunea pe care o avea deja deschisă.

**Rezultat așteptat:**
- Autentificarea este refuzată cu mesajul „Cont dezactivat”.
- Token-ul emis înainte de dezactivare nu mai este acceptat, iar utilizatorul este deconectat la prima acțiune.

**Rezultat obținut:** conform așteptărilor.

### T6. Persistența datelor după repornirea serverului

**Scop:** verifică faptul că datele sunt stocate permanent, în baza de date, nu doar în memoria serverului.

**Pași:**
1. Se înregistrează comenzi, schimbări de status, conturi și modificări de stoc.
2. Serverul este oprit și pornit din nou.

**Rezultat așteptat:** toate datele introduse sunt disponibile după repornire.

**Rezultat obținut:** conform așteptărilor.

### T7. Validarea datelor și tratarea erorilor

**Scop:** verifică faptul că serverul refuză datele invalide și cererile neautorizate, cu un cod HTTP potrivit și un mesaj clar. Verifică și că interfața afișează eroarea lângă câmpul greșit.

**Pași și rezultate așteptate:**

| Caz testat | Cod HTTP | Mesaj returnat |
| :--- | :--- | :--- |
| Comandă nouă fără descrierea problemei | 400 | Câmpul 'descriere_problema' este obligatoriu. |
| Comandă nouă cu email invalid al clientului | 400 | Adresa de email a clientului nu este validă. |
| Creare cont cu parolă de 3 caractere | 400 | Parola este obligatorie și trebuie să aibă cel puțin 6 caractere. |
| Creare cont cu email invalid | 400 | Adresa de email nu este validă. |
| Creare cont cu un email deja folosit | 409 | Există deja un cont înregistrat cu această adresă de email. |
| Schimbare în status inexistent | 400 | Status invalid. Statusuri permise: … |
| Deschiderea unei comenzi inexistente | 404 | Comanda nu a fost găsită. |
| Piesă adăugată pe comandă cu cantitatea 0 | 400 | Câmpurile part_id și cantitate (număr întreg > 0) sunt obligatorii. |
| Cerere cu JSON invalid | 400 | Corpul cererii JSON este invalid. |
| Cerere fără token de autentificare | 401 | Token de autentificare lipsă sau invalid. |
| Autentificare cu parolă greșită | 401 | Email sau parolă incorectă. |

În interfață, aceleași erori apar sub câmpul respectiv, de exemplu „Există deja un cont cu acest email” sub câmpul Email. Formularul nu se trimite până când câmpurile obligatorii nu sunt completate corect.

**Rezultat obținut:** conform așteptărilor. Toate cererile invalide au fost respinse, iar datele nu au fost salvate.

## 5. Limitări identificate

| Limitare | Impact | Propunere |
| :--- | :--- | :--- |
| Statusul poate fi schimbat în orice ordine, de exemplu direct din „Primită” în „Predată”. | Pot apărea erori de operare. | O confirmare la saltul peste etape sau la revenirea la un status anterior. |
| Formatul numărului de telefon (10 cifre) este validat doar în interfață. | Cererile trimise direct către API pot salva date invalide. | Aceeași validare și pe server. |
| Actualizarea în timp real se face prin interogarea periodică a serverului, la 4 secunde. | Mici întârzieri și cereri în plus către server. | Suficient pentru un prototip. La o scară mai mare: WebSocket sau Server-Sent Events. |
| Interfața nu are teste automate. | Regresiile pot fi descoperite doar prin testare manuală. | Teste automate de componente și teste end-to-end. |
