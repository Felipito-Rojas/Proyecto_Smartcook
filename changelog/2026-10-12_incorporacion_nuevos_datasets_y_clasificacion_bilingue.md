# Registro de Cambios - 12 de Octubre de 2026

## Incorporación de Nuevos Datasets JSON, Clasificación Bilingüe y Optimización O(1)

### 1. Resumen Ejecutivo
Se integraron y clasificaron rigurosamente los nuevos conjuntos de datos gastronómicos depositados en el directorio `data/` (~100 MB totales). Siguiendo las directrices del proyecto:
- Las recetas en **inglés** se aislaron de forma exclusiva en **Cocina Internacional** ([`internacional.html`](file:///c:/Users/benja/OneDrive/Escritorio/SmartcookIA/src/main/resources/static/internacional.html)).
- Las recetas en **español** se integraron al catálogo maestro nacional e hispano con filtrado de despensa en **Filtros & Recetas** ([`filtros.html`](file:///c:/Users/benja/OneDrive/Escritorio/SmartcookIA/src/main/resources/static/filtros.html)).
- Se reestructuró el almacenamiento interno de `RecipeRepository` sustituyendo la estructura $O(N^2)$ por tablas hash indexadas $O(1)$, reduciendo el tiempo de carga e indexación de más de 64.700 recetas de minutos a tan solo **6 segundos**.

---

### 2. Distribución y Clasificación de Fuentes de Datos

#### A. Catálogo Nacional & Hispano (Español)
Ubicación en UI: **Filtros & Recetas** (`filtros.html`)  
Endpoint API: `/api/recipes?catalog=es` | `/api/recipes/sources?catalog=es`
- **Directo al Paladar (`directoalpaladar_recetas.json`):** 9.419 recetas indexadas.
- **Martita Serani (`martita_recetas.json`):** 6.062 recetas indexadas.
- **Gourmet (`gourmet_recetas.json`):** 1.320 recetas indexadas.
- **De Reyes (`dereyes_recetas.json`):** 18 recetas indexadas.
- **Total Español:** **16.819 recetas**.
- **Catálogo de Despensa:** Generado dinámicamente con **16.025 ingredientes en español**, preservando la pureza de ingredientes para el cruce de refri/despensa.

#### B. Catálogo Global (Inglés)
Ubicación en UI: **Cocina Internacional** (`internacional.html`)  
Endpoint API: `/api/recipes?catalog=international` | `/api/recipes/sources?catalog=international`
- **Allrecipes (`allrecipes_recetas.json`):** 31.636 recetas indexadas.
- **BBC Good Food (`bbcgoodfood_recetas.json`):** 9.230 recetas indexadas.
- **Serious Eats (`seriouseats_recetas.json`):** 7.017 recetas indexadas.
- **Tasty (`tasty_recetas.json`):** 20 recetas indexadas.
- **Total Internacional:** **47.903 recetas**.
- **Aislamiento:** Libre del filtro de despensa local para evitar contaminación léxica y redundancia de datos.

---

### 3. Modificaciones Técnicas en Backend y Frontend

1. **`RecipeRepository.java`:**
   - **Indexación Hash O(1):** Se implementaron `idMap`, `urlMap` y `titlePlatformMap` en conjunto con un `ArrayList` sincronizado en lugar de `CopyOnWriteArrayList`, eliminando copias masivas de memoria y garantizando deduplicación instantánea.
   - **Clasificación Bilingüe:** Se actualizó `isInternational(Recipe r)` para incluir patrones de plataforma, URL e ID para `Serious Eats`, `Allrecipes`, `BBC Good Food` y `Tasty`.
   - **Normalización de Plataformas:** Se implementó detección por nombre de archivo y dominio (`extractDomain`) asignando nombres limpios oficiales a cada receta.
2. **`internacional.html` & `internacional.js`:**
   - Se actualizó el encabezado y estadísticas (+47.900 preparaciones de Allrecipes, BBC Good Food, Serious Eats y Tasty).
   - Se añadió un selector visual de portales gastronómicos internacionales (`All`, `Allrecipes`, `BBC Food`, `Serious Eats`, `Tasty`) con filtrado dinámico reactivo en el panel lateral.
3. **`filtros.html`:**
   - Se actualizó el encabezado (+16.800 recetas de Directo al Paladar, Martita, Gourmet y De Reyes).
   - Se verifica la integración automática de los 4 portales hispanos en la barra de chips de fuentes (`source-chips-container`).
4. **`run.bat`:**
   - Se incorporó el flag de memoria heap `-Xmx2G` para garantizar ejecución con holgura para datasets extensos.

---

### 4. Verificación y Resultados
- **Total General:** 64.722 recetas indexadas en memoria.
- **HTTP Status:** Respuestas 200 en todos los endpoints de paginación (`/api/recipes/browse`) y estadísticas de fuentes (`/api/recipes/sources`).
