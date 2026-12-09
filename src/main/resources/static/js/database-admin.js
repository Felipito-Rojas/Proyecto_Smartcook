/**
 * =========================================================================
 * SMARTCOOKIA - PANEL ADMINISTRATIVO DE BASE DE DATOS POSTGRESQL (DOCKER / LOCAL)
 * Visor interactivo en vivo de esquemas, conteos y datos reales de tablas.
 * Exclusivo para usuarios con rol ADMIN.
 * =========================================================================
 */

const DatabaseAdmin = {
  currentTable: 'recipe',
  currentPage: 1,
  currentLimit: 25,
  currentSearch: '',
  searchDebounceTimer: null,

  tableDescriptions: {
    'recipe': 'Catálogo maestro de recetas en español e inglés',
    'ingredient_raw': 'Ingredientes crudos en texto libre scrapeados',
    'ingredient_normalized': 'Ingredientes normalizados con cantidades y marcas',
    'step': 'Pasos secuenciales de preparación culinaria',
    'category': 'Taxonomía y categorías culinarias (Carnes, Sopas, etc.)',
    'term': 'Diccionario de términos y tokens para búsqueda',
    'source': 'Portales gastronómicos de origen (Gourmet, Allrecipes, etc.)',
    'app_user': 'Usuarios registrados en el sistema y roles de acceso',
    'app_user_pantry': 'Ingredientes guardados en despensas por usuario'
  },

  async init() {
    const isAdmin = this.checkAdminAccess();
    this.bindEvents();
    if (isAdmin) {
      await this.loadStatus();
      await this.loadTableData();
      await RelationalModel.init();
    }
  },

  checkAdminAccess() {
    const gate = document.getElementById('admin-gate');
    const content = document.getElementById('admin-db-content');

    let isAdmin = false;
    const userStr = localStorage.getItem('smartcook_user');
    const token = localStorage.getItem('smartcook_token');
    if (userStr && token && !token.startsWith('guest_')) {
      try {
        const u = JSON.parse(userStr);
        if (u.role === 'ADMIN' || (u.username && u.username.toLowerCase() === 'chef_demo')) {
          isAdmin = true;
        }
      } catch (e) {}
    }

    if (isAdmin) {
      if (gate) gate.style.display = 'none';
      if (content) content.style.display = 'block';
    } else {
      if (gate) gate.style.display = 'block';
      if (content) content.style.display = 'none';
    }
    return isAdmin;
  },

  bindEvents() {
    // Botón refrescar diagnóstico
    const btnRefresh = document.getElementById('btn-db-refresh');
    if (btnRefresh) {
      btnRefresh.addEventListener('click', () => {
        this.loadStatus();
        this.loadTableData();
        RelationalModel.loadSchema();
      });
    }

    // Buscador en vivo
    const searchInput = document.getElementById('db-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        clearTimeout(this.searchDebounceTimer);
        this.searchDebounceTimer = setTimeout(() => {
          this.currentSearch = e.target.value.trim();
          this.currentPage = 1;
          this.loadTableData();
        }, 300);
      });
    }

    // Selector de límite
    const limitSelect = document.getElementById('db-select-limit');
    if (limitSelect) {
      limitSelect.addEventListener('change', (e) => {
        this.currentLimit = parseInt(e.target.value) || 25;
        this.currentPage = 1;
        this.loadTableData();
      });
    }

    // Paginación
    const btnFirst = document.getElementById('btn-page-first');
    const btnPrev = document.getElementById('btn-page-prev');
    const btnNext = document.getElementById('btn-page-next');
    const btnLast = document.getElementById('btn-page-last');

    if (btnFirst) btnFirst.addEventListener('click', () => this.goToPage(1));
    if (btnPrev) btnPrev.addEventListener('click', () => this.goToPage(this.currentPage - 1));
    if (btnNext) btnNext.addEventListener('click', () => this.goToPage(this.currentPage + 1));
    if (btnLast) btnLast.addEventListener('click', () => {
      const maxPages = parseInt(btnLast.dataset.maxPages) || 1;
      this.goToPage(maxPages);
    });

    // Botón login rápido admin desde el gate
    const btnGateLogin = document.getElementById('btn-gate-login');
    if (btnGateLogin) {
      btnGateLogin.addEventListener('click', async () => {
        if (typeof AuthModule !== 'undefined') {
          await AuthModule.login('chef_demo', 'cook1234');
          window.location.reload();
        }
      });
    }
  },

  async loadStatus() {
    const statusBadge = document.getElementById('db-status-badge');
    const statusText = document.getElementById('db-status-text');
    const versionEl = document.getElementById('db-version');
    const endpointEl = document.getElementById('db-endpoint');
    const pingEl = document.getElementById('db-ping');
    const sizeEl = document.getElementById('db-size');
    const tablesRack = document.getElementById('db-tables-grid');

    try {
      const res = await fetch('/api/db/status');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();

      if (data.connected) {
        if (statusBadge) statusBadge.className = 'db-indicator-dot online';
        if (statusText) statusText.textContent = 'PostgreSQL Activo & Conectado';
        if (versionEl) {
          const v = data.engineVersion || 'PostgreSQL 18 (Docker)';
          versionEl.textContent = v.split(',')[0].trim();
        }
        if (endpointEl) endpointEl.textContent = `${data.host}:${data.port} / ${data.database}`;
        if (pingEl) pingEl.textContent = `${data.pingMs} ms`;
        if (sizeEl) sizeEl.textContent = data.sizeOnDisk || '322 MB';

        // Renderizar tarjetas de tablas
        if (tablesRack && data.tables) {
          tablesRack.innerHTML = '';
          const tableKeys = [
            'recipe', 'ingredient_raw', 'ingredient_normalized', 'step',
            'category', 'term', 'source', 'app_user', 'app_user_pantry'
          ];

          tableKeys.forEach(t => {
            const count = data.tables[t] !== undefined ? data.tables[t] : 0;
            const card = document.createElement('div');
            card.className = `db-table-card ${t === this.currentTable ? 'active' : ''}`;
            card.dataset.table = t;
            card.innerHTML = `
              <span class="db-table-card-name">${t}</span>
              <span class="db-table-card-count">${count >= 0 ? count.toLocaleString('es-CL') : '-'}</span>
              <span class="db-table-card-desc">${this.tableDescriptions[t] || 'Tabla de sistema'}</span>
            `;

            card.addEventListener('click', () => {
              this.currentTable = t;
              this.currentPage = 1;
              this.currentSearch = '';
              const searchInput = document.getElementById('db-search-input');
              if (searchInput) searchInput.value = '';

              document.querySelectorAll('.db-table-card').forEach(c => c.classList.remove('active'));
              card.classList.add('active');

              this.loadTableData();
            });

            tablesRack.appendChild(card);
          });
        }
      }
    } catch (e) {
      console.error('Error al consultar estado de BD:', e);
      if (statusBadge) statusBadge.className = 'db-indicator-dot offline';
      if (statusText) statusText.textContent = 'Desconectado / Error';
    }
  },

  async loadTableData() {
    const tableTitle = document.getElementById('db-active-table-title');
    const tableDesc = document.getElementById('db-active-table-desc');
    const schemaStrip = document.getElementById('db-schema-strip');
    const tableHead = document.getElementById('db-table-head');
    const tableBody = document.getElementById('db-table-body');
    const pageCounter = document.getElementById('db-page-counter');
    const btnFirst = document.getElementById('btn-page-first');
    const btnPrev = document.getElementById('btn-page-prev');
    const btnNext = document.getElementById('btn-page-next');
    const btnLast = document.getElementById('btn-page-last');

    if (tableTitle) tableTitle.textContent = `Tabla: ${this.currentTable}`;
    if (tableDesc) tableDesc.textContent = this.tableDescriptions[this.currentTable] || '';

    if (tableBody) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="12" style="text-align: center; padding: 2.5rem; color: #8C7B73;">
            <div style="display: inline-block; animation: spin 1s infinite linear; font-size: 1.5rem; margin-bottom: 0.5rem;">↻</div>
            <p>Consultando registros en vivo desde PostgreSQL...</p>
          </td>
        </tr>
      `;
    }

    try {
      const token = localStorage.getItem('smartcook_token') || '';
      const url = `/api/db/table-data?table=${encodeURIComponent(this.currentTable)}&page=${this.currentPage}&limit=${this.currentLimit}${this.currentSearch ? '&search=' + encodeURIComponent(this.currentSearch) : ''}`;
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.status === 401 || res.status === 403) {
        const gate = document.getElementById('admin-gate');
        const content = document.getElementById('admin-db-content');
        if (gate) gate.style.display = 'block';
        if (content) content.style.display = 'none';
        return;
      }
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();

      if (!data.success) {
        if (tableBody) {
          tableBody.innerHTML = `
            <tr>
              <td colspan="12" style="text-align: center; padding: 2rem; color: #C2410C;">
                ❌ Error: ${data.error || 'No se pudo cargar la tabla'}
              </td>
            </tr>
          `;
        }
        return;
      }

      // 1. Renderizar esquema de columnas
      const columns = data.columns || [];
      if (schemaStrip) {
        schemaStrip.innerHTML = '<span style="font-size: 0.74rem; font-weight: 800; color: #8C7B73; text-transform: uppercase; margin-right: 0.35rem;">Esquema:</span>' +
          columns.map(c => `
            <span class="db-schema-pill" title="Nullable: ${c.nullable}">
              <span>${c.name}</span>
              <span class="db-type-badge">${c.type}</span>
            </span>
          `).join('');
      }

      // 2. Renderizar encabezados de tabla
      if (tableHead) {
        tableHead.innerHTML = `
          <tr>
            <th style="width: 50px; text-align: center;">#</th>
            ${columns.map(c => `<th>${c.name}</th>`).join('')}
          </tr>
        `;
      }

      // 3. Renderizar filas de datos
      const rows = data.rows || [];
      if (rows.length === 0) {
        if (tableBody) {
          tableBody.innerHTML = `
            <tr>
              <td colspan="${columns.length + 1}" style="text-align: center; padding: 2.5rem; color: #8C7B73;">
                No se encontraron registros en esta tabla${this.currentSearch ? ' con el filtro "' + this.currentSearch + '"' : ''}.
              </td>
            </tr>
          `;
        }
      } else {
        const offset = (this.currentPage - 1) * this.currentLimit;
        if (tableBody) {
          tableBody.innerHTML = rows.map((row, idx) => {
            const rowNum = offset + idx + 1;
            const cells = columns.map(col => {
              const val = row[col.name];
              if (val === null || val === undefined) {
                return `<td><span class="db-null-val">NULL</span></td>`;
              }
              if (typeof val === 'string' && val.includes('[') && val.includes('PROTEGIDO]')) {
                return `<td><span class="db-protected-val">${val}</span></td>`;
              }
              // Truncar textos extremadamente largos para legibilidad
              const displayVal = val.length > 80 ? val.substring(0, 77) + '...' : val;
              return `<td title="${escapeAttr(val)}">${escapeHtml(displayVal)}</td>`;
            }).join('');

            return `
              <tr>
                <td style="text-align: center; color: #8C7B73; font-weight: 700; font-size: 0.75rem;">${rowNum}</td>
                ${cells}
              </tr>
            `;
          }).join('');
        }
      }

      // 4. Actualizar paginador
      const totalPages = data.totalPages || 1;
      const totalRows = data.totalRows || 0;
      if (pageCounter) {
        const startRow = totalRows === 0 ? 0 : (this.currentPage - 1) * this.currentLimit + 1;
        const endRow = Math.min(this.currentPage * this.currentLimit, totalRows);
        pageCounter.textContent = `Mostrando ${startRow.toLocaleString('es-CL')} - ${endRow.toLocaleString('es-CL')} de ${totalRows.toLocaleString('es-CL')} filas (Pág. ${this.currentPage} de ${totalPages})`;
      }

      if (btnFirst) btnFirst.disabled = this.currentPage <= 1;
      if (btnPrev) btnPrev.disabled = this.currentPage <= 1;
      if (btnNext) btnNext.disabled = this.currentPage >= totalPages;
      if (btnLast) {
        btnLast.disabled = this.currentPage >= totalPages;
        btnLast.dataset.maxPages = totalPages;
      }

    } catch (e) {
      console.error('Error al cargar datos de tabla:', e);
      if (tableBody) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="12" style="text-align: center; padding: 2rem; color: #C2410C;">
              ❌ Error de conexión al consultar datos: ${e.message}
            </td>
          </tr>
        `;
      }
    }
  },

  goToPage(page) {
    if (page < 1) return;
    this.currentPage = page;
    this.loadTableData();
  },

  selectTableFromErd(tableName) {
    this.currentTable = tableName;
    this.currentPage = 1;
    this.currentSearch = '';
    const searchInput = document.getElementById('db-search-input');
    if (searchInput) searchInput.value = '';

    document.querySelectorAll('.db-table-card').forEach(c => {
      c.classList.toggle('active', c.dataset.table === tableName);
    });

    this.loadTableData();

    const explorer = document.querySelector('.db-explorer-panel');
    if (explorer) {
      explorer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
};

/**
 * =========================================================================
 * MODELO RELACIONAL DINÁMICO (DIAGRAMA ER INTERACTIVO EN VIVO)
 * Lee /api/db/schema desde PostgreSQL information_schema, dibuja relaciones
 * SVG 1:N, permite arrastrar entidades, hacer zoom y resaltar claves FK/PK.
 * =========================================================================
 */
const RelationalModel = {
  schema: null,
  zoom: 0.92,
  onlyKeys: false,
  selectedTable: null,
  selectedRelKey: null,
  positions: {},

  defaultLayout: {
    source:                { x: 35,   y: 35,  domain: 'Catálogo Maestro', cls: '' },
    category:              { x: 35,   y: 255, domain: 'Catálogo Maestro', cls: '' },
    recipe:                { x: 385,  y: 35,  domain: 'Entidad Central',  cls: 'core-entity' },
    ingredient_raw:        { x: 760,  y: 25,  domain: 'Detalle 1:N',      cls: '' },
    ingredient_normalized: { x: 1065, y: 25,  domain: 'NLP Norm_App 1:N', cls: '' },
    step:                  { x: 760,  y: 270, domain: 'Procedimiento 1:N',cls: '' },
    term:                  { x: 1065, y: 270, domain: 'Índices Léxicos',  cls: '' },
    app_user:              { x: 35,   y: 525, domain: 'Auth & RBAC',      cls: 'auth-entity' },
    app_user_pantry:       { x: 385,  y: 550, domain: 'Despensa 1:N',     cls: 'auth-entity' }
  },

  async init() {
    this.setupScrollReveal();
    this.bindControls();
    await this.loadSchema();
  },

  setupScrollReveal() {
    const section = document.getElementById('erd-section');
    if (!section) return;
    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            section.classList.add('is-visible');
            this.drawRelations();
            obs.unobserve(section);
          }
        });
      }, { threshold: 0.08 });
      obs.observe(section);
    } else {
      section.classList.add('is-visible');
    }
  },

  bindControls() {
    const btnToggle = document.getElementById('btn-erd-toggle-cols');
    const btnZoomIn = document.getElementById('btn-erd-zoom-in');
    const btnZoomOut = document.getElementById('btn-erd-zoom-out');
    const btnReset = document.getElementById('btn-erd-reset');

    if (btnToggle) {
      btnToggle.addEventListener('click', () => {
        this.onlyKeys = !this.onlyKeys;
        btnToggle.classList.toggle('active', this.onlyKeys);
        btnToggle.innerHTML = this.onlyKeys ? '<span>Todas las columnas</span>' : '<span>Solo PK / FK</span>';
        this.renderNodes();
        this.drawRelations();
      });
    }

    if (btnZoomIn) {
      btnZoomIn.addEventListener('click', () => this.setZoom(this.zoom + 0.1));
    }

    if (btnZoomOut) {
      btnZoomOut.addEventListener('click', () => this.setZoom(this.zoom - 0.1));
    }

    if (btnReset) {
      btnReset.addEventListener('click', () => {
        this.selectedTable = null;
        this.selectedRelKey = null;
        this.positions = {};
        this.setZoom(0.92);
        this.renderNodes();
        this.renderRelationsList();
        this.drawRelations();
      });
    }

    window.addEventListener('resize', () => {
      if (this.schema) this.drawRelations();
    });
  },

  setZoom(newZoom) {
    this.zoom = Math.max(0.55, Math.min(1.25, Math.round(newZoom * 100) / 100));
    const canvas = document.getElementById('erd-canvas');
    const zoomLabel = document.getElementById('erd-zoom-val');
    if (canvas) {
      canvas.style.transform = `scale(${this.zoom})`;
    }
    if (zoomLabel) {
      zoomLabel.textContent = `${Math.round(this.zoom * 100)}%`;
    }
  },

  async loadSchema() {
    const nodesLayer = document.getElementById('erd-nodes-layer');
    try {
      const token = localStorage.getItem('smartcook_token') || '';
      const res = await fetch('/api/db/schema', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Error al obtener esquema');

      this.schema = data;
      this.setZoom(this.zoom);
      this.renderNodes();
      this.renderRelationsList();
      requestAnimationFrame(() => this.drawRelations());
    } catch (err) {
      console.error('Error al cargar Modelo Relacional:', err);
      if (nodesLayer) {
        nodesLayer.innerHTML = `<div class="erd-loading-msg" style="color:#C2410C;">❌ No se pudo cargar el modelo relacional: ${escapeHtml(err.message)}</div>`;
      }
    }
  },

  getNodePos(tableName, index) {
    if (this.positions[tableName]) return this.positions[tableName];
    if (this.defaultLayout[tableName]) {
      return { x: this.defaultLayout[tableName].x, y: this.defaultLayout[tableName].y };
    }
    return { x: 40 + (index % 4) * 320, y: 760 + Math.floor(index / 4) * 240 };
  },

  renderNodes() {
    const nodesLayer = document.getElementById('erd-nodes-layer');
    if (!nodesLayer || !this.schema) return;

    nodesLayer.innerHTML = '';
    const tables = this.schema.tables || [];

    tables.forEach((tbl, idx) => {
      const meta = this.defaultLayout[tbl.name] || { domain: 'Tabla Public', cls: '' };
      const pos = this.getNodePos(tbl.name, idx);
      this.positions[tbl.name] = pos;

      const node = document.createElement('div');
      node.className = `erd-node ${meta.cls}`.trim();
      node.dataset.table = tbl.name;
      node.style.left = `${pos.x}px`;
      node.style.top = `${pos.y}px`;

      const cols = (tbl.columns || []).filter(c => !this.onlyKeys || c.isPrimaryKey || c.isForeignKey);
      const colsHtml = cols.map(c => {
        const rowCls = [
          'erd-col-row',
          c.isPrimaryKey ? 'is-pk' : '',
          c.isForeignKey ? 'is-fk' : ''
        ].filter(Boolean).join(' ');

        const badges = [];
        if (c.isPrimaryKey) badges.push('<span class="erd-badge pk" title="Clave Primaria">PK</span>');
        if (c.isForeignKey) badges.push(`<span class="erd-badge fk" title="Referencia a ${escapeAttr(c.referencesTable)}.${escapeAttr(c.referencesColumn)}">FK</span>`);

        return `
          <li class="${rowCls}" title="${escapeAttr(c.name)} (${escapeAttr(c.rawType || c.type)})${c.isForeignKey ? ' → ' + escapeAttr(c.referencesTable) + '.' + escapeAttr(c.referencesColumn) : ''}">
            <span class="erd-col-left">
              ${badges.join('')}
              <span class="erd-col-name">${escapeHtml(c.name)}</span>
            </span>
            <span class="erd-col-type">${escapeHtml(c.type)}</span>
          </li>
        `;
      }).join('');

      const countTxt = tbl.rowCount >= 0 ? tbl.rowCount.toLocaleString('es-CL') : '-';
      node.innerHTML = `
        <div class="erd-node-header" title="Arrastra para mover esta tabla">
          <span class="erd-node-title">${escapeHtml(tbl.name)}</span>
          <span class="erd-node-count">${countTxt}</span>
        </div>
        <ul class="erd-node-cols">${colsHtml || '<li class="erd-col-row"><span class="erd-col-type">Sin claves</span></li>'}</ul>
        <div class="erd-node-footer">
          <span class="erd-node-domain">${escapeHtml(meta.domain)}</span>
          <button type="button" class="btn-erd-inspect" data-inspect="${escapeAttr(tbl.name)}">Ver datos &rarr;</button>
        </div>
      `;

      // Clic en botón "Ver datos" salta al explorador
      const inspectBtn = node.querySelector('.btn-erd-inspect');
      if (inspectBtn) {
        inspectBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          DatabaseAdmin.selectTableFromErd(tbl.name);
        });
      }

      // Clic en la tarjeta resalta relaciones
      node.addEventListener('click', (e) => {
        if (e.target.closest('.btn-erd-inspect')) return;
        this.selectedRelKey = null;
        this.selectedTable = (this.selectedTable === tbl.name) ? null : tbl.name;
        this.applyHighlight();
      });

      // Drag & Drop fluido en la cabecera de la tabla
      this.enableDrag(node, tbl.name);
      nodesLayer.appendChild(node);
    });

    this.applyHighlight();
  },

  enableDrag(node, tableName) {
    const header = node.querySelector('.erd-node-header');
    if (!header) return;

    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let origX = 0;
    let origY = 0;

    const onMove = (e) => {
      if (!dragging) return;
      const dx = (e.clientX - startX) / this.zoom;
      const dy = (e.clientY - startY) / this.zoom;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;

      const nx = Math.max(10, Math.min(1090, Math.round(origX + dx)));
      const ny = Math.max(10, Math.min(720, Math.round(origY + dy)));
      node.style.left = `${nx}px`;
      node.style.top = `${ny}px`;
      this.positions[tableName] = { x: nx, y: ny };
      this.drawRelations();
    };

    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      node.classList.remove('is-dragging');
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      if (moved) {
        // Evitar que el click posterior deseleccione tras arrastrar
        const swallow = (ev) => { ev.stopPropagation(); };
        node.addEventListener('click', swallow, { capture: true, once: true });
      }
    };

    header.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      origX = parseFloat(node.style.left) || 0;
      origY = parseFloat(node.style.top) || 0;
      node.classList.add('is-dragging');
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    });
  },

  renderRelationsList() {
    const listEl = document.getElementById('erd-relations-list');
    const countEl = document.getElementById('erd-relations-count');
    if (!listEl || !this.schema) return;

    const rels = this.schema.relations || [];
    if (countEl) countEl.textContent = `${rels.length} relaciones FK`;

    listEl.innerHTML = rels.map(r => {
      const key = `${r.fromTable}.${r.fromColumn}->${r.toTable}.${r.toColumn}`;
      return `
        <button type="button" class="erd-rel-chip" data-rel-key="${escapeAttr(key)}" title="Resaltar relación ${escapeAttr(r.constraintName || '')}">
          <span><strong>${escapeHtml(r.toTable)}</strong>.${escapeHtml(r.toColumn)}</span>
          <span class="erd-rel-arrow">(1 : N) &rarr;</span>
          <span><strong>${escapeHtml(r.fromTable)}</strong>.${escapeHtml(r.fromColumn)}</span>
        </button>
      `;
    }).join('');

    listEl.querySelectorAll('.erd-rel-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const key = chip.dataset.relKey;
        this.selectedTable = null;
        this.selectedRelKey = (this.selectedRelKey === key) ? null : key;
        this.applyHighlight();
      });
    });
  },

  drawRelations() {
    const svg = document.getElementById('erd-svg-layer');
    const nodesLayer = document.getElementById('erd-nodes-layer');
    if (!svg || !nodesLayer || !this.schema) return;

    const rels = this.schema.relations || [];
    const nodeMap = {};
    nodesLayer.querySelectorAll('.erd-node').forEach(el => {
      nodeMap[el.dataset.table] = {
        x: parseFloat(el.style.left) || 0,
        y: parseFloat(el.style.top) || 0,
        w: el.offsetWidth || 256,
        h: el.offsetHeight || 160
      };
    });

    const ns = 'http://www.w3.org/2000/svg';
    svg.innerHTML = `
      <defs>
        <marker id="erd-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#B59E88"></path>
        </marker>
        <marker id="erd-arrow-active" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
          <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#C2410C"></path>
        </marker>
        <marker id="erd-dot" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="6" markerHeight="6">
          <circle cx="4" cy="4" r="3" fill="#C59B27"></circle>
        </marker>
      </defs>
    `;

    rels.forEach(rel => {
      // Dirección visual: Padre (1: toTable) -> Hijo (N: fromTable)
      const parent = nodeMap[rel.toTable];
      const child = nodeMap[rel.fromTable];
      if (!parent || !child) return;

      const relKey = `${rel.fromTable}.${rel.fromColumn}->${rel.toTable}.${rel.toColumn}`;
      const isHighlighted = this.isRelationHighlighted(rel, relKey);
      const isDimmed = (this.selectedTable || this.selectedRelKey) && !isHighlighted;

      const pCx = parent.x + parent.w / 2;
      const pCy = parent.y + parent.h / 2;
      const cCx = child.x + child.w / 2;
      const cCy = child.y + child.h / 2;

      let x1, y1, x2, y2, cx1, cy1, cx2, cy2;
      if (Math.abs(cCx - pCx) >= Math.abs(cCy - pCy) * 0.7) {
        // Conexión horizontal
        if (cCx >= pCx) {
          x1 = parent.x + parent.w;
          y1 = pCy;
          x2 = child.x;
          y2 = cCy;
        } else {
          x1 = parent.x;
          y1 = pCy;
          x2 = child.x + child.w;
          y2 = cCy;
        }
        const curve = Math.max(48, Math.abs(x2 - x1) * 0.45);
        cx1 = x1 + (x2 >= x1 ? curve : -curve);
        cy1 = y1;
        cx2 = x2 + (x2 >= x1 ? -curve : curve);
        cy2 = y2;
      } else {
        // Conexión vertical
        if (cCy >= pCy) {
          x1 = pCx;
          y1 = parent.y + parent.h;
          x2 = cCx;
          y2 = child.y;
        } else {
          x1 = pCx;
          y1 = parent.y;
          x2 = cCx;
          y2 = child.y + child.h;
        }
        const curve = Math.max(42, Math.abs(y2 - y1) * 0.45);
        cx1 = x1;
        cy1 = y1 + (y2 >= y1 ? curve : -curve);
        cx2 = x2;
        cy2 = y2 + (y2 >= y1 ? -curve : curve);
      }

      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`);
      path.setAttribute('class', `erd-edge-path ${isHighlighted ? 'is-highlighted' : ''} ${isDimmed ? 'is-dimmed' : ''}`.trim());
      path.setAttribute('marker-start', 'url(#erd-dot)');
      path.setAttribute('marker-end', isHighlighted ? 'url(#erd-arrow-active)' : 'url(#erd-arrow)');
      svg.appendChild(path);

      // Etiqueta 1:N centrada en el punto medio de la curva Bézier (t = 0.5)
      const mx = 0.125 * x1 + 0.375 * cx1 + 0.375 * cx2 + 0.125 * x2;
      const my = 0.125 * y1 + 0.375 * cy1 + 0.375 * cy2 + 0.125 * y2;

      const labelBg = document.createElementNS(ns, 'rect');
      labelBg.setAttribute('x', mx - 18);
      labelBg.setAttribute('y', my - 9);
      labelBg.setAttribute('width', '36');
      labelBg.setAttribute('height', '18');
      labelBg.setAttribute('rx', '9');
      labelBg.setAttribute('class', `erd-edge-label-bg ${isHighlighted ? 'is-highlighted' : ''}`.trim());
      if (isDimmed) labelBg.setAttribute('opacity', '0.25');
      svg.appendChild(labelBg);

      const labelTxt = document.createElementNS(ns, 'text');
      labelTxt.setAttribute('x', mx);
      labelTxt.setAttribute('y', my);
      labelTxt.setAttribute('class', `erd-edge-label-text ${isHighlighted ? 'is-highlighted' : ''}`.trim());
      if (isDimmed) labelTxt.setAttribute('opacity', '0.25');
      labelTxt.textContent = '1:N';
      svg.appendChild(labelTxt);
    });
  },

  isRelationHighlighted(rel, relKey) {
    if (this.selectedRelKey) return this.selectedRelKey === relKey;
    if (this.selectedTable) return rel.fromTable === this.selectedTable || rel.toTable === this.selectedTable;
    return false;
  },

  applyHighlight() {
    const nodes = document.querySelectorAll('.erd-node');
    const chips = document.querySelectorAll('.erd-rel-chip');
    const rels = (this.schema && this.schema.relations) || [];

    const activeTables = new Set();
    if (this.selectedTable) {
      activeTables.add(this.selectedTable);
      rels.forEach(r => {
        if (r.fromTable === this.selectedTable) activeTables.add(r.toTable);
        if (r.toTable === this.selectedTable) activeTables.add(r.fromTable);
      });
    } else if (this.selectedRelKey) {
      rels.forEach(r => {
        const key = `${r.fromTable}.${r.fromColumn}->${r.toTable}.${r.toColumn}`;
        if (key === this.selectedRelKey) {
          activeTables.add(r.fromTable);
          activeTables.add(r.toTable);
        }
      });
    }

    const hasSelection = activeTables.size > 0;
    nodes.forEach(node => {
      const t = node.dataset.table;
      node.classList.toggle('is-highlighted', hasSelection && activeTables.has(t));
      node.classList.toggle('is-dimmed', hasSelection && !activeTables.has(t));
    });

    chips.forEach(chip => {
      const key = chip.dataset.relKey;
      let active = false;
      if (this.selectedRelKey) {
        active = (key === this.selectedRelKey);
      } else if (this.selectedTable) {
        const rel = rels.find(r => `${r.fromTable}.${r.fromColumn}->${r.toTable}.${r.toColumn}` === key);
        active = Boolean(rel && (rel.fromTable === this.selectedTable || rel.toTable === this.selectedTable));
      }
      chip.classList.toggle('active', active);
    });

    this.drawRelations();
  }
};

function escapeHtml(text) {
  if (!text) return '';
  return text.toString()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeAttr(text) {
  if (!text) return '';
  return text.toString()
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

document.addEventListener('DOMContentLoaded', () => {
  DatabaseAdmin.init();
});
