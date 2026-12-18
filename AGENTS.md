# Schimbul de ieri · Franciza

Prototip de management pe ture, în română. Începe cu [regulile](GAME_DESIGN.md), [arhitectura](ARCHITECTURE.md) și [verificările](TASKS.md).

## Dezvoltare

- Folosește Node.js 24 și `npm ci`. Pornește local cu `npm run dev`.
- Rulează `npm test` pentru simulare și salvări, apoi `npm run build` pentru verificarea TypeScript și versiunea statică.
- Verifică interfața cu `npm run test:ui` pe un sistem cu Chromium disponibil pentru Playwright. Inspectează capturile și precizează separat orice test efectuat pe dispozitive reale.

## Reguli de întreținere

- Păstrează simularea deterministă. Starea economică se schimbă numai la o comandă acceptată, independent de sunet, animații sau viteza dispozitivului.
- Când schimbi costuri ori capacități, verifică ambele scenarii, rezultatele maxime și reluarea salvărilor. Actualizează și documentația.
- Folosește acțiuni logice pentru ucenic. Menține același set de programe și aceleași prețuri în ambele metode de instruire.
- Schimbă versiunea salvării când modifici semantica reluării. Planifică migrarea înainte de a distribui o actualizare care poate pierde progres.
- Menține comenzile accesibile prin atingere, inclusiv pe ecrane înguste. Păstrează textele în română cu diacritice.
- Limita acestei etape este un joc local, fără publicitate, achiziții, multiplayer sau servicii plătite.
