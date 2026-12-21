# Casa MIEZ · V11

[Joacă](https://miez-experience-v11.vercel.app/) · [QA și economie](QA_V11.md) · [Capturi](../screenshots/v11) · [Versiunea de referință](QA_V10.md)

## Prima tură

Atinge bolul sau trage sacul din inventar pe pictograma bolului. Atinge pâinea deasupra cuptorului, cutia, apoi magazinul. Fiecare atingere pornește direct operațiunea permisă și trimite personajul la post. Animația nu decide dacă se încasează banii. Dacă alegi altceva, personajul schimbă direcția. Lotul acceptat anterior rămâne în producție.

- Comanda coral urmărește pasul recomandat. Atingerea unui ingredient este alternativa la tragere. Cifra din inventar indică stocul, iar ×3 este lungimea seriei.
- Pentru deplasare fără producție folosește podeaua sau camioneta și alege postul. La sosire, deschide bucătarul pentru a cumpăra echipament sau a angaja. Execută o operațiune la postul angajatului pentru a-l instrui.
- Din etapa a doua, trage pictograma unui utilaj pe un + sau pe podea. Poziția liberă se rotunjește la 25 cm. Este necesar spațiu pentru utilaj, intrarea centrală și drum către fiecare post. Tejgheaua rămâne fixă. Schimbarea arhitecturii la extindere readuce plasările libere la pozițiile modulare. Pozițiile salvate în aceeași etapă se păstrează.
- Ciocanul deschide Atelierul cu tehnologii, echipă și finisaje. Magazinul deschide Piața cu oferte, rețete, profil comercial și aprovizionare. Harta deschide celelalte puncte de lucru. Trofeul deschide jurnalul. Din cadran poți schimba limba, sunetul și ascunde interfața. Atinge din nou pentru a ieși din modul cinematic.
- Trage cu un deget pe podea pentru orbită. Cu două degete poți deplasa centrul și schimba zoomul. Alegerea unui post readuce focalizarea asupra personajului.

## Cum am ales direcția

Am comparat 01-brutarie din V2, afacere din V3–V5, a-idle0 din V6, cinema din V7 și 01-workshop din V8–V10. V2 distinge ingredientele prin formă și culoare. În V3–V5 fereastra de administrare acoperă cea mai mare parte a locației. Portretul din V6 are detalii care se pierd în plan larg. V7 pune în evidență o singură stație. V8 recuperează traseul, însă lasă mult spațiu nefolosit. V9 și V10 apropie camera, păstrând multe elemente de interfață cu același contrast. De aici decizia de a identifica bucătarul prin siluetă și de a muta stocul în pictograme utilizabile.

Analiza mecanicilor continuă [cercetarea din V10](DESIGN_V10.md). Am încercat accesul direct la paginile de mai jos. Proxy-ul a refuzat conexiunile cu 403. Acestea sunt repere de design fără reverificare live a versiunilor curente. Nu am copiat grafică sau modele.

| Referință | Decizie V11 | Întrebarea la test |
|---|---|---|
| [Hay Day](https://supercell.com/en/games/hayday/) | Obiectele din stoc au o destinație fizică. Tragerea și atingerea folosesc aceeași comandă. | Înțelege jucătorul unde se duce făina fără text suplimentar? |
| [Eatventure](https://play.google.com/store/apps/details?id=com.hwqgrhhjfd.idlefastfood) | Produsele, coada și personalul sunt vizibile împreună. Un singur gest pornește un lot. | Își dă seama când trebuie instruit cineva? |
| [Idle Miner Tycoon](https://www.idleminertycoon.com/) | Debitul și stocurile intermediare arată efectul investițiilor. Livrarea ieftină concurează cu nevoia de viteză. | Observă dacă se golește depozitul înainte de a investi în cuptor? |
| [Township](https://playrix.com/games/township) | Harta reunește locațiile. Schimbarea locației păstrează simularea și înlocuiește scena. | Poate reveni rapid la un contract în curs? |

## Cinci iterații inspectate

| A · boia și lemn | B · turcoaz și caisă | C · prună și lumină rece |
|---|---|---|
| ![A](../screenshots/v11/designA.jpg) | ![B](../screenshots/v11/designB.jpg) | ![C](../screenshots/v11/designC.jpg) |

A oferă o vedere mai înaltă, dar butoanele se apropie de coada de clienți. În C masa de lucru iese parțial din cadru. În B se citesc simultan masa, tejgheaua și inventarul. Cele trei variante au aceeași arhitectură de bază și pot fi comparate cu parametrii ?design=A, ?design=B și ?design=C.

| 4 · cameră recentrată | 5 · podea și lumină | Build optimizat |
|---|---|---|
| ![4](../screenshots/v11/revision4B.jpg) | ![5](../screenshots/v11/revision5B.jpg) | ![Final](../screenshots/v11/01-workshop.jpg) |

În a patra variantă am retras ușor camera și am separat inventarul de comenzile din stânga. În a cincea am înlocuit gresia atelierului cu scânduri în tonuri de miere. În build am redus segmentele muchiilor mici și cilindrilor și am eliminat filtrul de saturație de pe întreaga scenă.

## Proveniență și limite

[Script Blender](../tools/atelier11.py) · [Sursă editabilă](../art/atelier11.blend) · [Licențe ale resurselor și bibliotecilor reutilizate](../public/v6/NOTICES.txt)

Generare din rădăcina proiectului cu Blender 4.3.2 și `blender -b -t 2 --factory-startup --python-exit-code 1 -P tools/atelier11.py`. Scriptul generează kitul V11, inclusiv mobilierul în trei finisaje, ghirlanda, coroana împletită, portocalii și boneta. Personajele pornesc de la rigul V6. Am modificat scara și silueta, fără a reface anatomia sau toate animațiile. Unele panouri rămân liste ilustrate, iar harta este un selector de locații. Transportul vizual nu este o simulare fizică a mâinilor. Oferta morii are termeni prestabiliți și condiție de reputație.
