# Verificări și economie · V8

[Reguli și cercetare](EMPIRE_V8.md) · [Capturi](../screenshots/v8)

## Mediu și reproducere

Node 24.22.3, npm ci, npm run dev. Am testat și într-o copie de lucru izolată, fără src/v7 sau testele V7. Pentru reproducere din rădăcina ramurii rulează în ordine

```sh
npm ci
npm test
npm run build
npm run economy
npm run test:ui
node --import tsx tests/lesson8.mjs
npm run profile
```

108 teste automate trecute, inclusiv 7 pentru V8. Am verificat traseul inițial fără capital injectat, limitele stocurilor, costul și duplicarea instalațiilor, accesul pe grila de 25 cm, mutările, demonstrațiile, recuperarea după sold zero, expirarea contractelor, rezervarea livrărilor, reluarea salvărilor, diferențele între afaceri și ceasul întors. TypeScript și Vite au trecut. Testele UI folosesc Chromium cu SwiftShader. Browserul fizic Safari, un iPhone, un iPad și un Android real nu au fost testate.

## Simulare economică

[Scriptul](../tests/economy8.mjs) pornește de la starea inițială pentru fiecare strategie. Încearcă cel mult o operațiune manuală de producție la trei secunde, decide investițiile la fiecare secundă, acceptă contracte când are peste 45 L și verifică reluarea la fiecare prag. Deplasările și timpul de citire al unui om nu sunt simulate. Timpii sunt optimistici. Soldul include cheltuielile și nu reprezintă profitul total.

| Strategie | 5 min | 30 min | 60 min | 120 min | Intrare în rețea |
|---|---|---|---|---|---|
| Volum | II · 60 L | III · 4.384 L | IV · 21.162 L | V · 42.912 L | 63 min 48 s |
| Artizan | II · 254 L | IV · 7.578 L | IV · 33.984 L | V · 62.473 L | 63 min 40 s |
| Angro și filiale | II · 187 L | IV · 79 L | IV · 19.857 L | V · 41.603 L | 65 min 49 s |

- Volum cumpără trei trepte de echipament. Produce 12.220 de vânzări în două ore, cu 5.293 de produse expediate. Acumularea aluatului este un motiv pentru a compara cuptorul cu ambalarea.
- Artizan trece la rețete premium când are lichidități. Realizează 6.518 vânzări și 3.285 expedieri. Are soldul cel mai bun în aceste condiții. Diferența de marjă merită testată cu jucători.
- Angro deschide și dotează ambele filiale. Realizează 8.816 vânzări MIEZ și 3.861 expedieri. Soldul scade la 79 L la 30 minute. Testul nu activează opțiunile locale speciale, verificate separat în testele unitare.

Primele opt produse au permis extinderea în secunda 47 în toate cele trei simulări. Numărul de operațiuni manuale de producție la cinci minute este 84, 69 și 73. Sunt multe acțiuni. În playtest trebuie urmărite momentul în care este descoperită instruirea și timpul dintre două vizite repetitive.

Comenzile Bistro Iris, Hotel Arc și Opera cer un volum variabil în 90 s. Costă 20 L, oferă 80 L sau 125 L și o stea. Intervalul de 120 s între acceptări limitează matematic prima oră la cel mult 30 de contracte închise. Ultima etapă cere 32. Se poate produce și investi în paralel. Cele trei politici automate au onorat toate contractele, ceea ce semnalează un risc de dificultate prea mică după automatizare. Testul de expirare lasă deliberat o comandă incompletă. Concurența este presiune sezonieră pe preț și cerere, fără adversar autonom.

### Reveniri simulate

După patru ore de simulare continuă urmează 30 de reveniri la 24 h, cu câte cinci minute de comenzi și parteneriate. Nu sunt zile observate la utilizatori.

| Strategie | Ziua 7 · parteneri / sold | Ziua 30 · parteneri / sold |
|---|---:|---:|
| Volum | 8 / 5.185 L | 14 / 119.200 L |
| Artizan | 8 / 40.237 L | 14 / 112.835 L |
| Angro | 7 / 57.722 L | 14 / 5.047 L |

