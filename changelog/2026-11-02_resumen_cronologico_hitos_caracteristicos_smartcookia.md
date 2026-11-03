# Resumen Cronológico de Hitos Característicos y Fases de Desarrollo: SmartcookIA

- **Proyecto:** SmartcookIA — Asistente Inteligente de Cocina, Optimización de Despensa y Clasificación Multicriterio
- **Autores:** Benjamín Fuentes & Felipe Rojas
- **Propósito del Documento:** Consolidación histórica y técnica de hitos de desarrollo para sustento de Tesis de Grado y elaboración de Carta Gantt.
- **Fecha de Emisión:** 2 de Noviembre de 2026

---

## 1. Visión Global de la Arquitectura del Sistema

SmartcookIA es una plataforma integral orientada a la reducción del desperdicio alimentario, el cruce inteligente de inventarios domésticos (*Despensa Inteligente*) y la evaluación matemática del esfuerzo culinario mediante el **Índice de Dificultad Operativa (IDO)**. 

A lo largo de su ciclo de desarrollo, el sistema evolucionó desde un prototipo en memoria basado en archivos JSON hacia una **arquitectura híbrida de alto rendimiento**, respaldada por una base de datos relacional PostgreSQL con más de **64.700 recetas normalizadas** y un asistente conversacional motorizado por **modelos de lenguaje masivo (LLM via Groq/Grok API)**.

---

## 2. Cronología Detallada de Hitos Característicos

A continuación se desglosan los hitos clave agrupados por fecha exacta, indicando el problema abordado, la solución implementada y su valor característico dentro del proyecto:

```
[08 Sep 2026] ──> [16-21 Sep 2026] ──> [30 Sep - 02 Oct 2026] ──> [06-10 Oct 2026]
   Fase 1              Fase 2                    Fase 3                 Fase 4
Prototipo Core    Servidor & Auth          Cocina Internacional    Ingesta Masiva
  Algorítmico        Multiusuario               & Split UI             Scraping

[12-14 Oct 2026] ──> [20-25 Oct 2026] ──> [26 Oct 2026] ──> [01 Nov 2026] ──> [02 Nov 2026]
    Fase 5                Fase 6               Fase 7             Fase 8             Fase 9
Clasificación       Migración 100%       Algoritmo Despensa    Formulación IDO   Refinamiento Despensa
  Bilingüe          a PostgreSQL          sobre PostgreSQL      (MCDA / SAW)     & Asistente Chef IA
```

---

### Hito 1: Prototipo Core y Lógica de Optimización
- **Fecha:** `2026-09-08`
- **Componentes:** `RecipeOptimizer.java`, `Ingredient.java`, `Recipe.java`.
- **Descripción:**
  - Creación del repositorio y modelado inicial de objetos culinarios.
  - Implementación del primer algoritmo heurístico de optimización de ingredientes, calculando el ratio entre existencias disponibles y faltantes.
- **Aporte Característico:** Establecimiento de las bases algorítmicas de la plataforma.

---

### Hito 2: Servidor Embebido, Seguridad y Gestión Multiusuario
- **Fecha:** `2026-09-16` a `2026-09-21`
- **Componentes:** `SmartCookServer.java`, `ApiHandler.java`, `AuthService.java`, `PasswordHasher.java`, `login.html`.
- **Descripción:**
  - Desarrollo de un servidor HTTP embebido nativo en Java 25 sin dependencias pesadas de frameworks externos (cero latencia de inicio).
  - Módulo de autenticación con hashing seguro de contraseñas mediante PBKDF2/SHA-256.
  - Soporte de modo Invitado para permitir la exploración inmediata sin fricción de registro.
  - Primer diseño editorial del Hero Slider con disipación suave (crossfade) en la página principal.
- **Aporte Característico:** Autonomía operativa total sin depender de contenedores de aplicaciones externos tipo Tomcat o Spring Boot pesado.

---

