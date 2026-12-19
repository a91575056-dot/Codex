# MIEZ V3 · Modele, materiale și licențe

[Instrumente și acces](TOOLS_V3.md) · [Pregătire pentru Unity](../unity/README.md) · [Notificări incluse în versiunea web](../public/v3/NOTICES.txt)

## Ce se livrează

Datele din tabel provin din fișierele GLB 2.0 exportate de Blender 4.3.2. Triunghiurile sunt suma indicilor împărțită la trei, pentru toate primitivele din fiecare fișier. Aceste valori includ piesele vestimentare opționale. Numărul de apeluri de desenare pe cadru depinde și de obiectele vizibile, instanțe și umbre.

| Model | Sursă editabilă | Export pentru aplicație | Triunghiuri | Geometrii / primitive |
|---|---|---|---:|---:|
| Interior | [bakery.blend](../art/bakery.blend) · 542.566 octeți | [bakery.glb](../public/v3/bakery.glb) · 1.528.100 octeți | 25.018 | 10 / 42 |
| Personaj | [human.blend](../art/human.blend) · 448.003 octeți | [human.glb](../public/v3/human.glb) · 562.356 octeți | 15.247 | 15 / 15 |

- [Brutăria](../tools/bakery.py) modelează tâmplăria arcuită, corpurile de iluminat, mobilierul, cuptorul, depozitul, vitrina curbată și produsele. Scriptul verifică geometria cu `Mesh.validate`, grupează fețele după material, generează coordonate UV, culori pe vârfuri și trei imagini procedurale incluse în GLB. Scriptul pregătește apoi nodurile pentru inspecție în Blender. Folosește exportul scriptat pentru a evita dublarea culorilor la export manual.
- [Personajul](../tools/human.py) are un schelet comun cu 16 oase, ponderi de deformare și șapte acțiuni la 24 cadre/s în fișierul sursă. Repausul, mersul, alergarea, întoarcerea, frământarea, coacerea și servirea corespund clipurilor `idle`, `walk`, `run`, `turn`, `mix`, `bake` și `serve`. La export, eșantionarea folosește un pas de două cadre și elimină datele redundante. Fața și mâinile trec printr-o etapă de reducere a geometriei.
- [Variantele](../src/v3/pose.ts) modifică proporțiile, tenul, părul, barba, cocul și hainele pentru trei membri ai echipei și șase tipuri de vizitatori. Toți pornesc de la aceeași anatomie de bază. [Actorii](../src/v3/actors.ts) îmbină piesele vizibile pe variantă, păstrează ponderile și indicii oaselor, interpolează mișcările și atașează recuzita la mână. Mișcarea degetelor și expresiile faciale individuale rămân în afara acestei versiuni.
- [Cartierul](../src/v3/district.ts) este generat la rulare din module, cu instanțe și materiale partajate. Fațada brutăriei, strada și celelalte clădiri se editează aici. Cele două fișiere Blender acoperă interiorul și personajul.
- [Hărțile suplimentare](../public/v3/surfaces) ocupă 591.481 octeți pe disc. [Ilustrația de meniu](../public/v3/patiserie.webp) are 600 × 400 pixeli și 79.608 octeți. Cele două GLB, hărțile și ilustrația ocupă împreună 2.761.545 octeți înainte de comprimarea HTTP. Această sumă exclude fonturile, codul și memoria GPU.

## Regenerare în Blender

Jocul folosește exporturile deja incluse. Pentru a modifica modelele, păstrează mai întâi o copie a schimbărilor manuale din `art/`. Scripturile înlocuiesc fișierele cu același nume. Am rulat Blender în mod headless pe Linux, cu modulul glTF Blender I/O 4.3.47, NumPy 2.2.4 și Pillow 11.1.0 în interpretorul său Python. Exporturile nu cer Draco.

Din rădăcina proiectului, cu executabilul Blender în `PATH`, rulează

```sh
blender -b --factory-startup --python-exit-code 1 --python-expr "import bpy,numpy,PIL; print(bpy.app.version,numpy.__version__,PIL.__version__)"
blender -b -t 2 --factory-startup --python-exit-code 1 --python tools/bakery.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python tools/human.py
```

Pe Windows, dacă Pillow lipsește, instalează-l în mediul Python folosit de Blender. Pentru a reproduce exact forma literelor, adaptează în `sign` calea Linux către `DejaVuSerif-Bold.ttf` din DejaVu 2.37. În lipsa fontului, scriptul folosește fontul implicit din Blender.

La prima execuție, scriptul personajului descarcă [MakeHuman hm08 base.obj](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/3dobjs/base.obj) în `scratch/people3/base.obj`. Pentru regenerare offline, pune acolo aceeași revizie înainte de rulare. Scriptul respinge orice exemplar cu SHA-256 diferit de `8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c`.

Opțional, setează `PREVIEW=1` în mediul procesului înainte de regenerare pentru randări Cycles în `scratch/shop3` și `scratch/people3`. Variabila `POSES=idle,walk,run,turn,mix,bake,serve,face` selectează cadrele personajului. Pentru a reveni la exportul rapid, elimină variabila `PREVIEW`. După regenerare, rulează `.\unity\Prepare.ps1 -CheckOnly` în PowerShell și testează scena în browser. Dacă muți un echipament, actualizează și traseele, amprentele mobilierului din [nav.ts](../src/v3/nav.ts) și reperele din [world.ts](../src/v3/world.ts).

