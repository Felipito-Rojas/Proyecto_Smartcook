/**
 * =========================================================================
 * SMARTCOOKIA 2.0 - GRAN RECETARIO DE LA DESPENSA (recetario.html)
 * ALGORITMO DE BÚSQUEDA Y COMPARACIÓN SOBRE INGREDIENTES NORMALIZADOS
 * =========================================================================
 */

function normalizeStr(text) {
  if (!text) return '';
  return text.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const RecetarioModule = {
  state: {
    userIngredients: [],        // Ingredientes limpios seleccionados en sesión
    processedRecipes: [],       // Recetas evaluadas por afinidad
    filteredRecipes: [],        // Recetas filtradas según pestaña activa
    activeMatchFilter: 'ALL',   // 'ALL' | '100' | 'ALMOST'
    activeDifficultyFilter: 'TODAS', // 'TODAS' | 'Simple' | 'Medio' | 'Alto' | 'Experto'
    total100Count: 0,
    totalMissingOneCount: 0,
    currentPageSpread: 1,       // Pliego actual del libro
    recipesPerPageSpread: 12,   // 12 recetas por pliego (display cuadrícula de alta gama)
    totalSpreads: 1,
    isLoading: false
  },

  async init() {
    if (typeof AuthModule !== 'undefined') {
      AuthModule.init();
    }
    this.loadUserPantry();
    this.bindEvents();
    this.renderPantrySummaryBar();
    await this.fetchPantryMatchedRecipes();
    this.applyMatchFilter();
  },

  loadUserPantry() {
    try {
      const data = sessionStorage.getItem('smartcook_pantry_ingredients') || 
                   localStorage.getItem('smartcook_pantry_ingredients');
      if (data) {
        this.state.userIngredients = JSON.parse(data);
      } else {
        this.state.userIngredients = [];
      }
    } catch(e) {
      this.state.userIngredients = [];
    }
  },

  renderPantrySummaryBar() {
    const bar = document.getElementById('active-pantry-pills-bar');
    const subtitle = document.getElementById('recetario-lead-subtitle');
    if (!bar) return;

    if (this.state.userIngredients.length === 0) {
      bar.innerHTML = `<span style="font-size: 0.8rem; color: #8C7B73; font-style: italic;">Sin ingredientes en despensa (mostrando recetas en español).</span>`;
      if (subtitle) {
        subtitle.innerHTML = `Explorando recetario en español. Haz clic en <strong>«Modificar ingredientes»</strong> para registrar lo que tienes en casa.`;
      }
      return;
    }

    bar.innerHTML = this.state.userIngredients.map(ing => `
      <span style="display: inline-flex; align-items: center; padding: 0.2rem 0.65rem; background: #FFF1EE; border: 1px solid rgba(224,90,71,0.25); border-radius: 999px; font-size: 0.78rem; font-weight: 700; color: #A83827;">
        ${escapeHtml(ing)}
      </span>
    `).join('');

    if (subtitle) {
      subtitle.innerHTML = `Comparando tus <strong>${this.state.userIngredients.length} ingredientes</strong> contra más de 16.800 recetas normalizadas en español.`;
    }
  },

  /**
   * Determina de forma estricta y única el nivel IDO de una receta según su puntaje
   */
  getRecipeIdoTier(item) {
    const rawScore = (item.recipe && item.recipe.idoScore !== undefined) ? item.recipe.idoScore : item.idoScore;
    const score = Number.isFinite(Number(rawScore)) ? Number(rawScore) : 5.0;
    if (score <= 3.5) return 'Simple';
    if (score <= 6.5) return 'Medio';
    if (score <= 8.5) return 'Alto';
    return 'Experto';
  },

  /**
   * Consulta el nuevo algoritmo de despensa en PostgreSQL
   */
  async fetchPantryMatchedRecipes() {
    this.state.isLoading = true;
    const grid = document.getElementById('recipes-grid-container');
    if (grid) {
      grid.innerHTML = `<div style="text-align: center; grid-column: 1 / -1; padding: 4rem 1rem; color: #8A7B72;"><p style="font-size: 1.05rem; font-weight: 700;">Analizando despensa contra el recetario...</p></div>`;
    }

    // Si el usuario no tiene ingredientes, cargar recetas populares en español
    if (this.state.userIngredients.length === 0) {
      try {
        const res = await fetch('/api/recipes/spanish?limit=120');
        const list = await res.json();
        this.state.processedRecipes = (Array.isArray(list) ? list : []).map(r => {
          const rawScore = (r.idoScore !== undefined && r.idoScore !== null) ? Number(r.idoScore) : 5.0;
          const score = Number.isFinite(rawScore) ? rawScore : 5.0;
          let tier = 'Medio';
          if (score <= 3.5) tier = 'Simple';
          else if (score <= 6.5) tier = 'Medio';
          else if (score <= 8.5) tier = 'Alto';
          else tier = 'Experto';

          r.idoScore = score;
          r.idoTier = tier;

          return {
            recipe: r,
            totalIngredients: (r.ingredients || []).length,
            matchedCount: 0,
            missingCount: (r.ingredients || []).length,
            matchScore: 0,
            is100Percent: false,
            isMissingOne: false,
            matchedNormalizedIngredients: [],
            rawIngredients: r.ingredients || [],
            idoScore: score,
            idoTier: tier
          };
        });
      } catch (err) {
        console.warn('Error al cargar recetas base:', err);
        this.state.processedRecipes = [];
      }
      this.updateFilterButtonsBadges();
      this.state.isLoading = false;
      return;
    }

    try {
      const res = await fetch('/api/recipes/pantry-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ingredients: this.state.userIngredients,
          matchFilter: 'ALL',
          catalog: 'es',
          limit: 300
        })
      });

      if (!res.ok) throw new Error('Error al consultar /api/recipes/pantry-match');
      const data = await res.json();
      const rawList = Array.isArray(data) ? data : (data.recipes || []);

      this.state.total100Count = data.total100Percent || 0;
      this.state.totalMissingOneCount = data.totalMissingOne || 0;

      this.state.processedRecipes = rawList.map(item => {
        const rawScore = (item.idoScore !== undefined && item.idoScore !== null) ? Number(item.idoScore) : 5.0;
        const score = Number.isFinite(rawScore) ? rawScore : 5.0;

        let tier = 'Medio';
        if (score <= 3.5) tier = 'Simple';
        else if (score <= 6.5) tier = 'Medio';
        else if (score <= 8.5) tier = 'Alto';
        else tier = 'Experto';

        const recipeObj = {
          id: String(item.id),
          title: item.title,
          description: item.description,
          imageUrl: item.imageUrl,
          sourcePlatform: item.sourcePlatform || 'Recetario Tradicional',
          sourceUrl: item.sourceUrl,
          totalTimeMinutes: item.totalMinutes || 30,
          prepTimeMinutes: item.prepTimeMinutes || 15,
          difficulty: tier,
          idoScore: score,
          idoTier: tier,
          servings: item.servings || 4,
          ingredients: item.rawIngredients || item.ingredients || [],
          rawIngredients: item.rawIngredients || item.ingredients || [],
          normalizedIngredients: item.normalizedIngredients || [],
          instructions: item.instructions || []
        };

        return {
          recipe: recipeObj,
          totalIngredients: item.totalIngredients || recipeObj.ingredients.length,
          matchedCount: item.matchedCount || 0,
          missingCount: item.missingCount !== undefined ? item.missingCount : Math.max(0, (item.totalIngredients || 0) - (item.matchedCount || 0)),
          matchScore: item.matchScore || Math.round(item.matchPercentage || 0),
          is100Percent: Boolean(item.is100Percent),
          isMissingOne: Boolean(item.isMissingOne),
          matchedNormalizedIngredients: item.matchedNormalizedIngredients || [],
          rawIngredients: recipeObj.rawIngredients,
          idoScore: score,
          idoTier: tier
        };
      });

      this.updateFilterButtonsBadges();

    } catch (err) {
      console.warn('Fallo en búsqueda remota de despensa, usando fallback local:', err);
      await this.fallbackClientComparator();
    } finally {
      this.state.isLoading = false;
    }
  },

  /**
   * Fallback de comparación en cliente
   */
  async fallbackClientComparator() {
    try {
      const res = await fetch('/api/recipes/spanish?limit=250');
      const recipes = await res.json();
      const userNorms = this.state.userIngredients.map(normalizeStr).filter(Boolean);

      const evaluated = [];
      for (const r of (Array.isArray(recipes) ? recipes : [])) {
        const normIngs = (r.normalizedIngredients && r.normalizedIngredients.length > 0)
          ? r.normalizedIngredients
          : (r.ingredients || []).map(normalizeStr);

        if (normIngs.length === 0) continue;

        const matchedNorms = [];
        for (const norm of normIngs) {
          const nClean = normalizeStr(norm);
          const hasMatch = userNorms.some(u => nClean.includes(u) || u.includes(nClean));
          if (hasMatch) {
            matchedNorms.push(norm);
          }
        }

        const total = normIngs.length;
        const matched = matchedNorms.length;
        const missing = total - matched;
        const score = total > 0 ? Math.round((matched / total) * 100) : 0;

        const rawScore = (r.idoScore !== undefined && r.idoScore !== null) ? Number(r.idoScore) : 5.0;
        const idoScoreVal = Number.isFinite(rawScore) ? rawScore : 5.0;
        let tier = 'Medio';
        if (idoScoreVal <= 3.5) tier = 'Simple';
        else if (idoScoreVal <= 6.5) tier = 'Medio';
        else if (idoScoreVal <= 8.5) tier = 'Alto';
        else tier = 'Experto';

        r.idoScore = idoScoreVal;
        r.idoTier = tier;

        evaluated.push({
          recipe: r,
          totalIngredients: total,
          matchedCount: matched,
          missingCount: missing,
          matchScore: score,
          is100Percent: missing === 0 && matched > 0,
          isMissingOne: missing === 1 && matched > 0,
          matchedNormalizedIngredients: matchedNorms,
          rawIngredients: r.ingredients || [],
          idoScore: idoScoreVal,
          idoTier: tier
        });
      }

      this.state.processedRecipes = evaluated;
      this.updateFilterButtonsBadges();
    } catch (e) {
      this.state.processedRecipes = [];
    }
  },

  updateFilterButtonsBadges() {
    const btn100 = document.querySelector('#recetario-filter-capsule [data-match="100"]');
    const btnAlmost = document.querySelector('#recetario-filter-capsule [data-match="ALMOST"]');
    const btnAll = document.querySelector('#recetario-filter-capsule [data-match="ALL"]');

    const c100 = this.state.processedRecipes.filter(r => r.is100Percent).length;
    const cAlmost = this.state.processedRecipes.filter(r => r.isMissingOne).length;
    const cAll = this.state.processedRecipes.length;

    if (btn100) btn100.innerHTML = `⭐ 100% Preparables (${c100})`;
    if (btnAlmost) btnAlmost.innerHTML = `⚡ Falta 1 Ingrediente (${cAlmost})`;
    if (btnAll) btnAll.innerHTML = `Todas con Coincidencias (${cAll})`;

    this.updateDifficultyBadges();
  },

  getBaseListForAffinity() {
    const matchFilter = this.state.activeMatchFilter;
    if (matchFilter === '100') {
      return this.state.processedRecipes.filter(item => item.is100Percent);
    } else if (matchFilter === 'ALMOST') {
      return this.state.processedRecipes.filter(item => item.isMissingOne);
    }
    return this.state.processedRecipes;
  },

  updateDifficultyBadges() {
    const baseList = this.getBaseListForAffinity();

    const counts = {
      TODAS: baseList.length,
      Simple: 0,
      Medio: 0,
      Alto: 0,
      Experto: 0
    };

    baseList.forEach(item => {
      const tier = this.getRecipeIdoTier(item);
      if (counts[tier] !== undefined) {
        counts[tier]++;
      }
    });

    const diffCapsule = document.getElementById('recetario-difficulty-capsule');
    if (!diffCapsule) return;

    const btnTodas = diffCapsule.querySelector('[data-difficulty="TODAS"]');
    const btnSimple = diffCapsule.querySelector('[data-difficulty="Simple"]');
    const btnMedio = diffCapsule.querySelector('[data-difficulty="Medio"]');
    const btnAlto = diffCapsule.querySelector('[data-difficulty="Alto"]');
    const btnExperto = diffCapsule.querySelector('[data-difficulty="Experto"]');

    if (btnTodas) btnTodas.innerHTML = `Todas (${counts.TODAS})`;
    if (btnSimple) btnSimple.innerHTML = `🟢 Simple &le; 3.5 (${counts.Simple})`;
    if (btnMedio) btnMedio.innerHTML = `🟡 Medio 3.6 - 6.5 (${counts.Medio})`;
    if (btnAlto) btnAlto.innerHTML = `🟠 Alto 6.6 - 8.5 (${counts.Alto})`;
    if (btnExperto) btnExperto.innerHTML = `🔴 Experto &ge; 8.6 (${counts.Experto})`;
  },

  applyMatchFilter() {
    const matchFilter = this.state.activeMatchFilter;
    const diffFilter = this.state.activeDifficultyFilter;
    let list = [...this.state.processedRecipes];

    if (matchFilter === '100') {
      list = list.filter(item => item.is100Percent);
    } else if (matchFilter === 'ALMOST') {
      list = list.filter(item => item.isMissingOne);
    }

    // FILTRO DE DIFICULTAD ESTRICTO: Solamente y únicamente la dificultad seleccionada
    if (diffFilter && diffFilter !== 'TODAS') {
      const target = diffFilter.toLowerCase();
      list = list.filter(item => {
        const itemTier = this.getRecipeIdoTier(item).toLowerCase();
        return itemTier === target;
      });
    }

    // ORDEN POR DEFECTO: DE MÁS FÁCIL A MÁS DIFÍCIL (menor IDO primero)
    list.sort((a, b) => {
      // 1. Menor cantidad de faltantes primero
      if (a.missingCount !== b.missingCount) {
        return a.missingCount - b.missingCount;
      }
      // 2. Orden ascendente de dificultad (IDO: fácil -> más difícil)
      const scoreA = Number((a.recipe && a.recipe.idoScore) || a.idoScore || 5.0);
      const scoreB = Number((b.recipe && b.recipe.idoScore) || b.idoScore || 5.0);
      return scoreA - scoreB;
    });

    this.state.filteredRecipes = list;
    this.state.currentPageSpread = 1;
    this.state.totalSpreads = Math.max(1, Math.ceil(list.length / this.state.recipesPerPageSpread));
    this.renderBookSpread();
  },

  renderBookSpread() {
    const grid = document.getElementById('recipes-grid-container');
    const indicator = document.getElementById('book-page-indicator');
    const badge = document.getElementById('book-page-number-badge');
    const prevBtn = document.getElementById('btn-page-prev');
    const nextBtn = document.getElementById('btn-page-next');

    if (!grid) return;

    const spreadIdx = this.state.currentPageSpread;
    const totalSpreads = this.state.totalSpreads;

    if (badge) {
      badge.textContent = `Pliego ${spreadIdx} de ${totalSpreads}`;
    }

    if (indicator) {
      indicator.textContent = `Pliego ${spreadIdx} de ${totalSpreads} (${this.state.filteredRecipes.length} recetas)`;
    }

    if (prevBtn) prevBtn.disabled = (spreadIdx <= 1);
    if (nextBtn) nextBtn.disabled = (spreadIdx >= totalSpreads);

    const startIndex = (spreadIdx - 1) * this.state.recipesPerPageSpread;
    const spreadRecipes = this.state.filteredRecipes.slice(startIndex, startIndex + this.state.recipesPerPageSpread);

    if (this.state.filteredRecipes.length === 0) {
      const diffName = this.state.activeDifficultyFilter !== 'TODAS' ? ` con dificultad "${this.state.activeDifficultyFilter}"` : '';
      const matchName = this.state.activeMatchFilter === '100' ? ' 100% preparables' : (this.state.activeMatchFilter === 'ALMOST' ? ' con 1 ingrediente faltante' : '');
      grid.innerHTML = `
        <div style="text-align: center; grid-column: 1 / -1; padding: 4rem 1rem; color: #8A7B72;">
          <h3 style="font-family: var(--font-display, serif); font-size: 1.35rem; color: #4A3E37; margin-bottom: 0.5rem;">No se encontraron recetas${matchName}${diffName}</h3>
          <p style="font-size: 0.9rem; line-height: 1.6; max-width: 460px; margin: 0 auto;">Prueba seleccionando otra dificultad o pulsa <strong>"Todas"</strong> para ver todo el catálogo disponible con tu despensa.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = spreadRecipes.map(item => this.renderRecipeBookCard(item)).join('');
  },

  /**
   * Renderiza una tarjeta de exhibición de alta gama unificada con filtros e internacional
   */
  renderRecipeBookCard(item) {
    const r = item.recipe;
    const stepsCount = (r.instructions || []).length;
    const timeDisplay = r.totalTimeMinutes > 0 ? `${r.totalTimeMinutes} min` : '35 min';
    const scoreVal = Number((item.recipe && item.recipe.idoScore) || item.idoScore || 5.0);
    const tierVal = this.getRecipeIdoTier(item);
    const tierClass = tierVal.toLowerCase();

    // Despensa Match Pill
    let matchPillHtml = '';
    if (item.is100Percent) {
      matchPillHtml = `<span class="recetario-badge-match-card match-100">⭐ 100% en Despensa</span>`;
    } else if (item.isMissingOne) {
      matchPillHtml = `<span class="recetario-badge-match-card match-almost">⚡ Falta 1 Ingrediente</span>`;
    } else {
      matchPillHtml = `<span class="recetario-badge-match-card match-partial">${item.matchedCount}/${item.totalIngredients} (${item.matchScore}%)</span>`;
    }

    // Imagen con fallback
    const imageUrl = (r.imageUrl && r.imageUrl.trim().length > 0)
      ? r.imageUrl
      : 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=500';

    // Insumos crudos con marcaje de despensa
    const rawIngs = r.rawIngredients || r.ingredients || [];
    const previewCount = Math.min(rawIngs.length, 3);
    const previewList = rawIngs.slice(0, previewCount);
    const remainingCount = rawIngs.length - previewCount;

    const userTokens = this.state.userIngredients.map(normalizeStr);
    const matchedNorms = (item.matchedNormalizedIngredients || []).map(normalizeStr);

    const rawHtml = previewList.map(rawText => {
      const clean = normalizeStr(rawText);
      const inPantry = matchedNorms.some(n => clean.includes(n) || n.includes(clean)) ||
                       userTokens.some(u => clean.includes(u));

      return `
        <li class="exhibition-raw-item">
          <span class="exhibition-raw-bullet" style="${inPantry ? 'color: #2E7D32; font-weight: 900;' : 'color: #8C7B73;'}">
            ${inPantry ? '✓' : '&bull;'}
          </span>
          <span class="exhibition-raw-text" style="${inPantry ? 'color: #1B5E20; font-weight: 700;' : ''}">
            ${escapeHtml(rawText)}
          </span>
          ${inPantry ? '<span style="font-size: 0.65rem; background: #E8F5E9; color: #2E7D32; padding: 1px 5px; border-radius: 3px; font-weight: 800; margin-left: auto;">En despensa</span>' : ''}
        </li>
      `;
    }).join('');

    return `
      <div class="exhibition-recipe-card recetario-exhibition-card" data-recipe-id="${r.id}" title="Haz clic para ver la receta completa">
        <div class="exhibition-card-img-wrap">
          <img src="${imageUrl}" alt="${escapeHtml(r.title)}" class="exhibition-card-img" loading="lazy"
               onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=500';">
          <span class="exhibition-origin-badge">
            <span style="font-size: 0.75rem;">◆</span>
            ${escapeHtml(r.sourcePlatform || 'Recetario Tradicional')}
          </span>
          <span class="exhibition-time-badge">${timeDisplay}</span>
          ${matchPillHtml}
        </div>
        <div class="exhibition-card-content">
          <h3 class="exhibition-card-title">${escapeHtml(r.title)}</h3>
          <div class="exhibition-meta-row">
            <span class="ido-badge ido-tier-${tierClass}" title="Índice de Dificultad Operativa (MCDA)">
              ⚡ <strong>${scoreVal.toFixed(1)}</strong> · ${tierVal}
            </span>
            <span class="exhibition-meta-pill">${stepsCount} pasos</span>
            <span class="exhibition-meta-pill">${r.servings || 4} porciones</span>
          </div>
          <div class="exhibition-raw-box">
            <div class="exhibition-raw-header">
              <span class="exhibition-raw-title">Ingredientes de preparación</span>
              <span class="exhibition-raw-count">${rawIngs.length} en total</span>
            </div>
            <ul class="exhibition-raw-list">
              ${rawHtml || '<li class="exhibition-raw-item"><span class="exhibition-raw-text" style="color:#8C7B73;font-style:italic;">Ver ingredientes al abrir</span></li>'}
            </ul>
            ${remainingCount > 0 ? `<span class="exhibition-raw-more">+ ${remainingCount} ingredientes más requeridos...</span>` : ''}
          </div>
          <div class="exhibition-card-footer">
            <button class="btn-exhibition-view" type="button">
              <span>Ver preparación y receta</span>
              <span>&rarr;</span>
            </button>
          </div>
        </div>
      </div>
    `;
  },

  bindEvents() {
    // Pestañas de afinidad del recetario
    const capsule = document.getElementById('recetario-filter-capsule');
    if (capsule) {
      capsule.querySelectorAll('.btn-category-tab').forEach(btn => {
        btn.addEventListener('click', () => {
          capsule.querySelectorAll('.btn-category-tab').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          this.state.activeMatchFilter = btn.getAttribute('data-match') || 'ALL';
          this.updateDifficultyBadges();
          this.applyMatchFilter();
        });
      });
    }

    // Pestañas de dificultad IDO del recetario
    const diffCapsule = document.getElementById('recetario-difficulty-capsule');
    if (diffCapsule) {
      diffCapsule.querySelectorAll('.btn-category-tab').forEach(btn => {
        btn.addEventListener('click', () => {
          diffCapsule.querySelectorAll('.btn-category-tab').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          this.state.activeDifficultyFilter = btn.getAttribute('data-difficulty') || 'TODAS';
          this.applyMatchFilter();
        });
      });
    }

    // Paginación del libro
    const prevBtn = document.getElementById('btn-page-prev');
    const nextBtn = document.getElementById('btn-page-next');
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (this.state.currentPageSpread > 1) {
          this.state.currentPageSpread--;
          this.renderBookSpread();
          const target = document.getElementById('recetario-book-tome') || document.querySelector('.recetario-book-container');
          if (target) target.scrollIntoView({ behavior: 'smooth' });
        }
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (this.state.currentPageSpread < this.state.totalSpreads) {
          this.state.currentPageSpread++;
          this.renderBookSpread();
          const target = document.getElementById('recetario-book-tome') || document.querySelector('.recetario-book-container');
          if (target) target.scrollIntoView({ behavior: 'smooth' });
        }
      });
    }

    // Delegación de clics en la cuadrícula para abrir modal
    const grid = document.getElementById('recipes-grid-container');
    if (grid && !grid._delegated) {
      grid.addEventListener('click', (e) => {
        const card = e.target.closest('.exhibition-recipe-card');
        if (card) {
          const id = card.getAttribute('data-recipe-id');
          if (id) {
            this.openRecipeDetailModal(id);
          }
        }
      });
      grid._delegated = true;
    }

    // Modal cerrar
    const modal = document.getElementById('recipe-modal');
    const btnClose = document.getElementById('btn-close-modal');
    if (btnClose && modal) {
      btnClose.addEventListener('click', () => {
        modal.classList.remove('open');
        document.body.classList.remove('modal-open');
      });
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.classList.remove('open');
          document.body.classList.remove('modal-open');
        }
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal) {
        modal.classList.remove('open');
        document.body.classList.remove('modal-open');
      }
    });
  },

  openRecipeDetailModal(recipeId) {
    const item = this.state.processedRecipes.find(p => p.recipe.id === String(recipeId));
    if (!item) return;

    const r = item.recipe;
    const modal = document.getElementById('recipe-modal');
    const body = document.getElementById('recipe-modal-body');
    const titleEl = document.getElementById('modal-recipe-title');
    const subtitleEl = document.getElementById('modal-recipe-subtitle');
    const tagEl = document.getElementById('modal-recipe-tag');

    if (!modal || !body) return;

    const platform = r.sourcePlatform || 'Cocina Tradicional en Español';
    const totalTime = r.totalTimeMinutes ? `${r.totalTimeMinutes} min` : '35 min';
    const prepTime = r.prepTimeMinutes ? `${r.prepTimeMinutes} min` : '15 min';
    const servings = r.servings ? `${r.servings} porciones` : '4 personas';
    const tierVal = this.getRecipeIdoTier(item);
    const scoreVal = Number((item.recipe && item.recipe.idoScore) || item.idoScore || 5.0);

    if (tagEl) tagEl.textContent = `${platform} • Recetario en Español`;
    if (titleEl) titleEl.textContent = r.title || 'Receta en Español';
    if (subtitleEl) {
      subtitleEl.textContent = `${totalTime} de preparación • Dificultad ${tierVal} • ${item.totalIngredients} ingredientes requeridos`;
    }

    // Banner de afinidad con la despensa
    let affinityBannerHtml = '';
    if (item.is100Percent) {
      affinityBannerHtml = `
        <div class="recetario-affinity-banner affinity-100" style="background: #E8F5E9; border-color: #81C784;">
          <span style="color: #1B5E20; font-weight: 700;">⭐ ¡100% Preparable! Tienes todos los ingredientes necesarios en tu despensa.</span>
          <span style="font-size: 0.74rem; text-transform: uppercase; background: #2E7D32; color: #FFF; padding: 0.2rem 0.55rem; border-radius: 4px; font-weight: 800;">Listo para cocinar</span>
        </div>
      `;
    } else if (item.isMissingOne) {
      affinityBannerHtml = `
        <div class="recetario-affinity-banner affinity-almost" style="background: #FFF8E1; border-color: #FFE082;">
          <span style="color: #795548; font-weight: 700;">⚡ ¡Casi lista! Te falta únicamente 1 ingrediente para completarla.</span>
          <span style="font-size: 0.74rem; text-transform: uppercase; background: #D97706; color: #FFF; padding: 0.2rem 0.55rem; border-radius: 4px; font-weight: 800;">Falta 1</span>
        </div>
      `;
    } else {
      affinityBannerHtml = `
        <div class="recetario-affinity-banner affinity-partial" style="background: #FAF0E6; border-color: #E2CFB8;">
          <span style="color: #5E4E45; font-weight: 700;">Tienes ${item.matchedCount} de ${item.totalIngredients} ingredientes (${item.matchScore}% de la receta).</span>
          <span style="font-size: 0.74rem; text-transform: uppercase; background: #8C7D73; color: #FFF; padding: 0.2rem 0.55rem; border-radius: 4px; font-weight: 800;">Faltan ${item.missingCount}</span>
        </div>
      `;
    }

    // Adaptabilidad de imagen
    const hasValidImage = Boolean(r.imageUrl && r.imageUrl.trim().length > 0);
    const heroImageHtml = hasValidImage ? `
      <div class="recetario-modal-hero-img">
        <img src="${r.imageUrl}" alt="${escapeHtml(r.title)}" onerror="this.parentElement.style.display='none';">
      </div>
    ` : '';

    // Cruce de ingredientes crudos de la preparación vs despensa
    const ingsList = r.rawIngredients || r.ingredients || [];
    const userTokens = this.state.userIngredients.map(normalizeStr);
    const matchedNorms = (item.matchedNormalizedIngredients || []).map(normalizeStr);

    const ingredientsHtml = ingsList.length > 0 ? ingsList.map(rawText => {
      const cleanText = normalizeStr(rawText);
      const isMatched = matchedNorms.some(n => cleanText.includes(n) || n.includes(cleanText)) ||
                        userTokens.some(u => cleanText.includes(u));

      return `
        <li class="recetario-ing-item ${isMatched ? 'in-pantry' : 'missing'}">
          <span class="ing-text">${escapeHtml(rawText)}</span>
          <span class="ing-status-tag" style="padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.72rem; font-weight: 700; ${isMatched ? 'background: #E8F5E9; color: #2E7D32;' : 'background: #FFEBEE; color: #C62828;'}">
            ${isMatched ? '✓ En despensa' : 'Por conseguir'}
          </span>
        </li>
      `;
    }).join('') : '<li class="recetario-ing-item missing"><span class="ing-text">Consultar ingredientes en el recetario</span></li>';

    // Pasos de preparación ordenados
    const stepsList = r.instructions || [];
    const stepsHtml = stepsList.length > 0 ? stepsList.map((step, idx) => `
      <li class="recetario-step-item">
        <span class="recetario-step-num">${idx + 1}</span>
        <div class="recetario-step-text">${escapeHtml(step)}</div>
      </li>
    `).join('') : `
      <li class="recetario-step-item">
        <span class="recetario-step-num">1</span>
        <div class="recetario-step-text">Sigue las instrucciones tradicionales de preparación para ${escapeHtml(r.title)}.</div>
      </li>
    `;

    const rawIngsCount = ingsList.length;
    const stepsCountModal = stepsList.length;
    const timeTotalModal = r.totalTimeMinutes > 0 ? r.totalTimeMinutes : 35;
    const idoScoreVal = scoreVal;
    const idoTierVal = tierVal;
    const idoTierClass = idoTierVal.toLowerCase();

    const iNormPercent = Math.min(100, Math.max(12, Math.round(((rawIngsCount - 1) / 16) * 100)));
    const pNormPercent = Math.min(100, Math.max(12, Math.round(((stepsCountModal - 1) / 8) * 100)));
    const tNormPercent = Math.min(100, Math.max(12, Math.round((Math.log(1 + timeTotalModal) / Math.log(151)) * 100)));

    body.innerHTML = `
      ${affinityBannerHtml}

      <div class="recetario-metrics-row">
        <div class="recetario-metric-badge">
          <span class="metric-label">Tiempo Total</span>
          <span class="metric-val">${totalTime}</span>
        </div>
        <div class="recetario-metric-badge">
          <span class="metric-label">Preparación</span>
          <span class="metric-val">${prepTime}</span>
        </div>
        <div class="recetario-metric-badge">
          <span class="metric-label">Porciones</span>
          <span class="metric-val">${servings}</span>
        </div>
        <div class="recetario-metric-badge">
          <span class="metric-label">Dificultad (IDO)</span>
          <span class="metric-val" style="color: var(--color-primary); font-weight: 800;">${idoScoreVal.toFixed(1)} &bull; ${idoTierVal}</span>
        </div>
      </div>

      <!-- DESGLOSE MATEMÁTICO IDO (MCDA) -->
      <div class="modal-ido-analysis-box" style="margin: 0.8rem 0 1rem 0;">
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
              <strong>${stepsCountModal} etapas</strong>
            </div>
            <div class="modal-ido-progress-bg">
              <div class="modal-ido-progress-fill" style="width: ${pNormPercent}%;"></div>
            </div>
          </div>
          <div class="modal-ido-bar-item">
            <div class="modal-ido-bar-header">
              <span>Tiempo de Cocción (25%)</span>
              <strong>${timeTotalModal} min</strong>
            </div>
            <div class="modal-ido-progress-bg">
              <div class="modal-ido-progress-fill" style="width: ${tNormPercent}%;"></div>
            </div>
          </div>
        </div>
      </div>

      ${heroImageHtml}

      <div class="recetario-modal-columns">
        <!-- Columna Izquierda: Ingredientes -->
        <div class="recetario-col-ingredients">
          <h4 class="recetario-section-title">
            <span>Ingredientes Requeridos</span>
            <span class="count-tag">${rawIngsCount}</span>
          </h4>
          <ul class="recetario-ingredients-list">
            ${ingredientsHtml}
          </ul>
        </div>

        <!-- Columna Derecha: Pasos -->
        <div class="recetario-col-steps">
          <h4 class="recetario-section-title">
            <span>Instrucciones Paso a Paso</span>
            <span class="count-tag">${stepsCountModal}</span>
          </h4>
          <ol class="recetario-steps-list">
            ${stepsHtml}
          </ol>
        </div>
      </div>

      <div style="margin-top: 1.5rem; text-align: center; border-top: 1px dashed rgba(0,0,0,0.1); padding-top: 1rem;">
        <a href="${r.sourceUrl || '#'}" target="_blank" rel="noopener noreferrer" style="font-size: 0.8rem; color: #8A7B72; text-decoration: none;">
          Receta original publicada en <strong>${platform}</strong> &rarr;
        </a>
      </div>
    `;

    modal.classList.add('open');
    document.body.classList.add('modal-open');
  }
};

document.addEventListener('DOMContentLoaded', () => {
  RecetarioModule.init();
});