### Hito 3: Desacoplamiento de Cocina Internacional y Split Layout
- **Fecha:** `2026-09-30` a `2026-10-02`
- **Componentes:** `internacional.html`, `internacional.js`, `styles.css`.
- **Descripción:**
  - Creación de una sección dedicada para el repertorio culinario en inglés (Serious Eats, Allrecipes).
  - Diseño de un *Split Layout* con scroll independiente: barra lateral de filtros fija a la izquierda y visualización fluida de recetas a la derecha.
  - Portal de navegación en `index.html` con menús desplegables tipo acordeón y créditos de autores institucionales.
- **Aporte Característico:** Ergonomía de navegación avanzada que evita el recalculo completo de la página al cambiar filtros.

---

### Hito 4: Procesamiento de Lenguaje Natural (NLP) e Ingesta Masiva
- **Fecha:** `2026-10-06` a `2026-10-10`
- **Componentes:** Pipeline de Web Scraping, scripts de normalización lingüística.
- **Descripción:**
  - Integración masiva de datos procedentes de 8 fuentes internacionales y nacionales:
    - *Fuentes hispanas:* Directo al Paladar, Gourmet, Martita Serani, De Reyes.
    - *Fuentes internacionales:* Allrecipes, BBC Good Food, Serious Eats, Tasty.
  - Limpieza algorítmica de insumos: eliminación de unidades de medida, adjetivos de corte y unificación de sinónimos culinarios (ej: "cebolla picada en pluma" $\rightarrow$ "cebolla").
- **Aporte Característico:** Homogeneización de vocabularios culinarios heterogéneos entre diferentes países hispanohablantes y anglosajones.

---

### Hito 5: Clasificación Bilingüe y Presentación Académica Editorial
- **Fecha:** `2026-10-12` a `2026-10-14`
- **Componentes:** `filtros.html`, `despensa.html`, `editorial-ui.js`, changelogs asociados.
- **Descripción:**
  - Bipartición formal del catálogo en memoria: **16.819 recetas en español** y **47.903 recetas en inglés**.
  - Supresión de emojis infantiles o distractores visuales en la interfaz, adoptando una estética editorial sobria con paleta de colores cálidos (oro viejo `#C59B27`, carbón `#1C1917`, pergamino `#FAF7F2`).
  - Concepto conceptual de "Libro de Recetas" para presentar las preparaciones de la despensa.
- **Aporte Característico:** Alineamiento de la interfaz con los estándares estéticos y formales de una tesis universitaria de alta calidad.

---

### Hito 6: Migración 100% a Base de Datos Relacional PostgreSQL
- **Fecha:** `2026-10-20` a `2026-10-25`
- **Componentes:** `DatabaseService.java`, contenedor Docker `SMARTCOOKIA`, scripts de esquema SQL.
- **Descripción:**
  - Abandono total de la carga de archivos JSON en memoria RAM, migrando la totalidad de los datos a una base de datos relacional PostgreSQL 17 optimizada.
  - Diseño del esquema relacional:
    - `recipe`: Metadata general (título, porciones, tiempo, dificultad, idioma, IDO).
    - `ingredient_raw`: Insumos originales tal como fueron redactados por el autor.
    - `ingredient_normalized`: Insumos canónicos lematizados vinculados para cruce matemático.
    - `step`: Instrucciones de preparación ordenadas secuencialmente.
    - `source` & `category`: Normalización de portales y categorías culinarias.
  - Creada la funcionalidad de sorteo culinario interactivo y la cuadrícula de libre exhibición con ingredientes crudos.
- **Aporte Característico:** Escalabilidad empresarial: reducción del consumo de memoria del servidor Java en más de un 80% y ejecución de búsquedas complejas en milisegundos mediante índices B-Tree y GIN.

---

### Hito 7: Motor Analítico de Despensa sobre SQL
- **Fecha:** `2026-10-26`
- **Componentes:** `DatabaseService.searchRecipesByPantry`, `despensa.html`, `recetario.html`.
- **Descripción:**
  - Creación de un algoritmo SQL basado en Common Table Expressions (CTEs):
    $$\text{candidate\_recipes} \longrightarrow \text{ranked\_recipes} \longrightarrow \text{pantry\_matches}$$
  - Cálculo dinámico en el motor de base de datos de:
    - `matched_count`: Cantidad de ingredientes disponibles en casa.
    - `missing_count`: Insumos faltantes para completar la receta.
    - `match_percent`: Porcentaje de afinidad.
  - Clasificación automática entre recetas **"100% Preparables (Listas)"** (desperdicio cero y cero compras) y recetas donde **"Falta 1 Ingrediente"**.
  - Catálogo de 2.500 ingredientes normalizados con selector predictivo en la despensa.
