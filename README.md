# MIEZ · Schimbul de ieri V3

[Joacă în browser](https://miez-studio-v3.vercel.app/) · [Economie și progres](docs/ECONOMY_V3.md) · [Teste și capturi](docs/QA_V3.md) · [Modele și licențe](docs/ASSETS_V3.md) · [Unity pe Windows](unity/README.md)

Condu o brutărie de pe Strada Teilor. Începi cu un client, 120 lei și trei posturi de lucru. Înveți o echipă să reproducă o secvență demonstrată de tine, apoi decizi când poți lăsa vânzările pe seama ei pentru a onora un contract sau a cumpăra spațiul.

![Brutăria Miez în joc](screenshots/v3/brutarie.jpg)

## Prima partidă

1. Deschide [Miez V3](https://miez-studio-v3.vercel.app/) în Safari pe iPhone sau iPad, ori într-un browser modern cu WebGL 2 pe Android sau Windows. Jocul nu cere cont. Începe direct la prima comandă.
2. Apasă **Frământă**. Personajul merge până la masă și consumă două porții de făină. După terminarea operației apasă **Coace**, apoi **Servește**. Soldul ajunge la 129 lei, dacă nu mai faci alte cheltuieli între timp. Atinge imaginea pâinii pentru lista de comenzi.
3. În **Echipă**, angajează o persoană. **Transmite demonstrația** copiază ultimele operații în ordinea în care le-ai încheiat. Prima rutină include servirea, deci se poate opri în lipsa unui client care cere pâine. Pentru a produce continuu, începe o înregistrare nouă și demonstrează doar frământarea și coacerea. Rolurile obișnuite urmăresc cererea pe toate rețetele.
4. În **Depozit** cumperi ingrediente de la trei furnizori. În **Afacere** poți ajusta prețurile și vedea profitul separat de investiții. Un lot acceptat trebuie livrat explicit înainte de termen. Verifică întâi dacă ai destul produs copt după servirea clienților.
5. Angajează cel puțin o persoană și adună 420 lei disponibili pentru a cumpăra spațiul. Chiria dispare. Salariile, utilitățile și costul mărfii rămân.

| Comandă | Efect |
|---|---|
| Atingi podeaua, masa, cuptorul, vitrina sau raftul | Te deplasezi ori deschizi meniul postului. Selectarea unei operații include drumul. |
| Tragi pe scenă, apropii sau depărtezi două degete | Rotești și înclini camera, respectiv modifici zoomul. Pe desktop poți folosi rotița. Pictograma cu colțuri readuce camera în poziția inițială. |
| Silueta din dreapta | Comută între mers și alergare. Drumurile lungi pot declanșa automat alergarea. |
| **Cartier** și **Brutărie** | Ieși la stradă și revii în atelier. Poți explora pe jos și poți primi în continuare comenzi. |
| **1×** și **2×** | Schimbi viteza timpului economic. La 1×, o zi durează trei minute de joc. |
| **Pauză** | Schimbi profilul grafic și sunetul, consulți instrucțiunile sau începi altă partidă după confirmare. Orice meniu oprește simularea cât rămâne deschis. |

Salvarea automată este locală, în browserul și la adresa unde joci. După închiderea paginii sau trecerea în fundal timpul de joc nu mai avansează. Dacă ștergi datele site-ului sau închizi o sesiune privată poți pierde progresul. Dispozitivele nu sincronizează salvările. V3 folosește o origine și chei separate de V1 și V2.

## Rulare pe Windows și în Codex Cloud

Cu [Node.js 24](https://nodejs.org/) și Git instalate, deschide un terminal și rulează

```sh
git clone --branch feat/miez-simulator-v3 --single-branch https://github.com/a91575056-dot/Codex.git miez-v3
cd miez-v3
npm ci
npm run dev
```

Deschide adresa locală afișată de Vite. Pentru reproducerea verificărilor, din aceeași rădăcină rulează

```sh
npm test
npm run build
npm run test:ui
node tests/profile3.mjs
```

Ultimele două comenzi cer Chromium. Folosește executabilul din `CHROMIUM_PATH`, instalarea de sistem din Linux sau `npx playwright install chromium`. Testul interfeței citește `dist/`, iar proba de randare pornește Vite separat. Versiunea publicată conține doar fișierele statice din `dist/`, servite la rădăcina site-ului prin HTTPS. Nu sunt necesare chei API, achiziții, un server pentru simulare sau un abonament pentru a juca.

## Arhitectură și limite

- [Simularea](src/v3/business.ts) deține stocurile, contractele, prețurile, personalul și contabilitatea. [Sesiunea](src/v3/session.ts) rezolvă deplasările, ocuparea posturilor și salvările. [Navigația](src/v3/nav.ts) folosește o grilă cu obstacole, căutare A* și cost suplimentar în apropierea altor persoane.
- [Interfața](src/v3/main.ts) și [meniurile](src/v3/menu.ts) transmit comenzi. Camera, animațiile, sunetul și viteza de randare nu validează operații economice. [Scena](src/v3/world.ts), [clădirile](src/v3/district.ts), [materialele](src/v3/materials.ts) și [personajele](src/v3/actors.ts) citesc rezultatul simulării.
- [Fluxul Blender](docs/ASSETS_V3.md) produce două modele editabile și exporturile GLB. [Studiul instrumentelor](docs/TOOLS_V3.md) documentează ce s-a putut verifica în Cloud. [Proiectul Unity URP](unity/README.md) pregătește verificarea importului, materialelor, camerei și animațiilor în Windows. Economia rulează în versiunea web.
- Această secțiune jucabilă are o singură unitate comercială operabilă. Celelalte magazine contribuie la peisajul cartierului. Vitrina prezintă mostre, iar stocul efectiv apare în meniu. Animațiile folosesc un schelet comun, cu variații de înfățișare și recuzită. Evitarea celorlalte persoane este aproximativă la trecerile înguste.
- [Planul economic](docs/ECONOMY_V3.md) separă ce se poate juca acum de ipotezele pentru 7 și 30 de zile, extinderea la alte industrii și francizare. Aceste ipoteze necesită teste cu jucători. Aplicațiile native și conținutul pentru mai multe filiale rămân de dezvoltat.

## Versiuni independente

| Versiune | Ramură | Preview |
|---|---|---|
| V1 | [feat/franciza-web](https://github.com/a91575056-dot/Codex/tree/feat/franciza-web) | [Franciza](https://schimbul-de-ieri-demo.vercel.app/) |
| V2 | [feat/franciza-premium-v2](https://github.com/a91575056-dot/Codex/tree/feat/franciza-premium-v2) | [Brutăria Soarelui](https://brutaria-soarelui-v2.vercel.app/) |
| V3 | [feat/miez-simulator-v3](https://github.com/a91575056-dot/Codex/tree/feat/miez-simulator-v3) | [MIEZ](https://miez-studio-v3.vercel.app/) |

Regulile pe ture din documentele anterioare descriu prototipurile existente. Pentru V3, începe cu acest ghid și cu rapoartele care au sufixul `_V3.md`.
