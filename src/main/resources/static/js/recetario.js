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

const RecetarioModule = {
  state: {
    userIngredients: [],        // Ingredientes limpios seleccionados en sesión
    processedRecipes: [],       // Recetas evaluadas por afinidad
    filteredRecipes: [],        // Recetas filtradas según pestaña activa
    activeMatchFilter: 'ALL',   // 'ALL' | '100' | 'ALMOST'
    activeDifficultyFilter: 'TODAS', // 'TODAS' | 'Simple' | 'Medio' | 'Alto' | 'Experto'
    total100Count: 0,
    totalMissingOneCount: 0,
    currentPageSpread: 1,       // Pliego actual del libro (1 pliego = 2 páginas)
    recipesPerPageSpread: 6,    // 3 recetas en pág izquierda, 3 en pág derecha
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
        ${ing}
      </span>
    `).join('');

    if (subtitle) {
      subtitle.innerHTML = `Comparando tus <strong>${this.state.userIngredients.length} ingredientes</strong> contra más de 16.800 recetas normalizadas en español.`;
    }
  },

  /**
   * Consulta el nuevo algoritmo de despensa en PostgreSQL
   */
  async fetchPantryMatchedRecipes() {
    this.state.isLoading = true;
    const leftSlot = document.getElementById('recipes-slot-left');
    const rightSlot = document.getElementById('recipes-slot-right');
    if (leftSlot) {
      leftSlot.innerHTML = `<div style="text-align: center; padding: 3rem 1rem; color: #8A7B72;"><p style="font-size: 1rem; font-weight: 700;">Analizando despensa contra el recetario...</p></div>`;
    }
    if (rightSlot) rightSlot.innerHTML = '';

    // Si el usuario no tiene ingredientes, cargar recetas populares en español
    if (this.state.userIngredients.length === 0) {
      try {
        const res = await fetch('/api/recipes/spanish?limit=120');
        const list = await res.json();
        this.state.processedRecipes = (Array.isArray(list) ? list : []).map(r => ({
          recipe: r,
          totalIngredients: (r.ingredients || []).length,
          matchedCount: 0,
          missingCount: (r.ingredients || []).length,
          matchScore: 0,
          is100Percent: false,
          isMissingOne: false,
          matchedNormalizedIngredients: [],
          rawIngredients: r.ingredients || []
        }));
      } catch (err) {
        console.warn('Error al cargar recetas base:', err);
        this.state.processedRecipes = [];
      }
      this.state.isLoading = false;
      return;
    }

    try {
      // Llamar al endpoint /api/recipes/pantry-match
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
        // Envolver en formato homogéneo para la vista
        const recipeObj = {
          id: String(item.id),
          title: item.title,
          description: item.description,
          imageUrl: item.imageUrl,
          sourcePlatform: item.sourcePlatform || 'Recetario Tradicional',
          sourceUrl: item.sourceUrl,
          totalTimeMinutes: item.totalMinutes || 30,
          prepTimeMinutes: item.prepTimeMinutes || 15,
          difficulty: item.difficulty || 'Media',
          idoScore: item.idoScore !== undefined ? Number(item.idoScore) : 5.0,
          idoTier: item.idoTier || 'Medio',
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
          idoScore: recipeObj.idoScore,
          idoTier: recipeObj.idoTier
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
   * Fallback de comparación en cliente cruzando ingredientes normalizados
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

        evaluated.push({
          recipe: r,
          totalIngredients: total,
          matchedCount: matched,
          missingCount: missing,
          matchScore: score,
          is100Percent: missing === 0 && matched > 0,
          isMissingOne: missing === 1 && matched > 0,
          matchedNormalizedIngredients: matchedNorms,
          rawIngredients: r.ingredients || []
        });
      }

      // Orden por defecto: menor faltantes y de fácil a más difícil
      evaluated.sort((a, b) => {
        if (a.missingCount !== b.missingCount) {
          return a.missingCount - b.missingCount;
        }
        const scoreA = Number((a.recipe && a.recipe.idoScore) || a.idoScore || 5.0);
        const scoreB = Number((b.recipe && b.recipe.idoScore) || b.idoScore || 5.0);
        return scoreA - scoreB;
      });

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
      const tier = ((item.recipe && item.recipe.idoTier) || item.idoTier || '').toLowerCase();
      const diff = ((item.recipe && item.recipe.difficulty) || item.difficulty || '').toLowerCase();
      const score = Number((item.recipe && item.recipe.idoScore) || item.idoScore || 5.0);

      if (tier === 'simple' || score <= 3.5 || diff.includes('fácil') || diff.includes('facil')) {
        counts.Simple++;
      } else if (tier === 'medio' || (score > 3.5 && score <= 6.5) || diff.includes('media') || diff.includes('medio')) {
        counts.Medio++;
      } else if (tier === 'alto' || (score > 6.5 && score <= 8.5) || diff.includes('alta') || diff.includes('difícil') || diff.includes('dificil')) {
        counts.Alto++;
      } else {
        counts.Experto++;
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

    if (diffFilter && diffFilter !== 'TODAS') {
      const target = diffFilter.toLowerCase();
      list = list.filter(item => {
        const tier = ((item.recipe && item.recipe.idoTier) || item.idoTier || '').toLowerCase();
        const diff = ((item.recipe && item.recipe.difficulty) || item.difficulty || '').toLowerCase();
        const score = Number((item.recipe && item.recipe.idoScore) || item.idoScore || 5.0);

        if (tier === target || diff === target) return true;
        if (target === 'simple') return score <= 3.5 || diff.includes('fácil') || diff.includes('facil');
        if (target === 'medio') return (score > 3.5 && score <= 6.5) || diff.includes('media') || diff.includes('medio');
        if (target === 'alto') return (score > 6.5 && score <= 8.5) || diff.includes('alta') || diff.includes('difícil') || diff.includes('dificil');
        if (target === 'experto') return score > 8.5 || diff.includes('muy difícil') || diff.includes('experto');

        return false;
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
    const leftSlot = document.getElementById('recipes-slot-left');
    const rightSlot = document.getElementById('recipes-slot-right');
    const leftPageNum = document.getElementById('page-num-left');
    const rightPageNum = document.getElementById('page-num-right');
    const indicator = document.getElementById('book-page-indicator');
    const prevBtn = document.getElementById('btn-page-prev');
    const nextBtn = document.getElementById('btn-page-next');

    if (!leftSlot || !rightSlot) return;

    const spreadIdx = this.state.currentPageSpread;
    const totalSpreads = this.state.totalSpreads;

    const leftNum = (spreadIdx - 1) * 2 + 1;
    const rightNum = leftNum + 1;
    if (leftPageNum) leftPageNum.textContent = `Pág. ${leftNum}`;
    if (rightPageNum) rightPageNum.textContent = `Pág. ${rightNum}`;

    if (indicator) {
      indicator.textContent = `Pliego ${spreadIdx} de ${totalSpreads} (${this.state.filteredRecipes.length} recetas)`;
    }

    if (prevBtn) prevBtn.disabled = (spreadIdx <= 1);
    if (nextBtn) nextBtn.disabled = (spreadIdx >= totalSpreads);

    const startIndex = (spreadIdx - 1) * this.state.recipesPerPageSpread;
    const spreadRecipes = this.state.filteredRecipes.slice(startIndex, startIndex + this.state.recipesPerPageSpread);

    const leftRecipes = spreadRecipes.slice(0, 3);
    const rightRecipes = spreadRecipes.slice(3, 6);

    if (this.state.filteredRecipes.length === 0) {
      const diffName = this.state.activeDifficultyFilter !== 'TODAS' ? ` con dificultad "${this.state.activeDifficultyFilter}"` : '';
      const matchName = this.state.activeMatchFilter === '100' ? ' 100% preparables' : (this.state.activeMatchFilter === 'ALMOST' ? ' con 1 ingrediente faltante' : '');
      leftSlot.innerHTML = `
        <div style="text-align: center; padding: 3rem 1rem; color: #8A7B72;">
          <h3 style="font-family: var(--font-display); font-size: 1.25rem; color: #4A3E37; margin-bottom: 0.5rem;">No se encontraron recetas${matchName}${diffName}</h3>
          <p style="font-size: 0.88rem; line-height: 1.5; max-width: 440px; margin: 0 auto;">Prueba seleccionando otra dificultad o pulsa <strong>"Todas"</strong> para explorar todo el repertorio disponible con tu despensa.</p>
        </div>
      `;
      rightSlot.innerHTML = '';
      return;
    }

    leftSlot.innerHTML = leftRecipes.map(item => this.renderRecipeBookCard(item)).join('');
    rightSlot.innerHTML = rightRecipes.map(item => this.renderRecipeBookCard(item)).join('');

    // Asignar clics para abrir modal de detalle
    document.querySelectorAll('.book-recipe-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-recipe-id');
        this.openRecipeDetailModal(id);
      });
    });
  },

  renderRecipeBookCard(item) {
    const r = item.recipe;
    const hasValidImage = Boolean(r.imageUrl && r.imageUrl.trim().length > 0);
    const isTextOnlyClass = !hasValidImage ? 'recipe-text-only' : '';

    let matchPillHtml = '';
    if (item.is100Percent) {
      matchPillHtml = `<span class="recipe-match-pill match-100" style="background:#2E7D32; color:#fff; font-weight:800;">⭐ 100% en tu Despensa</span>`;
    } else if (item.isMissingOne) {
      matchPillHtml = `<span class="recipe-match-pill match-almost" style="background:#D97706; color:#fff; font-weight:800;">⚡ Falta 1 Ingrediente</span>`;
    } else {
      matchPillHtml = `<span class="recipe-match-pill match-partial">${item.matchedCount} de ${item.totalIngredients} (${item.matchScore}%)</span>`;
    }

    const platform = r.sourcePlatform || 'Cocina Tradicional';
    const timeDisplay = r.totalTimeMinutes ? `${r.totalTimeMinutes} min` : '35 min';
    const stepsCount = (r.instructions || []).length;

    // Resumen de ingredientes coincidentes en despensa
    const matchedNames = (item.matchedNormalizedIngredients || []).slice(0, 4).join(', ');
    const matchedNote = matchedNames.length > 0 ? `<p style="font-size: 0.76rem; color: #4A3E37; margin: 0 0 0.4rem 0;">En despensa: <strong>${matchedNames}</strong></p>` : '';

    return `
      <div class="book-recipe-card ${isTextOnlyClass}" data-recipe-id="${r.id}" title="Haz clic para abrir receta completa">
        ${hasValidImage ? `
          <div class="book-recipe-img-box">
            <img src="${r.imageUrl}" alt="${r.title}" loading="lazy" onerror="this.parentElement.style.display='none'; this.closest('.book-recipe-card').classList.add('recipe-text-only');">
          </div>
        ` : ''}
        <div class="book-recipe-info">
          <div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem; flex-wrap: wrap; gap: 0.25rem;">
              <div style="display: flex; align-items: center; gap: 0.35rem;">
                <span style="font-size: 0.68rem; font-weight: 800; color: #9C721D; text-transform: uppercase;">${platform}</span>
                <span class="ido-badge ido-tier-${(item.idoTier || r.idoTier || 'Medio').toLowerCase()}" style="padding: 1px 6px; font-size: 0.65rem;">
                  ⚡ ${Number(item.idoScore || r.idoScore || 5.0).toFixed(1)} &bull; ${item.idoTier || r.idoTier || 'Medio'}
                </span>
              </div>
              ${matchPillHtml}
            </div>
            <h4 class="book-recipe-title">${r.title}</h4>
            ${matchedNote}
          </div>
          <div style="display: flex; align-items: center; justify-content: space-between; font-size: 0.72rem; color: #8A7B72; border-top: 1px dashed rgba(0,0,0,0.08); padding-top: 0.4rem; margin-top: 0.3rem;">
            <span>${timeDisplay} &bull; ${stepsCount} pasos</span>
            <span style="color: var(--color-primary); font-weight: 700;">Ver preparación &rarr;</span>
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
          window.scrollTo({ top: 380, behavior: 'smooth' });
        }
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (this.state.currentPageSpread < this.state.totalSpreads) {
          this.state.currentPageSpread++;
          this.renderBookSpread();
          window.scrollTo({ top: 380, behavior: 'smooth' });
        }
      });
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
    const difficulty = r.difficulty || 'Media';

    if (tagEl) tagEl.textContent = `${platform} • Recetario en Español`;
    if (titleEl) titleEl.textContent = r.title || 'Receta en Español';
    if (subtitleEl) {
      subtitleEl.textContent = `${totalTime} de preparación • ${difficulty} • ${item.totalIngredients} ingredientes requeridos`;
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
        <div class="recetario-affinity-banner affinity-partial">
          <span>Coincidencia con tu despensa: Tienes <strong>${item.matchedCount} de ${item.totalIngredients}</strong> ingredientes requeridos (${item.matchScore}%).</span>
          <span style="font-size: 0.74rem; text-transform: uppercase; background: #8C7B73; color: #FFF; padding: 0.2rem 0.55rem; border-radius: 4px; font-weight: 800;">${item.matchScore}% Afin</span>
        </div>
      `;
    }

    // Adaptabilidad de imagen
    const hasValidImage = Boolean(r.imageUrl && r.imageUrl.trim().length > 0);
    const heroImageHtml = hasValidImage ? `
      <div class="recetario-modal-hero-img">
        <img src="${r.imageUrl}" alt="${r.title}" onerror="this.parentElement.style.display='none';">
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
          <span class="ing-text">${rawText}</span>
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
        <div class="recetario-step-text">${step}</div>
      </li>
    `).join('') : `
      <li class="recetario-step-item">
        <span class="recetario-step-num">1</span>
        <div class="recetario-step-text">Sigue las instrucciones tradicionales de preparación para ${r.title}.</div>
      </li>
    `;

    const rawIngsCount = ingsList.length;
    const stepsCountModal = stepsList.length;
    const timeTotalModal = r.totalTimeMinutes > 0 ? r.totalTimeMinutes : 35;
    const idoScoreVal = item.idoScore || r.idoScore ? Number(item.idoScore || r.idoScore) : 5.0;
    const idoTierVal = item.idoTier || r.idoTier || 'Medio';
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

      ${heroImageHtml}

      <div class="recetario-detail-grid">
        <div class="recetario-detail-column">
          <h4 class="recetario-column-title">
            <span>Ingredientes de Preparación</span>
            <span style="font-size: 0.76rem; font-weight: 600; color: #8C7B73;">${ingsList.length} items</span>
          </h4>
          <ul class="recetario-ingredients-list">
            ${ingredientsHtml}
          </ul>
        </div>

        <div class="recetario-detail-column">
          <h4 class="recetario-column-title">
            <span>Preparación Paso a Paso</span>
            <span style="font-size: 0.76rem; font-weight: 600; color: #8C7B73;">${stepsList.length} pasos</span>
          </h4>
          <ul class="recetario-steps-list">
            ${stepsHtml}
          </ul>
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
  RecetarioModule.init();
});
