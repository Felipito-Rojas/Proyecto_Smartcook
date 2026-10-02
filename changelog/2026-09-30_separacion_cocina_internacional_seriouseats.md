# Separación de Recetas de Serious Eats en "Cocina Internacional", Buscador Especializado en Inglés y Aislamiento del Filtro de Despensa

**Fecha:** 2026-09-30  
**Autor/Asistente:** Antigravity AI  
**Módulo:** Backend (Java/HTTP) & Frontend (UI Editorial / Catálogo de Recetas / Despensa IA)  

---

## 1. Planteamiento de la Consulta

El usuario solicitó una reestructuración estratégica del recetario en SmartcookIA con los siguientes requerimientos principales:
1. **Página Dedicada para Serious Eats:** Separar las recetas de *Serious Eats* (`seriouseats_recetas.json` / `seriouseats.com`) en una página independiente denominada **"Cocina Internacional"**, accesible desde el menú de navegación superior en todas las vistas de la aplicación.
2. **Consistencia Estética y Editorial:** Conservar el mismo diseño de lujo, paleta de colores (oro gastronómico y carbón profundo), tipografías (*Playfair Display* y *Plus Jakarta Sans*), efectos de cursor interactivo y microanimaciones de alto rendimiento.
3. **Aislamiento Estricto del Filtro de Despensa:** Asegurar que el filtro de ingredientes de la despensa (`despensa.html` y `filtros.html`) aplique **exclusivamente a recetas en español** (fuentes: *De Reyes*, *Gourmet*, *Martita*).
4. **Buscador Propio para Inglés sin Redundancia:** Las recetas en inglés (*Serious Eats*) deben contar con su propio motor de búsqueda y filtros técnicos especializados (ingredientes en inglés, categorías culinarias globales, rangos de dificultad, tiempos y pasos), completamente ajeno al filtro de despensa en español para evitar choques lingüísticos, sobrecarga de tokens y redundancia de datos.

---

## 2. Diagnóstico y Arquitectura de la Solución

### A. Diagnóstico de Datos y Volumen
Al inspeccionar los archivos fuente en `data/`:
- **Fuentes en Español:** `martita_recetas.json` (6.062 recetas), `gourmet_recetas.json` (1.320 recetas), `dereyes_recetas.json` (18 recetas). Total: **7.400 recetas**.
- **Fuente Internacional (Inglés):** `seriouseats_recetas.json` (7.017 recetas válidas).
- **Problema de Contaminación Cruzada:** Previamente, el catálogo dinámico de ingredientes de la despensa (`IngredientCatalog`) se poblaba indexando tanto recetas en español como en inglés, generando ingredientes en inglés (ej: *"kosher salt"*, *"heavy cream"*, *"boneless skinless chicken breasts"*) que no coincidían con la despensa en español del usuario y ensuciaban las sugerencias de autocompletado con más de 20.000 términos mezclados.

### B. Arquitectura de Segregación
1. **Nivel Repositorio (`RecipeRepository.java`):**
   - Detección precisa de recetas internacionales mediante plataforma (`Serious Eats`), URL de origen (`seriouseats.com`) e identificadores de scraping (`seriouseats_recetas_*`).
   - Colecciones en memoria separadas: `spanishRecipes` (7.400) y `internationalRecipes` (7.017).
   - El catálogo de ingredientes de despensa (`IngredientCatalog.populateFromRecipes()`) ahora se alimenta **únicamente** de las recetas en español (`this.spanishRecipes`), dejando 13.101 ingredientes netamente en español sin residuos en inglés.
   - Estadísticas de fuentes (`getSourceStats`) parametrizadas por catálogo: `"es"`, `"international"` o `"all"`.
2. **Nivel API (`ApiHandler.java`):**
   - Soporte de parámetro `catalog` en `/api/recipes`, `/api/recipes/browse` y `/api/recipes/sources` (`catalog=es` vs `catalog=international`).
   - Rutas semánticas dedicadas: `/api/recipes/spanish` y `/api/recipes/international`.
