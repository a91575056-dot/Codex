# 16 propuneri pentru un joc mobil original

**18 decembrie 2026 · Document de decizie · Android și iOS**

**Recomand validarea conceptului „Ploaie cu retur”.** Alegi unde plouă. Picătura întoarce frunzele pe care le atinge, udă o floare și trezește un licurici. Ca să câștigi, trebuie să-i fi lăsat liber drumul spre lună. Un spectator poate încerca să ghicească ambele destinații înainte de primul gest.

[Studiul de piață](MARKET_RESEARCH.md) documentează clasamentele, descrierile jocurilor, recenziile și semnalele sociale. Ideile de aici sunt propuneri de design. Nu există încă prototipuri, rezultate de test, prognoze financiare sau aprobarea implementării. Numele sunt de lucru.

## 1. Cum am ales

Am pornit de la trei întrebări. Se vede dintr-un clip scurt ce poate decide jucătorul? După un eșec, poate explica singur ce va schimba? Poate un singur fondator să ofere conținut suficient de bun încât cineva să-l cumpere? Am presupus competențe generale de dezvoltare 2D, ajutor AI verificat de om, buget limitat, fără licențe de franciză, infrastructură multiplayer sau echipă de conținut.

Fiecare notă este o **judecată comparativă de la 1 la 100**. Valoarea 50 descrie un caz intermediar. O diferență mică între scoruri indică o decizie sensibilă la ipoteze. Nicio notă nu este procent de utilizatori, probabilitate de succes, durată sau sumă de bani.

| Criteriu | Pondere | Aproape de 1 | Aproape de 100 |
|---|---:|---|---|
| V · Potențial viral | 16% | Ai nevoie de explicații lungi pentru a aprecia rezultatul | Privitorul poate anticipa și reproduce momentul memorabil |
| O · Originalitate | 14% | Tema se schimbă, dar decizia rămâne convențională | Regula centrală schimbă felul în care planifici |
| R · Retenție estimată | 18% | Surpriza se consumă rapid | Există strategii de perfecționat și motive diferite de revenire |
| M · Monetizare | 14% | Oferta are puțină valoare fără fricțiune artificială | Extensii clare, utile și sustenabile fără a vinde victoria |
| C · Cost de dezvoltare | 12% | Set restrâns de elemente folosite repetat, cost total mic | Volum mare de artă, scenarii, servicii și întreținere |
| D · Dificultate tehnică | 10% | Stări puține, rezultate ușor de verificat | Sincronizare fină, multe stări sau simulare greu de testat |
| I · Extindere internațională | 10% | Jocul trebuie rescris în alte limbi | Regula poate fi înțeleasă prin gesturi și simboluri |
| N · Nivelul concurenței | 6% | Puține substitute apropiate identificate | Numeroase produse consacrate promit aceeași satisfacție |

**La C, D și N, un număr mare reprezintă un dezavantaj.** Pentru calcul, inversăm numai aceste trei coloane. Costul include timpul de producție și conținutul de după lansare. Dificultatea privește riscul ca soluția tehnică să nu funcționeze fiabil. Concurența este apreciată prin substitutele identificate, fără pretenția unui recensământ.

`Scor = [16V + 14O + 18R + 14M + 12(101−C) + 10(101−D) + 10I + 6(101−N)] / 100`

Retenția are cea mai mare pondere individuală. Costul și dificultatea au împreună 22% fiindcă fondatorul trebuie să poată livra și întreține produsul. Am păstrat două zecimale pentru verificarea aritmeticii. La egalitate are prioritate costul mai mic.

## 2. Clasamentul complet

