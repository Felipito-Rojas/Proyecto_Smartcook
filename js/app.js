/**
 * =========================================================================
 * SMARTCOOKIA - APLICACIÓN PRINCIPAL (OPTIMIZADOR Y DUAL GRID UI)
 * =========================================================================
 */

const AppModule = {
  state: {
    existingIngredients: [],
    potentialIngredients: [],
    categoryFilter: 'TODAS',
    matchMode: 'ALL',
    maxTotalMinutes: 0,
    difficulty: 'TODAS',
    sortBy: 'BEST_MATCH',
    allIngredientsMaster: [],
    lastOptimizationResults: [],
    // Nuevas variables para el sidebar
    currentTargetGrid: 'existing', // 'existing' o 'potential'
    categoryData: {
      'Proteínas': ['Pollo', 'Vacuno', 'Cerdo', 'Salmón', 'Atún', 'Tofu', 'Pavo', 'Huevos'],
      'Verduras': ['Tomate', 'Lechuga', 'Cebolla', 'Zanahoria', 'Espinaca', 'Brócoli', 'Papa / Patata', 'Ajo'],
      'Frutas': ['Manzana', 'Plátano', 'Naranja', 'Limón', 'Fresa', 'Aguacate / Palta'],
      'Cereales': ['Arroz', 'Avena', 'Trigo', 'Maíz', 'Quinoa', 'Pasta / Espagueti'],
      'Lácteos': ['Leche', 'Queso Mozzarella', 'Queso Parmesano', 'Yogur', 'Mantequilla'],
      'Frutos secos y semillas': ['Almendras', 'Nueces', 'Chía', 'Semillas de Girasol', 'Cacahuetes'],
      'Hierbas y especias': ['Albahaca', 'Orégano', 'Cilantro', 'Perejil', 'Pimienta'],
      'Condimentos, salsas y grasas': ['Aceite de Oliva', 'Sal', 'Mayonesa', 'Mostaza', 'Salsa de Soja']
    }
  },

  async init() {
    AuthModule.init();
    ScraperModule.init();
    this.bindEvents();
    await this.loadIngredientsMaster();
    this.renderAll();
  },

  bindEvents() {
    // Inputs y botones de Cuadrilla 1 (Existentes)
    const inputExist = document.getElementById('input-existing');
    const btnAddExist = document.getElementById('btn-add-existing');
    
    btnAddExist.addEventListener('click', () => {
      this.handleAddInput(inputExist, 'existing');
      this.openSidebar('existing');
    });
    inputExist.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.handleAddInput(inputExist, 'existing');
      }
    });

    // Inputs y botones de Cuadrilla 2 (Potenciales)
    const inputPot = document.getElementById('input-potential');
    const btnAddPot = document.getElementById('btn-add-potential');

    btnAddPot.addEventListener('click', () => {
      this.handleAddInput(inputPot, 'potential');
      this.openSidebar('potential');
    });
    inputPot.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.handleAddInput(inputPot, 'potential');
      }
    });

    // Eventos del Sidebar de Categorías
    document.getElementById('btn-close-sidebar').addEventListener('click', () => this.closeSidebar());
    document.getElementById('btn-back-categories').addEventListener('click', () => this.showCategoryList());

    const catSelectBtns = document.querySelectorAll('.btn-category-select');
    catSelectBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const catName = btn.getAttribute('data-type');
        this.showCategoryIngredients(catName);
      });
    });

    // Soporte para la tecla 'Escape' en el menú lateral
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const layout = document.querySelector('.inventory-layout');
        // Solo actuar si el menú lateral está abierto
        if (layout && layout.classList.contains('sidebar-open')) {
          const categoryIngredientsView = document.getElementById('category-ingredients-view');
          
          // Si estamos viendo los ingredientes de una categoría específica
          if (categoryIngredientsView && categoryIngredientsView.style.display === 'block') {
            this.showCategoryList(); // Volver a las categorías
          } else {
            // Si estamos en la lista principal de categorías
            this.closeSidebar(); // Cerrar completamente el menú (Equivalente a la X)
          }
        }
      }
    });

    // Presets de despensa rápida
    document.getElementById('preset-pantry-basic').addEventListener('click', () => {
      this.applyPreset(['Huevos', 'Papa / Patata', 'Cebolla', 'Aceite de Oliva', 'Sal', 'Arroz'], ['Pechuga de Pollo', 'Tomate']);
    });

    document.getElementById('preset-mediterranean').addEventListener('click', () => {
      this.applyPreset(['Tomate', 'Queso Mozzarella', 'Albahaca', 'Aceite de Oliva', 'Sal', 'Ajo'], ['Pasta / Espagueti', 'Limón']);
    });

    document.getElementById('preset-fitness').addEventListener('click', () => {
      this.applyPreset(['Pechuga de Pollo', 'Brócoli', 'Huevos', 'Espinaca', 'Avena'], ['Salmón', 'Aguacate / Palta']);
    });

    document.getElementById('preset-clear-all').addEventListener('click', () => {
      this.state.existingIngredients = [];
      this.state.potentialIngredients = [];
      this.renderAll();
      this.showToast('Inventario limpiado', 'warning');
    });

    // Filtros por Categoría Culinaria
    const catChips = document.querySelectorAll('.btn-cat-chip');
    catChips.forEach(chip => {
      chip.addEventListener('click', () => {
        catChips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        this.state.categoryFilter = chip.getAttribute('data-category');
        this.runOptimization();
      });
    });

    // Modo de coincidencia
    const modeBtns = document.querySelectorAll('.mode-btn');
    modeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        modeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.state.matchMode = btn.getAttribute('data-mode');
        this.runOptimization();
      });
    });

    // Filtro por Tiempo Máximo
    document.getElementById('filter-max-time').addEventListener('change', (e) => {
      this.state.maxTotalMinutes = parseInt(e.target.value, 10);
      this.runOptimization();
    });

    // Filtro por Dificultad
    document.getElementById('filter-difficulty').addEventListener('change', (e) => {
      this.state.difficulty = e.target.value;
      this.runOptimization();
    });

    // Criterio de Orden
    document.getElementById('filter-sort-by').addEventListener('change', (e) => {
      this.state.sortBy = e.target.value;
      this.runOptimization();
    });

    // Modal de Receta
    const recipeModal = document.getElementById('recipe-modal');
    document.getElementById('btn-close-recipe').addEventListener('click', () => {
      recipeModal.classList.remove('open');
    });
    recipeModal.addEventListener('click', (e) => {
      if (e.target === recipeModal) recipeModal.classList.remove('open');
    });
  },

  openSidebar(targetGrid) {
    this.state.currentTargetGrid = targetGrid;
    const layout = document.querySelector('.inventory-layout');
    const sidebar = document.getElementById('inventory-sidebar');
    const desc = document.getElementById('category-menu-desc');
    
    desc.innerHTML = targetGrid === 'existing' 
      ? 'Añadiendo a: <strong style="color:#34d399">Existentes (🟢)</strong>' 
      : 'Añadiendo a: <strong style="color:#fbbf24">Potenciales (🟡)</strong>';
      
    layout.classList.add('sidebar-open');
    sidebar.style.display = 'flex';
    this.showCategoryList();
  },

  closeSidebar() {
    const layout = document.querySelector('.inventory-layout');
    const sidebar = document.getElementById('inventory-sidebar');
    layout.classList.remove('sidebar-open');
    setTimeout(() => { sidebar.style.display = 'none'; }, 300);
  },

  showCategoryList() {
    document.getElementById('category-main-view').style.display = 'block';
    document.getElementById('category-ingredients-view').style.display = 'none';
  },

  showCategoryIngredients(categoryName) {
    document.getElementById('category-main-view').style.display = 'none';
    document.getElementById('category-ingredients-view').style.display = 'block';
    document.getElementById('selected-category-title').textContent = categoryName;
    
    const container = document.getElementById('category-ingredients-list');
    container.innerHTML = '';
    
    const items = this.state.categoryData[categoryName] || [];
    items.forEach(ing => {
      const btn = document.createElement('button');
      btn.className = 'btn-cat-ingredient';
      btn.textContent = '+ ' + ing;
      btn.addEventListener('click', () => {
        this.addIngredient(ing, this.state.currentTargetGrid);
        this.showToast(`Se añadió ${ing} a ${this.state.currentTargetGrid === 'existing' ? 'Existentes' : 'Potenciales'}`);
      });
      container.appendChild(btn);
    });
  },

  async loadIngredientsMaster() {
    try {
      const res = await fetch('/api/ingredients');
      const data = await res.json();
      this.state.allIngredientsMaster = data || [];

      // Poblar datalist nativo
      const datalist = document.getElementById('ingredients-datalist');
      datalist.innerHTML = '';
      this.state.allIngredientsMaster.forEach(ing => {
        const opt = document.createElement('option');
        opt.value = ing.name;
        datalist.appendChild(opt);
      });

      // Renderizar catálogo rápido en las dos cuadrillas
      this.renderQuickCatalogClouds();

    } catch (err) {
      console.error('Error cargando catálogo de ingredientes:', err);
    }
  },

  renderQuickCatalogClouds() {
    const cloudExist = document.getElementById('quick-catalog-existing');
    const cloudPot = document.getElementById('quick-catalog-potential');
    cloudExist.innerHTML = '';
    cloudPot.innerHTML = '';

    // Tomar una selección de los más comunes
    this.state.allIngredientsMaster.slice(0, 30).forEach(ing => {
      // Botón para cuadrilla existentes
      const btnE = document.createElement('button');
      btnE.className = 'btn-catalog-item';
      btnE.innerHTML = `<span>${ing.icon || '🌱'}</span> <span>${ing.name}</span>`;
      btnE.addEventListener('click', () => this.addIngredient(ing.name, 'existing'));
      cloudExist.appendChild(btnE);

      // Botón para cuadrilla potenciales
      const btnP = document.createElement('button');
      btnP.className = 'btn-catalog-item';
      btnP.innerHTML = `<span>${ing.icon || '🌱'}</span> <span>${ing.name}</span>`;
      btnP.addEventListener('click', () => this.addIngredient(ing.name, 'potential'));
      cloudPot.appendChild(btnP);
    });
  },

  handleAddInput(inputElement, targetGrid) {
    const val = inputElement.value.trim();
    if (!val) return;
    this.addIngredient(val, targetGrid);
    inputElement.value = '';
    inputElement.focus();
  },

  addIngredient(name, targetGrid) {
    if (!name || !name.trim()) return;
    const clean = name.trim();

    if (targetGrid === 'existing') {
      if (this.state.existingIngredients.includes(clean)) {
        this.showToast(`"${clean}" ya está en tus ingredientes existentes`, 'warning');
        return;
      }
      // Si estaba en potenciales, removerlo de allí para mantener la cuadrilla única
      this.state.potentialIngredients = this.state.potentialIngredients.filter(i => i.toLowerCase() !== clean.toLowerCase());
      this.state.existingIngredients.push(clean);
    } else {
      if (this.state.potentialIngredients.includes(clean)) {
        this.showToast(`"${clean}" ya está en tus ingredientes potenciales`, 'warning');
        return;
      }
      // Si estaba en existentes, removerlo de allí
      this.state.existingIngredients = this.state.existingIngredients.filter(i => i.toLowerCase() !== clean.toLowerCase());
      this.state.potentialIngredients.push(clean);
    }

    this.renderAll();
    this.autoSaveInventory();
  },

  removeIngredient(index, targetGrid) {
    if (targetGrid === 'existing') {
      this.state.existingIngredients.splice(index, 1);
    } else {
      this.state.potentialIngredients.splice(index, 1);
    }
    this.renderAll();
    this.autoSaveInventory();
  },

  moveIngredient(index, fromGrid) {
    if (fromGrid === 'existing') {
      const [item] = this.state.existingIngredients.splice(index, 1);
      this.state.potentialIngredients.push(item);
    } else {
      const [item] = this.state.potentialIngredients.splice(index, 1);
      this.state.existingIngredients.push(item);
    }
    this.renderAll();
    this.autoSaveInventory();
  },

  applyPreset(existing, potential) {
    this.state.existingIngredients = [...existing];
    this.state.potentialIngredients = [...potential];
    this.renderAll();
    this.showToast('Despensa de ejemplo aplicada 🌟', 'success');
  },

  renderAll() {
    this.renderCuadrillas();
    this.runOptimization();
  },

  renderCuadrillas() {
    // 1. Renderizar Cuadrilla 1: Existentes
    const boxExist = document.getElementById('existing-chips-container');
    const badgeExist = document.getElementById('existing-count-badge');
    badgeExist.textContent = `${this.state.existingIngredients.length} ingredientes`;

    if (this.state.existingIngredients.length === 0) {
      boxExist.innerHTML = '<span class="empty-chip-msg">No hay ingredientes en despensa. Añade arriba o usa los accesos rápidos.</span>';
    } else {
      boxExist.innerHTML = '';
      this.state.existingIngredients.forEach((item, idx) => {
        const chip = document.createElement('div');
        chip.className = 'chip-tag chip-existing';
        chip.innerHTML = `
          <span>🟢</span>
          <span>${item}</span>
          <button class="chip-move" title="Mover a ingredientes potenciales">➡️</button>
          <button class="chip-remove" title="Eliminar">&times;</button>
        `;
        chip.querySelector('.chip-move').addEventListener('click', () => this.moveIngredient(idx, 'existing'));
        chip.querySelector('.chip-remove').addEventListener('click', () => this.removeIngredient(idx, 'existing'));
        boxExist.appendChild(chip);
      });
    }

    // 2. Renderizar Cuadrilla 2: Potenciales
    const boxPot = document.getElementById('potential-chips-container');
    const badgePot = document.getElementById('potential-count-badge');
    badgePot.textContent = `${this.state.potentialIngredients.length} potenciales`;

    if (this.state.potentialIngredients.length === 0) {
      boxPot.innerHTML = '<span class="empty-chip-msg">No hay ingredientes potenciales. Añade ingredientes que podrías comprar.</span>';
    } else {
      boxPot.innerHTML = '';
      this.state.potentialIngredients.forEach((item, idx) => {
        const chip = document.createElement('div');
        chip.className = 'chip-tag chip-potential';
        chip.innerHTML = `
          <span>🟡</span>
          <span>${item}</span>
          <button class="chip-move" title="Mover a ingredientes en despensa">⬅️</button>
          <button class="chip-remove" title="Eliminar">&times;</button>
        `;
        chip.querySelector('.chip-move').addEventListener('click', () => this.moveIngredient(idx, 'potential'));
        chip.querySelector('.chip-remove').addEventListener('click', () => this.removeIngredient(idx, 'potential'));
        boxPot.appendChild(chip);
      });
    }
  },

  async runOptimization() {
    const grid = document.getElementById('recipes-grid-container');
    const countText = document.getElementById('results-count-text');

    try {
      const res = await fetch('scraping_recetas/dereyes_recetas_normalizadas.json');
      const data = await res.json();
      
      let filteredData = data;
      // Search logic using normalizado
      if (this.state.existingIngredients && this.state.existingIngredients.length > 0) {
        const searchTerms = this.state.existingIngredients.map(i => i.toLowerCase().trim());
        filteredData = data.filter(recipe => {
            let recipeTerms = [];
            (recipe.ingredientes || []).forEach(ing => {
                if (ing.normalizado) {
                    recipeTerms = recipeTerms.concat(ing.normalizado);
                }
            });
            // Match if all search terms are found in the recipe's normalized terms
            return searchTerms.every(term => 
                recipeTerms.some(rt => rt.includes(term) || term.includes(rt))
            );
        });
      }

      this.state.lastOptimizationResults = filteredData;
      countText.textContent = `${filteredData.length} recetas cargadas`;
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
      grid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 3rem 1rem; color: var(--text-muted);">
          <span style="font-size: 3rem; display: block; margin-bottom: 0.5rem;">🔍</span>
          <h3>No se encontraron recetas</h3>
          <p style="font-size: 0.9rem; margin-top: 0.4rem;">Prueba con otros ingredientes.</p>
        </div>
      `;
      return;
    }

    results.forEach(recipe => {
      const card = document.createElement('div');
      card.className = 'recipe-card';
      
      // Get flattened list of normalized ingredients
      let normalizedIngs = [];
      (recipe.ingredientes || []).forEach(ing => {
          if (ing.normalizado) {
              normalizedIngs = normalizedIngs.concat(ing.normalizado);
          }
      });
      // Deduplicate
      normalizedIngs = [...new Set(normalizedIngs)];

      // Build chips HTML
      const chipsHtml = normalizedIngs.map(norm => 
          `<span class="status-chip status-matched">✓ ${norm}</span>`
      ).join('');

      card.innerHTML = `
        <div class="recipe-card-body" style="padding: 1.5rem;">
          <h3 class="recipe-title" style="margin-bottom: 1rem;">${recipe.nombre}</h3>
          
          <div class="recipe-meta-row" style="margin-bottom: 1.5rem; justify-content: flex-start; gap: 1rem;">
            <span class="recipe-meta-item">⏱️ ${recipe.tiempo_receta} min</span>
            <span class="recipe-meta-item">👥 ${recipe.porciones} porc.</span>
            <span class="recipe-meta-item">🔥 ${recipe.dificultad}</span>
          </div>

          <div class="ingredients-status-section" style="margin-bottom: 1.5rem;">
            <div class="ingredient-breakdown-title" style="margin-bottom: 0.5rem; font-size: 0.85rem; color: var(--text-muted); text-transform: uppercase;">
              Desglose:
            </div>
            <div class="ingredient-status-chips">
              ${chipsHtml}
            </div>
          </div>

          <div class="recipe-card-footer">
            <button class="btn-recipe-details" style="width: 100%;">
              📖 Ver Instrucciones & Pasos
            </button>
          </div>
        </div>
      `;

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

    const stepsHtml = (recipe.preparacion || []).map((step, idx) => `
      <li style="margin-bottom: 0.8rem; line-height: 1.4;">
        <strong>${idx + 1}.</strong> ${step}
      </li>
    `).join('');

    const ingredientsHtml = (recipe.ingredientes || []).map(ing => `
      <li style="margin-bottom: 0.4rem; font-size: 0.88rem;">
        • ${ing.original}
      </li>
    `).join('');

    body.innerHTML = `
      <div style="margin-bottom: 1.2rem;">
        <p style="color: var(--text-muted); font-size: 0.95rem; margin-bottom: 1rem;">${recipe.descripcion || ''}</p>
        
        <div style="display: flex; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.2rem; background: rgba(0,0,0,0.3); padding: 0.8rem; border-radius: var(--radius-md);">
          <div>⏱️ <strong>Tiempo:</strong> ${recipe.tiempo_receta} min</div>
          <div>👥 <strong>Porciones:</strong> ${recipe.porciones}</div>
          <div>🔥 <strong>Dificultad:</strong> ${recipe.dificultad}</div>
        </div>

        <h4 style="margin-bottom: 0.6rem; color: #fff;">📋 INGREDIENTES</h4>
        <ul style="list-style: none; margin-bottom: 1.5rem; background: rgba(0,0,0,0.25); padding: 1rem; border-radius: var(--radius-md);">
          ${ingredientsHtml}
        </ul>

        <h4 style="margin-bottom: 0.6rem; color: #fff;">👨‍🍳 PREPARACIÓN</h4>
        <ul style="list-style: none; padding-left: 0; color: #e2e8f0; margin-bottom: 1.5rem;">
          ${stepsHtml}
        </ul>
      </div>
    `;

    modal.classList.add('open');
  },
  async autoSaveInventory() {
    if (AuthModule.currentUser && AuthModule.token) {
      try {
        await fetch('/api/auth/save-inventory', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${AuthModule.token}`
          },
          body: JSON.stringify({
            existingIngredients: this.state.existingIngredients,
            potentialIngredients: this.state.potentialIngredients
          })
        });
      } catch (ignored) {}
    }
  },

  showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = '✅';
    if (type === 'warning') icon = '⚠️';
    if (type === 'error') icon = '❌';

    toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = '0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }
};

// Arrancar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
  AppModule.init();
});