- **Aporte Característico:** Traslado del cómputo analítico pesado desde el navegador web hacia el motor de base de datos relacional.

---

### Hito 8: Formulación Matemática del Índice de Dificultad Operativa (IDO)
- **Fecha:** `2026-11-01`
- **Componentes:** `populate_ido.sql`, `DatabaseService.java`, `Recipe.java`, documento formal en `changelog/`.
- **Descripción:**
  - Modelación matemática formal del esfuerzo culinario bajo la teoría de **Análisis de Decisión Multicriterio (MCDA)** mediante el método de Suma Ponderada Simple (*Simple Additive Weighting - SAW*, Triantaphyllou 2000):
    $$IDO = 10 \cdot \Big[ 0.40 \cdot \mathcal{N}(n_I) + 0.35 \cdot \mathcal{N}(n_P) + 0.25 \cdot \mathcal{N}(T) \Big]$$
  - Desglose de factores ponderados:
    1. **Mise en Place ($\alpha = 0.40$):** Carga logística de pesado, corte y porcionado de insumos.
    2. **Pasos de Preparación ($\beta = 0.35$):** Complejidad cognitiva y secuencial de las instrucciones.
    3. **Tiempo de Cocción ($\gamma = 0.25$):** Escalamiento logarítmico del tiempo total para amortiguar dispersiones extremas en cocciones prolongadas.
  - Escala continua normalizada de **1.0 a 10.0** clasificada en cuatro niveles estrictos:
    - 🟢 **Simple:** $IDO \le 3.5$
    - 🟡 **Medio:** $3.6 \le IDO \le 6.5$
    - 🟠 **Alto:** $6.6 \le IDO \le 8.5$
    - 🔴 **Experto:** $IDO \ge 8.6$
  - Pre-cálculo masivo e indexación en las **64.773 recetas** de PostgreSQL.
- **Aporte Característico:** Principal contribución teórica y académica del proyecto de tesis: reemplazo de las subjetivas etiquetas de texto de los portales ("fácil", "media") por un índice objetivo, medible y algorítmicamente sustentado.

---

### Hito 9: Refinamiento de Despensa por IDO y Asistente Virtual "Chef IA"
- **Fecha:** `2026-11-02`
- **Componentes:** `recetario.html`, `recetario.js`, `GrokAiService.java`, `chef-assistant.js`, `styles.css`.
- **Descripción:**
  - **Ordenación por Esfuerzo:** El recetario de la despensa ordena de forma predeterminada las recetas de menor faltante y de fácil a más difícil (`ido_score ASC`).
  - **Filtro de Dificultad Estricto:** Segmentación por niveles IDO donde la selección de un tier excluye 100% las recetas de otros niveles (cero fugas de recetas mal clasificadas).
  - **Cuadrícula de Exhibición Culinaria:** Renovación visual del libro de recetas, adaptando la cuadrícula moderna de alta gama (`exhibition-recipe-card`) donde se marcan con `✓` verde los ingredientes que el usuario ya tiene en casa.
  - **Modal con Imagen Original:** Ajuste a `object-fit: contain` para no deformar ni recortar fotografías gastronómicas y botón "X" superior derecho.
  - **Chef IA Conversacional (Groq / xAI API):**
    - Botón flotante en el margen inferior derecho con avatar minimalista sin rasgos faciales pero con gorro de chef tradicional.
    - Panel lateral derecho deslizante con auto-scroll continuo y memoria efímera por sesión (`sessionStorage`).
    - Integración con el motor de inferencia de alta velocidad de Groq (`openai/gpt-oss-20b`) con respuestas en menos de 100 ms.
    - Delimitación estricta de dominio (guardrails) para responder exclusivamente dudas culinarias, cálculo del IDO y navegación en SmartcookIA.
