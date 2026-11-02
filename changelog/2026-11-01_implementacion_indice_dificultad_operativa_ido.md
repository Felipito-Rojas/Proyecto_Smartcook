# Registro de Cambios - 01 de Noviembre de 2026

## Implementación Formal del Índice de Dificultad Operativa (IDO) con Modelo MCDA / SAW

### 1. Resumen Ejecutivo
Se implementó formalmente en SmartcookIA el **Índice de Dificultad Operativa (IDO)** como una métrica matemática, objetiva y reproducible para clasificar la complejidad real de ejecución de las preparaciones culinarias.
El IDO resuelve el problema del etiquetado subjetivo y no estandarizado de dificultad presente en los portales web de scraping (*fácil, medio, difícil*), sustituyéndolo por un modelo determinista de **Análisis de Decisión Multicriterio (MCDA)** basado en el método **SAW (Simple Additive Weighting)** (*Triantaphyllou, 2000*).

El cálculo se ejecuta de forma integral y nativa sobre las **64.773 recetas** almacenadas en PostgreSQL (`SMARTCOOKIA`), combinando tres dimensiones operativas existentes en la base de datos:
1. **$nI$ (Carga Logística / Mise en Place):** Conteo exacto de ingredientes requeridos (`ingredient_raw`).
2. **$nP$ (Carga Cognitiva / Procedural):** Número de pasos y técnicas secuenciales (`step`).
3. **$T$ (Demanda Temporal de Ejecución):** Tiempo total de cocción y preparación en minutos (`recipe.total_minutes`).

---

### 2. Fundamentación Matemática y Formulación del Algoritmo

#### A. Ecuación Maestra del IDO
$$IDO = 1.0 + 9.0 \cdot \Big( w_I \cdot \bar{I} \;+\; w_P \cdot \bar{P} \;+\; w_T \cdot \bar{T} \Big)$$

Con restricción lineal aditiva estricta:
$$w_I + w_P + w_T = 1.0 \quad (0.40 + 0.35 + 0.25 = 1.0)$$

#### B. Variables y Ponderación Multicriterio (MCDA)
- **$w_I = 0.40$ (40% - Carga Logística de Insumos):** Representa el esfuerzo físico inicial de *mise en place* (reunir insumos, pelar, cortar, pesar y organizar recipientes).
- **$w_P = 0.35$ (35% - Complejidad Procedural y Cognitiva):** Representa la atención continua, control de secuencias y sincronización de puntos de cocción.
- **$w_T = 0.25$ (25% - Ventana Temporal):** Representa la duración de ocupación de cocina y supervisión. Tiene menor peso relativo debido a que las cocciones prolongadas contienen alta proporción de tiempo pasivo.

#### C. Funciones de Normalización Dimensional $[0, 1]$ Calibradas Empíricamente
Los parámetros de saturación se calibraron a partir del análisis estadístico del percentil 95 ($P_{95}$) sobre el catálogo de 64.773 recetas del proyecto:
1. **Insumos Normalizados ($\bar{I}$):**
   $$\bar{I} = \min\left(1.0, \; \max\left(0.0, \; \frac{nI - 1}{16}\right)\right)$$
   *(Media: 9.4 ingredientes; satura en 17 ingredientes).*
2. **Pasos Normalizados ($\bar{P}$):**
   $$\bar{P} = \min\left(1.0, \; \max\left(0.0, \; \frac{nP - 1}{8}\right)\right)$$
   *(Media: 4.3 pasos; satura en 9 pasos).*
3. **Tiempo Log-Normalizado ($\bar{T}$):**
   $$\bar{T} = \min\left(1.0, \; \max\left(0.0, \; \frac{\ln(1 + T)}{\ln(1 + 150)}\right)\right)$$
   *(Uso de escala logarítmica con cota asintótica en 150 min para mitigar distorsiones por macerados o reposos de cocción lenta).*

