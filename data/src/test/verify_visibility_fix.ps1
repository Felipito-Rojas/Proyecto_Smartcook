$css = (Invoke-WebRequest -Uri 'http://localhost:8080/css/styles.css' -UseBasicParsing).Content
if ($css -like "*@keyframes cardFadeIn*") {
    Write-Host "[OK] CSS contiene @keyframes cardFadeIn"
} else {
    Write-Host "[FAIL] Falta @keyframes cardFadeIn"
}

if ($css -like "*empty-results-box*") {
    Write-Host "[OK] CSS contiene .empty-results-box"
}

$js = (Invoke-WebRequest -Uri 'http://localhost:8080/js/app.js' -UseBasicParsing).Content
if ($js -like "*normalizeText*") {
    Write-Host "[OK] JS contiene normalizeText para busqueda tolerante"
}
if ($js -like "*loadRecipesCatalog*") {
    Write-Host "[OK] JS contiene loadRecipesCatalog rapido"
}

$recipes = Invoke-RestMethod -Uri 'http://localhost:8080/api/recipes'
Write-Host "Total recetas desde /api/recipes: $($recipes.Count)"
Write-Host "Primera receta: $($recipes[0].title) | Dificultad: $($recipes[0].difficulty)"
