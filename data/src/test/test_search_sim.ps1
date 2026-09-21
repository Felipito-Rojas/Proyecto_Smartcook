$recipes = Invoke-RestMethod -Uri 'http://localhost:8080/api/recipes'
Write-Host "Total recetas cargadas: $($recipes.Count)"

function Normalize-Text($str) {
    if (-not $str) { return "" }
    $normalized = $str.Normalize([System.Text.NormalizationForm]::FormD)
    $sb = New-Object System.Text.StringBuilder
    foreach ($c in $normalized.ToCharArray()) {
        if ([System.Globalization.CharUnicodeInfo]::GetUnicodeCategory($c) -ne [System.Globalization.UnicodeCategory]::NonSpacingMark) {
            [void]$sb.Append($c)
        }
    }
    return $sb.ToString().ToLower().Trim()
}

$queries = @("guiso", "porotos", "tacos", "limon", "pollo", "empanada", "brownie", "arroz")

foreach ($q in $queries) {
    $normQ = Normalize-Text $q
    $matches = $recipes | Where-Object {
        $titleNorm = Normalize-Text $_.title
        $ingMatch = ($_.ingredients | ForEach-Object { Normalize-Text $_ }) -match $normQ
        $titleNorm.Contains($normQ) -or ($ingMatch.Count -gt 0)
    }
    Write-Host "Busqueda '$q' -> Encontradas: $($matches.Count) recetas (Ejemplo: $($matches[0].title))"
}

Write-Host ""
Write-Host "Filtro Facil (1-4 pasos):"
$faciles = $recipes | Where-Object { $_.instructions.Count -le 4 }
Write-Host "  Total: $($faciles.Count) recetas faciles"

Write-Host "Filtro Media (5-7 pasos):"
$medias = $recipes | Where-Object { $_.instructions.Count -ge 5 -and $_.instructions.Count -le 7 }
Write-Host "  Total: $($medias.Count) recetas medias"

Write-Host "Filtro Dificil (8+ pasos):"
$dificiles = $recipes | Where-Object { $_.instructions.Count -ge 8 }
Write-Host "  Total: $($dificiles.Count) recetas dificiles"
