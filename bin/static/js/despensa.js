/**
 * =========================================================================
 * SMARTCOOKIA 2.0 - LÓGICA DE LA DESPENSA (despensa.html)
 * =========================================================================
 */

const DespensaModule = {
  state: {
    existingIngredients: [],
    potentialIngredients: [],
    allIngredientsMaster: [],
    activeCategory: 'TODAS',
    searchQuery: '',
    pickerLimit: 48
  },

  async init() {
    if (typeof AuthModule !== 'undefined') {
      AuthModule.init();
    }
    this.loadPersistedInventory();
    this.bindEvents();
    await this.loadIngredientsMaster();
    this.renderAll();
  },

  loadPersistedInventory() {
    const savedExist = localStorage.getItem('smartcook_existing');
    const savedPot = localStorage.getItem('smartcook_potential');

    if (savedExist) {
      try { this.state.existingIngredients = JSON.parse(savedExist); } catch(e) {}
    } else {
      this.state.existingIngredients = ['Huevos', 'Papa / Patata', 'Cebolla', 'Aceite de Oliva', 'Sal'];
    }

    if (savedPot) {
      try { this.state.potentialIngredients = JSON.parse(savedPot); } catch(e) {}
    } else {
      this.state.potentialIngredients = ['Queso Parmesano', 'Pechuga de Pollo'];
    }

    this.deduplicateState();
  },

  deduplicateState() {
    const existSet = new Set();
    const cleanExist = [];
    for (const item of this.state.existingIngredients) {
      const norm = item.trim().toLowerCase();
      if (!existSet.has(norm)) {
        existSet.add(norm);
        cleanExist.push(item.trim());
      }
    }
    this.state.existingIngredients = cleanExist;

    const potSet = new Set();
    const cleanPot = [];
    for (const item of this.state.potentialIngredients) {
      const norm = item.trim().toLowerCase();
      if (!existSet.has(norm) && !potSet.has(norm)) {
        potSet.add(norm);
        cleanPot.push(item.trim());
      }
    }
    this.state.potentialIngredients = cleanPot;
  },

  bindEvents() {
    const searchInput = document.getElementById('pantry-search-input');
    const btnAddExist = document.getElementById('btn-quick-add-existing');
    const btnAddPot = document.getElementById('btn-quick-add-potential');
    const btnConfirm = document.getElementById('btn-confirm-and-optimize');

    // Buscador en tiempo real
    if (searchInput) {
      let debounceTimer;
      searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          this.state.searchQuery = e.target.value.trim().toLowerCase();
          this.state.pickerLimit = 48;
          this.renderCatalogPicker();
        }, 100);
      });

      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const val = searchInput.value.trim();
          if (val) {
            this.addIngredient(val, 'existing');
            searchInput.value = '';
            this.state.searchQuery = '';
            this.renderCatalogPicker();
          }
        }
      });
    }

    // Agregar manual con botones
    if (btnAddExist && searchInput) {
      btnAddExist.addEventListener('click', () => {
        const val = searchInput.value.trim();
        if (val) {
          this.addIngredient(val, 'existing');
          searchInput.value = '';
          this.state.searchQuery = '';
          this.renderCatalogPicker();
        } else {
          this.showToast('Escribe un ingrediente para añadir', 'warning');
        }
      });
    }

    if (btnAddPot && searchInput) {
      btnAddPot.addEventListener('click', () => {
        const val = searchInput.value.trim();
        if (val) {
          this.addIngredient(val, 'potential');
          searchInput.value = '';
          this.state.searchQuery = '';
          this.renderCatalogPicker();
        } else {
          this.showToast('Escribe un ingrediente para añadir', 'warning');
        }
      });
    }

    // Presets familiares
    const presetBasic = document.getElementById('preset-pantry-basic');
    if (presetBasic) {
      presetBasic.addEventListener('click', () => {
        this.applyPreset(['Huevos', 'Papa / Patata', 'Cebolla', 'Aceite de Oliva', 'Sal', 'Arroz', 'Leche'], ['Pechuga de Pollo', 'Tomate']);
      });
    }

    const presetMed = document.getElementById('preset-mediterranean');
    if (presetMed) {
      presetMed.addEventListener('click', () => {
        this.applyPreset(['Tomate', 'Queso Mozzarella', 'Albahaca', 'Aceite de Oliva', 'Sal', 'Ajo', 'Orégano'], ['Pasta / Espagueti', 'Limón']);
      });
    }

    const presetFit = document.getElementById('preset-fitness');
    if (presetFit) {
      presetFit.addEventListener('click', () => {
        this.applyPreset(['Pechuga de Pollo', 'Brócoli', 'Huevos', 'Espinaca', 'Avena'], ['Salmón', 'Palta']);
      });
    }

    const presetClear = document.getElementById('preset-clear-all');
    if (presetClear) {
      presetClear.addEventListener('click', () => {
        this.state.existingIngredients = [];
        this.state.potentialIngredients = [];
        this.renderAll();
        this.persistLocalState();
        this.showToast('Despensa vaciada', 'warning');
      });
    }

    // Filtros por categoría
    const catButtons = document.querySelectorAll('#ingredient-category-filter-bar .btn-category-tab');
    catButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        catButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.state.activeCategory = btn.getAttribute('data-cat');
        this.state.pickerLimit = 48;
        this.renderCatalogPicker();
      });
    });

    // Botón de Confirmación y Retorno
    if (btnConfirm) {
      btnConfirm.addEventListener('click', () => {
        this.confirmAndRedirect();
      });
    }
  },

  async loadIngredientsMaster() {
    try {
      const res = await fetch('/api/ingredients');
      const data = await res.json();
      this.state.allIngredientsMaster = Array.isArray(data) ? data : [];

      // Poblar datalist nativo
      const datalist = document.getElementById('ingredients-datalist');
      if (datalist) {
        datalist.innerHTML = '';
        this.state.allIngredientsMaster.forEach(ing => {
          const opt = document.createElement('option');
          opt.value = ing.name;
          datalist.appendChild(opt);
        });
      }

      this.renderCatalogPicker();
    } catch (err) {
      console.error('Error cargando catalogo de ingredientes:', err);
    }
  },

  renderCatalogPicker() {
    const grid = document.getElementById('pantry-catalog-picker-grid');
    if (!grid) return;
    grid.innerHTML = '';

    let list = this.state.allIngredientsMaster;

    // Filtrar por categoría
    if (this.state.activeCategory !== 'TODAS') {
      list = list.filter(i => i.category === this.state.activeCategory);
    }

    // Filtrar por búsqueda
    if (this.state.searchQuery) {
      const q = this.state.searchQuery;
      list = list.filter(i => {
        return (i.name && i.name.toLowerCase().includes(q)) ||
               (i.normalizedName && i.normalizedName.toLowerCase().includes(q)) ||
               (i.category && i.category.toLowerCase().includes(q));
      });
    }

    if (list.length === 0) {
      grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; color: var(--text-subtle); font-size: 0.88rem; padding: 1.5rem;">No se encontraron ingredientes con ese nombre. ¡Puedes agregarlo manualmente con los botones superiores!</div>';
      return;
    }

    // Paginación visual suave con DocumentFragment para cero lag
    const visibleItems = list.slice(0, this.state.pickerLimit);
    const fragment = document.createDocumentFragment();

    visibleItems.forEach(ing => {
      const card = document.createElement('div');
      card.className = 'picker-ingredient-item';

      const norm = (ing.normalizedName || ing.name || '').trim().toLowerCase();
      const isExist = this.state.existingIngredients.some(i => i.trim().toLowerCase() === norm || norm.includes(i.trim().toLowerCase()) || i.trim().toLowerCase().includes(norm));
      const isPot = !isExist && this.state.potentialIngredients.some(i => i.trim().toLowerCase() === norm || norm.includes(i.trim().toLowerCase()) || i.trim().toLowerCase().includes(norm));

      if (isExist) card.classList.add('is-selected-exist');
      else if (isPot) card.classList.add('is-selected-pot');

      const icon = ing.icon || '🥬';

      let statusHtml = '';
      if (isExist) statusHtml = '<span style="font-size: 0.72rem; color: #16502A; font-weight: 800;">✓ En despensa</span>';
      else if (isPot) statusHtml = '<span style="font-size: 0.72rem; color: #A04A00; font-weight: 800;">🛒 Por obtener</span>';

      card.innerHTML = `
        <div class="picker-item-info">
          <div class="picker-item-icon">${icon}</div>
          <span class="picker-item-name">${ing.name}</span>
          <span class="picker-item-category">${ing.category || 'Despensa'}</span>
          ${statusHtml}
        </div>
        <div class="picker-item-actions">
          <button class="btn-picker-action btn-add-exist" title="Agregar o mantener en tu despensa">${isExist ? '✓ En despensa' : 'En despensa'}</button>
          <button class="btn-picker-action btn-add-pot" title="Marcar como por obtener">${isPot ? '✓ Obtener' : 'Obtener'}</button>
        </div>
      `;

      card.querySelector('.btn-add-exist').addEventListener('click', (e) => {
        e.stopPropagation();
        this.addIngredient(ing.name, 'existing');
      });

      card.querySelector('.btn-add-pot').addEventListener('click', (e) => {
        e.stopPropagation();
        this.addIngredient(ing.name, 'potential');
      });

      fragment.appendChild(card);
    });

    grid.appendChild(fragment);

    // Botón para cargar más si hay más de 48 elementos
    if (list.length > this.state.pickerLimit) {
      const loadMoreContainer = document.createElement('div');
      loadMoreContainer.style.gridColumn = '1/-1';
      loadMoreContainer.style.textAlign = 'center';
      loadMoreContainer.style.padding = '1.25rem 0.5rem';

      const loadMoreBtn = document.createElement('button');
      loadMoreBtn.className = 'btn-preset-chip';
      loadMoreBtn.style.padding = '0.75rem 1.75rem';
      loadMoreBtn.style.fontSize = '0.9rem';
      loadMoreBtn.textContent = `📋 Mostrar más ingredientes (+${Math.min(48, list.length - this.state.pickerLimit)} de ${list.length})`;
      loadMoreBtn.addEventListener('click', () => {
        this.state.pickerLimit += 48;
        this.renderCatalogPicker();
      });

      loadMoreContainer.appendChild(loadMoreBtn);
      grid.appendChild(loadMoreContainer);
    }
  },

  addIngredient(name, targetGrid) {
    if (!name || !name.trim()) return;
    const clean = name.trim();
    const norm = clean.toLowerCase();

    if (targetGrid === 'existing') {
      if (this.state.existingIngredients.some(i => i.toLowerCase() === norm)) {
        this.showToast(`"${clean}" ya está en tu despensa`, 'warning');
        return;
      }
      this.state.potentialIngredients = this.state.potentialIngredients.filter(i => i.toLowerCase() !== norm);
      this.state.existingIngredients.push(clean);
      this.showToast(`"${clean}" añadido a tu despensa 🥬`, 'success');
    } else {
      if (this.state.potentialIngredients.some(i => i.toLowerCase() === norm)) {
        this.showToast(`"${clean}" ya está en por obtener`, 'warning');
        return;
      }
      this.state.existingIngredients = this.state.existingIngredients.filter(i => i.toLowerCase() !== norm);
      this.state.potentialIngredients.push(clean);
      this.showToast(`"${clean}" añadido a por obtener 🛒`, 'success');
    }

    this.renderAll();
    this.persistLocalState();
  },

  removeIngredient(index, targetGrid) {
    if (targetGrid === 'existing') {
      const removed = this.state.existingIngredients.splice(index, 1);
      this.showToast(`"${removed[0]}" eliminado de tu despensa`, 'warning');
    } else {
      const removed = this.state.potentialIngredients.splice(index, 1);
      this.showToast(`"${removed[0]}" eliminado de por obtener`, 'warning');
    }
    this.renderAll();
    this.persistLocalState();
  },

  moveIngredient(index, fromGrid) {
    if (fromGrid === 'existing') {
      const [item] = this.state.existingIngredients.splice(index, 1);
      this.state.potentialIngredients.push(item);
      this.showToast(`"${item}" movido a por obtener 🛒`, 'success');
    } else {
      const [item] = this.state.potentialIngredients.splice(index, 1);
      this.state.existingIngredients.push(item);
      this.showToast(`"${item}" movido a tu despensa 🥬`, 'success');
    }
    this.renderAll();
    this.persistLocalState();
  },

  applyPreset(existing, potential) {
    this.state.existingIngredients = [...existing];
    this.state.potentialIngredients = [...potential];
    this.deduplicateState();
    this.renderAll();
    this.persistLocalState();
    this.showToast('Menú predefinido cargado en tu despensa', 'success');
  },

  persistLocalState() {
    localStorage.setItem('smartcook_existing', JSON.stringify(this.state.existingIngredients));
    localStorage.setItem('smartcook_potential', JSON.stringify(this.state.potentialIngredients));

    // Si está autenticado, sincronizar en el servidor
    if (typeof AuthModule !== 'undefined' && AuthModule.currentUser && AuthModule.token) {
      fetch('/api/auth/save-inventory', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${AuthModule.token}`
        },
        body: JSON.stringify({
          existingIngredients: this.state.existingIngredients,
          potentialIngredients: this.state.potentialIngredients
        })
      }).catch(() => {});
    }
  },

  confirmAndRedirect() {
    this.persistLocalState();
    this.showToast('¡Despensa guardada! Buscando recetas...', 'success');
    setTimeout(() => {
      window.location.href = 'filtros.html?mode=pantry';
    }, 350);
  },

  renderAll() {
    this.renderCatalogPicker();
    this.renderSelectionSummary();
    this.updateDockCounts();
  },

  updateDockCounts() {
    const dockExist = document.getElementById('dock-existing-count');
    const dockPot = document.getElementById('dock-potential-count');
    if (dockExist) dockExist.textContent = this.state.existingIngredients.length;
    if (dockPot) dockPot.textContent = this.state.potentialIngredients.length;
  },

  renderSelectionSummary() {
    const container = document.getElementById('selection-summary-container');
    if (!container) return;

    const hasExist = this.state.existingIngredients.length > 0;
    const hasPot = this.state.potentialIngredients.length > 0;

    if (!hasExist && !hasPot) {
      container.innerHTML = '';
      return;
    }

    // Build existing pills
    const existPills = this.state.existingIngredients.map((item, idx) => `
      <span class="summary-pill summary-pill-exist">
        🥬 ${item}
        <button class="pill-remove-x" data-idx="${idx}" data-grid="existing" title="Quitar">&times;</button>
      </span>
    `).join('');

    // Build potential pills
    const potPills = this.state.potentialIngredients.map((item, idx) => `
      <span class="summary-pill summary-pill-pot">
        🛒 ${item}
        <button class="pill-remove-x" data-idx="${idx}" data-grid="potential" title="Quitar">&times;</button>
      </span>
    `).join('');

    container.innerHTML = `
      <div class="selection-summary-panel">
        <div class="selection-summary-title">📋 Tu Selección Actual</div>
        <div class="selection-summary-columns">
          <div class="summary-col summary-col-exist">
            <div class="summary-col-heading">🥬 En Despensa (${this.state.existingIngredients.length})</div>
            <div class="summary-pills-wrap">
              ${hasExist ? existPills : '<span class="summary-empty-hint">Sin ingredientes en despensa</span>'}
            </div>
          </div>
          <div class="summary-col summary-col-pot">
            <div class="summary-col-heading">🛒 Por Obtener (${this.state.potentialIngredients.length})</div>
            <div class="summary-pills-wrap">
              ${hasPot ? potPills : '<span class="summary-empty-hint">Sin ingredientes por obtener</span>'}
            </div>
          </div>
        </div>
      </div>
    `;

    // Bind remove buttons
    container.querySelectorAll('.pill-remove-x').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.getAttribute('data-idx'));
        const grid = btn.getAttribute('data-grid');
        this.removeIngredient(idx, grid);
      });
    });
  },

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
    }, 3000);
  }
};

document.addEventListener('DOMContentLoaded', () => {
  DespensaModule.init();
});
