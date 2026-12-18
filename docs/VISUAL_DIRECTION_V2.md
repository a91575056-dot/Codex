# Brutăria V2 · Decizie vizuală și tehnică

**Alegere recomandată pentru Safari pe iPhone și iPad — PixiJS 8 și o scenă 2,5D cu perspectivă fixă.** Jucătorul urmărește traseul dintre trei posturi într-o singură încăpere. Putem reda dinainte lumina pe mobilier și pozițiile personajelor, apoi anima separat mersul, gesturile și efectele. Compromisul este o cameră fixă. Un alt unghi ar necesita noi ilustrații și cadre.

| Soluție | Punct forte | Implicație pentru brutărie |
|---|---|---|
| [Three.js](https://github.com/mrdoob/three.js/blob/76a4374c9fdc9a1a82572143797c4807e015a335/src/renderers/WebGLRenderer.js) | Modele 3D și control direct al camerei și materialelor. Modulul WebGLRenderer necesită WebGL 2. | Potrivit dacă jucătorul poate roti camera. Rotația ar cere modelarea suprafețelor ascunse și ar adăuga costul recalculării umbrelor în scene dinamice. |
| [Babylon.js](https://github.com/BabylonJS/Babylon.js/blob/49fb1b613476fcee34ac3922950354f5720c5645/packages/dev/core/src/Misc/sceneOptimizer.ts) | Motor 3D cu optimizări pentru texturi, umbre, particule și rezoluție. | Util pentru întregul cartier explorabil. În această cameră, prioritatea o au lizibilitatea gesturilor și precizia atingerii. |
| [PixiJS](https://github.com/pixijs/pixijs/blob/v8.24.0/src/scene/sprite-animated/AnimatedSprite.ts) | Poate anima secvențe de texturi cu durate diferite. Permite [alegerea metodei de redare](https://github.com/pixijs/pixijs/blob/v8.24.0/src/rendering/renderers/autoDetectRenderer.ts). | Putem folosi WebGL fără a condiționa jocul de WebGPU. Ordinea de desenare, zonele tactile și suprapunerile trebuie potrivite manual cu perspectiva camerei. |

## Repere și decizii originale

Decorul combină lemnul luminat dinspre fereastră cu dulapuri verde-mentă, alamă și cărămidă arsă. Centrul liber lasă loc pentru traseele celor doi brutari. Păstrăm cea mai clară schimbare de lumină și mișcare pentru postul activ.

| Reper | Ce descrie editorul | Ce testăm în brutărie |
|---|---|---|
| [Hay Day](https://play.google.com/store/apps/details?id=com.supercell.hayday) | Producție, prelucrare și livrare | Se poate urmări o singură pâine de la aluat la vânzare prin schimbarea stocurilor și gesturilor? |
| [Township](https://play.google.com/store/apps/details?id=com.playrix.township) | Un loc personalizabil, animat de personaje | Sunt recognoscibile masa, cuptorul și tejgheaua chiar când ascundem indicațiile? |
| [Cooking Fever](https://apps.apple.com/us/app/cooking-fever-restaurant-game/id714796093) | Tehnici de preparare legate de aparate distincte | Poate jucătorul atinge echipamentul potrivit și recunoaște operația cu sunetul oprit? |
| [Idle Supermarket Tycoon](https://apps.apple.com/us/app/idle-supermarket-tycoon-shop/id1442064951) | Clienți, personal și profit | Se vede când lucrează Mira și când așteaptă eliberarea unui post? |

Am consultat descrierile editorilor din [arhiva Google Play pentru primele două jocuri](https://raw.githubusercontent.com/ivershuo/apporbit/fda657d8dcc96492dd6b29845c6d5b0a30c03410/v1/metadata/events/2026/12/12/20261212T023029412Z.ndjson) și din [arhiva App Store pentru ultimele două](https://github.com/christopherkevin11/app-store-mobile-games-rating-prediction/blob/6b257f6e90b09fc4a851ffba86f9254d9c53ee91/appstore_games.csv), după identificatorii din linkuri. Accesul direct la magazine a fost restricționat. Aceste descrieri istorice susțin comparația mecanicilor. Criteriile vizuale sunt propuneri proprii. Nu am preluat grafică din jocurile de referință.

## Protocol de performanță pe dispozitive reale

1. Cronometrează de la navigare cu memoria cache goală până la prima atingere acceptată. Verifică apoi revenirea din fundal și rotirea în timpul mersului.
2. Repetă scenariul de trei comenzi cu Mira. Înregistrează separat intervalele dintre cadre timp de un minut pe telefon și tabletă, în ambele orientări. Notează modelul, versiunea Safari, mediana și percentila 95. Țintele de 60 și 30 cadre/s lasă aproximativ 16,7 și 33,3 ms pe cadru.
3. Estimează textura RGBA decodată prin lățime × înălțime × 4 octeți, înainte de copii sau niveluri de detaliu. Urmărește acumularea memoriei după zece reluări. Dacă apar sacadări, redu întâi densitatea particulelor și rezoluția efectelor. Păstrează dimensiunea zonelor tactile și regulile turei.

Acestea sunt ținte și probe pentru validare. Rezultatele din Chromium emulat se raportează separat de testele Safari pe dispozitive fizice.
