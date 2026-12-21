# MIEZ V11 · validare

[Joacă](https://miez-experience-v11.vercel.app/) · [Cum se joacă și comparație vizuală](EXPERIENCE_V11.md) · [Galerie](../screenshots/v11)

## Versiune și mediu

Ramura feat/miez-experience-v11 pornește din feat/miez-premium-v10, commit 918fa06d6b2f761e2a3ea787b8614776d6dfbb39. Codul V11 și testele lui sunt separate. Salvarea folosește cheia miez.tycoon.11 și versiunea 11. Noua economie începe de la zero. Nu există import automat între versiunile economice. Domeniile Vercel separate au stocare locală separată. Setările de limbă și sunet sunt comune versiunilor deschise pe aceeași origine.

Am testat într-un director izolat cu sursele de bază, V10 și V11, fără directoarele locale V7 și V9. Node 24.22.3, Linux, Chromium cu SwiftShader. Buildul static este publicat separat. Vercel a raportat READY și pagina a răspuns 200 cu fișierul JS al buildului V11. Fluxurile tactile au rulat local pe versiunea construită.

```sh
npm ci
npm test
npm run build
npm run test:ui
node --import tsx tests/lesson11.mjs
node --import tsx tests/gestures11.mjs
npm run profile
npm run economy
npm run economy -- --awards
node --import tsx tests/suppliers11.mjs
node --import tsx tests/management11.mjs
```

129 teste automate trecute în total, inclusiv regresiile V10. TypeScript și Vite au trecut. Testele V11 acoperă loturi, anulare, instruire, pauză, vânzare, clienți pierduți, salvări nevalide, recuperare, contracte VIP, declararea premiilor o singură dată, schimbarea zilei și a săptămânii UTC, plasare și furnizori. Kitul final are 1.227.740 octeți față de 2.156.508 în prima versiune V11 cu mobilier nou și 1.675.360 în V10.

## Primele 30 minute

Primul test tactil a pornit fără capital injectat. Am tras făina pe bol, atins cuptorul, ambalarea și magazinul, revendicat 20 XP și verificat salvarea după reîncărcare. Înregistrarea vânzării este imediată. Un lot debitează stocul la acceptare, apoi postul are timp de lucru înainte de următoarea comandă. O atingere a pictogramei poate consuma ingrediente. Camioneta permite vizitarea fără execuție.

| V10 | V11 | Prima vânzare | Jurnal |
|---|---|---|---|
| ![V10](../screenshots/v10/01-workshop.jpg) | ![V11](../screenshots/v11/01-workshop.jpg) | ![Vânzare](../screenshots/v11/first-sale.jpg) | ![XP](../screenshots/v11/journal.jpg) |

În [testul de aprovizionare](../tests/suppliers11.mjs) am folosit aceeași politică 1.800 secunde, pornind de la 24 L și 12 unități de făină. Fiecare traseu a rulat din nou cu reîncărcare la 37 secunde. Salvările intermediare și rezultatele finale au coincis. Toate au deschis patiseria și au încheiat 8 contracte, cu 6 ratări.

| Sursă | Condiții de bază | Comenzi manuale la posturi | Produse vândute | Sold L |
|---|---|---:|---:|---:|
| Piață | până la 12, 2 L/buc, 5 s | 44 | 765 | 3.351 |
| Moară | avans 12 L, trei livrări a 8, 1 L/buc, 11 s | 42 | 765 | 4.028 |
| Curier | până la 18, 3 L/buc, 2 s | 60 | 763 | 2.880 |

Moara cere reputație 50, redusă la 25 pentru Artizan III activ. Acordul se încheie după trei livrări complete. O comandă mică revine la prețul local și păstrează acordul. Politica a semnat 33 de acorduri, separat de cele 42 de comenzi manuale. Economiile vin cu decizii repetate. Curierul permanent a costat mai mult fără creștere de volum în acest traseu. Utilitatea lui ca intervenție scurtă înaintea unui termen rămâne o ipoteză.

## Strategie și progres

[Simularea de la zero](../tests/economy11.mjs) folosește comenzi logice acceptate, inclusiv demonstrația fiecărui post automatizat. Tabelul include revendicarea premiilor la fiecare minut. Cele trei politici diferă și prin ordinea investițiilor. Acestea sunt trasee de test, fără estimări de retenție sau de viteză umană.

| Politică | 5 min, acțiuni la posturi / vândute | 30 min, etapă și sold L | 2 h, sold L / expediții | Acces rețea min și sec | Francize ziua 7 / 30 |
|---|---:|---:|---:|---:|---:|
| Volum | 33 / 70 | Patiserie 2.899 | 72.698 / 7.464 | 109:24 | 9 / 13 |
| Artizan | 32 / 68 | Fabrică 2.887 | 107.470 / 6.944 | 97:30 | 10 / 15 |
| Angro | 31 / 70 | Fabrică 301 | 106.308 / 8.233 | 103:33 | 10 / 14 |

În V10 Artizan avea 192.056 L după două ore cu aceleași reguli de test. Acum prima artizanală se aplică la tejghea, iar expedițiile folosesc baza comună. Artizan I adaugă 4 L clienților VIP mulțumiți, II crește bonusul pe treaptă de rețetă, III relaxează accesul la moară. Volum rămâne dezavantajat la sold și are 10 contracte ratate la două ore față de 4 la Artizan și 7 la Angro. Nu consider echilibrul finalizat.

Fără recompense, rețeaua apare după 6.318, 5.705 și 6.335 secunde. Fără angajări și contracte, seria ×3 a permis în 5 minute 84 vânzări cu 63 de comenzi, față de 42 cu 100 la ×1. Testul de gală pe echipamente industriale identice a înregistrat o ratare cu automatizare simplă și 5.322 L, respectiv o reușită cu schimbarea rețetei și 5.861 L.

Separat, din copiile salvărilor după 5 ore, am cumpărat franciza, operat-o, investit într-o altă ramură și trecut la Volum pentru gale. Toate cele 36 de trofee, 5 misiuni principale, 2 secundare și 2 provocări au fost revendicate la 20.245 s simulate, total 1.110 XP. La fiecare 100 XP se acordă 12 L. Pentru revenirile din tabel am continuat separat cu 5 minute active pe zi timp de 30 de zile. Managerul simulează 20% din maximum două ore de absență, în limita turei disponibile. Ceasul local nu poate garanta integritatea datelor editate deliberat.

## Interfață și capturi pe buildul optimizat

`npm run test:ui` a ieșit cu codul 0. După prima vânzare și reluarea XP, testul a încărcat separat salvări pregătite. Am verificat drag la poziția modulară, deschiderea echipei, schimbarea furnizorului și a finisajului, vizitarea francizei și angajarea, trecerea prin Zori și Flora, RO/EN, modul cinematic și revenirea la MIEZ. Chromium emulat la 390 × 844, 320 × 640 și 1024 × 768. Simulatorul logic a acoperit progresul integral, fără o sesiune umană de cinci ore.

| Masă mutată | Echipă | Finisaj paprika | Progres |
|---|---|---|---|
| ![Mutare](../screenshots/v11/layout.jpg) | ![Echipă](../screenshots/v11/team.jpg) | ![Finisaj](../screenshots/v11/finish.jpg) | ![Dezvoltare](../screenshots/v11/growth.jpg) |

| Patiserie | Fabrică | Rețea | Franciză |
|---|---|---|---|
| ![Patiserie](../screenshots/v11/03-premium.jpg) | ![Fabrică](../screenshots/v11/04-factory.jpg) | ![Rețea](../screenshots/v11/05-franchise.jpg) | ![Franciză](../screenshots/v11/outlet.jpg) |

[Zori](../screenshots/v11/zori.jpg) · [Flora](../screenshots/v11/flora.jpg) · [EN](../screenshots/v11/english.jpg) · [Cinema](../screenshots/v11/cinema.jpg) · [Tabletă](../screenshots/v11/tablet.jpg)

În capturile interactive, configurația Flora a ajuns la 100.748 triunghiuri, peste cele 87.494 observate în fabrică. Flora merită investigată pe un telefon cu GPU mai slab. Harta reutilizează geometria cafenelei pentru francize. Personalizarea finisajelor se aplică mobilierului de bază MIEZ. Efectul este mai puțin vizibil când posturile au deja utilaje industriale.

### Gesturi și instruire

Testul de tragere liberă a încercat inițial punctul de ecran (320, 398) și nu a obținut o poziție personalizată. Testul cu destinația liberă (60, 440) a confirmat mutarea mesei la (−2,25 m, −0,25 m), cheia V10 intactă și poziția V11 păstrată după reload. Gestul combinat de panoramare și zoom a deplasat pictograma în ecran fără să mute mobilierul în salvare. Cod de ieșire 0.

Testul separat de instruire a pornit cu 440 L și 8 vânzări pregătite. Am extins atelierul, instalat malaxorul, angajat, demonstrat operațiunea și verificat creșterea experienței automate. Orbita a schimbat poziția proiectată a posturilor. Cod de ieșire 0.

[Înainte](../screenshots/v11/pre-mixer.jpg) · [Instalare](../screenshots/v11/installation.jpg) · [Demonstrație](../screenshots/v11/lesson.jpg) · [Orbită](../screenshots/v11/orbit.jpg)

## Randare comparabilă

Profilare Three.js la 390 × 844, DPR 1. Aceeași matrice de cameră verificată prin aserțiune, aceleași măști de echipamente și personal pe etapă. Sunt numărători pentru cadrul randat în test. Capturile interactive de mai sus folosesc altă cameră, alte stocuri și clienți.

| Etapă | Apeluri V10 → V11 | Triunghiuri V10 → V11 |
|---|---:|---:|
| Atelier | 35 → 40 | 44.410 → 54.360 |
| Brutărie | 48 → 46 | 70.572 → 72.658 |
| Patiserie | 37 → 37 | 69.814 → 70.182 |
| Fabrică | 38 → 37 | 78.484 → 83.304 |
| Rețea | 33 → 32 | 80.208 → 85.988 |

Conținutul vizual adăugat are un cost. Atelierul folosește 5 apeluri în plus. Înainte de optimizarea exportului V11, același atelier era la 59.928 triunghiuri. Păstrăm instanțiere pentru decor și produse, geometrie comună, particule reutilizate, niveluri de detaliu pentru actori, reducerea adaptivă a rezoluției și limitarea cadenței pe dispozitive lente. Directoarele orașului nu fac parte din preview. Nu am măsurat FPS pe dispozitive. Nu derivăm din aceste cifre o garanție la 60 sau 30 FPS.

## Testare fizică rămasă

Pe iPhone și iPad în Safari și pe un Android modest, pornește fără instrucțiuni și notează timpul până la prima vânzare, confuziile între atingere și tragere și dacă poate fi găsită instruirea. După extindere, încearcă mutări pe margine și în culoarul de acces. Verifică efectele sonore, vibrația unde este disponibilă, safe areas și revenirea din fundal. Compară timpii de cadru median și p95 la rece și după 20 de minute în atelier, fabrică și Flora. Verifică pierderea contextului WebGL și memoria după vizite repetate. Nu s-au efectuat teste pe telefoane fizice, măsurători termice sau sesiuni cu participanți umani.
