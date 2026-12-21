param(
  [string]$Editor = 'C:\Program Files\Unity\Hub\Editor\6000.3.31f1\Editor\Unity.exe',
  [switch]$Android
)
$ErrorActionPreference = 'Stop'
if (!(Test-Path -LiteralPath $Editor -PathType Leaf)) { throw "Instalează Unity prin Hub sau specifică -Editor." }
$method = if ($Android) { 'Android' } else { 'Prepare' }
$marker = if ($Android) { 'MIEZ_APK_READY' } else { 'MIEZ_SCENE_READY' }
New-Item -ItemType Directory -Force -Path "$PSScriptRoot\Logs" | Out-Null
$log = "$PSScriptRoot\Logs\$method-$PID.log"
$argsUnity = "-batchmode -nographics -quit -projectPath `"$PSScriptRoot`" -buildTarget Android -executeMethod Miez.Editor.MiezBuild.$method -logFile `"$log`""
$p = Start-Process -FilePath $Editor -ArgumentList $argsUnity -Wait -PassThru
if ($p.ExitCode -ne 0 -or !(Select-String -LiteralPath $log -SimpleMatch $marker -Quiet)) { throw "Unity a eșuat. Consultă $log" }
Write-Output "$marker $log"
