# Arhitectura prototipului

## Limita dintre simulare și prezentare

Aplicația folosește TypeScript, Vite, Canvas 2D și controale HTML. Domeniul funcționează în Node.js fără browser. Vite produce fișiere statice în `dist/`. Configurația pentru Vercel este în `vercel.json`.

| Modul | Responsabilitate |
|---|---|
| `src/engine.ts` | Starea `Game`, fluxul provocării, contabilitate, resurse și deciziile ucenicului |
| `src/save.ts` | Codificarea stării și validarea prin rejucarea comenzilor |
| `src/main.ts` și `style.css` | Intrare tactilă, comenzi, explicații, persistență locală și adaptare la ecran |
| `src/scene.ts` | Reprezentarea vizuală a stării pe o scenă logică de 240 × 240 pixeli |
| `src/bakery.ts`, `src/people.ts`, `src/items.ts` | Decorul și personajele în Canvas, pictogramele în SVG |
| `tests/engine.test.ts`, `tests/ui.mjs` | Reguli și salvări în Node.js, respectiv interacțiuni în browser prin Playwright |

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
