/**
 * SMARTCOOKIA - MONITOR EN VIVO DE BASE DE DATOS POSTGRESQL (DOCKER)
 * Consulta los endpoints /api/db/status y /api/db/recipes para verificar el estado de la base de datos.
 */

const DbMonitor = {
  async init() {
    const section = document.getElementById('db-status-section');
    if (!section) return;

    const btnRefresh = document.getElementById('btn-db-refresh');
    if (btnRefresh) {
      btnRefresh.addEventListener('click', () => {
        this.checkStatus(true);
      });
    }

    await this.checkStatus(false);
  },

  async checkStatus(manual = false) {
    const statusBadge = document.getElementById('db-status-badge');
    const statusText = document.getElementById('db-status-text');
    const versionEl = document.getElementById('db-version');
    const pingEl = document.getElementById('db-ping');
    const endpointEl = document.getElementById('db-endpoint');
    const tablesRack = document.getElementById('db-tables-rack');
    const tableBody = document.getElementById('db-recipes-table-body');
    const btnRefresh = document.getElementById('btn-db-refresh');

    if (btnRefresh) {
      btnRefresh.disabled = true;
      btnRefresh.textContent = 'Comprobando conexión...';
    }

    try {
      // 1. Obtener estado general de la base de datos
      const res = await fetch('/api/db/status');
      if (!res.ok) throw new Error('Respuesta HTTP no exitosa: ' + res.status);
      const data = await res.json();

      if (data.connected) {
        if (statusBadge) statusBadge.className = 'db-indicator-dot online';
        if (statusText) statusText.textContent = 'PostgreSQL Activo & Conectado';
        if (versionEl) {
          const rawVersion = data.engineVersion || 'PostgreSQL 17 (Docker)';
          versionEl.textContent = rawVersion.split(',')[0].trim();
        }
        if (pingEl) pingEl.textContent = `${data.pingMs} ms`;
        if (endpointEl) endpointEl.textContent = `${data.host}:${data.port} / ${data.database}`;

        // Renderizar conteo de tablas y desglose por idioma
        if (tablesRack && data.tables) {
          tablesRack.innerHTML = '';
          const tableNames = [
            { key: 'recetas_es', label: 'Recetas en Español', code: 'De Reyes, Gourmet, Martita, Paladar' },
            { key: 'recetas_en', label: 'Recetas en Inglés', code: 'Allrecipes, BBC, Serious Eats, Tasty' },
            { key: 'recipe', label: 'Total Recetas BD', code: 'tabla: recipe' },
            { key: 'ingredient_raw', label: 'Ingredientes Crudos', code: 'tabla: ingredient_raw' },
            { key: 'ingredient_normalized', label: 'Ingredientes Normalizados', code: 'tabla: ingredient_normalized' },
            { key: 'step', label: 'Pasos Culinarios', code: 'tabla: step' },
            { key: 'category', label: 'Categorías Culinarias', code: 'tabla: category' },
            { key: 'term', label: 'Términos y Tokens', code: 'tabla: term' }
          ];

          tableNames.forEach(t => {
            const count = data.tables[t.key] !== undefined ? data.tables[t.key] : 0;
            const card = document.createElement('div');
            card.className = 'db-table-metric-card';
            card.innerHTML = `
              <span class="db-table-count">${count >= 0 ? count.toLocaleString('es-CL') : '-'}</span>
              <span class="db-table-name">${t.label}</span>
              <span class="db-table-code">${t.code}</span>
            `;
            tablesRack.appendChild(card);
          });
        }

        // 2. Cargar recetas directamente desde la base de datos
        await this.loadRecipes(tableBody);

      } else {
        throw new Error(data.error || 'Error de conexión a la base de datos');
      }

    } catch (err) {
      if (statusBadge) statusBadge.className = 'db-indicator-dot offline';
      if (statusText) statusText.textContent = 'Desconectado / Error';
      if (versionEl) versionEl.textContent = 'No disponible';
      if (pingEl) pingEl.textContent = 'Timeout';
      if (tableBody) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="7" class="db-empty-cell error">
              ❌ No se pudo conectar a la base de datos PostgreSQL: ${err.message}. Asegúrate de que el contenedor Docker esté corriendo.
            </td>
          </tr>
        `;
      }
    } finally {
      if (btnRefresh) {
        btnRefresh.disabled = false;
        btnRefresh.innerHTML = '<span>Actualizar Diagnóstico</span><span class="btn-arrow">↻</span>';
      }
    }
  },

  async loadRecipes(container) {
    if (!container) return;
    try {
      const res = await fetch('/api/db/recipes');
      if (!res.ok) return;
      const data = await res.json();
      const recipes = data.recipes || [];

      if (recipes.length === 0) {
        container.innerHTML = `
          <tr>
            <td colspan="7" class="db-empty-cell">
              La tabla <code>recipe</code> está lista pero aún no tiene registros.
            </td>
          </tr>
        `;
        return;
      }

      container.innerHTML = recipes.map(r => `
        <tr>
          <td><span class="db-id-pill">#${r.id}</span></td>
          <td>
            <span class="db-lang-badge ${r.language === 'en' ? 'en' : 'es'}">
              ${r.language === 'en' ? 'EN (Inglés)' : 'ES (Español)'}
            </span>
          </td>
          <td><strong>${escapeHtml(r.title || 'Sin título')}</strong></td>
          <td><span class="db-source-tag">${escapeHtml(r.source || 'General')}</span></td>
          <td>${r.servings ? `${r.servings} porciones` : 'N/A'}</td>
          <td>${r.totalMinutes ? `${r.totalMinutes} min` : 'N/A'}</td>
          <td><span class="db-diff-pill ${getDiffClass(r.difficulty)}">${escapeHtml(r.difficulty || 'Media')}</span></td>
        </tr>
      `).join('');

    } catch (e) {
      console.warn('Error al cargar recetas de la BD:', e);
    }
  }
};

function escapeHtml(text) {
  if (!text) return '';
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function getDiffClass(diff) {
  if (!diff) return 'diff-medium';
  const d = diff.toLowerCase();
  if (d.includes('fácil') || d.includes('facil') || d.includes('easy')) return 'diff-easy';
  if (d.includes('difícil') || d.includes('dificil') || d.includes('hard')) return 'diff-hard';
  return 'diff-medium';
}

// Iniciar al cargar el DOM
document.addEventListener('DOMContentLoaded', () => {
  DbMonitor.init();
});
