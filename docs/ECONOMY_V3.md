# MIEZ · Economia brutăriei

**Întrebarea de management** este când merită să lași echipa la tejghea și să folosești masa și cuptorul pentru un lot mare, cu termen. Fiecare minut în care angajații așteaptă materia primă costă bani. O comandă acceptată fără capacitate poate întârzia și clienții obișnuiți.

## Prima vânzare

Începi ca brutar cu 120 lei, o rezervă de ingrediente și un client care cere o pâine cu maia. Pregătește aluatul la masă, coace-l, apoi servește clientul la tejghea. La prețul de pornire încasezi 10 lei și plătești 1 leu pentru coacere. Soldul ajunge la 129 lei dacă termini înainte de prima factură și nu faci alte achiziții.

O zi economică durează 180 de secunde simulate. Zilele curg una după alta. Niciun prag zilnic nu închide magazinul și nu restricționează numărul de acțiuni. Ceasul economic avansează doar când aplicația transmite timpul jucat. O pauză nu generează încasări sau datorii. Toate valorile de mai jos sunt parametri de design pentru această versiune.

## Catalogul inițial

Unitățile sunt porții de joc. Timpii sunt duratele de lucru pentru un angajat cu abilitatea 1, înaintea modernizării. Drumul până la post se adaugă separat.

| Produs | Făină | Unt | Ouă | Ciocolată | Pregătire | Coacere | Preț inițial |
|---|---:|---:|---:|---:|---:|---:|---:|
| Pâine cu maia | 2 | 0 | 0 | 0 | 2,4 s | 3,6 s | 10 lei |
| Croissant | 1 | 2 | 0 | 0 | 3,4 s | 2,8 s | 13 lei |
| Brioșă | 1 | 1 | 1 | 0 | 2,6 s | 3,2 s | 12 lei |
| Baghetă | 1 | 0 | 0 | 0 | 1,9 s | 3,0 s | 8 lei |
| Pain au chocolat | 1 | 2 | 0 | 1 | 3,5 s | 3,2 s | 17 lei |
| Brownie | 1 | 1 | 2 | 2 | 3,1 s | 4,2 s | 18 lei |

O brioșă și un croissant pot avea simultan aluat pregătit. Monitorizează separat aluatul și produsele coapte pentru fiecare rețetă. La începutul lucrului se rezervă resursele și postul. Până la terminarea operației alt angajat poate lucra la un post diferit. Aluatul și produsele finite intră în stoc abia la final. La servire se rezervă un singur produs și un client. O comandă deja în servire nu expiră, iar banii sunt încasați o singură dată, la final.

## Cerere, preț și reputație

- Prima comandă rămâne 130 de secunde. Primul client suplimentar poate apărea după 15 secunde. Următorii au o răbdare între 65 și 100 de secunde. Pot exista patru comenzi simultan.
- Cererea pentru pâine și croissante are câte două ponderi din opt. Celelalte produse au câte una. Frecvența vizitelor variază pe parcursul zilei și crește odată cu reputația. O coadă plină amână intrarea altor clienți.
- Poți stabili prețuri întregi de la 1 la 50 lei. Clienții existenți păstrează prețul afișat la intrare. Pentru următorul vizitator, bugetul este prețul inițial înmulțit cu `0,89 + 0,0025 × reputație + variație`, rotunjit la leu. Variația deterministă este între 0 și 0,44. Un preț peste buget pierde vizita. Un refuz la un preț peste 165% din prețul inițial scade și reputația cu un punct.
- O servire în prima jumătate a timpului disponibil aduce două puncte, iar una mai târzie aduce un punct. O comandă expirată scade două puncte. Reputația variază între 0 și 100.

## Aprovizionare și rezultat

Moara livrează 16 porții de făină pentru 14 lei. Ferma livrează 10 porții de unt, 8 de ouă și 4 de ciocolată pentru 26 lei. Depozitul livrează rezerva completă de 24, 16, 12 și 10 porții pentru 56 lei. Livrările sunt imediate. Dacă rămâi cu mai puțin de două porții de făină, moara poate livra pe credit. Suma este scăzută integral din sold chiar dacă intri pe minus. Folosește pâinea sau baghetele ca să revii.

- Chiria este 18 lei pe zi până la cumpărarea spațiului. Utilitățile fixe sunt 4 lei pe zi. Cuptorul consumă încă 1 leu la fiecare pornire.
- Recrutarea costă 25 lei de persoană. Salariul Mirei este 16 lei pe zi, cel al lui Dani este 12 lei. Se acumulează proporțional cu timpul de angajare, chiar dacă nu există comenzi, și se plătesc leii întregi. Fracțiunile rămân în salvare.
- Profitul net operațional al jocului este suma încasărilor minus plățile pentru ingrediente, recrutare, salarii, chirie și utilități. Soldul este `120 + profit − investiții`. Modernizările și cumpărarea spațiului sunt investiții. Calculul simplificat folosește plățile pentru stoc la data achiziției. Prima rezervă este inclusă în capitalul inițial. Simularea nu include taxe, amortizare, perisabilitate sau dobândă.
- Masa, cuptorul și tejgheaua au fiecare trei modernizări de 55, 105 și 185 lei. Durata unei operații noi este durata de bază împărțită la `1 + 0,22 × nivelul postului + 0,045 × (abilitate − 1)`, rotunjită la zecimi de secundă. O operație în curs își păstrează termenul.

## Automatizare și contracte

Mira pornește ca brutar, Dani ca vânzător. Există și rolul polivalent. Personalul alege dintre clienții activi și contractul acceptat, ține cont de cantitățile rezervate și se deplasează la post. Un angajat polivalent servește mai întâi produsele disponibile. La fiecare șapte operații terminate, abilitatea crește cu un nivel până la 10.

