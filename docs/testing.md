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

Fiecare scenariu a fost executat manual, din interfața web, pentru fiecare rol implicat. Rezultatele au fost verificate și prin cereri trimise direct către API. Astfel am confirmat că regulile sunt aplicate de server, nu doar de interfață.

Conturile folosite sunt cele create la prima pornire:

| Rol | Email | Parolă |
| :--- | :--- | :--- |
| Administrator | `admin@repair4u.ro` | `Admin123!` |
| Angajat | `angajat@repair4u.ro` | `Angajat123!` |
| Client | `client@repair4u.ro` | `Client123!` |

## 3. Sumarul rezultatelor

Codurile din coloana „Cerințe” corespund cerințelor din [requirements.md](requirements.md).

| ID | Scenariu | Cerințe | Rezultat |
| :--- | :--- | :--- | :--- |
| T1 | Fluxul complet al unei comenzi de reparație | CF-02, CF-03, CF-04, CF-05 | Trecut |
| T2 | Protejarea comenzilor față de alți utilizatori | CF-05, CNF-03 | Trecut |
| T3 | Folosirea pieselor și actualizarea stocului | CF-07, CF-08 | Trecut |
| T4 | Utilizarea simultană de pe mai multe dispozitive | CF-04, CF-05, CF-08 | Trecut |
| T5 | Restricționarea accesului pentru conturile dezactivate | CF-01, CF-09, CNF-03 | Trecut |
| T6 | Persistența datelor după repornirea serverului | – | Trecut |
| T7 | Validarea datelor și tratarea erorilor | CF-01, CF-02, CF-04, CF-07, CNF-04 | Trecut |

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