| Loc | ID · Concept | V | O | R | M | C ↓ | D ↓ | I | N ↓ | Scor / 100 |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 01 · Ploaie cu retur | 91 | 90 | 79 | 68 | 29 | 32 | 95 | 53 | **78,82** |
| 2 | 02 · Timbre pereche | 84 | 90 | 77 | 73 | 34 | 38 | 94 | 48 | **77,04** |
| 3 | 03 · Schimbul de ieri | 89 | 85 | 85 | 78 | 47 | 49 | 91 | 55 | **75,90** |
| 4 | 09 · Turnul în rate | 82 | 83 | 79 | 69 | 39 | 45 | 90 | 64 | **72,88** |
| 5 | 05 · Buzunarul mareei | 72 | 84 | 85 | 78 | 54 | 59 | 87 | 55 | **70,80** |
| 6 | 07 · Curierul de vânt | 85 | 76 | 76 | 60 | 39 | 45 | 94 | 76 | **70,26** |
| 7 | 15 · Fotofiniș invers | 91 | 80 | 72 | 64 | 45 | 57 | 95 | 71 | **70,10** |
| 8 | 10 · Stația migratoare | 65 | 82 | 84 | 73 | 48 | 54 | 89 | 58 | **69,76** |
| 9 | 14 · Arhipelagul din sertar | 77 | 76 | 78 | 81 | 60 | 46 | 94 | 75 | **69,72** |
| 10 | 08 · Rețeta de joi | 68 | 79 | 81 | 80 | 48 | 42 | 74 | 72 | **69,12** |
| 11 | 06 · Orchestra de peron | 86 | 83 | 73 | 68 | 57 | 60 | 86 | 53 | **68,90** |
| 12 | 04 · Muzeul umbrelor | 84 | 78 | 69 | 65 | 51 | 53 | 95 | 59 | **68,70** |
| 13 | 16 · Biblioteca greșelilor | 71 | 86 | 80 | 79 | 67 | 39 | 62 | 49 | **68,46** |
| 14 | 11 · Grădina de ecouri | 75 | 79 | 70 | 64 | 44 | 46 | 87 | 57 | **68,30** |
| 15 | 13 · Licitația de buzunar | 69 | 81 | 85 | 77 | 52 | 62 | 76 | 60 | **68,30** |
| 16 | 12 · Ultima silabă | 83 | 82 | 75 | 69 | 62 | 47 | 41 | 63 | **64,38** |

### Cât de robustă este alegerea

Am recalculat toate cele 16 propuneri cu aceleași note, schimbând numai ponderile. Ordinea ponderilor este V, O, R, M, C, D, I, N.

| Scenariu | Ponderi în procente | Ploaie cu retur | Timbre pereche | Schimbul de ieri |
|---|---|---:|---:|---:|
| Echilibrat | 16 / 14 / 18 / 14 / 12 / 10 / 10 / 6 | 78,82 | 77,04 | 75,90 |
| Monetizare și retenție prioritare | 10 / 10 / 22 / 26 / 10 / 8 / 8 / 6 | 76,36 | 75,76 | 75,98 |
| Timp și risc tehnic prioritare | 12 / 10 / 12 / 10 / 22 / 20 / 8 / 6 | 76,32 | 73,66 | 69,50 |

Cele trei concepte rămân în frunte. În scenariul comercial, locurile 2 și 3 se inversează, iar primul loc are un avans de doar 0,38 puncte. Dacă estimarea monetizării pentru Ploaie cu retur scade de la 68 la 66, în acel scenariu ajunge la 75,84, sub scorul pentru Schimbul de ieri. În scenariul echilibrat, o scădere de 10 puncte la retenție ar duce prima idee la 77,02, sub scorul pentru Timbre pereche. Aceste sensibilități explică de ce testarea varietății și a valorii pachetului contează mai mult decât rafinarea punctajului.

## 3. Cele trei finaliste

### 01 · Ploaie cu retur — locul 1

**Public și promisiune.** Pentru cei care apreciază logica vizuală și partidele scurte, fără cronometru. „Poți uda floarea și aprinde luna cu aceeași picătură?” Ecran vertical, grădină la amurg, o urmă albastră continuă la coborâre și o lumină aurie punctată la urcare. Vârful fiecărei frunze indică direcția și în tonuri de gri.

**Regula de bază.** Pe fiecare rând, picătura trece drept printr-o celulă goală. O frunză o deplasează cu o coloană în direcția indicată, apoi se întoarce. Mișcarea continuă pe rândul următor. Când picătura ajunge la floare, licuriciul urcă prin tabla modificată. El urmează săgețile actuale și nu întoarce frunzele. Jucătorul câștigă când licuriciul ajunge la lună. La ieșirea din grilă sau ratarea țintei, traseul se oprește și poate fi revăzut.

**O problemă verificabilă pe hârtie.** Pentru această demonstrație, norul poate ploua numai în coloanele 2 și 3. Punctele sunt spații goale.

| Rând / coloană | 1 | 2 | 3 | 4 | 5 |
|---|:---:|:---:|:---:|:---:|:---:|
| Cer | Lună | Nor | Nor | · | · |
| Sus | · | → | · | · | · |
| Jos | · | · | ← | · | · |
| Sol | · | Floare | · | · | · |

