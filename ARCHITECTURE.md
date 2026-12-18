# Arhitectura prototipului

## Limita dintre simulare și prezentare

Aplicația folosește TypeScript, Vite, PixiJS 8, Canvas 2D pentru efecte și controale HTML suprapuse scenei. [Decizia tehnică](docs/VISUAL_DIRECTION_V2.md) compară PixiJS cu Three.js și Babylon.js. Domeniul funcționează în Node.js fără browser. Vite produce fișiere statice în `dist/`. Configurația pentru Vercel este în `vercel.json`.

| Modul | Responsabilitate |
|---|---|
| `src/engine.ts` | Starea `Game`, fluxul provocării, contabilitate, resurse și deciziile ucenicului |
| `src/save.ts` | Codificarea stării și validarea prin rejucarea comenzilor |
| `src/main.ts`, `src/layout.ts` și `src/style.css` | Intrare tactilă, comenzi, explicații, persistență locală și adaptare la ecran |
| `src/scene.ts` | Poziția actorilor, ordinea pe adâncime, animațiile și coada de clienți. PixiJS alege WebGL și are o alternativă Canvas. |
| `src/effects.ts` și `src/audio.ts` | Particule desenate dintr-o textură reutilizată și 8 efecte Web Audio sintetizate la prima interacțiune relevantă |
| `src/items.ts`, `public/*.webp` | Obiectele, pictogramele, decorul și atlasul personajelor |
| `tools/cast.py` | Modelele 3D originale și pozițiile de lucru. Se rulează doar la schimbarea animațiilor. |
| `tests/*.test.ts` | Regulile, reluarea salvării V1 și dimensiunile panoului tactil |
| `tests/ui.mjs`, `tests/interactions.mjs` | Playwright pentru traseele economice, interacțiunile directe și timpul dintre cadre |

## Scena 2,5D

Decorul static de 1254 × 1254 și cele 16 pictograme au fost generate special pentru joc, apoi codificate WebP. Iluminarea mobilierului este fixă. Proiecția oblică, suprapunerea tejghelei peste picioarele actorilor și umbrele de contact construiesc profunzimea. Unitatea logică de 1/1000 din latura decorului se proiectează separat pe fiecare ecran. Latura de randare a personajelor depinde de mărimea camerei și densitatea ecranului, până la 1280 px. Efectele au plafon de 960 px. Pe cadre lente repetate, plafonul se reduce la 800 px. Peisajul și portretul folosesc dispuneri distincte. Ecranul ține cont de marginile sigure și de înălțimea vizibilă din Safari.

Cele cinci modele sunt create procedural în Blender 4.3.2. Pentru regenerare rulează `blender -b --factory-startup --python tools/cast.py` din rădăcină cu Pillow în Python-ul Blender. Cele 128 de cadre randate cu Cycles sunt reunite într-un atlas de 1664 × 3968, aproximativ 25,2 MiB RGBA înainte de copiile GPU. Cele 16 animații folosesc câte 8 cadre distincte, cu poziția pe traseu interpolată separat. Cadrele statice reutilizează stratul personajelor. Frecvența actualizărilor este redusă în dialoguri și animațiile se opresc în file ascunse. Pentru mișcare redusă, efectele ambientale se opresc. Fonturile și bibliotecile au notificările de licență în `public/`.

## Fluxul stării

`start` deschide tutorialul. După prima pâine intri în `choice`. Prin `choose`, tortul duce direct la `shift`, iar pâinea trece prin `training` și `assign`. La finalul turei, `result` păstrează rezultatul. `next` pregătește altă alegere și reconciliază soldul.

`turn` validează comanda și rezervă postul și bugetul jucătorului. Apoi evaluează ucenicul pe stocul inițial și aplică operațiile permise. Întoarce noua stare, operația executată de ucenic și, la respingere, eroarea. Animațiile urmăresc decizia deja luată. Niciun cadru vizual nu poate genera singur o vânzare.

`history` păstrează demonstrația. `routine` și `cursor` descriu ce repetă angajatul și unde a ajuns. `inputs` conține cel mult șapte acțiuni ale jucătorului. `decode` reface provocarea și verifică soldul, stocul, rutina și faza înainte de reluare. Salvările ilizibile sau incompatibile pornesc un joc nou. Salvarea este locală browserului și originii HTTPS. Nu există sincronizare iPhone–iPad sau protecție împotriva modificării intenționate a datelor.

## Extindere incrementală

Prototipul implementează o singură brutărie, cu un ucenic și o comandă agregată. Punctele de extensie sunt regulile și comenzile din domeniu. Nu promitem compatibilitate automată cu alte industrii.

| Extensie | Schimbare planificată, cu păstrarea regulilor testate |
|---|---|
| Angajați | Generalizăm perechea rutină–cursor într-o listă cu identificatori stabili. Rezervăm posturile și consumabilele în ordine deterministă înainte de a executa acțiunile. |
| Echipamente | Înlocuim postul unic cu o capacitate pe operație. Verificăm că un al doilea cuptor nu produce fără aluat. |
| Contracte | Separăm cererea, termenul și tariful într-o ofertă. Recordurile primesc un identificator al contractului și al versiunii regulilor. |
| Filiale | Grupăm stocul, personalul și comenzile pe atelier. Transferurile între ateliere trebuie înregistrate o singură dată în registrul comun. |
| Industrii | Extragem rețeta și variațiile de stoc din `operations` într-un catalog pe resurse. Introducem separat decorul și pictogramele fiecărei meserii. |

La fiecare generalizare păstrăm o brutărie de referință pentru comparație, verificăm reluarea în mijlocul unei ture și revizuim limitele numerice din `save.ts`.