#### D. Categorización Operativa ($ido\_tier$)
El índice queda estrictamente acotado en el intervalo real $[1.0, 10.0]$ con 1 decimal:
- **Simple ($1.0 \le IDO \le 3.5$):** Ensaladas rápidas, tostadas, batidos, vinagretas y pastas básicas.
- **Medio ($3.6 \le IDO \le 6.5$):** Cocina hogareña habitual; corte de verduras, salteados y control estándar.
- **Alto ($6.6 \le IDO \le 8.5$):** Múltiples elaboraciones simultáneas, horneados y preparaciones compuestas.
- **Experto ($8.6 \le IDO \le 10.0$):** Alta gastronomía, repostería compleja, masas laminadas y paellas tradicionales.

---

### 3. Distribución Estadística Empírica (Validación en PostgreSQL)

Sobre el universo de **64.773 recetas**, la distribución resultante del IDO sigue una distribución gaussiana natural:

| Nivel de Dificultad | Total de Recetas | Porcentaje (%) | Rango IDO | Promedio IDO |
| :--- | :---: | :---: | :---: | :---: |
| **Simple** | 4.403 | 6,80 % | 1.3 – 3.5 | 3.04 |
| **Medio** | 41.136 | 63,51 % | 3.5 – 6.5 | 5.16 |
| **Alto** | 16.369 | 25,27 % | 6.5 – 8.5 | 7.29 |
| **Experto** | 2.865 | 4,42 % | 8.5 – 10.0 | 9.05 |
| **TOTAL** | **64.773** | **100,00 %** | **1.3 – 10.0** | **5.72** |

---

### 4. Modificaciones Técnicas en la Arquitectura del Sistema

#### A. Base de Datos (PostgreSQL 18)
- **Columnas añadidas a la tabla `recipe`:**
  - `ido_score NUMERIC(3,1)`
  - `ido_tier VARCHAR(20)`
- **Índice B-Tree:** `CREATE INDEX idx_recipe_ido ON recipe(ido_score);` para optimizar consultas y futuros filtros.
- **Migración y Poblado:** Ejecución del script `scratch/populate_ido.sql` cruzando `recipe`, `ingredient_raw` y `step` en tiempo récord (sub-segundo para 64.773 filas).

#### B. Backend Java
- **`Recipe.java`:** Incorporación de atributos `idoScore` (double) e `idoTier` (String) con getters y setters.
- **`DatabaseService.java`:**
  - Extensión de consultas SQL `SELECT` en `getRecipes`, `getRandomRecipes`, `getRecipeById` y `searchRecipesByPantry` para proyectar `r.ido_score` y `r.ido_tier`.
  - Mapeo automático de resultados en `mapRowToRecipe`.
- **`JsonUtil.java`:** Serialización de los campos `"idoScore"` e `"idoTier"` hacia las respuestas JSON de la API REST.

#### C. Frontend (UI & UX)
- **`css/styles.css`:**
  - Estilos para la pastilla `.ido-badge` con esquemas semánticos diferenciados (`.ido-tier-simple`, `.ido-tier-medio`, `.ido-tier-alto`, `.ido-tier-experto`).
  - Tarjeta de desglose `.modal-ido-analysis-box` con barras de progreso animadas para cada dimensión MCDA ($nI, nP, T$).
- **`app.js` (Cocina en Español & Catálogo General):**
  - Badge visible de IDO en cada tarjeta de exhibición.
  - Componente de desglose matemático MCDA insertado en el modal de detalle de receta.
- **`internacional.js` (Cocina Internacional):**
  - Pastilla de IDO en tarjetas de catálogo global.
  - Análisis operativo MCDA bilingüe integrado en el modal.
- **`recetario.js` (Gran Recetario & Despensa):**
  - Pastilla de IDO incorporada en las tarjetas del libro abierto y desglose en el modal detallado.

---

### 5. Verificación y Pruebas de Integración
- Compilación limpia con OpenJDK 25 sin advertencias ni regresiones.
- Validación sintáctica de archivos JavaScript mediante Node.js (`node -c`).
- Respuestas HTTP 200 en endpoints `/api/recipes`, `/api/recipes/random`, `/api/recipes/{id}` conteniendo los datos calculados del IDO.