Din coloana **3**, picătura ajunge la floarea din 2, dar frunza de sus rămâne orientată spre dreapta. Licuriciul iese în 3. Din coloana **2**, picătura trece prin 3 și revine în 2, întorcând ambele frunze. La urcare licuriciul traversează liber rândul de jos în 2 și frunza de sus îl trimite în 1, la lună. **Ambele alegeri udă floarea. Doar una rezolvă întoarcerea.** Acesta este și primul material de prezentare propus.

**Progres și retenție.** La început alegi norul. După ce înțelegi întoarcerea, poți răsuci înainte de ploaie o singură frunză aleasă de tine. Ulterior două ploi succesive păstrează orientările schimbate. Acest pas e important fiindcă simpla alegere între câteva coloane se poate epuiza rapid. În fiecare grădină apar flori noi pentru ierbar. Proba zilei folosește un cod comun, record local și rezultat fără soluție. Se poate reveni la zile ratate.

**Monetizare.** Prima grădină are final propriu. O achiziție permanentă adaugă grădini cu plante care modifică deciziile, de exemplu frunze care se întorc doar la a doua atingere. Păstrăm gratuită reluarea și explicarea traseului. Fără cerere măsurată pentru reguli noi, nu presupunem că o simplă schimbare de paletă se va vinde.

**De ce primește aceste note.** Un singur gest generează două trasee comparabile. Regula este discretă, animabilă cu puține elemente, fără simulare de lichide sau conectare. Este potrivită pentru clipuri, traducere și lucru individual. Retenția și veniturile sunt mai incerte decât la un sistem de combinații bogat. Un generator de niveluri bune poate deveni partea cea mai scumpă, așa că nu îl presupunem necesar la început.

