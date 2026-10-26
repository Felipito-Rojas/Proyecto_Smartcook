/**
 * =========================================================================
 * SMARTCOOKIA - MÓDULO DE COCINA INTERNACIONAL (CATÁLOGO GLOBAL)
 * =========================================================================
 * Gran exhibición de alta gastronomía internacional en inglés con sorteo
 * aleatorio de recetas, tarjetas ricas con ingredientes crudos (raw) y
 * portal de procedencia. Libre de filtros restrictivos de despensa.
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
    allRecipes: [],           // Catálogo cargado en memoria
    filteredRecipes: [],      // Recetas filtradas activas
    displayedCount: 0,        // Tarjetas visibles en la cuadrícula
    pageSize: 36,             // Bloques de renderizado
    totalOnServer: 0,         // Total real en PostgreSQL (47.951)
    searchQuery: '',          // Búsqueda textual en inglés
    sortAsc: true,            // Orden alfabético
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
        debounceTimer = setTimeout(async () => {
          const val = normalizeTextIntl(e.target.value);
          this.state.searchQuery = val;
          if (val.length >= 3) {
            try {
              const res = await fetch(`/api/recipes/browse?catalog=international&q=${encodeURIComponent(val)}&limit=120`);
              if (res.ok) {
                const data = await res.json();
                this.state.filteredRecipes = data.recipes || [];
                this.state.displayedCount = 0;
                const grid = document.getElementById('intl-recipes-grid-container');
                if (grid) grid.innerHTML = '';
                this.updateTotalCounter(data.total || this.state.filteredRecipes.length);
                if (this.state.filteredRecipes.length === 0) {
                  this.renderEmptyState();
                } else {
                  this.loadMoreCards();
                }
                return;
              }
            } catch (err) {
              console.warn('Remote search error:', err);
            }
          }
          this.applyFilters();
        }, 220);
      });
    }

    // 2. Botón de Sorteo de Receta Internacional (PostgreSQL ORDER BY RANDOM() LIMIT 1)
    const btnRaffleDraw = document.getElementById('btn-intl-raffle-draw');
    if (btnRaffleDraw) {
      btnRaffleDraw.addEventListener('click', () => {
        this.drawRaffle();
      });
    }

    // 3. Botón de Mezclar Catálogo de Exhibición
    const btnRaffleShuffle = document.getElementById('btn-intl-raffle-shuffle');
    if (btnRaffleShuffle) {
      btnRaffleShuffle.addEventListener('click', () => {
        this.shuffleCatalog();
      });
    }

    // 4. Ordenar A-Z
    const btnSortName = document.getElementById('btn-intl-sort-name');
    if (btnSortName) {
      btnSortName.addEventListener('click', () => {
        this.sortByName();
      });
    }

    // 5. Botón Reset Rápido
    const btnResetQuick = document.getElementById('btn-intl-reset-filters-quick');
    if (btnResetQuick) {
      btnResetQuick.addEventListener('click', () => {
        this.resetFilters();
      });
    }

    // 6. Botón Cargar Más
    const btnLoadMore = document.getElementById('intl-btn-load-more');
    if (btnLoadMore) {
      btnLoadMore.addEventListener('click', () => {
        this.loadMoreCards();
      });
    }

    // 7. Modal de Sorteo Ganador
    const raffleModal = document.getElementById('intl-raffle-winner-modal');
    const btnCloseRaffle = document.getElementById('btn-close-intl-raffle-modal');
    if (btnCloseRaffle) {
      btnCloseRaffle.addEventListener('click', () => this.closeRaffleModal());
    }
    if (raffleModal) {
      raffleModal.addEventListener('click', (e) => {
        if (e.target === raffleModal || e.target.closest('#btn-close-intl-raffle-modal')) {
          this.closeRaffleModal();
        }
      });
    }

    // 8. Modal de Detalle de Receta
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

    // Cerrar modales con tecla Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeRaffleModal();
        if (recipeModal) recipeModal.classList.remove('open');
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
    const searchInput = document.getElementById('intl-search-input');
    if (searchInput) searchInput.value = '';
    this.applyFilters();
  },

  // =========================================================================
  // CARGA DEL CATÁLOGO INTERNACIONAL DESDE POSTGRESQL
  // =========================================================================

  async loadRecipesCatalog() {
    this.state.isLoading = true;
    this.showLoadingState();

    try {
      // 1. Cargar lote inicial con total real de PostgreSQL
      const browseRes = await fetch('/api/recipes/browse?catalog=international&offset=0&limit=120');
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
      const res = await fetch('/api/recipes?catalog=international&limit=120');
      if (res.ok) {
        const data = await res.json();
        this.state.allRecipes = Array.isArray(data) ? data : [];
        this.state.totalOnServer = this.state.allRecipes.length;
        this.updateTotalCounter(this.state.allRecipes.length);
        this.applyFilters();
      }

    } catch (err) {
      console.error('Error al cargar recetas internacionales:', err);
      const grid = document.getElementById('intl-recipes-grid-container');
      if (grid) {
        grid.innerHTML = `
          <div class="empty-results-box" style="grid-column: 1 / -1;">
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
          <span style="font-size: 0.82rem; color: #A3968F;">Indexando más de 47.950 recetas de Allrecipes, BBC Good Food, Serious Eats y Tasty</span>
        </div>
      `;
    }
  },

  updateTotalCounter(count) {
    const text = `${count.toLocaleString()} international recipes in exhibition`;
    const countEl = document.getElementById('intl-results-count-text');
    if (countEl) countEl.textContent = text;
    const countToolbar = document.getElementById('intl-results-count-text-toolbar');
    if (countToolbar) countToolbar.textContent = text;
  },

  // =========================================================================
  // LIBRE EXHIBICIÓN: SIN FILTROS DE DESPENSA
  // =========================================================================

  applyFilters() {
    let results = [...this.state.allRecipes];
    const query = this.state.searchQuery;

    // Búsqueda por texto (título, ingredientes, tags)
    if (query) {
      results = results.filter(r => {
        const titleNorm = normalizeTextIntl(r.title);
        if (titleNorm.includes(query)) return true;

        const catName = (r.category && (r.category.displayName || r.category.name)) || '';
        if (normalizeTextIntl(catName).includes(query)) return true;

        const ings = r.ingredients || [];
        for (const ing of ings) {
          if (normalizeTextIntl(ing).includes(query)) return true;
        }

        const tags = r.tags || [];
        for (const tag of tags) {
          if (normalizeTextIntl(tag).includes(query)) return true;
        }

        return false;
      });
    }

    this.state.filteredRecipes = results;
    this.state.displayedCount = 0;

    const text = `${results.length.toLocaleString()} recipes available in exhibition`;
    const countEl = document.getElementById('intl-results-count-text');
    if (countEl) countEl.textContent = text;
    const countToolbar = document.getElementById('intl-results-count-text-toolbar');
    if (countToolbar) countToolbar.textContent = text;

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
      <div class="empty-results-box" style="grid-column: 1 / -1;">
        <div class="empty-icon">—</div>
        <h3>No international recipes found with "${escapeHtmlIntl(this.state.searchQuery)}"</h3>
        <p>Try searching for a different English keyword (e.g. Chicken, Chili, Pasta, Butter, Garlic) or resetting.</p>
        <button class="btn-reset-filters" id="btn-empty-reset" onclick="InternacionalModule.resetFilters()">
          <span>Show all international recipes</span>
        </button>
      </div>
    `;
  },

  // =========================================================================
  // SORTEO DE RECETAS EN INGLÉS (POSTGRESQL ORDER BY RANDOM() LIMIT 1)
  // =========================================================================

  async drawRaffle() {
    const btn = document.getElementById('btn-intl-raffle-draw');
    if (btn) {
      btn.classList.add('loading');
      btn.disabled = true;
    }

    try {
      const res = await fetch('/api/recipes/random?catalog=international&limit=1');
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list) && list.length > 0) {
          this.renderRaffleWinner(list[0]);
          this.openRaffleModal();
          return;
        }
      }

      // Fallback local
      if (this.state.allRecipes.length > 0) {
        const randIdx = Math.floor(Math.random() * this.state.allRecipes.length);
        this.renderRaffleWinner(this.state.allRecipes[randIdx]);
        this.openRaffleModal();
      }
    } catch (err) {
      console.error('Error drawing random international recipe:', err);
      if (this.state.allRecipes.length > 0) {
        const randIdx = Math.floor(Math.random() * this.state.allRecipes.length);
        this.renderRaffleWinner(this.state.allRecipes[randIdx]);
        this.openRaffleModal();
      }
    } finally {
      if (btn) {
        btn.classList.remove('loading');
        btn.disabled = false;
      }
    }
  },

  renderRaffleWinner(recipe) {
    const titleEl = document.getElementById('intl-raffle-winner-title');
    const bodyEl = document.getElementById('intl-raffle-winner-body');
    if (!bodyEl) return;

    if (titleEl) {
      titleEl.textContent = recipe.title || 'Selected Surprise Recipe';
    }

    let finalImageUrl = recipe.imageUrl;
    if (!finalImageUrl || finalImageUrl.includes('defaultImage.png') || finalImageUrl.includes('placeholder')) {
      finalImageUrl = 'https://images.unsplash.com/photo-1544025162-d76694265947?w=700';
    }

    const timeDisplay = recipe.totalTimeMinutes > 0 ? `${recipe.totalTimeMinutes} min` : '35 min';
    const stepsCount = (recipe.instructions || []).length;
    const sourcePlatform = recipe.sourcePlatform || 'Global Cuisine';
    const rawIngs = recipe.ingredients || [];

    bodyEl.innerHTML = `
      <div class="raffle-winner-card">
        <div class="raffle-winner-img-wrap">
          <img src="${finalImageUrl}" alt="${escapeHtmlIntl(recipe.title)}" 
               onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1544025162-d76694265947?w=700';">
          <span class="exhibition-origin-badge">${escapeHtmlIntl(sourcePlatform)}</span>
        </div>
        <div class="raffle-winner-details">
          <div class="raffle-winner-meta">
            <span>⏱️ ${timeDisplay}</span>
            <span>🍽️ ${recipe.servings ? recipe.servings + ' servings' : '4 servings'}</span>
            <span>⭐ ${recipe.difficulty || 'Easy'}</span>
            <span>📜 ${stepsCount} steps</span>
          </div>

          <div class="exhibition-raw-box" style="margin-top: 1rem;">
            <span class="exhibition-raw-title">Preparation Raw Ingredients (${rawIngs.length}):</span>
            <div class="exhibition-raw-list">
              ${rawIngs.slice(0, 6).map(ing => `<span class="exhibition-raw-item">• ${escapeHtmlIntl(ing)}</span>`).join('')}
              ${rawIngs.length > 6 ? `<span class="exhibition-raw-item" style="color:#C48B47; font-weight:700;">+${rawIngs.length - 6} more ingredients</span>` : ''}
            </div>
          </div>

          <div style="margin-top: 1.25rem; display: flex; gap: 0.75rem; flex-wrap: wrap;">
            <button class="btn-raffle-draw" id="btn-raffle-view-full" style="padding: 0.7rem 1.4rem; font-size: 0.88rem;">
              <span>View Full Recipe Book</span>
              <span>&rarr;</span>
            </button>
            <button class="btn-raffle-shuffle" onclick="InternacionalModule.drawRaffle()" style="padding: 0.7rem 1.4rem; font-size: 0.88rem;">
              <span>Draw Another</span>
              <span>🎲</span>
            </button>
          </div>
        </div>
      </div>
    `;

    const btnViewFull = document.getElementById('btn-raffle-view-full');
    if (btnViewFull) {
      btnViewFull.addEventListener('click', () => {
        this.closeRaffleModal();
        this.openRecipeModal(recipe);
      });
    }
  },

  openRaffleModal() {
    const modal = document.getElementById('intl-raffle-winner-modal');
    if (modal) {
      modal.style.display = 'flex';
      requestAnimationFrame(() => modal.classList.add('open'));
      document.body.classList.add('modal-open');
    }
  },

  closeRaffleModal() {
    const modal = document.getElementById('intl-raffle-winner-modal');
    if (modal) {
      modal.classList.remove('open');
      setTimeout(() => {
        modal.style.display = 'none';
      }, 200);
      document.body.classList.remove('modal-open');
    }
  },

  shuffleCatalog() {
    for (let i = this.state.filteredRecipes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.state.filteredRecipes[i], this.state.filteredRecipes[j]] = [this.state.filteredRecipes[j], this.state.filteredRecipes[i]];
    }
    this.state.displayedCount = 0;
    const grid = document.getElementById('intl-recipes-grid-container');
    if (grid) grid.innerHTML = '';
    this.loadMoreCards();
  },

  sortByName() {
    this.state.filteredRecipes.sort((a, b) => {
      const titleA = (a.title || '').toLowerCase();
      const titleB = (b.title || '').toLowerCase();
      return this.state.sortAsc ? titleA.localeCompare(titleB) : titleB.localeCompare(titleA);
    });
    this.state.sortAsc = !this.state.sortAsc;
    this.state.displayedCount = 0;
    const grid = document.getElementById('intl-recipes-grid-container');
    if (grid) grid.innerHTML = '';
    this.loadMoreCards();
  },

  // =========================================================================
  // RENDERIZADO DE TARJETAS DE GRAN EXHIBICIÓN CON INGREDIENTES RAW Y ORIGEN
  // =========================================================================

  async loadMoreCards() {
    const grid = document.getElementById('intl-recipes-grid-container');
    if (!grid) return;

    // Si ya mostramos lo que hay en memoria pero quedan más en PostgreSQL, traer siguiente bloque
    if (this.state.displayedCount >= this.state.filteredRecipes.length && !this.state.searchQuery) {
      if (this.state.allRecipes.length < this.state.totalOnServer) {
        const loadMoreBtn = document.getElementById('intl-btn-load-more');
        if (loadMoreBtn) loadMoreBtn.textContent = 'Loading more recipes from PostgreSQL...';
        try {
          const res = await fetch(`/api/recipes/browse?catalog=international&offset=${this.state.allRecipes.length}&limit=60`);
          if (res.ok) {
            const data = await res.json();
            const newBatch = data.recipes || [];
            if (newBatch.length > 0) {
              this.state.allRecipes.push(...newBatch);
              this.state.filteredRecipes.push(...newBatch);
            }
          }
        } catch (e) {
          console.warn('Error fetching more international recipes:', e);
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
      const card = document.createElement('article');
      card.className = 'exhibition-recipe-card';
      card.setAttribute('data-recipe-idx', globalIdx);
      card.style.animationDelay = `${(i % 12) * 0.03}s`;

      const stepsCount = (recipe.instructions || []).length;
      const timeDisplay = recipe.totalTimeMinutes > 0 ? `${recipe.totalTimeMinutes} min` : '40 min';
      const sourcePlatform = recipe.sourcePlatform || 'Global Cuisine';
      const rawIngs = recipe.ingredients || [];

      let finalImageUrl = recipe.imageUrl;
      if (!finalImageUrl || finalImageUrl.includes('defaultImage.png') || finalImageUrl.includes('placeholder')) {
        finalImageUrl = 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500';
      }

      const previewRaw = rawIngs.slice(0, 5);
      const remainingRawCount = rawIngs.length - previewRaw.length;

      card.innerHTML = `
        <div class="exhibition-card-image-wrap">
          <img src="${finalImageUrl}" 
               alt="${escapeHtmlIntl(recipe.title)}" class="exhibition-card-img" loading="lazy"
               onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1544025162-d76694265947?w=500';">
          <span class="exhibition-origin-badge">${escapeHtmlIntl(sourcePlatform)}</span>
          <span class="exhibition-time-badge">${timeDisplay}</span>
        </div>
        <div class="exhibition-card-body">
          <h3 class="exhibition-recipe-title">${escapeHtmlIntl(recipe.title)}</h3>
          
          <div class="exhibition-meta-row">
            <span class="exhibition-meta-tag">${recipe.servings ? recipe.servings + ' servings' : '4 servings'}</span>
            <span class="exhibition-meta-tag">${recipe.difficulty || 'Easy'}</span>
            <span class="exhibition-meta-tag">${stepsCount} steps</span>
          </div>

          <div class="exhibition-raw-box">
            <span class="exhibition-raw-title">Preparation Raw Ingredients (${rawIngs.length}):</span>
            <div class="exhibition-raw-list">
              ${previewRaw.map(ing => `<span class="exhibition-raw-item">• ${escapeHtmlIntl(ing)}</span>`).join('')}
              ${remainingRawCount > 0 ? `<span class="exhibition-raw-item" style="color:#C48B47; font-weight:700;">+${remainingRawCount} more ingredients</span>` : ''}
            </div>
          </div>

          <div class="exhibition-card-footer">
            <span class="exhibition-portal-note">Published by <strong>${escapeHtmlIntl(sourcePlatform)}</strong></span>
            <button class="btn-exhibition-open">View culinary article &rarr;</button>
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
      const hasMoreLocally = this.state.displayedCount < this.state.filteredRecipes.length;
      const hasMoreOnServer = !this.state.searchQuery && this.state.allRecipes.length < this.state.totalOnServer;
      if (hasMoreLocally || hasMoreOnServer) {
        loadMoreWrap.style.display = 'block';
        if (loadMoreBtn) {
          const remaining = (this.state.totalOnServer || this.state.filteredRecipes.length) - this.state.displayedCount;
          loadMoreBtn.textContent = `Load more recipes (${Math.max(0, remaining).toLocaleString()} remaining)`;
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

    body.innerHTML = `
      <div class="recipe-book-spread">
        <!-- PÁGINA IZQUIERDA: PORTADA, MÉTRICAS E INGREDIENTES RAW -->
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
              <span class="modal-section-hint">Tested raw ingredients and ratios</span>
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

    body.scrollTop = 0;
    requestAnimationFrame(() => {
      modal.classList.add('open');
      document.body.classList.add('modal-open');
    });
  }
};

document.addEventListener('DOMContentLoaded', () => {
  InternacionalModule.init();
});