3. **Nivel Frontend:**
   - Creación de `internacional.html` y `js/internacional.js` con buscador propio en inglés, filtros rápidos de ingredientes anglosajones (*Chicken, Pasta, Beef, Salmon, Garlic, Chili...*), filtrado por categoría global, dificultad, tiempo de cocción y pasos.
   - Actualización de `filtros.html` y `app.js` para consultar `catalog=es`, garantizando que la despensa solo actúe sobre recetas en español y agregando un banner editorial de acceso cruzado a Cocina Internacional.
   - Actualización del menú de cabecera en todas las páginas (`index.html`, `filtros.html`, `internacional.html`, `despensa.html`, `login.html`).

---

## 3. Resolución Paso a Paso

### Paso 1: Modificación del Backend Java (`RecipeRepository.java`, `RecipeService.java`, `ApiHandler.java`)
- **`RecipeRepository.java`:**
  - Se agregaron los métodos `isInternational(Recipe r)`, `findSpanish()`, `findInternational()` y la sobrecarga `getSourceStats(String catalog)`.
  - En `initData()`, se garantizó que `IngredientCatalog.populateFromRecipes(this.spanishRecipes)` solo reciba recetas en español.
- **`RecipeService.java`:**
  - Se expusieron los métodos de servicio `getSpanishRecipes()` y `getInternationalRecipes()`.
- **`ApiHandler.java`:**
  - En los endpoints `/api/recipes` y `/api/recipes/browse`, se lee el parámetro de consulta `catalog` (`catalog=es` o `catalog=international`) devolviendo la colección segmentada.
  - En `/api/recipes/sources`, se filtran las fuentes para devolver únicamente los dominios chilenos/españoles (`martita.cl`, `gourmet.cl`, `dereyes.cl`) cuando se pide `catalog=es`, y `seriouseats.com` cuando se pide `catalog=international`.
- **Compilación:**
  - Se compiló con éxito el código Java con JDK 25 hacia `bin/`.

### Paso 2: Construcción de la Vista `internacional.html`
- Se implementó la estructura HTML completa respetando la jerarquía editorial de SmartcookIA:
  - **Cabecera Flotante con Glassmorphism:** Con enlace activo `COCINA INTERNACIONAL` y enlaces a `INICIO`, `FILTROS & RECETAS`, `MI DESPENSA IA` y `MI CUENTA`.
  - **Hero Banner Especializado:** Título *"Cocina Internacional & Serious Eats"*, descripción explicativa en español, barra de búsqueda en inglés para recetas globales e insignias de tags populares en inglés (*Chicken, Pasta, Steak & Beef, Seafood, Chili, Baking*).
  - **Dock de Métricas Rápidas:** Contador de recetas globales disponibles (7.017), tiempo promedio de preparación y técnicas culinarias comprobadas.
  - **Panel de Filtros Especializado:**
    - Filtro por categorías gastronómicas.
    - Filtro de complejidad / dificultad (*Fácil, Media, Avanzada*).
    - Slider dinámico de cantidad de pasos de preparación (de 1 a 20+ pasos).
    - Selector de tiempo máximo de cocción.
  - **Cuadrícula de Recetas:** Grid interactivo optimizado con scroll infinito progresivo, tarjetas con imagen de Serious Eats, tags, tiempo y botón de apertura.
  - **Modal Editorial de Receta Completa:** Visualizador de alta definición con imagen original de Serious Eats, ingredientes en inglés con cantidades, pasos detallados numerados y botón directo para abrir la receta original en `seriouseats.com`.

### Paso 3: Desarrollo del Módulo `src/main/resources/static/js/internacional.js`
- Módulo JavaScript `InternacionalModule` desacoplado y optimizado con:
  - Carga asíncrona hacia `/api/recipes?catalog=international`.
  - Búsqueda en tiempo real con *debounce* de 150ms sobre títulos, ingredientes e instrucciones en inglés.
  - Renderizado por fragmentos de DOM (`DocumentFragment`) para evitar reflows.
  - Integración nativa con el modal gastronómico sin lag en el cursor interactivo.

### Paso 4: Ajuste de `styles.css`
- Se incorporaron las clases de diseño exclusivas para la sección internacional:
  - `.international-hero-banner`, `.international-stats-rack`, `.intl-badge-stat`.
  - `.intl-category-strip`, `.btn-intl-cat`, `.btn-intl-diff`.
  - `.intl-crosslink-banner` y `.btn-intl-crosslink` para la navegación cruzada elegante entre el catálogo en español y el internacional.

