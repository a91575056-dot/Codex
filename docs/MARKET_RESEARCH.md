# Piața jocurilor mobile pentru un fondator solo

**18 decembrie 2026 · Android și iOS · decizie înainte de producție**

**Recomandare pentru validare — [Ploaie cu retur](GAME_CONCEPTS.md).** O picătură schimbă poziția frunzelor în drum spre o floare. Din floare pleacă un licurici care trebuie să ajungă la lună prin grădina tocmai schimbată. Jucătorul face o singură alegere cu două consecințe. Merită să aflăm dacă oamenii pot anticipa întoarcerea și dacă cer o a doua grădină.

Trei observații au cântărit cel mai mult în decizie.

1. **Descoperirea și încasările au dinamici diferite.** În cele patru observații săptămânale în SUA, doar trei jocuri au rămas în primele zece gratuite Google Play de fiecare dată. În topul după încasări au rămas aceleași zece, în ordine variabilă. Pentru un studio mic e mai plauzibil să testeze o regulă distinctă și un produs finit decât să susțină calendarul de evenimente al liderilor.
2. **Oamenii pot accepta o problemă grea și pot respinge condițiile reluării.** În două arhive Google Play, recenziile cu note mici menționează reclamele mult mai frecvent. În studiul App Store, recenziile despre presiunea de a cumpăra sunt asociate unor note mai mici decât cele despre dificultate. Propunem încercări gratuite, eșec explicabil și conținut opțional contra cost.
3. **Există exemple de provocări și povești ușor de relatat.** Cercetarea socială susține testarea unor formate de prezentare. Nu confirmă că un puzzle nou va deveni viral. Primul test trebuie să poată infirma ideea înaintea unei investiții în grafică sau niveluri.

## Ce am putut verifica

Am consultat arhive publice cu date din magazine și de pe platformele sociale, fișiere de recenzii, analize independente și discuții publice ale comunităților. Rețeaua a blocat accesul direct la magazine și la principalele rețele sociale. Cererea de extindere a accesului nu a fost aprobată. Linkurile arhivelor fixează versiunile analizate. Linkurile către magazine și clipuri servesc la identificarea produselor și pot afișa ulterior alte informații. Nu am testat personal jocurile. Descrierile editorilor arată ce promit aceștia.

Separăm **observațiile** din fișiere, **estimările terților** cu metodele lor și **ipotezele de produs**. Poziția într-un clasament este ordinală. Nu permite deducerea instalărilor, veniturilor, profitului sau retenției. O campanie plătită, un eveniment sau sezonul sărbătorilor pot afecta simultan clasamentele și atenția socială. Studiul urmărește potrivirea cu resursele unui fondator, fără o estimare a dimensiunii totale a pieței.

## 1. Ce apare în magazine

### Patru observații săptămânale în SUA

