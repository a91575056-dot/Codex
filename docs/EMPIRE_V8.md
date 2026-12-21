# MIEZ V8 · Business Empire Tycoon

[Joacă V8](https://miez-empire-v8.vercel.app/) · [Raport economic și QA](QA_V8.md) · [Licențe](../public/v6/NOTICES.txt)

## Prima tură

Atinge podeaua pentru mers sau un marcaj pentru a ajunge la post. Trage camera cu un deget și apropie două degete pentru zoom. Folosește succesiunea **2 → 3 → 5 → 4**. La fiecare post execută acțiunea afișată după sosire. Din postul 1 cumperi făină. Butonul cu cutii deschide toate posturile, inclusiv cele din afara cadrului. Reglajele se activează după sosire.

Primul prag cere opt produse vândute și 50 L. Deschide Dezvoltare. La masa din noul spațiu, cumpără un malaxor sau angajează pe Mira. După angajare, frământă un lot în fața ei. Repetă instruirea la cuptor. Întrerupe automatizarea din reglaje dacă vrei să reții un stoc. Pentru reamenajare alege Mută postul și apoi un loc liber marcat cu +. Tejgheaua este fixă. Celelalte posturi păstrează modulele la mutare.

## Ce am păstrat și ce am schimbat

Ramura pornește din V6. Refolosește personajele cu schelet, animațiile, modelul brutăriei și cele două interioare. Fabrica de scene din V6 primește un argument opțional pentru construirea unei singure locații. Apelul vechi rămâne valid. Harta comută între trei scene. La schimbare sunt eliberate geometriile temporare, iar resursele comune rămân în memorie. Orașul, șofatul și Unity nu fac parte din fluxul V8.

Am analizat [V7](https://github.com/a91575056-dot/Codex/tree/feat/miez-tycoon-v7/src/v7) și am păstrat actualizările interfeței fără înlocuirea butoanelor active, rezoluția adaptivă, turele limitate și separarea economiei de randare. Am înlocuit operația unică și venitul fix pe punct cu posturi accesibile fizic, loturi distincte, materii prime și stocuri consumabile. Nu este necesar codul V7 la compilare.

## Repere de design

Am verificat [analiza arhivată](MARKET_RESEARCH_V2.md), [concluziile V7](https://github.com/a91575056-dot/Codex/blob/feat/miez-tycoon-v7/docs/TYCOON_V7.md) și descrierea Steam arhivată pentru Game Dev Tycoon. Proxy-ul Cloud a respins cu 403 încercările de acces direct la cele cinci pagini de mai jos. Tabelul sintetizează mecanici cunoscute și decizii de design. Nu afirm că am verificat actualizările recente ale jocurilor, veniturile sau retenția lor.

| Referință | Mecanica analizată | Decizie V8 |
|---|---|---|
| [Eatventure](https://play.google.com/store/apps/details?id=com.hwqgrhhjfd.idlefastfood) | Stații vizibile și reinvestirea câștigului | Un malaxor mărește lotul. Dacă aluatul se acumulează, următoarea investiție poate fi dospitorul. |
| [Hay Day](https://supercell.com/en/games/hayday/) | Livrările concurează pentru marfă | Cutia poate ajunge la tejghea, la micul dejun Zori sau într-o comandă comercială. |
| [Idle Miner Tycoon](https://www.idleminertycoon.com/) | Debitul unui lanț depinde de veriga lentă | Fiecare post are capacitate, interval propriu, angajat și experiență. Angajatul trebuie instruit local. |
| [Township](https://playrix.com/games/township) | Conectarea afacerilor prin comenzi și resurse | Două locații noi cu producție, personal și investiții proprii. Zori folosește marfă MIEZ. Flora strânge loturi duble pentru evenimente. |
| [Game Dev Tycoon](https://store.steampowered.com/app/239820/) | Alegerea portofoliului și specializării | Rețeta rămâne atașată lotului până la vânzare. O rețetă premium schimbă timpul și costul, iar comutarea strategiei se blochează 60 s. |

[Imaginea timpurie a brutăriei](../screenshots/01-brutarie.png) a inspirat contrastul dintre verde, lemn și auriu. Marcajul auriu indică următorul post sugerat, iar camera se poate roti independent de traseu.

## Arbore de dezvoltare

| Etapă | Spațiu | Preț | Condiții cumulative | Posibilități noi |
|---|---:|---:|---|---|
| Atelier | 56 m² | inițial | 24 L și 12 făină | Posturi manuale și pâine cu maia |
| Brutărie | 72 m² | 50 L | 8 vânzări | Vitrină, amplasare, module, angajați, brioșe, contracte |
| Patiserie premium | 88 m² | 560 L | 70 vânzări, 1 ★, instruire la 2 și 3 | Praline, ambalator, manager după instruirea la 1–5, Zori |
| Fabrică | 120 m² | 5.400 L | 590 vânzări, 8 ★, manager | Sortare, expeditor, contracte prin depozit, Flora |
| Francize | 152 m² | 23.800 L | 2.450 vânzări, 32 ★, manager și 40 expediate | Zone de distribuție, până la 30 de parteneri cu preț de expediere dependent de rețea |

Suprafețele reprezintă amprenta brutăriei, inclusiv mobilierul. Nu sunt 30 de magazine 3D suplimentare. Harta reprezintă locațiile printr-un selector. Francizele sunt parteneri economici ai centrului de distribuție.
