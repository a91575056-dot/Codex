# MIEZ V4 · Raport tehnic și verificări

[**Joacă V4**](https://miez-tei-v4.vercel.app/) · [Joacă V3](https://miez-studio-v3.vercel.app/) · [Reguli și experiment economic](ECONOMY_V4.md) · [Surse și licențe](RESEARCH_V4.md) · [Evaluare Unity](UNITY_V4.md)

**Starea livrării** — Versiune web jucabilă, cu două afaceri, trei interioare accesibile și circulație locală. Am verificat codul și interfața în Cloud. Pe această mașină, randarea software nu atinge 30 sau 60 FPS. Performanța, aspectul în mișcare, temperatura și consumul pe iPhone, iPad și Android rămân de măsurat. Nu am rulat Safari, Unity Editor ori un build nativ.

## Comparație directă

Aceleași trasee din testul tactil, cu ceas controlat și Chromium. Pozițiile actorilor, încadrarea și luminile depind de versiune. Deschide fiecare captură pentru mărimea originală.

| V3 · reper | V4 · rezultat |
|---|---|
| [![Interior V3](../screenshots/v3/brutarie.jpg)](../screenshots/v3/brutarie.jpg) | [![Interior V4](../screenshots/v4/brutarie.jpg)](../screenshots/v4/brutarie.jpg) |
| [![Stradă V3](../screenshots/v3/strada.jpg)](../screenshots/v3/strada.jpg) | [![Stradă V4](../screenshots/v4/strada.jpg)](../screenshots/v4/strada.jpg) |
| [![Trecere V3](../screenshots/v3/cartier.jpg)](../screenshots/v3/cartier.jpg) | [![Trecere V4](../screenshots/v4/cartier.jpg)](../screenshots/v4/cartier.jpg) |
| [![Servire V3](../screenshots/v3/servire.jpg)](../screenshots/v3/servire.jpg) | [![Servire V4](../screenshots/v4/servire.jpg)](../screenshots/v4/servire.jpg) |

| [Zori](../screenshots/v4/zori.jpg) | [Forma](../screenshots/v4/forma.jpg) |
|---|---|
| ![Zori cu barista](../screenshots/v4/zori.jpg) | ![Forma cu mobilier](../screenshots/v4/forma.jpg) |
| [Finisaj indigo și plantă mutată](../screenshots/v4/indigo.jpg) | [Iluminare interioară la 21:53](../screenshots/v4/seara.jpg) |
| ![Finisaj schimbat](../screenshots/v4/indigo.jpg) | ![Iluminare de seară](../screenshots/v4/seara.jpg) |

Alte probe includ [harta](../screenshots/v4/harta.jpg), [interfața pe telefon](../screenshots/v4/telefon.jpg), [parteneriatele](../screenshots/v4/parteneri.jpg), [așteptarea la semafor](../screenshots/v4/asteptare.jpg), [promenada](../screenshots/v4/promenada.jpg) și [toate capturile V4](../screenshots/v4).

## Auditul V3 și intervențiile

Punctul de plecare este [commitul V3](https://github.com/a91575056-dot/Codex/commit/760f2e282e0363f9a38ad1a7cec118d71dd874e1). Am reluat testele și capturile V3 înainte de trecerea la V4. Codul vechi, resursele, sursele Blender și testele istorice rămân în directoarele lor. Intrarea HTML, directorul public Vite, comenzile npm și README urmăresc V4 pe ramura nouă.

| Zonă verificată | Constatare și remediere | Cum se verifică |
|---|---|---|
| Modele și materiale | V3 avea 25.018 triunghiuri în brutărie și trei JPEG de 1 × 1 px pentru piatră, lemn și crustă. V4 are 28.314 triunghiuri, șase imagini de culoare cu rezoluție verificată, tâmplărie, plăci, etichete și produse remodelate. Exportul e oprit dacă dimensiunile nu corespund. | [Generator](../tools/bakery4.py), [teste GLB](../tests/assets4.test.ts), [dimensiuni și surse](RESEARCH_V4.md#regenerare-și-controlul-exportului) |
| Suprapuneri | În fișierul V3 am numărat 81 perechi coplanare din 2.314 panouri candidate. După refacerea rosturilor, bordurilor și panourilor sunt zero perechi din 1.681. Este o probă pentru fețe dreptunghiulare paralele cu axele, cu aceeași orientare, în coordonatele modelelor respective, rotunjite la 0,00001 m. Nu acoperă orice triunghi sau tot orașul. | [Audit Blender](../tools/audit4.py), comenzi mai jos |
| Precizia adâncimii | Camera V3 folosea 0,075–93 m. V4 folosește 0,26–78 m. Raportul dintre plane scade de la 1.240 la 300. Sticla transparentă și ocluzia de contact nu scriu adâncime. Marcajele și planurile sunt separate fizic. | [Cameră și randare](../src/v4/world.ts), [materiale](../src/v4/materials.ts) |
| Margini și texturi | Antialiasing WebGL solicitat la inițializare, patru eșantioane pe configurația testată. Mipmapping triliniar și anizotropie până la 8×, limitată de GPU. Frunzele folosesc alpha-to-coverage. Normalele și hărțile ARM sunt date liniare. Ocluzia statică a pardoselii are 250 × 200 valori și pornește de la amprenta mobilierului fix. | [Pavaj și plante](../src/v4/district.ts), [teste de textură](../tests/assets4.test.ts) |
| Umbre și lumină | PCF de la 1.024² la 1.536², proiecție ortografică de 24 m, adâncime 3–49 m, normal bias 0,021. Centrul se aliniază la pași de 1,5625 cm în baza luminii. Azimutul rămâne fix. Ciclul de 180 s schimbă culorile, intensitatea, ceața, vitrinele și lămpile. Reflexii din HDR și tonemapping ACES. | [Iluminare](../src/v4/living.ts) și 60 de poziții ale proiecției în [test](../tests/assets4.test.ts) |
| Personaj și mișcare | De la 15.247 la 23.874 triunghiuri în fișierul cu toate piesele, de la 16 la 18 articulații și de la 7 la 10 clipuri. Proporții, conturul feței, păr, accesorii și îmbrăcăminte în zece combinații. Îmbinare a pieselor active, tranziții scurte, pas scalat cu viteza, recuzită între palme, întoarceri, replici și reacții. | [Anatomie și rig](../tools/human4.py), [variante](../src/v4/pose.ts), [animație](../src/v4/actors.ts). Fiecare clip este verificat în 24 de momente pe geometria deformată a pantofilor. |
| Oraș și cameră | Trotuare, intersecție, parcări, șase vehicule în circulație și patru parcate, trei treceri, trecători și conversații. Mașinile frânează, păstrează distanța și acordă prioritate. Acoperișurile și rândurile de clădiri apropiate se ascund când obstrucționează perspectiva. Zoom 0,72–2,85, două degete, recentrare pe încăpere. | [Trafic](../src/v4/traffic.ts), [vehicule](../src/v4/trafficModels.ts), [teste](../tests/traffic4.test.ts) |
| Coliziuni și selecție | A* pe grilă de 25 cm cu margine pentru corp, verificare a celulelor traversate, fără tăierea colțurilor. Mobilierul actualizează obstacolele și rutele. Atingerea carosabilului alege trotuarul. Orașul are coridoare de traversare și fază protejată. Se pot alege posturi, oameni, obiecte, vitrine și destinații. | [Trasee](../src/v4/nav.ts), [sesiune](../src/v4/session.ts), [teste pentru ambele sensuri și reluare](../tests/session4.test.ts) |
| Economie și sunet | Pas logic de 0,05 s pentru mișcare și de 0,1 s pentru economie. Starea este separată de animații, sunete, viteza cadrelor și traficul decorativ. Ambianța Web Audio adaugă zgomot filtrat, pași și păsări, după un gest. Sunetul poate fi oprit și nu generează evenimente economice. | [Simulator](../src/v4/business.ts), [ambianță](../src/v4/ambience.ts), [comenzi](../src/v4/main.ts), [meniuri](../src/v4/menu.ts) |

### Repetarea auditului de geometrie

Cu Blender 4.3.2, în rădăcina proiectului, cele două comenzi citesc modelele fără să le rescrie.

```sh
blender -b art/bakery.blend --python-exit-code 1 -P tools/audit4.py
blender -b art/bakery4.blend --python-exit-code 1 -P tools/audit4.py
```

## Iterații vizuale inspectate

| Pas | Ce a arătat captura | Corecție și comparație |
|---|---|---|
| A | [Un pieton aproape acoperea brutarul](../screenshots/v4/iterations/a-street.jpg). Se pregătea și flota ascunsă în perspectiva obișnuită din brutărie. | Am decalat culoarul trecătorului, am ridicat ținta camerei pe trotuar și am limitat randarea mașinilor din interior. [Rezultat B](../screenshots/v4/iterations/b-street.jpg) |
| B | [Fațadă secționată în fața camerei](../screenshots/v4/iterations/b-far.jpg) pe partea opusă a străzii. | Am grupat clădirile cu ornamentele lor și am retras rândul din prim-plan. [Rezultat C, același unghi](../screenshots/v4/iterations/c-far.jpg) |
| C | [Noaptea, parterele păreau închise](../screenshots/v4/iterations/c-lights.jpg), iar oamenii se distingeau greu. | Am alternat ferestrele iluminate, ajustat emisia firmelor și păstrat lumina de contact. [Rezultat D](../screenshots/v4/iterations/d-lights.jpg) |
| D | [În scena fără interfață](../screenshots/v4/iterations/d-shop.jpg) nu era clar ce se poate folosi, iar acțiunea principală V3 nu oferea comenzi distincte în celelalte camere. | Hartă, ghid contextual, indicator solar și butoane pentru fiecare interior. [Ghid în timpul primei acțiuni](../screenshots/v4/iterations/e-framantare.jpg), [cafenea](../screenshots/v4/servire-zori.jpg) |
| E | [Ghidul repeta acțiunea pornită](../screenshots/v4/iterations/e-framantare.jpg). [Destinația de la ieșire](../screenshots/v4/iterations/e-strada.jpg) suprapunea încă două siluete în vederea tactilă. | Ghidul afișează starea curentă și dezactivează comanda ocupată. Am mutat destinația și extins protecția fețelor la selecție. [Frământare](../screenshots/v4/framantare.jpg) și [strada](../screenshots/v4/strada.jpg) după corecție. |
| F | O singură grupare pe material putea trimite întregul cartier la randare chiar și la apropiere. | Grupare spațială în celule de 5 m, cu margine pentru umbre, și eliminarea mașinilor din afara câmpului vizual. În [vederea interioară](../screenshots/v4/iterations/f-shop.jpg) la 940 × 620, contorul a coborât de la 301.346 triunghiuri în A la 167.126 în F. Am verificat și [fața](../screenshots/v4/iterations/f-face.jpg), [traversarea](../screenshots/v4/iterations/f-far.jpg) și [noaptea](../screenshots/v4/iterations/f-lights.jpg) după optimizare. |

## Rezultatele testelor

| Comandă | Rezultat pe Linux în Codex Cloud |
|---|---|
| `npm ci` și `npm run build` | Node.js 24.22.3. Verificarea TypeScript și compilarea Vite au trecut. Pachetul static conține 21 fișiere, 4.657.675 octeți înainte de comprimarea HTTP. |
| `npm test` | 63/63 trecute, fără omisiuni. Include cele 35 de teste istorice, economia V4, salvări și migrare, naveta între spații, traficul, texturile, oasele, clipurile și stabilitatea proiecției umbrelor. |
| `npm run test:compat` | 22/22 trecute. [Scriptul](../tests/compat4.mjs) redirecționează doar importurile testelor V3 de economie, sesiune și navigație către sursele V4 în procesul de testare. Este o verificare separată a acelorași scenarii. |
| `npm run test:ui` | [Playwright](../tests/game4.mjs) a parcurs jocul compilat, cu interacțiuni tactile, la 320 × 568, 390 × 844, 844 × 390, 1080 × 810 și 1280 × 820 CSS px. 27 de capturi. Verifică butoanele vizibile de minimum 44 × 44, erorile din consolă și răspunsurile HTTP. Ceasul este controlat pentru reluarea operațiilor. |
| `npm run test:visual` | [Scriptul](../tests/visual4.mjs) reproduce cele cinci perspective F. La timp și cameră fixe, două cadre consecutive în brutărie și două pe stradă noaptea au avut fiecare 0 pixeli RGB schimbați din 582.800, 4 eșantioane de antialiasing și nicio eroare WebGL. Această probă nu măsoară toate formele de aliasing în mișcare. |
| Blender și transfer | Ambele GLB au trecut verificarea Khronos fără erori. Personajul are 24 de avertismente de ierarhie, documentate în [raportul de resurse](RESEARCH_V4.md). PowerShell 7.7.1 a verificat [pregătirea proiectului Unity](UNITY_V4.md), inclusiv respingerea unui fișier incomplet și a unei destinații ocupate. |

În interfață, prima vânzare ajunge la 129 lei după reîncărcarea paginii la frământare. Am verificat pauza, ghidul, rotirea, zoomul, mersul și alergarea, demonstrația, schimbarea prețurilor și a salariilor, modernizarea, contractele, cumpărarea de stoc, activarea barista, vânzarea unei cafele la prețul vechi, restituirea spațiului, mutarea unei plante, finisajul, campania, înscrierea la târg, traversarea și reîncărcarea cu parteneriat activ. Testul contorului folosește timp sintetic și verifică formula. Măsurătorile de mai jos folosesc ceasul real.

### Măsurători de randare

`npm run profile` folosește [Three.js în Chromium 156.0.8078.79](../tests/profile4.mjs), ANGLE Vulkan SwiftShader, două procesoare virtuale ca limită de execuție, DPR 1. Am încălzit fiecare vedere două cadre, apoi am cronometrat opt cadre cu `performance.now()`, sincronizând rezultatul prin citirea unui pixel. Coloana FPS reprezintă opt împărțit la suma duratelor în secunde. Citirea blochează execuția. Sunt rate de randare software serializată, fără interfața HTML și fără timpul de așteptare dintre cadre. Nu proiectăm aceste valori asupra unui GPU mobil.

| Scenă și profil | Buffer fizic | Apeluri | Triunghiuri | Geometrii / texturi | Mediană ms | FPS |
|---|---:|---:|---:|---:|---:|---:|
| Brutărie · Înalt | 390 × 844 | 153 | 188.976 | 71 / 34 | 814 | 1,18 |
| Brutărie · Eco | 390 × 844 | 154 | 188.978 | 71 / 34 | 819 | 1,20 |
| Stradă · Înalt | 390 × 844 | 188 | 239.864 | 80 / 35 | 1.180 | 0,85 |
| Stradă · Eco | 390 × 844 | 187 | 238.940 | 80 / 35 | 1.148 | 0,87 |
| Brutărie · Înalt | 1280 × 820 | 171 | 203.132 | 87 / 36 | 2.326 | 0,44 |
| Brutărie · Eco | 1124 × 720 | 172 | 203.134 | 87 / 36 | 2.043 | 0,49 |

Contoarele Three.js sunt cele ale ultimului cadru din fiecare serie. Resursele deja încărcate pot rămâne în memorie după schimbarea vederii. Profilul Înalt plafonează DPR la 2 și bufferul la aproximativ 2,05 milioane de pixeli. Eco plafonează DPR la 1,25 și bufferul la aproximativ 810.000 pixeli, ascunde ornamentele îndepărtate și limitează actualizarea la 30 FPS. La 390 × 844 și DPR 1, ambele folosesc aceeași rezoluție. Nu există un câștig consistent de performanță la această dimensiune în testul software. Am păstrat umbrele dinamice pentru ambele profiluri.

**Verificare directă în Safari** — Din Pauză activează Contor FPS. Acesta numără cadrele desenate în joc, actualizând media la intervale de cel puțin două secunde. Se reinițializează după pauză sau schimbarea filei. Valoarea rămâne locală. Pentru comparații, folosește aceleași poziții la tejghea și la trecere, în ambele profiluri, apoi repetă după zece minute. Contorul nu măsoară separat încărcarea GPU sau temperatura dispozitivului.

## Publicare, reluare și limite

- Proiectul separat Vercel `miez-tei-v4`, deployment `dpl_DpiaubVsTJA6vCo8pRm3rbWip7RG`, a raportat READY. [Adresa publică](https://miez-tei-v4.vercel.app/) a răspuns HTTP 200 cu titlul „MIEZ · Strada Teilor” și scriptul compilat `index-CgXqjP02.js`. Am comparat toate cele 21 de amprente SHA-1 cu fișierele din `dist/`. Interacțiunile complete au rulat local pe fișierele compilate.
- Cheia `miez-v4` conține economia versiunea 4 și traseele. Dacă lipsește, încărcătorul poate citi o copie locală V3. Validează registrul, stocurile, comenzile și rutele, inițializează funcțiile noi și nu scrie în cheia veche. Un traseu invalid poate fi refăcut din posturile rezervate. O economie invalidă revine la starea inițială. Domeniile Vercel diferite nu împart stocarea.
- Cele două spații noi sunt Zori și Forma. Doar Zori are bilanț de exploatare separat. Forma este magazin de amenajări. Amplasarea este limitată la trei poziții în brutărie. Concurența este modelată prin oferte rotative. Vehiculele circulă pe două benzi ale arterei principale. Pietonii de ambient, clienții cafenelei și conversațiile au comportamente locale, fără simularea unui oraș întreg sau a unor relații persistente.
- Unghiurile extreme, intersecțiile dintre actori aflați în mișcare, alunecarea la tranziții și aliasingul în mișcare pe ecrane fizice necesită în continuare observații pe dispozitive. Ocluzia este aproximată prin hărți și umbre de contact. Reflexiile folosesc mediul HDR. Direcția solară și interiorul vitrinelor sunt stilizate. Nu există promisiune de fotorealism sau de performanță mobilă demonstrată.
