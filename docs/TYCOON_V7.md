# MIEZ Atelier · Decizii de produs

Obiectivul primei sesiuni este ca jucătorul să poată explica de ce a ales următoarea investiție. Controlul principal avansează un singur lot. Rețeta, furnizorul, angajații și deschiderea de puncte de vânzare devin decizii separate pe parcurs.

## Analiza comparativă

Am folosit [cercetarea arhivată](MARKET_RESEARCH_V2.md), inclusiv secțiunile despre clasamente, categorii și riscuri, descrierea Steam arhivată pentru Game Dev Tycoon și analiza calitativă a mecanicilor cunoscute. Accesul direct la paginile comerciale a fost blocat din Cloud. Linkurile de mai jos sunt repere pentru verificare. Nu am retestat versiunile comerciale curente. Motivațiile sunt ipoteze de design.

| Joc | Ce observă și învață jucătorul | Decizie pentru MIEZ și risc de urmărit |
|---|---|---|
| [Idle Miner Tycoon](https://www.idleminertycoon.com/) | Extracția, transportul și distribuția au debite diferite. Managerii elimină intervențiile repetitive. | Coacerea și servirea se predau separat. După angajare, verificăm dacă demonstrația necesară este clară. |
| [Eatventure](https://play.google.com/store/apps/details?id=com.hwqgrhhjfd.idlefastfood) | Primele vânzări finanțează echipamente și personal în același spațiu. Stațiile deschise schimbă traseul comenzilor. | Prima vânzare finanțează malaxorul. Păstrăm o singură cameră și o acțiune dominantă. Riscul este ca butonul să devină mecanic. |
| [Hay Day](https://supercell.com/en/games/hayday/) | Procesarea și comenzile concurente dau valoare planificării următoarei sesiuni. | Rețeta scumpă încetinește comenzile urgente. Contractul are taxă anunțată și termen scurt. Nu se pierde marfa nevândută la închidere. |
| [Game Dev Tycoon](https://store.steampowered.com/app/239820/) | Proiectele finanțează tehnologie și specializare. Rezultatele invită jucătorul să încerce o altă combinație. | XP deschide alternative de investiții. Rețeta și moara schimbă costul și durata lotului. Meniul explică marja. |
| [AdVenture Capitalist](https://hyperhippo.com/games/adventure-capitalist/) | Managerii preiau afacerile, iar multiplicatorii și resetările creează noi praguri de optimizare. | Punctele comerciale dau venit fix la 30 s. Evităm multiplicarea exponențială și resetarea obligatorie. Urmărim surplusul de numerar. |
| [Township](https://playrix.com/games/township) | Livrările conectează producția și creșterea localității. | Rețeaua se gestionează dintr-o listă. Extinderea cere rezultate comerciale și capital. Lipsa diferențierii între ultimele francize trebuie testată. |

Referința internă [brutăria timpurie](../screenshots/01-brutarie.png) pune cuptorul și tejgheaua în centru, cu tonuri calde și un îndemn clar. V7 reutilizează modelele și animațiile proiectului din [V6](../public/v6/NOTICES.txt), cu contor, obiectiv și o singură comandă de producție. Nu există importuri de resurse din jocurile analizate.

## Ritmul urmărit

- **5 minute.** Vinde prima pâine, investește în malaxor sau economisește pentru brioșe. Angajează și arată o coacere și o vânzare. Lansează prima tură automată.
- **30 de minute.** Compară planul managerului cu selectarea manuală a meniului, gestionează ploaia și festivalul, deschide puncte de vânzare. Volum reduce durata pâinii, Gourmet adaugă 2 L per brioșă, Expres adaugă 95 L la contracte. Schimbarea direcției se blochează 60 s.
- **2 ore.** Combină o specializare cu extinderea. Rețeaua impune câte un contract câștigat pentru fiecare franciză cumulată. O comandă ratată costă cel mult taxa. Făina se decontează la vânzare, astfel încât se poate reveni de la sold zero.
- **Ziua 7.** Verifică dacă rezultatele turelor offline și trecerea între specializări motivează o nouă investiție. Compară o revenire scurtă cu o sesiune activă.
- **Ziua 30.** Evaluează saturația rețelei cu maximum 30 de francize. Nu există conținut exclusiv calendaristic. Ultimele puncte repetă modelul economic inițial, risc pentru varietate. Aceste repere sunt obiective de playtest, fără date de retenție.

## Protocol pentru playtest uman

Pe iPhone Safari, iPad Safari și Android Chrome, pornește într-un profil nou și lasă participantul să joace cinci minute fără instrucțiuni. Cere acord pentru notițe. Cronometrează prima vânzare, prima achiziție și prima demonstrație reușită. Notează apăsările fără rezultat, textul tăiat și momentul în care cere ajutor. Întreabă „Ce s-a schimbat după investiție?” și „Ce ai face cu următorii 100 L?”.

La 15 și 30 minute cere explicarea costului unei ratări și alegerea dintre două strategii. La 120 minute verifică dacă automatizarea mai lasă decizii relevante. După închidere și redeschidere verifică diferența de sold cu formula offline. Cere note de la 1 la 5 pentru claritate, satisfacție și intenție de revenire, apoi motivul. Separă revenirea spontană de sesiunea programată la 7 și 30 zile. Înregistrează local FPS, timp de cadru și temperatură după 15 minute pe același dispozitiv. Nu colecta identificatori personali.
