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

## Versiuni și teste V2

[Joacă V2](https://brutaria-soarelui-v2.vercel.app/) · [Joacă V1](https://schimbul-de-ieri-demo.vercel.app/) · [Comparație și rezultate](docs/QA_V2.md)

Ambele site-uri sunt publicări statice manuale ale directoarelor `dist/`, în proiecte Vercel diferite. Un commit nu actualizează automat site-ul. V2 folosește aceeași schemă și cheia `franciza-v1`. Browserul separă stocarea între domenii. Nu șterge datele V1 pentru a încerca V2.

După `npm run build`, folosește `npx playwright install chromium` dacă nu ai Chromium. Poți indica executabilul prin `CHROMIUM_PATH`. Rulează `npm run test:ui` și `npm run test:scene`. Prima suită regenerează imaginile 01–08. A doua folosește Chromium cu WebGL și apoi fără WebGL, regenerează imaginile 09–11 și raportează frecvența desenării efectelor. Pe iPhone și iPad verifică suplimentar sunetul activat prin atingere, zonele sigure, bara dinamică Safari și reluarea după suspendare.

Pentru proba directă, apasă brutarul, verifică produsele de pe masă și tejghea, apoi apasă clientul cu pâinea în stoc. Alege instruirea. Atinge-o pe Mira pentru a verifica pasul curent. În timpul unei acțiuni, apasă din nou și verifică dacă încasarea sau cheltuiala apare o singură dată.