Prețul partenerului n este 9.000 × n. Beneficiul este un spor de preț la expediere, în trepte. Unele investiții consecutive nu schimbă imediat prețul rotunjit. Ultima parte poate deveni repetitivă. Soldul nu are plafon în joc activ.

Managerul permite 20% din maximum două ore pe absență, deci cel mult 24 minute de simulare. Nu acceptă contracte și nu cumpără extinderi offline. Se păstrează cel mai mare marcaj de timp. Întoarcerea ceasului nu dublează plata. Avansurile repetate, editarea locală și două file simultane nu pot fi securizate complet fără o autoritate externă. Cheia miez.empire.8 este separată de V6 și V7. Nu importăm economiile lor. Salvarea invalidă se copiază la cheia .backup înainte de reinițializare.

## Inspecții vizuale și interacțiune

1. [Atelier](../screenshots/v8/01-workshop.jpg). Am remediat accesarea poziției de expediere înainte de deblocare. Primul traseu tactil a transferat două bucăți prin aluat, copt și cutii. După vânzare și reîncărcare soldul a fost 40 L.
2. [Extindere](../screenshots/v8/02-bakery.jpg) și [mutare](../screenshots/v8/layout.jpg). Pe o salvare de etapă am deplasat masa în spațiul lateral. Am verificat poziția în starea salvată.
3. [Patiserie](../screenshots/v8/03-premium.jpg). Am verificat încadrarea echipei, vitrina, rafturile și marcajul activ. Pe [acest parcurs separat](../tests/lesson8.mjs), cu bani și opt vânzări pregătite, am apăsat extinderea, am [instalat malaxorul](../screenshots/v8/installation.jpg), am angajat-o pe Mira, am făcut [demonstrația](../screenshots/v8/lesson.jpg) și am verificat creșterea experienței automate.
4. [Fabrică](../screenshots/v8/04-factory.jpg) și [francize](../screenshots/v8/05-franchise.jpg). Prima încadrare tăia postul 6. Am mărit raza camerei, am adăugat structura industrială și rampele laterale. Am verificat [rotirea](../screenshots/v8/orbit.jpg) prin modificarea coordonatelor proiectate după tragere.
5. [Zori](../screenshots/v8/zori.jpg) și [Flora](../screenshots/v8/flora.jpg). Am comutat locațiile și am verificat accesul la postul central, [engleza la 320 × 640](../screenshots/v8/english.jpg), [modul cinematic](../screenshots/v8/cinema.jpg) și [tableta la 1024 × 768](../screenshots/v8/tablet.jpg). Etapele avansate folosesc stări pregătite, separate de simulările economice pornite de la zero.

## Randare

Contoare Three.js la 390 × 844 în rularea UI finală. Sunt valori pentru cadrele capturate, fără extrapolare la FPS.

| Scenă | Apeluri de desenare | Triunghiuri |
|---|---:|---:|
| Atelier | 40 | 39.980 |
| Brutărie | 51 | 52.152 |
| Patiserie premium | 57 | 64.960 |
| Fabrică | 64 | 81.368 |
| Francize | 68 | 87.040 |
| Zori | 18 | 41.952 |
| Flora | 15 | 93.784 |

Elementele suplimentare sunt grupate pe material, angajații și clientul folosesc modele cu detaliu redus, iar umbrele de contact evită o trecere de umbre globale. La cadre lente se reduce densitatea pixelilor și apoi frecvența urmărită. Nu am confirmat 60 sau 30 FPS pe dispozitive fizice. Flora are cel mai mare cost geometric din eșantion. Mai trebuie măsurate memoria, temperatura, vizibilitatea la zoom extrem și tremurul în mișcare.

## Ce trebuie urmărit cu jucători

Pornește fără explicații externe. Notează timpul până la vânzare, până la prima angajare și până la prima demonstrație reușită. Cere explicația blocajului înainte de a sugera un upgrade. La 30 de minute verifică dacă jucătorul distinge profitul de sold, iar la două ore dacă mai există decizii după automatizare. Pentru zilele 7 și 30 separă revenirile spontane de cele programate. Nu există rezultate de retenție umană în acest raport.
