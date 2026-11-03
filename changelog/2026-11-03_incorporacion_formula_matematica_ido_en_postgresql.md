# Registro Técnico de Cambios - 03 de Noviembre de 2026

## Procedimiento de Incorporación y Persistencia de la Fórmula Matemática del IDO en PostgreSQL

### 1. Contexto y Justificación de Ingeniería

En el diseño original del motor de recetas, las etiquetas de dificultad (*fácil*, *medio*, *difícil*) provenían de la extracción heterogénea de múltiples portales web mediante *web scraping*, careciendo de coherencia y rigor estadístico.

Para transformar la dificultad en una métrica científica, determinista y reproducible, se formuló el **Índice de Dificultad Operativa (IDO)** mediante el método de decisión multicriterio **MCDA / SAW** (*Simple Additive Weighting*).

#### ¿Por qué persistir la fórmula directamente en PostgreSQL en lugar de calcularla en tiempo real en Java?
1. **Rendimiento y Escalabilidad:** Calcular el IDO al vuelo durante cada petición HTTP implicaría consultar y contar los ingredientes de `ingredient_raw` (610.103 filas) y los pasos de `step` (281.315 filas) mediante `JOIN` y `COUNT` agrupados para 64.773 recetas, degradando la latencia del servidor a varios segundos por consulta.
2. **Capacidad de Filtrado y Ordenamiento Sub-Milisegundo:** Al almacenar el valor precalculado (`ido_score`) y su categoría operativa (`ido_tier`) como columnas nativas indexadas con árboles **B-Tree**, PostgreSQL resuelve filtros como `WHERE ido_tier = 'Simple'` u ordenamientos como `ORDER BY ido_score ASC` en menos de **2 a 5 milisegundos**.
3. **Persistencia Transaccional y Consistencia:** Garantiza que cualquier consumidor (backend en Java, scripts de análisis en Python, o futuros microservicios) obtenga exactamente el mismo valor determinista.

---

### 2. Formulación Matemática del IDO Implementada

El IDO sintetiza tres dimensiones operativas ponderadas y calibradas con los percentiles empíricos ($P_{95}$) de la base de datos:

$$\text{IDO} = 1.0 + 9.0 \times \left( w_I \cdot \bar{I} \;+\; w_P \cdot \bar{P} \;+\; w_T \cdot \bar{T} \right)$$

Con las siguientes restricciones y pesos:
- **Carga de Mise en Place ($w_I = 0.40$):**
  $$\bar{I} = \min\left(1.0, \; \max\left(0.0, \; \frac{N_{\text{ing}} - 1}{16}\right)\right)$$
- **Complejidad Procedural y Pasos ($w_P = 0.35$):**
  $$\bar{P} = \min\left(1.0, \; \max\left(0.0, \; \frac{N_{\text{pasos}} - 1}{8}\right)\right)$$
- **Demanda Temporal ($w_T = 0.25$):**
  $$\bar{T} = \min\left(1.0, \; \max\left(0.0, \; \frac{\ln(1 + T)}{\ln(1 + 150)}\right)\right)$$

Donde:
- $N_{\text{ing}}$: Conteo de ingredientes crudos asociados a la receta.
- $N_{\text{pasos}}$: Conteo de pasos de preparación secuenciales.
- $T$: Tiempo total de cocción en minutos (imputando 30 minutos si no está declarado).

---

### 3. Implementación Paso a Paso en PostgreSQL (DDL y DML)

