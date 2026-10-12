/**
 * =========================================================================
 * SMARTCOOKIA - MÓDULO DE COCINA INTERNACIONAL (SERIOUS EATS)
 * =========================================================================
 * Catálogo exclusivo de alta gastronomía internacional en inglés con buscador
 * propio, filtros de técnica/tiempo/dificultad y ajeno al filtro de despensa
 * local para evitar redundancias y garantizar máxima velocidad y precisión.
 */

function normalizeTextIntl(str) {
  if (!str) return '';
  return str
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function escapeHtmlIntl(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const InternacionalModule = {
  state: {
    allRecipes: [],           // Catálogo completo de recetas internacionales (~47.900 recetas)
    filteredRecipes: [],      // Recetas filtradas activas
    displayedCount: 0,        // Tarjetas visibles en la cuadrícula
    pageSize: 36,             // Paginación en bloques para cero latencia
    searchQuery: '',          // Búsqueda textual en inglés
    difficultyFilter: 'TODAS',// 'TODAS' | 'Facil' | 'Media' | 'Dificil'
    maxSteps: 30,             // Slider de pasos máximos (30 = sin límite)
    timeFilter: 0,            // Minutos máximos de cocción (0 = cualquiera)
    categoryFilter: 'ALL',    // Categoría culinaria seleccionada
    sourceFilter: 'ALL',      // Compatibilidad
    sourcesData: [],          // Datos dinámicos de fuentes internacionales
    selectedSources: null,    // null = todas, o Set de dominios/plataformas en minúsculas
    isLoading: false,
  },

  async init() {
    if (typeof AuthModule !== 'undefined') {
      AuthModule.init();
    }
    this.checkUrlParams();
    this.bindEvents();
    this.initScrollToTop();
    await this.loadRecipesCatalog();
    await this.loadSourceFilter();
  },

  checkUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('q');
    if (q) {
      this.state.searchQuery = normalizeTextIntl(q);
      const searchInput = document.getElementById('intl-search-input');
      if (searchInput) searchInput.value = q;
    }
  },

  bindEvents() {
    // 1. Buscador en tiempo real con debounce
    const searchInput = document.getElementById('intl-search-input');
    if (searchInput) {
      let debounceTimer;
      searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          this.state.searchQuery = normalizeTextIntl(e.target.value);
          this.applyFilters();
        }, 180);
      });
    }

    // 2. Tags rápidos (trending pills)
    const trendingPills = document.querySelectorAll('.trending-tag-pill');
    trendingPills.forEach(pill => {
      pill.addEventListener('click', () => {
        const query = pill.getAttribute('data-query') || pill.textContent.trim();
        if (searchInput) {
          searchInput.value = query;
          this.state.searchQuery = normalizeTextIntl(query);
          this.applyFilters();
        }
      });
    });

    // 3. Pestañas de categorías internacionales
    const catButtons = document.querySelectorAll('#intl-category-strip .btn-intl-cat');
    catButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        catButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.state.categoryFilter = btn.getAttribute('data-cat') || 'ALL';
        this.applyFilters();
      });
    });

    // 3b. Botones de selección de fuentes internacionales
    const btnSelectAll = document.getElementById('btn-intl-source-select-all');
    if (btnSelectAll) {
      btnSelectAll.addEventListener('click', () => {
        this.selectAllSources();
      });
    }

    const btnDeselectAll = document.getElementById('btn-intl-source-deselect-all');
    if (btnDeselectAll) {
      btnDeselectAll.addEventListener('click', () => {
        this.deselectAllSources();
      });
    }

    // 4. Selector de dificultad
    const diffButtons = document.querySelectorAll('.btn-intl-diff[data-difficulty]');
    diffButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        diffButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.state.difficultyFilter = btn.getAttribute('data-difficulty');
        this.applyFilters();
      });
    });

    // 5. Slider de pasos máximos
    const stepsSlider = document.getElementById('intl-steps-range-slider');
    const stepsLabel = document.getElementById('intl-steps-range-label');
    if (stepsSlider && stepsLabel) {
      stepsSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        this.state.maxSteps = val;
        stepsLabel.textContent = val >= 30 ? 'Sin límite' : `≤ ${val} pasos`;
        this.applyFilters();
      });
    }

    // 6. Selector de tiempo máximo
    const timeSelect = document.getElementById('intl-filter-max-time');
    if (timeSelect) {
      timeSelect.addEventListener('change', (e) => {
        this.state.timeFilter = parseInt(e.target.value, 10) || 0;
        this.applyFilters();
      });
    }

    // 7. Botones reset de filtros
    const btnReset = document.getElementById('btn-intl-reset-filters');
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        this.resetFilters();
      });
    }

    const btnResetQuick = document.getElementById('btn-intl-reset-filters-quick');
    if (btnResetQuick) {
      btnResetQuick.addEventListener('click', () => {
        this.resetFilters();
      });
    }

    // 8. Botón Cargar Más
    const btnLoadMore = document.getElementById('intl-btn-load-more');
    if (btnLoadMore) {
      btnLoadMore.addEventListener('click', () => {
        this.loadMoreCards();
      });
    }

    // 9. Modal de Detalle de Receta
    const recipeModal = document.getElementById('recipe-modal');
    const closeRecipeModal = () => {
      if (recipeModal) recipeModal.classList.remove('open');
      document.body.classList.remove('modal-open');
    };

    const btnCloseModal = document.getElementById('btn-close-modal');
    if (btnCloseModal) btnCloseModal.addEventListener('click', closeRecipeModal);

    if (recipeModal) {
      recipeModal.addEventListener('click', (e) => {
        if (e.target === recipeModal || e.target.closest('#btn-close-modal') || e.target.closest('.btn-close-window') || e.target.closest('[data-close-modal]')) {
          closeRecipeModal();
        }
      });
    }

    // Cerrar modal con tecla Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-screen-backdrop.open').forEach(m => m.classList.remove('open'));
        document.body.classList.remove('modal-open');
      }
    });
  },

  initScrollToTop() {
    const btn = document.getElementById('btn-scroll-top');
    if (!btn) return;
    window.addEventListener('scroll', () => {
      btn.classList.toggle('visible', window.scrollY > 400);
    }, { passive: true });
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  },

  resetFilters() {
    this.state.searchQuery = '';
    this.state.difficultyFilter = 'TODAS';
    this.state.maxSteps = 30;
    this.state.timeFilter = 0;
    this.state.categoryFilter = 'ALL';
    this.state.sourceFilter = 'ALL';
    this.state.selectedSources = null;

    const searchInput = document.getElementById('intl-search-input');
    if (searchInput) searchInput.value = '';

    const stepsSlider = document.getElementById('intl-steps-range-slider');
    const stepsLabel = document.getElementById('intl-steps-range-label');
    if (stepsSlider) stepsSlider.value = 30;
    if (stepsLabel) stepsLabel.textContent = 'Sin límite';

    const timeSelect = document.getElementById('intl-filter-max-time');
    if (timeSelect) timeSelect.value = '0';

    document.querySelectorAll('#intl-category-strip .btn-intl-cat').forEach((b, idx) => {
      b.classList.toggle('active', idx === 0);
    });

    document.querySelectorAll('.difficulty-button-strip .btn-intl-diff').forEach((b, idx) => {
      b.classList.toggle('active', idx === 0);
    });

    this.renderSourceChips();
    this.applyFilters();
  },

  // =========================================================================
  // CARGA DEL CATÁLOGO INTERNACIONAL (SERIOUS EATS)
  // =========================================================================

  async loadRecipesCatalog() {
    this.state.isLoading = true;
    this.showLoadingState();

    try {
      const res = await fetch('/api/recipes?catalog=international');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          this.state.allRecipes = data;
          this.updateTotalCounter(data.length);
          this.applyFilters();
          this.state.isLoading = false;
          return;
        }
      }

      // Fallback a browse paginado
      const browseRes = await fetch('/api/recipes/browse?catalog=international&offset=0&limit=100');
      const browseData = await browseRes.json();
      this.state.allRecipes = browseData.recipes || [];
      this.updateTotalCounter(browseData.total || this.state.allRecipes.length);
      this.applyFilters();

    } catch (err) {
      console.error('Error al cargar recetas internacionales:', err);
      const grid = document.getElementById('intl-recipes-grid-container');
      if (grid) {
        grid.innerHTML = `
          <div class="empty-results-box">
            <div class="empty-icon">—</div>
            <h3>Could not load international recipes</h3>
            <p>Make sure the SmartcookIA server is running on port 8080.</p>
            <button class="btn-reset-filters" onclick="InternacionalModule.loadRecipesCatalog()">Retry connection</button>
          </div>
        `;
      }
    }

    this.state.isLoading = false;
  },

  showLoadingState() {
    const grid = document.getElementById('intl-recipes-grid-container');
    if (grid) {
      grid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 3.5rem 1.5rem;">
          <div class="loading-spinner-large"></div>
          <p style="margin-top: 1rem; color: #7A6C63; font-weight: 700; font-size: 1.05rem;">Cargando catálogo culinario internacional...</p>
          <span style="font-size: 0.82rem; color: #A3968F;">Indexando más de 47.900 recetas de Allrecipes, BBC Food, Serious Eats y Tasty</span>
        </div>
      `;
    }
  },

  updateTotalCounter(count) {
    const text = `${count.toLocaleString()} international recipes available`;
    const countEl = document.getElementById('intl-results-count-text');
    if (countEl) countEl.textContent = text;
    const countToolbar = document.getElementById('intl-results-count-text-toolbar');
    if (countToolbar) countToolbar.textContent = text;
  },

  // =========================================================================
  // SISTEMA DE FILTRADO Y BÚSQUEDA EXCLUSIVO EN INGLÉS
  // =========================================================================

  applyFilters() {
    let results = [...this.state.allRecipes];
    const query = this.state.searchQuery;

    // 1. Búsqueda por texto (título, ingredientes, categoría, tags)
    if (query) {
      results = results.filter(r => {
        // Título
        const titleNorm = normalizeTextIntl(r.title);
        if (titleNorm.includes(query)) return true;

        // Categoría
        const catName = (r.category && (r.category.displayName || r.category.name)) || '';
        if (normalizeTextIntl(catName).includes(query)) return true;

        // Ingredientes en inglés
        const ings = r.ingredients || [];
        for (const ing of ings) {
          if (normalizeTextIntl(ing).includes(query)) return true;
        }

        // Tags
        const tags = r.tags || [];
        for (const tag of tags) {
          if (normalizeTextIntl(tag).includes(query)) return true;
        }

        return false;
      });
    }

    // 1b. Filtro por fuentes seleccionadas (Allrecipes, BBC Good Food, Serious Eats, Tasty)
    if (this.state.selectedSources !== null) {
      results = results.filter(r => {
        const p = (r.sourcePlatform || '').trim().toLowerCase();
        return this.state.selectedSources.has(p);
      });
    }

    // 2. Filtro por categoría culinaria
    if (this.state.categoryFilter !== 'ALL') {
      const targetCats = this.state.categoryFilter.split(',').map(s => normalizeTextIntl(s.trim()));
      results = results.filter(r => {
        const catName = normalizeTextIntl((r.category && (r.category.displayName || r.category.name)) || '');
        const titleNorm = normalizeTextIntl(r.title);
        const tagsNorm = (r.tags || []).map(t => normalizeTextIntl(t)).join(' ');
        const ingsNorm = (r.ingredients || []).slice(0, 10).map(i => normalizeTextIntl(i)).join(' ');
        return targetCats.some(tc => 
          catName.includes(tc) || 
          titleNorm.includes(tc) || 
          tagsNorm.includes(tc) ||
          ingsNorm.includes(tc)
        );
      });
    }

    // 3. Filtro por dificultad
    if (this.state.difficultyFilter !== 'TODAS') {
      const targetDiff = normalizeTextIntl(this.state.difficultyFilter);
      results = results.filter(r => {
        const d = normalizeTextIntl(r.difficulty || 'facil');
        return d.includes(targetDiff) || (targetDiff === 'facil' && d.includes('easy')) ||
          (targetDiff === 'media' && (d.includes('med') || d.includes('intermed'))) ||
          (targetDiff === 'dificil' && (d.includes('hard') || d.includes('advanc')));
      });
    }

    // 4. Filtro por cantidad de pasos
    if (this.state.maxSteps < 30) {
      results = results.filter(r => {
        const steps = (r.instructions || []).length;
        return steps <= this.state.maxSteps;
      });
    }

    // 5. Filtro por tiempo máximo de cocción
    if (this.state.timeFilter > 0) {
      results = results.filter(r => {
        const t = r.totalTimeMinutes || (r.prepTimeMinutes + r.cookTimeMinutes);
        return t > 0 && t <= this.state.timeFilter;
      });
    }

    this.state.filteredRecipes = results;
    this.state.displayedCount = 0;

    // Actualizar indicador de cantidad
    const text = `${results.length.toLocaleString()} recipes found`;
    const countEl = document.getElementById('intl-results-count-text');
    if (countEl) countEl.textContent = text;
    const countToolbar = document.getElementById('intl-results-count-text-toolbar');
    if (countToolbar) countToolbar.textContent = text;

    // Limpiar grid y renderizar
    const grid = document.getElementById('intl-recipes-grid-container');
    if (grid) grid.innerHTML = '';

    if (results.length === 0) {
      this.renderEmptyState();
    } else {
      this.loadMoreCards();
    }
  },

  renderEmptyState() {
    const grid = document.getElementById('intl-recipes-grid-container');
    if (!grid) return;

    grid.innerHTML = `
      <div class="empty-results-box">
        <div class="empty-icon">—</div>
        <h3>No international recipes found with current filters</h3>
        <p>Try searching for a different English keyword (e.g. Chicken, Chili, Pasta, Butter, Garlic) or resetting filters.</p>
        <button class="btn-reset-filters" id="btn-empty-reset" onclick="InternacionalModule.resetFilters()">
          <span>Show all international recipes</span>
        </button>
      </div>
    `;
  },

  // =========================================================================
  // RENDERIZADO DE TARJETAS COMPACTAS (CERO LAG & LAZY LOADING)
  // =========================================================================

  loadMoreCards() {
    const grid = document.getElementById('intl-recipes-grid-container');
    if (!grid) return;

    // Event delegation: registrar clic una sola vez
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

    const fragment = document.createDocumentFragment();

    for (let i = 0; i < slice.length; i++) {
      const recipe = slice[i];
      const globalIdx = start + i;
      const card = document.createElement('div');
      card.className = 'recipe-card-compact';
      card.setAttribute('data-recipe-idx', globalIdx);
      card.style.animationDelay = `${(i % 12) * 0.03}s`;

      const stepsCount = (recipe.instructions || []).length;
      const timeDisplay = recipe.totalTimeMinutes > 0 ? `${recipe.totalTimeMinutes} min` : '40 min';
      const sourcePlatform = recipe.sourcePlatform || 'Global Cuisine';

      let diffClass = 'diff-easy';
      const normDiff = normalizeTextIntl(recipe.difficulty);
      if (normDiff === 'media') {
        diffClass = 'diff-medium';
      } else if (normDiff === 'dificil') {
        diffClass = 'diff-hard';
      }

      let finalImageUrl = recipe.imageUrl;
      if (!finalImageUrl || finalImageUrl.includes('defaultImage.png') || finalImageUrl.includes('placeholder')) {
        finalImageUrl = 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500';
      }

      card.innerHTML = `
        <div class="card-image-wrap">
          <img src="${finalImageUrl}" 
               alt="${escapeHtmlIntl(recipe.title)}" class="card-img" loading="lazy"
               onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1544025162-d76694265947?w=500';">
          <div class="card-hover-overlay">
            <div class="hover-info">
              <span class="hover-time">${timeDisplay}</span>
              <span class="hover-diff">${recipe.difficulty || 'Easy'} (${stepsCount} steps)</span>
            </div>
            <span class="hover-cta">View full recipe &rarr;</span>
          </div>
          <span class="card-source-badge">${escapeHtmlIntl(sourcePlatform)}</span>
        </div>
        <div class="card-bottom">
          <h3 class="card-title">${escapeHtmlIntl(recipe.title)}</h3>
          <div class="card-meta-row">
            <span class="card-meta-pill ${diffClass}">${recipe.difficulty || 'Easy'}</span>
            <span class="card-meta-pill card-time-pill">${timeDisplay}</span>
            <span class="card-meta-pill card-steps-pill">${stepsCount} steps</span>
          </div>
        </div>
      `;

      fragment.appendChild(card);
    }

    grid.appendChild(fragment);
    this.state.displayedCount = end;

    // Actualizar botón de Cargar Más
    const loadMoreBtn = document.getElementById('intl-btn-load-more');
    const loadMoreWrap = document.getElementById('intl-load-more-wrapper');
    if (loadMoreWrap) {
      if (this.state.displayedCount < this.state.filteredRecipes.length) {
        loadMoreWrap.style.display = 'block';
        if (loadMoreBtn) {
          const remaining = this.state.filteredRecipes.length - this.state.displayedCount;
          loadMoreBtn.textContent = `Load ${Math.min(this.state.pageSize, remaining)} more recipes (${remaining.toLocaleString()} remaining)`;
        }
      } else {
        loadMoreWrap.style.display = 'none';
      }
    }
  },

  // =========================================================================
  // MODAL DE DETALLE DE RECETA INTERNACIONAL
  // =========================================================================

  openRecipeModal(recipe) {
    if (!recipe) return;

    const modal = document.getElementById('recipe-modal');
    const title = document.getElementById('modal-recipe-title');
    const subtitle = document.getElementById('modal-recipe-subtitle');
    const body = document.getElementById('modal-recipe-body');

    if (!modal || !body) return;

    const recipeTitle = recipe.title || 'Untitled Recipe';
    if (title) title.textContent = recipeTitle;

    const steps = recipe.instructions || [];
    const stepsCount = steps.length;
    const prepTime = recipe.prepTimeMinutes || 0;
    const cookTime = recipe.cookTimeMinutes || 0;
    const totalTime = recipe.totalTimeMinutes || (prepTime + cookTime);
    const timeDisplay = totalTime > 0 ? `${totalTime} min` : '45 min';
    const categoryName = (recipe.category && (recipe.category.displayName || recipe.category.name)) || 'International Cuisine';
    const sourcePlatform = recipe.sourcePlatform || 'Global Cuisine';

    if (subtitle) {
      subtitle.textContent = `${categoryName} · ${sourcePlatform} · ${recipe.difficulty || 'Easy'} · ${timeDisplay}`;
    }

    // Pasos HTML (Página Derecha del Libro)
    const stepsHtml = steps.map((step, idx) => `
      <li class="step-item">
        <span class="step-number">${idx + 1}</span>
        <div class="step-text">${escapeHtmlIntl(step)}</div>
      </li>
    `).join('');

    // Ingredientes en inglés (Página Izquierda del Libro)
    const ingList = recipe.ingredients || [];
    const ingredientsHtml = ingList.map(ing => `
      <li class="ingredient-item">
        <div class="ingredient-item-left">
          <span class="ingredient-dot">•</span>
          <span class="ingredient-name">${escapeHtmlIntl(ing)}</span>
        </div>
      </li>
    `).join('');

    // Tags
    const tagsList = recipe.tags || [];
    const tagsHtml = tagsList.length > 0 ? `
      <div class="modal-recipe-tags">
        ${tagsList.map(tag => `<span class="modal-tag-pill">#${escapeHtmlIntl(tag)}</span>`).join('')}
      </div>
    ` : '';

    // Descripción
    const descText = (recipe.description || '').trim();
    const descriptionHtml = descText ? `
      <div class="modal-recipe-description">
        <p>“${escapeHtmlIntl(descText)}”</p>
      </div>
    ` : '';

    let finalImageUrl = recipe.imageUrl;
    if (!finalImageUrl || finalImageUrl.includes('defaultImage.png') || finalImageUrl.includes('placeholder')) {
      finalImageUrl = 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800';
    }

    // Estructura de libro de recetas abierto en dos páginas (Book Spread)
    body.innerHTML = `
      <div class="recipe-book-spread">
        <!-- PÁGINA IZQUIERDA: PORTADA, MÉTRICAS E INGREDIENTES -->
        <div class="book-page book-page-left">
          <div class="modal-recipe-hero">
            <img src="${finalImageUrl}" 
                 alt="${escapeHtmlIntl(recipeTitle)}" class="modal-recipe-image"
                 onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1544025162-d76694265947?w=800';">
            <div class="modal-hero-badge-row">
              <span class="modal-source-badge">${escapeHtmlIntl(sourcePlatform)}</span>
              <span class="modal-cat-badge">${escapeHtmlIntl(categoryName)}</span>
            </div>
          </div>

          <div class="modal-recipe-meta-grid">
            <div class="meta-card">
              <span class="meta-label">Total Time</span>
              <strong class="meta-val">${timeDisplay}</strong>
            </div>
            <div class="meta-card">
              <span class="meta-label">Active Prep</span>
              <strong class="meta-val">${prepTime > 0 ? prepTime + ' min' : '20 min'}</strong>
            </div>
            <div class="meta-card">
              <span class="meta-label">Cook Time</span>
              <strong class="meta-val">${cookTime > 0 ? cookTime + ' min' : '25 min'}</strong>
            </div>
            <div class="meta-card">
              <span class="meta-label">Yield / Servings</span>
              <strong class="meta-val">${recipe.servings || 4} servings</strong>
            </div>
            <div class="meta-card">
              <span class="meta-label">Difficulty</span>
              <strong class="meta-val">${recipe.difficulty || 'Easy'}</strong>
            </div>
            <div class="meta-card">
              <span class="meta-label">Tested Rating</span>
              <strong class="meta-val">${recipe.rating ? Number(recipe.rating).toFixed(1) : '4.9'} / 5.0</strong>
            </div>
          </div>

          <div class="modal-section modal-section-ingredients">
            <div class="modal-section-header">
              <h4 class="modal-section-title">Ingredients &amp; Measurements (${ingList.length})</h4>
              <span class="modal-section-hint">Tested ingredients and ratios</span>
            </div>
            <ul class="ingredients-list">
              ${ingredientsHtml || '<li class="ingredient-item"><span>Full ingredients available on the original web article.</span></li>'}
            </ul>
          </div>
        </div>

        <!-- PÁGINA DERECHA: RESEÑA, PASOS Y ENLACES -->
        <div class="book-page book-page-right">
          ${descriptionHtml}
          ${tagsHtml}

          <div class="modal-section modal-section-steps">
            <div class="modal-section-header">
              <h4 class="modal-section-title">Step-by-Step Directions (${stepsCount} steps)</h4>
              <span class="modal-section-hint">Culinary technique and directions sequence</span>
            </div>
            <ol class="steps-list">
              ${stepsHtml || '<li class="step-item"><div class="step-text">See complete directions and culinary techniques on the original article.</div></li>'}
            </ol>
          </div>

          <div class="modal-recipe-footer">
            <div class="footer-source-info">
              <span>Official Publisher: <strong>${escapeHtmlIntl(sourcePlatform)}</strong></span>
            </div>
            <div class="footer-actions">
              ${recipe.sourceUrl ? `<a href="${recipe.sourceUrl}" target="_blank" rel="noopener noreferrer" class="btn-source-link">View recipe on ${escapeHtmlIntl(sourcePlatform)} &rarr;</a>` : ''}
              <button type="button" class="btn-close-modal-footer" data-close-modal>Close culinary book</button>
            </div>
          </div>
        </div>
      </div>
    `;

    // Cero lag: scroll al tope y apertura en el siguiente frame de animación
    body.scrollTop = 0;
    requestAnimationFrame(() => {
      modal.classList.add('open');
      document.body.classList.add('modal-open');
    });
  },

  // =========================================================================
  // SISTEMA DE FUENTES Y PORTALES INTERNACIONALES
  // =========================================================================

  async loadSourceFilter() {
    try {
      const res = await fetch('/api/recipes/sources?catalog=international');
      if (!res.ok) throw new Error('Error fetching intl sources');
      const data = await res.json();
      this.state.sourcesData = data.sources || [];
      this.renderSourceChips();
    } catch (err) {
      console.warn('Could not load intl sources:', err);
      // Fallback: extraer fuentes del catálogo cargado
      const domainMap = {};
      for (const r of this.state.allRecipes) {
        const domain = (r.sourcePlatform || 'International').trim();
        domainMap[domain] = (domainMap[domain] || 0) + 1;
      }
      this.state.sourcesData = Object.entries(domainMap)
        .map(([domain, count]) => ({ domain, count }))
        .sort((a, b) => b.count - a.count);
      this.renderSourceChips();
    }
  },

  renderSourceChips() {
    const container = document.getElementById('intl-source-chips-container');
    const summaryText = document.getElementById('intl-source-summary-text');
    if (!container) return;

    if (this.state.sourcesData.length === 0) {
      container.innerHTML = '<div class="source-loading-placeholder"><span>No culinary sources found.</span></div>';
      return;
    }

    const allSelected = this.state.selectedSources === null;

    container.innerHTML = this.state.sourcesData.map(src => {
      const isActive = allSelected || (this.state.selectedSources && this.state.selectedSources.has(src.domain.toLowerCase()));
      return `
        <button class="source-chip ${isActive ? 'active' : ''}" data-domain="${src.domain}" title="${src.count.toLocaleString()} recipes from ${src.domain}">
          <span class="source-chip-label">${src.domain}</span>
          <span class="source-chip-count">${src.count.toLocaleString()}</span>
        </button>
      `;
    }).join('');

    container.querySelectorAll('.source-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const domain = chip.getAttribute('data-domain');
        this.toggleSourceFilter(domain);
      });
    });

    if (summaryText) {
      if (allSelected) {
        const total = this.state.sourcesData.reduce((s, x) => s + x.count, 0);
        summaryText.innerHTML = `Showing recipes from <strong>all ${this.state.sourcesData.length} sources</strong> (${total.toLocaleString()} total)`;
      } else {
        const selectedCount = this.state.selectedSources ? this.state.selectedSources.size : 0;
        const selectedRecipes = this.state.sourcesData
          .filter(s => this.state.selectedSources && this.state.selectedSources.has(s.domain.toLowerCase()))
          .reduce((sum, s) => sum + s.count, 0);
        summaryText.innerHTML = `Filtering <strong>${selectedCount} of ${this.state.sourcesData.length}</strong> sources (${selectedRecipes.toLocaleString()} recipes selected)`;
      }
    }
  },

  toggleSourceFilter(domain) {
    const cleanDomain = (domain || '').trim().toLowerCase();
    if (this.state.selectedSources === null) {
      this.state.selectedSources = new Set([cleanDomain]);
    } else {
      if (this.state.selectedSources.has(cleanDomain)) {
        this.state.selectedSources.delete(cleanDomain);
        if (this.state.selectedSources.size === 0) {
          this.state.selectedSources = null;
        }
      } else {
        this.state.selectedSources.add(cleanDomain);
        if (this.state.selectedSources.size === this.state.sourcesData.length) {
          this.state.selectedSources = null;
        }
      }
    }
    this.renderSourceChips();
    this.applyFilters();
  },

  selectAllSources() {
    this.state.selectedSources = null;
    this.renderSourceChips();
    this.applyFilters();
  },

  deselectAllSources() {
    this.state.selectedSources = new Set();
    this.renderSourceChips();
    this.applyFilters();
  }
};

document.addEventListener('DOMContentLoaded', () => {
  InternacionalModule.init();
});