- **Aporte Característico:** Cierre del ciclo de experiencia de usuario: asistencia personalizada en tiempo real y visualización unificada de todo el catálogo.

---

## 3. Matriz Sintética de Hitos para Carta Gantt

Esta matriz resume las fases cronológicas para su inmediata incorporación a herramientas de gestión de proyectos (Microsoft Project, GanttProject, Notion o Mermaid):

| ID | Hito / Fase de Trabajo | Fecha Inicio | Fecha Fin | Entregable Técnico Principal |
| :---: | :--- | :---: | :---: | :--- |
| **H-01** | Prototipo Inicial y Lógica Heurística | 2026-09-08 | 2026-09-12 | Motor `RecipeOptimizer` y modelos POJO base |
| **H-02** | Servidor Embebido, Seguridad y Auth | 2026-09-16 | 2026-09-21 | `SmartCookServer`, PBKDF2 hashing, modo Invitado |
| **H-03** | Cocina Internacional y Split Layout | 2026-09-30 | 2026-10-02 | Vista bilingüe, scroll independiente y acordeón |
| **H-04** | Scraping Masivo y Pipeline NLP | 2026-10-06 | 2026-10-10 | Normalización lingüística de 8 portales web |
| **H-05** | Clasificación Bilingüe e Identidad Visual | 2026-10-12 | 2026-10-14 | Catálogos 16k (ES) / 47k (EN), diseño editorial sobrio |
| **H-06** | Migración a Base de Datos PostgreSQL | 2026-10-20 | 2026-10-25 | Esquema relacional 3FN, índices B-Tree, sorteo web |
| **H-07** | Motor Analítico de Despensa en SQL | 2026-10-26 | 2026-10-28 | Consultas CTEs: 100% listas y casi listas (falta 1) |
| **H-08** | Algoritmo del Índice IDO (MCDA/SAW) | 2026-11-01 | 2026-11-01 | Formulación matemática, ponderación 40/35/25, indexación |
| **H-09** | Filtro Estricto IDO y Cuadrícula Unificada | 2026-11-02 | 2026-11-02 | Filtros IDO sin fugas, tarjetas con marcaje despensa `✓` |
| **H-10** | Asistente Inteligente Chef IA (Groq API) | 2026-11-02 | 2026-11-02 | Chat drawer lateral derecho, avatar minimalista, guardrails |

---

## 4. Diagrama de Flujo del Ecosistema SmartcookIA

```mermaid
flowchart TD
    subgraph Frontend ["Capa de Interfaz de Usuario (Frontend)"]
        UI_Home["index.html (Hero Slider & Portal)"]
        UI_Pantry["despensa.html (Gestor de Existencias)"]
        UI_Book["recetario.html (Tomo de Despensa & IDO)"]
        UI_Intl["internacional.html (Catálogo Global)"]
        UI_Chef["chef-assistant.js (Chef IA - Drawer Derecho)"]
    end

    subgraph Backend ["Capa de Servicios Java (Backend)"]
        SRV["SmartCookServer (Java 25 Nativo :8080)"]
        API["ApiHandler (Enrutamiento REST)"]
        GROQ_SVC["GrokAiService (Inferencia LLM Groq / xAI)"]
        DB_SVC["DatabaseService (Consultas Analíticas SQL)"]
    end

    subgraph Data ["Capa de Persistencia de Datos"]
        PG[("PostgreSQL 17 SMARTCOOKIA")]
        REC[("64.773 Recetas Normalizadas")]
        IDO[("Puntajes IDO Indexados (1.0 - 10.0)")]
        ING[("2.500 Insumos Lematizados")]
    end

    subgraph CloudAI ["Servicio Cloud de IA"]
        GROQ_API["Groq Cloud API (openai/gpt-oss-20b)"]
    end

    UI_Home --> API
    UI_Pantry --> API
    UI_Book --> API
    UI_Intl --> API
    UI_Chef --> API

    API --> SRV
    API --> DB_SVC
    API --> GROQ_SVC

    GROQ_SVC --> GROQ_API
    DB_SVC --> PG
    PG --> REC
    PG --> IDO
    PG --> ING
```

