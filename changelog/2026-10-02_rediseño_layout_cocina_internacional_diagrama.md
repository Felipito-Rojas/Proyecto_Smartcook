# Rediseño Estructural de Cocina Internacional según Diagrama: Cuadrícula de 3 Columnas de Recetas y Sidebar Lateral con Dos Paneles

**Fecha:** 2026-10-02  
**Autor/Asistente:** Antigravity AI  
**Módulo:** Frontend UI / CSS / Catálogo de Cocina Internacional (Serious Eats)  

---

## 1. Planteamiento de la Consulta

El usuario proporcionó un diagrama visual (wireframe dibujado) especificando una reorganización espacial exacta para la página `internacional.html`:
1. **Disposición Lateral en 2 Columnas (Split Layout):**
   - **A la izquierda:** Cuadrícula de recetas organizada en exactamente **3 columnas por fila** (`[Recetas] [Recetas] [Recetas]`), conservando las tarjetas compactas previamente diseñadas sin deformarlas, aprovechando un mayor ancho de pantalla si fuera necesario (`width` expandido).
   - **A la derecha:** Dos paneles / tarjetas redondeadas apiladas verticalmente:
     - **Panel Superior: "Culinary Difficulty & Steps":** Reubicando aquí el selector de dificultad culinaria, el control deslizante de pasos máximos de la receta (*"el scroll side de los pasos"*) y el límite de tiempo de cocción.
     - **Panel Inferior: "Course & Category":** Reubicando aquí los botones/filtros por categorías gastronómicas (*"y lo mismo por categoría de Bakery, Meat, etc. en Course and category"*).
2. **Conservación de Funcionalidades y Cero-Lag:**
   - Mantener el buscador en inglés con *debounce* instantáneo.
   - Conservar la apertura del modal con detalles completos de cada receta de *Serious Eats*.
   - Conservar el aislamiento estricto respecto a la despensa en español.

---

## 2. Diagnóstico Técnico y Diseño de la Solución

### A. Diagnóstico de la Estructura Previa
- Previamente, `internacional.html` tenía un diseño lineal vertical de ancho estándar (`max-width: 1380px`): el bloque de filtros abarcaba el 100% superior con 3 submódulos horizontales, y debajo de ellos se ubicaba la cuadrícula con ancho fluido (`auto-fill`).
- Para satisfacer el wireframe del usuario, era necesario:
  1. Aumentar el contenedor principal a `max-width: 1680px; width: 96%;` para otorgar amplitud y comodidad de visualización.
  2. Implementar un contenedor con CSS Grid (`.intl-split-layout`) con dos áreas principales:
     - Columna de recetas a la izquierda (`minmax(0, 1fr)`).
     - Barra lateral de filtros a la derecha (`390px` fijo y `position: sticky; top: 92px;`), asegurando que ambos paneles acompañen la navegación durante el scroll.
  3. Fijar la cuadrícula de recetas en `grid-template-columns: repeat(3, minmax(0, 1fr));` para que siempre se desplieguen exactamente 3 tarjetas por fila, coincidiendo al 100% con los bloques `[Recetas] [Recetas] [Recetas]` del boceto.

---

## 3. Resolución Paso a Paso

### Paso 1: Reestructuración del Marcado HTML en `internacional.html`
- Se sustituyó la disposición previa por `<main class="main-viewport-intl">` que aloja `<div class="intl-split-layout">`.
- **Columna Izquierda (`.intl-recipes-main-column`):**
  - Barra superior de herramientas con conteo en tiempo real (`#intl-results-count-text`), etiqueta indicadora de visualización de 3 columnas y botón de reinicio rápido de filtros.
  - Contenedor `#intl-recipes-grid-container` con la clase `.intl-recipes-grid` (exactamente 3 columnas).
  - Paginador progresivo (`#intl-load-more-wrapper` y `#intl-btn-load-more`).
