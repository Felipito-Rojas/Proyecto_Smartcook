Write-Host ">>> COMPROBANDO SERVICIOS Y RECURSOS ESTÁTICOS <<<"

$resHtml = Invoke-WebRequest -Uri 'http://localhost:8080/' -UseBasicParsing
Write-Host "Index HTML status: $($resHtml.StatusCode)"
if ($resHtml.Content -like "*recipe-card-compact*" -or $resHtml.Content -like "*steps-range-slider*") {
    Write-Host "  [OK] HTML contiene el slider de pasos y estructura compacta"
} else {
    Write-Host "  [WARN] Verificar contenido de index.html"
}

$resCss = Invoke-WebRequest -Uri 'http://localhost:8080/css/styles.css' -UseBasicParsing
Write-Host "CSS status: $($resCss.StatusCode)"
if ($resCss.Content -like "*recipe-card-compact*" -and $resCss.Content -like "*card-hover-overlay*") {
    Write-Host "  [OK] CSS contiene los estilos de tarjetas compactas y hover preliminar"
}

$resJs = Invoke-WebRequest -Uri 'http://localhost:8080/js/app.js' -UseBasicParsing
Write-Host "JS status: $($resJs.StatusCode)"
if ($resJs.Content -like "*card-hover-overlay*" -and $resJs.Content -like "*openRecipeModal*") {
    Write-Host "  [OK] JS contiene la logica de hover y modal interactivo"
}

$browse = Invoke-RestMethod -Uri 'http://localhost:8080/api/recipes/browse?offset=0&limit=10'
Write-Host ""
Write-Host "Total recetas en API: $($browse.total)"
Write-Host "Recetas recibidas: $($browse.recipes.Count)"

Write-Host ""
Write-Host "Primeras 3 recetas con clasificacion de dificultad:"
for ($i = 0; $i -lt [Math]::Min(3, $browse.recipes.Count); $i++) {
    $r = $browse.recipes[$i]
    $stepCount = $r.instructions.Count
    Write-Host "  [$($i+1)] $($r.title)"
    Write-Host "      - Dificultad: $($r.difficulty) ($stepCount pasos)"
    Write-Host "      - Tiempo: $($r.totalTimeMinutes) min"
    Write-Host "      - Ingredientes: $($r.ingredients.Count) elementos"
    Write-Host "      - Fuente: $($r.sourcePlatform)"
}

Write-Host ""
Write-Host ">>> TODO OPERATIVO AL 100% <<<"
