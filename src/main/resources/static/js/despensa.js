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
    searchQuery: ''
  },

  async init() {
    AuthModule.init();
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

    // Asegurar no duplicados entre ambas listas al cargar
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
      searchInput.addEventListener('input', (e) => {
        this.state.searchQuery = e.target.value.trim().toLowerCase();
        this.renderCatalogPicker();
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
        this.applyPreset(['Huevos', 'Papa / Patata', 'Cebolla', 'Aceite de Oliva', 'Sal', 'Arroz'], ['Pechuga de Pollo', 'Tomate']);
      });
    }

    const presetMed = document.getElementById('preset-mediterranean');
    if (presetMed) {
      presetMed.addEventListener('click', () => {
        this.applyPreset(['Tomate', 'Queso Mozzarella', 'Albahaca', 'Aceite de Oliva', 'Sal', 'Ajo'], ['Pasta / Espagueti', 'Limón']);
      });
    }

    const presetFit = document.getElementById('preset-fitness');
    if (presetFit) {
      presetFit.addEventListener('click', () => {
        this.applyPreset(['Pechuga de Pollo', 'Brócoli', 'Huevos', 'Espinaca', 'Avena'], ['Salmón', 'Aguacate / Palta']);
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
      this.state.allIngredientsMaster = data || [];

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
      console.error('Error cargando catalogo:', err);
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
      list = list.filter(i => i.name.toLowerCase().includes(this.state.searchQuery));
    }

    if (list.length === 0) {
      grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; color: var(--text-subtle); font-size: 0.88rem; padding: 1.5rem;">No se encontraron ingredientes con ese nombre. ¡Puedes agregarlo con los botones superiores!</div>';
      return;
    }

    list.forEach(ing => {
      const card = document.createElement('div');
      card.className = 'picker-ingredient-item';

      const norm = ing.name.trim().toLowerCase();
      const isExist = this.state.existingIngredients.some(i => i.trim().toLowerCase() === norm);
      const isPot = this.state.potentialIngredients.some(i => i.trim().toLowerCase() === norm);

      let statusBadge = '';
      if (isExist) statusBadge = '<span class="status-tag tag-matched" style="font-size: 0.7rem; margin-top: 2px;">En Casa ✅</span>';
      else if (isPot) statusBadge = '<span class="status-tag tag-potential" style="font-size: 0.7rem; margin-top: 2px;">Por Comprar 🛒</span>';

      card.innerHTML = `
        <div class="picker-item-info">
          <span class="picker-item-name">${ing.name}</span>
          <span class="picker-item-category">${ing.category}</span>
          ${statusBadge}
        </div>
        <div class="picker-item-actions">
          <button class="btn-picker-action btn-add-exist" title="Agregar a lo que tienes en casa">🥬 En Casa</button>
          <button class="btn-picker-action btn-add-pot" title="Agregar a lo que podrías comprar">🛒 Comprar</button>
        </div>
      `;

      card.querySelector('.btn-add-exist').addEventListener('click', () => {
        this.addIngredient(ing.name, 'existing');
      });

      card.querySelector('.btn-add-pot').addEventListener('click', () => {
        this.addIngredient(ing.name, 'potential');
      });

      grid.appendChild(card);
    });
  },

  addIngredient(name, targetGrid) {
    if (!name || !name.trim()) return;
    const clean = name.trim();
    const norm = clean.toLowerCase();

    if (targetGrid === 'existing') {
      if (this.state.existingIngredients.some(i => i.toLowerCase() === norm)) {
        this.showToast(`"${clean}" ya está en lo que tienes en casa`, 'warning');
        return;
      }
      // Si estaba en potenciales, removerlo de ahí
      this.state.potentialIngredients = this.state.potentialIngredients.filter(i => i.toLowerCase() !== norm);
      this.state.existingIngredients.push(clean);
      this.showToast(`"${clean}" añadido a tu despensa 🥬`, 'success');
    } else {
      if (this.state.potentialIngredients.some(i => i.toLowerCase() === norm)) {
        this.showToast(`"${clean}" ya está en tus ingredientes por comprar`, 'warning');
        return;
      }
      // Si estaba en existentes, removerlo de ahí
      this.state.existingIngredients = this.state.existingIngredients.filter(i => i.toLowerCase() !== norm);
      this.state.potentialIngredients.push(clean);
      this.showToast(`"${clean}" añadido a lista por comprar 🛒`, 'success');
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
      this.showToast(`"${removed[0]}" eliminado de la lista`, 'warning');
    }
    this.renderAll();
    this.persistLocalState();
  },

  moveIngredient(index, fromGrid) {
    if (fromGrid === 'existing') {
      const [item] = this.state.existingIngredients.splice(index, 1);
      this.state.potentialIngredients.push(item);
      this.showToast(`"${item}" movido a por comprar 🛒`, 'success');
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
    if (AuthModule.currentUser && AuthModule.token) {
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
      window.location.href = 'index.html';
    }, 350);
  },

  renderAll() {
    this.renderCuadrillas();
    this.renderCatalogPicker();
  },

  renderCuadrillas() {
    // Cuadrilla Izquierda: Existentes
    const trayExist = document.getElementById('pantry-existing-tray');
    const badgeExist = document.getElementById('pantry-existing-count');
    const dockExist = document.getElementById('dock-existing-count');

    if (badgeExist) badgeExist.textContent = `${this.state.existingIngredients.length} ingredientes`;
    if (dockExist) dockExist.textContent = this.state.existingIngredients.length;

    if (trayExist) {
      if (this.state.existingIngredients.length === 0) {
        trayExist.innerHTML = '<span class="tray-empty-notice">Aún no has añadido ingredientes. Usa el buscador o pulsa en los ingredientes sugeridos.</span>';
      } else {
        trayExist.innerHTML = '';
        this.state.existingIngredients.forEach((item, idx) => {
          const pill = document.createElement('div');
          pill.className = 'inventory-pill pill-existing';
          pill.innerHTML = `
            <span>🥬 ${item}</span>
            <button class="pill-move-btn" title="Mover a Por Comprar">➡️ Comprar</button>
            <button class="pill-remove-btn" title="Eliminar ingrediente">&times;</button>
          `;
          pill.querySelector('.pill-move-btn').addEventListener('click', () => this.moveIngredient(idx, 'existing'));
          pill.querySelector('.pill-remove-btn').addEventListener('click', () => this.removeIngredient(idx, 'existing'));
          trayExist.appendChild(pill);
        });
      }
    }

    // Cuadrilla Derecha: Potenciales
    const trayPot = document.getElementById('pantry-potential-tray');
    const badgePot = document.getElementById('pantry-potential-count');
    const dockPot = document.getElementById('dock-potential-count');

    if (badgePot) badgePot.textContent = `${this.state.potentialIngredients.length} ingredientes`;
    if (dockPot) dockPot.textContent = this.state.potentialIngredients.length;

    if (trayPot) {
      if (this.state.potentialIngredients.length === 0) {
        trayPot.innerHTML = '<span class="tray-empty-notice">No has añadido ingredientes por comprar.</span>';
      } else {
        trayPot.innerHTML = '';
        this.state.potentialIngredients.forEach((item, idx) => {
          const pill = document.createElement('div');
          pill.className = 'inventory-pill pill-potential';
          pill.innerHTML = `
            <span>🛒 ${item}</span>
            <button class="pill-move-btn" title="Mover a Tengo en Casa">⬅️ En Casa</button>
            <button class="pill-remove-btn" title="Eliminar ingrediente">&times;</button>
          `;
          pill.querySelector('.pill-move-btn').addEventListener('click', () => this.moveIngredient(idx, 'potential'));
          pill.querySelector('.pill-remove-btn').addEventListener('click', () => this.removeIngredient(idx, 'potential'));
          trayPot.appendChild(pill);
        });
      }
    }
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
