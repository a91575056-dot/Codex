# MIEZ · Strada Teilor

[**Joacă V4 în browser**](https://miez-tei-v4.vercel.app/) · [Comparație V3/V4 și raport tehnic](docs/QA_V4.md) · [Reguli și economie](docs/ECONOMY_V4.md) · [Modele, surse și licențe](docs/RESEARCH_V4.md) · [Evaluare Unity](docs/UNITY_V4.md)

Începi dimineața cu 120 lei și o pâine de pregătit. Frămânți, coci și servești. După prima vânzare poți să-i arăți Mirei ce ai făcut și să o lași să repete secvența în timp ce tu mergi la cafeneaua de alături. Dacă vin mai mulți clienți decât poate servi echipa, alegi între o tură nouă, un cuptor mai rapid și o masă la care clienții au mai multă răbdare.

![Brutăria și prima comandă](screenshots/v4/brutarie.jpg)

| Zori · cafenea | Forma · mobilier |
|---|---|
| [![Cafeneaua în funcțiune](screenshots/v4/zori.jpg)](screenshots/v4/zori.jpg) | [![Magazinul de mobilă](screenshots/v4/forma.jpg)](screenshots/v4/forma.jpg) |
| Închiriază sau cumpără. Servește personal ori angajează un barista. | Alege un loc, mută mobilierul și schimbă finisajele brutăriei. |

## Prima tură

1. Deschide jocul într-un browser cu WebGL 2. Pe iPhone și iPad folosește Safari. Interfața este în română, fără cont. În **Pauză** poți activa **Contor FPS** sau comuta pe profilul Eco. Valorile de 60 și 30 sunt ținte. Verificările din Cloud au folosit Chromium cu grafică software.
2. Apasă butonul de lângă prima comandă de trei ori, după fiecare etapă terminată. Urmărește cum se schimbă din **Frământă** în **Coace** și apoi în **Servește**. Soldul ajunge la 129 lei dacă nu faci alte cheltuieli. Apasă imaginea produsului pentru coadă și contract.
3. Deschide **Echipă** pentru angajare, program, salariu și transmiterea demonstrației. În **Depozit** alegi furnizorul și poți activa reaprovizionarea automată.
4. În **Cartier**, atinge o clădire pe hartă. Personajul merge până acolo. Atinge podeaua pentru mers liber, trage pentru rotire și înclinare, folosește două degete sau rotița pentru zoom. Butonul de centrare readuce perspectiva inițială. La trecere, așteaptă semnalul verde.
5. Alege **Afacere → Parteneri** pentru un obiectiv de șapte zile. În **Prețuri** verifică oferta concurenței. Citește [experimentul de preț la Zori](docs/ECONOMY_V4.md#un-experiment-reproductibil) înainte să cheltuiești ultimii bani pe promovare.

Meniurile opresc ceasul. Salvarea rămâne în browser pe același dispozitiv și domeniu. Versiunea web nu folosește cont, reclame, cumpărături reale, server de joc sau sincronizare între dispozitive. Datele din fila privată pot dispărea la închidere. O partidă nouă șterge progresul local V4 după confirmare.

## Dezvoltare locală

Ai nevoie de Node.js 24 și npm. Rulează din rădăcina proiectului, pe ramura `feat/miez-next-v4`.

```sh
npm ci
npm run dev
```

Pentru verificare, într-un alt terminal, rulează comenzile de mai jos. Testele de browser folosesc Playwright cu Chromium. Dacă nu există o instalare locală, folosește `npx playwright install chromium`. Poți indica un executabil prin `CHROMIUM_PATH`.

```sh
npm test
npm run test:compat
npm run build
npm run test:ui
npm run test:visual
npm run profile
```

Versiunea publicabilă se află în `dist/`. Vite copiază numai `public/v4/` din resursele statice. Testele scriu capturi în `test-results/next/` și `test-results/visual4/`. [Raportul](docs/QA_V4.md) explică limitele fiecărei probe.

## Fișiere de lucru

- [Simularea și formatul salvării](src/v4/business.ts), [sesiunea](src/v4/session.ts) și [navigația](src/v4/nav.ts) sunt separate de randare. [Interfața](src/v4/main.ts) transformă comenzile tactile în acțiuni logice.
- [Scena](src/v4/world.ts), [orașul](src/v4/district.ts), [cele două magazine](src/v4/shops.ts), [personajele](src/v4/actors.ts) și [iluminarea](src/v4/living.ts) folosesc Three.js.
- Sursele Blender includ [brutăria](art/bakery4.blend) și [personajul](art/human4.blend). Vezi [instrucțiunile de regenerare](docs/RESEARCH_V4.md#regenerare-și-controlul-exportului) și [licențele distribuite](public/v4/NOTICES.txt).
- [Versiunea V3 publicată](https://miez-studio-v3.vercel.app/) și [ramura V3](https://github.com/a91575056-dot/Codex/tree/feat/miez-simulator-v3) rămân separate. V4 folosește o cheie proprie. O salvare V3 existentă pe aceeași origine poate fi citită o dată, fără rescrierea originalului. Cele două domenii publice au stocare separată.

![Seara pe Strada Teilor](screenshots/v4/promenada.jpg)
