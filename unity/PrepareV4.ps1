[CmdletBinding()]
param(
    [switch]$CheckOnly,
    [string]$Destination = (Join-Path $HOME "Miez-Unity-V4")
)
Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path (Join-Path $root "public") "v4"
$models = @("bakery.glb", "human.glb")

# Check both inputs before touching either generated copy. A Git LFS pointer fails this check.
foreach ($name in $models) {
    $model = Join-Path $source $name
    $data = [System.IO.File]::ReadAllBytes($model)
    if (($data.Length -lt 20) -or
        ([System.Text.Encoding]::ASCII.GetString($data, 0, 4) -ne "glTF") -or
        ([System.BitConverter]::ToUInt32($data, 4) -ne 2) -or
        ([System.BitConverter]::ToUInt32($data, 8) -ne $data.Length) -or
        ([System.Text.Encoding]::ASCII.GetString($data, 16, 4) -ne "JSON")) {
        throw "Fisier GLB 2 invalid: $model"
    }
    $jsonSize = [System.BitConverter]::ToUInt32($data, 12)
    $gltf = [System.Text.Encoding]::UTF8.GetString($data, 20, $jsonSize) | ConvertFrom-Json
    if ($gltf.meshes.Count -lt 1) { throw "Lipsesc modelele: $model" }
    if ($name -eq "human.glb") {
        if ($gltf.skins[0].joints.Count -ne 18) { throw "Schelet incompatibil cu V4." }
        $jointNames = foreach ($index in $gltf.skins[0].joints) { $gltf.nodes[$index].name }
        foreach ($joint in @("GripL", "GripR", "FootL", "FootR")) {
            if ($jointNames -cnotcontains $joint) { throw "Lipseste articulatia $joint" }
        }
        foreach ($clip in @("idle", "walk", "run", "mix", "bake", "serve", "turn", "talk", "cheer", "look")) {
            if ($gltf.animations.name -cnotcontains $clip) { throw "Lipseste animatia $clip" }
        }
    } else {
        foreach ($texture in @("mosaic", "stone", "oak", "sky", "labels", "crust")) {
            if ($gltf.images.name -cnotcontains $texture) { throw "Lipseste textura $texture" }
        }
    }
    Write-Output "$name OK ($($data.Length) bytes)"
}

if ($CheckOnly) { return }

# The existing preview expects Assets/Models. Stage it outside the V3 project,
# without copying any generated scenes, local packages or Library caches.
if (Test-Path -LiteralPath $Destination) {
    throw "Destinatia exista deja. Alege un director nou cu -Destination."
}
$project = New-Item -Path $Destination -ItemType Directory
$files = @(
    "ProjectSettings/ProjectVersion.txt", "Packages/manifest.json",
    "Assets/Editor.meta", "Assets/Editor/MiezSetup.cs", "Assets/Editor/MiezSetup.cs.meta",
    "Assets/Scripts.meta", "Assets/Scripts/MiezCamera.cs", "Assets/Scripts/MiezCamera.cs.meta"
)
foreach ($relative in $files) {
    $copy = Join-Path $project.FullName $relative
    [System.IO.Directory]::CreateDirectory((Split-Path -Parent $copy)) | Out-Null
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $relative) -Destination $copy
}
$target = Join-Path $project.FullName "Assets/Models"
[System.IO.Directory]::CreateDirectory($target) | Out-Null
foreach ($name in $models) {
    $model = Join-Path $source $name
    $copy = Join-Path $target $name
    Copy-Item -LiteralPath $model -Destination $copy
    if ((Get-FileHash -LiteralPath $model).Hash -ne (Get-FileHash -LiteralPath $copy).Hash) {
        throw "Copie incompleta: $copy"
    }
}
Write-Output "Proiect de proba V4. Unity Hub > Add > $($project.FullName)"
