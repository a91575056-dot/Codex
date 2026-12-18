# Brutăria Soarelui · V1 și V2

[Deschide V2](https://brutaria-soarelui-v2.vercel.app/) · [Deschide V1](https://schimbul-de-ieri-demo.vercel.app/) · [Testare manuală](../TASKS.md) · [Decizia vizuală](VISUAL_DIRECTION_V2.md)

## Aceeași primă comandă pe telefon

| V1 | V2 |
|---|---|
| ![Brutăria V1 în portret](../screenshots/v1/01-brutarie.png) | ![Brutăria V2 în portret](../screenshots/01-brutarie.png) |

| Probă | Înainte | După |
|---|---|---|
| Telefon în peisaj | [V1](../screenshots/v1/04-orizontal.png) | [V2](../screenshots/04-orizontal.png) |
| Tabletă în portret | [V1](../screenshots/v1/05-tableta.png) | [V2](../screenshots/05-tableta.png) |
| Tura cu Mira | | [Pe telefon](../screenshots/08-echipa.png) · [Pe tabletă în peisaj](../screenshots/07-tableta-orizontal.png) |

## Gesturi în timpul jocului

| Frământare | Coacere | Vânzare |
|---|---|---|
| ![Brutarul lucrează la masă](../screenshots/09-framantare.jpg) | ![Brutarul folosește lopata](../screenshots/10-coacere.jpg) | ![Clientul pleacă la încasare](../screenshots/11-vanzare.jpg) |

Capturile provin din rularea jocului în Chromium prin Playwright. Înaintea încheierii gestului, cifrele din panou arată încă situația anterioară. [Alegerea ofertei](../screenshots/02-cerere.png), [instruirea](../screenshots/03-inregistrare.png) și [profitul maxim](../screenshots/06-profit.png) se văd în imaginile din aceeași suită.

## Verificări efectuate

- Node.js 24.22.3 și Chromium 156 pe Linux. Instalarea curată prin `npm ci`, verificarea TypeScript și compilarea au trecut.
- `npm test` a trecut cu 11 teste. Cele opt teste din V1, simularea și validarea salvărilor sunt identice cu fișierele din commitul `fe194b0`. Probele noi verifică reluarea unei salvări V1 cu Mira în mijlocul turei și geometria ecranului în cele două orientări.
- `npm run test:ui` a trecut cu ambele metode de instruire și cele două scenarii, inclusiv resetare, reluare, sunet dezactivat și conflict la același post. Dimensiunile CSS au fost 320 × 568, 375 × 667, 390 × 844, 430 × 932, 768 × 1024, 820 × 1180, 844 × 390, 1024 × 768, 1180 × 820 și 1440 × 900.
- `npm run test:scene` a trecut în WebGL și cu WebGL dezactivat. Testul atinge clienții, brutarul, Mira, masa, aluatul și pâinea. Verifică blocarea comenzilor în timpul animației, schimbarea poziției brutarului, mișcarea redusă, rotirea, rutina și profitul final.
- La inspecție, pictogramele se îngustau cu patru acțiuni pe tabletă. Am corectat lățimile și încadrarea la 320 px. Am eliminat și suprapunerea unei a doua copii neclare a tejghelei, am ajustat coada clienților și am mutat sumele afișate la încasare mai departe de fețele personajelor.
- Ambele pagini Vercel au răspuns cu HTTP 200. Cele 28 de fișiere ale publicării statice V2 au același conținut ca în directorul local compilat. Testele Playwright au rulat pe versiunea locală.

## Frecvența desenării

Ultima rulare a probei de interacțiune a măsurat timpul dintre redesenările stratului de efecte la 390 × 844, cu densitate 2. Secvența cu Mira a inclus trei vânzări și două așteptări.

| Mod în Chromium | Cadre observate | Durată | Medie | Percentila 95 a intervalului |
|---|---:|---:|---:|---:|
| WebGL cu SwiftShader permis | 481 | 8,233 s | 58,3 cadre/s | 17,8 ms |
| Canvas cu WebGL dezactivat | 482 | 8,300 s | 58,0 cadre/s | 17,6 ms |

Măsurătoarea indică frecvența solicitărilor de desenare. Compozitorul și ecranul dispozitivului pot prezenta alt număr de cadre. Personajele folosesc secvențe de opt poziții pe gest și deplasare interpolată. Proba este prea scurtă pentru a stabili stabilitatea termică sau un minim de cadre garantat.

## Limite

Descărcarea Playwright WebKit a primit HTTP 403. Nu au fost testate Safari, iPhone sau iPad fizice. Rămân de verificat pe dispozitive reale redarea audio, marginile sigure, consumul de memorie, reluarea după suspendare și performanța pe sesiuni lungi. Domeniile separate ale celor două versiuni au salvări locale independente. Camera este fixă, iar brutăria rămâne singura industrie.
