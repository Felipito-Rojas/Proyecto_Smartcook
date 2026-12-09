/**
 * =========================================================================
 * SMARTCOOKIA 2.0 - LÓGICA DE LA DESPENSA PREDICTIVA EN SESIÓN (despensa.html)
 * =========================================================================
 */

function normalizeText(text) {
  if (!text) return '';
  return text.trim().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

const DespensaModule = {
  state: {
    sessionIngredients: [],     // Array de strings guardados en sesión
    allIngredientsMaster: [],   // Lista completa cargada desde /api/ingredients
    activeCategory: 'TODAS',    // Categoría activa si el buscador está vacío
    searchQuery: '',            // Búsqueda predictiva
    debounceTimer: null,
    displayLimit: 80,           // Cantidad visible actualmente
    pageSize: 80                // Incremento al pulsar 'Cargar más'
  },

  async init() {
    if (typeof AuthModule !== 'undefined') {
      AuthModule.init();
    }
    this.loadSessionPantry();
    this.bindEvents();
    await this.loadIngredientsMaster();
    this.renderSessionChips();
    this.renderCatalog();
  },

  loadSessionPantry() {
    try {
      // 1. Si hay usuario autenticado con despensa en PostgreSQL
      if (typeof AuthModule !== 'undefined' && AuthModule.currentUser && Array.isArray(AuthModule.currentUser.savedExistingIngredients) && AuthModule.currentUser.savedExistingIngredients.length > 0) {
        this.state.sessionIngredients = [...AuthModule.currentUser.savedExistingIngredients];
        this.saveSessionPantry(true);
        return;
      }

      // 2. Fallback a sesión local
      const sessionData = sessionStorage.getItem('smartcook_pantry_ingredients') || 
                          localStorage.getItem('smartcook_pantry_ingredients');
      if (sessionData) {
        this.state.sessionIngredients = JSON.parse(sessionData);
      } else {
        // Por defecto, empezar con algunos ingredientes básicos del hogar si no hay nada
        this.state.sessionIngredients = ['Huevos', 'Cebolla', 'Tomate', 'Aceite de Oliva'];
        this.saveSessionPantry();
      }
    } catch(e) {
      this.state.sessionIngredients = ['Huevos', 'Cebolla', 'Tomate', 'Aceite de Oliva'];
    }
  },

  saveSessionPantry(skipSync = false) {
    try {
      const dataStr = JSON.stringify(this.state.sessionIngredients);
      sessionStorage.setItem('smartcook_pantry_ingredients', dataStr);
      localStorage.setItem('smartcook_pantry_ingredients', dataStr);
      localStorage.setItem('smartcook_existing', dataStr);

      // Sincronización persistente en base de datos PostgreSQL si el usuario ha iniciado sesión
      if (!skipSync && typeof AuthModule !== 'undefined' && AuthModule.token) {
        fetch('/api/auth/save-inventory', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${AuthModule.token}`
          },
          body: JSON.stringify({
            existingIngredients: this.state.sessionIngredients,
            potentialIngredients: []
          })
        }).catch(() => {});
      }
    } catch(e) {
      console.warn('Error al guardar en sesión:', e);
    }
  },

  async loadIngredientsMaster() {
    try {
      const res = await fetch('/api/ingredients?limit=3000');
      if (!res.ok) throw new Error('Error al obtener catálogo de ingredientes');
      const data = await res.json();
      this.state.allIngredientsMaster = Array.isArray(data) ? data : [];
    } catch (err) {
      console.warn('No se pudo cargar /api/ingredients, usando fallback básico:', err);
      this.state.allIngredientsMaster = [
        { id: '1', name: 'Zanahoria', normalizedName: 'zanahoria', category: 'Verduras' },
        { id: '2', name: 'Tomate', normalizedName: 'tomate', category: 'Verduras' },
        { id: '3', name: 'Cebolla', normalizedName: 'cebolla', category: 'Verduras' },
        { id: '4', name: 'Huevos', normalizedName: 'huevos', category: 'Lácteos' },
        { id: '5', name: 'Pechuga de Pollo', normalizedName: 'pechuga de pollo', category: 'Proteínas' },
        { id: '6', name: 'Carne Molida', normalizedName: 'carne molida', category: 'Proteínas' },
        { id: '7', name: 'Arroz', normalizedName: 'arroz', category: 'Despensa' },
        { id: '8', name: 'Papas', normalizedName: 'papas', category: 'Verduras' },
        { id: '9', name: 'Aceite de Oliva', normalizedName: 'aceite de oliva', category: 'Condimentos' },
        { id: '10', name: 'Ajo', normalizedName: 'ajo', category: 'Verduras' }
      ];
    }
  },

  bindEvents() {
    // 1. Buscador Predictivo con input instantáneo
    const searchInput = document.getElementById('pantry-predictive-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        clearTimeout(this.state.debounceTimer);
        this.state.debounceTimer = setTimeout(() => {
          this.state.searchQuery = e.target.value.trim();
          this.state.displayLimit = this.state.pageSize; // Reset al buscar
          this.renderCatalog();
        }, 60);
      });

      // Si presiona Enter, agregar lo escrito directamente si no está
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const val = searchInput.value.trim();
          if (val.length > 0) {
            this.addIngredient(val);
            searchInput.value = '';
            this.state.searchQuery = '';
            this.state.displayLimit = this.state.pageSize;
            this.renderCatalog();
          }
        }
      });
    }

    // 2. Filtros de categoría para cuando no hay búsqueda
    const catContainer = document.getElementById('catalog-category-capsule');
    if (catContainer) {
      catContainer.querySelectorAll('.btn-catalog-cat').forEach(btn => {
        btn.addEventListener('click', () => {
          catContainer.querySelectorAll('.btn-catalog-cat').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          this.state.activeCategory = btn.getAttribute('data-cat') || 'TODAS';
          this.state.displayLimit = this.state.pageSize; // Reset al cambiar categoría
          this.renderCatalog();
        });
      });
    }

    // 3. Botón para vaciar despensa
    const clearBtn = document.getElementById('btn-clear-session-pantry');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        if (confirm('¿Deseas vaciar todos los ingredientes guardados en esta sesión?')) {
          this.state.sessionIngredients = [];
          this.saveSessionPantry();
          this.renderSessionChips();
          this.renderCatalog();
        }
      });
    }

    // 4. Botón Listo: Ir al Recetario
    const btnGo = document.getElementById('btn-go-to-recetario');
    if (btnGo) {
      btnGo.addEventListener('click', () => {
        if (this.state.sessionIngredients.length === 0) {
          if (!confirm('No has seleccionado ingredientes en tu despensa. ¿Deseas abrir el recetario de todas formas para explorar todas las recetas?')) {
            return;
          }
        }
        this.saveSessionPantry();
        window.location.href = 'recetario.html';
      });
    }

    // 5. Botones de Carga Progresiva de Ingredientes
    const loadMoreBtn = document.getElementById('btn-load-more-ingredients');
    if (loadMoreBtn) {
      loadMoreBtn.addEventListener('click', () => {
        this.state.displayLimit += this.state.pageSize;
        this.renderCatalog();
      });
    }

    const loadAllBtn = document.getElementById('btn-load-all-ingredients');
    if (loadAllBtn) {
      loadAllBtn.addEventListener('click', () => {
        this.state.displayLimit = 99999;
        this.renderCatalog();
      });
    }

    // 6. Modal y Compartir Ingredientes (WhatsApp, Correo y Portapapeles)
    const shareBtn = document.getElementById('btn-share-pantry');
    if (shareBtn) {
      shareBtn.addEventListener('click', () => this.openShareModal());
    }

    const closeShareBtn = document.getElementById('btn-close-share-modal');
    if (closeShareBtn) {
      closeShareBtn.addEventListener('click', () => this.closeShareModal());
    }

    const modalBackdrop = document.getElementById('modal-share-pantry');
    if (modalBackdrop) {
      modalBackdrop.addEventListener('click', (e) => {
        if (e.target === modalBackdrop) this.closeShareModal();
      });
    }

    const whatsappBtn = document.getElementById('btn-share-whatsapp');
    if (whatsappBtn) {
      whatsappBtn.addEventListener('click', () => this.shareViaWhatsApp());
    }

    const emailBtn = document.getElementById('btn-share-email');
    if (emailBtn) {
      emailBtn.addEventListener('click', () => this.shareViaEmail());
    }

    const copyBtn = document.getElementById('btn-share-copy');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => this.copyShareList());
    }
  },

  openShareModal() {
    const modal = document.getElementById('modal-share-pantry');
    if (!modal) return;

    if (this.state.sessionIngredients.length === 0) {
      alert('Aún no has seleccionado ningún ingrediente en tu despensa.');
      return;
    }

    const countElem = document.getElementById('share-modal-count');
    if (countElem) {
      countElem.textContent = `Ingredientes Activos (${this.state.sessionIngredients.length})`;
    }

    const previewElem = document.getElementById('share-modal-preview');
    if (previewElem) {
      previewElem.innerHTML = this.state.sessionIngredients
        .map(ing => `<div style="padding: 0.2rem 0; display: flex; align-items: center; gap: 0.4rem;">
          <span style="color: #A83827; font-weight: 700;">•</span> <span>${this.escapeHtml(ing)}</span>
        </div>`)
        .join('');
    }

    const copyBtn = document.getElementById('btn-share-copy');
    if (copyBtn) {
      copyBtn.textContent = '📋 Copiar lista al portapapeles';
    }

    modal.style.display = 'flex';
  },

  closeShareModal() {
    const modal = document.getElementById('modal-share-pantry');
    if (modal) modal.style.display = 'none';
  },

  formatShareListText() {
    const list = this.state.sessionIngredients;
    const header = `🍳 *SmartCook IA - Mis Ingredientes Seleccionados*\nTotal insumos activos: ${list.length}\n\n`;
    const items = list.map(item => `• ${item}`).join('\n');
    const footer = `\n\n📋 Mi Despensa de Familiarización — SmartCook IA`;
    return header + items + footer;
  },

  shareViaWhatsApp() {
    const text = this.formatShareListText();
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  },

  shareViaEmail() {
    const list = this.state.sessionIngredients;
    const subject = `Mis Ingredientes Seleccionados - SmartCook IA`;
    const body = `Hola,\n\nTe comparto mi lista de ingredientes activos de familiarización desde SmartCook IA (${list.length} insumos):\n\n` +
                 list.map(i => `- ${i}`).join('\n') +
                 `\n\nGenerado por SmartCook IA - Plataforma Gastronómica Inteligente.`;
    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  },

  copyShareList() {
    const text = this.formatShareListText();
    navigator.clipboard.writeText(text).then(() => {
      const copyBtn = document.getElementById('btn-share-copy');
      if (copyBtn) {
        copyBtn.textContent = '¡Copiado al portapapeles! ✓';
        setTimeout(() => {
          if (copyBtn) copyBtn.textContent = '📋 Copiar lista al portapapeles';
        }, 2500);
      }
    }).catch(err => {
      console.warn('Error al copiar:', err);
    });
  },

  escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag));
  },

  hasIngredient(name) {
    const norm = normalizeText(name);
    return this.state.sessionIngredients.some(item => normalizeText(item) === norm);
  },

  toggleIngredient(name) {
    if (this.hasIngredient(name)) {
      this.removeIngredient(name);
    } else {
      this.addIngredient(name);
    }
  },

  addIngredient(name) {
    const clean = name.trim();
    if (!clean) return;
    if (!this.hasIngredient(clean)) {
      this.state.sessionIngredients.push(clean);
      this.saveSessionPantry();
      this.renderSessionChips();
      this.renderCatalog();
    }
  },

  removeIngredient(name) {
    const norm = normalizeText(name);
    this.state.sessionIngredients = this.state.sessionIngredients.filter(
      item => normalizeText(item) !== norm
    );
    this.saveSessionPantry();
    this.renderSessionChips();
    this.renderCatalog();
  },

  renderSessionChips() {
    const container = document.getElementById('session-chips-container');
    const countTag = document.getElementById('session-count-tag');
    if (!container) return;

    const count = this.state.sessionIngredients.length;
    if (countTag) {
      countTag.textContent = `${count} guardado${count === 1 ? '' : 's'}`;
    }

    if (count === 0) {
      container.innerHTML = `
        <div class="session-chips-empty">
          No has seleccionado ingredientes todavía. Escribe a la izquierda o haz clic en las tarjetas de la derecha para agregarlos.
        </div>
      `;
      return;
    }

    container.innerHTML = this.state.sessionIngredients.map(item => `
      <span class="session-chip-item">
        <span>${item}</span>
        <button class="btn-remove-chip" data-remove="${item}" title="Quitar ${item}">&times;</button>
      </span>
    `).join('');

    container.querySelectorAll('.btn-remove-chip').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const toRemove = btn.getAttribute('data-remove');
        this.removeIngredient(toRemove);
      });
    });
  },

  renderCatalog() {
    const grid = document.getElementById('ingredients-display-grid');
    const titleText = document.getElementById('catalog-title-text');
    const subtitleText = document.getElementById('catalog-subtitle-text');
    const matchedCount = document.getElementById('catalog-matched-count');
    const loadMoreContainer = document.getElementById('catalog-load-more-container');
    const loadMoreBtn = document.getElementById('btn-load-more-ingredients');
    const loadAllBtn = document.getElementById('btn-load-all-ingredients');
    const progressText = document.getElementById('catalog-progress-text');
    if (!grid) return;

    let items = [...this.state.allIngredientsMaster];
    const query = normalizeText(this.state.searchQuery);

    if (query.length > 0) {
      // Filtrado predictivo por la palabra ingresada
      items = items.filter(ing => {
        const nameNorm = normalizeText(ing.name || '');
        const normName = normalizeText(ing.normalizedName || '');
        return nameNorm.includes(query) || normName.includes(query);
      });

      if (titleText) titleText.textContent = `Ingredientes coincidentes con «${this.state.searchQuery}»`;
      if (subtitleText) subtitleText.textContent = `Resultados predictivos en tiempo real`;
    } else {
      // Si el buscador está vacío, filtrar por categoría
      if (this.state.activeCategory !== 'TODAS') {
        const catNorm = normalizeText(this.state.activeCategory);
        items = items.filter(ing => normalizeText(ing.category || '').includes(catNorm));
        if (titleText) titleText.textContent = `Ingredientes: ${this.state.activeCategory}`;
        if (subtitleText) subtitleText.textContent = `Explora y selecciona los que tienes disponibles`;
      } else {
        if (titleText) titleText.textContent = `Catálogo de Ingredientes Disponibles`;
        if (subtitleText) subtitleText.textContent = `Haz clic sobre cualquier ingrediente para sumarlo a tu despensa`;
      }
    }

    const totalFiltered = items.length;

    if (matchedCount) {
      matchedCount.textContent = `${totalFiltered} disponible${totalFiltered === 1 ? '' : 's'}`;
    }

    if (totalFiltered === 0) {
      grid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 3rem 1rem; color: #8C7B73;">
          <p style="font-size: 1.1rem; font-weight: 700; margin-bottom: 0.5rem;">No se encontraron ingredientes con «${this.state.searchQuery}»</p>
          <p style="font-size: 0.85rem; margin-bottom: 1.25rem;">Puedes presionar Enter en la barra de búsqueda para agregarlo como ingrediente personalizado.</p>
          <button class="btn-preset-chip" onclick="DespensaModule.addIngredient('${this.state.searchQuery}')">
            + Agregar «${this.state.searchQuery}» a tu despensa
          </button>
        </div>
      `;
      if (loadMoreContainer) loadMoreContainer.style.display = 'none';
      return;
    }

    // Paginación progresiva según displayLimit
    const displayItems = items.slice(0, this.state.displayLimit);

    const fragment = document.createDocumentFragment();
    displayItems.forEach(ing => {
      const isSelected = this.hasIngredient(ing.name);
      const card = document.createElement('div');
      card.className = `ingredient-pick-card ${isSelected ? 'selected' : ''}`;
      card.setAttribute('data-name', ing.name);
      card.innerHTML = `
        <div class="ing-card-info">
          <span class="ing-card-name">${ing.name}</span>
          <span class="ing-card-category">${ing.category || 'Ingrediente'}</span>
        </div>
        <span class="ing-card-action-badge">
          ${isSelected ? '✓ En despensa' : '+ Agregar'}
        </span>
      `;
      card.addEventListener('click', () => {
        this.toggleIngredient(ing.name);
      });
      fragment.appendChild(card);
    });

    grid.innerHTML = '';
    grid.appendChild(fragment);

    // Control del Botón de Cargar Más
    if (loadMoreContainer) {
      if (displayItems.length < totalFiltered) {
        loadMoreContainer.style.display = 'flex';
        const remaining = totalFiltered - displayItems.length;
        const nextBatch = Math.min(this.state.pageSize, remaining);

        if (loadMoreBtn) {
          loadMoreBtn.style.display = 'inline-flex';
          const spanText = loadMoreBtn.querySelector('span');
          if (spanText) {
            spanText.textContent = `Cargar más ingredientes (+${nextBatch})`;
          }
        }
        if (loadAllBtn) {
          loadAllBtn.style.display = 'inline-block';
        }
        if (progressText) {
          progressText.textContent = `Mostrando ${displayItems.length} de ${totalFiltered} ingredientes disponibles`;
        }
      } else {
        // Se cargaron todos
        if (totalFiltered > this.state.pageSize) {
          loadMoreContainer.style.display = 'flex';
          if (loadMoreBtn) loadMoreBtn.style.display = 'none';
          if (loadAllBtn) loadAllBtn.style.display = 'none';
          if (progressText) {
            progressText.textContent = `✓ Mostrando todos los ${totalFiltered} ingredientes disponibles`;
          }
        } else {
          loadMoreContainer.style.display = 'none';
        }
      }
    }
  }
};

document.addEventListener('DOMContentLoaded', () => {
  DespensaModule.init();
});
