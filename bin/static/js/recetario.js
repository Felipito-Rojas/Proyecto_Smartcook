/**
 * =========================================================================
 * SMARTCOOKIA 2.0 - GRAN RECETARIO DE LA DESPENSA (recetario.html)
 * SCRIPT COMPARADOR DE STRINGS DE ALTA PRECISIÓN PARA RECETAS EN ESPAÑOL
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

// Limpia cantidades y unidades para aislar el nombre del ingrediente
function cleanIngredientName(rawIng) {
  if (!rawIng) return '';
  let str = normalizeStr(rawIng);
  // Eliminar números y fracciones
  str = str.replace(/\b\d+(\/\d+)?\b/g, '');
  // Eliminar medidas comunes en español
  const units = [
    'kg', 'kilos', 'kilo', 'gramos', 'gramo', 'gr', 'g', 'mg',
    'litros', 'litro', 'l', 'ml', 'cc', 'taza', 'tazas',
    'cucharada', 'cucharadas', 'cucharadita', 'cucharaditas', 'cda', 'cdta',
    'pizca', 'pizcas', 'diente', 'dientes', 'unidad', 'unidades', 'chorrito',
    'ramita', 'ramitas', 'hoja', 'hojas', 'vaso', 'vasos', 'bote', 'botes',
    'lata', 'latas', 'paquete', 'paquetes', 'loncha', 'lonchas', 'rebanada',
    'rebanadas', 'trozo', 'trozos', 'al gusto', 'opcional', 'fresco', 'picado',
    'rallado', 'cortado', 'pelado', 'cocido', 'para freir', 'a temperatura ambiente'
  ];
  for (const unit of units) {
    const reg = new RegExp(`\\b${unit}\\b`, 'gi');
    str = str.replace(reg, '');
  }
  return str.replace(/\s+/g, ' ').trim();
}

const RecetarioModule = {
  state: {
    userIngredients: [],        // Ingredientes en la despensa del usuario
    allSpanishRecipes: [],      // Catálogo de recetas en español
    processedRecipes: [],       // Recetas con cálculo de afinidad de strings
    filteredRecipes: [],        // Recetas filtradas según pestaña activa
    activeMatchFilter: 'ALL',   // 'ALL' | '100' | 'ALMOST'
    currentPageSpread: 1,       // Pliego actual del libro (1 pliego = 2 páginas)
    recipesPerPageSpread: 6,    // 3 recetas en pág izquierda, 3 en pág derecha (aprovechando el espacio)
    totalSpreads: 1
  },

  async init() {
    if (typeof AuthModule !== 'undefined') {
      AuthModule.init();
    }
    this.loadUserPantry();
    this.bindEvents();
    this.renderPantrySummaryBar();
    await this.loadSpanishRecipes();
    this.executeStringComparator();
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
      bar.innerHTML = `<span style="font-size: 0.8rem; color: #8C7B73; font-style: italic;">Sin ingredientes seleccionados (mostrando recetario completo).</span>`;
      if (subtitle) {
        subtitle.textContent = `Explorando todo el recetario en español. Agrega ingredientes desde tu despensa para ver compatibilidad.`;
      }
      return;
    }

    bar.innerHTML = this.state.userIngredients.map(ing => `
      <span style="display: inline-flex; align-items: center; padding: 0.2rem 0.6rem; background: #FFF1EE; border: 1px solid rgba(224,90,71,0.25); border-radius: 999px; font-size: 0.78rem; font-weight: 700; color: #A83827;">
        ${ing}
      </span>
    `).join('');

    if (subtitle) {
      subtitle.innerHTML = `Comparando tus <strong>${this.state.userIngredients.length} ingredientes</strong> con el recetario en español.`;
    }
  },

  async loadSpanishRecipes() {
    try {
      const res = await fetch('/api/recipes?catalog=es&limit=400');
      if (!res.ok) throw new Error('Error al cargar recetas en español');
      const data = await res.json();
      this.state.allSpanishRecipes = Array.isArray(data) ? data : (data.recipes || []);
    } catch (err) {
      console.warn('Error al cargar recetas en español:', err);
      this.state.allSpanishRecipes = [];
    }
  },

  /**
   * =========================================================================
   * SCRIPT COMPARADOR DE STRINGS DE ALTA PRECISIÓN (IA)
   * =========================================================================
   * Cruza cada ingrediente seleccionado por el usuario con cada ingrediente
   * de cada receta en español.
   */
  executeStringComparator() {
    const userTokens = this.state.userIngredients.map(ing => {
      const clean = cleanIngredientName(ing);
      return {
        original: ing,
        cleaned: clean,
        tokens: clean.split(' ').filter(w => w.length > 2)
      };
    });

    const evaluated = [];

    for (const recipe of this.state.allSpanishRecipes) {
      const rawRecipeIngs = recipe.ingredients || [];
      if (rawRecipeIngs.length === 0) continue;

      const matchedList = [];
      const missingList = [];

      for (const recipeIng of rawRecipeIngs) {
        const cleanedRecipeIng = cleanIngredientName(recipeIng);
        let isMatch = false;
        let matchedUserToken = null;

        // Comprobación de cruce de strings
        for (const userItem of userTokens) {
          // 1. Coincidencia directa de substring completa
          if (cleanedRecipeIng.includes(userItem.cleaned) || userItem.cleaned.includes(cleanedRecipeIng)) {
            isMatch = true;
            matchedUserToken = userItem.original;
            break;
          }

          // 2. Coincidencia de tokens clave (raíces de palabras)
          for (const token of userItem.tokens) {
            if (cleanedRecipeIng.includes(token)) {
              isMatch = true;
              matchedUserToken = userItem.original;
              break;
            }
          }
          if (isMatch) break;
        }

        if (isMatch) {
          matchedList.push({
            raw: recipeIng,
            userIng: matchedUserToken
          });
        } else {
          missingList.push(recipeIng);
        }
      }

      const totalCount = rawRecipeIngs.length;
      const matchedCount = matchedList.length;
      const missingCount = missingList.length;
      const matchScore = totalCount > 0 ? Math.round((matchedCount / totalCount) * 100) : 0;

      evaluated.push({
        recipe,
        totalIngredients: totalCount,
        matchedCount,
        missingCount,
        matchedList,
        missingList,
        matchScore,
        is100Percent: missingCount === 0 && matchedCount > 0,
        isMissingOne: missingCount === 1 && matchedCount > 0
      });
    }

    // Ordenar con prioridad:
    // 1. Recetas 100% listas
    // 2. Recetas con falta de 1 ingrediente
    // 3. Mayor número de coincidencias y mayor porcentaje
    evaluated.sort((a, b) => {
      if (a.is100Percent && !b.is100Percent) return -1;
      if (!a.is100Percent && b.is100Percent) return 1;

      if (a.isMissingOne && !b.isMissingOne) return -1;
      if (!a.isMissingOne && b.isMissingOne) return 1;

      if (b.matchedCount !== a.matchedCount) {
        return b.matchedCount - a.matchedCount;
      }
      return b.matchScore - a.matchScore;
    });

    this.state.processedRecipes = evaluated;
  },

  applyMatchFilter() {
    const filter = this.state.activeMatchFilter;
    let list = this.state.processedRecipes;

    if (filter === '100') {
      list = list.filter(item => item.is100Percent);
    } else if (filter === 'ALMOST') {
      list = list.filter(item => item.isMissingOne);
    }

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

    // Números de página del libro (pág 1, pág 2, etc.)
    const leftNum = (spreadIdx - 1) * 2 + 1;
    const rightNum = leftNum + 1;
    if (leftPageNum) leftPageNum.textContent = `Pág. ${leftNum}`;
    if (rightPageNum) rightPageNum.textContent = `Pág. ${rightNum}`;

    if (indicator) {
      indicator.textContent = `Pliego ${spreadIdx} de ${totalSpreads} (${this.state.filteredRecipes.length} recetas en español)`;
    }

    if (prevBtn) prevBtn.disabled = (spreadIdx <= 1);
    if (nextBtn) nextBtn.disabled = (spreadIdx >= totalSpreads);

    const startIndex = (spreadIdx - 1) * this.state.recipesPerPageSpread;
    const spreadRecipes = this.state.filteredRecipes.slice(startIndex, startIndex + this.state.recipesPerPageSpread);

    // Dividir en 3 para página izquierda y 3 para página derecha (aprovechando el espacio)
    const leftRecipes = spreadRecipes.slice(0, 3);
    const rightRecipes = spreadRecipes.slice(3, 6);

    if (this.state.filteredRecipes.length === 0) {
      leftSlot.innerHTML = `
        <div style="text-align: center; padding: 3rem 1rem; color: #8A7B72;">
          <h3 style="font-family: var(--font-display); font-size: 1.2rem; color: #4A3E37; margin-bottom: 0.5rem;">Sin recetas para este filtro</h3>
          <p style="font-size: 0.85rem;">Prueba seleccionando "Todas con Coincidencias" o agrega más ingredientes a tu despensa.</p>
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

  /**
   * Renderiza una receta en el libro.
   * ADAPTABILIDAD REQUERIDA POR EL USUARIO:
   * "si no tiene imagen, que sea adaptable y que no salga y solo se muestre texto"
   */
  renderRecipeBookCard(item) {
    const r = item.recipe;
    const hasValidImage = Boolean(r.imageUrl && r.imageUrl.trim().length > 0);
    const isTextOnlyClass = !hasValidImage ? 'recipe-text-only' : '';

    let matchPillHtml = '';
    if (item.is100Percent) {
      matchPillHtml = `<span class="recipe-match-pill match-100">✓ 100% en tu Despensa</span>`;
    } else if (item.isMissingOne) {
      matchPillHtml = `<span class="recipe-match-pill match-almost">! Falta 1 Ingrediente</span>`;
    } else {
      matchPillHtml = `<span class="recipe-match-pill match-partial">${item.matchedCount} de ${item.totalIngredients} ingredientes</span>`;
    }

    const platform = r.sourcePlatform || 'Recetario Tradicional';
    const timeDisplay = r.totalTimeMinutes ? `${r.totalTimeMinutes} min` : 'Tiempo medio';
    const stepsCount = (r.instructions || []).length;

    // Resumen de ingredientes coincidentes
    const matchedNames = item.matchedList.slice(0, 3).map(m => m.userIng || cleanIngredientName(m.raw)).join(', ');
    const matchedNote = matchedNames.length > 0 ? `Tienes: <strong>${matchedNames}</strong>` : '';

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
              <span style="font-size: 0.68rem; font-weight: 800; color: #9C721D; text-transform: uppercase;">${platform}</span>
              ${matchPillHtml}
            </div>
            <h4 class="book-recipe-title">${r.title}</h4>
            ${matchedNote ? `<p style="font-size: 0.76rem; color: #4A3E37; margin: 0 0 0.4rem 0;">${matchedNote}</p>` : ''}
          </div>
          <div style="display: flex; align-items: center; justify-content: space-between; font-size: 0.72rem; color: #8A7B72; border-top: 1px dashed rgba(0,0,0,0.08); padding-top: 0.4rem; margin-top: 0.3rem;">
            <span>${timeDisplay} &bull; ${stepsCount} pasos</span>
            <span style="color: var(--color-primary); font-weight: 700;">Abrir receta &rarr;</span>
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
    const item = this.state.processedRecipes.find(p => p.recipe.id === recipeId);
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

    // Encabezado estándar
    if (tagEl) tagEl.textContent = `${platform} • Recetario en Español`;
    if (titleEl) titleEl.textContent = r.title || 'Receta en Español';
    if (subtitleEl) {
      subtitleEl.textContent = `${totalTime} de preparación • ${difficulty} • ${(r.ingredients || []).length} ingredientes requeridos`;
    }

    // Banner de afinidad con la despensa
    let affinityBannerHtml = '';
    if (item.is100Percent) {
      affinityBannerHtml = `
        <div class="recetario-affinity-banner affinity-100">
          <span>✓ ¡100% Preparable! Tienes todos los ingredientes necesarios en tu despensa.</span>
          <span style="font-size: 0.74rem; text-transform: uppercase; background: #2E7D32; color: #FFF; padding: 0.2rem 0.55rem; border-radius: 4px;">Listo para cocinar</span>
        </div>
      `;
    } else if (item.isMissingOne) {
      const missingName = item.missingList[0] || '1 ingrediente';
      affinityBannerHtml = `
        <div class="recetario-affinity-banner affinity-almost">
          <span>! Casi lista: Te falta únicamente <strong>${missingName}</strong> para completarla.</span>
          <span style="font-size: 0.74rem; text-transform: uppercase; background: #E68A00; color: #FFF; padding: 0.2rem 0.55rem; border-radius: 4px;">Falta 1</span>
        </div>
      `;
    } else {
      affinityBannerHtml = `
        <div class="recetario-affinity-banner affinity-partial">
          <span>Coincidencia con tu despensa: Tienes <strong>${item.matchedCount} de ${item.totalIngredients}</strong> ingredientes requeridos.</span>
          <span style="font-size: 0.74rem; text-transform: uppercase; background: #8C7B73; color: #FFF; padding: 0.2rem 0.55rem; border-radius: 4px;">${item.matchScore}% Afin</span>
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

    // Lista de ingredientes enriquecida
    const ingsList = r.ingredients || [];
    const ingredientsHtml = ingsList.length > 0 ? ingsList.map(ing => {
      const isMatched = item.matchedList.some(m => m.raw === ing);
      return `
        <li class="recetario-ing-item ${isMatched ? 'in-pantry' : 'missing'}">
          <span class="ing-text">${ing}</span>
          <span class="ing-status-tag">${isMatched ? '✓ En despensa' : 'Por conseguir'}</span>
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

    body.innerHTML = `
      ${affinityBannerHtml}

      <!-- Métricas Clave de la Receta -->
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
          <span class="metric-label">Dificultad</span>
          <span class="metric-val">${difficulty}</span>
        </div>
      </div>

      ${heroImageHtml}

      <!-- Cuadrícula en dos columnas con fondo habitual -->
      <div class="recetario-detail-grid">
        <!-- Columna Izquierda: Ingredientes -->
        <div class="recetario-detail-column">
          <h4 class="recetario-column-title">
            <span>Ingredientes</span>
            <span style="font-size: 0.76rem; font-weight: 600; color: #8C7B73;">${ingsList.length} items</span>
          </h4>
          <ul class="recetario-ingredients-list">
            ${ingredientsHtml}
          </ul>
        </div>

        <!-- Columna Derecha: Preparación Paso a Paso -->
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
