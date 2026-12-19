# MIEZ V4 · Cartierul, munca și materialele

**Decizia de design** este să poți urmări consecința unei investiții pe aceeași stradă. Un angajat care preia o rutină îți eliberează timpul necesar ca să mergi la cafenea. Dacă investești întâi în reclamă, comenzile pot depăși capacitatea echipei. Dacă iei un al doilea spațiu, încasările și obligațiile lui se adaugă celor din brutărie. Retenția și disponibilitatea de plată rămân ipoteze.

[Modele și drepturi](#modele-și-drepturi) · [Surse editabile](#regenerare-și-controlul-exportului) · [Transferul în Unity](UNITY_V4.md) · [Notificări distribuite](../public/v4/NOTICES.txt)

## Ce am studiat

Am comparat acțiunile descrise public, ritmul deciziilor și feedbackul oferit jucătorului. Accesul direct la magazine și la unele pagini ale furnizorilor a fost blocat în acest mediu. Am citit descrierile arhivate și documentația din depozite publice. Nu am rulat jocurile de referință și nu am importat modelele, interfețele, personajele sau animațiile lor.

| Referință | Ce rezultă din descriere | Consecință pentru MIEZ | Ce trebuie urmărit la test |
|---|---|---|---|
| [inZOI](https://store.steampowered.com/app/2456740/) | Personajele autonome și locurile personalizabile pot produce povești pe care jucătorul le observă. | Schimbările de lumină, pietonii care așteaptă traversarea și gesturile dintre trecători dau repere de timp. Autonomia rămâne locală, fără o rețea de relații persistente. | Privind numai strada, se înțelege de ce s-a oprit fiecare participant la trafic? |
| [The Sims 4](https://store.steampowered.com/app/1222670/) | Aspectul, activitățile zilnice și mobilierul leagă identitatea oamenilor de spațiul în care trăiesc. | Siluetele și accesoriile identifică oamenii. În brutărie, masa prelungește răbdarea clientului, iar raftul schimbă cantitatea de făină livrată de moară. Trei poziții dedicate limitează blocarea culoarelor. | Poate fi recunoscută aceeași persoană la schimbarea luminii? Se poate muta o piesă deja cumpărată fără altă plată? |
| [Big Ambitions](https://store.steampowered.com/app/1331550/) | Chiria, stocurile, angajările și logistica mută decizia de la un singur magazin la un portofoliu. | Zori are chirie sau achiziție, materie primă, coadă, preț, personal și costuri. Forma este un showroom accesibil, cu investiții în brutărie. | După o zi slabă, poate jucătorul explica diferența dintre încasări și numerar? Are motive să amâne un contract? |
| [Mini Metro](https://play.google.com/store/apps/details?id=nz.co.codepoint.minimetro) | O coadă locală arată presiunea asupra rețelei. Capacitatea limitată obligă la reorganizare. | Capacitatea de servire, răbdarea, stocul și timpul contractului sunt mai utile decât un singur indicator de succes. | Dacă mărești cererea fără personal, poți găsi cauza comenzilor pierdute? |
| [RollerCoaster Tycoon Classic](https://play.google.com/store/apps/details?id=com.atari.mobile.rctclassic) | Amenajarea spațiului concurează pentru bani cu personalul și serviciile pentru vizitatori. | Renovarea consumă din aceeași casă ca salariile, materiile prime și deschiderea cafenelei. | Se înțelege ce efect economic are o schimbare de decor, separat de alegerea culorii? |
| [Game Dev Tycoon](https://play.google.com/store/apps/details?id=com.greenheartgames.gdt) | Echipa dobândește experiență și capătă opțiuni noi pe măsură ce firma crește. | O rutină transmisă ucenicului, competența și alternarea turelor trebuie să facă timpul fondatorului mai valoros. | Se poate lăsa brutăria în grija personalului fără intervenții repetitive? |
| [Grounds Up · Business Tycoon](https://apps.apple.com/gb/app/grounds-up-business-tycoon/id6828960722) | Pe iPhone, o săptămână avansează la cerere, după stabilirea prețurilor și a cheltuielilor. | În MIEZ, timpul curge pe stradă și se oprește în meniurile de administrare. Jucătorul poate compara costurile fără să piardă clienți cât citește. | Cu o ofertă aproape expirată, cronometrul rămâne constant în meniu și reia corect la închidere? |

### Cum se pot verifica sursele

- [Arhiva descrierilor Steam, Sean Snyder](https://github.com/ssnyder7/AiDecisionSupportProject/blob/501a8f7499aff837f6310f9191333733caa3a74a/TitleToAppID.csv) este un registru Excel, în ciuda extensiei CSV. Prima foaie conține identificatorul, numele și descrierea. Am consultat rândurile 54.768 pentru inZOI, 81.772 pentru The Sims 4, 16.306 pentru Big Ambitions, 74.059 pentru Mini Metro, 65.149 pentru RollerCoaster Tycoon Classic și 36.930 pentru Game Dev Tycoon. Descrierile ultimelor trei sunt pentru edițiile de PC. Comparăm mecanicile comune, fără a presupune că interfața sau conținutul suplimentar sunt identice pe telefon.
- [Google Play, jocuri plătite, Marea Britanie, 18 decembrie 2026](https://raw.githubusercontent.com/ivershuo/apporbit/40ff696680961c9229566ba2eae1a6b309af3d26/v1/snapshots/google-play/GB/games/top-paid/2026/12/18/20261218T103123579Z.json) confirmă prezența celor trei ediții Android prin identificatorii din linkurile de mai sus. Un singur clasament regional nu demonstrează profitabilitatea unui joc.
- [Metadatele AppOrbit, aceeași zi](https://raw.githubusercontent.com/ivershuo/apporbit/40ff696680961c9229566ba2eae1a6b309af3d26/v1/metadata/events/2026/12/18/20261218T103121637Z.ndjson) includ descrierea pentru iPhone. Filtrele sunt `store=apple`, `market=GB` și `appId=6828960722`. Am folosit această intrare pentru ritmul simulării, separat de selecția Android cu plată.

## Alegerea resurselor

| Nevoie | Ce am putut evalua | Decizie și limită |
|---|---|---|
| Anatomie și diversitate | [MakeHuman](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.md) și [MPFB 2](https://github.com/makehumancommunity/mpfb2), generator de personaje pentru Blender 4.2 sau ulterior | Pentru versiunea web am folosit direct regiunile de cap și mâini din modelul verificat. Piesele vestimentare, încălțămintea, coafurile și formele feței se pot varia pe același schelet. Un pachet suplimentar MPFB ar necesita verificarea fiecărui accesoriu. |
| Mișcare | [Rigify](https://github.com/blender/blender-addons/blob/v4.1.0/rigify/__init__.py) generează schelete din module. Accesul la Mixamo a fost blocat. | Am animat scheletul în Blender. Recuzita urmărește articulațiile mâinilor, iar ritmul mersului depinde de viteză și lungimea pasului. Nu am importat capturi de mișcare comerciale. Articulațiile individuale ale degetelor și expresiile faciale complexe rămân limite. |
| Recuzită și obiecte 3D | [TripoSR](https://github.com/VAST-AI-Research/TripoSR) reconstruiește geometrie dintr-o singură imagine. [Integrarea Meshy pentru Unity](https://github.com/meshy-dev/meshy-unity-plugin) descrie import de modele și materiale, cu un cont Meshy. | Pentru un obiect manipulat contează și spatele nevăzut, centrul de prindere și scara. Am păstrat modele construite la scară. Nu am folosit servicii cu plată, conturi Meshy sau obiecte generate de aceste instrumente. Licența unui importator nu acordă automat drepturi asupra bunurilor importate. |
| Materiale și iluminare | Am comparat mostre de pavaj, gresie și pardoseli Poly Haven. Fișierele au fost disponibile prin oglinzi GitHub. Site-urile ambientCG, Kenney și Blender Studio au fost inaccesibile. | Pavajul are hărți compatibile de culoare, relief și rugozitate. Imaginile de culoare din brutărie provin din aceleași scanări ca hărțile de suprafață. Panorama HDR oferă reflexii de mediu. |
| Transfer web și nativ | [glTF Blender I/O](https://github.com/KhronosGroup/glTF-Blender-IO), [glTF Validator](https://github.com/KhronosGroup/glTF-Validator), [glTFast 6.14.1](https://github.com/needle-mirror/com.unity.cloud.gltfast/blob/6.14.1/package.json) și [URP pentru Unity 6](https://github.com/Unity-Technologies/Graphics/blob/6000.0/staging/Packages/com.unity.render-pipelines.universal/package.json) | GLB păstrează geometria și scheletul. La o migrare, trebuie refăcute materialele completate în TypeScript, verificată conversia rugozității în netezime și comparate animațiile de servire. Verificarea formatului nu măsoară performanța pe iOS. |

## Modele și drepturi

**Utilizarea comercială și redistribuirea modelelor-sursă contează separat.** Fișierele Blender expun geometria și texturile. Pentru datele 3D externe incluse am verificat explicit [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), inclusiv posibilitatea redistribuirii.

- [Baza anatomică hm08](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/3dobjs/base.obj) indică în antet CC0, septembrie 2020, Data Collection AB, Joel Palmius și Jonas Hauquier. Am verificat SHA-256 local față de valoarea din [human4.py](../tools/human4.py). Codul aplicației MakeHuman, sub AGPL, nu face parte din livrare.
- [Textul licenței Poly Haven](https://github.com/Poly-Haven/polyhaven.com/blob/master/public/locales/en/license.json) permite explicit utilizarea comercială și redistribuirea resurselor, inclusiv în produse vândute. [Granite Tile](https://polyhaven.com/a/granite_tile) de Charlotte Baglioni, [Beige Wall 001](https://polyhaven.com/a/beige_wall_001) de Dimitrios Savva și Rico Cilliers și [European Walnut Veneer 04](https://polyhaven.com/a/european_walnut_veneer_04) de Jenelle van Heerden furnizează texturile de interior. Am verificat cele trei fișiere de culoare prin SHA-256 față de [bakery4.py](../tools/bakery4.py). Cele șase hărți auxiliare și [Venice Sunset](https://polyhaven.com/a/venice_sunset) sunt identice octet cu octet cu [versiunea documentată în V3](ASSETS_V3.md#materiale-externe-și-reproducerea-conversiei).
- [Cobblestone Pavement](https://polyhaven.com/a/cobblestone_pavement) de Charlotte Baglioni este un adaos V4. Am verificat [creditul](https://github.com/zuujis-cc0/polyhaven-textures-stone/blob/23c97006b0473a12d97188c5d9b05d098819091c/README.md) și am comparat SHA-256 pentru fiecare [sursă JPG 1K](https://github.com/zuujis-cc0/polyhaven-textures-stone/tree/23c97006b0473a12d97188c5d9b05d098819091c/cobblestone_pavement/1k) cu [manifestul public](https://github.com/zuujis-cc0/polyhaven-textures-stone/blob/23c97006b0473a12d97188c5d9b05d098819091c/MANIFEST.tsv). Toate trei corespund. Tabelul dă amprenta sursei înainte de conversie.

| Hartă | SHA-256 al sursei JPG | Fișier în [city](../public/v4/city) |
|---|---|---|
| Culoare sRGB | `23836906f541944eac09108d94d232a4f80d0c22f52aa5b2f849c22f1dda3a25` | `diff.webp` · 1024 × 1024 |
| Normale OpenGL | `46695fa2e50044144d866c4305bf9e391dce7ecfa6fb4e24f7770fe849b60276` | `nor_gl.webp` · 512 × 512 |
| Ocluzie, rugozitate și metalicitate | `1b2945aa93cb7dc0186cf529a4086da225090a13b6910c7dcdc630fdd15047ad` | `arm.webp` · 512 × 512 |

În [cartier](../src/v4/district.ts), numai culoarea trece prin decodare sRGB. Pentru pavaj folosim roșul hărții ARM la ocluzie și verdele la rugozitate. [Interiorul](../src/v4/materials.ts) adaugă o hartă statică de ocluzie la nivelul pardoselii, calculată din amprentele mobilierului fix. Această aproximație nu urmărește toate obiectele mobile.

[Notificările incluse](../public/v4/NOTICES.txt) acoperă Three.js și Earcut, Lucide și elementele Feather, Manrope și Fraunces prin Fontsource Variable, precum și DejaVu Serif Bold și Sans Bold folosite la inscripții și etichete. Ilustrația de meniu `patiserie.webp` este aceeași imagine generată pentru proiect cu OpenAI în V3. Drepturile asupra ei se tratează separat de CC0. Licențele enumerate se aplică individual, fără a acorda o licență generală asupra jocului.

## Regenerare și controlul exportului

| Resursă | Fișier editabil | Export GLB | Triunghiuri în fișier | Geometrii / primitive |
|---|---|---|---:|---:|
| Brutărie | [bakery4.blend](../art/bakery4.blend) | [bakery.glb](../public/v4/bakery.glb) | 28.314 | 10 / 48 |
| Personaj | [human4.blend](../art/human4.blend) | [human.glb](../public/v4/human.glb) | 23.874 | 24 / 24 |

Valorile includ toate ținutele din fișier. La rulare, [variantele](../src/v4/pose.ts) aleg piese și proporții, iar [actorii](../src/v4/actors.ts) combină piesele vizibile. Sursele pentru [cartier](../src/v4/district.ts), [vehicule](../src/v4/trafficModels.ts), [circulație](../src/v4/traffic.ts) și [cele două interioare noi](../src/v4/shops.ts) sunt module TypeScript. Fișierele Blender acoperă brutăria și personajul.

Pentru regenerare, din rădăcina proiectului, cu Blender 4.3.2, NumPy și Pillow disponibile în interpretorul Blender, se folosesc comenzile de mai jos. Scripturile rescriu sursele Blender și exporturile V4. Salvează separat schimbările manuale înainte de regenerare. Pe Windows, variabila de mediu `MIEZ_FONTS` trebuie să indice folderul care conține `DejaVuSerif-Bold.ttf` și `DejaVuSans-Bold.ttf`. Prima rulare descarcă sursele de pe GitHub dacă lipsesc din `scratch/people4` și `scratch/surfaces`.

```sh
blender -b -t 2 --factory-startup --python-exit-code 1 --python tools/bakery4.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python tools/human4.py
```

Exportatorul glTF Blender I/O 4.3.47 a produs două fișiere GLB 2.0. Am verificat fișierele exportate și am decodat imaginile din interiorul lor.

- **Brutărie** · Khronos glTF Validator 2.0.0-dev.3.10 a raportat zero erori și zero avertismente. Informările privesc coordonate de textură nefolosite și dimensiuni care nu sunt puteri ale lui doi. Am decodat șase imagini cu variații reale de culoare sau luminanță. Sunt `mosaic` 960 × 768, `stone` 384 × 384, `oak` 512 × 512, `sky` 768 × 384, `labels` 1024 × 512 și `crust` 256 × 256. Scriptul oprește exportul la o imagine de 1 × 1 sau o dimensiune diferită de cea a sursei.
- **Personaj** · Același validator a raportat zero erori și 24 de avertismente `NODE_SKINNED_MESH_NON_ROOT`. La importul într-un alt motor, transformarea unui părinte intermediar poate să nu afecteze geometria deformată de schelet. Verifică în special scara și prinderea tăvii când transformi întregul actor. Scheletul are 18 articulații. Cele zece clipuri sunt `idle`, `walk`, `run`, `turn`, `mix`, `bake`, `serve`, `talk`, `look` și `cheer`. Un fișier valid nu garantează contact perfect între mâini și obiecte sau între picioare și sol.