**Alternative apropiate.** [Where’s My Water?](https://apps.apple.com/us/app/wheres-my-water/id449735650) și [Happy Glass](https://apps.apple.com/us/app/happy-glass/id1425793208) folosesc dirijarea apei. [Prune](https://apps.apple.com/us/app/prune/id972319818) leagă creșterea unei plante de lumină. Elementul propus aici este obligația de a pregăti prin coborâre traseul invers al unui alt călător. Evităm săparea canalelor, desenarea recipientelor și reproducerea stilului vizual al acestor jocuri.

### 02 · Timbre pereche — locul 2

**Public și promisiune.** Pentru jucători care rezolvă probleme spațiale și colecționează ilustrații. Două cărți poștale apar una deasupra celeilalte. O vulpe vrea să traverseze uscatul pe prima, iar o barcă trebuie să intre în port pe a doua.

**Decizia.** Alegi un timbru perforat în formă de L, îl rotești și îl apeși pe una dintre hărți. Peticul de uscat decupat devine apă pe harta de origine și uscat la aceleași coordonate pe harta cealaltă. O apăsare poate deschide canalul bărcii și poate completa podul vulpii. Marcajele previzualizează ambele schimbări. Transferul este permis numai între suprafețe compatibile. Obiectivul este să existe simultan două trasee continue, numai pe laturi.

**Exemplu și distribuire.** Vulpii îi lipsește un singur pătrat de pod. Barca are două ieșiri posibile. Prima variantă a timbrului deschide ieșirea scurtă, dar lasă o gaură în pod. Rotirea piesei permite ambelor personaje să plece. Animația simultană face soluția ușor de arătat. Cardul de provocare ascunde orientarea aleasă.

**Progres și ofertă.** Primele perechi cer o singură apăsare, apoi apar forme compuse și o ordine de transfer. Atlasul memorează hărțile și recordul de timbre. Pachete permanente de destinații cu mecanici noi pot fi vândute după un traseu gratuit. Nu vindem timbre consumabile.

**De ce rămâne a doua.** Are un rezultat de colecționat mai ușor de prezentat la cumpărare decât o grădină suplimentară. Cere însă citirea simultană a două hărți, verificarea conectivității și mai multă artă. O dificultate mică la control poate compromite tocmai publicul de telefon. Prima probă ar verifica dacă oamenii identifică ambele efecte fără să alterneze repetat între ecrane.

**Alternative apropiate.** [Gorogoa](https://apps.apple.com/us/app/gorogoa/id1269225754) explorează relațiile dintre imagini, [Flow Free](https://apps.apple.com/us/app/flow-free/id526641427) conectarea punctelor, iar [Railbound](https://apps.apple.com/us/app/railbound/id1636439801) organizarea căilor. Diferența urmărită este conservarea fiecărui petic de uscat între două hărți cu condiții opuse de traversare.

### 03 · Schimbul de ieri — locul 3

**Public și promisiune.** Pentru cei cărora le plac optimizarea și comicul situațiilor imprevizibile. Într-o brutărie minusculă, singurul coleg pe care îl poți angaja este propria tură de ieri.

**Decizia.** Selectezi la fiecare bătaie de ceas un post de lucru pentru brutar. La final alegi o secvență scurtă din tura încheiată. Mâine, copia ta repetă automat acea secvență în buclă. Copia acționează asupra obiectului aflat acum la post. Păstrezi secvența perfectă de frământat sau un ajutor imperfect la cuptor? Un singur brutar poate folosi un post la un moment dat. Conflictele apar pe o linie a timpului înaintea confirmării.

**Progres și distribuire.** Un ciclu de zile introduce rețete și posturi diferite. O copie înlocuiește alta, fără acumulare nelimitată. Momentul memorabil apare când colegul care a salvat o comandă ieri scoate astăzi o tavă goală. Aceeași comandă și aceeași succesiune inițială se pot transmite prin cod.

**Ofertă și risc.** O brutărie completă gratuită, apoi ateliere permanente cu utilaje ce schimbă ritmul și cu secvențe inițiale distincte. Potențialul de revenire și de monetizare e cel mai mare dintre finaliste prin combinațiile de sarcini. Verificarea tuturor coliziunilor, animațiile și lizibilitatea simultană a programului ridică însă costul. Prima probă ar cere unui jucător să prezică acțiunea copiei după mutarea unei tăvi. Dacă nu poate, umorul se poate transforma în frustrare.

**Alternative apropiate.** [Does not Commute](https://apps.apple.com/us/app/does-not-commute/id971756507) folosește trasee anterioare, [Good Pizza, Great Pizza](https://apps.apple.com/us/app/good-pizza-great-pizza/id911121200) organizează comenzi culinare, iar [Human Resource Machine](https://apps.apple.com/us/app/human-resource-machine/id1005098334) explorează instrucțiuni repetitive. Aici jucătorul selectează ce fragment al prestației proprii devine coleg reutilizabil, într-un mediu care se schimbă.

## 4. Alte 13 direcții originale

Numerele corespund identificatorilor din tabel. Fiecare idee de mai jos are o decizie centrală, un motiv de revenire, o ofertă posibilă și un motiv pentru care nu intră acum în primele trei.

### 04 · Muzeul umbrelor

**Puzzle de observație.** Muți lămpile unei săli astfel încât umbrele exponatelor să formeze o scară pentru un vizitator rămas înăuntru după închidere. O umbră îl susține numai cât timp exponatul care o produce rămâne luminat de o singură lampă. A doua lampă poate șterge o treaptă.

- **Revenire și venit.** Găsești traseul cu cele mai puține schimbări de lumină și păstrezi fotografia finală. Săli tematice cumpărate în pachete.
- **Compromis.** Transformarea arată bine fără cuvinte, dar calculul contururilor și lizibilitatea suprapunerilor cer multe teste. [Shadowmatic](https://apps.apple.com/us/app/shadowmatic/id775888026) ocupă deja o parte din spațiul puzzle-urilor cu umbre. Prima probă ar folosi doar siluete 2D.

### 05 · Buzunarul mareei

**Strategie pe ture.** O colonie de crabi salvează obiecte de pe plajă înaintea fluxului. Fiecare obiect salvat ocupă spațiu în rucsac și modifică forma digului pe care îl poți construi la următoarea retragere a apei. Scoica rară poate valora mai puțin decât o bucată de lemn care închide o breșă.

- **Revenire și venit.** Expediții pe țărmuri cu maree previzibile, obiective de conservare și colecții de forme. Se pot vinde arhipelaguri cu alte reguli de transport.
- **Compromis.** Deciziile pe termen lung susțin rejucarea. Spectatorul trebuie să înțeleagă două utilizări ale inventarului. Echilibrarea formelor și a inundării complică producția chiar pe o grilă mică.

### 06 · Orchestra de peron

**Ritm și planificare.** Dirijezi vagoane între peroane. Fiecare pasager bate un ritm la îmbarcare, iar o ușă se deschide numai în pauzele instrumentului ei. Alegi ordinea opririlor pentru ca toți pasagerii să ajungă la destinație fără să dispară pauza următoare.

- **Revenire și venit.** Soluția produce o frază muzicală care se poate reda și distribui. Trupe și seturi de sunete originale în pachete. Pulsul este redat și vizual.
- **Compromis.** Muzica oferă un motiv distinct de distribuire. Sincronizarea audio pe Android, licențele și varianta pentru joc fără sunet fac din acest proiect o alegere mai bună pentru un fondator cu experiență audio.

### 07 · Curierul de vânt

**Îndemânare cu un deget.** Un zmeu livrează scrisori. Cât ții apăsat, coboară și strânge vânt în plic. Când eliberezi, rafala stocată împinge următorul zmeu din șir. Trebuie să salvezi scrisoarea prezentă fără să distrugi următoarea livrare.

- **Revenire și venit.** Trasee fixe cu două sau trei livrări, recorduri de precizie și concurs între prieteni prin cod. Zmee și trasee opționale.
- **Compromis.** Ratarea ultimei cutii poștale poate produce clipuri bune. Oferta cosmetică este slabă fără atașament față de zmeu. Numeroase jocuri cu o singură atingere concurează pentru același public, inclusiv Geometry Dash.

### 08 · Rețeta de joi

**Gestionare relaxantă.** Conduci o cantină cu un singur borcan de fermentare. Ce păstrezi azi din ingrediente devine condimentul obligatoriu al următoarei zile. Meniul săptămânii este vizibil de la început. Poți refuza o comandă populară azi ca să pregătești masa comunitară de joi.

- **Revenire și venit.** Reiei o săptămână simulată pentru a servi familii diferite. Un caiet păstrează rețetele reușite. Vinzi piețe noi cu ingrediente și constrângeri locale.
- **Compromis.** Conținutul are valoare clară ca pachet, însă ilustrațiile, adecvarea culturală și explicațiile despre ingrediente cresc costul. Tema culinară are deja concurenți puternici precum [Cooking Fever](https://apps.apple.com/us/app/cooking-fever-restaurant-game/id714796093).

### 09 · Turnul în rate

**Construcție tactică.** Pentru a salva locatarii dintr-un turn în creștere poți împrumuta o grindă dintr-un etaj viitor. Când ajungi la acel etaj, lipsește exact grinda folosită. Vezi în avans planurile și alegi când merită să creezi o datorie structurală. Sprijinul se calculează pe celule, fără fizică liberă.

- **Revenire și venit.** Aceleași etaje în altă ordine schimbă soluția. Distribui secvența salvării sau a prăbușirii. Pachete de planuri cu materiale speciale.
- **Compromis.** Cel mai apropiat urmăritor al finaliștilor. Are un moment vizual puternic, dar jucătorul poate percepe prăbușirea târzie ca arbitrară dacă nu mai vede de unde a împrumutat grinda. Un istoric vizibil ocupă spațiu pe telefon.

### 10 · Stația migratoare

**Microstrategie de transport.** Șinele sunt fixe. Stațiile merg pe jos, câte o intersecție după fiecare tren, în direcția votată de pasagerii coborâți. Alegi pe cine preiei pentru a muta destinația suficient de aproape de următorul grup.

- **Revenire și venit.** Hărți cu populații și obiective noi, plus un mod de eficiență pe ture limitate. Regiuni cu alte reguli de vot, deblocate permanent.
- **Compromis.** Planificarea oferă profunzime comparabilă ca intenție cu Mini Metro. Trebuie însă arătate intențiile mai multor grupuri simultan, iar cauza unui rezultat bun se pierde într-un clip foarte scurt.

### 11 · Grădina de ecouri

**Memorie spațială.** Atingi pietrele dintr-un iaz. Florile se deschid doar unde se întâlnesc două unde de aceeași vârstă. După fiecare înflorire, floarea devine o piatră activă pentru mutarea următoare. Undele avansează pe ture discrete, cu opțiune de pauză.

- **Revenire și venit.** Compui modele simetrice pentru un album și refaci provocările cu mai puține atingeri. Anotimpuri vizuale și iazuri suplimentare.
- **Compromis.** Oferă imagini atractive, dar multe unde concurente pot ascunde cauza reușitei. Un public care urmărește relaxarea s-ar putea să nu plătească pentru dificultate în plus.

### 12 · Ultima silabă

**Joc de petrecere pe același telefon.** Fiecare participant desenează un obiect al cărui nume începe cu ultima silabă a răspunsului precedent. Următorul jucător alege ce crede că vede și continuă lanțul. La final grupul vede unde o interpretare a schimbat povestea. Participanții validează cuvintele, fără recunoaștere automată.

- **Revenire și venit.** Lanțuri comice, teme de familie și seri repetate cu prietenii. Pachete lingvistice pregătite editorial și moduri de grup.
- **Compromis.** Distribuirea poate fi naturală, cu acordul participanților. Despărțirea în silabe, variantele dialectale și exemplele trebuie refăcute pentru fiecare limbă. Cea mai slabă potrivire pentru lansare internațională simultană.

### 13 · Licitația de buzunar

**Joc de cărți solo.** Licitezi pentru exponate folosind acțiunile de care ai nevoie mâine. Dacă promiți două restaurări ca să obții un vas rar, pierzi acele acțiuni din tura viitoare. Rivalii au preferințe vizibile. Nu există monedă cumpărată sau premii cu valoare reală.

- **Revenire și venit.** Reconstruiești colecții cu condiții diferite și descoperi combinații între exponate. Muzee și pachete fixe de cărți cu conținut vizibil înaintea cumpărării.
- **Compromis.** Echilibrul dintre datorie și câștig favorizează rejucarea. Este greu de explicat rapid și de verificat că adversarii rămân credibili la toate combinațiile de obligații.

### 14 · Arhipelagul din sertar

**Organizare și explorare.** Fiecare obiect așezat într-un sertar are o linie de coastă pe partea inferioară. La închidere, sertarul se întoarce și devine o hartă. Trebuie să faci loc obiectelor și să lași un canal navigabil de la far la port.

- **Revenire și venit.** Redeschizi un sertar pentru a obține insule opționale. Case cu obiecte și hărți diferite se potrivesc unei oferte pe capitole.
- **Compromis.** Dezvăluirea hărții poate atrage atenția. Fiecare piesă necesită două reprezentări lizibile și o previzualizare. [Unpacking](https://apps.apple.com/us/app/unpacking/id6450058135), [A Little to the Left](https://apps.apple.com/us/app/a-little-to-the-left/id1613352146) și Tidy Room! fac categoria competitivă. Costul artistic este mai mare decât la Timbre pereche.

### 15 · Fotofiniș invers

**Curse contra propriei înregistrări.** Primești fotografia de final a unei curse de jucării. Ai voie să pui frâne magnetice pe pistă, însă fiecare frână funcționează numai pentru prima mașină care o atinge. Scopul este să refaci ordinea și distanțele din fotografie, inclusiv o egalitate intenționată.

- **Revenire și venit.** Alături de fotografia țintă vezi cadrul obținut. Poți trimite prietenilor ținte generate dintr-o cursă validă. Pachete de piste și vehicule decorative.
- **Compromis.** Diferențele minuscule de la sosire au potențial vizual ridicat. E necesară aceeași simulare pe dispozitive diferite și o toleranță de scor ușor de explicat. Repetarea reglajelor poate obosi repede.

### 16 · Biblioteca greșelilor

**Deducție narativă.** Fiecare carte dintr-o bibliotecă descrie același eveniment din alt punct de vedere. Ai voie să muți o singură greșeală de tipar dintr-un volum în altul. O oră corectată repară alibiul unui personaj, dar introduce o contradicție în mersul trenurilor din altă carte.

- **Revenire și venit.** Găsești versiunea compatibilă cu toate dovezile și deblochezi fișele personajelor. Cazuri complete vândute pe volume, cu primul caz gratuit.
- **Compromis.** Un sistem de interacțiune simplu poate susține o ofertă editorială distinctă. Fiecare caz are nevoie de verificare logică și rescriere în alte limbi. AI poate propune variante, dar un om trebuie să garanteze unicitatea soluției.

## 5. De ce alegem doar Ploaie cu retur

| Întrebarea decisivă | Ploaie cu retur | Timbre pereche | Schimbul de ieri |
|---|---|---|---|
| Ce vede spectatorul fără explicații? | O picătură și drumul înapoi al luminii | Două hărți transformate prin același gest | Un coleg care repetă o acțiune într-un context nou |
| Ce trebuie să învețe jucătorul? | Frunza se întoarce după trecerea apei | Uscatul scos dintr-o hartă apare în cealaltă | Ce secvență se repetă și când apar conflicte |
| Care este riscul comercial? | Se epuizează repede variantele care merită cumpărate | Hărțile duble reduc accesibilitatea | E costisitor să produci și să testezi ateliere noi |
| Ce putem testa înainte de cod? | Săgeți, jetoane și predicția ambelor trasee | Două grile suprapuse și decupaje | O linie a timpului cu două seturi de acțiuni |

**Alegerea mea este Ploaie cu retur.** Piața oferă exemple de puzzle-uri lizibile internațional și de competiție intensă pentru atenție. Recenziile cer o relație mai clară între decizie și eșec. Propunerea face rezultatul fiecărei mutări vizibil pe aceeași tablă și permite testarea ieftină a celei mai importante presupuneri. Nu aș finanța încă o campanie, un generator automat, un clasament public sau un magazin de obiecte cosmetice.

### Plan de validare propus, numai după aprobare

Pragurile de mai jos sunt **criterii interne de decizie propuse**, stabilite înainte de test. Nu sunt statistici de piață, rezultate obținute sau estimări de retenție.

1. **Înțelegerea regulii.** Pregătim șase probleme pe hârtie și recrutăm 12 persoane, jumătate obișnuite cu puzzle-uri logice și jumătate ocazionale. După o demonstrație, cerem fiecăreia să indice floarea, ieșirea licuriciului și motivul, pe o grilă nevăzută. Trecem mai departe dacă cel puțin 9 din 12 prezic ambele rezultate și explică întoarcerea. Un răspuns ghicit nu ajunge.
2. **Dorința de a continua.** După trei probleme încheiem sarcina obligatorie. Lăsăm la alegere o altă grădină, fără recompensă. Căutăm cel puțin 7 din 12 care o încep spontan. Observăm separat cine își schimbă planul după eșec. Un test moderat de acest fel este vulnerabil la politețe și nu măsoară D1.
3. **Varietatea.** Comparăm alegerea simplă a norului cu versiunea în care se poate întoarce dinainte o frunză, alternând ordinea între participanți. Dacă jucătorii epuizează coloanele la întâmplare, reducem încercările oarbe prin previzualizare și o alegere suplimentară reală. Păstrăm reluările gratuite. Repetăm cu alt grup după o singură revizie. Dacă regula rămâne neclară sau continuarea voluntară e slabă, oprim investiția și reevaluăm Timbre pereche.
4. **Promisiunea publicitară.** Abia după autorizarea unei versiuni jucabile, comparăm o demonstrație cu pauză înaintea întoarcerii și una cu soluția completă, pe aceeași tablă. Urmărim începerea și rezolvarea problemei de către cei atrași, împreună cu distribuirile. Nu folosim scene care lipsesc din joc.
5. **Retenția și plata.** Într-un pilot ulterior, măsurăm revenirea exactă în zilele 1 și 7, apoi 30, și interesul pentru un capitol suplimentar cu reguli diferite. Cererea comercială se validează prin achiziții reale cu preț și conținut clare. Folosim calculul de contribuție din [studiu](MARKET_RESEARCH.md) înaintea promovării plătite.

**Limitele originalității.** Am construit combinații proprii de reguli și am identificat substitute relevante. Pentru reperul de catalog am verificat numele și identificatorii în [Boltshorts, Mobile Games Data, CC BY 4.0](https://boltshorts.com/data/), [versiunea arhivată din 4 noiembrie 2026](https://github.com/phescobbar/mobile-games-data/tree/bfc45978439ad11a868d91113662ee235a941264), și în fișele AppOrbit citate în studiu. Trimiterile către magazine identifică jocurile apropiate. Comparațiile sunt de design, fără testare directă a produselor. Un catalog selectiv nu permite garantarea unicității mondiale. Înainte de alegerea titlului comercial, trebuie verificate denumirile, mărcile, jocurile independente similare și proveniența elementelor vizuale sau sonore.

**Decizia solicitată fondatorului** este aprobarea sau respingerea direcției Ploaie cu retur. Proiectul rămâne în etapa de cercetare până la răspuns.
