# Verificarea unei versiuni de test

## În mediul de dezvoltare

- `npm ci` instalează dependențele din fișierul de blocare.
- `npm test` verifică simularea, inclusiv câștigul maxim prin explorarea acțiunilor permise, conflictele la posturi, cele două metode de instruire și restaurarea progresului.
- `npm run build` verifică tipurile și pregătește `dist/`. Pentru inspecție locală folosește `npm run preview`.
- `npm run test:ui` execută verificările Playwright. Inspectează vizual capturile la dimensiuni de telefon și tabletă. Emularea Chromium nu confirmă funcționarea Safari pe dispozitiv.

## Probă manuală pe fiecare dispozitiv

1. Deschide aceeași adresă HTTPS în Safari normal. La prima pornire verifică soldul de 20 de monede și încheie tutorialul. Soldul devine 24.
2. Pentru două comenzi alege tortul. Frământă, coace și vinde de două ori. Verifică profitul de 15 monede.
3. Pentru trei comenzi alege instruirea. Prepară o pâine și atribuie primele două acțiuni ucenicului. Așteaptă două etape și vinde o pâine.
4. Blochează dispozitivul, revino și reîncarcă pagina. Controlează stocul, soldul și următorul pas al ucenicului. Termină cu așteptare, vânzare, așteptare și vânzare. Profitul așteptat este 16.
5. Repetă același scenariu prin meniu. Compară numărul de pași și profitul. Într-o altă încercare alege același post ca angajatul și verifică dacă acesta reîncearcă operația.
6. Rotește ecranul, verifică marginile și încearcă o fereastră îngustă pe iPad. Urmărește dacă comenzile răspund la o singură atingere și dacă sunetul pornește după interacțiune.

Pentru o problemă notează modelul dispozitivului, versiunea sistemului, orientarea, cererea, rutina și secvența de pași. Evită ștergerea datelor site-ului înainte de verificarea reluării.

## Versiune publicată

[Joacă în Safari](https://schimbul-de-ieri-demo.vercel.app/) · [Capturi Playwright](screenshots/)

Proiectul Vercel dedicat găzduiește conținutul static din `dist/`. Publicarea inițială este manuală. Un commit nou în GitHub nu actualizează automat adresa. La o eventuală conectare a repository-ului în Vercel, folosește rădăcina proiectului, Node.js 24, presetarea Vite, `npm ci`, `npm run build` și directorul `dist`. Nu sunt necesare variabile secrete.

Pentru testele interfeței, după compilare, folosește `npx playwright install chromium` dacă sistemul nu are deja Chromium. Poți indica executabilul existent prin `CHROMIUM_PATH`. Verificarea locală a inclus opt teste de domeniu și o sesiune tactilă Playwright în Chromium la nouă dimensiuni de ecran. Comanda `npm run test:ui` regenerează cele șase capturi. Pe dispozitive Apple, verifică separat sunetul, zonele sigure, barele dinamice Safari și reluarea după suspendare. Interfața folosește unități CSS de container disponibile în Safari 16 și versiunile ulterioare.
