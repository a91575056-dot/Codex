# MIEZ V13 · Verificări

[Preview verificat](https://miez-logic-v13.vercel.app/?v=13.3) · [Raport economic](ECONOMY_V13.md) · [26 de capturi](../screenshots/v13/)

| Atelier | Bilanț | Reguli manager |
|---|---|---|
| ![Atelier](../screenshots/v13/01-workshop.jpg) | ![Bilanț](../screenshots/v13/ledger.jpg) | ![Reguli](../screenshots/v13/manager.jpg) |

## Mediu și reproductibilitate

Node 24, npm ci, Chromium Linux cu SwiftShader. Directorul de test izolat a exclus copiile locale V7 și V9 care lipsesc din baza V12. Salvările V13 folosesc miez.tycoon.13 și fișiere MIEZ-13. Se pornește o economie nouă. V12 rămâne în cheia sa. Nu există conversie a stocurilor vechi care nu au termene sau costuri istorice.

- `npm test` a trecut cu 153 teste, inclusiv 10 dedicate V13. Verifică rezervările, vânzarea unică, conturile, creditele, restanțele, recuperarea, expirările, reluarea în timpul procesării, furnizorii, avansarea personalului, transferul și controlul ceasului.
- `npm run build` a trecut. Ultimul build folosește `npm run build -- --outDir output` pentru a păstra și buildul intermediar. Preview-ul static separat a răspuns HTTP 200 cu index-BlDx996I.js. Nu s-a executat întreaga suită prin rețea.
- `npm run economy` a rulat de două ori cu rezultate identice după reglajul final. Reconcilierea soldului este verificată la fiecare secundă din primele două ore. Salvarea este comparată integral la punctele de control și la fiecare revenire.
- `npm run test:ui` a trecut de la joc nou la prima vânzare, revendicare și reîncărcare. Sunt testate atingerea și tragerea ingredientului, harta, plasarea, finisajele, furnizorul, catalogul, interfața engleză, cinematica și tableta. Etapele avansate din capturi folosesc stări pregătite. Evoluția integrală de la zero este simulată separat.
- `node --import tsx tests/backup13.mjs`, `lesson13.mjs`, `gestures13.mjs` și `ledger13.mjs` cu aceeași comandă au trecut. Acoperă exportul, achiziția și importul, instruirea după angajare, rotirea camerei, mutarea liberă, pinch, creditul și persistența regulilor de manager. Testul de registru folosește clicuri DOM și un manager pregătit. Traseul tactil complet a rulat înaintea ultimelor ajustări de texte și transfer. Transferul e verificat în motor. Repoziționarea vizuală după transfer rămâne de confirmat manual.

## Randare

`npm run profile` a comparat camere identice la 390 × 844, pixel ratio 1. Fiecare pereche a avut același număr de apeluri de desenare și triunghiuri.

| Scenă | Apeluri V12 / V13 | Triunghiuri V12 / V13 |
|---|---|---|
| Atelier | 24 / 24 | 17 862 / 17 862 |
| Brutărie | 38 / 38 | 34 690 / 34 690 |
| Patiserie | 36 / 36 | 28 458 / 28 458 |
| Fabrică | 50 / 50 | 25 340 / 25 340 |
| Rețea | 51 / 51 | 26 026 / 26 026 |
| Flora | 22 / 22 | 60 918 / 60 918 |

Flora rămâne cea mai încărcată geometric. Nu sunt măsurate consumul energetic, timpii CPU/GPU, memoria sau FPS pe dispozitiv real. În capturile inspectate, raportul de casă este dens și opțiunile managerului necesită derulare.

## De verificat pe iPhone și iPad

1. În Safari, pornește fără salvare, urmărește indicatoarele și încearcă prima vânzare fără ajutor. Notează unde se pierde următoarea acțiune.
2. Schimbă prețul, urmărește bugetul primului client și verifică bilanțul la schimbarea zilei. Compară două sesiuni cu furnizori diferiți.
3. Mută un angajat liber înainte de angajarea managerului, demonstrează operațiunea și verifică poziția după reîncărcare. Închide fila cu un lot pornit și revino cu și fără manager.
4. Testează salvarea în Files, restaurarea, modul cinematic și Flora cu echipă completă. Nu există backend care să autentifice ora sau fișierele locale.

Concurența este un indice de preț sezonier. Locațiile secundare au un model agregat de cerere. Nu sunt simulate firme rivale cu propriul bilanț, iar cele trei obiective noi dau XP în cadrul progresiei existente. Echilibrul și retenția necesită testare umană.
