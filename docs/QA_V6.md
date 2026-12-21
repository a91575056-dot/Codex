# MIEZ V6 · Strada Teilor

[Joacă versiunea web](https://miez-tei-v6.vercel.app/) · [Licențe și autori](../public/v6/NOTICES.txt) · [Scena generată prin cod](../unity6/Assets/Editor/MiezScene.cs)

V5 rămâne pe ramura sa. În V6 încearcă o vânzare, instruiește un angajat prin demonstrație și urmărește ofertele pieței. Din Cartier alege Poligon auto. Ține apăsat pentru direcție și accelerație, frânează și aliniază mașina în marcajul auriu. X abandonează proba. Simularea afacerilor se suspendă în poligon. În modul cinematic încearcă rotirea automată pe ecran vertical.

## Ce am verificat

Node 24, npm ci, npm test (101 trecute), npm run build, npm run test:ui și npm run test:visual. Chromium cu randare software. Testul UI acoperă inclusiv reluarea jocului, angajarea, demonstrația, salariile și automatizarea. Proba separată tests/course6.mjs a produs capturi la intrare și conducere. O parcare completă prin gesturi rămâne de verificat pe telefon.

| Strategia din tests/economy6.mjs | Proprietăți la 30 min | Ultima achiziție |
|---|---:|---:|
| V5 network | 3 | 19 min 30 s |
| V6 network | 1 | 75 min 30 s |
| V6 planner | 1 | 65 min |

Rulează cu `node --import tsx tests/economy6.mjs`. Politici deterministe cu decizii la 30 s, capital inițial 120 lei. Planificarea ofertelor a recuperat 10 min 30 s. Aceste rezultate descriu scenariile automate. Retenția și dificultatea percepută necesită sesiuni cu jucători. Automatizarea încă poate cumpăra totul în acest orizont.

În rădăcina proiectului, cu Mono instalat, rulează separat cele două executabile.

```sh
mcs -out:Parity.exe unity6/Assets/Miez/Core/*.cs tests/driving6/Parity.cs
mono Parity.exe
mcs -out:Drive.exe unity6/Assets/Miez/Gameplay/Driving.cs tests/driving6/Check.cs
mono Drive.exe
```

Ambele au trecut. În V5 TypeScript și ReferenceV5 C#, mix, bake și serve cu câte 5 s de simulare au dus la 129 lei, o vânzare și 22 unități de făină. Am verificat recodarea web și reluarea C# cu angajare. Formatele sunt separate. Pentru transfer nativ este necesar un convertor cu validare și copie de siguranță. Proba auto C# verifică inclusiv obstacolele, frânarea, marșarierul, orientarea parcării și virajul la 30 și 120 Hz.

## Inspecție vizuală

Am comparat cinci cadre Blender, în trei variante ale modelului. Sunt două revizii de model față de V5. Cele cinci verificări de scenă de mai jos urmăresc separat compoziția web.

1. [V5](../screenshots/v6/base-idle0.jpg) și [prima revizie](../screenshots/v6/a-idle0.jpg) arată reducerea volumului bărbii. [Interior](../screenshots/v6/f-shop.jpg) cu tejgheaua în prim-plan.
2. [Vorbire A](../screenshots/v6/a-talk17.jpg) verifică deschiderea gurii. [Cadru apropiat](../screenshots/v6/f-face.jpg) pentru lizibilitatea feței.
3. [Repaus B](../screenshots/v6/b-idle0.jpg) separă mustața de buza de sus. [Fațada](../screenshots/v6/f-street.jpg) păstrează firma vizibilă între copaci.
4. [Vorbire B](../screenshots/v6/b-talk17.jpg) păstrează conturul gurii, dar barba rămâne stilizată. [Seara](../screenshots/v6/f-lights.jpg) mașinile întunecate pierd contrast.
5. [Poligon](../screenshots/v6/course.jpg) și [viraj vertical](../screenshots/v6/driving.jpg) pentru control și încadrare. [Mod cinematic](../screenshots/v6/cinema.jpg).

Au fost verificate nouă poziții pentru vegetație. La redesenarea statică în magazin și la lumini s-au schimbat 0 din 582800 pixeli în fiecare caz. Asta nu exclude tremurul în mișcare. Strada V6 a avut 226 apeluri de desenare și 263032 triunghiuri față de 261110 triunghiuri în V5. Interiorul a avut 168 apeluri și 209636 triunghiuri. Costul geometric exterior a crescut ușor. Rămân de măsurat memoria, umbrele, tranzițiile LOD, ocluzia la uși, animațiile, consumul termic și timpii cadrelor pe iPhone, iPad și Android. Bugete țintă 16,7 și 33,3 ms. Fără rezultate pe dispozitive fizice.

## Unity pe Windows

Cloud Linux nu avea Editor, Hub, licență sau SDK Android configurate. Descărcările Editorului au răspuns cu HTTP 403. Codul runtime a fost compilat separat cu referințe UnityEngine 2021.3.33. Aceasta nu validează API-urile Editor 6, shaderul, importul sau funcționarea scenei. Scriptul PowerShell a trecut analiza sintactică.

1. În Unity Hub instalează 6000.3.31f1 cu Android Build Support, SDK, NDK și OpenJDK. Activează o licență legală eligibilă. Închide proiectul înainte de rularea batch.
2. Din rădăcină rulează în PowerShell `./unity6/Setup.ps1`. Pentru altă locație adaugă `-Editor 'D:\Unity\Editor\Unity.exe'`. Prima rulare necesită acces la registrul Unity. FBX-urile sunt incluse. Generatorul creează Assets/Scenes/Teilor.unity, configurează URP și verifică navigația după redeschidere. Consultă unity6/Logs.
3. Deschide folderul unity6 prin Hub și verifică în Play traseele brutărie–cafenea–parcare, contactul mâinilor și picioarelor, trecerea prin uși, urcarea și coborârea. Cafeneaua și mașina folosesc încă geometrie de probă.
4. Închide Editorul și rulează `./unity6/Setup.ps1 -Android` pentru build de dezvoltare unity6/Builds/Miez-V6.apk. Nu există APK verificat în această livrare. Pentru iOS adaugă modulul iOS, exportă proiectul Xcode și folosește macOS, Xcode compatibil și semnare Apple pentru dispozitiv.
5. Pentru reproducerea resurselor folosește Blender 4.3.2 și instrucțiunile din [exportator](../tools/unity6.py). [Sursa personajului](../art/human6.blend) completează modelele anterioare. Nu suprascrie originalele.

## Decizii și surse

[Big Ambitions](https://store.steampowered.com/app/1331550/) leagă afacerea de deplasare, [The Sims 4](https://store.steampowered.com/app/1222670/) pune accent pe gesturi și spațiu, iar [Supermarket Simulator](https://store.steampowered.com/app/2670630/) face stocul vizibil. Am folosit descrierile arhivate ale produselor pentru comparație. MIEZ păstrează instruirea prin demonstrație și separă testul auto de riscul economic.

[URP](https://github.com/Unity-Technologies/Graphics/tree/6000.3/staging/Packages/com.unity.render-pipelines.universal), [LOD](https://github.com/Unity-Technologies/UnityCsReference/blob/master/Runtime/Export/Graphics/LOD.bindings.cs), [NavMesh](https://github.com/needle-mirror/com.unity.ai.navigation/blob/master/Documentation~/NavMeshSurface.md) și [AvatarBuilder](https://github.com/Unity-Technologies/UnityCsReference/blob/master/Modules/Animation/ScriptBindings/AvatarBuilder.bindings.cs) oferă repere pentru import și profilare. Verifică instancing și SRP Batcher în Frame Debugger, apoi compară ASTC pe telefon. [Addressables](https://github.com/needle-mirror/com.unity.addressables/blob/master/Documentation~/index.md) și streamingul sunt amânate până la măsurarea memoriei segmentului curent. Retargetarea Humanoid și contactul IK complet nu sunt validate.

[Blender glTF](https://github.com/KhronosGroup/glTF-Blender-IO) pentru web, FBX pentru import Unity. MakeHuman și Poly Haven sunt documentate în licențele incluse. [Biblioteca Quaternius](https://github.com/J-Ponzo/gltf-universal-animation-library) a fost evaluată ca alternativă, fără import. Accesul direct la Kenney a fost blocat. Pentru distribuție verifică separat [licența Unity](https://unity.com/legal/editor-terms-of-service/software).