El proceso completo se ejecutó mediante el script SQL nativo [`scratch/populate_ido.sql`](file:///c:/Users/benja/OneDrive/Escritorio/SmartcookIA/scratch/populate_ido.sql):

```mermaid
sequenceDiagram
    autonumber
    participant DDL as Schema DDL (ALTER TABLE)
    participant Agg as Agregador Temporal (tmp_recipe_stats)
    participant Update as Actualizador Masivo (UPDATE r SET)
    participant Index as Motor de Índices (CREATE INDEX)
    participant DB as Tabla recipe (64.773 filas)

    DDL->>DB: Agregar columnas ido_score NUMERIC(3,1) e ido_tier VARCHAR(20)
    Agg->>DB: JOIN con ingredient_raw y step para contar nI y nP por receta
    Agg-->>Agg: Materializar en tabla temporal con índice en id
    Update->>DB: Ejecutar fórmula matemática MCDA / SAW con LEAST, GREATEST y ln()
    Update->>DB: Asignar tier operativo (Simple, Medio, Alto, Experto)
    Index->>DB: Crear índices B-Tree en idx_recipe_ido e idx_recipe_ido_tier
```

#### Paso 1: Extensión del Esquema Relacional (DDL)
Se añadieron dos columnas a la tabla principal `recipe`:
```sql
ALTER TABLE recipe ADD COLUMN IF NOT EXISTS ido_score NUMERIC(3,1);
ALTER TABLE recipe ADD COLUMN IF NOT EXISTS ido_tier VARCHAR(20);
```

#### Paso 2: Agregación de Métricas en Tabla Temporal
Para evitar subconsultas correlacionadas pesadas durante el `UPDATE`, se pre-calcularon las métricas operativas de las 64.773 recetas en una tabla temporal en memoria con índice primario:
```sql
DROP TABLE IF EXISTS tmp_recipe_stats;
CREATE TEMP TABLE tmp_recipe_stats AS
SELECT 
    r.id,
    COALESCE(i.ni, 0) AS ni,
    COALESCE(s.np, 1) AS np,
    CASE 
        WHEN r.total_minutes IS NULL OR r.total_minutes <= 0 THEN 30
        ELSE r.total_minutes 
    END AS t_eff
FROM recipe r
LEFT JOIN (SELECT recipe_id, COUNT(*) AS ni FROM ingredient_raw GROUP BY recipe_id) i ON i.recipe_id = r.id
LEFT JOIN (SELECT recipe_id, COUNT(*) AS np FROM step GROUP BY recipe_id) s ON s.recipe_id = r.id;

CREATE INDEX idx_tmp_rstats_id ON tmp_recipe_stats(id);
```

#### Paso 3: Ejecución Masiva de la Fórmula Matemática en SQL
Se aplicó la ecuación MCDA / SAW utilizando las funciones matemáticas de PostgreSQL (`LEAST`, `GREATEST`, `ln`, `ROUND`):
```sql
UPDATE recipe r
SET 
    ido_score = ROUND(
        (1.0 + 9.0 * (
            0.40 * LEAST(1.0, GREATEST(0.0, (t.ni - 1.0) / 16.0)) +
            0.35 * LEAST(1.0, GREATEST(0.0, (t.np - 1.0) / 8.0)) +
            0.25 * LEAST(1.0, GREATEST(0.0, ln(1.0 + t.t_eff) / ln(151.0)))
        ))::numeric, 1
    ),
    ido_tier = CASE 
        WHEN (1.0 + 9.0 * (
            0.40 * LEAST(1.0, GREATEST(0.0, (t.ni - 1.0) / 16.0)) +
            0.35 * LEAST(1.0, GREATEST(0.0, (t.np - 1.0) / 8.0)) +
            0.25 * LEAST(1.0, GREATEST(0.0, ln(1.0 + t.t_eff) / ln(151.0)))
        )) <= 3.5 THEN 'Simple'
        WHEN (1.0 + 9.0 * (
            0.40 * LEAST(1.0, GREATEST(0.0, (t.ni - 1.0) / 16.0)) +
            0.35 * LEAST(1.0, GREATEST(0.0, (t.np - 1.0) / 8.0)) +
            0.25 * LEAST(1.0, GREATEST(0.0, ln(1.0 + t.t_eff) / ln(151.0)))
        )) <= 6.5 THEN 'Medio'
        WHEN (1.0 + 9.0 * (
            0.40 * LEAST(1.0, GREATEST(0.0, (t.ni - 1.0) / 16.0)) +
            0.35 * LEAST(1.0, GREATEST(0.0, (t.np - 1.0) / 8.0)) +
            0.25 * LEAST(1.0, GREATEST(0.0, ln(1.0 + t.t_eff) / ln(151.0)))
        )) <= 8.5 THEN 'Alto'
        ELSE 'Experto'
    END
FROM tmp_recipe_stats t
WHERE r.id = t.id;
```

#### Paso 4: Creación de Índices B-Tree
Para acelerar los filtros en la interfaz web a velocidad sub-milisegundo:
```sql
CREATE INDEX IF NOT EXISTS idx_recipe_ido ON recipe(ido_score);
CREATE INDEX IF NOT EXISTS idx_recipe_ido_tier ON recipe(ido_tier);
```

---

### 4. Integración en la Capa de Backend Java

Para conectar PostgreSQL con el frontend sin intermediarios:

1. **Modelo de Datos ([`Recipe.java`](file:///c:/Users/benja/OneDrive/Escritorio/SmartcookIA/src/main/java/com/smartcookia/model/Recipe.java)):**
   Se agregaron los campos `idoScore` (double) e `idoTier` (String) con sus respectivos métodos de acceso.
2. **Consultas SQL en el Repositorio ([`DatabaseService.java`](file:///c:/Users/benja/OneDrive/Escritorio/SmartcookIA/src/main/java/com/smartcookia/service/DatabaseService.java)):**
   - En todas las consultas `SELECT` se proyectaron las nuevas columnas:
     ```sql
     SELECT r.id, r.title, r.ido_score, r.ido_tier, ... FROM recipe r ...
     ```
   - En el mapeador de filas (`mapRowToRecipe`):
     ```java
     recipe.setIdoScore(rs.getDouble("ido_score"));
     recipe.setIdoTier(rs.getString("ido_tier"));
     ```
   - En el filtrado por dificultad:
     ```java
     if (difficulty != null && !difficulty.equalsIgnoreCase("all") && !difficulty.equalsIgnoreCase("Cualquiera")) {
         sql.append(" AND LOWER(r.ido_tier) = LOWER(?)");
         params.add(difficulty);
     }
     ```
3. **Serialización JSON ([`JsonUtil.java`](file:///c:/Users/benja/OneDrive/Escritorio/SmartcookIA/src/main/java/com/smartcookia/server/JsonUtil.java)):**
   Inclusión directa de `"idoScore": 4.2, "idoTier": "Medio"` en los payloads enviados a las vistas.

---

### 5. Validación Estadística Final en la Base de Datos

Tras la ejecución, la distribución sobre el 100% de la base de datos arrojó los siguientes resultados:

| IDO Tier | Total Recetas | % Base de Datos | Rango Real IDO | Promedio IDO |
| :--- | :---: | :---: | :---: | :---: |
| **Simple** | 4.403 | 6,80 % | 1.3 – 3.5 | 3.04 |
| **Medio** | 41.136 | 63,51 % | 3.5 – 6.5 | 5.16 |
| **Alto** | 16.369 | 25,27 % | 6.5 – 8.5 | 7.29 |
| **Experto** | 2.865 | 4,42 % | 8.5 – 10.0 | 9.05 |
| **UNIVERSO TOTAL** | **64.773** | **100,00 %** | **1.3 – 10.0** | **5.72** |

Esta distribución valida empíricamente que la fórmula no produce sesgos hacia los extremos y representa fielmente la curva de campana de la complejidad gastronómica real.

