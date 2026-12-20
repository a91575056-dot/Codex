# MIEZ V5 · De la atelier la trei afaceri

[Joacă](https://miez-tei-v5.vercel.app/) · [Comenzile și contabilitatea](../src/v5/business.ts) · [Extinderea](../src/v5/enterprise.ts) · [Regulile moștenite de la V4](ECONOMY_V4.md)

## Alegeri pentru prima partidă

**Primele cinci minute.** Ai 120 lei. Prima pâine trece prin trei posturi. După vânzare, intră în Echipă → Programe, salvează secvența și angajează un coleg cu 25 lei. Poți păstra până la trei secvențe de câte șase operații. Fiecare copie reține operațiile și produsele. Angajatul așteaptă ingredientele și clientul potrivit. Pentru cerere variată, rolul polivalent poate fi o alegere mai bună. Schimbă tura, rolul și salariul când angajatul este liber. Experiența, oboseala și salariul influențează timpul de lucru.

**În jur de 30 de minute.** O zi economică are 180 de secunde la viteza normală. Compară oferta concurentului, marja, cererea și costul turelor. La Zori alegi prețul unei cești, numărul de doze, servirea personală sau un barista. Prețul se fixează la sosirea clientului. La Flora alegi între livrări mai scumpe, transport personal, pierderi de marfă și răcire. Poți să angajezi un florar și să urmărești de la distanță vânzările și stocul. În Afacere poți încasa o singură dată bonusurile etapelor parcurse.

**Una sau două ore.** Cumpără spațiile pentru a elimina chiriile și alege parteneriatele de șapte zile în funcție de capacitatea echipei. Cerințele și bonusurile cresc cu fiecare succes până la +50%. Contractele expres concură pentru același stoc cu vânzările la tejghea. Ultima etapă cere cinci parteneriate reușite și credit rambursat. Chiar la viteza normală, cele cinci perioade consecutive cer cel puțin 105 minute de simulare. Aceasta este o limită de timp calculată. Retenția umană rămâne de studiat.

## Operațiuni noi

| Decizie | Regulă verificabilă în joc |
|---|---|
| Numerar și bancă | Depuneri, retrageri, credit și rambursări în tranșe de 10, 50 sau 100 lei. Plafon de credit 400 lei. Dobânda de 3% se aplică la schimbarea zilei, rotunjită în sus. Banii depuși trebuie retrași pentru a putea fi cheltuiți. |
| Flora | 75 lei pentru deschidere și 14 lei pe zi sau 540 lei pentru proprietate. Primești câte 5 flori din fiecare dintre cele 3 soiuri. Taxa inițială nu se deduce din prețul de achiziție. |
| Buchet | În magazin atinge florile în ordinea cerută, corectează ultima alegere sau leagă buchetul. Pentru 3–5 flori prețul este 18 + 2 × numărul florilor + partea întreagă din reputație / 30. Se consumă stoc doar la vânzare. După vânzare închide meniul pentru a lăsa să treacă 7–10,9 secunde. |
| Personal Flora | 32 lei pe zi, proporțional cu timpul lucrat. Restul fracționar rămâne la întreruperea turei. Timpul de lucru pornește de la 22 s și scade cu 0,3 s per vânzare până la 9 s. Florarul așteaptă cât timp jucătorul are un aranjament neterminat. |
| Pierderi | La schimbarea zilei se pierd 25% din fiecare soi, rotunjite în sus. Vitrina frigorifică costă 85 lei și 3 lei pe zi. Cu ea se aplică pierderea doar la fiecare a treia zi globală. Un pachet livrat de 12 flori costă 25 lei. Automatizarea îl comandă când un soi scade sub 3 și există fonduri. |
| Transport | Cartier → Dock 9 → Marfă. Ridică personal ingrediente pentru Miez (38 lei), 10 doze pentru Zori (13 lei) sau 12 flori (16 lei). Alege Transportă, apoi Marfă → Descarcă la destinația potrivită. Căruciorul de 60 lei crește capacitatea de la un colet la trei. |
| Interior | Forma permite trei piese simultan. Selectează una, apoi atinge planul, folosește săgețile sau rotește cu 90°. Grila are 25 cm. Ușa, posturile, traseele spre coadă și persoanele sunt protejate. O piesă scoasă rămâne în magazie. |
| Progres | Primele 5 vânzări aduc o primă de 35 lei. Urmează 95 lei pentru 10 cafele și 5 buchete, 250 lei pentru proprietatea celor trei spații și 500 lei pentru cele cinci parteneriate fără credit restant. |

Profitul operațional include dobânda. Rambursarea principalului, depunerile și investițiile nu sunt cheltuieli operaționale. La reluare, jocul verifică egalitatea dintre numerar și capitalul inițial plus profit și credit restant, minus investiții și soldul bancar. Soldul poate deveni negativ. Jocul nu modelează insolvența juridică sau penalități bancare complexe.

## Experiment reproductibil

Rulează `node --import tsx tests/economy5.mjs` din rădăcină. [Scriptul](../tests/economy5.mjs) începe de la zero, angajează un lucrător polivalent, activează reaprovizionarea, verifică etapele la 30 s și reîncarcă partida la fiecare zi. În al doilea scenariu împrumută 100 lei, deschide Zori și Flora și activează ambii specialiști. Rambursează creditul când are 200 lei. Cumpără Miez la peste 520 lei disponibili, Zori la peste 580 lei și Flora la peste 640 lei, în această ordine de verificare. Scenariile nu semnează parteneriate.

| Strategie și timp simulat | Produse Miez | Cafele | Buchete | Profit cumulat | Numerar |
|---|---:|---:|---:|---:|---:|
| Miez · 5 min | 21 | 0 | 0 | 154 | 274 |
| Miez · 30 min | 135 | 0 | 0 | 857 | 557 |
| Miez · 1 h | 272 | 0 | 0 | 1.826 | 1.526 |
| Miez · 2 h | 546 | 0 | 0 | 3.721 | 3.421 |
| Rețea · 5 min | 21 | 19 | 10 | 414 | 394 |
| Rețea · 30 min | 136 | 104 | 84 | 2.788 | 1.328 |
| Rețea · 1 h | 273 | 208 | 184 | 5.693 | 4.233 |
| Rețea · 2 h | 548 | 418 | 385 | 11.513 | 10.053 |

Toate valorile sunt rezultate deterministe în lei virtuali. Rețeaua a rambursat creditul în primele cinci minute și deținea toate spațiile la minutul 30. Acumularea automată devine prea ușoară după această etapă în strategia testată. Ar merita măsurate timpul până la prima proprietate, alegerile de finanțare și frecvența intervențiilor manuale înainte de a majora costuri. Nu avem încă date despre retenție sau venituri reale.
