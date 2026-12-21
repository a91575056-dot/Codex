# Casa Miez · QA V9 și instrucțiuni de playtest

[Joacă pe Vercel](https://miez-tycoon-v9.vercel.app/) · [Economie și progres](ECONOMY_V9.md) · [Capturi](../screenshots/v9)

## Prima sesiune

1. Atinge spicul și așteaptă ca personajul să ajungă la masă. Apasă Frământă. Butonul ×3 pornește implicit o serie de trei loturi la comanda de lucru. Poți selecta și ×1 sau ×5.
2. Vizitează flacăra pentru coacere, cutia pentru ambalare și coșul pentru servire. Atinge banda de comandă din partea de jos ca să vezi preferințele și răbdarea clienților. Pentru făină folosește depozitul.
3. Mergi prin atingere pe podea, trage pentru a roti camera, folosește două degete pentru zoom. Butonul cu cutii deschide lista posturilor și trimite personajul în altă zonă. Reglajele de lângă el sunt disponibile după sosire.
4. La opt vânzări și 50 L deschide Dezvoltare. După extindere, vizitează masa, angajează pe Mira și arată-i o frământare. Poți opri seria sau pune angajatul pe pauză. Repetă demonstrația la cuptor.
5. În Piață verifică produsul și cantitatea înainte să accepți contractul. La un eveniment VIP urmărește cererea pentru etapa a doua și schimbă rețeta. În Hartă vizitează Zori, Flora și francizele după deblocare. Din Setări poți comuta limba, sunetul și camera cinematică. Atinge scena pentru a reveni.

## Verificări reproduse

Copie izolată a fișierelor V8 și V9, fără sursele și testele V7 rămase în workspace. Node 24.22.3, Chromium cu SwiftShader. Comenzile au fost rulate din rădăcina proiectului.

```sh
npm ci
npm test
npm run build
npm run economy
node --import tsx tests/management9.mjs
npm run test:ui
node --import tsx tests/lesson9.mjs
npm run profile
```

Pentru dezvoltare locală folosește `npm run dev`. Testele grafice caută Chromium la /usr/bin/chromium sau în CHROMIUM_PATH și pot folosi versiunea instalată de Playwright.

- 116 teste automate trecute, inclusiv opt cazuri V9. Acoperă anularea seriilor, repetarea, demonstrația, pauza, stocurile, comenzile greșite, expirarea, plata unică VIP, reluarea salvării, activitatea francizei, durata turei, ceasul, deplasarea și revenirea din sold zero cu posturi rapide.
- TypeScript și Vite au trecut. Testul UI a parcurs producția până la prima vânzare și a verificat progresul după reîncărcare. Pentru etapele târzii s-au folosit salvări pregătite, distincte de simulările economice pornite de la zero.
- Al doilea traseu tactil a pornit cu opt vânzări și 440 L pentru a verifica achiziția extinderii, instalarea, angajarea, demonstrația și experiența automată. Testul a confirmat schimbarea poziției proiectate după rotirea camerei.
- Cheia locală este `miez.tycoon.9`. Salvarea V8 rămâne separată, fără conversie de active. Datele invalide se copiază la cheia cu sufix .backup înainte de reinițializare. Limba și sunetul păstrează preferințele existente pe aceeași origine.
- Buildul static publicat separat pe Vercel a ajuns la READY. Verificarea URL-ului public a returnat HTTP 200 și titlul V9. Interacțiunile Playwright s-au executat pe preview-ul local al buildului de producție.

## Inspecții și comparații vizuale

1. [Atelier V8](../screenshots/v8/01-workshop.jpg) și [atelier V9](../screenshots/v9/01-workshop.jpg). Am apropiat camera, am înlocuit cifrele cu simboluri și am adăugat curtea, verdeața și marcajul contextual.
2. [Prima vânzare](../screenshots/v9/first-sale.jpg) și [brutărie](../screenshots/v9/02-bakery.jpg). Am urmărit formarea cozii, afișarea preferințelor și schimbarea cuptorului. Produsele vizibile reprezintă eșantioane ale stocului. Valorile exacte sunt în interfață.
3. [Înainte](../screenshots/v9/pre-mixer.jpg), [după instalare](../screenshots/v9/installation.jpg), [instruire](../screenshots/v9/lesson.jpg) și [mutare](../screenshots/v9/layout.jpg). Capacitatea afișată a mesei a trecut de la 3 la 5. Modulul urmează postul mutat, pe amplasamente prestabilite.
4. [Patiserie](../screenshots/v9/03-premium.jpg), [fabrică](../screenshots/v9/04-factory.jpg), [distribuție](../screenshots/v9/05-franchise.jpg) și [rotire](../screenshots/v9/orbit.jpg). Am schimbat dispunerea industrială și distanța camerei, apoi am separat indicatoarele suprapuse la marginea ecranului.
5. [Franciză](../screenshots/v9/outlet.jpg), [Zori](../screenshots/v9/zori.jpg) și [Flora](../screenshots/v9/flora.jpg). Am verificat trecerea între locații, angajarea unui responsabil și decorul instanțiat. Francizele reutilizează un interior comun, cu gestiune individuală.
6. [Engleză pe 320 × 640](../screenshots/v9/english.jpg), [cinematic](../screenshots/v9/cinema.jpg) și [tabletă 1024 × 768](../screenshots/v9/tablet.jpg). Sunt dimensiuni simulate în browser.

## Costul scenei

[Profilul](../tests/profile9.mjs) aplică aceeași matrice de cameră, 390 × 844, densitate 1, stări echivalente ale personalului și modulelor. Testul verifică numeric egalitatea matricelor. Scena diferă prin arhitectură și echipamente. Rezultatele nu sunt FPS și nu reprezintă o medie în mers.

| Etapă | Apeluri V8 → V9 | Triunghiuri V8 → V9 |
|---|---:|---:|
| Atelier | 40 → 43 | 39.980 → 45.730 |
| Brutărie | 53 → 48 | 57.424 → 70.572 |
| Patiserie | 56 → 37 | 64.688 → 69.814 |
| Fabrică | 62 → 38 | 80.748 → 78.484 |
| Distribuție | 56 → 33 | 81.546 → 80.208 |

Într-o primă rulare V9, atelierul folosea 49 apeluri și 55.630 triunghiuri. Am simplificat vegetația în Blender și am grupat decorul repetitiv. Atelierul a rămas peste V8. În testul UI cu coadă și stoc variabil, patiseria a ajuns la 96.074 triunghiuri. Se randează doar locația activă, dar resursele comune rămân în memorie. Nivelul redus de detaliu este folosit pentru personal și clienți. Scăderea rezoluției și limitarea randării la circa 30 de cadre pe secundă sunt mecanisme de adaptare, fără garanție de performanță.

## Resurse

[Sursă Blender 4.3.2](../art/atelier9.blend) · [generator](../tools/atelier9.py) · [model exportat](../src/v9/atelier.glb) · [proveniența resurselor reutilizate din V6](../public/v6/NOTICES.txt). Modulele V9 sunt construite procedural în Blender. Nu s-au achiziționat resurse. Din rădăcina proiectului, comanda de regenerare suprascrie fișierele .blend și .glb.

```sh
blender -b -t 2 --factory-startup --python-exit-code 1 -P tools/atelier9.py
```

## Ce rămâne de testat

Nu s-au măsurat FPS, memoria GPU, consumul energetic sau temperatura pe dispozitive fizice. Nu s-au verificat Safari pe iPhone și iPad, Android real, gesturile simultane pe hardware, întreruperile audio, toate combinațiile de zoom și mobilier, toate francizele populate simultan ori sincronizarea mai multor file. Nu există studiu de retenție umană.

Pentru playtest, pornește într-un profil nou pe fiecare dispozitiv. În primele cinci minute lasă jucătorul să descopere seria fără explicații. Notează timpul până la vânzare și apăsările fără rezultat. La 15 minute cere să identifice un blocaj și să explice ce ar cumpăra. La 30 minute urmărește dacă poate instrui și delega fără ajutor. La două ore compară o tură autonomă și un eveniment VIP. Pe același traseu măsoară timpii cadrelor timp de 15 minute, inclusiv în rotație. Verifică revenirea după închiderea aplicației și diferența de sold. La 7 și 30 de zile separă revenirea spontană de testul programat.
