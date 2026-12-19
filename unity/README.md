# MIEZ · atelier de verificare în Unity 6 pe Windows

Acest proiect verifică transferul **interiorului, personajului și animațiilor** din Blender în URP. Comanda din Editor pregătește scena și camera. Simulatorul economic, cartierul, personalul autonom, salvările și comenzile de producție sunt în proiectul web de la rădăcină. Ele necesită o portare separată în C#.

## Pornire pe Windows

1. Descarcă ramura V3 completă, inclusiv `public/v3/bakery.glb` și `public/v3/human.glb`. Deschide PowerShell în rădăcina repository-ului. Cu Editorul închis, rulează comenzile următoare.

   ```powershell
   .\unity\Prepare.ps1 -CheckOnly
   .\unity\Prepare.ps1
   ```

   Prima comandă verifică structura GLB 2, prezența geometriei, a scheletului și a celor șapte animații. A doua reface copiile din `unity/Assets/Models` și le verifică amprentele. Editează sursele, deoarece copiile sunt înlocuite la fiecare rulare. Scriptul lucrează local, fără descărcări. Dacă politica Windows refuză rularea fișierului, verifică întâi sursa și folosește politica de execuție aprobată pe calculatorul tău.

2. În [Unity Hub](https://unity.com/download) folosește o licență la care ești eligibil. Verifică [condițiile Unity Personal](https://unity.com/products/unity-personal) înainte de activare. Alege **Installs → Install Editor** sau [arhiva Unity](https://unity.com/releases/editor/archive) și instalează **6000.0.75f1**. Proba în Editor nu cere modulele mobile.
3. În **Projects → Add → Add project from disk**, alege folderul `unity` din repository. Așteaptă descărcarea pachetelor URP 17.0.4 și glTFast 6.14.1 din registrul Unity. Verifică în Package Manager dacă ambele s-au rezolvat, apoi verifică eventualele erori în Console. Dă prioritate patch-urilor de securitate recomandate de Unity. O actualizare la altă serie necesită reverificarea manifestului.
4. În **Edit → Project Settings → Player → Other Settings → Active Input Handling** folosește **Input Manager (Old)** sau **Both** pentru controlerul de probă. Dacă ai schimbat opțiunea, redeschide Editorul când ți se cere.
5. Rulează **MIEZ → Build preview scene**. Editorul creează resursele URP, reimportă modelele, pregătește controlerul Mecanim, camera și lumina și deschide scena în `Assets/MiezGenerated/`. Scena nouă devine prima în lista de scene a proiectului. La repetare se păstrează scenele anterioare. Mesajul de succes din Console începe cu `MIEZ preview ready`.
6. Apasă **Play**, apoi selectează fereastra **Game**. Trage cu butonul stâng pentru rotire, folosește rotița pentru apropiere. Pe ecran tactil, trage cu un deget și apropie sau depărtează două degete. Tasta **F** schimbă ținta de redare între 30 și 60 cadre/s. În Editor, planificarea efectivă depinde de platformă.

| Tastă | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| Animație locală | Repaus | Mers | Alergare | Frământare | Coacere | Servire | Întoarcere |

Dacă un model este roz, verifică URP și Shader Graph în Package Manager și rulează comanda din nou. Dacă lipsește o animație, verifică în inspectorul fișierului `human.glb` că glTFast a selectat **Mecanim**, apoi verifică numele clipurilor cu `-CheckOnly`. Pilotul folosește materialele din GLB. Texturile și mediul aplicate suplimentar de randorul web trebuie calibrate în Unity, în special conversia canalelor de rugozitate și ocluzie.

## Rulare opțională în lot

După activarea licenței, rezolvarea pachetelor și pregătirea modelelor, închide Editorul. Din rădăcina repository-ului, cu calea implicită de instalare pe Windows, rulează în PowerShell.

```powershell
$editor = "C:\Program Files\Unity\Hub\Editor\6000.0.75f1\Editor\Unity.exe"
$project = (Resolve-Path ".\unity").Path
$log = Join-Path $project "MiezPreview.log"
$arguments = "-batchmode -quit -projectPath `"$project`" -executeMethod Miez.Editor.MiezSetup.BuildPreview -logFile `"$log`""
$run = Start-Process -FilePath $editor -ArgumentList $arguments -PassThru -Wait
if ($run.ExitCode -ne 0 -or -not (Select-String -Path $log -Pattern "MIEZ preview ready" -Quiet)) {
    throw "Verifică jurnalul $log"
}
```

## Înainte de o versiune nativă

- Pentru Android, adaugă în Hub modulul Android Build Support cu SDK, NDK și OpenJDK. În **File → Build Profiles**, creează un profil Android și testează pe dispozitiv. Verifică separat materialele după eliminarea variantelor de shader nefolosite.
- Pentru iOS, modulul iOS Build Support permite pregătirea proiectului Xcode. Compilarea finală, semnarea și instalarea cer un mediu macOS cu Xcode și identitate Apple potrivită. Un Mac local sau o soluție la distanță autorizată rămâne necesară pentru această etapă. Nu a fost activat un serviciu de build.
- Următoarea etapă de portare este reproducerea în C# a unei sesiuni economice deterministe cu aceleași comenzi și rezultate ca în TypeScript. Vezi [evaluarea instrumentelor](../docs/TOOLS_V3.md).

**Limita verificărilor.** În Cloud, PowerShell 7.7.1 pe Linux a validat ambele modele și a copiat fișiere identice într-un director temporar. Un GLB deteriorat a fost respins. Am verificat sintaxa C# și PowerShell cu Tree-sitter, manifestul JSON și semnăturile API relevante din surse. Unity Editor lipsește. Compilarea C#, rezolvarea UPM, rularea scenei în Editor și exporturile native rămân de testat pe Windows.