### Paso 5: Aislamiento del Buscador y Despensa en `app.js` y `filtros.html`
- En `src/main/resources/static/js/app.js`:
  - `loadRecipesCatalog()` fue reconfigurado para solicitar `/api/recipes?catalog=es` (y browse `/api/recipes/browse?catalog=es`).
  - `loadSourceFilter()` consulta `/api/recipes/sources?catalog=es`, mostrando solo *Martita*, *Gourmet* y *De Reyes*.
- En `filtros.html`:
  - Se agregó el enlace a `COCINA INTERNACIONAL` en la barra de navegación.
  - Se insertó el banner de navegación cruzada `.intl-crosslink-banner` que orienta al usuario que busca recetas en inglés de Serious Eats a ingresar a la sección especializada.

### Paso 6: Actualización de Navegación en `index.html`, `despensa.html` y `login.html`
- Se agregó el enlace `<a href="internacional.html" class="nav-item">COCINA INTERNACIONAL</a>` en la barra de navegación de todas las páginas para asegurar una navegación consistente y sin fisuras en todo el sitio.

### Paso 7: Despliegue en Caliente y Sincronización en `bin/static/`
- Se sincronizaron todos los recursos estáticos hacia `bin/static/`.
- El servidor Java (`com.smartcookia.Main 8080`) cargó las 14.417 recetas totales distribuidas en:
  - **7.400 recetas en español** (despensa, filtros y catálogo hispano).
  - **7.017 recetas internacionales** (sección Cocina Internacional con buscador en inglés).
  - **13.101 ingredientes netamente en español** en `IngredientCatalog` (cero contaminación de ingredientes en inglés).

---

## 4. Archivos Creados y Modificados

### Archivos Creados
- `src/main/resources/static/internacional.html`: Página independiente para recetas internacionales de Serious Eats.
- `src/main/resources/static/js/internacional.js`: Controlador y buscador en inglés para la sección internacional.
- `changelog/2026-09-30_separacion_cocina_internacional_seriouseats.md`: Esta bitácora técnica de cambios.

### Archivos Modificados
- `src/main/java/com/smartcookia/repository/RecipeRepository.java`: Segregación de colecciones `spanishRecipes` e `internationalRecipes`, aislamiento del catálogo de ingredientes y estadísticas por catálogo.
- `src/main/java/com/smartcookia/service/RecipeService.java`: Métodos `getSpanishRecipes()` y `getInternationalRecipes()`.
- `src/main/java/com/smartcookia/web/ApiHandler.java`: Soporte de `catalog=es` e `catalog=international` en `/api/recipes`, `/api/recipes/browse` y `/api/recipes/sources`.
- `src/main/resources/static/css/styles.css`: Estilos visuales del banner internacional, badges, filtros específicos y enlaces cruzados.
- `src/main/resources/static/js/app.js`: Catálogo de recetas y fuentes fijado en `catalog=es`.
- `src/main/resources/static/filtros.html`: Menú superior actualizado y banner hacia Cocina Internacional.
- `src/main/resources/static/index.html`: Menú superior actualizado con Cocina Internacional.
- `src/main/resources/static/despensa.html`: Menú superior actualizado con Cocina Internacional.
- `src/main/resources/static/login.html`: Menú superior actualizado con Cocina Internacional.
- `changelog/README.md`: Actualización del índice histórico con la entrada de hoy.

---

## 5. Estado Final y Verificación de Resultados

- **Pruebas de API Realizadas:**
  - `GET /api/recipes/sources?catalog=es` ➔ `martita.cl` (6.062), `gourmet.cl` (1.320), `dereyes.cl` (18). Total: **7.400 recetas**.
  - `GET /api/recipes/sources?catalog=international` ➔ `seriouseats.com` (7.017). Total: **7.017 recetas**.
  - `GET /api/ingredients` ➔ 13.101 ingredientes exclusivamente en español (sin presencia de términos anglosajones de Serious Eats).
- **Pruebas de Interfaz:**
  - Navegación fluida entre Inicio, Filtros & Recetas, Cocina Internacional, Mi Despensa y Mi Cuenta.
  - La búsqueda por despensa (`filtros.html?mode=pantry`) opera con precisión sobre el recetario hispano sin errores de coincidencia idiomática.
  - La sección `internacional.html` provee búsqueda instantánea en inglés, visualización modal detallada y enlace directo a Serious Eats.
