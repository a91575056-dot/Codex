# MIEZ V5 · Resurse, producție 3D și licențe

## Ce este în build

- [Personajul în Blender](../art/human5.blend) și [generatorul](../tools/human5.py) folosesc mâini și anatomie facială prelucrate din [MakeHuman hm08, revizia fixată](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/3dobjs/base.obj). Antetul fișierului consemnează publicarea sub [CC0](https://creativecommons.org/publicdomain/zero/1.0/) în septembrie 2020. Scriptul verifică SHA-256 înainte de import. CC0 permite folosire comercială. Modelarea hainelor, coafurilor și accesoriilor, scheletul și secvențele de animație sunt în generator.
- Am adăugat pupile, reflexe ale ochilor, șuvițe modelate pe scalp, cusături și un spic metalic pe șorț. Am schimbat mișcarea capului în repaus, la cuptor și la servire. Cele șase înfățișări și cele patru șorțuri sunt combinații parametrice. Privirea este sugerată de orientarea capului. Nu există urmărire oculară independentă sau captură de mișcare.
- [Animația și obiectele din mâini](../src/v5/actors.ts) păstrează faza mersului la schimbarea geometriei. Tava urmărește palmele, iar viteza animației urmează pasul. Coletele apar în spate. Căruciorul extinde capacitatea inventarului și nu are simulare fizică. Sunetele de hârtie, cutii, pași și fundal sunt sintetizate în Web Audio. Nu există mostre audio comerciale.
- [Brutăria originală](../art/bakery4.blend) și materialele existente sunt păstrate. [Lista distribuită](../public/v5/NOTICES.txt) include licențele și creditele externe. [Dosarul V4](RESEARCH_V4.md) documentează fișierele CC0 de la [Poly Haven](https://polyhaven.com/license), inclusiv hărțile de normale, rugozitate și ocluzie și iluminarea HDR Venice Sunset. În V5 se păstrează reflexiile din mediu, filtrele mipmap și anizotropice. Materialele metalice și vitrinele au răspuns diferit la lumină. Nu se calculează reflexii în timp real pentru fiecare geam.
- [Vehiculele](../src/v5/trafficModels.ts) folosesc două caroserii construite procedural, inclusiv break, rame, bare de plafon, separații de uși, oglinzi și roți animate. [Magazinele](../src/v5/shops.ts) și [arhitectura](../src/v5/district.ts) sunt generate în Three.js. Aceste resurse nu au un model Blender extern. Nu au fost importate mărci auto sau modele descărcate cu drepturi neclare.

## Ce am verificat

Am consultat [MPFB](https://github.com/makehumancommunity/mpfb2), [Rigify](https://github.com/blender/blender-addons/tree/main/rigify), [Rigacar](https://github.com/digicreatures/rigacar) și [documentația validatorului Khronos](https://github.com/KhronosGroup/glTF-Validator/blob/main/ISSUES.md). MPFB poate genera corpuri în Blender, Rigify automatizează construcția scheletului și Rigacar poate pregăti direcția și rotația roților pentru export. Pe acest proiect, modificarea rigului existent păstrează compatibilitatea celor zece animații. Rotația roților în funcție de distanța parcursă permite instanțierea traficului.

Accesul la pagina Human Generator și la FAQ-ul de licențiere MPFB nu a reușit în sesiunea Cloud. Nu am presupus că licența unui instrument acoperă toate modelele sale. Am folosit fișierul sursă MakeHuman verificabil direct și Blender local, fără achiziții sau servicii de generare plătite.

## Reproducere și control

Din rădăcina proiectului, cu Blender 4.3.2 și acces la sursa fixată, rulează următoarea comandă.

```sh
blender -b -t 2 --factory-startup --python-exit-code 1 -P tools/human5.py
```

Sursa editabilă este salvată înainte de reducerea geometriei pentru stradă. Exportul complet conține animațiile. Modelul simplificat folosește același schelet la rulare. V4 avea 24 de avertismente `NODE_SKINNED_MESH_NON_ROOT`. Suprafețele deformabile sunt acum noduri rădăcină, cu modificator Armature și ponderi păstrate. Am testat corespondența ordinii articulațiilor și a matricelor de legare, animațiile, ponderile și contactul tălpilor în [suita pentru resurse](../tests/assets5.test.ts).

| Export | Triunghiuri înaintea selecției hainelor | Erori | Avertismente | Raport Khronos 2.0.0-dev.3.10 |
|---|---:|---:|---:|---|
| [human.glb](../public/v5/human.glb) | 25.454 | 0 | 0 | [Complet](GLB_V5.json) |
| [street.glb](../public/v5/street.glb) | 7.688 | 0 | 0 | [LOD](GLB_V5_street.json) |
| [bakery.glb](../public/v5/bakery.glb) | 28.314 | 0 | 0 | [Brutărie](GLB_V5_bakery.json) |

Pentru brutărie rămân 28 de informări despre elemente neutilizate și 3 despre dimensiuni ale texturilor care nu sunt puteri ale lui doi. Rapoartele au fost generate cu `gltf-validator`, prin `validateBytes`, pe fișierele binare distribuite.
