# MIEZ V13 · Economia atelierului

[Joacă în browser](https://miez-logic-v13.vercel.app/?v=13.3) · [Verificări](QA_V13.md)

## Prima tură

Atinge bolul, așteaptă aluatul, apoi folosește cuptorul, ambalatorul și tejgheaua. ×3 programează două reluări dacă există resurse. Atinge soldul pentru prețuri și rezultate. Compară bugetele din coadă cu tariful afișat. Lasă bani pentru primul decont la 180 de secunde. La extindere urmărește și profitul, reputația și competențele. După angajare arată operațiunea, apoi alege între promovare și capacitate suplimentară.

## Audit V12 și reguli V13

- În game.ts V12 stocul devenea disponibil la pornire. Termenul limita următoarea acțiune la același post. Acum production.ts consumă intrările și rezervă capacitate. Numai la scadență apare ieșirea. O rezervare ține rețeta și calitatea inițială chiar dacă schimbi furnizorul. Expirarea folosește ordinea loturilor, după 900/95/140/220 secunde pentru făină, aluat, produse coapte și ambalate. Vitrinele secundare se golesc la 120 s după primul produs din seria curentă.
- În V12 cererea era în principal un tabel sezonier. market.ts aplică buget, sensibilitate, reputație, calitate și diferență față de prețul rival. Baza de preț are trei trepte, 6/8/11 L, cu supliment pe rețetă. Primul client eligibil e servit. Dacă alegi o alternativă pierzi reputație. VIP cere calitate maximă pentru bonus. Înainte de fabrică, un curier ridică rețeta contractată direct de la tejghea. După industrializare folosești expedierea. Comenzile angro au cotă, iar vânzările locale se opresc la atingerea cererii zilnice după ultimul lot.
- În V12 personalul automat costa în principal la încasare. Acum finance.ts acumulează salariul pe timpul angajării, inclusiv în pauză. Chiria depinde de etapă și locații. Energia depinde de operațiuni. Uzura încetinește utilajul la 70% și reduce calitatea la 80% la procesare. Revizia de 14 L se achită imediat, o singură dată. Promovarea crește salariul cu 8 L/zi și reduce timpul cu o secundă până la pragul minim de două secunde. Înainte de manager poți transfera personal între posturi libere și inactive, cu diferența pozitivă de cost și o nouă demonstrație.
- Profitul de joc scade din vânzări aprovizionarea la cumpărare, salariile, chiria, energia, reparațiile, dobânda și taxele. Este o convenție simplificată, fără amortizare sau evaluarea contabilă a stocurilor. Investițiile, principalul creditului și granturile XP afectează numerarul separat. Soldul de închidere este soldul inițial plus fluxul. Raportul curent e provizoriu până la decontarea salariilor, chiriei și dobânzii.
- Creditul de 180 L are 4% dobândă pe zi simulată proporțională cu soldul și durata. Rambursarea automată de până la 30 L păstrează 20 L disponibili. Facturile neachitate blochează extinderea. Se reține cel mult o treime din fiecare încasare pentru restanțe. Fără bani și fără stocuri ori loturi în curs, o acțiune de producție nereușită poate furniza o măsură de făină de urgență.
- shops.ts rămâne prezentare 3D. Locațiile rulează economic la fiecare secundă fără scenă suplimentară. În jurnal cele 45 de obiective V12 păstrează indicii. Se adaugă trei zile profitabile, două revizii și o promovare, cu recompense XP. Managerul are prag de reaprovizionare, rezervă pentru cumpărări, rețetă între contracte, acceptare automată și distribuție. Rezerva e flexibilă când făina se termină. Planul expiră după 24 min simulate fără decizii. Offline necesită manager și simulează 10% din maximum 20 de minute, deci cel mult 120 s pe revenire. Ceasul inversat nu aduce beneficii.

## Simulare reproductibilă

Rulează `npm run economy`. Fiecare politică începe din fresh(), fără premii revendicate. Maximum o comandă manuală de post la trei secunde, decizii de management programatice, timpi accelerați. Rezultatele descriu algoritmul, nu comportamentul oamenilor. Zilele de revenire folosesc salturi de 24 h urmate de 300 s de joc. Deciziile de revenire sunt mai simple decât în sesiunea inițială. Sumele sunt în moneda jocului.

| Politică | Numerar 5 min | 30 min | 120 min | Profit cumulat 120 min | Vândute | Contracte ratate | Fabrică la min | Ziua 7 numerar / francize | Ziua 30 numerar / francize |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Volum | 47 | 0 | 13 171 | 36 538 | 6 499 | 18 | 80,2 | 12 898 / 1 | 33 169 / 4 |
| Premium | 75 | 202 | 15 252 | 35 319 | 6 715 | 6 | 55,7 | 9 746 / 0 | 9 301 / 3 |
| Angro | 81 | 0 | 5 408 | 49 275 | 7 082 | 10 | 62,0 | 10 168 / 2 | 45 516 / 4 |
| Prudent | 170 | 0 | 20 323 | 43 690 | 6 944 | 14 | 70,4 | 20 879 / 1 | 43 055 / 4 |
| Agresiv | 137 | 573 | 15 910 | 52 777 | 6 943 | 4 | 67,7 | 18 103 / 1 | 46 327 / 4 |

Volum folosește reduceri și utilaje de nivel 3. Premium urmărește coada și scade prețul când se umple vitrina. Angro investește în expediere și magazine. Prudent întârzie recrutarea și intervine la 50% uzură. Agresiv folosește credit imediat și magazine de nivel 4.

Politica prudentă a avut cei mai mulți bani la 5 și 120 min, dar 144 L restanțe la 30 min. Rezerva nu protejează investițiile manuale. Angro a cumpărat rețeaua la secunda 6 699. Celelalte politici erau la fabrică după două ore. La 120 min toate aveau zero restanțe. Premium a ajuns prima la fabrică, dar a avut doar trei francize în ziua 30. Agresiv a condus la profit și la numerar în ziua 30. Avantajul creditului timpuriu merită urmărit. Cinci scenarii fixe nu demonstrează echilibru universal.

Riscul principal rămâne inflația după automatizare. În testele inițiale, o politică lăsată să vândă fără limită locală depășea 300 000 L în ziua 30. Au fost ajustate simultan cotele, comenzile, supraproducția și timpul offline. Rezultatul final nu izolează efectul unei singure modificări. Verifică în playtest și ritmul inițial, algoritmul extinde prima încăpere după doar 39 s în toate scenariile și execută 25–47 comenzi de post în primele cinci minute.
