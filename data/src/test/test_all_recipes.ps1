$sw = [System.Diagnostics.Stopwatch]::StartNew()
$res = Invoke-RestMethod -Uri 'http://localhost:8080/api/recipes'
$sw.Stop()
Write-Host "Total recetas: $($res.Count)"
Write-Host "Tiempo transcurrido: $($sw.ElapsedMilliseconds) ms"
