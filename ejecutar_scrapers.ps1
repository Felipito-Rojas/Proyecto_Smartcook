# ==============================================================================
# Script ejecutable PowerShell para los Scrapers de Recetas (JSON + CSV)
# ==============================================================================
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ScriptDir

$PythonExe = Join-Path $ScriptDir "env_ia\Scripts\python.exe"
if (-not (Test-Path $PythonExe)) {
    $PythonExe = "python"
}

if ($args.Count -gt 0) {
    & $PythonExe (Join-Path $ScriptDir "ejecutar_scrapers.py") $args
} else {
    & $PythonExe (Join-Path $ScriptDir "ejecutar_scrapers.py")
}
