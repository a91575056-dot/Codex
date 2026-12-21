# MIEZ V7 · Raport economic și QA

[Preview separat](https://miez-atelier-v7.vercel.app/) · [Cercetare și playtest](TYCOON_V7.md) · [Surse grafice](../public/v6/NOTICES.txt)

## Reproducere

Node 24.22.3, npm ci, npm run dev pentru joc local. Pentru validare rulează npm test, npm run build, npm run test:ui, npm run profile, apoi comenzile de simulare de mai jos. Chromium din /usr/bin sau CHROMIUM_PATH. Nu sunt necesare conturi în joc.

În V7, src/v7/game.ts validează comenzile și simulează secunde întregi. Animațiile nu decid rezultatul. main.ts gestionează stocarea locală, interfața și sunetul. view.ts folosește Three.js, o singură brutărie și actorii V6. Nu încarcă districtul, vehiculele sau interioarele celorlalte afaceri. Unity nu s-a modificat. Salvarea are cheie separată miez.atelier.7. V6 rămâne pe domeniul său cu propriul progres. Nu convertim banii sau activele vechi în noua economie. O salvare V7 respinsă este copiată la cheia .backup înainte de resetare.

## Economie

Începi cu 8 L. Două pâini × (5 L minus 1 L făină) aduc încă 8 L, suficient pentru malaxor. Poți păstra banii pentru rețetă. Producția nu cere prefinanțare. Marja se fixează în funcție de lot și bonusul de piață de la vânzare. Cererea de bază este 3, 6, 2 sau 4 la fiecare 120 s, iar capacitatea maximă este 7. Echipa complet instruită costă 1 L pe lot. Contractul cere 24 bucăți înainte de secunda 60 și nu poate fi reacceptat timp de 120 s. Investițiile fixe au efecte pe capacitate, cerere, timp, automatizare sau venit. Franciza n costă 12000 × n și aduce 5 L la fiecare 30 s. Creșterea veniturilor pasive este liniară.

### Trei trasee

`node --import tsx tests/economy7.mjs` aplică o politică o dată pe secundă. Include intervenții manuale până la instruire. Fiecare celulă arată soldul disponibil după investiții, în L, și XP din vânzări. Nu compara soldul cu profitul total. La fiecare prag se verifică și reluarea salvării.

| Politică | 5 min | 15 min | 30 min | 120 min | Automatizare | Comenzi de lucru manuale |
|---|---:|---:|---:|---:|---:|---:|
| Volum | 299 / 189 | 723 / 769 | 3709 / 1946 | 9907 / 9241 | 3 min 22 s | 55 |
| Gourmet | 232 / 89 | 1126 / 428 | 5302 / 1023 | 17794 / 4670 | 4 min 03 s | 42 |
| Expres | 133 / 130 | 1138 / 700 | 4968 / 1690 | 10522 / 7770 | 3 min 47 s | 79 |

Volum prioritizează malaxorul și cuptorul, Gourmet combină brioșa și moara locală, Expres angajează mai întâi casierul și încearcă toate ofertele. Celelalte două acceptă contracte după deschiderea canalului hotelier. Toate ajung la două francize suplimentare. În ordine, contractele onorate/ratate sunt 43/0, 44/0 și 59/1. Expres a recuperat pierderea. Gourmet maximizează soldul în acest eșantion, iar Volum livrează cel mai mult. Expres rămâne mai solicitant, cu puține ratări după automatizare. Nu s-a demonstrat echilibrul tuturor politicilor.

### Reveniri și abuzuri

`node --import tsx tests/return7.mjs` pornește separat de la manager, cu 200 XP, 0 L, meniu automat și primele opt modernizări. Simulează o revenire zilnică de cinci minute cu reinvestire și contracte. Managerul creditează 25% din maximum patru ore pe absență, folosind aceleași reguli de producție. Fără manager, timpul offline nu produce venit.

| Zi | Câștig offline L | Sold final L | Francize | Contracte reușite cumulat |
|---|---:|---:|---:|---:|
| 1 | 15304 | 7694 | 0 | 3 |
| 7 | 30135 | 18767 | 5 | 21 |
| 30 | 34922 | 87845 | 12 | 90 |

Marcajul maxim de timp împiedică dubla plată la aceeași oră și după întoarcerea ceasului. Un salt înainte acordă cel mult o oră simulată per revenire. Salturile înainte repetate, editarea stocării sau filele simultane nu au protecție autoritativă. Soldul poate crește după epuizarea investițiilor. Simularea arată că randamentul offline devine important față de efortul activ. Verifică într-un playtest dacă rata trebuie diminuată. Nicio cifră din tabel nu măsoară retenția.

## Verificări

- 106 teste automate trecute, inclusiv scenariile istorice și cinci teste noi pentru prima reinvestire, comenzi duplicate, recuperare la sold zero, plafon offline, ceas întors, rețea maximă, salvare și echivalența pașilor.
- TypeScript și build Vite trecute. Test tactil pe buildul de producție cu Chromium și SwiftShader. Parcurs real în browser până la prima achiziție și reîncărcare. Pentru funcțiile târzii am injectat o salvare de test cu echipă și rețea complete. Am reparat recrearea butoanelor la fiecare secundă și am repetat testul cu succes.
- Capturi inspectate [start](../screenshots/v7/start.jpg), [dezvoltare](../screenshots/v7/tree.jpg), [echipă](../screenshots/v7/staff.jpg), [rețea](../screenshots/v7/network.jpg), [engleză pe 320 × 630](../screenshots/v7/english.jpg), [cinematic](../screenshots/v7/cinema.jpg) și [tabletă](../screenshots/v7/tablet.jpg).

### Profil de randare

npm run profile pornește separat fiecare versiune cu resursele sale. Același interior, 940 × 620, câmp vizual 40°, matricea camerei verificată la patru zecimale. V7 are decor și distribuție simplificate. Măsurarea reflectă și eliminarea conținutului, nu izolează o singură optimizare.

| Versiune | Apeluri de desenare | Triunghiuri |
|---|---:|---:|
| V5 | 168 | 259746 |
| V6 | 168 | 263552 |
| V7 | 50 | 47330 |

V7 folosește geometrie comună pentru costume, contact la sol fără hărți dinamice de umbre, client cu detaliu redus, cameră limitată, densitate de pixeli adaptivă și prag de rezervă la 30 cadre/s. Valorile de mai sus sunt contoare WebGL pentru un cadru. Nu am măsurat FPS, memoria GPU, stabilitatea termică, tremurul sau ocluzia în toate unghiurile pe hardware mobil. Nu am testat Safari real sau utilizatori umani. Unele upgrade-uri folosesc modificări ale modelelor existente. Harta este o listă de investiții, iar instruirea memorează competența demonstrată, fără editor de secvențe arbitrare.
