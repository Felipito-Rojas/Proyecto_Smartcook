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
    await Promise.all([
      this.loadRecipesCatalog(),
      this.loadSourceFilter()
    ]);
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
      const res = await fetch('/api/recipes?catalog=es');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          this.state.allRecipes = data;
          this.state.totalOnServer = data.length;
          this.updateTotalCounter(data.length);
          this.applyFilters();
          this.state.isLoading = false;
          return;
        }
      }

      // Fallback a browse si fuera necesario
      const browseRes = await fetch('/api/recipes/browse?catalog=es&offset=0&limit=100');
      const browseData = await browseRes.json();
      this.state.allRecipes = browseData.recipes || [];
      this.state.totalOnServer = browseData.total || this.state.allRecipes.length;
      this.updateTotalCounter(this.state.totalOnServer);
      this.applyFilters();

      if (browseData.hasMore) {
        this.fetchRemainingInBackground(100);
      }

    } catch (err) {
      console.error('Error al cargar recetas:', err);
      const grid = document.getElementById('recipes-grid-container');
      if (grid) {
        grid.innerHTML = `
          <div class="empty-results-box">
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

  async fetchRemainingInBackground(startOffset) {
    let offset = startOffset;
    const limit = 100;
    let hasMore = true;

    while (hasMore) {
      try {
        const res = await fetch(`/api/recipes/browse?catalog=es&offset=${offset}&limit=${limit}`);
        const data = await res.json();
        const batch = data.recipes || [];
        if (batch.length === 0) break;

        this.state.allRecipes.push(...batch);
        hasMore = data.hasMore || false;
        offset += limit;

        this.updateTotalCounter(this.state.allRecipes.length);

        if (!this.state.searchQuery && this.state.difficultyFilter === 'TODAS' && this.state.maxSteps >= 30 && this.state.pantryMode === 'ALL') {
          this.state.filteredRecipes = [...this.state.allRecipes];
          const countText = document.getElementById('results-count-text');
          if (countText) countText.textContent = `${this.state.allRecipes.length} recetas listas`;
        }
      } catch (e) {
        break;
      }
    }
  },

  updateTotalCounter(count) {
    const totalEl = document.getElementById('total-recipes-count');
    if (totalEl) totalEl.textContent = count;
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
  // SISTEMA DE FILTRADO Y BÚSQUEDA
  // =========================================================================

  applyFilters() {
    let results = [...this.state.allRecipes];
    const query = this.state.searchQuery;

    // 1. Filtro de Despensa
    if (this.state.pantryMode === 'ONLY_READY') {
      // Filtrar recetas que tengan alta coincidencia en despensa
      if (this.state.userExisting.length > 0) {
        results = results.map(r => ({ recipe: r, match: this.calculatePantryMatch(r) }))
          .filter(item => item.match.matchPercent >= 60 || item.match.isFull || (item.match.matchedCount >= 3 && item.match.missingCount <= 2))
          .sort((a, b) => b.match.matchPercent - a.match.matchPercent)
          .map(item => item.recipe);
      }
    } else if (this.state.pantryMode === 'POTENTIAL_READY') {
      if (this.state.userExisting.length > 0 || this.state.userPotential.length > 0) {
        results = results.map(r => ({ recipe: r, match: this.calculatePantryMatch(r) }))
          .filter(item => item.match.potentialPercent >= 60 || item.match.isPotentialFull)
          .sort((a, b) => (b.match.matchPercent * 0.7 + b.match.potentialPercent * 0.3) - (a.match.matchPercent * 0.7 + a.match.potentialPercent * 0.3))
          .map(item => item.recipe);
      }
    }

    // 2. Búsqueda por texto (título, ingredientes, plataforma)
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

    // 3. Filtro de dificultad
    if (this.state.difficultyFilter && this.state.difficultyFilter !== 'TODAS') {
      const targetDiff = normalizeText(this.state.difficultyFilter);
      results = results.filter(r => normalizeText(r.difficulty) === targetDiff);
    }

    // 4. Filtro por cantidad de pasos con slider
    if (this.state.maxSteps < 30) {
      results = results.filter(r => {
        const steps = (r.instructions || []).length;
        return steps <= this.state.maxSteps;
      });
    }

    // 5. Filtro por tiempo de preparación
    if (this.state.timeFilter > 0) {
      results = results.filter(r => r.totalTimeMinutes > 0 && r.totalTimeMinutes <= this.state.timeFilter);
    }

    // 6. Filtro por libros de receta seleccionados (desmarcados por defecto)
    if (this.state.selectedSources && this.state.selectedSources.size > 0) {
      results = results.filter(r => {
        const platform = (r.sourcePlatform || '').trim().toLowerCase();
        const urlDomain = this.extractDomainFromUrl(r.sourceUrl || '').toLowerCase();
        return Array.from(this.state.selectedSources).some(sel => {
          const s = sel.toLowerCase();
          return platform.includes(s) || s.includes(platform) || urlDomain.includes(s) || s.includes(urlDomain);
        });
      });
    }
    // Cuando no hay ningún libro marcado (selectedSources.size === 0), se muestran todas las recetas del catálogo general

    this.state.filteredRecipes = results;
    this.state.displayedCount = 0;

    const countText = document.getElementById('results-count-text');
    if (countText) {
      countText.textContent = `${results.length} receta${results.length === 1 ? '' : 's'} encontrada${results.length === 1 ? '' : 's'}`;
    }
    const countToolbar = document.getElementById('results-count-text-toolbar');
    if (countToolbar) {
      countToolbar.textContent = `${results.length} receta${results.length === 1 ? '' : 's'} encontrada${results.length === 1 ? '' : 's'}`;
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
    this.loadUserInventory();
    this.applyFilters();
  },

  // =========================================================================
  // RENDERIZADO DE TARJETAS COMPACTAS CON HOVER PRELIMINAR
  // =========================================================================

  loadMoreCards() {
    const grid = document.getElementById('recipes-grid-container');
    if (!grid) return;

    // Event delegation: bind once on grid for recipe card clicks (cero listeners duplicados)
    if (!grid._delegated) {
      grid.addEventListener('click', (e) => {
        const card = e.target.closest('.recipe-card-compact');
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

    // Batch DOM: build all cards in a DocumentFragment for a single reflow
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < slice.length; i++) {
      const recipe = slice[i];
      const globalIdx = start + i;
      const card = document.createElement('div');
      card.className = 'recipe-card-compact';
      card.setAttribute('data-recipe-idx', globalIdx);
      card.style.animationDelay = `${(i % 12) * 0.03}s`;

      const stepsCount = (recipe.instructions || []).length;
      const timeDisplay = recipe.totalTimeMinutes > 0 ? `${recipe.totalTimeMinutes} min` : 'Casera';

      let diffClass = 'diff-easy';
      const normDiff = normalizeText(recipe.difficulty);
      if (normDiff === 'media') {
        diffClass = 'diff-medium';
      } else if (normDiff === 'dificil') {
        diffClass = 'diff-hard';
      }

      // Cruce con despensa para badge opcional
      let pantryBadgeHtml = '';
      if (this.state.userExisting.length > 0) {
        const pMatch = this.calculatePantryMatch(recipe);
        if (pMatch.isFull) {
          pantryBadgeHtml = '<span class="status-tag tag-matched" style="font-size: 0.72rem; padding: 2px 8px;">100% Despensa</span>';
        } else if (pMatch.matchPercent >= 60) {
          pantryBadgeHtml = `<span class="status-tag tag-matched" style="font-size: 0.72rem; padding: 2px 8px;">${pMatch.matchedCount}/${pMatch.total} en casa</span>`;
        } else if (pMatch.potentialPercent >= 75) {
          pantryBadgeHtml = `<span class="status-tag tag-potential" style="font-size: 0.72rem; padding: 2px 8px;">Viable con compras</span>`;
        }
      }

      card.innerHTML = `
        <div class="card-image-wrap">
          <img src="${recipe.imageUrl || 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=400'}" 
               alt="${recipe.title}" class="card-img" loading="lazy"
               onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=400';">
          <div class="card-hover-overlay">
            <div class="hover-info">
              <span class="hover-time">${timeDisplay}</span>
              <span class="hover-diff">${recipe.difficulty || 'Fácil'} (${stepsCount} pasos)</span>
            </div>
            <span class="hover-cta">Ver receta completa &rarr;</span>
          </div>
          <span class="card-source-badge">${recipe.sourcePlatform || 'Cocina'}</span>
        </div>
        <div class="card-bottom">
          <h3 class="card-title">${recipe.title}</h3>
          <div class="card-meta-row">
            <span class="card-meta-pill ${diffClass}">${recipe.difficulty || 'Fácil'}</span>
            <span class="card-meta-pill card-time-pill">${timeDisplay}</span>
            <span class="card-meta-pill card-steps-pill">${stepsCount} pasos</span>
          </div>
          ${pantryBadgeHtml ? `<div style="margin-top: 6px;">${pantryBadgeHtml}</div>` : ''}
        </div>
      `;

      fragment.appendChild(card);
    }

    // Single DOM operation: append entire fragment at once
    grid.appendChild(fragment);

    this.state.displayedCount = end;

    const loadMoreBtn = document.getElementById('btn-load-more');
    const loadMoreWrap = document.getElementById('load-more-wrapper');
    if (loadMoreWrap) {
      if (this.state.displayedCount < this.state.filteredRecipes.length) {
        loadMoreWrap.style.display = 'block';
        if (loadMoreBtn) {
          const remaining = this.state.filteredRecipes.length - this.state.displayedCount;
          loadMoreBtn.textContent = `Cargar ${Math.min(this.state.pageSize, remaining)} recetas más (${remaining} restantes)`;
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
      <div class="empty-results-box">
        <div class="empty-icon">—</div>
        <h3>No encontramos recetas con los filtros actuales</h3>
        <p>Prueba buscando otra palabra clave, agregando más ingredientes a tu despensa o ampliando la cantidad de pasos.</p>
        <button class="btn-reset-filters" id="btn-reset-all-filters">
          <span>Ver todas las recetas</span>
        </button>
      </div>
    `;

    const resetBtn = document.getElementById('btn-reset-all-filters');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        this.resetAllFilters();
      });
    }

    const loadMoreWrap = document.getElementById('load-more-wrapper');
    if (loadMoreWrap) loadMoreWrap.style.display = 'none';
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
              <span class="meta-label">Dificultad</span>
              <strong class="meta-val">${recipe.difficulty || 'Fácil'}</strong>
            </div>
            <div class="meta-card">
              <span class="meta-label">Calificación</span>
              <strong class="meta-val">${recipe.rating ? Number(recipe.rating).toFixed(1) : '4.8'} / 5.0</strong>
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