Dacă te îndrepți spre același post ca un angajat, comanda ta are prioritate cât timp acesta încă se deplasează. O operație deja începută ocupă postul până la final. Dacă rămâi lângă tejghea, casierul poate lucra alături de tine. Capacitatea postului rămâne o singură operație. Chiar și cu produse gata coapte, servirea începe abia când clientul a ajuns la tejghea.

**Exercițiu de instruire.** Golește demonstrația, pregătește o pâine și coace-o. Transmite-i Mirei această secvență. Rutina este o copie a ultimelor maximum șase operații încheiate de jucător, inclusiv produsul ales. Mira repetă în ordine și așteaptă dacă un pas este blocat. După acoperirea cererii poate pregăti încă un exemplar pentru vitrină. Un pas de vânzare blochează rutina până la apariția clientului potrivit. Pentru cerere variată, compară efectul schimbării rolului în brutar. Pentru un lot repetitiv, compară rutina cu lucrul manual. Toate rolurile folosesc aceleași cantități, prețuri și posturi.

Prima ofertă cere trei pâini și plătește 42 lei. Acceptarea acordă o zi economică întreagă. Livrarea se face din produsele finite, integral, și adaugă cinci puncte de reputație. Eșecul după acceptare costă șase puncte. O ofertă ignorată poate expira fără penalizare. Următoarea ofertă schimbă produsul. Cantitatea începe la trei și crește cu o unitate la fiecare trei contracte livrate, până la șapte. Plata reprezintă 140% din valoarea de bază a lotului, rotunjită în sus. Majorarea prețului de la tejghea nu mărește plata contractului.

## Progres și limite

Intervalele sunt obiective de proiectare pentru testeri. Ele nu garantează timpul în care un jucător va atinge un prag. Pentru 7 și 30 de zile folosim zile reale de revenire, diferite de zilele economice accelerate.

| Orizont | Decizia de evaluat | Conținut disponibil și direcție |
|---|---|---|
| 5 minute | Produce singur prima pâine, apoi decide între stoc, recrutare și lotul de trei pâini. | Primele salarii și facturi arată cât costă o echipă inactivă. Angajarea unei persoane trece jucătorul în rolul de manager. |
| 30 minute | Compară polivalența cu demonstrația și păstrează suficient capital pentru o livrare. | Cu personal activ și 420 lei poți cumpăra spațiul și deveni proprietar. Chiria economisită acoperă investiția după 24 de facturi evitate. |
| 2 ore | Compară timpii la posturi, modifică prețuri și încearcă să livrezi loturi de șapte porții fără pierderea clienților. | Contractele recurente, instruirea și modernizările funcționează acum. După maximizarea lor rămâne optimizarea aceleiași unități. |
| 7 zile | Ar merita păstrată o rezervă mai mare pentru un client recurent sau un furnizor mai lent? | Ipoteză pentru pilotul următor. Ar necesita istoric pe zile și livrări programate. |
| 30 zile | Poate politica de instruire a unui proprietar fi reutilizată într-o altă industrie? | Ipoteză de extindere. Ar necesita economie pe filiale, contracte între unități și transferuri de personal. |

## Integrare și verificare

`src/v3/business.ts` este independent de Three.js. `nextJob` propune o operație, `command` o verifică din nou după deplasare, iar `tick` procesează zecimi de secundă și păstrează fracțiunea rămasă. Starea include fluxul pseudoaleator, operațiile rezervate și cursorul fiecărei rutine. Schema locală 3 nu convertește partidele pe ture. V1 și V2 își păstrează progresul în locurile lor de stocare.

`src/v3/session.ts` procesează deplasările la fiecare 50 ms de joc. În cheia locală `miez-v3`, secțiunea `routes` versiunea 1 păstrează traseele și pozițiile echipei și clienților, comenzile în așteptare, fracțiunea de pas și timpul până la următoarea decizie a personalului. La reluare, un traseu invalid determină refacerea pozițiilor din comenzile active, păstrând starea economică validă. Salvările de lucru V3 fără secțiunea de trasee reiau destinația jucătorului și recalculează traseele angajaților.

Catalogul de produse, furnizorii, matricea de rețete, nivelurile posturilor și rolurile sunt separate de scena grafică. O etapă viitoare poate generaliza cele trei operații în stații de gătit și servit pentru restaurante, reaprovizionare și casă pentru supermarketuri, respectiv asamblare și expediere pentru fabrici. Fiecare filială ar primi stoc propriu și un registru de transferuri cu identificatori unici. Acestea sunt extensii proiectate, nu industrii disponibile în V3.

Rulează `node --import tsx --test tests/business.test.ts` din rădăcina proiectului. Testele verifică inclusiv egalitatea stărilor la 30 și 60 de actualizări pe secundă, aceeași rezervare înainte și după salvare și atingerea proprietății cu o echipă autonomă. Testul de progres modelează deciziile economice fără timpul deplasărilor și nu măsoară performanța dispozitivului.

**Probă cu deplasări.** În `tests/session.test.ts`, angajează ambele persoane la început. La fiecare secundă simulată cumpără din depozitul central dacă oricare ingredient scade sub două porții și există bani. Livrează contractele complete și acceptă oferta următoare. Cu traseele interioare și secvența de cerere inițială, această strategie automată a permis cumpărarea la secunda 279. S-au vândut 41 de produse, inclusiv loturile din cinci contracte. Profitul operațional a fost 324 lei, iar după investiție au rămas `120 + 324 − 420 = 24` lei. Acesta este un rezultat de test determinist. Un jucător care citește meniurile, experimentează sau amână recrutarea poate avea un ritm diferit.
