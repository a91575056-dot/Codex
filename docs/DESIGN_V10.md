# Casa Miez · experiența mobilă

[Joacă](https://miez-premium-v10.vercel.app/) · [Economie și QA](QA_V10.md)

## Ce am preluat ca principiu

Baza analizei este [cercetarea anterioară](MARKET_RESEARCH_V2.md), completată de analiza mecanicilor cunoscute și de comparația cu prototipurile MIEZ. Adresele de mai jos sunt repere pentru reverificare. Proxy-ul a refuzat accesul HTTPS cu 403 în această rundă. Nu am rulat versiunile curente ale jocurilor și nu atribui acestor decizii rezultate de retenție.

| Referință | Decizia jucătorului și semnalul vizual | Aplicare și risc de verificat |
|---|---|---|
| [Hay Day](https://supercell.com/en/games/hayday/) | Camera oblică permite recunoașterea utilajelor. Produsele aflate în lucru și comenzile concurente explică de ce contează ordinea fabricației. | Se văd pâinile și cutiile, aburul apare în timpul coacerii. Cantitățile exacte rămân în banda de stoc deoarece modelele afișate sunt eșantioane. Verificăm dacă utilizatorul poate identifica un depozit plin. |
| [Township](https://playrix.com/games/township) | Transportul transformă resursele în obiective de dezvoltare. Un punct de acces comun evită căutarea fiecărei destinații. | Harta deschide locația selectată. Zori consumă cutii la micul dejun, Flora grupează produse pentru evenimente. Jucătorul decide dacă păstrează stoc pentru o comandă. |
| [Eatventure](https://play.google.com/store/apps/details?id=com.hwqgrhhjfd.idlefastfood) | Stațiile noi schimbă fluxul, personalul preia lucrul, clienții vizibili explică unde se pierde timp. | Prima comandă ghidează către masă. Apoi se activează acțiunea locală. Loturile reduc repetarea, iar angajarea cere o demonstrație. Măsurăm dacă jucătorul înțelege diferența între lot și capacitate. |
| [Idle Miner Tycoon](https://www.idleminertycoon.com/) | Debitul depinde de legătura cea mai lentă. Managerii mută atenția de la execuție la alocare. | Stocurile intermediare sunt limitate. Modul rapid costă, managerul prioritizează, contractul VIP schimbă rețeta. Verificăm dacă o investiție la postul greșit este ușor de diagnosticat. |
| [Clash of Clans](https://supercell.com/en/games/clashofclans/) | Resursele sunt vizibile la periferie, selecția unei clădiri expune contextul, iar transformarea clădirii confirmă investiția. | Monedele, nivelul și jurnalul ocupă marginea superioară. Echipamentele se construiesc vizibil. Fără cozi plătite, pierderea seriei sau notificări de presiune. |
| [Game Dev Tycoon](https://store.steampowered.com/app/239820/) | Rezultatul unui proiect finanțează o direcție tehnologică. | Trei ramuri modifică producția, marja sau expedierea. Merită urmărit avantajul Artizan pe termen lung. |

## Selecția pe telefon

| A · vedere ridicată | B · atelier frontal oblic | C · cadru apropiat |
|---|---|---|
| ![A](../screenshots/v10/designA.jpg) | ![B](../screenshots/v10/designB.jpg) | ![C](../screenshots/v10/designC.jpg) |

Comparație la 390 × 844, aceeași stare de start. A explică bine planul, dar aglomerează bazele comenzilor lângă coadă. C apropie personajul și ascunde o parte din masa de lucru. Am ales **B** pentru separarea cuptorului de masă și accesul la hartă cu degetul stâng. Variantele se pot reproduce cu parametrul ?design=A, B sau C. Capturile de selecție preced înlocuirea balansului indicatorului printr-un halou stabil.

Începe la spic, treci la flacără, cutie și coș. Atinge obiectul sau simbolul, așteaptă sosirea și apasă comanda verde. Trage cu un deget pentru orbită, cu două pentru panoramare și apropie sau depărtează degetele pentru zoom. Alegerea unui post recentrează camera. Setările includ limba, sunetul și modul film. O atingere încheie filmarea fără HUD. Modul nu înregistrează video.

## Artă și reutilizare

Am creat în Blender 4.3.2 cuptorul cu boltă de teracotă, cărămizi radiale și jar. Kitul de mobilier, logica economică și interacțiunile pornesc din lucrările interne V9, aduse în directorul V10 pe baza V8. Personajele și spațiile auxiliare reutilizează resursele interne. Pictogramele colorate sunt desenate în SVG. Nu am importat personaje sau grafică din referințe. [Sursa Blender](../art/atelier10.blend) · [generare](../tools/atelier10.py) · [notificări de licență](../public/v6/NOTICES.txt).

Regenerare din rădăcină cu `blender -b -t 2 --factory-startup --python-exit-code 1 -P tools/atelier10.py`. Comanda rescrie kitul V10.
