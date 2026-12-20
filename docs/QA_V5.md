# MIEZ V5 · Raport QA și comparație cu V4

[**Joacă V5**](https://miez-tei-v5.vercel.app/) · [Preview Vercel](https://miez-tei-v5-3lcen22r1-dionisweb.vercel.app/) · [V4](https://miez-tei-v4.vercel.app/) · [Economie și progres](ECONOMY_V5.md) · [Blender, validare și licențe](ASSETS_V5.md)

**Stare** · Prototip web jucabil, cu trei afaceri operabile, două spații de servicii și cinci treceri. Verificat în Chromium cu randare software. Nu am o măsurătoare V5 pe iPhone, iPad sau Android. Valorile de 60 FPS în brutărie și 30 FPS afară sunt observațiile utilizatorului pe V4. Obiectivele de 60 și 30 FPS pentru V5 rămân de verificat pe dispozitive fizice.

## Dispariția copacilor

Am deplasat camera pe trotuar, cu personajul la z = 6, x de la 4 la 2, azimut 1,36, zoom 0,93 și înclinare 0,54. Într-un canvas de 760 × 488 am urmărit un punct din coroană, la coordonatele (6,784, 3,4, 7,283). Poziția era încă în cadru când semnul distanței față de planul de decupare s-a schimbat.

| x | Proiecție V4 în pixeli | Distanță semnată la plan, m |
|---:|---:|---:|
| 4 | 310, 251 | +0,707 |
| 3,5 | 316, 278 | +0,288 |
| 3 | 323, 309 | −0,132 |
| 2,5 | 332, 344 | −0,551 |
| 2 | 341, 386 | −0,970 |

[În V4](../src/v4/world.ts#L109), materialele cartierului primeau același plan local, actualizat după direcția privirii și poziția focală, cu decalaj de 5,15 m afară sau 5,82 m în interior. Planul tăia fragmente din coroană și obiecte de prim-plan chiar și atunci când celula trecea testul de vizibilitate. Acesta este mecanismul reprodus. Nu am atribuit toate disparițiile posibile de pe telefon aceleiași cauze.

| V4 · plan global | V5 · aceeași traiectorie după corecție |
|---|---|
| ![V4 la x4](../screenshots/v5/iterations/a-4.jpg) | ![V5 la x4](../screenshots/v5/iterations/b-4.jpg) |
| ![V4 la x2](../screenshots/v5/iterations/a-2.jpg) | ![V5 la x2](../screenshots/v5/iterations/b-2.jpg) |

- [Camera](../src/v5/world.ts) păstrează planele de proiecție la 0,26 și 78 m. Am eliminat planul global. Vizibilitatea fațadelor ține cont de intersecția segmentului de privire cu volumul clădirii. Interioarele se deschid când intri. Un reper deasupra personajului ajută când frunzișul se interpune.
- [Cartierul](../src/v5/district.ts) combină instanțele după material și geometrie. Celulele de 5 m separă și modulele arhitecturale. Volumul fiecărei instanțe folosește geometria transformată, cu marjă de 18 cm și extensie în direcția umbrei proiectate. Sfera grupului static este calculată înaintea compactării. Matricile se rescriu la schimbarea vizibilității sau a nivelului de detaliu.
- [LOD](../src/v5/quality.ts) reduce densitatea frunzișului și ornamentelor în două trepte la distanță. Pragurile de îndepărtare sunt 24 și 42 m, iar cele de revenire sunt 19 și 37 m. Trunchiurile și volumele principale rămân. Frunzele nu proiectează individual umbre dinamice. Pot exista diferențe de densitate la trecerea pragului.
- [Vehiculele](../src/v5/trafficModels.ts) testează fiecare poziție cu o sferă de 4,9 m înainte de a scrie simultan caroseria, farurile, roțile și contactul cu solul. Testul implicit pe sfera inițială a grupului mobil este dezactivat. Circulația rulează cu pas fix, cu prioritate pentru pietoni, frânare și rotirea roților după distanță.
- [Personajele](../src/v5/actors.ts) trec la modelul simplificat peste 10 m și revin sub 8 m. La peste 19 m scheletul se actualizează mai rar, cu revenire la 16 m. Translația continuă la fiecare cadru. Schimbarea modelului păstrează animația și obiectele atașate.

[Testul vizual](../tests/visual5.mjs) repetă traseul în nouă poziții la 940 × 620. Pentru toate nouă, punctul urmărit a rămas în frustum și în dreptunghiul ecranului, cu zero plane locale pe materialele verificate. Am inspectat separat imaginile. Testul geometric nu dovedește vizibilitatea fiecărui pixel din toate unghiurile. La o rotație apropiată pot intra în cadru un perete lateral sau o coroană între cameră și personaj.

## Iterații vizuale inspectate

| Pas | Observație și schimbare |
|---|---|
| A | [V4 în mișcare](../screenshots/v5/iterations/a-2.jpg). Tăierea coroanei apare înaintea marginii ecranului. |
| B | [Planul eliminat](../screenshots/v5/iterations/b-2.jpg). Frunzișul persistă. Am ajustat unghiul exterior implicit și reperul personajului. |
| C | [Intrarea Flora](../screenshots/v5/iterations/c-east.jpg) și [rafturile](../screenshots/v5/iterations/c-flora.jpg). Buchetele mici aveau prea multe poligoane. |
| D | [Petale simplificate](../screenshots/v5/iterations/d-flora.jpg). În aceeași vedere de dezvoltare, de la 344.408 la 206.432 triunghiuri. [Studiul personajului](../screenshots/v5/iterations/d-face.jpg) a precedat modificările de păr, ochi și șorț. |
| E | [Comanda de buchet](../screenshots/v5/buchet.jpg), [banca](../screenshots/v5/banca.jpg), [decorul](../screenshots/v5/decor.jpg). Verificarea comenzilor tactile și a mesajelor, inclusiv când meniul ține timpul pe loc. |
| F | [Detalii Blender](../screenshots/v5/f-face.jpg), [personalizare](../screenshots/v5/personalizare.jpg), [engleză](../screenshots/v5/english.jpg) și [cadru vertical](../screenshots/v5/cinema.jpg). Verificarea încadrării și a revenirii din modul fără HUD. |
| G | [Stradă](../screenshots/v5/f-street.jpg), [promenadă](../screenshots/v5/f-far.jpg), [noapte](../screenshots/v5/f-lights.jpg) și [Dock 9](../screenshots/v5/f-depot.jpg) după LOD pentru actori. În vederea spre stradă de 940 × 620, 421.136 → 261.110 triunghiuri cu 226 apeluri. Din promenadă, 527.806 → 291.956 cu 233 apeluri. |

| Cartier V4 | Cartier V5 |
|---|---|
| ![Strada V4](../screenshots/v4/cartier.jpg) | ![Strada V5](../screenshots/v5/cartier.jpg) |
| ![Brutăria V4](../screenshots/v4/brutarie.jpg) | ![Brutăria V5](../screenshots/v5/brutarie.jpg) |

## Rezultate

Am folosit Node.js 24, `npm ci`, Chromium 156.0.8078.79 și Playwright în Cloud. Rulările din browser folosesc SwiftShader. Scenariile tactile controlează ceasul jocului pentru a verifica determinist acțiunile. Măsurarea performanței are o rulare separată.

| Comandă | Rezultat |
|---|---|
| `npm test` | 101 teste trecute. Include scenariile istorice, V4 și V5, coliziuni, semafoare și reluarea în mers, LOD, grafică, contabilitate și compatibilitate. |
| `npm run test:compat` | 22 teste istorice V3 executate împotriva modulelor V5. |
| `npm run build` | TypeScript și build Vite reușite, țintă Safari 16.4 și ES2022. |
| `npm run test:ui` | 35 verificări cu captură. Producție, reluare, contracte, program memorat, angajări, mutare, rotație, călătorii, credit, buchet, ridicare și descărcare, limbă, joystick, ascundere și restabilire HUD. Verificarea lățimilor a inclus pragul tactil de 44 px. |
| `npm run test:visual` | Nouă poziții în mișcare și opt vederi. În brutărie și în scena nocturnă, zero pixeli diferiți din 582.800 la redesenarea aceluiași cadru și zero erori WebGL în verificare. |
| `node --import tsx tests/economy5.mjs` | Două scenarii de câte două ore simulate, cu reîncărcare la fiecare zi. [Rezultate și limite](ECONOMY_V5.md). |
| Validator Khronos | Zero erori și zero avertismente pentru fiecare dintre cele trei fișiere GLB. [Rapoarte](ASSETS_V5.md). |

## Profilare

`npm run profile` folosește DPR 1, două cadre de încălzire și opt probe pe vedere. Citirea sincronă a unui pixel include așteptarea după GPU-ul software. FPS reprezintă 8.000 împărțit la suma celor opt durate în ms. Apelurile și triunghiurile sunt din ultimul cadru al seriei. Contorul din joc folosește separat intervalele reale dintre cadrele desenate, cu pauzele excluse.

| Vedere | Buffer | Apeluri | Triunghiuri | Mediană ms | FPS software |
|---|---:|---:|---:|---:|---:|
| Brutărie · Înalt | 390 × 844 | 152 | 207.200 | 772 | 1,30 |
| Brutărie · Eco | 390 × 844 | 153 | 203.488 | 792 | 1,25 |
| Stradă · Înalt | 390 × 844 | 182 | 170.992 | 800 | 1,22 |
| Stradă · Eco | 390 × 844 | 182 | 170.992 | 899 | 1,10 |
| Brutărie · Înalt | 1280 × 820 | 169 | 297.944 | 2.486 | 0,39 |
| Brutărie · Eco | 1124 × 720 | 170 | 297.946 | 1.909 | 0,50 |

În [raportul V4](QA_V4.md), strada la 390 × 844 pe Înalt avea 188 de apeluri și 239.864 triunghiuri. În aceeași configurație, V5 are 182 și 170.992. În brutărie pe Înalt la 390 × 844, numărul de apeluri a coborât de la 153 la 152, iar cel al triunghiurilor a crescut de la 188.976 la 207.200. În camera largă la 1280 × 820, creșterea e mai mare, de la 203.132 la 297.944. Se desenează mai mulți actori și elemente ale orașului. Pe ecranul mic la DPR 1, Eco nu a redus timpul median în această rulare. Seria scurtă și hardware-ul software nu permit o predicție pentru dispozitive reale.

**Auto** urmărește percentila 75 pe ferestre de cel puțin 1,6 s și 12 cadre. Două ferestre grele consecutive coboară scala cu 10 puncte procentuale până la 70%, apoi trec la ținta de 30 FPS. Recuperarea necesită cinci ferestre rapide pentru o treaptă de rezoluție și nouă pentru revenirea la 60 FPS. Profilul Eco folosește umbre 1024² în loc de 1536² și plafonează rezoluția la 810.000 de pixeli înaintea scalei dinamice. Înalt permite 2.050.000. În Pauză → Contor FPS apar media, timpul mediu între cadre și scala.

**Verificarea rămasă pe hardware** include mers și alergare până la Flora, rotație în jurul teiului și schimbarea profilului pe aceeași rută timp de 10 minute. De urmărit pe iPhone, iPad și un Android mai slab sunt temperatura, scăderea frecvenței după încălzire, stabilitatea la 16,7 / 33,3 ms, revenirea din fundal și memoria la schimbarea orientării. Nu am rulat aceste probe.

## Livrare, salvări și limite

Buildul static V5 se află într-un proiect Vercel separat de V4. Am verificat răspunsul HTTP 200 pentru ambele linkuri V5 și identificatorii de conținut ai celor 22 de fișiere publicate față de SHA-1 local. Testele Playwright au rulat pe buildul servit local. Păstrează același link pentru continuarea partidei. Browserul izolează stocarea pe domenii. La prima pornire pe aceeași origine se încearcă V4, apoi V3, iar rezultatul se salvează în `miez-v5`. O partidă de pe domeniul V4 nu apare automat pe domeniul V5. Nu există sincronizare în cloud.

- Traficul animat circulă pe bulevard. Străzile laterale nu constituie o rețea rutieră completă. Achiziția și conducerea mașinii personale au rămas în afara acestei versiuni. Ar necesita viraje, prioritate în intersecții, coliziuni, parcarea și reluarea vehiculului condus, inclusiv la revenirea din fundal.
- Clădirile rezidențiale și o parte din vitrine sunt decor. Sunt accesibile Miez, Zori, Flora, Forma și Dock 9. Angajații din brutărie au ture, experiență și programe. Specialiștii din Zori și Flora au automatizări mai simple. Amplasarea liberă se aplică celor trei piese din brutărie, nu întregului echipament industrial.
- Modul cinematic permite panoramare limitată în jurul jucătorului, rotire, înclinare, zoom, decupaj 9∶16 și ascunderea comenzilor. Dubla atingere le readuce. Captura și înregistrarea folosesc funcțiile dispozitivului.
- Interfața principală este în română și engleză. Traducerea se aplică frazelor din DOM. Anumite texte dinamice, etichetele de pe modelele 3D, stările de încărcare și unele atribute de accesibilitate pot rămâne în română. Nu există audit complet de localizare sau VoiceOver.
- **Unity.** Păstrăm varianta web ca referință testabilă în Safari. [Evaluarea anterioară](UNITY_V4.md) rămâne relevantă. Înainte de conversie aș compara o scenă URP cu aceeași traiectorie, aceleași două geometrii de personaj, materiale PBR și un segment de trafic. Prima condiție de migrare este paritatea simulării pe aceleași comenzi și salvări V3–V5, apoi un beneficiu măsurat pe hardware. TypeScript, UI-ul DOM și geometria procedurală vor necesita portare. Windows permite lucrul în Unity și pe Android. Pentru buildul nativ iOS sunt necesare macOS și Xcode, local sau pe un serviciu autorizat. Nu am utilizat servicii plătite, nu am compilat aplicații native și nu am schimbat proiectul Unity.
