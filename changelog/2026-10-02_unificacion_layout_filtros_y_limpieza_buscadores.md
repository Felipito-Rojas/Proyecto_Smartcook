# Unificación de Layout en Filtros & Recetas (3 Columnas + Sidebar Lateral) y Limpieza de Secciones Inferiores de Búsqueda

**Fecha:** 2026-10-02  
**Autor/Asistente:** Antigravity AI  
**Módulo:** Frontend UI / CSS / Explorador de Filtros & Recetas (`filtros.html`) y Cocina Internacional (`internacional.html`)  

---

## 1. Planteamiento de la Consulta

El usuario solicitó dos optimizaciones visuales y estructurales concretas:
1. **Replicación del Layout de Cocina Internacional en `filtros.html`:**
   - Implementar en `filtros.html` la misma presentación de información y estructura que en `internacional.html`:
     - Columna izquierda con cuadrícula fija de recetas en **3 columnas por fila** (`[Recetas] [Recetas] [Recetas]`).
     - Barra lateral derecha (`sidebar`) con paneles modulares y organizados con bordes cálidos y esquinas redondeadas.
2. **Limpieza Visual de Secciones bajo el Buscador:**
   - En `filtros.html`: Eliminar el mensaje/banner cruzado *"¿Buscas recetas internacionales en inglés (Serious Eats)?..."* y la fila de etiquetas *"🔥 Populares: Pastel de Choclo, Empanadas de Pino, ..."*.
   - En `internacional.html`: Eliminar la fila de etiquetas *"🔥 Trending: Chicken, Pasta, Chili, ..."* debajo del buscador principal.

---

## 2. Diagnóstico y Arquitectura de la Solución

### A. Diagnóstico de `filtros.html`
- Anteriormente, `filtros.html` presentaba una barra superior con tags populares y un banner a Serious Eats, seguidos de un bloque horizontal masivo de filtros que ocupaba todo el ancho, empujando la cuadrícula de recetas hacia abajo.
- Los módulos de filtros necesarios para las recetas en español comprenden:
  1. Dificultad gastronómica y slider de pasos máximos.
  2. Tiempo máximo de cocción.
  3. Modos de exploración por despensa (*Catálogo Completo*, *Solo con lo que Tengo en Casa*, *Viables con Despensa + Compras*).
  4. Filtro selectivo por portales web de origen (*Martita*, *Gourmet*, *De Reyes*).
- Se unificó la distribución en dos paneles coherentes dentro del sidebar derecho:
  - **Panel Superior: "Dificultad & Pasos":** Concentra el selector de dificultad culinaria, el slider táctil de límite de pasos y el desplegable de tiempo máximo de cocción.
  - **Panel Inferior: "Despensa & Fuentes Web":** Integra la cápsula vertical de modos de despensa, la botonera de selección de portales con sus chips interactivos y el botón de restablecimiento general de filtros.

### B. Diagnóstico de `internacional.html`
- Se retiró la sección `.trending-tags-row` ubicada bajo el buscador, dejando una interfaz pura, sobria y minimalista centrada en el input de búsqueda en tiempo real y el contador de recetas.

---

## 3. Resolución Paso a Paso

### Paso 1: Limpieza de Buscadores en Ambos Archivos
- **En `internacional.html`:**
  - Se eliminó el contenedor `.trending-tags-row` (tags como *Chicken*, *Pasta*, *Chili*, *Beef*, *Pizza*, etc.).
- **En `filtros.html`:**
  - Se eliminó la fila `.trending-tags-row` (tags chilenos: *Pastel de Choclo*, *Empanadas*, *Cazuela*, etc.).
  - Se eliminó el banner de navegación cruzada `.intl-crosslink-banner`.

### Paso 2: Reestructuración de `filtros.html` al Split Layout
- Se adaptó el contenedor principal a `<main class="main-viewport-intl">` con `<div class="intl-split-layout">`.
- **Columna Izquierda (`.intl-recipes-main-column`):**
  - Barra de estado superior con contador en vivo (`#results-count-text-toolbar`) y botón rápido `🔄 Reset Filtros` (`#btn-reset-filters-quick`).
  - Cuadrícula de recetas `#recipes-grid-container` con la clase `.intl-recipes-grid` (exactamente 3 columnas por fila).
  - Paginador con botón `#btn-load-more` dentro de `#load-more-wrapper`.
- **Columna Derecha (`.intl-filters-sidebar`):**
  - **Panel 1 (`#card-difficulty-steps`):** Nivel de dificultad (`.btn-difficulty-filter`), slider táctil de pasos (`#steps-range-slider` / `#steps-range-label`) y selector de tiempo (`#filter-max-time`).
  - **Panel 2 (`#card-pantry-sources`):** Cápsula vertical de exploración por despensa (`#pantry-mode-strip`), portales web (`#source-filter-section`, `#btn-source-select-all`, `#btn-source-deselect-all`, `#source-chips-container`) y botón `🔄 Restablecer Filtros` (`#btn-reset-all-filters`).

### Paso 3: Ajustes en `app.js`
- Se enlazaron los botones de reseteo (`#btn-reset-all-filters` y `#btn-reset-filters-quick`) directamente al método `App.resetAllFilters()`.
- Se vinculó la actualización dinámica del contador de recetas tanto al input flotante como a la barra de herramientas de la cuadrícula (`#results-count-text-toolbar`).

### Paso 4: Sincronización en Caliente
- Se sincronizaron los archivos HTML y JS modificados hacia `bin/static/` para su disponibilidad inmediata en el servidor activo.

---

## 4. Archivos Modificados

1. `src/main/resources/static/filtros.html`: Reestructuración a split layout de 3 columnas de recetas y sidebar de 2 paneles; eliminación de banner internacional y tags populares.
2. `src/main/resources/static/internacional.html`: Eliminación del apartado de trending tags debajo del buscador.
3. `src/main/resources/static/js/app.js`: Soporte de reseteo rápido y actualización sincronizada del contador de recetas.
4. `bin/static/*`: Sincronización en caliente para el servidor web.
5. `changelog/README.md`: Registro de la bitácora histórica.

---

## 5. Estado Final y Verificación

- Ambas páginas (`filtros.html` e `internacional.html`) comparten ahora la misma identidad visual y distribución arquitectónica:
  - Buscador despejado y minimalista.
  - Cuadrícula fija de 3 columnas para las tarjetas gastronómicas.
  - Barra lateral flotante (*sticky*) con dos paneles ergonómicos para afinar filtros sin perder de vista los resultados.
