# Registro de Cambios - 12 de Octubre de 2026

## Estilo Minimalista Libre de Emojis, Slider Editorial y Filtrado por Portales Internacionales

### 1. Resumen Ejecutivo
En cumplimiento estricto con las directrices de diseño minimalista profesional y posicionamiento visual de alta gama, se implementó una depuración exhaustiva de la interfaz de usuario en SmartcookIA:
1. **Erradicación 100% de emojis:** Toda la simbología informal basada en emojis (🍲, 👑, 👶, 👨‍🍳, 🧑‍🍳, ⏱️, 📝, 🥬, 🛒, 🔍, 🍽️, 🌟, 🏛️, ⚡, 📖, 🔄, etc.) fue eliminada de las 5 páginas HTML y de los scripts dinámicos, sustituyéndola por tipografía editorial pura, monogramas heráldicos (`SC`, `BF`, `FR`, `GUEST`), indicadores SVG limpios y etiquetas semánticas.
2. **Eliminación del cursor personalizado:** Se removieron los nodos `#cursor-dot` y `#cursor-follower` del DOM en todas las vistas, se desactivó su lógica en `editorial-ui.js` y se aplicó bloqueo en `styles.css`, restituyendo el cursor nativo de alto rendimiento del sistema operativo.
3. **Evolución del Hero Slider:** El carrusel principal de `index.html` fue transformado de un formato genérico a una presentación editorial con numeración secuencial (`01 / 03`, `02 / 03`, `03 / 03`), métricas exactas del proyecto (16.819 recetas hispanas, 47.903 recetas internacionales, 16.025 ingredientes únicos) y llamadas a la acción con enlaces directos funcionales.
4. **Filtro de Portales en Cocina Internacional:** Se equiparó la experiencia de `internacional.html` con la de `filtros.html`, agregando el componente dinámico de chips de portales culinarios conectado a `/api/recipes/sources?catalog=international` para filtrar Allrecipes, BBC Good Food, Serious Eats y Tasty en tiempo real.
5. **Ergonomía de Navegación y Disposición Split:** Se optimizó la disposición de objetos en `filtros.html` e `internacional.html`, manteniendo el sidebar de filtros estático y accesible en pantalla mientras el catálogo de recetas se despliega en una cuadrícula fluida de 3 columnas.

---

### 2. Modificaciones Detalladas por Archivo

#### A. Marcado HTML
- **`index.html`:**
  - Eliminación de etiquetas y scripts del cursor custom.
  - Transformación del Hero Slider a 3 entregas editoriales (`REPERTORIO NACIONAL & HISPANO`, `ALTA COCINA INTERNACIONAL`, `DESPENSA INTELIGENTE`).
  - Sustitución de emojis en métricas (`16.8K`, `47.9K`, `16.0K`), acordeón informativo (monogramas numéricos `01`, `02`, `03`, `04`) y pie de página institucional.
- **`filtros.html`:**
  - Sustitución del icono del buscador por un SVG estilizado de lupa.
  - Limpieza de emojis en botones de dificultad (`Todas`, `Fácil (1-4)`, `Media (5-7)`, `Difícil (8+)`), slider de pasos, select de tiempo y cápsula de modo de despensa.
  - Eliminación de emojis en acciones de portales (`Todas` / `Ninguna`) y botones de reseteo.
- **`internacional.html`:**
  - Sustitución de emojis en cintillo, estadísticas de cabecera y buscador por diseño minimalista.
  - Integración del bloque interactivo de portales culinarios (`#intl-source-filter-section` y `#intl-source-chips-container`) idéntico en ergonomía a la versión hispana.
  - Eliminación de emojis en categorías culinarias, selector de tiempo y dificultad.
- **`despensa.html`:**
  - Sustitución de emojis en chips de presets (`Básicos del Hogar`, `Mediterránea`, `Menú Proteico`, `Limpiar Selección`), categorías de ingredientes y barra de confirmación.
- **`login.html`:**
  - Sustitución de emojis en acceso de invitado (badge tipográfico `GUEST`), campos de texto (iconos vectoriales de usuario, correo y candado) y notas de seguridad.

#### B. Lógica JavaScript Dinámica
- **`editorial-ui.js`:**
  - Desactivación de `initCustomCursor()`, garantizando cero impacto en eventos de puntero (`pointer-events`).
- **`app.js`:**
  - Limpieza de emojis en el renderizado de tarjetas (`recipe-card-compact`), etiquetas de pasos en slider, badge de compatibilidad de despensa (`100% Despensa`, `${matchedCount}/${total} en casa`, `Viable con compras`), modal de detalles y notificaciones toast (`✓`, `!`, `×`).
  - Simplificación del mapeo de fuentes en `getSourceEmoji` hacia texto limpio.
- **`internacional.js`:**
  - Adición de `loadSourceFilter()` invocando `/api/recipes/sources?catalog=international`.
  - Soporte de selección múltiple con `renderSourceChips()`, `toggleSourceFilter()`, `selectAllSources()` y `deselectAllSources()`.
  - Integración del filtro de fuentes en `applyFilters()`.
  - Limpieza de emojis en tarjetas, empty states y modal de técnica gastronómica.
  - Asignación dinámica de `recipe.sourcePlatform` para reflejar el origen real (Allrecipes, BBC Good Food, Serious Eats o Tasty).
- **`despensa.js`:**
  - Eliminación de emojis en ítems del selector (`picker-ingredient-item`), toasts informativos y panel de resumen de selección.
- **`auth.js`:**
  - Eliminación de emojis en mensajes de éxito, bienvenida y alternador de contraseña (`Ver` / `Ocultar`).

#### C. Hojas de Estilos CSS (`styles.css`)
- Ocultación garantizada de `.cursor-dot` y `.cursor-follower` con `display: none !important;`.
- Estilizado homogéneo para el contenedor `#intl-source-chips-container` y resumen `#intl-source-summary-text`.
- Armonización de microinteracciones en las tarjetas y botones de filtrado rápido.

---

### 3. Verificación de Funcionamiento
- Endpoint `/api/recipes/sources?catalog=international` probado con éxito, devolviendo los 4 portales (47.903 recetas totales).
- Verificación de ausencia de emojis mediante expresiones regulares sobre todos los archivos `.html` y `.js`.
- Sincronización en caliente entre `src/main/resources/static/` y `bin/static/`.
