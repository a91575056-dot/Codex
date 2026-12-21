# MIEZ Premium · economie, verificări și playtest

[Versiune jucabilă](https://miez-premium-v10.vercel.app/) · [Decizii UX și variante](DESIGN_V10.md) · [Galerie](../screenshots/v10)

## Reproducere

Node 24.22.3, Chromium Linux și WebGL software. Am izolat sursele de joc și testele fără directoarele V7/V9. Versiunea V10 folosește cheia locală miez.tycoon.10. Nu importă și nu suprascrie economia V8 sau V9. Limba și sunetul folosesc preferințele comune. Versiunile anterioare se joacă din ramurile proprii.

```sh
npm ci
npm test
npm run build
npm run test:ui
node --import tsx tests/lesson10.mjs
npm run profile
npm run economy
npm run economy -- --awards
node --import tsx tests/management10.mjs
```

117 teste trecute în total, dintre care 9 specifice V10. Compilarea TypeScript, buildul Vite, scenariile Playwright, profilarea și simulările au trecut. Pentru Chromium în altă locație configurează CHROMIUM_PATH. Capturile folosesc profilarea locală cu parametrul ?profile.

## Parcurs și rezultate economice

În [simulator](../tests/economy10.mjs), politicile încep cu 24 L și 12 unități de făină. Prima extindere cere 8 vânzări și 50 L, apoi devin obligatorii demonstrațiile, managerul, comenzile și rezultatele punctelor secundare. Pentru rețea se cer printre altele 450 de livrări, 3 gale, 5 medalii pe fiecare rețetă, o ramură de tehnologie completă și câte 30 de produse vândute de Zori și Flora.

Rezultate cu recompense revendicate la fiecare minut simulat. Operațiunile manuale numără comenzile de producție acceptate. Simulatorul nu măsoară deplasarea, apăsările de navigare sau timpul uman de decizie.

| Strategie | 5 min, operațiuni / produse | 30 min, etapă / sold | Acces rețea, min și sec | 2 h, vândute / sold L | Francize zilele 7 / 30 |
|---|---:|---:|---:|---:|---:|
| Volum | 33 / 70 | Patiserie / 2.899 | 109:24 | 12.450 / 72.698 | 9 / 13 |
| Artizan | 32 / 68 | Fabrică / 10.995 | 93:32 | 12.535 / 192.056 | 13 / 17 |
| Angro | 31 / 70 | Fabrică / 301 | 103:33 | 12.961 / 106.308 | 10 / 14 |

Fără revendicări, rețeaua apare la 105:18, 93:25 și 105:35. Fluxul se schimbă când investițiile se fac mai devreme. La cinci minute, fără angajări sau contracte, politica manuală ×1 a consumat 100 de comenzi pentru 42 de vânzări, iar ×3 a consumat 63 pentru 84. La 30 minute valorile sunt 600/249 și 374/512. Automatizarea timpurie contează mai mult decât loturile singure.

Artizan conduce clar la numerar. Angro expediază 8.233 de unități în două ore față de 7.136 pentru Artizan. Strategiile folosesc și ordine diferite de investiții. Aceste rezultate indică un risc de dezechilibru și inflație, fără să izoleze efectul specializării. Ploaia și reducerile rivale reduc cererea la 2 față de 4 primăvara, festivalul o ridică la 6, înainte de reputație. Concurența este un eveniment programat. În testul industrial separat automatizarea singură a ratat gala și a terminat cu 5.322 L. Schimbarea rețetei a onorat gala și a dus soldul la 5.861 L.

Jurnalul cuprinde 36 de trofee, 5 misiuni principale, două secundare și două provocări UTC. Colecția înregistrează medaliile celor trei rețete. Fiecare 100 XP oferă 12 L. La cinci ore, fiecare politică revendicase 42 de obiective. Pe o copie reluată din salvarea fiecăreia am cumpărat franciza, preparat și vândut local, verificat cheltuielile, investit într-o a doua tehnologie și jucat până la 10 gale. Cu orientare spre volum și modernizări am obținut toate cele 45 de recompense și 1.110 XP la 20.245 secunde simulate. Acesta este un traseu reproductibil, nu timpul minim.

Separat, după cele cinci ore, testul de revenire simulează 30 de zile cu câte 5 minute active, contracte și achiziții. Managerul permite simularea a 20% din cel mult două ore absente, în limita turei rămase. Calendarul se actualizează la revenire și la interacțiuni, fără serii obligatorii. Testele acoperă ceasul întors, dubla revendicare și reluarea. Salvarea locală nu împiedică editarea datelor sau salturile deliberate înainte. Nu avem măsurători de retenție.

## Ce s-a testat vizual

| Început | Investiție și demonstrație | Fabrică |
|---|---|---|
| ![Atelier](../screenshots/v10/01-workshop.jpg) | ![Lecție](../screenshots/v10/lesson.jpg) | ![Fabrică](../screenshots/v10/04-factory.jpg) |

- De la zero prin atingeri în Chromium la 390 × 844 am frământat, copt, ambalat, [vândut](../screenshots/v10/first-sale.jpg), deschis [jurnalul](../screenshots/v10/journal.jpg), revendicat 20 XP și verificat după reload. Prima rulare a depistat o țintă instabilă. Haloul păstrează poziția postului.
- Cu o salvare de 440 L și 8 vânzări am extins, instalat [malaxorul](../screenshots/v10/installation.jpg), angajat și instruit, observat experiența automată și schimbat [orbita](../screenshots/v10/orbit.jpg).
- Salvări pregătite pentru celelalte etape, mutare, franciză, angajare, Zori, Flora, engleză și mod cinematic la 320 × 640, apoi tabletă 1024 × 768. Capturile avansate verifică interfața, fără să demonstreze parcurgerea manuală integrală. Aceasta rămâne de testat.
- În timpul validării am corectat o regulă CSS care ascundea indicatoarele și o mostră de test cu client deja expirat. Am inspectat cadrele corectate.

## Cost de randare

Aceeași matrice de cameră verificată prin aserțiune, 390 × 844, DPR 1, aceleași configurații de module și personal, cinci etape. Numărul de apeluri și triunghiuri provine din renderer.info.render. Cadrele interactive din galerie folosesc altă cameră și stocuri populate.

| Etapă | Apeluri V8 → V10 | Triunghiuri V8 → V10 |
|---|---:|---:|
| Atelier | 40 → 35 | 39.980 → 44.410 |
| Brutărie | 53 → 48 | 57.424 → 70.572 |
| Patiserie | 56 → 37 | 64.688 → 69.814 |
| Fabrică | 62 → 38 | 80.748 → 78.484 |
| Rețea | 56 → 33 | 81.546 → 80.208 |

Scena activă folosește decor instanțiat, stocuri reutilizate, abur în șase instanțe, personaje cu niveluri de detaliu și rezoluție adaptivă. Costul geometric a crescut în primele trei scene. Kitul GLB are 1.675.360 octeți. Numărul mai mic de apeluri nu confirmă 60 sau 30 FPS. Nu am măsurat memoria GPU, consumul bateriei, încălzirea ori stabilitatea pe hardware mobil.

## Protocol uman rămas

Pe iPhone Safari, iPad Safari și Android de buget, pornește separat de la zero. Fără îndrumare, cronometrează prima vânzare, cere identificarea stocului limitativ și notează atingerile greșite. Verifică gesturile simultane, marginile sigure, orientarea orizontală și sunetul după revenirea din fundal. După 30 minute cere o demonstrație și explicația alegerii investiției. După două ore verifică o gală, o comandă ratată, recuperarea și o vizită la franciză. Compară la 7 și 30 zile progresul real cu simularea. Înregistrează timpii de cadru median și p95 la rece și după 20 minute. Întreabă ce ar motiva următoarea sesiune. Niciun dispozitiv fizic și niciun participant uman nu au fost testați în această rundă.
