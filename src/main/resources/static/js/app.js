/**
 * =========================================================================
 * SMARTCOOKIA 2.0 - RECETARIO COMPLETO (1349 RECETAS SCRAPEADAS)
 * Carga ultrarrápida, búsqueda tolerante a tildes, filtro de dificultad
 * por cantidad de pasos con slider interactivo, tarjetas compactas,
 * previsualización en hover y modal con preparación paso a paso.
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

const AppModule = {
  state: {
    allRecipes: [],       // Catálogo total de recetas (1349)
    filteredRecipes: [],  // Recetas filtradas activas
    displayedCount: 0,    // Recetas visibles actualmente
    pageSize: 36,         // Recetas por bloque
    totalOnServer: 0,
    searchQuery: '',
    difficultyFilter: 'TODAS', // 'TODAS' | 'Facil' | 'Media' | 'Dificil'
    maxSteps: 30,         // Slider: límite máximo de pasos (30 = sin límite)
    timeFilter: 0,        // Minutos máximos (0 = sin filtro)
    isLoading: false
  },

  async init() {
    if (typeof AuthModule !== 'undefined') {
      AuthModule.init();
    }
    this.bindEvents();
    this.initScrollToTop();
    await this.loadRecipesCatalog();
  },

  bindEvents() {
    // 1. Buscador en tiempo real con debounce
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

    // 2. Filtro de dificultad por botones (Fácil / Media / Difícil)
    const diffBtns = document.querySelectorAll('.btn-difficulty-filter');
    diffBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        diffBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.state.difficultyFilter = btn.getAttribute('data-difficulty');

        // Sincronizar suavemente el slider según el botón pulsado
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

    // 3. Slider interactivo de pasos máximos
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
            stepsLabel.textContent = `Hasta ${val} pasos (Fácil 👶)`;
          } else if (val <= 7) {
            stepsLabel.textContent = `Hasta ${val} pasos (Media 👨‍🍳)`;
          } else {
            stepsLabel.textContent = `Hasta ${val} pasos (Elaborada 🧑‍🍳)`;
          }
        }

        // Si el usuario mueve el slider manualmente, resetear botón activo a TODAS
        if (val < 30) {
          diffBtns.forEach(b => b.classList.remove('active'));
          const btnTodas = document.querySelector('.btn-difficulty-filter[data-difficulty="TODAS"]');
          if (btnTodas) btnTodas.classList.add('active');
          this.state.difficultyFilter = 'TODAS';
        }

        this.applyFilters();
      });
    }

    // 4. Filtro por tiempo de preparación
    const timeFilter = document.getElementById('filter-max-time');
    if (timeFilter) {
      timeFilter.addEventListener('change', (e) => {
        this.state.timeFilter = parseInt(e.target.value, 10);
        this.applyFilters();
      });
    }

    // 5. Botón Cargar Más
    const loadMoreBtn = document.getElementById('btn-load-more');
    if (loadMoreBtn) {
      loadMoreBtn.addEventListener('click', () => {
        this.loadMoreCards();
      });
    }

    // 6. Modal de Detalle de Receta
    const recipeModal = document.getElementById('recipe-modal');
    const btnCloseRecipe = document.getElementById('btn-close-recipe');
    if (btnCloseRecipe && recipeModal) {
      btnCloseRecipe.addEventListener('click', () => recipeModal.classList.remove('open'));
    }
    if (recipeModal) {
      recipeModal.addEventListener('click', (e) => {
        if (e.target === recipeModal) recipeModal.classList.remove('open');
      });
    }

    // Cerrar modales con tecla Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-screen-backdrop.open').forEach(m => m.classList.remove('open'));
      }
    });

    // 7. Modal de Estadísticas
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
  // CARGA DE RECETAS (RÁPIDA Y CONFIABLE)
  // =========================================================================

  async loadRecipesCatalog() {
    this.state.isLoading = true;
    this.showLoadingState();

    try {
      // Intentar primero traer el catálogo completo en una sola petición ultrarrápida (300-400ms)
      const res = await fetch('/api/recipes');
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

      // Fallback si /api/recipes no responde: usar browse
      const browseRes = await fetch('/api/recipes/browse?offset=0&limit=100');
      const browseData = await browseRes.json();
      this.state.allRecipes = browseData.recipes || [];
      this.state.totalOnServer = browseData.total || this.state.allRecipes.length;
      this.updateTotalCounter(this.state.totalOnServer);
      this.applyFilters();

      // Cargar el resto en background sin bloquear la interfaz
      if (browseData.hasMore) {
        this.fetchRemainingInBackground(100);
      }

    } catch (err) {
      console.error('Error al cargar recetas:', err);
      const grid = document.getElementById('recipes-grid-container');
      if (grid) {
        grid.innerHTML = `
          <div class="empty-results-box">
            <div class="empty-icon">⚠️</div>
            <h3>No se pudo cargar el recetario</h3>
            <p>Verifica que el servidor esté activo en el puerto 8080.</p>
            <button class="btn-reset-filters" onclick="AppModule.loadRecipesCatalog()">🔄 Reintentar conexión</button>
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
        const res = await fetch(`/api/recipes/browse?offset=${offset}&limit=${limit}`);
        const data = await res.json();
        const batch = data.recipes || [];
        if (batch.length === 0) break;

        this.state.allRecipes.push(...batch);
        hasMore = data.hasMore || false;
        offset += limit;

        this.updateTotalCounter(this.state.allRecipes.length);

        // Si el usuario no tiene búsqueda activa, refrescar conteo
        if (!this.state.searchQuery && this.state.difficultyFilter === 'TODAS' && this.state.maxSteps >= 30) {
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
  // SISTEMA DE FILTRADO Y BÚSQUEDA TOLERANTE
  // =========================================================================

  applyFilters() {
    let results = [...this.state.allRecipes];
    const query = this.state.searchQuery;

    // 1. Búsqueda por texto (tolerante a tildes y mayúsculas, en título, ingredientes y origen)
    if (query) {
      results = results.filter(r => {
        const titleNorm = normalizeText(r.title);
        if (titleNorm.includes(query)) return true;

        // Buscar en ingredientes
        if (r.ingredients && Array.isArray(r.ingredients)) {
          const ingMatch = r.ingredients.some(ing => normalizeText(ing).includes(query));
          if (ingMatch) return true;
        }

        // Buscar en plataforma
        if (r.sourcePlatform && normalizeText(r.sourcePlatform).includes(query)) return true;

        return false;
      });
    }

    // 2. Filtro de dificultad (normalizado)
    if (this.state.difficultyFilter && this.state.difficultyFilter !== 'TODAS') {
      const targetDiff = normalizeText(this.state.difficultyFilter);
      results = results.filter(r => normalizeText(r.difficulty) === targetDiff);
    }

    // 3. Filtro por cantidad de pasos con slider
    if (this.state.maxSteps < 30) {
      results = results.filter(r => {
        const steps = (r.instructions || []).length;
        return steps <= this.state.maxSteps;
      });
    }

    // 4. Filtro por tiempo de preparación
    if (this.state.timeFilter > 0) {
      results = results.filter(r => r.totalTimeMinutes > 0 && r.totalTimeMinutes <= this.state.timeFilter);
    }

    this.state.filteredRecipes = results;
    this.state.displayedCount = 0;

    // Actualizar indicador de resultados
    const countText = document.getElementById('results-count-text');
    if (countText) {
      countText.textContent = `${results.length} receta${results.length === 1 ? '' : 's'} encontrada${results.length === 1 ? '' : 's'}`;
    }

    // Renderizar la primera página
    const grid = document.getElementById('recipes-grid-container');
    if (grid) grid.innerHTML = '';

    if (results.length === 0) {
      this.renderEmptyState();
    } else {
      this.loadMoreCards();
    }
  },

  // Alias para compatibilidad con AuthModule u otros módulos
  renderAll() {
    this.applyFilters();
  },

  // =========================================================================
  // RENDERIZADO DE TARJETAS COMPACTAS CON HOVER PRELIMINAR
  // =========================================================================

  loadMoreCards() {
    const grid = document.getElementById('recipes-grid-container');
    if (!grid) return;

    const start = this.state.displayedCount;
    const end = Math.min(start + this.state.pageSize, this.state.filteredRecipes.length);
    const slice = this.state.filteredRecipes.slice(start, end);

    slice.forEach((recipe, idx) => {
      const card = document.createElement('div');
      card.className = 'recipe-card-compact';
      card.style.animationDelay = `${(idx % 12) * 0.03}s`;

      const stepsCount = (recipe.instructions || []).length;
      const timeDisplay = recipe.totalTimeMinutes > 0 ? `${recipe.totalTimeMinutes} min` : 'Casera';

      // Badge de dificultad con emoji
      let diffEmoji = '👶';
      let diffClass = 'diff-easy';
      const normDiff = normalizeText(recipe.difficulty);
      if (normDiff === 'media') {
        diffEmoji = '👨‍🍳';
        diffClass = 'diff-medium';
      } else if (normDiff === 'dificil') {
        diffEmoji = '🧑‍🍳';
        diffClass = 'diff-hard';
      }

      card.innerHTML = `
        <div class="card-image-wrap">
          <img src="${recipe.imageUrl || 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=400'}" 
               alt="${recipe.title}" class="card-img" loading="lazy"
               onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=400';">
          <div class="card-hover-overlay">
            <div class="hover-info">
              <span class="hover-time">⏱️ ${timeDisplay}</span>
              <span class="hover-diff">${diffEmoji} ${recipe.difficulty || 'Fácil'} (${stepsCount} pasos)</span>
            </div>
            <span class="hover-cta">👆 Ver receta completa</span>
          </div>
          <span class="card-source-badge">${recipe.sourcePlatform || 'Gourmet'}</span>
        </div>
        <div class="card-bottom">
          <h3 class="card-title">${recipe.title}</h3>
          <div class="card-meta-row">
            <span class="card-meta-pill ${diffClass}">${diffEmoji} ${recipe.difficulty || 'Fácil'}</span>
            <span class="card-meta-pill card-time-pill">⏱️ ${timeDisplay}</span>
            <span class="card-meta-pill card-steps-pill">📝 ${stepsCount} pasos</span>
          </div>
        </div>
      `;

      card.addEventListener('click', () => this.openRecipeModal(recipe));
      grid.appendChild(card);
    });

    this.state.displayedCount = end;

    // Control del botón "Cargar más"
    const loadMoreBtn = document.getElementById('btn-load-more');
    const loadMoreWrap = document.getElementById('load-more-wrapper');
    if (loadMoreWrap) {
      if (this.state.displayedCount < this.state.filteredRecipes.length) {
        loadMoreWrap.style.display = 'block';
        if (loadMoreBtn) {
          const remaining = this.state.filteredRecipes.length - this.state.displayedCount;
          loadMoreBtn.textContent = `📖 Cargar ${Math.min(this.state.pageSize, remaining)} recetas más (${remaining} restantes)`;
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
        <div class="empty-icon">🍳</div>
        <h3>No encontramos recetas que coincidan</h3>
        <p>Prueba con otra palabra clave en el buscador o amplía el límite de pasos permitidos.</p>
        <button class="btn-reset-filters" id="btn-reset-all-filters">
          <span>🔄 Restablecer todos los filtros</span>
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

    const timeFilter = document.getElementById('filter-max-time');
    if (timeFilter) timeFilter.value = '0';
    this.state.timeFilter = 0;

    this.applyFilters();
  },

  showLoadingState() {
    const grid = document.getElementById('recipes-grid-container');
    if (grid) {
      grid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 3.5rem 1.5rem;">
          <div class="loading-spinner-large"></div>
          <p style="margin-top: 1rem; color: #7A6C63; font-weight: 700; font-size: 1.05rem;">Cargando recetario familiar completo...</p>
          <span style="font-size: 0.82rem; color: #A3968F;">Indexando ingredientes y pasos de preparación</span>
        </div>
      `;
    }
  },

  // =========================================================================
  // MODAL DE DETALLE COMPLETO (AL HACER CLIC)
  // =========================================================================

  openRecipeModal(recipe) {
    const modal = document.getElementById('recipe-modal');
    const title = document.getElementById('modal-recipe-title');
    const subtitle = document.getElementById('modal-recipe-subtitle');
    const body = document.getElementById('recipe-modal-body');

    if (title) title.textContent = recipe.title;

    const stepsCount = (recipe.instructions || []).length;
    const timeDisplay = recipe.totalTimeMinutes > 0 ? `${recipe.totalTimeMinutes} minutos` : 'Preparación casera';

    if (subtitle) {
      subtitle.textContent = `${recipe.difficulty || 'Fácil'} · ${timeDisplay} · ${stepsCount} pasos de cocina`;
    }

    // Pasos ordenados y formateados
    const stepsHtml = (recipe.instructions || []).map((step, idx) => `
      <li class="step-item">
        <span class="step-number">${idx + 1}</span>
        <div class="step-text">${step}</div>
      </li>
    `).join('');

    // Ingredientes completos con viñetas
    const ingredientsHtml = (recipe.ingredients || []).map(ing => `
      <li class="ingredient-item">
        <span class="ingredient-dot">•</span>
        <span>${ing}</span>
      </li>
    `).join('');

    let diffEmoji = '👶';
    const normDiff = normalizeText(recipe.difficulty);
    if (normDiff === 'media') diffEmoji = '👨‍🍳';
    else if (normDiff === 'dificil') diffEmoji = '🧑‍🍳';

    if (body) {
      body.innerHTML = `
        <img src="${recipe.imageUrl || 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=800'}" 
             alt="${recipe.title}" class="modal-recipe-image"
             onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=800';">

        <div class="modal-recipe-meta-bar">
          <div class="meta-item">⏱️ <strong>${timeDisplay}</strong></div>
          <div class="meta-item">${diffEmoji} <strong>${recipe.difficulty || 'Fácil'}</strong></div>
          <div class="meta-item">📝 <strong>${stepsCount} pasos</strong></div>
          <div class="meta-item">🍽️ <strong>${recipe.servings || 4} porciones</strong></div>
        </div>

        <div class="modal-section">
          <h4 class="modal-section-title">📋 Ingredientes Necesarios (${(recipe.ingredients || []).length})</h4>
          <ul class="ingredients-list">
            ${ingredientsHtml || '<li class="ingredient-item">Ingredientes disponibles en la fuente original.</li>'}
          </ul>
        </div>

        <div class="modal-section">
          <h4 class="modal-section-title">👩‍🍳 Preparación Paso a Paso</h4>
          <ol class="steps-list">
            ${stepsHtml || '<li class="step-item"><div class="step-text">Revisa las instrucciones en la fuente original.</div></li>'}
          </ol>
        </div>

        <div class="modal-recipe-footer">
          <span>Fuente: <strong>${recipe.sourcePlatform || 'Gourmet.cl'}</strong></span>
          ${recipe.sourceUrl ? `<a href="${recipe.sourceUrl}" target="_blank" rel="noopener noreferrer" class="source-link">Ver receta original en la web →</a>` : ''}
        </div>
      `;
    }

    if (modal) modal.classList.add('open');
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
            <tr style="border-bottom: 1px solid var(--border-light);"><td style="padding: 8px 0; font-weight: 600;">Estado de la Cocina:</td><td style="color: var(--color-pantry); font-weight: 800;">${data.serverStatus}</td></tr>
            <tr style="border-bottom: 1px solid var(--border-light);"><td style="padding: 8px 0; font-weight: 600;">Recetas Cargadas en Memoria:</td><td><strong>${this.state.allRecipes.length}</strong> recetas</td></tr>
            <tr style="border-bottom: 1px solid var(--border-light);"><td style="padding: 8px 0; font-weight: 600;">Total en Archivo JSON:</td><td><strong>${data.recipesCount}</strong> recetas (recetas_completas.json)</td></tr>
            <tr style="border-bottom: 1px solid var(--border-light);"><td style="padding: 8px 0; font-weight: 600;">Catálogo de Ingredientes:</td><td>${data.ingredientsCatalogSize} ingredientes</td></tr>
            <tr><td style="padding: 8px 0; font-weight: 600;">Versión de la App:</td><td>${data.engineVersion}</td></tr>
          </table>
        </div>

        <button class="btn-form-submit" id="btn-reload-json" style="margin-bottom: 0;">
          <span class="btn-label">🔄 Recargar Recetas desde JSON</span>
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
  // NOTIFICACIONES TOAST
  // =========================================================================

  showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast-item toast-${type}`;
    let icon = '✅';
    if (type === 'warning') icon = '⚠️';
    if (type === 'error') icon = '❌';
    toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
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
