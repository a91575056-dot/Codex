# MIEZ V9 · Progres și economie

[Preview separat](https://miez-tycoon-v9.vercel.app/) · [QA și playtest](QA_V9.md) · [Auditul anterior](QA_V8.md)

## Ce s-a schimbat față de V8

În V8 fiecare operațiune se cerea separat, toate produsele contau la contract și fiecare franciză ridica prețul expedierilor. Cele trei politici testate făceau 69–84 operațiuni manuale în primele cinci minute și onorau fiecare contract. Camera se îndepărta pe măsură ce spațiul se lărgea.

V9 permite serii de 1, 3 sau 5 loturi la același post. Seria lucrează cu stocul și spațiul disponibile. Poate fi anulată. Instruirea cere executarea unei operațiuni după angajare. Modul rapid scurtează ciclul cu cel mult trei secunde, la un cost de 2 L. Dacă banii nu ajung, postul poate continua normal. Făina de urgență oferă o ieșire din sold zero când toate stocurile sunt goale.

Rețeta se păstrează la trecerea prin aluat, cuptor și ambalare. Preferința primului client valorează 3 L în plus sau 24 L pentru VIP. Un produs substituit scade reputația cu un punct. Plecarea după 65 s costă două puncte. Reputația afectează sosirile și cererea. Concurența este modelată prin presiunea sezonieră asupra cererii și a prețului. Nu există firme rivale autonome.

## Decizii și obiective

- **Primele 5 minute.** Vinde opt produse, păstrează 50 L pentru extindere, apoi decide între personal, module și investiții în tehnologie. Prima vânzare din testul tactil a valorat 19 L, cu bonusul de preferință.
- **Până la 30 minute.** Instruiește personalul, verifică unde se umplu stocurile intermediare, apoi alege prioritatea managerului. Volum crește capacitatea, Artizan crește marja rețetelor superioare, Angro crește valoarea expedierilor. Sunt trei trepte de cercetare pe direcție, de 240, 900 și 3.200 L. Tehnologiile cumpărate se păstrează, iar beneficiile depind de direcția activă.
- **În jurul a două ore.** Fabrica separă vânzarea la tejghea de livrări. Pentru rețea trebuie 2.450 de produse vândute, 23.800 L, 48 de stele, 450 de expedieri, trei evenimente VIP, cel puțin cinci contracte creditate fiecărei rețete, o tehnologie la nivelul trei și câte 30 de vânzări la Zori și Flora. Prețul trecerii a rămas cel din V8. Numărul de stele a crescut de la 32 la 48. Evenimentele complexe oferă două stele.
- **Reveniri.** Fiecare franciză are inventar, cerere sezonieră, responsabil opțional și patru niveluri de capacitate. Preia cutii de la MIEZ și plătește cheltuieli la vânzare. Regimul premium mărește prețul de la 16 la 20 L, prelungește operațiunile cu 3 s și reduce clientela cu o unitate. Partenerii folosesc aceeași arhitectură modulară. Pentru gestiune intră prin Hartă.

## Simulări reproductibile

Rulează `npm run economy`. [Scriptul](../tests/economy9.mjs) pornește de la zero, verifică investițiile în fiecare secundă și acceptă cel mult o comandă manuală de producție la trei secunde. Deplasarea, citirea și apăsările pe meniuri nu intră în numărătoare. Politicile acceptă contracte, programează rețete, angajează și cumpără instalații. Artizan prioritizează rețetele superioare, Volum mai multe trepte de echipament, Angro deschide filialele mai devreme. Toate folosesc intervenția la predarea celui de-al doilea lot VIP.

| Strategie | Comenzi manuale 5 min V8 → V9 | Etapa la 30 min | Sold la 30 min | Sold la 120 min | Stele / ratări la 120 min | Acces la francize |
|---|---:|---|---:|---:|---:|---:|
| Volum | 84 → 33 | Patiserie | 2.960 L | 73.475 L | 55 / 8 | 105 min 18 s |
| Artizan | 69 → 32 | Fabrică | 10.055 L | 190.479 L | 61 / 2 | 93 min 25 s |
| Angro | 73 → 31 | Fabrică | 94 L | 104.691 L | 55 / 8 | 105 min 35 s |

Toate trei erau la fabrică la minutul 60. Soldul este numerar după investiții. Valorile sunt rezultate ale scripturilor, fără pretenția că utilizatorii vor atinge aceleași praguri. Artizan are un avantaj de numerar substanțial în aceste trasee. La Angro, rezerva de numai 94 L la 30 minute mărește riscul unei comenzi ratate. După instalarea completă a echipamentelor numărul de ratări se stabilizează. Dificultatea târzie rămâne o temă de playtest.

### Cât reduce seria, fără personal

Același program manual, fără angajări și fără contracte. Fiecare celulă arată comenzi de producție / produse vândute.

| Loturi per comandă | 5 min | 15 min | 30 min |
|---|---:|---:|---:|
| 1 | 100 / 42 | 300 / 125 | 600 / 249 |
| 3 | 63 / 84 | 188 / 256 | 374 / 512 |

### Ce face managerul

La un contract obișnuit contează doar rețeta comandată. La evenimentul VIP, primul lot deblochează o altă rețetă, iar jucătorul coordonează tranziția. Comanda standard costă 20 L, cea VIP 60 L. Termenul comun este 90 s. Ofertele se pot accepta la interval de 120 s. Finisarea unui VIP creditează rețeta finală în istoricul contractelor.

`node --import tsx tests/management9.mjs` compară două fabrici pregătite identic, cu 5.000 L și personal instruit. Fără intervenție, un contract VIP ratat și 5.322 L la final. Cu schimbarea rețetei, un VIP reușit și 5.861 L. Testul verifică salvarea la fiecare secundă.

### Zilele 7 și 30

După cinci ore simulate urmează reveniri la 24 h cu sesiuni active de cinci minute. Cifrele reprezintă număr de francize cumpărate / sold. Politicile cumpără francize, fără optimizarea individuală a fiecărei filiale.

| Politică | Ziua 7 | Ziua 30 |
|---|---:|---:|
| Volum | 9 / 44.318 L | 13 / 83.118 L |
| Artizan | 13 / 5.150 L | 17 / 141.018 L |
| Angro | 10 / 52.518 L | 14 / 96.334 L |

Planul oferă maximum 24 minute simulate fără o decizie nouă. Cu manager, timpul offline este creditat la 20% din maximum două ore și consumă același buget rămas. Se păstrează cel mai mare marcaj temporal. Ceasul dat înapoi nu dublează creditul. Avansurile succesive și editarea stocării locale nu pot fi securizate complet în lipsa unui server. Aceste rezultate nu măsoară retenția umană.
