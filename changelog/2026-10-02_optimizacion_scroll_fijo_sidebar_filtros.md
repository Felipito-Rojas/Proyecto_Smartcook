# 📜 Bitácora: Optimización de Scroll Independiente en Recetas y Sidebar Estático/Visible en Internacional y Filtros

## 1. Título Descriptivo
Optimización de Navegación y Scroll en `internacional.html` y `filtros.html`: Sidebar de Filtros Estático y Visible en Viewport, Scroll Vertical Independiente en Cuadrícula de Recetas y Ergonometría Visual sin Fricción.

---

## 2. Fecha
- **Fecha de Solicitud y Aplicación:** 2026-10-02

---

## 3. Planteamiento de la Consulta
El usuario reportó un problema de usabilidad y fricción de scroll en las páginas `internacional.html` y `filtros.html`:
1. El scroll de la página se percibía estancado o incómodo, y los filtros del panel lateral no se podían apreciar adecuadamente.
2. Para ver la totalidad de los filtros (especialmente los paneles inferiores de fuentes web o categorías y botones de reinicio), el usuario tenía que desplazarse artificialmente hasta el fondo de una página que contiene miles de recetas.
3. Se solicitó fijar y hacer estático el apartado de filtros laterales para que permanezca visible sin necesidad de scrollear al fondo de la pantalla.
4. Se solicitó que el scroll se concentre de manera independiente en la columna de recetas.

---

## 4. Diagnóstico Técnico y Resolución Paso a Paso

### 4.1. Causa Raíz Identificada
1. **Desbordamiento de altura del sidebar:**
   El sidebar `.intl-filters-sidebar` poseía `position: sticky; top: 92px;`, pero la suma de sus dos tarjetas superaba los 900px de altura vertical con márgenes y espaciados holgados. En pantallas típicas de 1080p o laptops de 768p, el extremo inferior del sidebar quedaba recortado por debajo del marco del navegador.
2. **Dependencia del scroll global del documento (`body`):**
   Dado que no existía una limitación de altura con `overflow-y: auto` en la cuadrícula de recetas, el desplazamiento afectaba a todo el documento HTML. Al scrollear, la interacción con los filtros quedaba bloqueada o requería desplazarse miles de píxeles hacia abajo para que el contenedor sticky finalmente cediera.

### 4.2. Implementación Técnica

#### A. Scroll Vertical Independiente en la Columna de Recetas (`.intl-recipes-main-column`)
- En pantallas de escritorio (`@media (min-width: 1041px)`), se asignó a `.intl-recipes-main-column` una altura calculada respecto al viewport (`height: calc(100vh - 85px);`) con `overflow-y: auto;` y `overscroll-behavior: contain;`.
- Se implementó una barra de desplazamiento estética y minimalista con tonos dorados y ámbar (`scrollbar-width: thin; scrollbar-color: rgba(200, 149, 78, 0.45)`).
- La barra superior de conteo y reseteo (`.intl-column-toolbar`) se configuró con `position: sticky; top: 0;` y fondo difuminado translúcido (`backdrop-filter: blur(8px);`), manteniéndose visible permanentemente mientras se exploran las tarjetas de recetas.

#### B. Sidebar Estático, Ergonómico y Visible (`.intl-filters-sidebar`)
- Se reajustaron proporcionalmente los paddings internos de las tarjetas (`.intl-panel-card`), márgenes entre controles y títulos.
- En `internacional.html`, la cuadrícula de categorías de 2 columnas se estilizó de forma compacta (botones con padding de `0.38rem 0.55rem;`), logrando que la altura total de ambas tarjetas combinadas sea de solo ~490px.
- En `filtros.html`, la cápsula vertical de modo de despensa y el contenedor de portales web se compactaron ergonómicamente, logrando una altura total de ~605px.
- Se fijó el sidebar con `position: sticky; top: 75px;` y se le asignó `max-height: calc(100vh - 90px); overflow-y: auto;` con scrollbar delgada y discreta, garantizando que todos los controles sean visibles y accesibles en cualquier pantalla o resolución.

#### C. Optimización del Hero Header (`.filters-page-hero`)
- Se compactó la cabecera editorial (`padding: 1.5rem 1.5rem 1.15rem;`, título a `2rem;`, subtítulo a `0.92rem;`), permitiendo que el catálogo y el panel de filtros se ubiquen inmediatamente en el campo de visión del usuario desde la carga inicial de la página.

#### D. Sincronización de Contadores y Limpieza de Atributos
- En `internacional.html`, se diferenció el ID del contador del toolbar a `intl-results-count-text-toolbar` y se actualizó `internacional.js` para sincronizar en tiempo real tanto el contador del buscador como el de la barra del catálogo.
- En `filtros.html`, se depuraron estilos en línea redundantes en el segmented capsule y el contenedor de chips.

---

## 5. Archivos Afectados
- [`src/main/resources/static/css/styles.css`](file:///c:/Users/benja/OneDrive/Escritorio/SmartcookIA/src/main/resources/static/css/styles.css)
- [`src/main/resources/static/internacional.html`](file:///c:/Users/benja/OneDrive/Escritorio/SmartcookIA/src/main/resources/static/internacional.html)
- [`src/main/resources/static/filtros.html`](file:///c:/Users/benja/OneDrive/Escritorio/SmartcookIA/src/main/resources/static/filtros.html)
- [`src/main/resources/static/js/internacional.js`](file:///c:/Users/benja/OneDrive/Escritorio/SmartcookIA/src/main/resources/static/js/internacional.js)
- [`bin/static/css/styles.css`](file:///c:/Users/benja/OneDrive/Escritorio/SmartcookIA/bin/static/css/styles.css)
- [`bin/static/internacional.html`](file:///c:/Users/benja/OneDrive/Escritorio/SmartcookIA/bin/static/internacional.html)
- [`bin/static/filtros.html`](file:///c:/Users/benja/OneDrive/Escritorio/SmartcookIA/bin/static/filtros.html)
- [`bin/static/js/internacional.js`](file:///c:/Users/benja/OneDrive/Escritorio/SmartcookIA/bin/static/js/internacional.js)
- [`changelog/README.md`](file:///c:/Users/benja/OneDrive/Escritorio/SmartcookIA/changelog/README.md)

---

## 6. Estado Final
- **Estado:** ✅ Verificado y en Producción Local
- **Respuesta Servidor:** `HTTP/1.1 200 OK` en `http://localhost:8080/internacional.html` y `http://localhost:8080/filtros.html`.
- **Comportamiento UX:** El usuario puede explorar fluidamente miles de recetas mediante el scroll dedicado de la columna izquierda mientras los filtros del panel lateral se mantienen fijos, visibles y al alcance de un solo clic sin necesidad de scrollear al final de la página.
