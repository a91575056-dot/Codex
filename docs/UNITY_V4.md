# MIEZ V4 · Când merită continuată migrarea în Unity

**Recomandare pentru fondator** — Păstrăm versiunea web drept jocul livrat și reperul pentru economie. Continuăm evaluarea Unity pe Windows printr-o probă separată de import. Investiția într-un client nativ complet se justifică după ce aflăm pe telefon ce limitează jocul și ce câștig ar aduce URP la aceeași calitate vizuală. O scenă goală ori o măsurătoare pe GPU emulat ar da o comparație înșelătoare.

## Proba izolată de transfer

Din rădăcina repository-ului, în PowerShell, cu o destinație nouă în afara proiectului, se pot rula următoarele comenzi.

```powershell
.\unity\PrepareV4.ps1 -CheckOnly
.\unity\PrepareV4.ps1 -Destination "$HOME\Miez-Unity-V4"
```

[Scriptul](../unity/PrepareV4.ps1) verifică antetul GLB 2, existența geometriei, numele celor șase imagini ale brutăriei, cele 18 articulații, inclusiv punctele de prindere și picioarele, și numele celor zece animații. Prima comandă doar citește fișierele. A doua pregătește un proiect separat cu modelele din `public/v4`, verifică amprentele SHA-256 ale copiilor și refuză o destinație deja existentă. Nu descarcă pachete. Fișierele V3, inclusiv `unity/Prepare.ps1`, rămân intacte.

În Unity Hub se adaugă **directorul nou**. Pentru licență, instalare, pachete și comanda **MIEZ → Build preview scene**, se aplică pașii 2–6 din [ghidul atelierului](../unity/README.md). Proiectul copiază [versiunea Editorului](../unity/ProjectSettings/ProjectVersion.txt) și [manifestul](../unity/Packages/manifest.json) cu URP 17.0.4 și glTFast 6.14.1. [Evaluarea V3](TOOLS_V3.md) include sursele pachetelor și licențele. Verifică eligibilitatea și actualizările de securitate ale Editorului înaintea instalării.

**Verificat în Cloud** — PowerShell 7.7.1 pe Linux a validat cele două GLB și a creat proiectul într-un director temporar. Am comparat ambele copii octet cu octet, am verificat refuzul suprascrierii și am repetat proba cu animația `cheer` redenumită într-o copie de test. Scriptul a respins copia înainte să creeze proiectul. Unity Editor lipsește din mediu. Rezolvarea pachetelor, compilarea C#, importul efectiv, rularea pe Windows și pe dispozitive rămân neverificate.

## Ce se transferă și ce trebuie verificat în Editor

| Element V4 | Ce conține proba | Prima verificare utilă |
|---|---|---|
| Brutărie | Geometria și materialele din `bakery.glb` | Compară mozaicul, lemnul, piatra și etichetele la distanță și în mișcare. Verifică planele camerei, umbrele la rotire și transparența vitrinei. |
| Personaj | Scheletul, toate piesele de costum și toate clipurile GLB | [Controlerul păstrat](../unity/Assets/Scripts/MiezCamera.cs) expune șapte animații pe tastele 1–7. Inspectează separat `talk`, `cheer` și `look` în importator. Verifică tălpile și orientarea mâinilor. |
| Variante și accesorii | [Scena demonstrativă](../unity/Assets/Editor/MiezSetup.cs) ascunde doar piesa `Bun` | Părul și hainele se pot suprapune. Aplică selecția din [pose.ts](../src/v4/pose.ts) înaintea comparației. Pentru brutar, dintre accesoriile opționale se păstrează `Locks`, `Beard` și `Watch`. Produsele ținute în mână se generează în [actors.ts](../src/v4/actors.ts). |
| Cartier și atmosferă | Web-ul construiește magazinele, traficul, mobilierul și lumina în timpul rulării | Etapa următoare ar cere module Unity separate și materiale calibrate. Pentru o hartă ARM, canalul roșu conține ocluzia, verdele rugozitatea și albastrul metalicitatea. Pentru URP Lit, convertește rugozitatea în netezime prin `1 − rugozitate` și rearanjează canalele potrivit shaderului ales. |
| Joc și salvări | Simularea, navigația, UI și sunetul rulează în clientul web | Orice portare are nevoie de verificări de paritate înainte să poată înlocui clientul web. |

## Criterii pentru următoarea decizie

1. **Comparabilitate vizuală.** Capturează din același unghi interiorul aglomerat, traversarea cu trafic și cafeneaua seara. Compară scala, contactul tălpilor, lizibilitatea semnelor și stabilitatea umbrelor. O scenă Unity cu un singur brutar poate valida importul, dar subestimează costul cartierului.
2. **Performanță pe hardware real.** Înregistrează pe același telefon, la rezoluții echivalente, mediana și percentila 95 a timpilor de cadru, memoria și degradarea după 15 minute. Bugetele de referință sunt 16,7 ms pentru 60 FPS și 33,3 ms pentru 30 FPS. Verifică atingerea, reluarea după fundal și rotația. Dacă blocajul provine din geometrie sau texturi, optimizarea surselor comune ajută ambele versiuni.
3. **Paritate economică.** Înaintea unei dublări a logicii în C#, folosește [simularea V4](../src/v4/business.ts) și [testele economice](../tests/business4.test.ts) ca referință. Repetă o zi de 180 de secunde în pași de 0,1 s, cu schimb de tură, contract expres, cafenea închiriată și reaprovizionare. Compară după fiecare comandă soldul, stocurile, clienții, salariile, reputația și cele două stări ale generatorului pseudoaleator. Păstrează aritmetica pe 32 de biți fără semn, ordinea operațiilor și rotunjirea JavaScript. Reia o copie a salvării V4 la mijlocul zilei și compară din nou rezultatele la 30 și la 60 FPS.
4. **Costul distribuției.** Windows permite proba în Editor și, cu modulele SDK, NDK și OpenJDK, testarea Android. iPhone și iPad pot rula acum versiunea web în Safari prin HTTPS. O aplicație iOS semnată necesită acces ulterior la macOS cu Xcode și identitatea Apple adecvată. Nu s-a activat niciun serviciu plătit.

Dacă ambele variante respectă bugetul de cadre și oferă aceleași interacțiuni, menținerea unui singur client reduce costul actualizărilor pentru un fondator solo. Un avantaj măsurabil pe dispozitive sau o cerință concretă de distribuție nativă justifică reevaluarea.
