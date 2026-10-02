# Rediseño de Inicio (Index.html): Menús Descendentes Desplegables a la Derecha, Base Visual en Slider y Footer de Derechos de Desarrollo (UPLA)

**Fecha:** 2026-10-02  
**Autor/Asistente:** Antigravity AI  
**Módulo:** Frontend UI / CSS / Landing Page (`index.html`)  

---

## 1. Planteamiento de la Consulta

El usuario solicitó una transformación de la página de inicio (`index.html`) orientada a consolidarla como la base de bienvenida y portal rector de Smartcook IA:
1. **Limpieza del Inicio:**
   - Retirar la barra de búsqueda flotante (`floating-search-wrapper`).
   - Retirar la fila de etiquetas populares / trending (`trending-tags-row`).
   - Retirar la sección de exploración por categorías (`explore-categories-section`).
   - Conservar el **Hero Slider** con disipación suave como base y carta de presentación visual del sitio.
2. **Menús Descendentes Desplegables a la Derecha:**
   - Incorporar a la derecha un sistema interactivo de menús desplegables (acordeón editorial) que explique los apartados clave de la plataforma:
     - **Filtros y recetas:** Explicar que permite filtrar y buscar recetas según ingredientes en despensa, fuentes chilenas, dificultad y tiempos.
     - **Cocina internacional:** Presentar con *"¿Quieres explorar el mundo?"* e introducir las más de 7.000 recetas de Serious Eats con técnicas globales y buscador en inglés.
     - **Mi despensa:** Explicar cómo agregar/quitar ingredientes para que el sistema filtre qué cocinar al 100%.
     - **Mi cuenta:** Permitir ver cuenta, estado de sesión y detalles de personalización.
3. **Footer Institucional con Derechos de Desarrollo:**
   - Incluir los créditos de desarrollo reconociendo a:
     - **Benjamín Fuentes**
     - **Felipe Rojas**
     - Estudiantes de **Ingeniería Civil Informática** de la **Universidad de Playa Ancha** (UPLA).

---

## 2. Diagnóstico y Arquitectura de la Solución

### A. Estructura de la Landing Page
- Al retirar el buscador y las categorías, el Hero Slider resalta con su fotografía gastronómica y elegancia tipográfica.
- Para orientar al usuario sobre las diferentes herramientas de Smartcook IA, se creó la sección `.platform-guide-section` con una disposición de dos columnas (`.guide-layout-split`):
  - **Izquierda:** Presentación editorial con métricas del sistema (recetas chilenas, recetas internacionales, despensa sin desperdicio y perfil de usuario).
  - **Derecha:** Acordeón de 4 tarjetas desplegables interactivas (`.accordion-guide-rack`), cada una con su icono característico, tag identificador, texto descriptivo y botón de enlace directo (`btn-guide-action`).
- El primer desplegable inicia abierto por defecto para ilustrar la interacción, y al hacer clic sobre cualquier otro, se despliega con animación fluida en altura y opacidad (`cubic-bezier(0.16, 1, 0.3, 1)`), rotando suavemente el indicador chevron.

### B. Footer de Autoría y Créditos
- Se diseñó el pie de página `.platform-footer` en tono carbón profundo con acentos dorados (`#d4af37`), agrupando enlaces rápidos a cada módulo de la web y una tarjeta destacada de créditos (`.footer-credits-section`) con los nombres de Benjamín Fuentes y Felipe Rojas, su carrera y la Universidad de Playa Ancha.

---

## 3. Resolución Paso a Paso

### Paso 1: Edición de `index.html`
- Se removieron los bloques `#hero-floating-search-bar` y `#explore-categories-section`.
- Se integró la sección `<section class="platform-guide-section" id="portal-guia">` con el acordeón de 4 módulos interactivos a la derecha.
- Se implementó el pie de página institucional `<footer class="app-footer platform-footer">` con los datos formales de desarrollo.

### Paso 2: Nuevos Estilos CSS en `styles.css`
- Reglas para `.platform-guide-section`, `.guide-layout-split`, `.guide-lead-content`, `.guide-metrics-rack`.
- Reglas de interacción para `.accordion-guide-item`, `.accordion-guide-header`, `.accordion-chevron`, `.accordion-guide-body` y `.btn-guide-action`.
- Reglas para el footer editorial: `.platform-footer`, `.footer-credits-section`, `.credits-authors-row`, `.author-card`, `.credits-university-text`.
- Adaptación responsiva para móviles y tablets.

### Paso 3: Controlador en `editorial-ui.js`
- Se agregó el método `initAccordionGuide()` para gestionar la apertura/cierre sincronizado de los menús descendentes sin latencia.

### Paso 4: Sincronización en `bin/static/`
- Se sincronizaron los archivos `index.html`, `styles.css` y `editorial-ui.js` a la carpeta `bin/static/`.

---

## 4. Archivos Modificados

1. `src/main/resources/static/index.html`: Limpieza de buscador/categorías, incorporación del acordeón guía y nuevo footer de autoría.
2. `src/main/resources/static/css/styles.css`: Estilos visuales del portal de navegación, acordeón interactivo y pie de página institucional.
3. `src/main/resources/static/js/editorial-ui.js`: Lógica interactiva del acordeón desplegable.
4. `bin/static/*`: Sincronización en caliente para el servidor web activo.
5. `changelog/README.md`: Registro de la bitácora histórica.

---

## 5. Estado Final y Verificación

- `index.html` luce despejado, sofisticado y actúa como la base de bienvenida del proyecto.
- Los 4 menús desplegables a la derecha permiten explorar y navegar inmediatamente a cada herramienta del sistema.
- El pie de página reconoce formalmente a Benjamín Fuentes y Felipe Rojas, estudiantes de Ingeniería Civil Informática de la UPLA.
