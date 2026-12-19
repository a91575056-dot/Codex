[CmdletBinding()]
param([switch]$CheckOnly)
Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path (Join-Path $root "public") "v3"
$target = Join-Path (Join-Path $PSScriptRoot "Assets") "Models"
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
        if ($gltf.skins.Count -lt 1) { throw "Lipseste scheletul." }
        foreach ($clip in @("idle", "walk", "run", "mix", "bake", "serve", "turn")) {
            if ($gltf.animations.name -notcontains $clip) { throw "Lipseste animatia $clip" }
        }
    }
    Write-Output "$name OK ($($data.Length) bytes)"
}

if (-not $CheckOnly) {
    [System.IO.Directory]::CreateDirectory($target) | Out-Null
    foreach ($name in $models) {
        $model = Join-Path $source $name
        $copy = Join-Path $target $name
        Copy-Item -LiteralPath $model -Destination $copy
        if ((Get-FileHash -LiteralPath $model).Hash -ne (Get-FileHash -LiteralPath $copy).Hash) {
            throw "Copie incompleta: $copy"
        }
    }
    Write-Output "GLB pregatite in $target. Unity Hub > Add > $PSScriptRoot"
}
