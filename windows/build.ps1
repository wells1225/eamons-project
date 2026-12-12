param([switch]$Verify)

$ErrorActionPreference = 'Stop'
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path -LiteralPath $compiler)) {
    throw "The 64-bit .NET Framework compiler was not found at $compiler."
}

$root = Split-Path -Parent $PSScriptRoot
$dist = Join-Path $root 'dist'
[void][IO.Directory]::CreateDirectory($dist)
$exe = Join-Path $dist 'EamonsCipherLab.exe'
$files = @(
    'index.html', 'styles.css', 'lab.js',
    'lessons/diffie-hellman.js', 'lessons/rsa.js',
    'lessons/ecc.js', 'lessons/curve-view.js',
    'assets/icon.svg', 'assets/alice.svg', 'assets/bob.svg'
)
$resources = foreach ($name in $files) {
    $path = Join-Path $root $name
    "/resource:$path,$name"
}
& $compiler /nologo /target:winexe /optimize+ /reference:System.Windows.Forms.dll "/out:$exe" @resources (Join-Path $PSScriptRoot 'Launcher.cs')
if ($LASTEXITCODE -ne 0) { throw "Compilation failed with exit code $LASTEXITCODE." }
Write-Output "Built $exe"

if ($Verify) {
    $page = (& $exe --smoke-test | Out-String).Trim()
    if ($LASTEXITCODE -ne 0 -or -not $page -or -not (Test-Path -LiteralPath $page -PathType Leaf)) {
        throw 'The launcher did not extract the offline lab.'
    }
    $folder = Split-Path -Parent $page
    foreach ($name in $files) {
        $original = Get-FileHash -LiteralPath (Join-Path $root $name) -Algorithm SHA256
        $copy = Get-FileHash -LiteralPath (Join-Path $folder $name) -Algorithm SHA256
        if ($original.Hash -ne $copy.Hash) { throw "Extracted file differs: $name" }
    }
    Write-Output "Verified all $($files.Count) files in $folder"
}
