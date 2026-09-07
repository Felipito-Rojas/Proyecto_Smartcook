$content = [System.IO.File]::ReadAllText("c:\Users\mo0od\OneDrive\Desktop\pruebas_web_scraping\js\app.js", [System.Text.Encoding]::UTF8)

$newRunOpt = @"
  async runOptimization() {
    const grid = document.getElementById('recipes-grid-container');
    const countText = document.getElementById('results-count-text');

    try {
      const res = await fetch('scraping_recetas/dereyes_recetas_normalizadas.json');
      const data = await res.json();
      
      let filteredData = data;
      // Search logic
      if (this.state.existingIngredients && this.state.existingIngredients.length > 0) {
        const searchTerms = this.state.existingIngredients.map(i => i.toLowerCase().trim());
        filteredData = data.filter(recipe => {
            let recipeTerms = [];
            recipe.ingredientes.forEach(ing => {
                recipeTerms = recipeTerms.concat(ing.normalizado);
            });
            // Match if all search terms are found
            return searchTerms.every(term => 
                recipeTerms.some(rt => rt.includes(term) || term.includes(rt))
            );
        });
      }

      this.state.lastOptimizationResults = filteredData;
      countText.textContent = \`\${filteredData.length} recetas cargadas\`;
      this.renderRecipesGrid(filteredData);
    } catch (err) {
      console.error('Error al cargar recetas:', err);
      grid.innerHTML = '<p style="color: var(--accent-rose); grid-column: 1/-1;">Error al cargar dereyes_recetas_normalizadas.json.</p>';
    }
  },

  renderRecipesGrid(results) {
    const grid = document.getElementById('recipes-grid-container');
    grid.innerHTML = '';

    if (!results || results.length === 0) {
      grid.innerHTML = \`
        <div style="grid-column: 1/-1; text-align: center; padding: 3rem 1rem; color: var(--text-muted);">
          <span style="font-size: 3rem; display: block; margin-bottom: 0.5rem;">🔍</span>
          <h3>No se encontraron recetas</h3>
          <p style="font-size: 0.9rem; margin-top: 0.4rem;">Prueba con otros ingredientes.</p>
        </div>
      \`;
      return;
    }

    results.forEach(recipe => {
      const card = document.createElement('div');
      card.className = 'recipe-card';
      card.innerHTML = \`
        <div class="recipe-card-body" style="padding: 1.5rem;">
          <h3 class="recipe-title" style="margin-bottom: 1rem;">\${recipe.nombre}</h3>
          <div class="recipe-meta-row" style="margin-bottom: 1.5rem; justify-content: flex-start; gap: 1rem;">
            <span class="recipe-meta-item">⏱️ \${recipe.tiempo_receta} min</span>
            <span class="recipe-meta-item">👥 \${recipe.porciones} porc.</span>
            <span class="recipe-meta-item">🔥 \${recipe.dificultad}</span>
          </div>
          <div class="recipe-card-footer">
            <button class="btn-recipe-details" style="width: 100%;">
              📖 Ver Instrucciones & Pasos
            </button>
          </div>
        </div>
      \`;

      card.querySelector('.btn-recipe-details').addEventListener('click', () => {
        this.openRecipeModal(recipe);
      });

      grid.appendChild(card);
    });
  },

  openRecipeModal(recipe) {
    const modal = document.getElementById('recipe-modal');
    const title = document.getElementById('modal-recipe-title');
    const body = document.getElementById('recipe-modal-body');

    title.textContent = recipe.nombre;

    const stepsHtml = (recipe.preparacion || []).map((step, idx) => \`
      <li style="margin-bottom: 0.8rem; line-height: 1.4;">
        <strong>\${idx + 1}.</strong> \${step}
      </li>
    \`).join('');

    const ingredientsHtml = (recipe.ingredientes || []).map(ing => \`
      <li style="margin-bottom: 0.4rem; font-size: 0.88rem;">
        • \${ing.original}
      </li>
    \`).join('');

    body.innerHTML = \`
      <div style="margin-bottom: 1.2rem;">
        <p style="color: var(--text-muted); font-size: 0.95rem; margin-bottom: 1rem;">\${recipe.descripcion || ''}</p>
        
        <div style="display: flex; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.2rem; background: rgba(0,0,0,0.3); padding: 0.8rem; border-radius: var(--radius-md);">
          <div>⏱️ <strong>Tiempo:</strong> \${recipe.tiempo_receta} min</div>
          <div>👥 <strong>Porciones:</strong> \${recipe.porciones}</div>
          <div>🔥 <strong>Dificultad:</strong> \${recipe.dificultad}</div>
        </div>

        <h4 style="margin-bottom: 0.6rem; color: #fff;">📋 INGREDIENTES</h4>
        <ul style="list-style: none; margin-bottom: 1.5rem; background: rgba(0,0,0,0.25); padding: 1rem; border-radius: var(--radius-md);">
          \${ingredientsHtml}
        </ul>

        <h4 style="margin-bottom: 0.6rem; color: #fff;">👨‍🍳 PREPARACIÓN</h4>
        <ul style="list-style: none; padding-left: 0; color: #e2e8f0; margin-bottom: 1.5rem;">
          \${stepsHtml}
        </ul>
      </div>
    \`;

    modal.classList.add('open');
  },
"@

$startIdx = $content.IndexOf("  async runOptimization()")
$endIdx = $content.IndexOf("  async autoSaveInventory()")

$newContent = $content.Substring(0, $startIdx) + $newRunOpt + "`n" + $content.Substring($endIdx)
[System.IO.File]::WriteAllText("c:\Users\mo0od\OneDrive\Desktop\pruebas_web_scraping\js\app.js", $newContent, [System.Text.Encoding]::UTF8)
