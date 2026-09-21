# Convocatoria e Integración de Archivos JSON Actuales con Filtro Dedicado por Página Web

- **Fecha:** 16 de Septiembre de 2026
- **Módulo:** Motor de Carga de Datos, API REST y Filtro de Fuentes Frontend
- **Versión:** SmartcookIA v2.4

---

## 1. Planteamiento de la Consulta

El usuario solicitó:
> *"Continuemos hoy con Smartcook IA. Quiero que en base a los archivos json actuales convoque la pagina actual, mejor dicho, que las muestre con el filtro dedicado que ya tiene. Quiero que de ahora en adelante hagas una carpeta que detalle y documente los cambios con fechas, que aparezca un titulo descriptivo, el planteamiento de la consulta y la resolucion paso a paso. Con esto claro procede con el cambio."*

### Contexto y Necesidad Detectada:
1. **Archivos JSON en `data/`:**
   En el directorio `data/` se encontraban disponibles:
   - `dereyes_recetas.json` (Recetas extraídas de `www.dereyes.cl`, 18 recetas con estructura de ingredientes, pasos y atributos detallados).
   - `gourmet_recetas.json` (Recetas de `www.gourmet.cl`, 1.320 recetas).
   - `martita_recetas.json` (Recetas de `martita.cl`, 6.062 recetas).
2. **Estado en Memoria del Servidor:**
   El servidor Java llevaba varias horas en ejecución previa a la incorporación de `dereyes_recetas.json`, por lo que su almacén en memoria (`memoryStore`) sólo indexaba 7.382 recetas y el endpoint `/api/recipes/sources` únicamente exponía `martita.cl` y `gourmet.cl`.
3. **Filtro Dedicado en el Frontend:**
   Se requería asegurar que la interfaz principal (`index.html`) convoque y muestre con total fidelidad las recetas de todos los archivos JSON vigentes, permitiendo filtrarlas de manera dedicada por origen (`dereyes.cl`, `gourmet.cl`, `martita.cl`), tanto individualmente como en conjunto.
4. **Instauración de Sistema de Registro de Cambios:**
   Crear una carpeta de documentación cronológica (`changelog/`) que sirva de estándar para registrar de aquí en adelante cada intervención con título descriptivo, planteamiento de la consulta y resolución paso a paso.

---

## 2. Resolución Paso a Paso

### Paso 1: Auditoría de Archivos de Datos (`data/`)
- Se realizó una inspección del directorio `data/` confirmando los 3 archivos principales:
  - `dereyes_recetas.json` (31.911 bytes)
  - `gourmet_recetas.json` (2.350.202 bytes)
  - `martita_recetas.json` (5.826.768 bytes)
- Se verificó la estructura interna de `dereyes_recetas.json`:
  - Propiedades: `url`, `fuente`, `titulo`, `imagen`, `dificultad`, `tiempo_de_preparacion`, `porciones`, `tiempo_de_coccion`, `categoria`, `ingredientes`, `pasos`.
  - Dominio de origen: `https://www.dereyes.cl/...`

### Paso 2: Evaluación del Repositorio Java (`RecipeRepository.java`)
- Se examinó el flujo de carga automática en `RecipeRepository.loadAllJsonFilesFromDataDir()`:
  - Lee dinámicamente todo archivo con patrón `*.json` en `data/`.
  - Deduplica títulos idénticos y unifica ingredientes normalizados.
  - La función `getSourceStats()` mapea el dominio extrayendo el host de `sourceUrl` o usando `sourcePlatform` como alternativa.

### Paso 3: Recarga y Sincronización del Servidor en Caliente
- Se disparó la recarga en memoria del catálogo ejecutando `POST /api/recipes/reload`.
- El resultado confirmó la indexación total de las 7.400 recetas:
  - `martita.cl`: 6.062 recetas.
  - `gourmet.cl`: 1.320 recetas.
  - `dereyes.cl`: 18 recetas indexadas sin pérdida.
- Se verificó el endpoint `/api/recipes/sources` devolviendo las 3 fuentes con sus contadores exactos.

### Paso 4: Optimización del Frontend (`app.js`)
Se realizaron mejoras clave en `src/main/resources/static/js/app.js`:
1. **Carga Concurrente Inmediata:**
   - Se transformó `init()` para utilizar `Promise.all([this.loadRecipesCatalog(), this.loadSourceFilter()])`.
   - Esto permite que los chips de las fuentes se muestren inmediatamente al abrir la página sin esperar la descarga secuencial del catálogo completo.
2. **Extracción y Normalización Unificada de Dominios:**
   - Se implementó `extractDomainFromRecipe(recipe)` que normaliza a minúsculas y elimina prefijos (`www.`, `https://`), asegurando consistencia con el backend.
   - Se añadió fallback a `recipe.sourcePlatform` en caso de ausencia o formato relativo de URL.
3. **Filtro Dinámico por Parámetro URL:**
   - Se añadió soporte en `checkUrlParams()` para el parámetro `?source=dereyes.cl` (o cualquier otro dominio), permitiendo enlazar directamente vistas filtradas por página web.
4. **Emoji y Badges Dedicados:**
   - Se validó el mapeo visual de chips:
     - 👑 `dereyes.cl`
     - 👨‍🍳 `gourmet.cl`
     - 🧑‍🍳 `martita.cl`
5. **Sincronización de Recursos Estáticos:**
   - Se actualizaron en sincronía `src/main/resources/static/js/app.js` y `bin/static/js/app.js`.

### Paso 5: Creación del Directorio de Documentación de Cambios
- Se creó el directorio `changelog/` en la raíz del proyecto.
- Se creó `changelog/README.md` como índice rector de la bitácora histórica.
- Se generó el presente archivo de detalle: `changelog/2026-09-16_integracion_archivos_json_y_filtro_fuentes.md`.

---

## 3. Archivos Modificados y Creados

| Archivo | Tipo | Descripción del Cambio |
| :--- | :---: | :--- |
| `src/main/resources/static/js/app.js` | Modificado | Carga concurrente con `Promise.all`, método `extractDomainFromRecipe`, soporte de parámetro URL `?source=`, normalización en `toggleSourceFilter`. |
| `bin/static/js/app.js` | Modificado | Reflejo compilado y distribuido de `app.js` para el servidor web activo. |
| `changelog/README.md` | Creado | Índice rector y estructura estándar de la bitácora histórica. |
| `changelog/2026-09-16_integracion_archivos_json_y_filtro_fuentes.md` | Creado | Documento de registro detallado de la consulta y resolución paso a paso. |

---

## 4. Verificación y Resultados

- **Endpoint `/api/recipes/sources`:**
  ```json
  {
    "sources": [
      { "domain": "martita.cl", "count": 6062 },
      { "domain": "gourmet.cl", "count": 1320 },
      { "domain": "dereyes.cl", "count": 18 }
    ],
    "totalSources": 3,
    "totalRecipes": 7400
  }
  ```
- **Prueba en Navegador (`http://localhost:8080`):**
  - La sección *"🌐 Filtrar por Página Web de Origen"* muestra los tres chips activos:
    - `🧑‍🍳 martita.cl (6062)`
    - `👨‍🍳 gourmet.cl (1320)`
    - `👑 dereyes.cl (18)`
  - Al hacer clic sobre cualquier chip (ej. `👑 dereyes.cl`), el recetario se filtra instantáneamente mostrando únicamente las recetas de esa fuente (ej. *Empanadas de Pino al Horno*, *Pastel de Choclo*, *Pan de Pascua*, etc.).
  - Los botones *"✅ Todas"* y *"❌ Ninguna"* restauran o limpian la selección al instante.