Am selectat pentru fiecare vineri ultima captură validă disponibilă la momentul cercetării, după data locală din [indexul AppOrbit](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/views/agent-index-v1.json). Arhiva independentă folosește fluxul Apple și un colector pentru Google Play. Am exclus capturile parțiale, inclusiv topul Apple cu plată din 18 decembrie. [Definiții și controale de calitate](https://github.com/ivershuo/apporbit/blob/a7a95624aeb24aaf4627133e84e9ee8c16c1e355/docs/data-format.md).

**Câte jocuri au eticheta exactă „Puzzle” în fiecare top 100?** Fiecare fracție trimite la clasamentul folosit. Am asociat identificatorii din `entries` cu fișele aceleiași colectări, după magazin și `appId`, apoi am căutat elementul exact `Puzzle` în `storeCategories`. Un joc poate avea mai multe etichete. De exemplu, Gossip Harbor are mecanică de combinare și apare în fișa Google ca simulare. Comparațiile între platforme sunt orientative.

| Ziua locală în SUA | App Store · gratuite | Play · gratuite | Play · încasări | Play · cu plată¹ | Fișe de joc |
|---|---:|---:|---:|---:|---|
| 27 nov. | [45/100](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/apple/US/games/top-free/2026/11/27/20261127T190119660Z.json) | [41/100](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/google-play/US/games/top-free/2026/11/27/20261127T190120505Z.json) | [23/100](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/google-play/US/games/top-grossing/2026/11/27/20261127T190120624Z.json) | [5/99](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/google-play/US/games/top-paid/2026/11/27/20261127T190120570Z.json) | [Metadate](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/metadata/events/2026/11/27/20261127T190119123Z.ndjson) |
| 04 dec. | [53/100](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/apple/US/games/top-free/2026/12/04/20261204T180035102Z.json) | [46/100](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/google-play/US/games/top-free/2026/12/04/20261204T180035412Z.json) | [25/100](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/google-play/US/games/top-grossing/2026/12/04/20261204T180035471Z.json) | [5/99](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/google-play/US/games/top-paid/2026/12/04/20261204T180035332Z.json) | [Metadate](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/metadata/events/2026/12/04/20261204T180033996Z.ndjson) |
| 11 dec. | [57/100](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/apple/US/games/top-free/2026/12/11/20261212T023029775Z.json) | [49/100](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/google-play/US/games/top-free/2026/12/11/20261212T023030092Z.json) | [23/100](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/google-play/US/games/top-grossing/2026/12/11/20261212T023030685Z.json) | [8/98](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/google-play/US/games/top-paid/2026/12/11/20261212T023030736Z.json) | [Metadate](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/metadata/events/2026/12/12/20261212T023029412Z.ndjson) |
| 18 dec. | [49/100](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/apple/US/games/top-free/2026/12/18/20261218T154739817Z.json) | [49/100](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/google-play/US/games/top-free/2026/12/18/20261218T154740024Z.json) | [22/100](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/google-play/US/games/top-grossing/2026/12/18/20261218T154740089Z.json) | [6/100](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/google-play/US/games/top-paid/2026/12/18/20261218T154739967Z.json) | [Metadate](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/metadata/events/2026/12/18/20261218T154738218Z.ndjson) |

¹ Numitorul este numărul de poziții cu metadate găsite. La jocurile cu plată Google Play au lipsit una, una și respectiv două fișe în primele trei observații. Clasamentul „cu plată” grupează jocurile care costă la instalare. Clasamentul „încasări” ordonează jocurile după cheltuielile urmărite de magazin și nu descrie complet afacerile finanțate prin publicitate.

**Ce rezistă în timp.** Am intersectat identificatorii din primele zece poziții ale celor patru zile, separat pentru fiecare listă. Au rămas 5 jocuri în App Store gratuit, 3 în Play gratuit, 10 în Play după încasări și 5 în Play cu plată. La nivelul primelor 100 au rămas 61, 56, 79 și respectiv 56. Acesta este un indicator de stabilitate a clasamentului. Retenția jucătorilor necesită date despre cohorte.

| Joc și clasament în SUA | 27 nov. | 4 dec. | 11 dec. | 18 dec. | Ce sugerează pentru selecție |
|---|---:|---:|---:|---:|---|
| Tidy Room! · Apple gratuit | 4 | 1 | 1 | 1 | Promisiunea „fă ordine” e lizibilă imediat. |
| Tidy Room! · Play gratuit | 21 | 5 | 1 | 1 | Aceeași idee poate prinde în ritmuri diferite. |
| Meowdoku · Apple gratuit | 1 | 3 | 5 | 5 | Deducția abstractă poate avea un obiectiv vizual concret. |
| Meowdoku · Play gratuit | 4 | 7 | 6 | 3 | Un puzzle logic rămâne vizibil pe ambele platforme în fereastra aleasă. |
| Block Blast! · Play gratuit | 5 | 15 | 9 | 13 | Versiunea Lite este o aplicație separată, pe locurile 1, 1, 3 și 7. |
| MONOPOLY GO! · Play încasări | 1 | 1 | 1 | 1 | Reperele sociale și marca fac dificilă comparația cu un debut independent. |
| Royal Match · Play încasări | 6 | 6 | 5 | 3 | Produs matur cu progres în mai multe straturi. |
| Gossip Harbor · Play încasări | 5 | 7 | 3 | 4 | Povestea adaugă un motiv de revenire și un cost de producție recurent. |
| Candy Crush Saga · Play încasări | 4 | 4 | 4 | 5 | Concurență persistentă pentru niveluri de tip match-3. |
| Balatro · Play cu plată | 9 | 8 | 7 | 2 | Există loc pentru decizii combinatorii într-un produs plătit. |
| Mini Metro · Play cu plată | 32 | 35 | 25 | 25 | Un sistem simplu vizual poate susține mai multe moduri. |

Pe 18 decembrie, **19 jocuri** erau simultan în top 100 gratuite și top 100 după încasări pe Google Play SUA. Nouă dintre ele aveau eticheta Puzzle. Tidy Room! era primul la gratuite și al 94-lea la încasări. Dintre cele 49 de puzzle-uri gratuite din top, 33 declarau și publicitate, și achiziții în aplicație, 12 doar publicitate și 4 doar achiziții. Am încrucișat `adSupported` cu `offersIAP`. Etichetele nu dezvăluie frecvența reclamelor, rata de plată ori sursa dominantă a încasărilor.

**Implicație comercială.** Lansarea gratuită cu deblocare unică, fără reclame, concurează cu multe produse care au mai multe surse de finanțare. O alegem ca ipoteză ușor de înțeles și de operat. Principalul risc este că venitul per utilizator nu va acoperi costul atragerii lui. Avem nevoie de distribuție organică măsurată și de o probă reală de cumpărare înainte de extindere.

### Cât de mult se schimbă imaginea între țări

Poziții la **18 decembrie 2026**, în ordinea **App Store / Google Play**. Semnul „—” înseamnă că identificatorul urmărit nu apare în primele 100. E posibil să existe o variantă regională cu alt identificator.

| Piață | Tidy Room! | Meowdoku | Roblox | Sursele top 100 gratuite |
|---|---:|---:|---:|---|
| SUA | 1 / 1 | 5 / 3 | 11 / 2 | [Apple](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/apple/US/games/top-free/2026/12/18/20261218T154739817Z.json) · [Play](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/google-play/US/games/top-free/2026/12/18/20261218T154740024Z.json) |
| Regatul Unit | 1 / 1 | 6 / 14 | 19 / 4 | [Apple](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/apple/GB/games/top-free/2026/12/18/20261218T103123188Z.json) · [Play](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/google-play/GB/games/top-free/2026/12/18/20261218T103123440Z.json) |
| Germania | 1 / 1 | 7 / 14 | 17 / 5 | [Apple](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/apple/DE/games/top-free/2026/12/18/20261218T093641392Z.json) · [Play](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/google-play/DE/games/top-free/2026/12/18/20261218T093641829Z.json) |
| Brazilia | 2 / 7 | 6 / 25 | 4 / 3 | [Apple](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/apple/BR/games/top-free/2026/12/18/20261218T135514255Z.json) · [Play](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/google-play/BR/games/top-free/2026/12/18/20261218T135514547Z.json) |
| Indonezia | 2 / 16 | — / — | 6 / 2 | [Apple](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/apple/ID/games/top-free/2026/12/18/20261218T003845950Z.json) · [Play](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/google-play/ID/games/top-free/2026/12/18/20261218T003847249Z.json) |
| India | 8 / — | — / — | 15 / 24 | [Apple](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/apple/IN/games/top-free/2026/12/18/20261218T014752927Z.json) · [Play](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/snapshots/google-play/IN/games/top-free/2026/12/18/20261218T014752302Z.json) |

Tidy Room! apare în fruntea ambelor magazine în trei piețe, dar distanța dintre platforme crește în Indonezia și India. În Brazilia, Projeto Grau 2 era primul pe Play. O campanie care funcționează în SUA nu justifică automat același cost de promovare pe alte piețe.

Un al doilea reper provine din [Puzzle Game Data Study, rezultatele pe țări](https://github.com/durunalan/puzzle-game-analytics/blob/5e35ae47f3b7d296b3a223b66d13a25ea51629ab/results/market.json). La **3 decembrie 2026**, 1.480 dintre 4.699 de poziții din topurile App Store de jocuri după încasări din 47 de piețe erau ocupate de puzzle-uri (31,5%). [Metoda autorului](https://github.com/durunalan/puzzle-game-analytics/blob/5e35ae47f3b7d296b3a223b66d13a25ea51629ab/python/40_market.py) intersectează topul general cu topul categoriei Puzzle din fiecare țară. Fiecare poziție are aceeași greutate, iar un joc prezent în mai multe țări se repetă. Indicatorul nu reprezintă cotă din venituri.

| App Store după încasări, 3 dec. | SUA | Brazilia | Germania | România | Japonia | Coreea de Sud |
|---|---:|---:|---:|---:|---:|---:|
| Locuri ocupate de puzzle-uri din 100 | 46 | 36 | 35 | 29 | 19 | 16 |
| Locul Royal Match | 4 | 7 | 2 | 11 | 18 | 20 |
| Locul Candy Crush Saga | 6 | 4 | 10 | 7 | 94 | 79 |

**Ordine de testare propusă.** Începem cu vorbitori de română pentru interviuri accesibile fondatorului și de engleză pentru verificarea instrucțiunilor. Repetăm în portugheza braziliană pentru a vedea dacă schimbarea pieței și a dispozitivelor afectează înțelegerea. Testăm și cu utilizatori care nu cunosc limbile tutorialului, cu sunetul oprit și cu simboluri în locul codurilor exclusiv cromatice. Japonia și Coreea necesită verificări locale proprii înaintea unei investiții. Pozițiile din topuri nu indică prețul optim.

## 2. Ce face jucătorul și de ce s-ar întoarce

Sursele pentru reguli și oferte sunt [fișele celor două magazine, arhivate la 18 decembrie](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/metadata/events/2026/12/18/20261218T154738218Z.ndjson). Am folosit descrierile și câmpurile comerciale Google Play. În tabel, **A** indică publicitate declarată, **I** achiziții în aplicație, **P** cumpărarea jocului. Coloana finală reprezintă interpretarea noastră. Nu există rate publice de retenție în aceste fișe.

| Joc | Acțiune și progres descris | Model Play | Motiv probabil de revenire și costul pentru un fondator |
|---|---|---|---|
| [Tidy Room!](https://apps.apple.com/us/app/tidy-room/id6831317859) | Alegi obiecte suprapuse pentru coșuri, fără să umpli tava. Camerele se eliberează fără cronometru. | A + I | Închiderea vizuală a unei sarcini. Fiecare cameră distinctă consumă ilustrație și testare. |
| [Meowdoku](https://play.google.com/store/apps/details?id=com.oakever.meowdoku) | Deduci unde să așezi câte o pisică pe regiune, cu restricții de vecinătate, rând și coloană. Ai un număr limitat de greșeli. | A + I | Satisfacția certitudinii. O regulă simplă cere grile fără ambiguități. |
| [Sort Streak](https://play.google.com/store/apps/details?id=com.oakever.sortparade) | Muți flori pe sfori cu spațiu limitat ca să umpli ghivece. | A | Fiecare grup terminat arată progresul. Tema singură se poate imita ușor. |
| [Block Blast!](https://play.google.com/store/apps/details?id=com.block.juggle) și [Lite](https://play.google.com/store/apps/details?id=com.blockblast.lite) | Plasezi piese pe 8×8, elimini linii și legi combinații pentru record. | A + I / A | Revanșă rapidă, cost mic de conținut. Echitatea selecției pieselor poate fi contestată. |
| [Royal Match](https://play.google.com/store/apps/details?id=com.dreamgames.royalmatch) | Combini piese, obții resurse pentru castel, participi la competiții și evenimente. | I | Scop imediat, decor de finalizat și presiune socială. Volum mare de niveluri și operațiuni. |
| [Candy Crush Saga](https://play.google.com/store/apps/details?id=com.king.candycrushsaga) | Obiective și obstacole succesive, combinații, ajutoare și recompense. | A + I | Obiectivul următor este clar. Crearea și echilibrarea continuă a nivelurilor sunt costisitoare. |
| [Gossip Harbor](https://play.google.com/store/apps/details?id=com.mergegames.gossipharbor) | Combini preparate, servești clienți, renovezi un restaurant și descoperi un mister. | A + I | Curiozitatea susține progresul. Scrierea, traducerea și ilustrarea cresc împreună. |
| [MONOPOLY GO!](https://play.google.com/store/apps/details?id=com.scopely.monopolygo) | Arunci zarurile, construiești, cooperezi și participi la turnee temporare. | I | Angajamentul față de alți oameni. Calendarul și infrastructura de evenimente sunt greu de susținut solo. |
| [Roblox](https://play.google.com/store/apps/details?id=com.roblox.client) | Schimbi experiențele, joci cu prieteni și îți personalizezi avatarul. | I | Identitate și noutate aduse de creatori. O platformă proprie ar cere moderare și securitate. |
| [Whiteout Survival](https://play.google.com/store/apps/details?id=com.gof.global) | Refaci o așezare, dezvolți eroi, culegi resurse și formezi alianțe. | I | Investiție pe termen lung și apartenență. Economia persistentă și echilibrarea între jucători depășesc bugetul presupus. |
| [Balatro](https://play.google.com/store/apps/details?id=com.playstack.balatro.android) | Construiești combinații de cărți, modifici regulile prin jokeri, deschizi pachete de joc noi. | P | Experimentarea generează povești diferite. Interacțiunile dintre reguli multiplică testele. |
| [Geometry Dash](https://play.google.com/store/apps/details?id=com.robtopx.geometryjump) | Sincronizezi salturi, exersezi, personalizezi și construiești niveluri. | P | Perfecționarea este vizibilă. Latența, muzica și distribuirea creațiilor necesită atenție. |
| [Mini Metro](https://play.google.com/store/apps/details?id=nz.co.codepoint.minimetro) | Redesenezi rețeaua când apar stații. Există moduri diferite și provocare zilnică. | P | Același set de reguli permite planuri noi. Simularea trebuie să rămână lizibilă pe telefon. |

**Decizie de design.** Împrumutăm principiul unui obiectiv vizibil și al unei reîncercări instructive. Propunem ca prima acțiune să schimbe chiar regulile drumului de întoarcere. Astfel, jucătorul poate explica ce a mers prost fără să consulte o economie de resurse sau un inventar. Verificarea diferențelor față de jocuri apropiate apare în [fișele finaliștilor](GAME_CONCEPTS.md).

## 3. Descoperire și comportament social

### TikTok — o decizie vizibilă poate deveni un episod

Am analizat [arhiva publică EinzzTools](https://github.com/EinzzTools/EinzzTools-TikTok-Trends/tree/d952793941a7df5ebc5323afba3a7065727287ea) din 7–18 decembrie 2026. Cele 273 de fișiere `data/video/{țară}/history` din 13 piețe conțin 3.245 de apariții în liste generale de tendințe, cu **762 de clipuri distincte** după `ItemId`. Am căutat în descrieri (`ItemName`), fără diferențiere între majuscule și minuscule. Piețele sunt SUA, Germania, Regatul Unit, Franța, Brazilia, Spania, Italia, Australia, Coreea de Sud, Indonezia, Filipine, Canada și Mexic. Datele provin de la un furnizor terț. Acoperirea este discontinuă, datele indică momentul capturii, iar analiza se limitează la metadate.

- **Povești în jurul jocului.** Șase clipuri distincte menționează „roblox”. În [Australia](https://github.com/EinzzTools/EinzzTools-TikTok-Trends/blob/d952793941a7df5ebc5323afba3a7065727287ea/data/video/AU/history/2026-12-18_12-06-30.json#L349) și [Brazilia](https://github.com/EinzzTools/EinzzTools-TikTok-Trends/blob/d952793941a7df5ebc5323afba3a7065727287ea/data/video/BR/history/2026-12-18_12-06-30.json#L351) descrierile anunță episoade numerotate. În [Franța](https://github.com/EinzzTools/EinzzTools-TikTok-Trends/blob/d952793941a7df5ebc5323afba3a7065727287ea/data/video/FR/history/2026-12-15_09-12-23.json#L194) premisa e o decizie a unui vameș. În [Germania](https://github.com/EinzzTools/EinzzTools-TikTok-Trends/blob/d952793941a7df5ebc5323afba3a7065727287ea/data/video/DE/history/2026-12-11_13-57-23.json#L155), [Indonezia](https://github.com/EinzzTools/EinzzTools-TikTok-Trends/blob/d952793941a7df5ebc5323afba3a7065727287ea/data/video/ID/history/2026-12-07_17-51-10.json#L66) și [Filipine](https://github.com/EinzzTools/EinzzTools-TikTok-Trends/blob/d952793941a7df5ebc5323afba3a7065727287ea/data/video/PH/history/2026-12-10_02-32-56.json#L210) apar etichete de animație. Pentru un studio mic, merită testată o serie cu aceeași situație și consecințe diferite, pe care jucătorii le pot reproduce.
- **Jocul și evenimentul atrag atenția în contexte diferite.** Pentru Mobile Legends, un [clip din lista filipineză](https://github.com/EinzzTools/EinzzTools-TikTok-Trends/blob/d952793941a7df5ebc5323afba3a7065727287ea/data/video/PH/history/2026-12-08_18-05-45.json#L228) folosește etichetele unei colaborări. Separat, în [lista de subiecte din Indonezia](https://github.com/EinzzTools/EinzzTools-TikTok-Trends/blob/d952793941a7df5ebc5323afba3a7065727287ea/data/topic/ID/history/2026-12-18_12-06-30.json#L798) apare „leovan mlbb gameplay”. Un fondator poate testa demonstrații ale unei mutări memorabile fără costul unei licențe.

**Limita comercială.** Nicio descriere nu conține „puzzle”, „Block Blast” sau „Royal Match”, inclusiv cuvintele lipite. Eșantionul general nu poate confirma sau exclude cererea pentru puzzle-uri. Pentru același nivel, aș compara un clip care invită la alegere înaintea deznodământului cu unul care arată direct soluția. Aș urmări distribuiri per vizualizare și, separat, câți vizitatori pornesc jocul și termină prima provocare.

### YouTube — o regulă neașteptată poate fi subiectul unui episod

Am analizat titlurile și metadatele din [arhiva publică YouTube Trending Analytics](https://github.com/sheb1lmsp/youtube-trending-analytics/tree/c06a5f4bd394cb5a257e4356be08fb81dd057fb5/data/videos). [Colectorul](https://github.com/sheb1lmsp/youtube-trending-analytics/blob/c06a5f4bd394cb5a257e4356be08fb81dd057fb5/scripts/fetch_youtube_trend.py) cere YouTube Data API până la 50 de rezultate `mostPopular` pe țară, din toate categoriile. Am comparat patru zile de vineri, 27 noiembrie și 4, 11, 18 decembrie 2026, în SUA, Brazilia, Germania, România, Indonezia și Japonia. Din 1.186 de înregistrări brute am păstrat categoria Gaming (`category_id=20`) și am numărat o singură dată fiecare `video_id` în fiecare grup analizat.

| Indicator | 27 nov. | 4 dec. | 11 dec. | 18 dec. | Unice pe întreaga perioadă |
|---|---:|---:|---:|---:|---:|
| Videoclipuri Gaming distincte | 100 | 110 | 114 | 119 | 438 |
| Dintre ele, titluri cu „Minecraft” sau „Roblox” | 21 | 19 | 20 | 26 | 86 |

Căutarea literală în câmpul `title`, indiferent de majuscule, surprinde recurența acestor două nume în fiecare săptămână. Rezultatul diferă între piețe, cu 28 din 86 în Indonezia, 16 din 76 în România și 1 din 93 în Japonia. Scrierile locale precum マイクラ scapă căutării, deci diferența nu măsoară popularitatea relativă a jocurilor. În arhivă, fiecare fișier urmează modelul `country=XX/year=2026/month=MM/trending_XX_2026-MM-ZZ.csv`.

**Verificare pentru jocuri mobile.** În aceleași 438 de titluri Gaming distincte după ID, căutarea literală fără diferențierea majusculelor a găsit două clipuri cu „Free Fire” sau „FreeFire”, două cu „Clash Royale”, două cu „PUBG Mobile” sau „BGMI” și unul cu „Brawl Stars”. Niciunul nu menționează explicit „Tidy Room”, „Meowdoku”, „Block Blast”, „Candy Crush”, „Gossip Harbor” sau „Royal Match”. Un joc poate fi vizibil în magazin fără ca numele lui să apară în această selecție de pe YouTube. Din acest motiv nu am acordat automat note mari de viralitate tuturor puzzle-urilor.

| Ce promite titlul | Exemplu verificabil în arhivă | Ce am testa pe mobil |
|---|---|---|
| O regulă cu urmări disproporționate | În [SUA, 18 dec.](https://github.com/sheb1lmsp/youtube-trending-analytics/blob/c06a5f4bd394cb5a257e4356be08fb81dd057fb5/data/videos/country=US/year=2026/month=12/trending_US_2026-12-18.csv), [PrestonPlayz](https://www.youtube.com/watch?v=eolKufQXCNc) propune distrugerea tuturor blocurilor la spargerea unuia singur, iar [EYstreem](https://www.youtube.com/watch?v=MreX_dvNz98) transformă tot ce atinge în unt. | Un gest vizibil, o pauză în care spectatorul poate anticipa rezultatul și o consecință în lanț. |
| O încercare cu o restricție pe care publicul o poate verifica | În [Germania, 4 dec.](https://github.com/sheb1lmsp/youtube-trending-analytics/blob/c06a5f4bd394cb5a257e4356be08fb81dd057fb5/data/videos/country=DE/year=2026/month=12/trending_DE_2026-12-04.csv), [Trymacs](https://www.youtube.com/watch?v=YN4bZSeNiTo) urmărește 12 victorii fără achiziții în Clash Royale. În [Brazilia, aceeași dată](https://github.com/sheb1lmsp/youtube-trending-analytics/blob/c06a5f4bd394cb5a257e4356be08fb81dd057fb5/data/videos/country=BR/year=2026/month=12/trending_BR_2026-12-04.csv), [FREITAS](https://www.youtube.com/watch?v=HqaAb2gycDw) combină un costum nou cu o încercare solo contra unei echipe în Free Fire. | O provocare cu limite identice pentru toți. Rezultatul arată câte mutări s-au folosit și codul tablei, ca spectatorul să poată încerca aceeași problemă. |
| O poveste inspirată de personaje | În [România, 18 dec.](https://github.com/sheb1lmsp/youtube-trending-analytics/blob/c06a5f4bd394cb5a257e4356be08fb81dd057fb5/data/videos/country=RO/year=2026/month=12/trending_RO_2026-12-18.csv), canalul Brawl Stars apare cu [o animație despre două personaje](https://www.youtube.com/watch?v=BQmJMrhHOK0). | O reacție memorabilă a unui personaj la finalul partidei, dacă ajută publicul să înțeleagă reușita. Un serial animat ar depăși bugetul de producție presupus. |

**Limită.** Am verificat metadatele arhivate de un terț. Linkurile YouTube sunt reconstruite din identificatori. Nu am vizionat clipurile. Eșantionul amestecă platforme de joc, transmisiuni și materiale promoționale. Nu izolează Shorts și nu măsoară instalări. Un creator cunoscut ori o franciză mare poate explica vizibilitatea. Testul util pentru un studio nou este dacă un spectator poate explica provocarea văzând doar tabla și gestul.

### Reddit și comunitățile de jocuri

**Cum am citit Reddit.** Am căutat în titlurile din fișierele zilnice disponibile pentru 2025 și 2026, până la 17 decembrie inclusiv, în [arhiva independentă Top of Reddit](https://github.com/mgerb/top-of-reddit/tree/1e50547202f922ebf306315f9e8bff462fafd597). Printre termenii căutați s-au numărat „mobile games”, „Wordle”, „Balatro”, „puzzle”, „in game ads” și „indie game”. Arhiva urmărește postări care au ajuns pe prima pagină a r/all, deci favorizează subiecte cu public larg. Datele de mai jos sunt zilele din arhivă. Am verificat titlurile și trimiterile din arhivă. Accesul direct la Reddit a fost restricționat, astfel că nu am analizat comentariile, distribuția opiniilor sau evoluția voturilor.

| Semnal observat | Ce merită testat pe mobil |
|---|---|
| Pe 5 iulie 2026, [titlul despre Wordle și Words With Friends](https://github.com/mgerb/top-of-reddit/blob/1e50547202f922ebf306315f9e8bff462fafd597/2026/07/07-05-2026.md#L242) descrie un ritual între frați. Pe 11 iulie, [un jucător se plânge](https://github.com/mgerb/top-of-reddit/blob/1e50547202f922ebf306315f9e8bff462fafd597/2026/07/07-11-2026.md#L123) că a aflat răspunsul la Wordle fără să vrea. | O probă comună pentru prieteni. Rezultatul distribuit arată dificultatea și numărul de încercări. Soluția se deschide separat, la cerere. |
| În [r/balatro, 12 februarie 2025](https://github.com/mgerb/top-of-reddit/blob/1e50547202f922ebf306315f9e8bff462fafd597/2025/02/02-12-2025.md#L576), o glumă despre o partidă rară pornește de la cererea codului care reproduce configurația inițială. | Un cod scurt „încearcă și tu” face dintr-o reușită o provocare. Testul relevant este dacă destinatarul începe partida, dincolo de apăsarea butonului de partajare. |
| [Pe 4 mai 2026](https://github.com/mgerb/top-of-reddit/blob/1e50547202f922ebf306315f9e8bff462fafd597/2026/05/05-04-2026.md#L77) apare tema reclamelor forțate pe PC. În [r/Steam, 13 septembrie](https://github.com/mgerb/top-of-reddit/blob/1e50547202f922ebf306315f9e8bff462fafd597/2026/09/09-13-2026.md#L136) și [r/gaming, 18 septembrie 2026](https://github.com/mgerb/top-of-reddit/blob/1e50547202f922ebf306315f9e8bff462fafd597/2026/09/09-18-2026.md#L556) apar o acuzație privind o voce presupus generată de AI și relatarea unei dezmințiri. | Sunt semnale indirecte despre încredere. Arată exact ce cumpără jucătorul, păstrează documentele privind proveniența artei și a sunetului și verifică reacția publicului mobil separat. Titlurile nu confirmă acuzația sau regulile magazinelor. |

**Ce propun autorii jocurilor pentru Reddit.** În 2026, [Sort5](https://github.com/palsure/SORT5-Reddit) descrie o încercare zilnică și clasamente, [SignalShift Daily](https://github.com/hsdhdxhhx/signalshift-daily-reddit) separă proba zilnică de antrenamentul nelimitat, iar [About High Time](https://github.com/leon-sleepinglion/about-high-time) permite reluări și afișează recordul personal pentru aceeași provocare. Acestea sunt descrieri ale autorilor, fără date verificate despre utilizare. Formatul zilnic și scorul de distribuit apar deja în oferte diferite. Originalitatea trebuie căutată în alegerea pe care o face jucătorul la fiecare mutare. Pentru un fondator solo, o provocare comună cu record local evită costul moderării unui clasament public.

**Ce cer comunitățile jocurilor cu sursă deschisă.** Am citit și discuții publice din proiectele de mai jos. Ele oferă exemple concrete de probleme, cu o selecție înclinată spre utilizatori tehnici. Platforma pe care juca autorul nu este întotdeauna precizată.

| Discuție verificată | Decizie de proiectare sugerată |
|---|---|
| [Unciv, 5 noiembrie 2026](https://github.com/yairm210/Unciv/discussions/15951) propune redarea turei adverse pentru a vedea cauza pierderii unei unități. [Pe 17 decembrie](https://github.com/yairm210/Unciv/issues/16265), alt participant descrie un salt prea mare de dificultate. | Arată în ordine evenimentele care au provocat eșecul. Introdu o singură regulă nouă la trecerea între două niveluri și verifică dacă jucătorul poate explica ce s-a schimbat. |
| În [Mindustry, 6–8 decembrie 2026](https://github.com/Anuken/Mindustry/issues/12880), participanții discută dacă apărarea implicită la reîncercare ajută sau împiedică refacerea planului anterior. | Păstrează ultima configurație și permite repornirea de la zero la alegere. Compară câți jucători modifică planul după eșec și câți închid jocul. |
| În [Luanti, 8 decembrie 2026](https://github.com/luanti-org/luanti/issues/17810), un participant cere repoziționarea comenzilor tactile și controlul opacității. În [Shattered Pixel Dungeon, 17 decembrie](https://github.com/00-Evan/shattered-pixel-dungeon/issues/2444), un jucător relatează că teleportarea l-a dus într-o cameră încuiată din care a putut ieși cu încă un obiect. | Verifică pe ecrane mici dacă degetul acoperă rezultatul acțiunii. Pentru niveluri generate, testează și stările intermediare. Când un blocaj este permis de reguli, oferă reluare gratuită imediată. |

## 4. Ce reclamă jucătorii în recenzii

**Concluzia pentru design.** O reluare gratuită și imediată protejează exact momentul în care jucătorul vrea să mai încerce. Dacă refuză o reclamă, trebuie să poată continua fără ea. Dacă alege un bonus, riscul tehnic al furnizorului de publicitate nu ar trebui să îl coste partida.

### Google Play · analiză proprie pe două arhive de recenzii

Am numărat, în textul jucătorului, câte recenzii includ cel puțin unul dintre cuvintele întregi `ad`, `ads`, `advert`, `adverts`, `advertisement`, `advertisements`, indiferent de majuscule. Fiecare text contează o singură dată în grupul său, fără răspunsul studioului. Am comparat extremele scalei. Am citit exemple din ambele grupuri și am selectat intenționat cazuri cu implicații diferite pentru produs.

| Arhivă Google Play, setări SUA și engleză, cele mai recente la colectare | Recenzii analizate | Mențiuni în grupul de 1–2 stele | Mențiuni în grupul de 4–5 stele |
|---|---:|---:|---:|
| [Block Blast! · CSV](https://github.com/zahraafandii/TM-BlockBlastReviewScraping/blob/f2e2ad444685392a5ad44cb3cf84b88a5a7c4949/dataBlockBlast.csv) · [metodă](https://github.com/zahraafandii/TM-BlockBlastReviewScraping/blob/f2e2ad444685392a5ad44cb3cf84b88a5a7c4949/BlockBlast_Review.ipynb) | 2.000 | 94 / 251 (37,5%) | 58 / 1.682 (3,4%) |
| [Subway Surfers · CSV](https://github.com/asyifaizza/text-mining-subway-surfers-reviews/blob/383914b31cc788a0e841eb135df5a2cdb80b6a67/subway_surfers_reviews.csv) · [metodă](https://github.com/asyifaizza/text-mining-subway-surfers-reviews/tree/383914b31cc788a0e841eb135df5a2cdb80b6a67) | 2.185 | 40 / 202 (19,8%) | 56 / 1.897 (3,0%) |

La Block Blast! am păstrat doar rândurile cu identificator și notă validă, obținând 2.000 de ID-uri distincte din 12–20 aprilie 2026. Unele texte sunt în alte limbi. La Subway Surfers arhiva din septembrie 2026 păstrează doar textul și nota după filtrarea lingvistică. Data individuală și unicitatea autorului nu se pot verifica. Cele 67, respectiv 86 de note de trei stele nu intră în comparație. Eliminarea perechilor identice text–notă păstrează diferența în ambele jocuri.

**Ce măsoară comparația.** Reclamele apar mai des ca subiect în notele mici. O mențiune poate viza reclama de achiziție, o întrerupere în joc sau chiar imposibilitatea de a vedea un clip dorit. Filtrul ratează sinonime și greșeli de scriere. Durata recenziei poate influența șansa unei mențiuni. Aceste proporții descriu textele autorilor care au ales să scrie. Din ele nu putem calcula abandonul, cauzalitatea sau prevalența nemulțumirii în întreaga bază de jucători.

| Exemple verificabile în CSV, cu numărul liniei din fișier | Ce putem testa |
|---|---|
| **Pierderea controlului.** Block Blast!, 20 aprilie, 1★, L125, „It doesn't matter what you choose.” Subway Surfers, 1★, L1377, descrie o reclamă care rulează indiferent de alegere. | Refuzul duce direct la joc. Verificăm dacă jucătorul poate începe o nouă încercare inclusiv fără rețea. |
| **Un eșec care pare aranjat.** Block Blast!, 20 aprilie, 1★, L26, pune selecția pieselor la îndoială. L2009, 12 aprilie, 1★, leagă impresia de imposibilitate de reclama pentru continuare. Acestea sunt percepții, fără dovadă privind algoritmul. | Aceeași configurație la reluare, previzualizarea efectului mutării și o explicație vizuală a erorii. Urmărim dacă jucătorul poate spune singur ce ar schimba. |
| **O recompensă pierdută.** Subway Surfers, 1★, L174, reclamă blocată și recompensă pierdută. L20 descrie pierderea progresului după reinstalare. | Salvare înaintea oricărei întreruperi. Teste separate pentru închiderea forțată, revenirea din fundal și restaurarea progresului între dispozitive. |
| **Interes comercial contradictoriu.** Block Blast!, 13 aprilie, 1★, L1821, cere „option to buy the ad free version”. L387, 19 aprilie, 5★, laudă jocul în ciuda reclamelor. La Subway Surfers, două recenzii de 1★ arată deschidere față de publicitate. Autorul de la L1113 acceptă clipurile opționale, iar cel de la L1946 chiar cere acces la ele. | Comparăm o deblocare unică a conținutului cu un bonus vizual voluntar. Intenția exprimată nu dovedește o achiziție. |
| **Promisiunea din clip.** Block Blast!, 19 aprilie, 1★, L432, se aștepta la doi jucători. L369, aceeași zi, caută personalizarea văzută la un creator YouTube. L1941, 13 aprilie, 2★, caută pe TikTok instrucțiuni pentru funcția promisă într-o reclamă. | Clipurile să arate o acțiune reproductibilă în versiunea disponibilă în țara respectivă. Ultimele două relatări ilustrează cum caută unii jucători explicații pe rețele sociale, fără a măsura popularitatea pe platforme. |
| **Preferințe ignorate.** Block Blast!, 19 aprilie, 2★, L173, cere să poată păstra același aspect al pieselor după golirea tablei. | Jucătorul poate testa, fixa și restabili gratuit tema implicită. O temă cumpărată trebuie să rămână selectată. |

### App Store · verificare printr-un studiu independent

[Puzzle Game Data Study](https://github.com/durunalan/puzzle-game-analytics/tree/5e35ae47f3b7d296b3a223b66d13a25ea51629ab) a grupat tematic [9.835 de recenzii în engleză](https://github.com/durunalan/puzzle-game-analytics/blob/5e35ae47f3b7d296b3a223b66d13a25ea51629ab/results/topics.json) din 3 decembrie 2025 până la colectarea din 3 decembrie 2026, pentru opt jocuri puzzle, în SUA, Regatul Unit, Canada și Australia. Limita fluxului Apple a fost de cel mult 500 de recenzii recente pentru fiecare pereche joc–țară. Acoperirea celor 12 luni poate fi inegală.

Cele opt jocuri sunt Royal Match, Royal Kingdom, Candy Crush Saga, Candy Crush Soda Saga, Toon Blast, Match Factory!, Gardenscapes și Homescapes.

În [rezultatele publicate](https://github.com/durunalan/puzzle-game-analytics/blob/5e35ae47f3b7d296b3a223b66d13a25ea51629ab/results/30_words.log), termenii distinctivi ai recenziilor de 1–2 stele includ „misleading” la Royal Match și Royal Kingdom, „impossible” la Match Factory! și „crash” la Candy Crush Saga. În întregul eșantion, „challenging” apare asociat mai degrabă notelor de 4–5 stele. [Modelul statistic](https://github.com/durunalan/puzzle-game-analytics/blob/5e35ae47f3b7d296b3a223b66d13a25ea51629ab/R/30_reviews_words.R) estimează pentru o recenzie dedicată unei singure teme aproximativ **1,6★** pentru nepotrivirea dintre reclamă și joc, **1,8★** pentru presiunea de a plăti ca să avansezi și **2,6★** pentru nivelurile grele, ajustând pentru joc și piață. Acestea sunt estimări ale autorului pentru texte ipotetice. Arhiva publică permite verificarea metodei și a rezultatelor agregate, dar nu include textele originale Apple.

**Ipoteza de produs.** Păstrăm provocarea și separăm dificultatea de tranzacție. Un jucător poate accepta un nivel greu dacă vede o strategie mai bună, îl poate relua imediat și primește în joc experiența pe care a văzut-o în clip. Merită testat dacă această combinație susține revenirea și cumpărarea de conținut suplimentar.

## 5. Ce poate susține un fondator asistat de AI

Presupun un fondator care poate integra și verifica un joc 2D, fără echipă permanentă de artă, administrare de servere ori achiziție de utilizatori. Scopul este o experiență bună pe telefon, inclusiv pe Android cu resurse limitate. Evaluarea se schimbă dacă fondatorul este deja expert în muzică, artă sau infrastructură.

| Gen | Fezabilitate solo | Ce produce varietate | Principalul cost ascuns și limita propusă |
|---|---|---|---|
| Puzzle logic, cu trasee sau transformări pe grilă | Ridicată | Reguli care se combină, obiective secundare, aceeași tablă pentru prieteni | Verificarea rezolvabilității și dificultății. Începem cu exemple desenate manual, cu soluții cunoscute. |
| Joc de îndemânare cu un gest | Ridicată pentru mecanică, medie pentru produs | Recorduri, reluări scurte, provocări fixe | Latența și varietatea după prima oră. Evităm fizica imprecisă și muzica ce necesită licențe scumpe. |
| Microstrategie pe ture, cu hărți mici | Medie spre ridicată | Schimbări de configurație și alegeri incompatibile | Interfața devine aglomerată. Fără adversar online sau economie persistentă. |
| Joc de cărți pentru un singur jucător | Medie | Interacțiuni între efecte și strategii diferite la reluare | Echilibrarea combinațiilor și traducerea textului. Limităm familiile de efecte. |
| Organizare relaxantă și decor | Medie | Colecții și transformări vizuale | Ilustrațiile și animațiile unice consumă timp. Preferăm obiecte modulare refolosibile. |
| Puzzle de cuvinte sau mister narativ | Medie într-o limbă, scăzută la lansare globală | Ritual zilnic și scenarii | Jocurile de cuvinte și indiciile au nevoie de rescriere și testare locală. |
| Match-3 sau merge cu poveste continuă | Scăzută la scara liderilor | Niveluri, episoade, evenimente, economie | E simplu să demonstrezi combinarea pieselor. E greu să susții producția și echilibrarea săptămânală. |
| Strategie cu alianțe, acțiune online, platforme de creație | Foarte scăzută | Oameni reali, clasamente, lumi persistente | Securitate, sincronizare, moderare, asistență și operațiuni permanente. Le excludem din prima investiție. |

**Cum folosim AI după aprobare.** Are sens pentru variante de nivel, cazuri-limită, schițe de interfață, alternative de localizare și gruparea feedbackului anonimizat. Fondatorul validează manual claritatea, dificultatea, drepturile pentru materiale, diacriticele, achizițiile restaurabile și comportamentul pe dispozitive reale. Evităm dependența de un model plătit la fiecare mutare. Costul marginal și indisponibilitatea rețelei ar compromite jocul offline.

## 6. Cum deosebim interesul inițial de retenție și profit

### Dificultate și revenire

Un avertisment metodologic vine din [reanaliza experimentului istoric Cookie Cats](https://github.com/durunalan/puzzle-game-analytics/blob/5e35ae47f3b7d296b3a223b66d13a25ea51629ab/results/gate.json). Cele două grupuri, de 44.700 și 45.489 de jucători, primesc prima barieră la nivelul 30 sau 40. Autorul identifică un dezechilibru între grupuri și estimează după ajustare un avantaj la D7 de aproximativ 0,36 puncte procentuale pentru prima variantă, cu interval de încredere de 95% de la −0,05 la +0,76 puncte. Intervalul include zero. [Date și metodă](https://github.com/durunalan/puzzle-game-analytics/blob/5e35ae47f3b7d296b3a223b66d13a25ea51629ab/python/20_gate_experiment.py). Exemplul ilustrează incertitudinea unei comparații. Nu oferă o țintă actuală de retenție.

În proiectul nostru, o persoană care revine mâine pentru o provocare nouă, una care se întoarce să îmbunătățească o soluție și una care a rămas blocată au motive diferite. Vom analiza revenirea împreună cu activitatea din sesiune. Evităm pierderea artificială a progresului dacă cineva sare o zi.

| Etapă de evaluat după aprobare | Indicator și numitor | Întrebarea care schimbă decizia |
|---|---|---|
| Descoperire | Distribuiri per vizualizare, apoi vizite pe pagina jocului per afișare atribuibilă, separat după material și platformă | Atrage regula sau doar finalul spectaculos? Comparăm aceeași problemă cu și fără pauză de anticipare. |
| Promisiune | Persoane care ajung la acțiunea din clip / persoane care încep prima partidă din sursa cunoscută | Găsesc imediat ce li s-a promis? Eliminăm pașii care ascund mecanica. |
| Învățare | Persoane care rezolvă prima tablă nouă fără ajutor / persoane care încep tutorialul | Au înțeles regula sau au memorat o secvență? Întrebăm înaintea următoarei mutări. |
| Eșec | Jucători care schimbă planul și reîncearcă în aceeași sesiune / jucători care eșuează prima dată | Efectul alegerii e suficient de clar încât să invite la revanșă? |
| Retenție | D1, D7 și D30 exacte, jucători activi în ziua calendaristică locală respectivă / întreaga cohortă de la prima deschidere, cu fereastră completă | Separăm antrenament, provocare și campanie. Comparăm platforme, piețe și surse de trafic numai cu cohorte suficient de mari. |
| Recomandare | Destinatari unici care încep provocarea / coduri distribuite observabile, cu limitele atribuirii declarate | Ajunge provocarea la un alt jucător? O deschidere a meniului de distribuire nu dovedește trimiterea. |
| Plată | Cumpărători unici / instalări din cohortă și separat / utilizatori care au văzut oferta | Lipsesc interesul pentru pachet, expunerea la ofertă sau încrederea în achiziție? |

Într-un test comparativ stabilim dinainte rezultatul principal, diferența minimă utilă și mărimea eșantionului în funcție de rata observată în pilot. Verificăm repartizarea, includem abandonurile și raportăm incertitudinea. O cohortă mică oferă indicii calitative. Nu alegem un câștigător pe baza unei variații zilnice.

### Alegerea modelului comercial

- **Prima opțiune** este un capitol gratuit complet, cu preț local afișat transparent pentru o singură extindere permanentă. Provocarea comună de bază rămâne gratuită. Fără vieți cumpărate, abonamente sau vânzarea soluției după un eșec.
- **Alternativa de verificat** este jocul integral cu plată dacă testele arată public de nișă dispus să plătească și cost mare de susținere a unei versiuni gratuite. Datele despre jocurile cu plată arată cât de diferită este concurența. Gratuitatea nu garantează distribuție.
- **Publicitatea opțională** merită testată separat doar dacă jucătorii cer o cale fără plată și există un beneficiu cosmetic clar. Refuzul trebuie respectat, iar jocul salvat înaintea întreruperii. Nu includem venit publicitar în scenariul de bază.
- **Achiziție de utilizatori.** Pentru o singură deblocare, contribuția estimată per instalare este proporția cumpărătorilor înmulțită cu încasarea netă medie per cumpărător, minus costul variabil per instalare. Folosim sumele efectiv decontate după comisioane, fiscalitate aplicabilă și rambursări, fără dublă scădere. La trafic plătit scădem suplimentar costul per instalare. Dacă rezultatul este pozitiv, costurile fixe, inclusiv timpul fondatorului, împărțite la această contribuție dau pragul orientativ de instalări pentru recuperarea investiției, la același mix de trafic. Dacă rezultatul e nul sau negativ, volumul suplimentar nu rezolvă problema.
- **Decizie.** Nu extindem promovarea plătită până când o estimare prudentă a contribuției acoperă costul de promovare și lasă marjă pentru costurile fixe. Urmărim separat rambursările, revenirea în joc după ofertă și sesizările de neîncredere. Fără tranzacții și costuri observate nu putem afirma profitabilitatea.

## 7. Oportunități rămase de verificat

| Semnal combinat | Propunere | Ce ar infirma oportunitatea |
|---|---|---|
| Puzzle-uri vizibile, dar multe produse de sortare apropiate | O acțiune care schimbă drumul de întoarcere și lasă o urmă ușor de urmărit | Spectatorii înțeleg doar finalul, iar jucătorii încearcă la întâmplare. |
| Recenzii despre piese imposibile și discuții despre cauzele eșecului | Aceeași tablă la reluare, ultimul plan păstrat, explicație vizuală | Reluarea încetinită ajută doar la copiere și nu îmbunătățește predicția pe o tablă nouă. |
| Ritualuri comune, coduri de joc și materiale video cu o regulă specială | Rezultat fără soluție, cod scurt al probei și demonstrație separată | Oamenii distribuie o imagine, dar destinatarii nu încearcă proba. |
| Interes declarat pentru evitarea reclamelor și topuri comerciale stabile | Vânzarea unei familii noi de probleme după o mostră completă | Jucătorii apreciază gratuitatea, dar nu cumpără într-un test comercial real. |

Acestea sunt ipoteze adresabile cu resurse mici. Sursele nu demonstrează o nișă complet liberă. [Cele 16 concepte, punctajele și alegerea finală](GAME_CONCEPTS.md) transformă observațiile într-o decizie pe care fondatorul o poate aproba sau respinge.
