# MIEZ V12 · Moara

[Joacă V12](https://miez-creative-v12.vercel.app/) · [Galerie](../screenshots/v12) · [Sursa Blender](../art/atelier12.blend) · [Generator](../tools/atelier12.py) · [Licențe](../public/v6/NOTICES.txt)

Ramura feat/miez-creative-v12 pornește din V11, commit 65ada4471b9346a99483588e9ebd76209c5da9f4. Versiunea nouă are propria cheie locală miez.tycoon.12. Nu citește sau suprascrie progresul V11. Generatorul rulează cu `blender -b -t 2 --factory-startup --python-exit-code 1 -P tools/atelier12.py`. Modelele noi sunt originale, create în Blender 4.3.2. V12 reutilizează decorul și unele elemente interne din versiunile anterioare.

## Alegerea vizuală

| Piață sub cerul liber | Moara | Vagon nocturn |
|---|---|---|
| ![A](../screenshots/v12/designA.jpg) | ![B](../screenshots/v12/designB.jpg) | ![C](../screenshots/v12/designC.jpg) |

A folosește vedere înaltă, garduri, umbrele, oameni subțiri și comenzi pe orizontală. Unghiul taie depozitul. C apropie fațada vitrată și folosește personaje înalte, lumină rece și comenzi laterale inversate. Masa și tejgheaua ies parțial din cadru. B păstrează vizibile cele cinci posturi, iar capul mai mare, boneta și șorțul permit identificarea bucătarului pe ecran mic. Parametrul ?design=A sau ?design=C păstrează variantele experimentale.

| A patra iterație | A cincea iterație | Prima vânzare |
|---|---|---|
| ![4](../screenshots/v12/v4B.jpg) | ![5](../screenshots/v12/01-workshop.jpg) | ![Vânzare](../screenshots/v12/first-sale.jpg) |

În a patra iterație am apropiat rotorul de fațadă în cadru și am introdus indicatorul comenzii cu timpul rămas. În a cincea am lățit brațele, mărit rotorul și ajustat poziția. Mișcarea lui accelerează la frământare. Cele cinci siluete Blender combină păr, șepci, bonetă, culori de haine și proporții stilizate. Mersul, lucrul și reacțiile folosesc componente animate. Mâinile și expresiile sunt simplificate. Preferința, răbdarea și statutul VIP apar la clientul din față.

## Parcurs

1. Trage făina pe bol sau atinge bolul. Coace, ambalează și vinde. Atinge cupa pentru premii. Misiunile, provocările și trofeele au file separate.
2. În Atelier alege Plan pentru extindere și cercetare, Utilaje pentru catalog, Stil pentru personalizare. Lista de finisaje a mobilierului rămâne și în Plan. Catalogul randează modelul Blender din patru unghiuri la cerere cu rendererul principal. Imaginile sunt păstrate în memorie pentru reutilizare. Săgețile modifică previzualizarea. Comanda 90° rotește efectiv postul și verifică amprenta la sol.
3. Instalează un modul la postul aferent, apoi mută postul prin tragere pe grila de 25 cm sau alege un reper +. Amplasarea ține cont de culoare, acces și coliziuni. La extindere se păstrează configurațiile compatibile. Cele incompatibile revin la ancore. Tejgheaua este fixă.
4. Din Piață alege strategia și furnizorul. Din Hartă vizitează sau cumpără Zori, Flora și francizele deblocate. Un singur lot de franciză este afișat simultan, cu paginare. Din locația selectată deschide Atelier pentru investiții și personal local. Harta folosește SVG și butoane interactive. Nu există un oraș 3D permanent.
5. Setări → Export descarcă MIEZ-12.json. Setări → Import cere selectarea și confirmarea unei salvări V12. Se verifică dimensiunea, formatul, versiunea, starea economică, pozițiile și data. Înainte de înlocuire se păstrează o copie locală în miez.tycoon.12.previous. Fișierele nu sunt semnate. Validarea nu poate preveni toate modificările manuale.

| Cercetare | Magazin | Previzualizare |
|---|---|---|
| ![Plan](../screenshots/v12/growth.jpg) | ![Malaxor](../screenshots/v12/catalog.jpg) | ![Dospitor](../screenshots/v12/preview.jpg) |

## Economie

Simulări deterministe pornite de la 24 L și 12 unități de făină. Strategiile diferă prin ordinea investițiilor. Comenzile manuale numără operațiunile acceptate la posturi, fără gesturile de navigare. Sunt simulări, fără măsurători de retenție sau estimări ale vitezei umane.

| Strategie | 5 min, comenzi / vândute | 30 min, etapă și L | 2 h, L și expediții | Rețea, min și sec | Francize ziua 7 / 30 |
|---|---:|---:|---:|---:|---:|
| Volum | 33 / 70 | Patiserie 2.899 | 100.919 / 7.464 | 109:24 | 10 / 15 |
| Artizan | 32 / 68 | Fabrică 2.887 | 107.470 / 6.944 | 97:30 | 10 / 15 |
| Angro | 31 / 70 | Fabrică 301 | 106.308 / 8.233 | 103:33 | 10 / 14 |

Cu Volum III, o tranzacție de cel puțin patru produse oferă încă 3 L pe produs. Soldul la două ore a crescut de la 72.698 L în V11 la 100.919 L. Bonusul încurajează loturile mari, dar poate grăbi inflația târzie. Contractele ratate la două ore rămân 10, 4 și 7. Cu recompense revendicate, cele trei parcursuri au obținut toate cele 45 de obiective și 1.110 XP în 20.245 secunde simulate, inclusiv o etapă comună de optimizare după primele cinci ore. Fără revendicări, rețeaua apare la 6.318, 5.705 și 6.335 secunde. Revenirea la 7 și 30 de zile pornește din salvări după cinci ore și adaugă câte cinci minute de acțiuni pe zi.

În comparația furnizorilor din primele 30 minute, soldurile au fost 3.351 L la piață, 4.028 L la moară și 2.880 L la curier. Traseele reluate din salvare la 37 de secunde au coincis cu cele continue. Gala industrială automatizată a ratat termenul, cu 5.322 L rămași. Schimbarea activă a rețetei a finalizat comanda, cu 5.861 L.

## QA și costul randării

Am rulat pe Linux cu Node 24.22.3, fără sursele locale V7 și V9. Am folosit npm ci, npm run dev și Chromium cu WebGL software. Au trecut 143 de teste automate, verificarea TypeScript, buildul Vite, testul UI, testul de fișier și profilarea. Comenzi de reproducere după instalare:

```sh
npm test
npm run build
npm run test:ui
node --import tsx tests/backup12.mjs
npm run economy
npm run economy -- --awards
node --import tsx tests/suppliers12.mjs
node --import tsx tests/management12.mjs
npm run profile
```

Testul tactil a început fără capital suplimentar. Am tras făina la bol, atins posturile pentru coacere, ambalare și vânzare, revendicat XP și reîncărcat salvarea. Am folosit salvări de etapă pentru mutarea postului, arbore, catalog, schimbarea unghiului de previzualizare, personalizarea peretelui și mobilierului, furnizori, echipă, franciză, Zori și Flora. Am verificat engleza la 320 × 640, modul cinematic și revenirea pe tabletă 1024 × 768. Parcursul integral de 30 minute a fost simulat prin comenzi logice.

Un test suplimentar de export a descoperit că salvarea automată la ascunderea paginii putea suprascrie importul. Acum starea curentă se sincronizează înainte de reload. După corecție am repetat testele de logică, buildul și testul Chromium cu fișier. Export la 480 L, cumpărare malaxor la 135 L, import și reîncărcare la 480 L fără malaxor. Am verificat că adresa Vercel răspunde HTTP 200 cu fișierul JS corectat.

| Etapă | Apeluri V11 → V12 | Triunghiuri V11 → V12 |
|---|---:|---:|
| Atelier | 40 → 24 | 54.360 → 17.862 |
| Brutărie | 46 → 38 | 72.658 → 34.690 |
| Patiserie | 37 → 36 | 70.182 → 28.458 |
| Fabrică | 37 → 50 | 83.304 → 25.340 |
| Rețea | 32 → 51 | 85.988 → 26.026 |
| Flora | 18 → 22 | 100.628 → 60.918 |

Profilare la 390 × 844, DPR 1. Aceeași matrice de cameră verificată prin aserțiune, aceleași măști de personal și utilaje. Flora la nivelul 2 cu angajat. La Flora am redus florile per buchet și petalele per floare. Atelierul folosește personaje mai ușoare și mai puțin decor instanțiat. Efectul asupra geometriei este favorabil, dar componentele separate ale personajelor cresc apelurile de randare în scenele aglomerate. Testele nu măsoară FPS pe dispozitive reale.

| Hartă | Fabrică | Flora | Mod cinematic |
|---|---|---|---|
| ![Hartă](../screenshots/v12/district.jpg) | ![Fabrică](../screenshots/v12/04-factory.jpg) | ![Flora](../screenshots/v12/flora.jpg) | ![Cinema](../screenshots/v12/cinema.jpg) |

### Limite comerciale

Harta reprezintă schematic locațiile, fără terenuri liber desenabile. Catalogul instalează la posturile funcționale, apoi permite mutare. Unele panouri de personal și piață folosesc încă rânduri ilustrate. Trofeele folosesc un set comun de pictograme. Rețetele și evenimentele comerciale continuă în mare parte sistemele V11. Personalitățile nu au simulare socială proprie. Sunt necesare verificări tactile și termice pe iPhone, iPad și Android, inclusiv sunet, vibrație, memorie GPU, precizia plasării la margine și timpi de cadru după 20 minute. Nu există date de retenție umană.