## Materiale externe și reproducerea conversiei

Am folosit resurse [Poly Haven](https://polyhaven.com/license) sub [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). [Textul public al licenței](https://github.com/Poly-Haven/polyhaven.com/blob/master/public/locales/en/license.json) confirmă utilizarea comercială și redistribuirea. Copiile 1K provin din oglinzile independente zuujis-cc0 indicate mai jos. Am verificat identificatorii Git ai celor șapte fișiere sursă față de arborii acestor depozite.

| Sursă | Autor / colecție | Copie 1K | Destinație |
|---|---|---|---|
| [Granite Tile](https://polyhaven.com/a/granite_tile) | Charlotte Baglioni | [stone](https://github.com/zuujis-cc0/polyhaven-textures-stone/tree/main/granite_tile/1k) | `tile` · 512 × 512 |
| [Beige Wall 001](https://polyhaven.com/a/beige_wall_001) | Dimitrios Savva, Rico Cilliers | [concrete](https://github.com/zuujis-cc0/polyhaven-textures-concrete/tree/main/beige_wall_001/1k) | `plaster` · 384 × 384 |
| [European Walnut Veneer 04](https://polyhaven.com/a/european_walnut_veneer_04) | Jenelle van Heerden | [wood](https://github.com/zuujis-cc0/polyhaven-textures-wood/tree/main/european_walnut_veneer_04/1k) | `walnut` · 512 × 512 |
| [Venice Sunset](https://polyhaven.com/a/venice_sunset) | Poly Haven | [coast-and-water](https://github.com/zuujis-cc0/polyhaven-hdris-coast-and-water/tree/main/venice_sunset) | `venice.hdr` · 512 × 256 |

Pentru fiecare material, descarcă fișierele cu sufixele `_arm_1k.jpg` și `_nor_gl_1k.jpg`. Pune-le împreună cu `venice_sunset_1k.hdr` în `scratch/inputs/`, păstrând numele originale. Următoarea conversie scrie într-un director temporar, apoi verifică fiecare rezultat față de versiunea publicată. Cu ImageMagick 7.1.1-43 Q16 și FFmpeg 7.1.5 cu filtrul `zscale` am verificat identitatea octet cu octet pentru toate cele șapte rezultate. Alte versiuni ale bibliotecilor de compresie pot schimba amprentele.

```bash
set -eu
out=$(mktemp -d)
reduce_maps() {
    local source_id=$1 target=$2 side=$3 kind
    for kind in arm nor_gl; do
        magick "scratch/inputs/${source_id}_${kind}_1k.jpg" \
            -filter Lanczos -resize "${side}x${side}" -strip \
            -sampling-factor 4:4:4 -quality 92 "$out/$target.$kind.jpg"
        cmp "$out/$target.$kind.jpg" "public/v3/surfaces/$target.$kind.jpg"
    done
}
reduce_maps granite_tile tile 512
reduce_maps beige_wall_001 plaster 384
reduce_maps european_walnut_veneer_04 walnut 512
ffmpeg -loglevel error -i scratch/inputs/venice_sunset_1k.hdr \
    -vf zscale=512:256:filter=bilinear,setsar=1 -c:v hdr "$out/venice.hdr"
cmp "$out/venice.hdr" public/v3/surfaces/venice.hdr
```

[Materialele din aplicație](../src/v3/materials.ts) citesc hărțile ca date liniare. Normalele sunt în convenția OpenGL. Din ARM folosim canalul verde pentru rugozitate și, la pereți și lemn, canalul roșu pentru ocluzie. Pe pardoseală ocluzia provine din amprentele mobilierului, într-o textură cu un canal de 250 × 200 pixeli calculată la inițializare. Panorama HDR servește iluminării și reflexiilor. La transferul în URP, verifică orientarea normalelor, împachetarea canalelor și conversia rugozității în netezime.

## Alte contribuții și drepturi

- [MakeHuman](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.md) separă licența aplicației de cea a datelor. Antetul fișierului folosit declară explicit CC0, septembrie 2020, Data Collection AB, Joel Palmius și Jonas Hauquier. Am prelucrat zonele feței și mâinilor. Aplicația MakeHuman și codul ei AGPL nu se distribuie aici.
- Literele modelate în interior provin din DejaVu Serif Bold, licența Bitstream Vera. Semnele din cartier folosesc fonturile disponibile în sistem. Fonturile interfeței sunt Manrope și Fraunces prin Fontsource Variable 5.3.2, SIL Open Font License 1.1.
- Motorul web folosește Three.js 0.187.0, MIT, care include cod Earcut 3.0.2, ISC. Pictogramele Lucide 1.94.0 sunt sub ISC, cu elemente Feather sub MIT. Textele aplicabile sunt incluse în [NOTICES.txt](../public/v3/NOTICES.txt), disponibil și la `/NOTICES.txt` în versiunea web.
- Ilustrația produselor pentru interfață a fost generată pentru proiect cu OpenAI. Produsele din vitrină au geometrie proprie. Sunetele sunt sintetizate local în [audio.ts](../src/audio.ts).
- Blender este o unealtă de producție. Proiectul Unity indică pachete instalabile separat prin Package Manager. La distribuția unei versiuni native, include notificările tuturor pachetelor efectiv integrate și verifică termenii valabili la acel moment.

Licențele resurselor externe se aplică individual. Ele nu acordă o licență generală asupra întregului joc.
