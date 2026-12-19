# MIEZ V4 · De la prima pâine la două afaceri

[Joacă](https://miez-tei-v4.vercel.app/) · [Regulile în cod](../src/v4/business.ts) · [Teste de economie](../tests/business4.test.ts) · [Teste de deplasare](../tests/session4.test.ts)

Toate sumele de mai jos sunt lei fictivi din joc. Soldul inițial este de 120 lei, cu reputație 50 din 100. O zi întreagă durează 180 de secunde la viteza 1× și începe la 06:00. Meniurile opresc timpul. Jucătorul poate conduce ambele spații din același bilanț.

## O partidă de probă

1. La **Miez**, apasă **Frământă**, apoi **Coace** și **Servește**. La prima pâine consumi două măsuri de făină și un leu pentru cuptor. Încasezi 10 lei și rămâi cu 129. Ghidul se schimbă în timpul operației. Îl poți ascunde și reactiva din Pauză.
2. În **Echipă**, angajeaz-o pe Mira pentru 25. Transmite-i demonstrația de trei operații dacă vrei să vezi cum repetă exact pâinea. Pentru o cerere variată alege rolul Polivalent. Dacă o lași pe Demonstrație, așteaptă rețeta sau clientul potrivit. O comandă proprie rezervată de tine are prioritate cât timp ea este încă în drum spre post.
3. În **Cartier**, atinge clădirea Zori. După ce intri, apasă **Cafenea**, apoi **Închiriază**. Deschiderea costă 65 și include 8 doze. Verifică prețul, închide meniul și servește din butonul principal. Pentru a pleca fără a pierde clienții, poți angaja un barista.
4. În **Afacere → Parteneri**, alege o țintă realistă pentru următoarele șapte zile. Dacă deschizi Zori și acoperi brutăria cu personal, târgul poate beneficia de ambele surse de vânzări. Înainte să pornești o reclamă, verifică stocul și dacă lucrează cineva în fiecare tură.
5. În **Cartier → Forma**, alege unul dintre cele trei locuri din Miez. Cumpără o piesă, schimbă locul și mut-o. Butonul „Vezi brutăria” te duce înapoi. Dacă ai nevoie de capital pentru materii prime, încearcă întâi un finisaj gratuit.

## De ce contează ordinea investițiilor

| Decizie | Cost și consecință |
|---|---|
| Prețuri și concurență | Brutăria acceptă prețuri de 1–50 lei. La începutul fiecărei zile se schimbă oferta unui concurent. Dacă prețul nostru îl depășește pentru produsul vizat, bugetul clientului scade cu 2 lei. Reputația și ora modifică cererea. Comanda deja acceptată păstrează prețul inițial. |
| Personal | Angajarea costă 25 lei de persoană. Lucrezi cu două posturi de angajat, plus brutarul controlat de tine. Salariile sunt ajustabile între 8 și 32 lei pe zi completă. Alegi permanent, 06–18, 18–06 sau liber. Plata se acumulează proporțional cu timpul în tură, inclusiv la terminarea unei operații peste program. |
| Ritm de lucru | Față de salariile de referință de 16 și 12 lei, fiecare leu adaugă sau scade 1,8 puncte procentuale din ritmul de bază. La oboseală maximă pierzi 35 de puncte. Oboseala urcă la lucru, urcă mai lent în așteptare și scade în repaus. O operație pornită își păstrează durata. |
| Experiență și automatizare | După fiecare șapte operații, abilitatea crește cu un nivel până la 10. Fiecare nivel câștigat adaugă 4,5% din viteza de bază. Rolurile sunt brutar, casier, polivalent și reproducerea ultimelor maximum șase operații finalizate de jucător. Demonstrația păstrează acțiunea și rețeta, indiferent de poziție sau unghiul camerei. |
| Depozit | Moara livrează 16 făină cu 14 lei, ferma 10 unt, 8 ouă și 4 ciocolată cu 26. Pachetul central costă 56. Aprovizionarea automată comandă acest pachet când orice ingredient scade sub două măsuri și cumpără 10 doze la Zori când rămân sub două. Cheltuiește numai din disponibil. Comanda manuală la moară permite credit de urgență când ai sub două măsuri de făină. |
| Contracte de brutărie | Livrare obișnuită în 180 s ori expres în 90 s pentru +35% cu rotunjire. Renunțarea prin expirare după acceptare costă 6, respectiv 10 puncte de reputație. Ofertele ignorate se înlocuiesc fără penalizare. Trebuie să livrezi explicit lotul copt. |
| Reclamă | 24 lei pentru o zi din momentul activării. Frecvența solicitărilor noi la Miez se înmulțește cu 1,4. Intervalul dintre cererile noi la Zori se înmulțește cu 0,72. Cozile au capacitate limitată. Nu poți suprapune campanii. |
| Renovări și mobilier | Renovările succesive costă 75, 145 și 260. Fiecare adaugă 1 leu la buget și 5% din frecvența de bază la Miez. Planta de 18 adaugă 1 leu la buget, masa de 35 adaugă 20 s de răbdare, raftul de 48 adaugă două măsuri de făină la livrarea morii. Efectele se aplică pieselor instalate. |
| Proprietate și utilaje | Cumpărarea Miez costă 420, cere un angajat și elimină chiria de 18 lei pe zi. Rămân utilități fixe de 4 lei pe zi și 1 leu pe coacere. Modernizările fiecărui post costă 55, 105 și 185 lei, adăugând câte 22% din viteza de bază. |
| Cafenea | Chirie de 12 lei pe zi după taxa inițială sau cumpărare cu 480 lei. Taxa inițială nu se deduce din achiziție. Restituirea spațiului închiriat închide coada, eliberează barista și pierde dozele rămase. O proprietate cumpărată rămâne în portofoliu. |

### Cafeneaua și produsele complementare

Zori primește până la trei comenzi simultan, cu 45 s răbdare fiecare. Cererea este mai frecventă în primele 45 s ale zilei. Prețul poate fi între 1 și 30 lei. O cană vândută necesită o doză și un leu pentru preparare. Zece doze costă 20 lei. Barista costă 18 lei pe zi și servește la fiecare trei secunde dacă există comandă și cafea. Pentru servire manuală trebuie să fii în Zori. Un client pierdut prin expirare scade reputația, iar fiecare patru cafele vândute o cresc cu un punct.

La un preț de 9 lei, o cană acoperă 6 lei din costurile fixe după înlocuirea dozei și plata preparării. Cu barista și chirie, cinci căni acoperă cheltuielile curente zilnice de 30 lei ale cafenelei. Brutăria are propriile obligații. Recuperarea investiției inițiale necesită vânzări suplimentare. Registrul scade costul întregului pachet în momentul achiziției, deci soldul poate scădea temporar chiar în timpul unei zile profitabile.

### Parteneri pe șapte zile

Poți semna un singur obiectiv simultan. Alegerea pornește cronometrul de 1.260 s din joc. Școala cere 35 produse de brutărie și oferă 70 lei. Clubul de lectură cere 42 cafele pentru 85 lei. Târgul cere 48 produse și 38 cafele pentru 165 lei. Intră în calcul vânzările de după semnare, inclusiv produsele din loturile livrate. Bonusul și patru puncte de reputație se acordă o singură dată la termen. După o reușită, obiectivele și bonusurile cresc cu 10% din valorile de bază, până la 50%. Un eșec păstrează vânzările și permite altă alegere.

### Un experiment reproductibil

În testul din `business4.test.ts` deschidem Zori din soldul inițial, servim prima cafea la 9 lei, semnăm pentru clubul de lectură, activăm barista și aprovizionarea automată și schimbăm prețul. Lăsăm brutăria fără personal și fără servire pe toată durata experimentului. Reputația comună și costurile brutăriei continuă să conteze. Folosim aceeași sămânță a simulatorului și exact șapte zile.

| Preț ulterior | Cafele eligibile | Încasări Zori cu prima cafea | Costuri curente Zori | Bonus | Sold comun la final |
|---:|---:|---:|---:|---:|---:|
| 6 lei | 37 | 231 | 308 | 0 | −176 |
| 9 lei | 59 | 540 | 390 | 85 | 136 |
| 12 lei | 9 | 117 | 240 | 0 | −222 |

La 6 lei, numerarul se termină înainte de următoarea reaprovizionare. La 12 lei, puțini clienți acceptă prețul. Rezultatul depinde de alegerea de a neglija brutăria. Nu stabilește un preț optim universal. Un test separat reinvestește în personal, automatizare, renovări și ambele proprietăți în limita a 20 de zile simulate.

**Reconciliere** — Soldul este 120 lei plus încasările cumulate, inclusiv bonusurile, minus materiale, salarii, utilități, chirii, reclamă și investiții. Profitul operațional afișat separat exclude investițiile. Chiria și salariile pot duce soldul sub zero. Reacția utilă este să oprești cheltuielile opționale, să ajustezi turele și să lucrezi la comenzi cu făină pe credit.
