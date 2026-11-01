/**
 * =========================================================================
 * SMARTCOOKIA 2.0 - RECETARIO COMPLETO & FILTRO DE DESPENSA INTELIGENTE
 * Soporta múltiples archivos JSON (De Reyes, Gourmet, etc.), búsqueda tolerante
 * a tildes, filtro por dificultad/pasos con slider interactivo, cruce directo
 * con la despensa del usuario, tarjetas compactas con hover preliminar y modal.
 * =========================================================================
 */

function normalizeText(str) {
  if (!str) return '';
  return str
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const AppModule = {
  state: {
    allRecipes: [],           // Catálogo total de recetas cargadas desde los JSON
    filteredRecipes: [],      // Recetas filtradas activas
    displayedCount: 0,        // Recetas visibles actualmente
    pageSize: 36,             // Recetas por bloque de renderizado
    totalOnServer: 0,
    searchQuery: '',
    difficultyFilter: 'TODAS', // 'TODAS' | 'Facil' | 'Media' | 'Dificil'
    maxSteps: 30,             // Slider: límite máximo de pasos (30 = sin límite)
    timeFilter: 0,            // Minutos máximos (0 = sin filtro)
    pantryMode: 'ALL',        // 'ALL' | 'ONLY_READY' | 'POTENTIAL_READY'
    userExisting: [],         // Ingredientes en despensa (desde localStorage)
    userPotential: [],        // Ingredientes potenciales/por comprar
    isLoading: false,
    sourcesData: [],          // [{domain, count}] fuentes disponibles
    selectedSources: new Set(), // Set<string> de fuentes seleccionadas (vacío = todas desmarcadas, muestra todo el catálogo)
  },

  async init() {
    if (typeof AuthModule !== 'undefined') {
      AuthModule.init();
    }
    this.loadUserInventory();
    this.checkUrlParams();
    this.bindEvents();
    this.initScrollToTop();
    await this.loadRecipesCatalog();
  },

  loadUserInventory() {
    const savedExist = localStorage.getItem('smartcook_existing');
    const savedPot = localStorage.getItem('smartcook_potential');
    try {
      this.state.userExisting = savedExist ? JSON.parse(savedExist) : [];
    } catch(e) { this.state.userExisting = []; }

    try {
      this.state.userPotential = savedPot ? JSON.parse(savedPot) : [];
    } catch(e) { this.state.userPotential = []; }
  },

  checkUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('mode');
    if (mode === 'pantry') {
      this.state.pantryMode = 'ONLY_READY';
    }
    const sourceParam = params.get('source');
    if (sourceParam) {
      this.state.selectedSources = new Set([sourceParam.trim().toLowerCase()]);
    }
  },

  bindEvents() {
    // 1. Pestañas de modo de recetario (Todas vs Despensa)
    const modeButtons = document.querySelectorAll('#pantry-mode-strip .btn-category-tab');
    modeButtons.forEach(btn => {
      const mode = btn.getAttribute('data-mode');
      if (mode === this.state.pantryMode) {
        modeButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      }

      btn.addEventListener('click', () => {
        modeButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.state.pantryMode = btn.getAttribute('data-mode');
        this.loadUserInventory();
        this.applyFilters();
      });
    });

    // 2. Buscador en tiempo real con debounce
    const searchInput = document.getElementById('recipe-search-input');
    if (searchInput) {
      let debounceTimer;
      searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          this.state.searchQuery = normalizeText(e.target.value);
          this.applyFilters();
        }, 150);
      });
    }

    // 2.1 Botones de Sorteo y Mezcla de Catálogo Libre
    document.getElementById('btn-raffle-draw')?.addEventListener('click', () => {
      this.drawRaffle();
    });

    document.getElementById('btn-raffle-shuffle')?.addEventListener('click', () => {
      this.shuffleCatalog();
    });

    document.getElementById('btn-sort-name')?.addEventListener('click', () => {
      this.sortByName();
    });

    document.getElementById('btn-reset-filters-quick')?.addEventListener('click', () => {
      this.state.searchQuery = '';
      const sInput = document.getElementById('recipe-search-input');
      if (sInput) sInput.value = '';
      this.state.filteredRecipes = [...this.state.allRecipes];
      this.state.displayedCount = 0;
      const grid = document.getElementById('recipes-grid-container');
      if (grid) grid.innerHTML = '';
      this.loadMoreCards();
    });

    document.getElementById('btn-close-raffle-modal')?.addEventListener('click', () => {
      const modal = document.getElementById('raffle-winner-modal');
      if (modal) modal.style.display = 'none';
    });

    // 3. Filtro de dificultad por botones (Fácil / Media / Difícil)
    const diffBtns = document.querySelectorAll('.btn-difficulty-filter');
    diffBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        diffBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.state.difficultyFilter = btn.getAttribute('data-difficulty');

        const stepsSlider = document.getElementById('steps-range-slider');
        const stepsLabel = document.getElementById('steps-range-label');
        if (this.state.difficultyFilter === 'Fácil' && stepsSlider) {
          stepsSlider.value = 4;
          this.state.maxSteps = 4;
          if (stepsLabel) stepsLabel.textContent = 'Hasta 4 pasos (Fácil)';
        } else if (this.state.difficultyFilter === 'Media' && stepsSlider) {
          stepsSlider.value = 7;
          this.state.maxSteps = 7;
          if (stepsLabel) stepsLabel.textContent = 'Hasta 7 pasos (Media)';
        } else if (this.state.difficultyFilter === 'TODAS' && stepsSlider) {
          stepsSlider.value = 30;
          this.state.maxSteps = 30;
          if (stepsLabel) stepsLabel.textContent = 'Sin límite';
        }

        this.applyFilters();
      });
    });

    // 4. Slider interactivo de pasos máximos
    const stepsSlider = document.getElementById('steps-range-slider');
    const stepsLabel = document.getElementById('steps-range-label');
    if (stepsSlider) {
      stepsSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        this.state.maxSteps = val;

        if (stepsLabel) {
          if (val >= 30) {
            stepsLabel.textContent = 'Sin límite';
          } else if (val <= 4) {
            stepsLabel.textContent = `Hasta ${val} pasos (Fácil)`;
          } else if (val <= 7) {
            stepsLabel.textContent = `Hasta ${val} pasos (Media)`;
          } else {
            stepsLabel.textContent = `Hasta ${val} pasos (Elaborada)`;
          }
        }

        if (val < 30) {
          diffBtns.forEach(b => b.classList.remove('active'));
          const btnTodas = document.querySelector('.btn-difficulty-filter[data-difficulty="TODAS"]');
          if (btnTodas) btnTodas.classList.add('active');
          this.state.difficultyFilter = 'TODAS';
        }

        this.applyFilters();
      });
    }

    // 5. Filtro por tiempo de preparación (slider simétrico)
    const timeSlider = document.getElementById('time-range-slider');
    const timeLabel = document.getElementById('time-range-label');
    if (timeSlider) {
      timeSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        if (val >= 180) {
          if (timeLabel) timeLabel.textContent = 'Sin límite';
          this.state.timeFilter = 0;
        } else {
          if (timeLabel) timeLabel.textContent = `${val} min`;
          this.state.timeFilter = val;
        }
        this.applyFilters();
      });
    }

    // Chips de atajo para tiempo
    document.querySelectorAll('[data-time-target]').forEach(chip => {
      chip.addEventListener('click', () => {
        const target = parseInt(chip.getAttribute('data-time-target'), 10);
        if (timeSlider) {
          timeSlider.value = target;
          if (target >= 180) {
            if (timeLabel) timeLabel.textContent = 'Sin límite';
            this.state.timeFilter = 0;
          } else {
            if (timeLabel) timeLabel.textContent = `${target} min`;
            this.state.timeFilter = target;
          }
          this.applyFilters();
        }
      });
    });

    // Chips de atajo para pasos
    document.querySelectorAll('[data-steps-target]').forEach(chip => {
      chip.addEventListener('click', () => {
        const target = parseInt(chip.getAttribute('data-steps-target'), 10);
        if (stepsSlider) {
          stepsSlider.value = target;
          this.state.maxSteps = target;
          if (stepsLabel) {
            stepsLabel.textContent = target >= 30 ? 'Sin límite' : `Hasta ${target} pasos`;
          }
          this.applyFilters();
        }
      });
    });

    // Fallback legado para select de tiempo si existiese
    const timeFilter = document.getElementById('filter-max-time');
    if (timeFilter) {
      timeFilter.addEventListener('change', (e) => {
        this.state.timeFilter = parseInt(e.target.value, 10);
        this.applyFilters();
      });
    }

    // 6. Botón Cargar Más
    const loadMoreBtn = document.getElementById('btn-load-more');
    if (loadMoreBtn) {
      loadMoreBtn.addEventListener('click', () => {
        this.loadMoreCards();
      });
    }

    // 6b. Filtro por libros de receta (portales web)
    const btnSelectAll = document.getElementById('btn-source-select-all');
    const btnDeselectAll = document.getElementById('btn-source-deselect-all');
    if (btnSelectAll) {
      btnSelectAll.addEventListener('click', () => {
        this.state.selectedSources = new Set(this.state.sourcesData.map(s => s.domain.trim().toLowerCase()));
        this.renderSourceChips();
        this.applyFilters();
      });
    }
    if (btnDeselectAll) {
      btnDeselectAll.addEventListener('click', () => {
        this.clearSourceFilter();
      });
    }

    // 6c. Botones de reseteo de filtros
    const resetMainBtn = document.getElementById('btn-reset-all-filters');
    if (resetMainBtn) {
      resetMainBtn.addEventListener('click', () => {
        this.resetAllFilters();
      });
    }
    const resetQuickBtn = document.getElementById('btn-reset-filters-quick');
    if (resetQuickBtn) {
      resetQuickBtn.addEventListener('click', () => {
        this.resetAllFilters();
      });
    }

    // 7. Modal de Detalle de Receta
    const recipeModal = document.getElementById('recipe-modal');
    const closeRecipeModal = () => {
      if (recipeModal) recipeModal.classList.remove('open');
      document.body.classList.remove('modal-open');
    };

    const btnCloseModal = document.getElementById('btn-close-modal');
    const btnCloseRecipe = document.getElementById('btn-close-recipe');
    if (btnCloseModal) btnCloseModal.addEventListener('click', closeRecipeModal);
    if (btnCloseRecipe) btnCloseRecipe.addEventListener('click', closeRecipeModal);

    if (recipeModal) {
      recipeModal.addEventListener('click', (e) => {
        if (e.target === recipeModal || e.target.closest('#btn-close-modal') || e.target.closest('#btn-close-recipe') || e.target.closest('.btn-close-window') || e.target.closest('[data-close-modal]')) {
          closeRecipeModal();
        }
      });
    }

    // Cerrar modales con tecla Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-screen-backdrop.open').forEach(m => m.classList.remove('open'));
        document.body.classList.remove('modal-open');
      }
    });

    // 8. Modal de Estadísticas
    const telemetryModal = document.getElementById('telemetry-modal');
    const btnOpenTelemetry = document.getElementById('btn-open-telemetry');
    const btnCloseTelemetry = document.getElementById('btn-close-telemetry');
    if (btnOpenTelemetry && telemetryModal) {
      btnOpenTelemetry.addEventListener('click', async () => {
        telemetryModal.classList.add('open');
        await this.loadTelemetryData();
      });
    }
    if (btnCloseTelemetry && telemetryModal) {
      btnCloseTelemetry.addEventListener('click', () => telemetryModal.classList.remove('open'));
    }
    if (telemetryModal) {
      telemetryModal.addEventListener('click', (e) => {
        if (e.target === telemetryModal) telemetryModal.classList.remove('open');
      });
    }
  },

  initScrollToTop() {
    const btn = document.getElementById('btn-scroll-top');
    if (!btn) return;
    window.addEventListener('scroll', () => {
      btn.classList.toggle('visible', window.scrollY > 400);
    }, { passive: true });
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  },

  // =========================================================================
  // CARGA DE RECETAS (RÁPIDA Y CONFIABLE DESDE EL SERVIDOR)
  // =========================================================================

  async loadRecipesCatalog() {
    this.state.isLoading = true;
    this.showLoadingState();

    try {
      // 1. Cargar lote inicial con total real de PostgreSQL
      const browseRes = await fetch('/api/recipes/browse?catalog=es&offset=0&limit=120');
      if (browseRes.ok) {
        const browseData = await browseRes.json();
        this.state.allRecipes = browseData.recipes || [];
        this.state.totalOnServer = browseData.total || this.state.allRecipes.length;
        this.updateTotalCounter(this.state.totalOnServer);
        this.applyFilters();
        this.state.isLoading = false;
        return;
      }

      // Fallback
      const res = await fetch('/api/recipes?catalog=es&limit=120');
      if (res.ok) {
        const data = await res.json();
        this.state.allRecipes = Array.isArray(data) ? data : [];
        this.state.totalOnServer = this.state.allRecipes.length;
        this.updateTotalCounter(this.state.allRecipes.length);
        this.applyFilters();
      }

    } catch (err) {
      console.error('Error al cargar recetas:', err);
      const grid = document.getElementById('recipes-grid-container');
      if (grid) {
        grid.innerHTML = `
          <div class="empty-results-box" style="grid-column: 1 / -1;">
            <div class="empty-icon">—</div>
            <h3>No se pudo cargar el recetario</h3>
            <p>Verifica que el servidor esté activo en el puerto 8080.</p>
            <button class="btn-reset-filters" onclick="AppModule.loadRecipesCatalog()">Reintentar conexión</button>
          </div>
        `;
      }
    }

    this.state.isLoading = false;
  },

  updateTotalCounter(count) {
    const text = `${count.toLocaleString()} recetas en libre exhibición`;
    const countEl = document.getElementById('results-count-text');
    if (countEl) countEl.textContent = text;
    const countToolbar = document.getElementById('results-count-text-toolbar');
    if (countToolbar) countToolbar.textContent = text;
    const totalEl = document.getElementById('total-recipes-count');
    if (totalEl) totalEl.textContent = count.toLocaleString();
  },

  // =========================================================================
  // CRUCE Y COINCIDENCIA CON DESPENSA
  // =========================================================================

  matchIngredientInList(ingToken, inventoryList) {
    if (!ingToken || !inventoryList || inventoryList.length === 0) return false;
    const clean = normalizeText(ingToken);
    for (const item of inventoryList) {
      const cleanItem = normalizeText(item);
      if (clean === cleanItem || clean.includes(cleanItem) || cleanItem.includes(clean)) {
        return true;
      }
      // Palabras clave
      const words = clean.split(' ');
      for (const w of words) {
        if (w.length > 3 && (cleanItem.includes(w) || w.includes(cleanItem))) {
          return true;
        }
      }
    }
    return false;
  },

  calculatePantryMatch(recipe) {
    const ingList = recipe.ingredients || [];
    const normList = (recipe.normalizedIngredients && recipe.normalizedIngredients.length > 0)
      ? recipe.normalizedIngredients
      : ingList;

    if (normList.length === 0) {
      return { matchPercent: 100, potentialPercent: 100, matchedCount: 0, total: 0, isFull: true, isPotentialFull: true };
    }

    let matched = 0;
    let potential = 0;

    for (let i = 0; i < normList.length; i++) {
      const norm = normList[i];
      const raw = ingList[i] || norm;

      if (this.matchIngredientInList(norm, this.state.userExisting) || this.matchIngredientInList(raw, this.state.userExisting)) {
        matched++;
      } else if (this.matchIngredientInList(norm, this.state.userPotential) || this.matchIngredientInList(raw, this.state.userPotential)) {
        potential++;
      }
    }

    const total = normList.length;
    const matchPercent = Math.round((matched / total) * 100);
    const potentialPercent = Math.round(((matched + potential) / total) * 100);

    return {
      matchPercent,
      potentialPercent,
      matchedCount: matched,
      potentialCount: potential,
      missingCount: total - (matched + potential),
      total,
      isFull: matched === total,
      isPotentialFull: (matched + potential) === total
    };
  },

  // =========================================================================
  // SISTEMA DE FILTRADO Y LIBRE EXHIBICIÓN (SIN RESTRICCIÓN DE DESPENSA)
  // =========================================================================

  applyFilters() {
    let results = [...this.state.allRecipes];
    const query = this.state.searchQuery;

    // Libre exhibición: no aplicamos filtros de despensa
    // Búsqueda por texto (título, ingredientes, plataforma)
    if (query) {
      results = results.filter(r => {
        const titleNorm = normalizeText(r.title);
        if (titleNorm.includes(query)) return true;

        if (r.ingredients && Array.isArray(r.ingredients)) {
          const ingMatch = r.ingredients.some(ing => normalizeText(ing).includes(query));
          if (ingMatch) return true;
        }

        if (r.sourcePlatform && normalizeText(r.sourcePlatform).includes(query)) return true;

        return false;
      });
    }

    this.state.filteredRecipes = results;
    this.state.displayedCount = 0;

    const countText = document.getElementById('results-count-text');
    if (countText) {
      countText.textContent = `${results.length.toLocaleString()} recetas en libre exhibición`;
    }
    const countToolbar = document.getElementById('results-count-text-toolbar');
    if (countToolbar) {
      countToolbar.textContent = `${results.length.toLocaleString()} recetas en libre exhibición`;
    }

    const grid = document.getElementById('recipes-grid-container');
    if (grid) grid.innerHTML = '';

    if (results.length === 0) {
      this.renderEmptyState();
    } else {
      this.loadMoreCards();
    }
  },

  renderAll() {
    this.applyFilters();
  },

  // =========================================================================
  // SORTEO GASTRONÓMICO Y MEZCLA DE CATÁLOGO
  // =========================================================================

  async drawRaffle() {
    const modal = document.getElementById('raffle-winner-modal');
    const titleEl = document.getElementById('raffle-winner-title');
    const bodyEl = document.getElementById('raffle-winner-body');
    if (!modal || !bodyEl) return;

    modal.style.display = 'flex';
    if (titleEl) titleEl.textContent = '¡Sorteando entre 16.800+ recetas!';
    bodyEl.innerHTML = `
      <div style="text-align: center; padding: 2.5rem 1rem;">
        <div style="font-size: 3.2rem; display: inline-block; animation: spin 1s infinite linear;">🎲</div>
        <p style="margin-top: 1rem; color: #7A6C63; font-weight: 700; font-size: 1rem;">Girando la ruleta de recetas en español...</p>
      </div>
    `;

    try {
      const res = await fetch('/api/recipes/random?catalog=es&limit=1');
      if (!res.ok) throw new Error('Error al sortear receta');
      const data = await res.json();
      const recipe = Array.isArray(data) ? data[0] : data;

      if (!recipe) {
        bodyEl.innerHTML = `<p style="text-align: center; color: #991B1B;">No se pudo obtener la receta sorteada.</p>`;
        return;
      }

      setTimeout(() => {
        this.renderRaffleWinner(recipe);
      }, 650);
    } catch(err) {
      bodyEl.innerHTML = `<p style="text-align: center; color: #991B1B;">Error al sortear receta: ${err.message}</p>`;
    }
  },

  renderRaffleWinner(recipe) {
    const titleEl = document.getElementById('raffle-winner-title');
    const bodyEl = document.getElementById('raffle-winner-body');
    if (titleEl) titleEl.textContent = recipe.title;

    const rawList = recipe.ingredients || [];
    const steps = recipe.instructions || [];
    const timeDisplay = recipe.totalTimeMinutes > 0 ? `${recipe.totalTimeMinutes} min` : '40 min';

    bodyEl.innerHTML = `
      <div style="display: flex; gap: 1.5rem; flex-wrap: wrap;">
        <div style="flex: 1 1 260px; max-width: 100%;">
          <div style="position: relative; border-radius: 12px; overflow: hidden; height: 220px; box-shadow: 0 4px 14px rgba(0,0,0,0.12);">
            <img src="${recipe.imageUrl || 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=500'}" 
                 alt="${escapeHtml(recipe.title)}"
                 style="width: 100%; height: 100%; object-fit: cover;"
                 onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=500';">
            <span style="position: absolute; top: 12px; left: 12px; background: rgba(26,21,18,0.9); color: #E6C594; padding: 4px 10px; border-radius: 999px; font-size: 0.76rem; font-weight: 800; border: 1px solid rgba(230,197,148,0.4);">
              ${escapeHtml(recipe.sourcePlatform || 'Cocina en Español')}
            </span>
            <span style="position: absolute; top: 12px; right: 12px; background: rgba(255,255,255,0.95); color: #2D1E14; padding: 4px 10px; border-radius: 999px; font-size: 0.75rem; font-weight: 800;">
              ${timeDisplay}
            </span>
          </div>
          <div style="display: flex; gap: 0.4rem; margin-top: 0.85rem; flex-wrap: wrap;">
            <span class="exhibition-meta-pill diff-medium">${recipe.difficulty || 'Fácil'}</span>
            <span class="exhibition-meta-pill">${steps.length} pasos</span>
            <span class="exhibition-meta-pill">${recipe.servings || 4} porciones</span>
          </div>
        </div>
        <div style="flex: 1 1 300px;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem; border-bottom: 1px solid #EBE3D7; padding-bottom: 0.35rem;">
            <h4 style="font-size: 0.82rem; font-weight: 800; color: #8C7B73; text-transform: uppercase; letter-spacing: 0.05em; margin: 0;">
              Ingredientes de la preparación
            </h4>
            <span style="font-size: 0.76rem; font-weight: 700; color: #A84E33;">${rawList.length} en total</span>
          </div>
          <ul style="list-style: none; padding: 0; margin: 0; max-height: 200px; overflow-y: auto; display: flex; flex-direction: column; gap: 0.35rem; font-size: 0.85rem; color: #382E28;">
            ${rawList.map(ing => `<li style="display: flex; gap: 0.45rem; line-height: 1.3;"><span style="color: #C25E3E;">&bull;</span><span>${escapeHtml(ing)}</span></li>`).join('')}
          </ul>
        </div>
      </div>
      <div style="margin-top: 1.5rem; display: flex; gap: 0.85rem; justify-content: flex-end; flex-wrap: wrap;">
        <button class="btn-raffle-draw" id="btn-draw-again" style="padding: 0.65rem 1.2rem; font-size: 0.84rem;">
          <span>Sortear otra vez</span>
          <span>🎲</span>
        </button>
        <button class="btn-exhibition-view" id="btn-open-winner-full" style="width: auto; padding: 0.65rem 1.4rem; background: #2D1E14; color: #FAF7F2; border-color: #2D1E14;">
          <span>Ver preparación completa &rarr;</span>
        </button>
      </div>
    `;

    document.getElementById('btn-draw-again')?.addEventListener('click', () => this.drawRaffle());
    document.getElementById('btn-open-winner-full')?.addEventListener('click', () => {
      document.getElementById('raffle-winner-modal').style.display = 'none';
      this.openRecipeModal(recipe);
    });
  },

  shuffleCatalog() {
    const arr = [...this.state.filteredRecipes];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    this.state.filteredRecipes = arr;
    this.state.displayedCount = 0;
    const grid = document.getElementById('recipes-grid-container');
    if (grid) grid.innerHTML = '';
    this.loadMoreCards();
  },

  sortByName() {
    this.state.filteredRecipes.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    this.state.displayedCount = 0;
    const grid = document.getElementById('recipes-grid-container');
    if (grid) grid.innerHTML = '';
    this.loadMoreCards();
  },

  // =========================================================================
  // RENDERIZADO DE TARJETAS DE LIBRE EXHIBICIÓN (CON INGREDIENTES CRUDOS RAW)
  // =========================================================================

  async loadMoreCards() {
    const grid = document.getElementById('recipes-grid-container');
    if (!grid) return;

    // Si ya mostramos lo que hay en memoria pero quedan más en PostgreSQL, traer siguiente bloque
    if (this.state.displayedCount >= this.state.filteredRecipes.length && !this.state.searchQuery) {
      if (this.state.allRecipes.length < this.state.totalOnServer) {
        const loadMoreBtn = document.getElementById('btn-load-more');
        if (loadMoreBtn) loadMoreBtn.textContent = 'Cargando más recetas desde PostgreSQL...';
        try {
          const res = await fetch(`/api/recipes/browse?catalog=es&offset=${this.state.allRecipes.length}&limit=60`);
          if (res.ok) {
            const data = await res.json();
            const newBatch = data.recipes || [];
            if (newBatch.length > 0) {
              this.state.allRecipes.push(...newBatch);
              this.state.filteredRecipes.push(...newBatch);
            }
          }
        } catch (e) {
          console.warn('Error fetching more recipes:', e);
        }
      }
    }

    if (!grid._delegated) {
      grid.addEventListener('click', (e) => {
        const card = e.target.closest('.exhibition-recipe-card');
        if (card) {
          const idx = parseInt(card.getAttribute('data-recipe-idx'), 10);
          if (!isNaN(idx) && this.state.filteredRecipes[idx]) {
            this.openRecipeModal(this.state.filteredRecipes[idx]);
          }
        }
      });
      grid._delegated = true;
    }

    const start = this.state.displayedCount;
    const end = Math.min(start + this.state.pageSize, this.state.filteredRecipes.length);
    const slice = this.state.filteredRecipes.slice(start, end);

    const fragment = document.createDocumentFragment();

    for (let i = 0; i < slice.length; i++) {
      const recipe = slice[i];
      const globalIdx = start + i;
      const card = document.createElement('div');
      card.className = 'exhibition-recipe-card';
      card.setAttribute('data-recipe-idx', globalIdx);

      const stepsCount = (recipe.instructions || []).length;
      const timeDisplay = recipe.totalTimeMinutes > 0 ? `${recipe.totalTimeMinutes} min` : 'Casera';

      let diffClass = 'diff-easy';
      const normDiff = normalizeText(recipe.difficulty);
      if (normDiff === 'media') {
        diffClass = 'diff-medium';
      } else if (normDiff === 'dificil') {
        diffClass = 'diff-hard';
      }

      // Ingredientes raw de la preparación para visualización directa
      const rawIngs = recipe.ingredients || [];
      const previewCount = Math.min(rawIngs.length, 3);
      const previewList = rawIngs.slice(0, previewCount);
      const remainingCount = rawIngs.length - previewCount;

      const rawHtml = previewList.map(ing => `
        <li class="exhibition-raw-item">
          <span class="exhibition-raw-bullet">&bull;</span>
          <span class="exhibition-raw-text">${escapeHtml(ing)}</span>
        </li>
      `).join('');

      card.innerHTML = `
        <div class="exhibition-card-img-wrap">
          <img src="${recipe.imageUrl || 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=500'}" 
               alt="${escapeHtml(recipe.title)}" class="exhibition-card-img" loading="lazy"
               onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=500';">
          <span class="exhibition-origin-badge">
            <span style="font-size: 0.75rem;">◆</span>
            ${escapeHtml(recipe.sourcePlatform || 'Cocina en Español')}
          </span>
          <span class="exhibition-time-badge">${timeDisplay}</span>
        </div>
        <div class="exhibition-card-content">
          <h3 class="exhibition-card-title">${escapeHtml(recipe.title)}</h3>
          <div class="exhibition-meta-row">
            <span class="ido-badge ido-tier-${(recipe.idoTier || 'Medio').toLowerCase()}" title="Índice de Dificultad Operativa (MCDA)">
              ⚡ <strong>${recipe.idoScore ? Number(recipe.idoScore).toFixed(1) : '5.0'}</strong> · ${recipe.idoTier || 'Medio'}
            </span>
            <span class="exhibition-meta-pill">${stepsCount} pasos</span>
            <span class="exhibition-meta-pill">${recipe.servings || 4} porciones</span>
          </div>
          <div class="exhibition-raw-box">
            <div class="exhibition-raw-header">
              <span class="exhibition-raw-title">Ingredientes</span>
              <span class="exhibition-raw-count">${rawIngs.length} en total</span>
            </div>
            <ul class="exhibition-raw-list">
              ${rawHtml || '<li class="exhibition-raw-item"><span class="exhibition-raw-text" style="color:#8C7B73;font-style:italic;">Ver detalles al abrir</span></li>'}
            </ul>
            ${remainingCount > 0 ? `<span class="exhibition-raw-more">+ ${remainingCount} ingredientes más...</span>` : ''}
          </div>
          <div class="exhibition-card-footer">
            <button class="btn-exhibition-view" type="button">
              <span>Ver preparación completa</span>
              <span>&rarr;</span>
            </button>
          </div>
        </div>
      `;

      fragment.appendChild(card);
    }

    grid.appendChild(fragment);
    this.state.displayedCount = end;

    const loadMoreBtn = document.getElementById('btn-load-more');
    const loadMoreWrap = document.getElementById('load-more-wrapper');
    if (loadMoreWrap) {
      const hasMoreLocally = this.state.displayedCount < this.state.filteredRecipes.length;
      const hasMoreOnServer = !this.state.searchQuery && this.state.allRecipes.length < this.state.totalOnServer;
      if (hasMoreLocally || hasMoreOnServer) {
        loadMoreWrap.style.display = 'block';
        if (loadMoreBtn) {
          const remaining = (this.state.totalOnServer || this.state.filteredRecipes.length) - this.state.displayedCount;
          loadMoreBtn.textContent = `Cargar más recetas (${Math.max(0, remaining).toLocaleString()} disponibles)`;
        }
      } else {
        loadMoreWrap.style.display = 'none';
      }
    }
  },

  renderEmptyState() {
    const grid = document.getElementById('recipes-grid-container');
    if (!grid) return;

    grid.innerHTML = `
      <div class="empty-results-box" style="grid-column: 1 / -1; text-align: center; padding: 4rem 1rem;">
        <div class="empty-icon" style="font-size: 2.5rem; color: #A84E33;">—</div>
        <h3 style="font-family: 'Playfair Display', serif; font-size: 1.4rem; color: #1A1512; margin: 0.5rem 0;">No encontramos recetas con ese término</h3>
        <p style="color: #7A6C63; max-width: 480px; margin: 0 auto 1.5rem auto;">Prueba buscando otra preparación, ingrediente o haz clic en sortear una receta al azar.</p>
        <button class="btn-raffle-draw" id="btn-empty-draw" style="margin: 0 auto;">
          <span>Sortear Receta Sorpresa</span>
          <span>🎲</span>
        </button>
      </div>
    `;

    document.getElementById('btn-empty-draw')?.addEventListener('click', () => this.drawRaffle());
  },

  resetAllFilters() {
    const searchInput = document.getElementById('recipe-search-input');
    if (searchInput) searchInput.value = '';
    this.state.searchQuery = '';

    const modeButtons = document.querySelectorAll('#pantry-mode-strip .btn-category-tab');
    modeButtons.forEach(b => b.classList.remove('active'));
    const btnAll = document.getElementById('btn-mode-all');
    if (btnAll) btnAll.classList.add('active');
    this.state.pantryMode = 'ALL';

    const diffBtns = document.querySelectorAll('.btn-difficulty-filter');
    diffBtns.forEach(b => b.classList.remove('active'));
    const btnTodas = document.querySelector('.btn-difficulty-filter[data-difficulty="TODAS"]');
    if (btnTodas) btnTodas.classList.add('active');
    this.state.difficultyFilter = 'TODAS';

    const stepsSlider = document.getElementById('steps-range-slider');
    const stepsLabel = document.getElementById('steps-range-label');
    if (stepsSlider) stepsSlider.value = 30;
    this.state.maxSteps = 30;
    if (stepsLabel) stepsLabel.textContent = 'Sin límite';

    const timeSlider = document.getElementById('time-range-slider');
    const timeLabel = document.getElementById('time-range-label');
    if (timeSlider) timeSlider.value = 180;
    if (timeLabel) timeLabel.textContent = 'Sin límite';
    const timeFilter = document.getElementById('filter-max-time');
    if (timeFilter) timeFilter.value = '0';
    this.state.timeFilter = 0;

    // Reset source filter (todos desmarcados por defecto)
    this.state.selectedSources = new Set();
    this.renderSourceChips();

    this.applyFilters();
  },

  showLoadingState() {
    const grid = document.getElementById('recipes-grid-container');
    if (grid) {
      grid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 3.5rem 1.5rem;">
          <div class="loading-spinner-large"></div>
          <p style="margin-top: 1rem; color: #7A6C63; font-weight: 700; font-size: 1.05rem;">Cargando recetario completo...</p>
          <span style="font-size: 0.82rem; color: #A3968F;">Indexando ingredientes de todos los recetarios</span>
        </div>
      `;
    }
  },

  // =========================================================================
  // MODAL DE DETALLE COMPLETO CON DETECCIÓN DE INGREDIENTES EN CASA
  // =========================================================================

  openRecipeModal(recipe) {
    if (!recipe) return;

    const modal = document.getElementById('recipe-modal');
    const title = document.getElementById('modal-recipe-title');
    const subtitle = document.getElementById('modal-recipe-subtitle');
    const body = document.getElementById('modal-recipe-body') || document.getElementById('recipe-modal-body');

    if (!modal || !body) return;

    const recipeTitle = recipe.title || 'Receta sin título';
    if (title) title.textContent = recipeTitle;

    const steps = recipe.instructions || [];
    const stepsCount = steps.length;
    const prepTime = recipe.prepTimeMinutes || 0;
    const cookTime = recipe.cookTimeMinutes || 0;
    const totalTime = recipe.totalTimeMinutes || (prepTime + cookTime);
    const timeDisplay = totalTime > 0 ? `${totalTime} min` : '30 min';
    const categoryName = (recipe.category && (recipe.category.displayName || recipe.category.name)) 
      ? (recipe.category.displayName || recipe.category.name) 
      : 'Receta Gastronómica';
    const sourcePlatform = recipe.sourcePlatform || 'Cocina';

    if (subtitle) {
      subtitle.textContent = `${categoryName} · ${sourcePlatform} · ${recipe.difficulty || 'Fácil'} · ${timeDisplay}`;
    }

    // Pasos Paso a Paso (Página Derecha del Libro)
    const stepsHtml = steps.map((step, idx) => `
      <li class="step-item">
        <span class="step-number">${idx + 1}</span>
        <div class="step-text">${escapeHtml(step)}</div>
      </li>
    `).join('');

    // Pre-normalización rápida O(1) de despensa para eliminar lag en recetas con muchos ingredientes
    const existingTokens = (this.state.userExisting || []).map(normalizeText);
    const potentialTokens = (this.state.userPotential || []).map(normalizeText);

    const isMatchInTokens = (raw, norm, tokens) => {
      if (!tokens || tokens.length === 0) return false;
      const cleanR = normalizeText(raw);
      const cleanN = normalizeText(norm);
      for (let i = 0; i < tokens.length; i++) {
        const t = tokens[i];
        if (t.length > 2 && (cleanR === t || cleanR.includes(t) || t.includes(cleanR) || cleanN === t || cleanN.includes(t) || t.includes(cleanN))) {
          return true;
        }
      }
      return false;
    };

    // Ingredientes (Página Izquierda del Libro)
    const ingList = recipe.ingredients || [];
    const normList = recipe.normalizedIngredients || [];

    const ingredientsHtml = ingList.map((ing, idx) => {
      const norm = normList[idx] || ing;
      let statusIcon = '•';
      let statusClass = '';
      let statusBadge = '';

      if (existingTokens.length > 0 && isMatchInTokens(ing, norm, existingTokens)) {
        statusIcon = '✓';
        statusClass = 'ing-in-pantry';
        statusBadge = '<span class="ing-badge ing-badge-pantry">En despensa</span>';
      } else if (potentialTokens.length > 0 && isMatchInTokens(ing, norm, potentialTokens)) {
        statusIcon = '+';
        statusClass = 'ing-in-potential';
        statusBadge = '<span class="ing-badge ing-badge-potential">Por comprar</span>';
      } else {
        statusBadge = '<span class="ing-badge ing-badge-missing">Requerido</span>';
      }

      return `
        <li class="ingredient-item ${statusClass}">
          <div class="ingredient-item-left">
            <span class="ingredient-dot">${statusIcon}</span>
            <span class="ingredient-name">${escapeHtml(ing)}</span>
          </div>
          ${statusBadge}
        </li>
      `;
    }).join('');

    // Tags culinarios
    const tagsList = recipe.tags || [];
    const tagsHtml = tagsList.length > 0 ? `
      <div class="modal-recipe-tags">
        ${tagsList.map(tag => `<span class="modal-tag-pill">#${escapeHtml(tag)}</span>`).join('')}
      </div>
    ` : '';

    // Descripción / Reseña
    const descText = (recipe.description || '').trim();
    const descriptionHtml = descText ? `
      <div class="modal-recipe-description">
        <p>“${escapeHtml(descText)}”</p>
      </div>
    ` : '';

    // Imagen con fallback de calidad gastronómica
    let finalImageUrl = recipe.imageUrl;
    if (!finalImageUrl || finalImageUrl.includes('defaultImage.png') || finalImageUrl.includes('placeholder')) {
      finalImageUrl = 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=800';
    }

    // Métricas del Índice de Dificultad Operativa (MCDA / SAW)
    const rawIngsCount = ingList.length;
    const stepsCountModal = (recipe.instructions || []).length;
    const timeTotalModal = recipe.totalTimeMinutes > 0 ? recipe.totalTimeMinutes : 30;
    const idoScoreVal = recipe.idoScore ? Number(recipe.idoScore) : 5.0;
    const idoTierVal = recipe.idoTier || 'Medio';
    const idoTierClass = idoTierVal.toLowerCase();

    const iNormPercent = Math.min(100, Math.max(12, Math.round(((rawIngsCount - 1) / 16) * 100)));
    const pNormPercent = Math.min(100, Math.max(12, Math.round(((stepsCountModal - 1) / 8) * 100)));
    const tNormPercent = Math.min(100, Math.max(12, Math.round((Math.log(1 + timeTotalModal) / Math.log(151)) * 100)));

    // Estructura de libro abierto en dos páginas (Book Spread)
    body.innerHTML = `
      <div class="recipe-book-spread">
        <!-- PÁGINA IZQUIERDA: PORTADA, MÉTRICAS E INGREDIENTES -->
        <div class="book-page book-page-left">
          <div class="modal-recipe-hero">
            <img src="${finalImageUrl}" 
                 alt="${escapeHtml(recipeTitle)}" class="modal-recipe-image"
                 onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=800';">
            <div class="modal-hero-badge-row">
              <span class="modal-source-badge">${escapeHtml(sourcePlatform)}</span>
              <span class="modal-cat-badge">${escapeHtml(categoryName)}</span>
            </div>
          </div>

          <div class="modal-recipe-meta-grid">
            <div class="meta-card">
              <span class="meta-label">Tiempo Total</span>
              <strong class="meta-val">${timeDisplay}</strong>
            </div>
            <div class="meta-card">
              <span class="meta-label">Preparación</span>
              <strong class="meta-val">${prepTime > 0 ? prepTime + ' min' : '15 min'}</strong>
            </div>
            <div class="meta-card">
              <span class="meta-label">Cocción</span>
              <strong class="meta-val">${cookTime > 0 ? cookTime + ' min' : '0 min'}</strong>
            </div>
            <div class="meta-card">
              <span class="meta-label">Porciones</span>
              <strong class="meta-val">${recipe.servings || 4} porciones</strong>
            </div>
            <div class="meta-card">
              <span class="meta-label">Dificultad (IDO)</span>
              <strong class="meta-val" style="color: var(--color-primary);">${idoScoreVal.toFixed(1)} &bull; ${idoTierVal}</strong>
            </div>
            <div class="meta-card">
              <span class="meta-label">Calificación</span>
              <strong class="meta-val">${recipe.rating ? Number(recipe.rating).toFixed(1) : '4.8'} / 5.0</strong>
            </div>
          </div>

          <!-- DESGLOSE MATEMÁTICO IDO (MCDA) -->
          <div class="modal-ido-analysis-box">
            <div class="modal-ido-header">
              <div class="modal-ido-title-wrap">
                <span class="modal-ido-title">⚡ Dificultad Operativa (IDO)</span>
                <span class="modal-ido-sub">MCDA &bull; Triantaphyllou 2000</span>
              </div>
              <span class="modal-ido-score-badge ido-tier-${idoTierClass}">
                <strong>${idoScoreVal.toFixed(1)}</strong> / 10 &bull; ${idoTierVal}
              </span>
            </div>
            <div class="modal-ido-bars-grid">
              <div class="modal-ido-bar-item">
                <div class="modal-ido-bar-header">
                  <span>Mise en Place (40%)</span>
                  <strong>${rawIngsCount} insumos</strong>
                </div>
                <div class="modal-ido-progress-bg">
                  <div class="modal-ido-progress-fill" style="width: ${iNormPercent}%;"></div>
                </div>
              </div>
              <div class="modal-ido-bar-item">
                <div class="modal-ido-bar-header">
                  <span>Pasos (35%)</span>
                  <strong>${stepsCountModal} pasos</strong>
                </div>
                <div class="modal-ido-progress-bg">
                  <div class="modal-ido-progress-fill" style="width: ${pNormPercent}%;"></div>
                </div>
              </div>
              <div class="modal-ido-bar-item">
                <div class="modal-ido-bar-header">
                  <span>Tiempo (25%)</span>
                  <strong>${timeTotalModal} min</strong>
                </div>
                <div class="modal-ido-progress-bg">
                  <div class="modal-ido-progress-fill" style="width: ${tNormPercent}%;"></div>
                </div>
              </div>
            </div>
          </div>

          <div class="modal-section modal-section-ingredients">
            <div class="modal-section-header">
              <h4 class="modal-section-title">Ingredientes Necesarios (${ingList.length})</h4>
              <span class="modal-section-hint">Cruce en tiempo real con despensa</span>
            </div>
            <ul class="ingredients-list">
              ${ingredientsHtml || '<li class="ingredient-item"><span>Ingredientes detallados en la fuente original.</span></li>'}
            </ul>
          </div>
        </div>

        <!-- PÁGINA DERECHA: RESEÑA, PASOS DETALLADOS Y FUENTE -->
        <div class="book-page book-page-right">
          ${descriptionHtml}
          ${tagsHtml}

          <div class="modal-section modal-section-steps">
            <div class="modal-section-header">
              <h4 class="modal-section-title">Instrucciones de Preparación (${stepsCount} pasos)</h4>
              <span class="modal-section-hint">Secuencia completa paso a paso</span>
            </div>
            <ol class="steps-list">
              ${stepsHtml || '<li class="step-item"><div class="step-text">Revisa las instrucciones completas en la fuente original de la receta.</div></li>'}
            </ol>
          </div>

          <div class="modal-recipe-footer">
            <div class="footer-source-info">
              <span>Fuente Verificada: <strong>${escapeHtml(sourcePlatform)}</strong></span>
            </div>
            <div class="footer-actions">
              ${recipe.sourceUrl ? `<a href="${recipe.sourceUrl}" target="_blank" rel="noopener noreferrer" class="btn-source-link">Ver receta en ${escapeHtml(sourcePlatform)} &rarr;</a>` : ''}
              <button type="button" class="btn-close-modal-footer" data-close-modal>Cerrar libro</button>
            </div>
          </div>
        </div>
      </div>
    `;

    // Cero lag: scroll al tope y apertura en el siguiente frame de renderizado del navegador
    body.scrollTop = 0;
    requestAnimationFrame(() => {
      modal.classList.add('open');
      document.body.classList.add('modal-open');
    });
  },

  // =========================================================================
  // TELEMETRÍA Y RESUMEN DEL RECETARIO
  // =========================================================================

  async loadTelemetryData() {
    const body = document.getElementById('telemetry-modal-body');
    if (!body) return;
    try {
      const res = await fetch('/api/stats');
      const data = await res.json();
      body.innerHTML = `
        <div style="background-color: #FAF7F2; padding: 1.25rem; border-radius: var(--radius-md); border: 1px solid var(--border-warm); margin-bottom: 1.25rem;">
          <table style="width: 100%; border-collapse: collapse; font-size: 0.88rem;">
            <tr style="border-bottom: 1px solid var(--border-light);"><td style="padding: 8px 0; font-weight: 600;">Estado del Recetario:</td><td style="color: var(--color-pantry); font-weight: 800;">${data.serverStatus}</td></tr>
            <tr style="border-bottom: 1px solid var(--border-light);"><td style="padding: 8px 0; font-weight: 600;">Recetas Cargadas en Memoria:</td><td><strong>${this.state.allRecipes.length}</strong> recetas</td></tr>
            <tr style="border-bottom: 1px solid var(--border-light);"><td style="padding: 8px 0; font-weight: 600;">Total Indexado en JSON:</td><td><strong>${data.recipesCount}</strong> recetas</td></tr>
            <tr style="border-bottom: 1px solid var(--border-light);"><td style="padding: 8px 0; font-weight: 600;">Catálogo de Ingredientes Únicos:</td><td>${data.ingredientsCatalogSize} ingredientes</td></tr>
            <tr><td style="padding: 8px 0; font-weight: 600;">Versión de la App:</td><td>${data.engineVersion}</td></tr>
          </table>
        </div>

        <button class="btn-form-submit" id="btn-reload-json" style="margin-bottom: 0;">
          <span class="btn-label">Recargar Recetas desde JSON</span>
        </button>
      `;

      const reloadBtn = document.getElementById('btn-reload-json');
      if (reloadBtn) {
        reloadBtn.addEventListener('click', async () => {
          await fetch('/api/recipes/reload', { method: 'POST' });
          await this.loadRecipesCatalog();
          this.showToast('Recetario recargado con éxito', 'success');
          this.loadTelemetryData();
        });
      }
    } catch (err) {
      body.innerHTML = '<p style="color: var(--color-missing-text);">No se pudo cargar la información de estado.</p>';
    }
  },

  // =========================================================================
  // FILTRO POR FUENTE/PÁGINA WEB DE ORIGEN
  // =========================================================================

  extractDomainFromUrl(url) {
    if (!url) return 'Sin fuente';
    try {
      const clean = url.trim().replace('https://', '').replace('http://', '').replace('www.', '');
      const slashIdx = clean.indexOf('/');
      return (slashIdx > 0 ? clean.substring(0, slashIdx) : clean).toLowerCase();
    } catch(e) {
      return 'Sin fuente';
    }
  },

  extractDomainFromRecipe(recipe) {
    if (!recipe) return 'Sin fuente';
    if (recipe.sourceUrl && recipe.sourceUrl.trim().length > 0) {
      return this.extractDomainFromUrl(recipe.sourceUrl);
    }
    if (recipe.sourcePlatform && recipe.sourcePlatform.trim().length > 0) {
      return recipe.sourcePlatform.trim().toLowerCase();
    }
    return 'Sin fuente';
  },

  async loadSourceFilter() {
    try {
      const res = await fetch('/api/recipes/sources?catalog=es');
      if (!res.ok) throw new Error('Error fetching sources');
      const data = await res.json();
      this.state.sourcesData = data.sources || [];
      this.renderSourceChips();
    } catch(err) {
      console.warn('No se pudieron cargar las fuentes:', err);
      // Fallback: extract sources from loaded recipes client-side
      const domainMap = {};
      for (const r of this.state.allRecipes) {
        const domain = this.extractDomainFromRecipe(r);
        domainMap[domain] = (domainMap[domain] || 0) + 1;
      }
      this.state.sourcesData = Object.entries(domainMap)
        .map(([domain, count]) => ({ domain, count }))
        .sort((a, b) => b.count - a.count);
      this.renderSourceChips();
    }
  },

  getBookMeta(domain) {
    const d = (domain || '').trim().toLowerCase();
    if (d.includes('reyes')) {
      return {
        title: 'Libro de Reyes',
        author: 'Colección De Reyes',
        themeClass: 'cookbook-theme-reyes',
        badge: 'Gourmet'
      };
    }
    if (d.includes('martita')) {
      return {
        title: 'Libro de Martita',
        author: 'Martita Serani',
        themeClass: 'cookbook-theme-martita',
        badge: 'Hogar'
      };
    }
    if (d.includes('paladar')) {
      return {
        title: 'Libro Directo al Paladar',
        author: 'DAP Gastronomía',
        themeClass: 'cookbook-theme-directo',
        badge: 'Técnica'
      };
    }
    if (d.includes('gourmet')) {
      return {
        title: 'Libro Gourmet',
        author: 'Recetario Gourmet',
        themeClass: 'cookbook-theme-gourmet',
        badge: 'Chef'
      };
    }
    return {
      title: `Libro ${domain}`,
      author: 'Recetario Tradicional',
      themeClass: '',
      badge: 'Recetas'
    };
  },

  renderSourceChips() {
    const container = document.getElementById('source-chips-container');
    const summaryText = document.getElementById('source-summary-text');
    if (!container) return;

    if (this.state.sourcesData.length === 0) {
      container.innerHTML = '<div class="source-loading-placeholder"><span>No se encontraron libros de recetas.</span></div>';
      return;
    }

    container.innerHTML = this.state.sourcesData.map(src => {
      const cleanDomain = (src.domain || '').trim().toLowerCase();
      const isSelected = this.state.selectedSources && this.state.selectedSources.has(cleanDomain);
      const meta = this.getBookMeta(src.domain);

      return `
        <div class="cookbook-card ${meta.themeClass} ${isSelected ? 'selected' : ''}" 
             data-domain="${src.domain}" 
             role="button"
             tabindex="0"
             aria-pressed="${isSelected ? 'true' : 'false'}"
             title="${isSelected ? 'Quitar filtro de' : 'Seleccionar'} ${meta.title} (${src.count.toLocaleString()} recetas)">
          <div class="cookbook-ribbon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
          <div>
            <div class="cookbook-header">
              <span class="cookbook-tag-mini">${meta.badge}</span>
              <div class="cookbook-check-circle">
                ${isSelected ? '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}
              </div>
            </div>
            <h4 class="cookbook-title">${meta.title}</h4>
            <p class="cookbook-author">${meta.author}</p>
          </div>
          <div class="cookbook-footer">
            <span class="cookbook-count-badge">${src.count.toLocaleString()} recetas</span>
            <span class="cookbook-status-badge">${isSelected ? 'Marcado' : 'Desmarcado'}</span>
          </div>
        </div>
      `;
    }).join('');

    // Bind click events
    container.querySelectorAll('.cookbook-card').forEach(card => {
      card.addEventListener('click', () => {
        const domain = card.getAttribute('data-domain');
        this.toggleSourceFilter(domain);
      });
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const domain = card.getAttribute('data-domain');
          this.toggleSourceFilter(domain);
        }
      });
    });

    // Update summary text
    if (summaryText) {
      if (!this.state.selectedSources || this.state.selectedSources.size === 0) {
        const total = this.state.sourcesData.reduce((s, x) => s + x.count, 0);
        summaryText.innerHTML = `Todos los libros desmarcados (mostrando <strong>${total.toLocaleString()} recetas</strong>). Toca uno o varios para filtrar.`;
      } else {
        const count = this.state.selectedSources.size;
        const selectedRecipes = this.state.sourcesData
          .filter(s => this.state.selectedSources.has(s.domain.trim().toLowerCase()))
          .reduce((sum, s) => sum + s.count, 0);
        summaryText.innerHTML = `Mostrando recetas de <strong>${count} libro${count === 1 ? '' : 's'} marcado${count === 1 ? '' : 's'}</strong> (${selectedRecipes.toLocaleString()} recetas).`;
      }
    }
  },

  toggleSourceFilter(domain) {
    const cleanDomain = (domain || '').trim().toLowerCase();
    if (!this.state.selectedSources) {
      this.state.selectedSources = new Set();
    }
    if (this.state.selectedSources.has(cleanDomain)) {
      this.state.selectedSources.delete(cleanDomain);
    } else {
      this.state.selectedSources.add(cleanDomain);
    }
    this.renderSourceChips();
    this.applyFilters();
  },

  clearSourceFilter() {
    this.state.selectedSources = new Set();
    this.renderSourceChips();
    this.applyFilters();
  },

  getSourceEmoji(domain) {
    return '';
  },

  showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast-item toast-${type}`;
    let icon = '✓';
    if (type === 'warning') icon = '!';
    if (type === 'error') icon = '×';
    toast.innerHTML = `<span class="toast-symbol">${icon}</span> <span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = '0.25s ease';
      setTimeout(() => toast.remove(), 250);
    }, 3200);
  }
};

document.addEventListener('DOMContentLoaded', () => {
  AppModule.init();
});
