# MIEZ V3 · Raport de verificare

[Joacă versiunea publicată](https://miez-studio-v3.vercel.app/) · [Ghid și pornire locală](../README.md) · [Economie](ECONOMY_V3.md) · [Toate capturile](../screenshots/v3)

## Ce am verificat

| Probă | Rezultat și limită |
|---|---|
| Instalare și compilare | Node.js 24.22.3, `npm ci`, apoi `npm test` și `npm run build`. TypeScript și Vite 8.4.4 au terminat fără erori. |
| Teste automate | 35 trecute din 35, fără teste omise. Totalul include și testele de regresie ale prototipului anterior. |
| Producție și registru | Toate cele șase rețete, rezervările de marfă, prețul clientului deja intrat, respingerea operațiilor incompatibile, creditul, practica, echipamentele, termenele și achiziția spațiului. [Teste de economie](../tests/business.test.ts). |
| Trasee și reluare | Au trecut verificările pentru ușă, obstacole, colțuri, deplasarea la post, servirea după sosirea clientului, salvarea în mers, recuperarea după traseu corupt și munca echipei. [Navigație](../tests/nav.test.ts) · [Sesiune](../tests/session.test.ts). |
| Animații | Import GLB în Three.js, indici de articulații valizi, ponderi însumate la 1 în toleranța testului și deplasare efectivă a unui membru în fiecare dintre cele șapte clipuri. [Teste de schelet](../tests/animation.test.ts). |
| Interfață | `npm run test:ui` a trecut în Chromium 156.0.8078.79, Playwright și SwiftShader pe Linux, cu simulare tactilă. Am verificat cadrele la 320 × 568, 390 × 844, 844 × 390, 1080 × 810 și 1280 × 820 pixeli CSS. |
| Transfer Unity | Verificare și copiere prin PowerShell pe Linux, respingerea unui GLB invalid și analiză de sintaxă pentru sursele C#. Editorul Unity, compilarea C# și instalarea pe dispozitive rămân neverificate. [Detalii](TOOLS_V3.md). |
| Vercel | Proiect separat `miez-studio-v3`, deployment `dpl_A715fYQSao1LhsKSApFkfS68yxwB` în starea READY. Am verificat HTTP 200, titlul și referința la fișierul JavaScript prin conector. Toate cele 18 amprente SHA-1 ale fișierelor încărcate coincid cu cele din `dist/`. |

### Scenariul parcurs în browser

[Scriptul Playwright](../tests/game3.mjs) pornește un server local pentru versiunea compilată. Controlează ceasul și momentul cadrelor pentru a putea inspecta aceleași operații chiar și cu WebGL software. Interacțiunile trec prin interfața jocului, iar testul citește salvarea locală. Nu injectează sold, ingrediente sau comenzi.

1. Deschide postul de frământare, verifică lista celor șase rețete, pornește pâinea și reîncarcă pagina în timpul operației. Verifică salvarea la reluare. Coace, servește și confirmă o singură vânzare, cu soldul final de 129 lei.
2. Schimbă profilul și sunetul, avansează ceasul în pauză și compară starea. Testează ieșirea pe stradă, rotirea camerei și întoarcerea.
3. Cumpără făină, schimbă prețul pâinii la 11 lei, angajează o persoană și copiază cele trei operații. Schimbă rolul, angajează și casierul, acceptă un contract și modernizează masa. Verifică o vânzare suplimentară fără intervenție manuală.
4. Verifică resetarea confirmată, zoomul prin buton și deplasarea în alergare prin atingerea podelei. Verifică dimensiunea minimă de 44 × 44 pentru butoanele afișate în cadrele testate, depășirile orizontale, erorile JavaScript și cererile HTTP eșuate.

Rularea a produs 14 capturi finale. Am verificat separat și scena în Chromium cu ceasul normal. În acest mediu, proxy-ul din shell a refuzat conectarea directă la domeniul public. Testul de joc s-a executat pe fișierele locale, iar verificarea publicării a folosit conectorul Vercel.

### Iterații grafice

| Inspecție în Chromium | Ce s-a schimbat |
|---|---|
| [1 · Scena brutăriei](../screenshots/v3/iteratia-1.jpg) | Un pendul acoperea capul brutarului. Am eliminat rândul de deasupra tejghelei, separat lămpile de lucru și redus luminozitatea ferestrelor. Am corectat fețele duplicate și reexportat interiorul în Blender. |
| [2 · Interfața pe telefon](../screenshots/v3/iteratia-2.jpg) | Masa ieșea din cadru, iar marcajul ei dispărea. Am schimbat punctul urmărit și distanța camerei în portret. Marcajele se retrag de pe posturile ocupate și din dreptul fețelor. [Rezultat pe telefon](../screenshots/v3/telefon.jpg). |
| [3 · Rotire în stradă](../screenshots/v3/iteratia-3.jpg) | Copertina apărea secționată peste personaj la rotirea dinspre intrare. Acum fațada se ascunde ca ansamblu când intervine între cameră și jucător. [Același traseu după corecție](../screenshots/v3/cartier.jpg). |
| [4 · Control final](../screenshots/v3/brutarie.jpg) | Am reverificat umbrele după resetare, produsele ținute în mână, meniul financiar și camera la schimbarea orientării. [Fațadă](../screenshots/v3/strada.jpg) · [Alergare](../screenshots/v3/deplasare.jpg) · [Telefon orizontal](../screenshots/v3/orizontal.jpg) · [Ecran îngust](../screenshots/v3/compact.jpg). |

[Rețete](../screenshots/v3/retete.jpg) · [Frământare](../screenshots/v3/framantare.jpg) · [Coacere](../screenshots/v3/coacere.jpg) · [Servire](../screenshots/v3/servire.jpg) · [Instruire](../screenshots/v3/echipa.jpg) · [Bilanț](../screenshots/v3/afacere.jpg) · [Echipă în atelier](../screenshots/v3/atelier.jpg)

## Cost de randare observat

Prin `node tests/profile3.mjs` se pot reproduce instantaneele din `WebGLRenderer.info`. Am folosit un raport al pixelilor de 1, starea inițială și o poziționare fixă pe trotuar pentru ultima măsurătoare. În fiecare probă, schimbarea profilului cere actualizarea umbrelor. Numărul de apeluri variază cu unghiul, oamenii din cadru și actualizarea umbrelor.

| Scenă și profil | Suprafață de randare | Apeluri de desenare | Triunghiuri raportate | Geometrii / texturi alocate |
|---|---:|---:|---:|---:|
| Interior, înalt | 390 × 844 | 117 | 208.016 | 62 / 26 |
| Interior, înalt | 1280 × 820 | 121 | 210.140 | 62 / 26 |
| Interior, Eco | 1037 × 664 | 121 | 210.140 | 62 / 26 |
| Trotuar, înalt | 1280 × 820 | 144 | 230.040 | 66 / 26 |

Versiunea statică ocupă 3.622.375 octeți înainte de compresia HTTP. Numerele de geometrii și texturi descriu obiectele urmărite de Three.js. Memoria totală pe GPU nu a fost măsurată. Profilul înalt țintește 60 cadre/s și plafonează imaginea la aproximativ 1,75 milioane de pixeli. Eco țintește 30 cadre/s, limitează imaginea la circa 690.000 de pixeli și refolosește umbrele între actualizări. Pe un ecran mic, limita rezoluției poate să nu facă diferență.

Clădirile folosesc instanțe, iar detaliile ferestrelor au un nivel de detaliu separat. Personajele din afara câmpului vizual nu își actualizează animațiile. Piesele vizibile sunt reunite după variantă, resursele actorilor se reutilizează, iar reflexiile folosesc un mediu HDR. Umbra de contact și ocluzia podelei sunt aproximări locale. Timpul de simulare se calculează separat.

## Ce rămâne de măsurat

Nu am rulat pe iPhone, iPad sau dispozitive Android fizice. Nu am confirmat niciun prag FPS pe mobil. Nu există o validare Safari sau WebKit în această rundă. Înaintea unei decizii de lansare, probele prioritare sunt

1. Safari pe iPhone și iPad, apoi Chrome pe un Android de nivel mediu. Verifică orientarea, barele dinamice ale browserului, gestul cu două degete, sunetul după atingere și reluarea unei comenzi după suspendare.
2. Câte 15 minute cu echipa completă și patru clienți, inclusiv deplasări între interior și exterior. Înregistrează timpii mediani și percentila 95 a cadrelor, temperatura, memoria și orice pierdere a contextului WebGL, separat pentru ambele profiluri.
3. [Importul Unity pe Windows](../unity/README.md), verificarea materialelor și a clipurilor, apoi comparația tranzacțiilor C# cu testele TypeScript dacă se aprobă portarea. Pentru compilare și semnare iOS este necesar un mediu macOS cu Xcode.
4. Teste cu jucători pentru timpul până la prima vânzare, erorile de instruire și atingerea proprietății. [Simularea economică](ECONOMY_V3.md) validează calculul unui traseu posibil. Nu măsoară retenția sau veniturile reale.
