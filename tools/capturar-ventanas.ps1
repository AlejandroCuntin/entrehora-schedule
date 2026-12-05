# Genera las capturas de demo de Entrehora en capturas/.
# Uso:  npm run capturas    (o)    powershell -ExecutionPolicy Bypass -File tools\capturar-ventanas.ps1
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$electron = Join-Path $root 'node_modules\electron\dist\electron.exe'
$harness = Join-Path $root 'tools\capturar-ventanas.mjs'
$resources = Join-Path $root 'node_modules\electron\dist\resources'
$appDir = Join-Path $resources 'app'
$bridgeDir = Join-Path $resources 'app.__bridge'
$outLog = Join-Path $env:TEMP 'entrehora-capturas-out.txt'
$errLog = Join-Path $env:TEMP 'entrehora-capturas-err.txt'

if (-not (Test-Path $electron)) { throw "No se encontró Electron en $electron" }

# Este paquete de Electron trae una app empaquetada en resources\app que tiene
# prioridad sobre el script que le pasamos por línea de comandos. La apartamos
# mientras dura la captura y la devolvemos siempre al terminar.
$renamed = $false
try {
  if (Test-Path $appDir) {
    Rename-Item -LiteralPath $appDir -NewName 'app.__bridge'
    $renamed = $true
  }

  $proc = Start-Process -FilePath $electron -ArgumentList "`"$harness`"" -PassThru -Wait `
    -RedirectStandardOutput $outLog -RedirectStandardError $errLog
  $code = $proc.ExitCode
}
finally {
  if ($renamed -and (Test-Path $bridgeDir)) {
    Rename-Item -LiteralPath $bridgeDir -NewName 'app'
  }
}

if (Test-Path $outLog) { Get-Content $outLog }
if (Test-Path $errLog) { Get-Content $errLog }

if ($code -ne 0) { exit $code }
Write-Host "Capturas listas en $root\capturas" -ForegroundColor Green