- **Columna Derecha (`.intl-filters-sidebar`):**
  - **Panel Superior (`#card-culinary-difficulty-steps`):**
    - Título `Culinary Difficulty & Steps` con insignia editorial `TECHNIQUE & EFFORT`.
    - Selector interactivo de dificultad (`.btn-intl-diff`: *All, Easy, Medium, Advanced*).
    - Slider interactivo para cantidad máxima de pasos (`#intl-steps-range-slider` / `#intl-steps-range-label`).
    - Selector de tiempo máximo de cocción (`#intl-filter-max-time`).
  - **Panel Inferior (`#card-course-category`):**
    - Título `Course & Category` con insignia editorial `GASTRONOMY`.
    - Lista en cuadrícula 2x2 de categorías con iconos gastronómicos (`.btn-intl-cat`): *All Categories, Bakery & Breads, Meat & Poultry, Seafood & Fish, Desserts & Pastry, Pasta & Noodles, Soups & Chili, Salads & Veggies, Quick & Easy, Sauces & Dips*.
    - Botón de reinicio completo de todos los filtros (`#btn-intl-reset-filters`).

### Paso 2: Implementación de Nuevos Estilos CSS en `styles.css`
- Se añadieron las reglas para:
  - `.main-viewport-intl`: `max-width: 1680px; width: 96%;` para un aprovechamiento amplio del ancho de pantalla.
  - `.intl-split-layout`: Grid de 2 columnas (`minmax(0, 1fr) 390px`) con gap de `2rem`.
  - `.intl-recipes-grid`: `grid-template-columns: repeat(3, minmax(0, 1fr));` con gap de `1.25rem`.
  - `.intl-filters-sidebar`: Barra lateral pegajosa (`position: sticky; top: 92px;`) que no se oculta al navegar.
  - `.intl-panel-card`: Tarjetas con estética de alta gama, bordes cálidos (`var(--border-warm)`), sombra suave y radio de esquinas `var(--radius-lg)`.
  - `.intl-category-strip-vertical`: Malla de 2 columnas de botones táctiles con icono y texto.
  - *Media queries* responsivas para tabletas y dispositivos móviles (`<= 1200px`, `<= 1040px`, `<= 820px` y `<= 520px`).

### Paso 3: Optimización del Controlador JavaScript `internacional.js`
- Se integró el soporte para el botón de reseteo rápido de la barra superior (`#btn-intl-reset-filters-quick`).
- Se optimizó la búsqueda en el filtro de categorías para cruzar tanto la categoría formal, el título, los tags y los ingredientes principales en inglés, asegurando que categorías como *Bakery & Breads* y *Meat & Poultry* devuelvan resultados precisos e instantáneos.

### Paso 4: Despliegue y Sincronización en `bin/static/`
- Se sincronizaron los archivos estáticos hacia `bin/static/` garantizando que el servidor activo sirva inmediatamente la nueva vista y estilos sin reiniciar el proceso Java.

---

## 4. Archivos Modificados

1. `src/main/resources/static/internacional.html`: Transformación de la vista principal al split layout con 3 columnas de recetas y sidebar de 2 paneles.
2. `src/main/resources/static/css/styles.css`: Estilos visuales del split layout, cuadrícula fija de 3 columnas, paneles redondeados, botones y adaptación responsiva.
3. `src/main/resources/static/js/internacional.js`: Enlace con el reseteador rápido y filtro mejorado de categorías.
4. `bin/static/*`: Sincronización en caliente para el servidor HTTP.
5. `changelog/README.md`: Registro de la nueva bitácora histórica.

---

## 5. Estado Final y Verificación

- **Cuadrícula de Recetas:** Despliega exactamente 3 tarjetas por fila en la columna izquierda, con imágenes nítidas, tiempos y dificultad.
- **Panel Superior "Culinary Difficulty & Steps":** Permite filtrar instantáneamente por nivel de dificultad, regular el slider de pasos y fijar el tiempo límite de cocción.
- **Panel Inferior "Course & Category":** Permite filtrar ágilmente por *Bakery & Breads*, *Meat & Poultry*, *Seafood*, *Desserts*, *Pasta*, etc.
- **Persistencia Visual:** La barra lateral derecha permanece fija y accesible durante la exploración de las más de 7.000 recetas de Serious Eats.
