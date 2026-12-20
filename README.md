# MIEZ · Strada Teilor

[**Joacă MIEZ V5**](https://miez-tei-v5.vercel.app/) · [Preview separat](https://miez-tei-v5-3lcen22r1-dionisweb.vercel.app/) · [Verificări și comparații](docs/QA_V5.md) · [Economie](docs/ECONOMY_V5.md) · [Modele și licențe](docs/ASSETS_V5.md)

Pleci de la o brutărie cu 120 lei și un client la tejghea. Învață un coleg să preia producția, compară chiria cu rata de expansiune și alege când deschizi cafeneaua Zori și florăria Flora.

| Strada Teilor | Flora |
|---|---|
| ![Stradă și trafic](screenshots/v5/cartier.jpg) | ![Florăria](screenshots/v5/f-flora.jpg) |

## Prima partidă

1. Deschide jocul într-un browser cu WebGL 2. Pe iPhone și iPad folosește Safari. Poți alege româna sau engleza din Pauză. Nu ai nevoie de cont. În **Pauză** poți activa **Contor FPS** sau comuta pe profilul Eco. Valorile de 60 și 30 sunt ținte. Verificările din Cloud au folosit Chromium cu grafică software.
2. Apasă butonul de lângă prima comandă de trei ori, după fiecare etapă terminată. Urmărește cum se schimbă din **Frământă** în **Coace** și apoi în **Servește**. Soldul ajunge la 129 lei dacă nu faci alte cheltuieli. Apasă imaginea produsului pentru coadă și contract.
3. Deschide **Echipă** pentru angajare, program, salariu și transmiterea demonstrației. În **Depozit** alegi furnizorul și poți activa reaprovizionarea automată.
4. În **Cartier**, atinge o clădire pe hartă. Personajul merge până acolo. Atinge podeaua pentru mers liber, trage pentru rotire și înclinare, folosește două degete sau rotița pentru zoom. Butonul de centrare readuce perspectiva inițială. La trecere, așteaptă semnalul verde.
5. Alege **Afacere → Parteneri** pentru un obiectiv de șapte zile. În **Prețuri** verifică oferta concurenței. Citește [experimentul de preț la Zori](docs/ECONOMY_V4.md#un-experiment-reproductibil) înainte să cheltuiești ultimii bani pe promovare.

6. Din **Cartier** mergi la **Flora**. Închiriază cu 75 lei, apoi atinge florile în ordinea afișată și leagă buchetul. Închide meniul pentru a avansa la următoarea comandă.
7. Alege **Dock 9** pe hartă, ridică un colet și folosește **Transportă**. La destinație alege **Marfă → Descarcă**. Banca și etapele de progres se găsesc în **Afacere**.
8. În **Pauză** poți schimba personajul, șorțul și profilul grafic sau activa joystickul. În modul cinematic, joystickul deplasează camera, gesturile controlează rotația și zoomul. Alege 9∶16 și ascunde comenzile cu ◉. Atinge de două ori scena ca să reapară comenzile. Înregistrarea se face din dispozitiv.

Meniurile opresc ceasul. Salvarea rămâne în browser pe același dispozitiv și domeniu. Versiunea web nu folosește cont, reclame, cumpărături reale, server de joc sau sincronizare între dispozitive. Datele din fila privată pot dispărea la închidere. O partidă nouă șterge progresul local V5 după confirmare.

## Dezvoltare locală

Ai nevoie de Node.js 24 și npm. Rulează din rădăcina proiectului, pe ramura `feat/miez-next-v5`.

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
node --import tsx tests/economy5.mjs
```

Versiunea publicabilă se află în `dist/`. Vite copiază numai `public/v5/` din resursele statice. Testele scriu capturi în `test-results/v5/` și `test-results/visual5/`. [Raportul](docs/QA_V5.md) explică limitele fiecărei probe.

## Fișiere de lucru

- [Simularea și formatul salvării](src/v5/business.ts), [sesiunea](src/v5/session.ts) și [navigația](src/v5/nav.ts) sunt separate de randare. [Interfața](src/v5/main.ts) transformă comenzile tactile în acțiuni logice.
- [Scena](src/v5/world.ts), [orașul](src/v5/district.ts), [magazinele](src/v5/shops.ts), [personajele](src/v5/actors.ts) și [iluminarea](src/v5/living.ts) folosesc Three.js.
- Sursele Blender includ [brutăria](art/bakery4.blend) și [personajul](art/human5.blend). Vezi [instrucțiunile de regenerare](docs/ASSETS_V5.md) și [licențele distribuite](public/v5/NOTICES.txt).
- [V4](https://miez-tei-v4.vercel.app/) și [V3](https://miez-studio-v3.vercel.app/) rămân separate. La prima rulare V5 citește o salvare V4 sau V3 disponibilă pe aceeași origine. Salvările anterioare nu sunt rescrise. Domeniile Vercel distincte nu partajează stocarea browserului.

![Seara pe Strada Teilor](screenshots/v5/f-lights.jpg)
