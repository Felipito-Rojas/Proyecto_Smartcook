$res = Invoke-RestMethod -Uri 'http://localhost:8080/api/recipes/browse?offset=0&limit=40'
Write-Host "Recetas devueltas: $($res.recipes.Count)"
$r1 = $res.recipes[0]
Write-Host "Titulo: $($r1.title)"
Write-Host "Difficulty: $($r1.difficulty)"
Write-Host "Steps: $($r1.instructions.Count)"
Write-Host "ImageUrl: $($r1.imageUrl)"
Write-Host "Total: $($res.total)"
Write-Host "HasMore: $($res.hasMore)"
